// Pure geometry, platform, hazard, and line-of-sight helpers for Bot AI.

function getSolidPlatforms(stage, now = 0) {
  if (!stage || !Array.isArray(stage.platforms)) return [];
  if (now > 0 && stage._solidPlatsCache && now - (stage._solidPlatsAt || 0) < 100) {
    return stage._solidPlatsCache;
  }
  const res = stage.platforms.filter((p) => p && !p._broken && !p._hidden && !p._isRock && p.type !== "bumper" && (p.w || 0) >= 24);
  if (now > 0) {
    stage._solidPlatsCache = res;
    stage._solidPlatsAt = now;
  }
  return res;
}

function hasSolidPlatformAt(p, x, stage) {
  if (!p) return false;
  if (p.type === "rotating") {
    const cosA = Math.abs(Math.cos(p._rotAngle || 0));
    if (cosA < 0.45) return false;
    const pcx = p.x + (p.w || 0) * 0.5;
    return Math.abs(x - pcx) <= (p.w || 0) * 0.5 * cosA;
  }
  if ((p.type === "glass" || p.breakable) && stage && stage._iceTerrain && stage._iceTerrain.hasIce) {
    return stage._iceTerrain.overlapsRect(x - 6, p.y, 12, p.h || 20);
  }
  return true;
}

function isPointOverPlatform(x, y, plats, maxDrop, stage) {
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (x >= p.x + 4 && x <= p.x + p.w - 4 && p.y >= y - 16 && p.y <= y + maxDrop) {
      if (!hasSolidPlatformAt(p, x, stage)) continue;
      return p;
    }
  }
  return null;
}

function hasSpikeNear(x, y, stage, pad = 22) {
  if (!stage) return false;
  if (Array.isArray(stage.spikes)) {
    for (let i = 0; i < stage.spikes.length; i++) {
      const s = stage.spikes[i];
      if ((s.dir === 180 || s.dir === -180) && s.y < y - 38) continue;
      const sw = (s.w || 40) * 0.55;
      const sh = (s.h || 20) * 0.65;
      if (Math.abs(x - s.x) < sw + pad && Math.abs(y - s.y) < sh + pad + 14) return true;
    }
  }
  if (Array.isArray(stage.saws)) {
    for (let i = 0; i < stage.saws.length; i++) {
      const s = stage.saws[i];
      const sr = (s.r || 28) + pad + 12;
      if (Math.hypot(x - s.x, y - s.y) < sr) return true;
    }
  }
  return false;
}

function hasCeilingSpikeAbove(cx, topY, stage) {
  if (!stage || !Array.isArray(stage.spikes)) return false;
  for (let i = 0; i < stage.spikes.length; i++) {
    const s = stage.spikes[i];
    if (s.dir !== 180 && s.dir !== -180) continue;
    const sw = (s.w || 40) * 0.65;
    if (Math.abs(cx - s.x) < sw + 26 && s.y < topY + 20 && s.y > topY - 170) return true;
  }
  return false;
}

function getBoxAhead(cx, feetY, moveDir, boxes) {
  if (!Array.isArray(boxes) || boxes.length === 0) return null;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (!b || b.broken || b.hp <= 0) continue;
    const bw = b.w || 40;
    const bh = b.h || 40;
    const bcx = b.x + bw * 0.5;
    const distX = (bcx - cx) * moveDir;
    if (distX > 12 && distX < bw * 0.5 + 32 && Math.abs((b.y + bh) - feetY) < 34) {
      return b;
    }
  }
  return null;
}

// Center of WeaponPickup collision box [p.x, p.x+40] x [p.y, p.y+35] in game_logic.js.
function getPickupCenter(p) {
  return { x: (p.x || 0) + 20, y: (p.y || 0) + 17.5 };
}

function hasLowCeilingAbove(cx, topY, plats, clearance = 62) {
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || isThinPlat(p)) continue;
    const bottom = p.y + (p.h || 20);
    if (cx >= p.x - 14 && cx <= p.x + p.w + 14 && bottom <= topY + 6 && bottom >= topY - clearance) {
      return true;
    }
  }
  return false;
}

function getWallAhead(cx, feetY, moveDir, plats) {
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || isThinPlat(p) || (p.w || 0) > 64 || (p.h || 0) < 60 || (p.h || 0) > 220) continue;
    const nearX = moveDir > 0 ? p.x : p.x + p.w;
    const dist = (nearX - cx) * moveDir;
    if (dist > -8 && dist < 76 && feetY > p.y + 12 && feetY <= p.y + p.h + 24) {
      return p;
    }
  }
  return null;
}

// Detects any solid platform edge blocking the bot's head/torso (e.g. standing on a crate beside a 50px-thick upper deck).
function getBlockingPlatCornerAhead(cx, topY, feetY, moveDir, plats) {
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || isThinPlat(p) || p.type === "bounce" || p.type === "cloud") continue;
    const ph = p.h || 20;
    const nearX = moveDir > 0 ? p.x : p.x + p.w;
    const dist = (nearX - cx) * moveDir;
    if (dist > -4 && dist < 44 && (p.y + ph) > topY + 2 && p.y < feetY - 6 && (feetY - p.y) <= 155) {
      return p;
    }
  }
  return null;
}

function findIceWallAhead(bot, bw, bh, moveDir, stage) {
  const ice = stage && stage._iceTerrain && stage._iceTerrain.hasIce ? stage._iceTerrain : null;
  if (!ice || !moveDir) return null;
  const x = bot.x || 0;
  const y = bot.y || 0;
  const topY = y + 4;
  const bodyH = Math.max(16, bh - 18); // match game_logic.js wall-check height minus step-up allowance
  const probeW = 34;
  const probeX = moveDir > 0 ? x + bw - 2 : x - probeW + 2;
  if (!ice.overlapsRect(probeX, topY, probeW, bodyH)) return null;
  const startX = moveDir > 0 ? x + bw + 2 : x - 2;
  for (let d = 0; d <= 34; d += 4) {
    const sx = startX + moveDir * d;
    for (let ry = topY + 6; ry <= topY + bodyH - 4; ry += 8) {
      if (ice.isSolid(sx, ry)) {
        return { x: sx, y: ry, d };
      }
    }
  }
  return { x: moveDir > 0 ? x + bw + 14 : x - 14, y: y + bh * 0.48, d: 14 };
}

function findNearestLethalHazard(cx, cy, grounded, stage, boxes) {
  let best = null;
  let bestD = Infinity;
  const feetY = cy + 25;
  if (stage && Array.isArray(stage.spikes)) {
    for (let i = 0; i < stage.spikes.length; i++) {
      const s = stage.spikes[i];
      const isCeiling = s.dir === 180 || s.dir === -180;
      const isWallSpike = s.dir === 90 || s.dir === -90 || s.dir === 270;
      const isFloorSpike = !s.dir;
      if (isCeiling && grounded && s.y < cy - 28) continue;
      if (isFloorSpike && !grounded && feetY < s.y - 68) continue;
      const halfSpan = (s.w || 40) * 0.5;
      if (isWallSpike && grounded && (cy - 25) > s.y + halfSpan + 8) continue;
      const dx = isWallSpike ? Math.abs(cx - s.x) : Math.max(0, Math.abs(cx - s.x) - halfSpan);
      const dy = isFloorSpike
        ? Math.abs(feetY - s.y)
        : isWallSpike
          ? Math.max(0, Math.abs(cy - s.y) - halfSpan)
          : Math.abs(cy - s.y);
      const d = Math.hypot(dx, dy);
      // For grounded floor spikes, keep emergency repel tight (24px) so locomotion.js can jump OVER them at 34-62px instead of ping-ponging back into walls/pillars.
      const triggerD = isFloorSpike ? (grounded ? 24 : 48) : 44;
      if (d < triggerD && d < bestD) {
        bestD = d;
        best = { x: s.x, y: s.y, kind: "spike", dir: s.dir || 0, d };
      }
    }
  }
  if (stage && Array.isArray(stage.saws)) {
    for (let i = 0; i < stage.saws.length; i++) {
      const s = stage.saws[i];
      const d = Math.hypot(cx - s.x, cy - s.y) - (s.r || 28);
      if (d < 68 && d < bestD) {
        bestD = d;
        best = { x: s.x, y: s.y, kind: "saw", d };
      }
    }
  }
  if (Array.isArray(boxes)) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!b || b.broken || (!b.isTNT && b.type !== "tnt")) continue;
      if (b.hp < (b.maxHp || 30)) {
        const bx = b.x + (b.w || 40) * 0.5;
        const by = b.y + (b.h || 40) * 0.5;
        const d = Math.hypot(cx - bx, cy - by);
        if (d < 130 && d < bestD) {
          bestD = d;
          best = { x: bx, y: by, kind: "tnt", d };
        }
      }
    }
  }
  return best;
}

function findNearestSafePlatform(cx, feetY, plats, minX, maxX, hazardY, stage, maxClimbUp = 200, velX = 0) {
  let best = null;
  let bestLandX = cx;
  let bestScore = Infinity;
  let fallback = null;
  let fallbackLandX = cx;
  let fallbackScore = Infinity;
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || (p.w || 0) < 40) continue;
    if ((p.w || 0) < 52 && (p.h || 0) >= 75) continue;
    const pad = Math.min(26, p.w * 0.3);
    const landX = Math.max(p.x + pad, Math.min(p.x + p.w - pad, cx));
    if (landX < minX + 12 || landX > maxX - 12) continue;
    if (hazardY !== null && p.y > hazardY - 35) continue;
    if (!hasSolidPlatformAt(p, landX, stage)) continue;
    const dx = Math.abs(landX - cx);
    const dy = p.y - feetY;
    let dirBias = 0;
    if (Math.abs(velX) > 1.5) {
      dirBias = (landX - cx) * velX >= 0 ? -40 : 95;
    }
    const score = dx + dirBias + (dy < 0 ? Math.abs(dy) * 1.65 : dy * 0.45) - Math.min(p.w, 220) * 0.1;
    if (dy >= -maxClimbUp) {
      if (score < bestScore) {
        bestScore = score;
        best = p;
        bestLandX = landX;
      }
    } else if (Math.abs(landX - cx) > 16 && score < fallbackScore) {
      fallbackScore = score;
      fallback = p;
      fallbackLandX = landX;
    }
  }
  const chosen = best || fallback;
  const chosenX = best ? bestLandX : fallbackLandX;
  return chosen ? { x: chosen.x, y: chosen.y, w: chosen.w, landX: chosenX } : null;
}

function findHighestSafePlatform(cx, plats, minX, maxX, hazardY = null) {
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || p.type === "bounce") continue;
    if (hazardY !== null && p.y > hazardY - 55) continue;
    const px = p.x + p.w * 0.5;
    if (px < minX + 20 || px > maxX - 20) continue;
    // Prefer stable upper platforms over rotating bridges unless lava forces going higher.
    const rotPenalty = p.type === "rotating" ? 150 : 0;
    const score = p.y * 2.2 + Math.abs(px - cx) * 0.35 + rotPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

function isInOwnBase(cx, bot, stage, room) {
  if (!room || room.modeType !== "team" || !stage || !bot || !bot.team) return false;
  const worldW = stage.width || 1600;
  const spawns = bot.team === "red" ? stage.redSpawns : bot.team === "blue" ? stage.blueSpawns : null;
  if (Array.isArray(spawns) && spawns.length > 0) {
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < spawns.length; i++) {
      const sx = spawns[i] && spawns[i].x;
      if (typeof sx === "number") {
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
      }
    }
    if (minX <= maxX) {
      const pad = Math.max(240, Math.min(420, worldW * 0.09));
      return cx >= minX - pad && cx <= maxX + pad;
    }
  }
  return bot.team === "red" ? cx < worldW * 0.24 : cx > worldW * 0.76;
}

function findForwardHighPlatform(cx, ex, plats, minX, maxX, worldW, worldH) {
  const isWideArena = worldW > 2200;
  // On wide Team maps, bias toward the mid-arena upper decks on our side/center rather than spawn balconies.
  const targetX = isWideArena
    ? worldW * 0.5 + Math.sign(cx - worldW * 0.5) * Math.min(worldW * 0.14, Math.abs(cx - worldW * 0.5) * 0.45)
    : (ex !== null && ex !== undefined ? (cx * 0.45 + ex * 0.55) : worldW * 0.5);
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || p.type === "bounce" || p.type === "cloud" || p.w < 160) continue;
    if (p.type === "thin" && p.w < 220) continue;
    if (p.y > worldH * 0.56) continue;
    const px = p.x + p.w * 0.5;
    if (px < minX + 20 || px > maxX - 20) continue;
    // Avoid dead-end spawn balconies on wide arenas (far outer 20% of the map).
    if (isWideArena && (px < worldW * 0.22 || px > worldW * 0.78)) continue;
    const score = p.y * 1.4 + Math.abs(px - targetX) * 0.75 - Math.min(240, p.w) * 0.35;
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best || (isWideArena ? null : findHighestSafePlatform(cx, plats, minX, maxX));
}

function segmentHitsRect(ax, ay, bx, by, rx, ry, rw, rh) {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  if (Math.abs(dx) < 1e-6) {
    if (ax < rx || ax > rx + rw) return false;
  } else {
    let tx0 = (rx - ax) / dx;
    let tx1 = (rx + rw - ax) / dx;
    if (tx0 > tx1) { const tmp = tx0; tx0 = tx1; tx1 = tmp; }
    t0 = Math.max(t0, tx0);
    t1 = Math.min(t1, tx1);
    if (t0 > t1) return false;
  }
  if (Math.abs(dy) < 1e-6) {
    if (ay < ry || ay > ry + rh) return false;
  } else {
    let ty0 = (ry - ay) / dy;
    let ty1 = (ry + rh - ay) / dy;
    if (ty0 > ty1) { const tmp = ty0; ty0 = ty1; ty1 = tmp; }
    t0 = Math.max(t0, ty0);
    t1 = Math.min(t1, ty1);
    if (t0 > t1) return false;
  }
  return t1 >= 0.02 && t0 <= 0.98;
}

function segmentHitsCircle(ax, ay, bx, by, cx, cy, r) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-6) return Math.hypot(ax - cx, ay - cy) <= r;
  const t = Math.max(0.02, Math.min(0.98, ((cx - ax) * dx + (cy - ay) * dy) / len2));
  const px = ax + dx * t;
  const py = ay + dy * t;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy) <= r * r;
}

function segmentHitsRotatingPlat(ax, ay, bx, by, p) {
  const cx = p.x + (p.w || 0) * 0.5;
  const cy = p.y + (p.h || 20) * 0.5;
  const c = Math.cos(-(p._rotAngle || 0));
  const s = Math.sin(-(p._rotAngle || 0));
  const dax = ax - cx, day = ay - cy;
  const dbx = bx - cx, dby = by - cy;
  const lax = dax * c - day * s, lay = dax * s + day * c;
  const lbx = dbx * c - dby * s, lby = dbx * s + dby * c;
  return segmentHitsRect(lax, lay, lbx, lby, -(p.w || 0) * 0.5, -(p.h || 20) * 0.5, p.w || 0, p.h || 20);
}

function pointHitsPlat(px, py, p) {
  if (p.type === "bumper") {
    const bx = p.x + (p.w || (p.r || 30) * 2) * 0.5;
    const by = p.y + (p.h || (p.r || 30) * 2) * 0.5;
    const br = (p.r || Math.min(p.w || 60, p.h || 60) * 0.5) + 4;
    return (px - bx) * (px - bx) + (py - by) * (py - by) <= br * br;
  }
  if (p.type === "rotating" && p._rotAngle) {
    const cx = p.x + (p.w || 0) * 0.5;
    const cy = p.y + (p.h || 20) * 0.5;
    const c = Math.cos(-p._rotAngle);
    const s = Math.sin(-p._rotAngle);
    const dx = px - cx, dy = py - cy;
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    return Math.abs(lx) <= (p.w || 0) * 0.5 && Math.abs(ly) <= (p.h || 20) * 0.5;
  }
  return px >= p.x && px <= p.x + (p.w || 0) && py >= p.y && py <= p.y + (p.h || 14);
}

function getLineOfSightKind(ax, ay, bx, by, plats, boxes = null, stage = null) {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return "clear";
  const ice = stage && stage._iceTerrain && stage._iceTerrain.hasIce ? stage._iceTerrain : null;
  const allPlats = (stage && Array.isArray(stage.platforms)) ? stage.platforms : plats;
  let hitThin = false;
  let hitBreakable = false;
  for (let i = 0; i < allPlats.length; i++) {
    const p = allPlats[i];
    if (!p || p._broken || p._hidden) continue;
    if (ice && (p.type === "glass" || p.breakable)) continue;
    if (p.type === "bumper") {
      const bcx = p.x + (p.w || (p.r || 30) * 2) * 0.5;
      const bcy = p.y + (p.h || (p.r || 30) * 2) * 0.5;
      const br = (p.r || Math.min(p.w || 60, p.h || 60) * 0.5) + 4;
      if (segmentHitsCircle(ax, ay, bx, by, bcx, bcy, br)) return "solid";
      continue;
    }
    if (p.type === "rotating" && p._rotAngle) {
      if (segmentHitsRotatingPlat(ax, ay, bx, by, p)) return "solid";
      continue;
    }
    if (p.type === "cloud") continue;
    const ph = p._isRock ? (p.h || 6) : (p.h || 20);
    if (segmentHitsRect(ax, ay, bx, by, p.x, p.y, p.w || 0, ph)) {
      if (p.type === "thin") hitThin = true;
      else if (p.type === "glass" || p.breakable) hitBreakable = true;
      else return "solid";
    }
  }
  let boxHits = 0;
  if (Array.isArray(boxes) && boxes.length > 0) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!b || b.broken || b.hp <= 0) continue;
      if (segmentHitsRect(ax, ay, bx, by, b.x, b.y, b.w || 50, b.h || 50)) boxHits++;
    }
  }
  if (ice) {
    const steps = Math.min(36, Math.max(5, Math.ceil(dist / 28)));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      if (ice.isSolid(ax + dx * t, ay + dy * t)) return "ice";
    }
  }
  if (hitBreakable) return "ice";
  if (hitThin) return "thin";
  if (boxHits === 1) return "box1";
  if (boxHits > 1) return "box";
  return "clear";
}

function hasLineOfSight(ax, ay, bx, by, plats, boxes = null, stage = null) {
  return getLineOfSightKind(ax, ay, bx, by, plats, boxes, stage) === "clear";
}

function hasCloseWallAhead(ax, ay, angle, dist, plats, boxes, stage = null) {
  if (dist <= 4) return false;
  const ex = ax + Math.cos(angle) * dist;
  const ey = ay + Math.sin(angle) * dist;
  return getLineOfSightKind(ax, ay, ex, ey, plats, boxes, stage) !== "clear";
}

function getGravReachMult(stage) {
  const g = stage && stage.gravity ? stage.gravity : 0.6;
  return g < 0.5 ? Math.min(2.0, Math.sqrt(0.6 / Math.max(0.18, g))) : 1;
}

function hasLandingAhead(cx, feetY, moveDir, plats, stage, reachMult = 1, jumpMult = 1) {
  const rm = Math.max(0.94, Math.min(1.08, reachMult));
  const jm = Math.max(0.94, Math.min(1.08, jumpMult));
  const maxDistNear = 240 * rm * getGravReachMult(stage);
  const climbScale = jm * jm;
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    const nearX = moveDir > 0 ? p.x : p.x + p.w;
    const farX = moveDir > 0 ? p.x + p.w : p.x;
    const distNear = (nearX - cx) * moveDir;
    const distFar = (farX - cx) * moveDir;
    if (distFar < 20 || distNear > maxDistNear) continue;
    const dy = p.y - feetY;
    if (dy < (distNear > 140 * rm ? -125 : -160) * climbScale || dy > 420) continue;
    const testX = Math.max(p.x + 12, Math.min(p.x + p.w - 12, cx + moveDir * Math.max(40, distNear + 20)));
    if (!hasSolidPlatformAt(p, testX, stage)) continue;
    if (hasSpikeNear(testX, p.y, stage)) continue;
    // Skip the floor we are standing on (it "continues" behind our feet).
    if (cx >= p.x - 4 && cx <= p.x + p.w + 4 && Math.abs(dy) <= 16) continue;
    // A huge low floor under our feet must not shadow a closer platform ahead
    // (e.g. standing on p13, T_left is 90 below across a 120px gap while floor2
    // sits 370 below everywhere): prefer similar height, then nearest.
    const score = Math.abs(dy) * 0.8 + Math.max(0, distNear);
    if (score < bestScore) {
      bestScore = score;
      best = { p, dist: Math.max(0, distNear), dy };
    }
  }
  return best;
}

function isThinPlat(p) {
  return !!(p && (p.type === "thin" || p.type === "cloud" || p.type === "bounce" || p.type === "rotating"));
}

function findBounceAt(x, y, plats, pad = 18) {
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (!p || p.type !== "bounce") continue;
    if (x >= p.x - pad && x <= p.x + p.w + pad && Math.abs(p.y - y) < 38) return p;
  }
  return null;
}

function hasBounceAt(x, y, plats, pad = 18) {
  return !!findBounceAt(x, y, plats, pad);
}

function hasPickupBlockingLine(ax, ay, bx, by, pickups, nowMs = 0) {
  if (!Array.isArray(pickups) || pickups.length === 0) return false;
  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (!p || p.collected || p.type === "blood_orb") continue;
    if (nowMs && p._spawnSafeUntil && nowMs < p._spawnSafeUntil) continue;
    const pw = p.w || 30;
    const ph = p.h || 18;
    if (segmentHitsRect(ax, ay, bx, by, p.x - 3, p.y - 3, pw + 6, ph + 6)) return true;
  }
  return false;
}

export { getSolidPlatforms, hasSolidPlatformAt, isPointOverPlatform, hasSpikeNear, hasCeilingSpikeAbove, getBoxAhead, getPickupCenter, hasLowCeilingAbove, getWallAhead, getBlockingPlatCornerAhead, findIceWallAhead, findNearestLethalHazard, findNearestSafePlatform, findHighestSafePlatform, findForwardHighPlatform, isInOwnBase, segmentHitsRect, getLineOfSightKind, hasLineOfSight, hasCloseWallAhead, getGravReachMult, hasLandingAhead, isThinPlat, findBounceAt, hasBounceAt, hasPickupBlockingLine };
