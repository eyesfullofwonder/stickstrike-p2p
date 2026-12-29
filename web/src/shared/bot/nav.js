// Navigation graph, bounce physics, air landing simulation, and climb planning for Bot AI.
import { getSolidPlatforms, hasSolidPlatformAt, isPointOverPlatform, hasSpikeNear, hasCeilingSpikeAbove, getBoxAhead, getPickupCenter, hasLowCeilingAbove, getWallAhead, findIceWallAhead, findNearestLethalHazard, findNearestSafePlatform, findHighestSafePlatform, findForwardHighPlatform, segmentHitsRect, getLineOfSightKind, hasLineOfSight, hasCloseWallAhead, getGravReachMult, hasLandingAhead, isThinPlat, findBounceAt, hasBounceAt } from "./geometry.js";

const BOUNCE_LAND_SNAP = 16;
const BOUNCE_SAFE_MARGIN = 21; // landing snap (16) + at least 5 px clearance above the target surface

function getBounceCap(stage, jumpMult = 1, extraJumps = 0) {
  const g = Math.max(0.12, (stage && stage.gravity) || 0.7);
  const jm = Math.max(0.5, Math.min(1.6, jumpMult || 1));
  const airJumps = 1 + Math.max(0, extraJumps | 0);
  const riseWith = (useAirJumps) => {
    let dy = -15;
    let feet = 0;
    let minFeet = 0;
    let left = useAirJumps ? airJumps : 0;
    for (let t = 0; t < 360; t++) {
      dy = (dy + g) * 0.99;
      feet += dy;
      if (feet < minFeet) minFeet = feet;
      if (left > 0 && dy >= -0.05) {
        dy = -15.5 * 0.8 * jm;
        left--;
      }
      if (feet > 0 && dy > 0 && left <= 0 && t > 1) break;
    }
    return -minFeet;
  };
  return { apexRise: riseWith(false), bestRise: riseWith(true) };
}

function getJumpCap(stage, jumpMult = 1, extraJumps = 0) {
  const g = Math.max(0.12, (stage && stage.gravity) || 0.7);
  const jm = Math.max(0.5, Math.min(1.6, jumpMult || 1));
  const airJumps = 1 + Math.max(0, extraJumps | 0);
  let dy = -15.5 * jm;
  let feet = 0;
  let minFeet = 0;
  let left = airJumps;
  for (let t = 0; t < 420; t++) {
    dy = (dy + g) * 0.99;
    feet += dy;
    if (feet < minFeet) minFeet = feet;
    if (left > 0 && dy >= -0.05) {
      dy = -15.5 * 0.8 * jm;
      left--;
    }
    if (feet > 0 && dy > 0 && left <= 0 && t > 1) break;
  }
  return -minFeet;
}

function bounceEdgeUsable(fromPlat, toPlat, bounceCap) {
  if (!fromPlat || !toPlat || fromPlat.type !== "bounce") return false;
  const bestFeet = fromPlat.y - bounceCap.bestRise;
  return (toPlat.y + BOUNCE_LAND_SNAP - bestFeet) >= BOUNCE_SAFE_MARGIN;
}

function pickBounceLanding(pad, safeMinX, safeMaxX, hazardY, plats, stage, bounceCap, preferDir, edgeOffset = 42) {
  const padL = pad.x;
  const padR = pad.x + pad.w;
  const padY = pad.y;
  const dirs = preferDir ? [preferDir, -preferDir] : [1, -1];
  const bestFeet = padY - bounceCap.bestRise;
  const tryX = (x, d) => {
    if (x < safeMinX + 12 || x > safeMaxX - 12) return null;
    const p = isPointOverPlatform(x, padY + 6, plats, 440, stage);
    if (!p || p.type === "bounce" || (p.w || 0) < 40) return null;
    if (!hasSolidPlatformAt(p, x, stage)) return null;
    if (hasSpikeNear(x, p.y, stage, 22)) return null;
    if (hazardY !== null && p.y > hazardY - 35) return null;
    if (p.y + BOUNCE_LAND_SNAP - bestFeet < BOUNCE_SAFE_MARGIN) return null;
    return { x, y: p.y, dir: d, plat: p };
  };
  for (let di = 0; di < dirs.length; di++) {
    const d = dirs[di];
    if (!d) continue;
    const immediate = tryX(d > 0 ? padR + edgeOffset : padL - edgeOffset, d);
    if (immediate) return immediate;
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      if (!p || p.type === "bounce" || (p.w || 0) < 40) continue;
      if ((p.w || 0) < 52 && (p.h || 0) >= 75) continue;
      const margin = Math.min(26, (p.w || 0) * 0.25);
      const minL = p.x + margin;
      const maxL = p.x + (p.w || 0) - margin;
      let lx;
      if (d > 0) lx = Math.max(minL, Math.min(maxL, Math.max(padR + 26, padR + 74)));
      else lx = Math.min(maxL, Math.max(minL, Math.min(padL - 26, padL - 74)));
      if (d > 0 ? lx < padR + 10 : lx > padL - 10) continue;
      const res = tryX(lx, d);
      if (!res) continue;
      const score = Math.abs(lx - (padL + padR) * 0.5) + Math.max(0, p.y - padY) * 0.3 + (p.y < padY - 30 ? 80 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = res;
      }
    }
    if (best) return best;
  }
  return null;
}

function getEffectiveSpeedMult(bot) {
  if (!bot) return 1;
  let wepSpdMult = 1;
  if (bot.weapon && bot.weapon.type === "hammer" && (bot._hammerCharge || 0) > 0) {
    const hk = Math.min(1, bot._hammerCharge / 90);
    wepSpdMult = 1 - 0.45 * hk;
  } else if (bot.weapon && bot.weapon.type === "harpoon" && bot._harpoon && bot._harpoon.phase === "missed" && bot._harpoon.reelMs > 0) {
    wepSpdMult = 0.7;
  }
  return (bot._speedMult || 1) * (bot._scavBoost || 1) * wepSpdMult;
}

// Forward-simulates an airborne bot steering toward steerX. Mirrors updateHuman physics
// (air accel/drag, gravity, low-grav buff, ice friction, optional air jumps at apex, bounce pad snap, landing snap).
function simAirLanding(cx, feetY, dy, dx, bot, stage, steerX, landMinX, landMaxX, landY, plats, airJumps = 0, now = 0) {
  const baseG = Math.max(0.12, (stage && stage.gravity) || 0.7);
  const lowGravTicks = (bot && bot._lowGravUntil && now < bot._lowGravUntil)
    ? Math.ceil((bot._lowGravUntil - now) / (1000 / 60))
    : 0;
  const spdMult = getEffectiveSpeedMult(bot);
  const spd = 2.5 * spdMult;
  const maxSpd = 8 * spdMult;
  const jm = Math.max(0.5, Math.min(1.6, (bot && bot._jumpMult) || 1));
  const onIce = !!(bot && bot._onIce);
  let x = cx, y = feetY, vx = dx || 0, vy = dy || 0;
  let left = airJumps;
  const pads = [];
  if (plats) for (let i = 0; i < plats.length; i++) if (plats[i] && plats[i].type === "bounce") pads.push(plats[i]);
  for (let t = 0; t < 560; t++) {
    if (left > 0 && vy >= -0.05) {
      vy = -15.5 * 0.8 * jm;
      left--;
    }
    let movingHoriz = false;
    if (steerX !== null && steerX !== undefined) {
      if (steerX > x + 6) {
        vx = Math.min(maxSpd, vx + spd);
        movingHoriz = true;
      } else if (steerX < x - 6) {
        vx = Math.max(-maxSpd, vx - spd);
        movingHoriz = true;
      }
    }
    vx *= (onIce && t === 0 && !movingHoriz) ? 0.88 : 0.6;
    x += vx;
    const g = t < lowGravTicks ? baseG * 0.28 : baseG;
    vy = (vy + g) * 0.99;
    const prevY = y;
    y += vy;
    if (vy > 0) {
      for (let i = 0; i < pads.length; i++) {
        const pad = pads[i];
        if (prevY <= pad.y + 24.5 && y > pad.y && x > pad.x - 17.5 && x < pad.x + pad.w + 17.5) {
          return { ok: false, padHit: pad, x, y: pad.y, t };
        }
      }
      if (y >= landY - 0.01 && prevY <= landY + BOUNCE_LAND_SNAP + 0.5) {
        const ok = x >= landMinX - 4 && x <= landMaxX + 4;
        return { ok, padHit: null, x, y: landY, t };
      }
      if (y > landY + 46) return { ok: false, padHit: null, x, y, t };
    }
  }
  return { ok: false, padHit: null, x, y, t: 560 };
}

function simAirDashOk(cx, feetY, dx, bot, stage, landX, landMinX, landMaxX, landY, plats, now = 0) {
  const dir = landX >= cx ? 1 : -1;
  const spdMult = getEffectiveSpeedMult(bot);
  const sim = simAirLanding(cx + dir * 128, feetY, 0, dir * 8 * spdMult, bot, stage, landX, landMinX, landMaxX, landY, plats, 0, now);
  return sim.ok;
}

function getPlatformIndexAt(x, feetY, plats, stage, maxDrop = 48, ignoreBounce = false) {
  let bestIdx = -1;
  let bestDy = maxDrop + 1;
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || p._broken || p._hidden) continue;
    if (ignoreBounce && p.type === "bounce") continue;
    if (x >= p.x - 10 && x <= p.x + p.w + 10 && p.y >= feetY - 22 && p.y <= feetY + maxDrop) {
      if (!hasSolidPlatformAt(p, Math.max(p.x + 8, Math.min(p.x + p.w - 8, x)), stage)) continue;
      const dy = Math.abs(p.y - feetY);
      if (dy < bestDy) {
        bestDy = dy;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

function buildNavGraph(plats, stage) {
  const n = plats.length;
  const noJump = !!(stage && (stage.mutator === "dont_jump" || stage.id === "dont_jump"));
  const baseJumpCap = getJumpCap(stage, 1, 0) + BOUNCE_LAND_SNAP;
  const baseBounceCap = getBounceCap(stage, 1, 0);
  const adj = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    const a = plats[i];
    if (!a || (a.w || 0) < 24) continue;
    if ((a.w || 0) < 52 && (a.h || 0) >= 75) continue;
    const aL = a.x;
    const aR = a.x + a.w;
    const aIsBounce = a.type === "bounce";
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const b = plats[j];
      if (!b || (b.w || 0) < 24) continue;
      if ((b.w || 0) < 52 && (b.h || 0) >= 75) continue;
      const bL = b.x;
      const bR = b.x + b.w;
      const dy = a.y - b.y;
      const bIsBounce = b.type === "bounce";

      const ovL = Math.max(aL + 10, bL + 10);
      const ovR = Math.min(aR - 10, bR - 10);
      const hasOverlap = ovR >= ovL;

      if (!aIsBounce && bIsBounce && dy >= -48 && dy <= 24 && hasOverlap) {
        const mid = (ovL + ovR) * 0.5;
        const entryX = Math.max(bL + 10, Math.min(bR - 10, mid));
        if (!hasSpikeNear(entryX, b.y, stage, 16)) {
          adj[i].push({ to: j, mode: "mount", entryX, landX: entryX, cost: 28 + Math.abs(dy) });
        }
        continue;
      }

      if (dy > 20 && dy <= (aIsBounce ? Math.min(460, baseBounceCap.bestRise + BOUNCE_LAND_SNAP) : baseJumpCap)) {
        if (aIsBounce) {
          if (dy > 160) {
            const entryX = (aL + aR) * 0.5;
            const blockedOverhead = !isThinPlat(b) && entryX >= bL - 12 && entryX <= bR + 12;
            const landPad = Math.min(62, (bR - bL) * 0.28);
            const landX = Math.max(bL + landPad, Math.min(bR - landPad, entryX));
            const hDist = Math.abs(landX - entryX);
            if (!blockedOverhead && hDist <= 320 && !hasSpikeNear(landX, b.y, stage, 16)) {
              adj[i].push({ to: j, mode: "bounce", entryX, landX, cost: hDist + dy * 1.45 + 340 });
            }
          }
        } else if (!noJump && isThinPlat(b) && hasOverlap) {
          let jumpX = (ovL + ovR) * 0.5;
          const thinSafe = (tx) => !hasSpikeNear(tx, b.y, stage, 18) && !hasSpikeNear(tx, a.y, stage, 34);
          const midClean = thinSafe(jumpX);
          if (!midClean) {
            for (let sx = ovL + 16; sx <= ovR - 16; sx += 28) {
              if (thinSafe(sx)) {
                jumpX = sx;
                break;
              }
            }
          }
          if (thinSafe(jumpX)) {
            adj[i].push({ to: j, mode: "jump_thin", entryX: jumpX, landX: jumpX, cost: dy * 1.15 + 40 });
          }
          // Only add outer jump_edge onto a thin platform when its center is obstructed by a spike (e.g. forest_clearing).
          if (!midClean && dy <= 175) {
            if (aL < bL - 20) {
              const exL = Math.max(aL + 10, bL - 28);
              const lxL = Math.min(bR - 18, bL + 26);
              if (!hasSpikeNear(exL, a.y, stage, 22) && !hasSpikeNear(lxL, b.y, stage, 18)) {
                adj[i].push({ to: j, mode: "jump_edge", entryX: exL, landX: lxL, cost: dy * 1.2 + 55 });
              }
            }
            if (aR > bR + 20) {
              const exR = Math.min(aR - 10, bR + 28);
              const lxR = Math.max(bL + 18, bR - 26);
              if (!hasSpikeNear(exR, a.y, stage, 22) && !hasSpikeNear(lxR, b.y, stage, 18)) {
                adj[i].push({ to: j, mode: "jump_edge", entryX: exR, landX: lxR, cost: dy * 1.2 + 55 });
              }
            }
          }
        } else if (!noJump) {
          let addedDiag = false;
          if (!isThinPlat(b) && hasOverlap && dy <= 215) {
            // Diagonal under-ceiling climb: this floor's end sits ~120px inside a thick
            // platform's span (e.g. p20/p21 -> p13 on team_bastion).
            for (let sd = -1; sd <= 1; sd += 2) {
              const edgeX = sd < 0 ? bL : bR;
              const floorEnd = sd < 0 ? aL : aR;
              const inset = (floorEnd - edgeX) * (sd < 0 ? 1 : -1);
              if (inset < DIAG_INSET_MIN || inset > DIAG_INSET_MAX) continue;
              const landInset = Math.min(DIAG_LAND_INSET, Math.max(36, Math.round(b.w * 0.25)));
              const landX = edgeX - sd * landInset;
              if (!hasSolidPlatformAt(b, landX, stage) || hasSpikeNear(landX, b.y, stage, 16)) continue;
              if (hasSpikeNear(floorEnd + sd * 24, a.y, stage, 16)) continue;
              const entryX = floorEnd + sd * 6;
              adj[i].push({ to: j, mode: "diag", entryX, landX, diagDir: sd, cost: dy * 0.9 + 120 });
              addedDiag = true;
            }
          }
          const candidates = [];
          if (!addedDiag) {
          if (aL < bL - 12) {
            const ex = Math.min(aR - 10, bL - 26);
            if (ex >= aL + 6) candidates.push({ entryX: ex, landX: Math.min(bR - 14, bL + 28) });
          }
          if (aR > bR + 12) {
            const ex = Math.max(aL + 10, bR + 26);
            if (ex <= aR - 6) candidates.push({ entryX: ex, landX: Math.max(bL + 14, bR - 28) });
          }
          if (candidates.length === 0 && hasOverlap) {
            const wLimit = (stage && stage.width) || 1600;
            if (Math.abs(aL - bL) < 40 && aL > 110) candidates.push({ entryX: aL + 8, landX: Math.min(bR - 16, bL + 26), hopDir: -1 });
            if (Math.abs(aR - bR) < 40 && aR < wLimit - 110) candidates.push({ entryX: aR - 8, landX: Math.max(bL + 16, bR - 26), hopDir: 1 });
          }
          }
          for (let c = 0; c < candidates.length; c++) {
            const cand = candidates[c];
            const hDist = Math.abs(cand.landX - cand.entryX);
            if (hDist <= 220 && hDist + dy * 0.75 <= 270 && !hasSpikeNear(cand.landX, b.y, stage, 16)) {
              adj[i].push({ to: j, mode: cand.hopDir ? "hop_edge" : "jump_edge", entryX: cand.entryX, landX: cand.landX, hopDir: cand.hopDir || 0, cost: hDist + dy * 1.3 + 50 });
            }
          }
        }
      } else if (dy < -24 && dy >= -460) {
        const dropH = -dy;
        let hasDropThin = false;
        if (a.type === "thin" && hasOverlap) {
          const dropSafe = (dx) => !hasSpikeNear(dx, b.y, stage, 22) && !hasBounceAt(dx, b.y, plats, 54);
          let dropX = (ovL + ovR) * 0.5;
          if (!dropSafe(dropX)) {
            for (let sx = ovL + 16; sx <= ovR - 16; sx += 28) {
              if (dropSafe(sx)) {
                dropX = sx;
                break;
              }
            }
          }
          if (dropSafe(dropX)) {
            adj[i].push({ to: j, mode: "drop_thin", entryX: dropX, landX: dropX, cost: dropH * 0.65 + 25 });
            hasDropThin = true;
          }
        }
        const edgeBlockedByWall = (ex) => plats.some((w) => w && !isThinPlat(w) && w !== a && w !== b && ex >= w.x - 68 && ex <= w.x + w.w + 68 && w.y < a.y - 10 && (w.y + (w.h || 20)) > a.y - 4);
        const dropEdgePen = a.type === "thin" ? 95 : 35;
        const leftEdge = aL - 22;
        if (!hasDropThin && leftEdge >= bL + 4 && leftEdge <= bR - 4 && !edgeBlockedByWall(leftEdge)) {
          if (!hasSpikeNear(leftEdge, b.y, stage, 16)) {
            adj[i].push({ to: j, mode: "drop_edge", entryX: leftEdge, landX: leftEdge, cost: dropH * 0.60 + dropEdgePen });
          }
        } else {
          const gapL = aL - bR;
          if (gapL > 0 && gapL <= 230 && dropH <= 320) {
            let landX = Math.max(bL + 14, bR - 26);
            if (hasBounceAt(landX, b.y, plats, 20) && bR - 140 >= bL + 14) landX = bR - 140;
            if (!hasSpikeNear(landX, b.y, stage, 16)) {
              adj[i].push({ to: j, mode: "gap", entryX: aL + 10, landX, cost: gapL + dropH * 0.55 + 35 });
            }
          }
        }
        const rightEdge = aR + 22;
        if (!hasDropThin && rightEdge >= bL + 4 && rightEdge <= bR - 4 && !edgeBlockedByWall(rightEdge)) {
          if (!hasSpikeNear(rightEdge, b.y, stage, 16)) {
            adj[i].push({ to: j, mode: "drop_edge", entryX: rightEdge, landX: rightEdge, cost: dropH * 0.60 + dropEdgePen });
          }
        } else {
          const gapR = bL - aR;
          if (gapR > 0 && gapR <= 230 && dropH <= 320) {
            let landX = Math.min(bR - 14, bL + 26);
            if (hasBounceAt(landX, b.y, plats, 20) && bL + 140 <= bR - 14) landX = bL + 140;
            if (!hasSpikeNear(landX, b.y, stage, 16)) {
              adj[i].push({ to: j, mode: "gap", entryX: aR - 10, landX, cost: gapR + dropH * 0.55 + 35 });
            }
          }
        }
      } else if (!noJump && Math.abs(dy) <= 85) {
        const gapCap = 220 * getGravReachMult(stage);
        const gapR = bL - aR;
        const gapL = aL - bR;
        if (gapR > 4 && gapR <= gapCap) {
          const entryX = aR - 10;
          const landX = Math.min(bR - 14, bL + 26);
          if (!hasSpikeNear(landX, b.y, stage, 16)) {
            // Tiny <=34px cracks to same/lower platforms are directly walkable without wasting a jump.
            const walkCrack = gapR <= 34 && dy <= 10;
            adj[i].push({ to: j, mode: walkCrack ? "drop_edge" : "gap", entryX: walkCrack ? landX : entryX, landX, cost: gapR + Math.abs(dy) + (walkCrack ? 15 : 30) });
          }
        } else if (gapL > 4 && gapL <= gapCap) {
          const entryX = aL + 10;
          const landX = Math.max(bL + 14, bR - 26);
          if (!hasSpikeNear(landX, b.y, stage, 16)) {
            const walkCrack = gapL <= 34 && dy <= 10;
            adj[i].push({ to: j, mode: walkCrack ? "drop_edge" : "gap", entryX: walkCrack ? landX : entryX, landX, cost: gapL + Math.abs(dy) + (walkCrack ? 15 : 30) });
          }
        }
      }
    }
  }
  return adj;
}

function hashRouteJitter(seed, u, to, modeIdx) {
  let h = (seed ^ Math.imul(u + 1, 374761393) ^ Math.imul(to + 1, 668265263) ^ Math.imul(modeIdx + 1, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return (h / 4294967295) * 2 - 1;
}

function findFirstPathEdge(startIdx, goalIdx, cx, plats, adj, badEdges, now, laneY = null, reachMult = 1, jumpMult = 1, laneWeight = 0.24, bounceCap = null, routeSeed = 0, gravReachMult = 1) {
  if (startIdx < 0 || goalIdx < 0 || startIdx === goalIdx) return null;
  const n = plats.length;
  const rm = Math.max(0.94, Math.min(1.05, reachMult));
  const jm = Math.max(0.94, Math.min(1.05, jumpMult));
  const bCap = bounceCap || getBounceCap(null, jumpMult, 0);
  const maxGap = 270 * rm * gravReachMult;
  const maxUp = 260 * jm;
  const dist = new Float64Array(n).fill(Infinity);
  const prevNode = new Int32Array(n).fill(-1);
  const prevEdge = new Array(n).fill(null);
  const visited = new Uint8Array(n);
  dist[startIdx] = 0;

  for (let step = 0; step < n; step++) {
    let u = -1;
    let bestD = Infinity;
    for (let i = 0; i < n; i++) {
      if (!visited[i] && dist[i] < bestD) {
        bestD = dist[i];
        u = i;
      }
    }
    if (u < 0 || u === goalIdx) break;
    visited[u] = 1;
    const edges = adj[u];
    for (let e = 0; e < edges.length; e++) {
      const ed = edges[e];
      if (badEdges) {
        const exp = badEdges.get(`${u}_${ed.to}_${ed.mode}`);
        if (exp && now < exp) continue;
      }
      if (ed.mode === "gap" && Math.abs(ed.landX - ed.entryX) > maxGap) continue;
      if (ed.mode === "bounce") {
        if (!bounceEdgeUsable(plats[u], plats[ed.to], bCap)) continue;
      }
      if (ed.mode === "jump_edge" || ed.mode === "hop_edge" || ed.mode === "jump_thin") {
        const dyUp = plats[u].y - (plats[ed.to] ? plats[ed.to].y : plats[u].y);
        if (dyUp > maxUp) continue;
        if (ed.mode === "jump_thin" && dyUp > 215 * jumpMult) continue;
        if (ed.mode !== "jump_thin" && Math.abs(ed.landX - ed.entryX) > maxGap) continue;
      }
      if (ed.mode === "diag") {
        const dyUp = plats[u].y - (plats[ed.to] ? plats[ed.to].y : plats[u].y);
        if (dyUp > 215 * jumpMult) continue;
      }
      const walkCost = u === startIdx ? Math.abs(ed.entryX - cx) : Math.abs(ed.entryX - (plats[u].x + plats[u].w * 0.5)) * 0.5;
      let jitter = 0;
      if (routeSeed) {
        const modeCode = ed.mode ? ed.mode.charCodeAt(0) + ed.mode.length * 31 : 0;
        jitter = hashRouteJitter(routeSeed, u, ed.to, modeCode) * (ed.cost * 0.22 + 38);
      }
      let nd = bestD + Math.max(10, ed.cost + jitter) + walkCost;
      if (laneY !== null && plats[ed.to]) {
        const wFactor = Math.max(1, Math.min(8, (plats[ed.to].w || 240) / 340));
        nd += Math.abs(plats[ed.to].y - laneY) * laneWeight * wFactor;
      }
      if (nd < dist[ed.to]) {
        dist[ed.to] = nd;
        prevNode[ed.to] = u;
        prevEdge[ed.to] = ed;
      }
    }
  }
  if (prevNode[goalIdx] === -1) return null;
  let cur = goalIdx;
  let _guard = 0;
  while (prevNode[cur] !== -1 && prevNode[cur] !== startIdx && _guard++ < prevNode.length) {
    cur = prevNode[cur];
  }
  return prevEdge[cur];
}

function getFirstJumpRise(stage, jumpMult = 1) {
  const g = Math.max(0.12, (stage && stage.gravity) || 0.7);
  const jm = Math.max(0.5, Math.min(1.6, jumpMult || 1));
  let dy = -15.5 * jm;
  let feet = 0;
  let minFeet = 0;
  for (let t = 0; t < 200; t++) {
    dy = (dy + g) * 0.99;
    feet += dy;
    if (feet < minFeet) minFeet = feet;
    if (dy > 0 && feet > 0) break;
  }
  return -minFeet;
}

const DIAG_INSET_MIN = 80; // min horizontal inset from platform edge for diagonal climb
const DIAG_INSET_MAX = 148; // max horizontal inset from platform edge for diagonal climb
const DIAG_STOP_DIST = 106; // stop steering outward this far inside the platform edge
const DIAG_LAND_INSET = 90; // touch down this far inside the platform edge
const DIAG_BONK_TOL = 4.5; // vertical tolerance for underside head-bonk (handles low FPS / knockback)
const DIAG_BONK_WAIT_MS = 160; // wait window after bonk before aborting if dash didn't trigger

// Diagonal under-ceiling climb to a thick platform: the bot stands on a floor whose
// end sits inside the platform's horizontal span. From that floor end it jumps
// outward, bonks the platform underside, dashes out past the edge, air-jumps
// inward and wall-jumps off the platform face onto the lip.
function makeDiagClimbPlan(dir, plat, baseFloor, now, bw, bh, jumpMult, stage) {
  if (!plat || !baseFloor || !dir) return null;
  if (isThinPlat(plat) || plat.type === "glass" || plat.breakable) return null;
  const platW = plat.w || 0;
  const platH = plat.h || 0;
  if (platW < 140 || platH < 14) return null;
  const edgeX = dir < 0 ? plat.x : plat.x + plat.w;
  const floorEnd = dir < 0 ? baseFloor.x : baseFloor.x + baseFloor.w;
  const inset = (floorEnd - edgeX) * (dir < 0 ? 1 : -1);
  if (inset < DIAG_INSET_MIN || inset > DIAG_INSET_MAX) return null;
  const floorY = baseFloor.y;
  const platTop = plat.y;
  const platBottom = plat.y + platH;
  const clearance = floorY - (bh || 50) - platBottom;
  if (clearance < 14) return null;
  if (getFirstJumpRise(stage, jumpMult) < clearance + 10) return null;
  const stopDist = Math.min(DIAG_STOP_DIST, Math.max(24, inset - 14));
  const landInset = Math.min(DIAG_LAND_INSET, Math.max(36, Math.round(platW * 0.25)));
  const landX = edgeX - dir * landInset;
  if (!hasSolidPlatformAt(plat, landX, stage)) return null;
  if (hasSpikeNear(landX, platTop, stage, 18)) return null;
  if (hasSpikeNear(floorEnd + dir * 24, floorY, stage, 16)) return null;
  if (hasSpikeNear(edgeX - dir * 60, platBottom + 20, stage, 16)) return null;
  return {
    dir,
    platRef: plat,
    floorRef: baseFloor,
    stopDist,
    landInset,
    edgeX,
    floorEnd,
    floorY,
    platX: plat.x,
    platY: plat.y,
    platW: plat.w,
    platH,
    platTop,
    platBottom,
    stopX: edgeX - dir * stopDist,
    landX,
    phase: "walk",
    startedAt: now,
    t0: now,
    ticks: 0,
    dashSeen: false
  };
}

function findClimbWaypoint(cx, feetY, targetX, targetY, plats, minX, maxX, stage, ai, now, maxClimb = 255, floorPlat = null, dims = null) {
  if (stage && (stage.mutator === "dont_jump" || stage.id === "dont_jump")) {
    return null;
  }
  const baseFloor = floorPlat || isPointOverPlatform(cx, feetY, plats, 28, stage);
  const baseY = baseFloor ? baseFloor.y : feetY;

  let best = null;
  let bestAimX = cx;
  let bestScore = Infinity;
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || p.type === "bounce" || p === baseFloor) continue;
    const dy = baseY - p.y;
    const thinCap = 215 * ((dims && dims.jm) || 1);
    if (dy < 36 || dy > maxClimb || (isThinPlat(p) && dy > thinCap)) continue;
    const px = p.x + p.w * 0.5;
    if (px < minX || px > maxX) continue;
    if (!hasSolidPlatformAt(p, px, stage)) continue;
    let aimX = Math.max(p.x + 18, Math.min(p.x + p.w - 18, targetX));
    if (baseFloor) {
      // The jump launch point has to sit over the floor the bot is standing on,
      // so only aim for spots on the target platform reachable from that floor.
      const ovL = Math.max(p.x + 18, baseFloor.x - 20);
      const ovR = Math.min(p.x + p.w - 18, baseFloor.x + baseFloor.w + 20);
      if (ovR < ovL) continue;
      aimX = Math.max(ovL, Math.min(ovR, targetX));
    } else {
      const floorAtAim = isPointOverPlatform(aimX, feetY, plats, 24, stage);
      if (!floorAtAim || floorAtAim === p) continue;
    }
    if (hasSpikeNear(aimX, p.y, stage, 16)) continue;
    if (!isThinPlat(p) && cx >= p.x - 10 && cx <= p.x + p.w + 10) {
      // Thick platform directly overhead: the bot has to step out past one of its
      // edges and hop back in, or (if the edge is out of reach from this floor)
      // climb diagonally along the underside from a floor end near the edge.
      const leftEdge = p.x - 28;
      const rightEdge = p.x + p.w + 28;
      if (baseFloor) {
        const leftOn = leftEdge >= baseFloor.x - 12 && leftEdge <= baseFloor.x + baseFloor.w + 12;
        const rightOn = rightEdge >= baseFloor.x - 12 && rightEdge <= baseFloor.x + baseFloor.w + 12;
        if (!leftOn && !rightOn) {
          const diagOk = !!(dims && (
            makeDiagClimbPlan(-1, p, baseFloor, now, dims.bw || 32, dims.bh || 50, dims.jm || 1, stage) ||
            makeDiagClimbPlan(1, p, baseFloor, now, dims.bw || 32, dims.bh || 50, dims.jm || 1, stage)
          ));
          if (!diagOk) continue;
        }
      }
    }
    const score = Math.abs(aimX - cx) * 0.75 + Math.abs(aimX - targetX) * 0.55 + Math.abs(p.y - targetY) * 0.45;
    if (score < bestScore) {
      bestScore = score;
      best = p;
      bestAimX = aimX;
    }
  }
  if (!best) return null;

  const isThickSolid = !isThinPlat(best);
  const underBest = cx >= best.x - 10 && cx <= best.x + best.w + 10;
  if (isThickSolid && underBest) {
    const leftEdge = best.x - 28;
    const rightEdge = best.x + best.w + 28;
    const onFloor = (ex) => !baseFloor || (ex >= baseFloor.x - 12 && ex <= baseFloor.x + baseFloor.w + 12);
    const leftOn = onFloor(leftEdge);
    const rightOn = onFloor(rightEdge);
    if (leftOn || rightOn) {
      let goLeft = null;
      if (ai && now < ai.climbSideUntil && ai.climbSideDir !== 0 && (ai.climbSideDir < 0 ? leftOn : rightOn)) {
        goLeft = ai.climbSideDir < 0;
      } else {
        const leftOk = leftOn && leftEdge > minX + 12 && !hasSpikeNear(leftEdge, feetY, stage, 18);
        const rightOk = rightOn && rightEdge < maxX - 12 && !hasSpikeNear(rightEdge, feetY, stage, 18);
        if (leftOk && !rightOk) goLeft = true;
        else if (rightOk && !leftOk) goLeft = false;
        else if (leftOk && rightOk) goLeft = Math.abs(cx - leftEdge) < Math.abs(cx - rightEdge);
        if (goLeft !== null && ai) {
          ai.climbSideDir = goLeft ? -1 : 1;
          ai.climbSideUntil = now + 1400;
        }
      }
      if (goLeft !== null) {
        const edgeX = goLeft ? leftEdge : rightEdge;
        const distToEdge = Math.abs(cx - edgeX);
        if (distToEdge < 46) {
          return {
            x: edgeX,
            y: best.y,
            shouldJump: true,
            hopDir: goLeft ? -1 : 1,
            backX: best.x + best.w * 0.5
          };
        }
        return { x: edgeX, y: best.y, shouldJump: false };
      }
    }
    if (baseFloor && dims) {
      const plan = makeDiagClimbPlan(-1, best, baseFloor, now, dims.bw || 32, dims.bh || 50, dims.jm || 1, stage) ||
        makeDiagClimbPlan(1, best, baseFloor, now, dims.bw || 32, dims.bh || 50, dims.jm || 1, stage);
      if (plan) {
        return { x: plan.floorEnd - plan.dir * 60, y: best.y, shouldJump: false, diag: plan };
      }
    }
    return null;
  }
  return { x: bestAimX, y: best.y, shouldJump: Math.abs(bestAimX - cx) < 145 };
}

export { BOUNCE_LAND_SNAP, BOUNCE_SAFE_MARGIN, DIAG_STOP_DIST, DIAG_LAND_INSET, DIAG_BONK_TOL, DIAG_BONK_WAIT_MS, getBounceCap, getJumpCap, bounceEdgeUsable, pickBounceLanding, getEffectiveSpeedMult, simAirLanding, simAirDashOk, getPlatformIndexAt, buildNavGraph, hashRouteJitter, findFirstPathEdge, getFirstJumpRise, makeDiagClimbPlan, findClimbWaypoint };
