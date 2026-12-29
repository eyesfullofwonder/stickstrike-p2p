// Phase 2A (Decide - Survival): bounce flight, diagClimb, wall/ledge rescue, and hazard dodging.
import { isPointOverPlatform, hasSpikeNear, hasLowCeilingAbove, findNearestLethalHazard, findNearestSafePlatform, findHighestSafePlatform, getGravReachMult, isThinPlat, findBounceAt, hasBounceAt } from "./geometry.js";
import { DIAG_STOP_DIST, DIAG_LAND_INSET, DIAG_BONK_TOL, DIAG_BONK_WAIT_MS, pickBounceLanding, simAirLanding, simAirDashOk, findFirstPathEdge } from "./nav.js";

export function decideSurvival(ctx) {
  const {
    bot, room, now, stage, botDiff, effDodge, ai,
    bw, bh, cx, cy, feetY, worldW, worldH, isDontJump, hasAirJump,
    plats, botJumpMult, botExtraJumps, botReachMult, bounceCap,
    navPlats, navGraph, followNavTo, sdMargin, hasSawWalls, sawWallL, sawWallR, safeMinX, safeMaxX,
    hazardY, moveTowardX, underPlat
  } = ctx;
  if (bot.grounded && ai.bounceFlight) {
    ai.bounceFlight = null;
    if (ai.navEdge && ai.navEdge.mode === "bounce") ai.navEdge = null;
  }

  const maxAirJumps = 1 + botExtraJumps;
  const makePadLandingFlight = (land, pad, opts = {}) => {
    const minX = land.plat.x + 12;
    const maxX = land.plat.x + land.plat.w - 12;
    const sim0 = simAirLanding(cx, feetY, opts.groundedJump ? -15.5 * botJumpMult : (bot.dy || 0), bot.dx || 0, bot, stage, land.x, minX, maxX, land.y, navPlats, 0, now);
    return {
      landX: land.x,
      landMinX: minX,
      landMaxX: maxX,
      landY: land.y,
      targetIdx: navPlats.indexOf(land.plat),
      allowJump: maxAirJumps > 0,
      needJump: !sim0.ok,
      escaped: !!opts.escaped,
      fromHop: !!opts.groundedJump,
      padX: pad.x,
      padY: pad.y,
      padW: pad.w,
      padIdx: navPlats.indexOf(pad),
      startedAt: now,
      lastJumpAt: 0
    };
  };

  if (!bot.grounded && (bot.dy || 0) < -12 && (!ai.lastBounceAt || now - ai.lastBounceAt > 260)) {
    const pad = findBounceAt(cx, feetY + 36, plats, 28);
    if (pad) {
      const padIdx = navPlats.indexOf(pad);
      ai.lastBounceAt = now;
      const samePadLoop = !!(ai.lastPadBounceAt && now - ai.lastPadBounceAt < 4000 && ai.lastPadIdx === padIdx && padIdx >= 0);
      ai.bounceLoopCount = samePadLoop ? (ai.bounceLoopCount || 0) + 1 : 1;
      ai.lastPadIdx = padIdx;
      ai.lastPadBounceAt = now;
      ai.bounceFlight = null;
      ai.diagClimb = null;

      const goalPlatForBounce = ai.navGoalIdx >= 0 ? navPlats[ai.navGoalIdx] : null;
      let goalDir = 0;
      if (goalPlatForBounce) {
        const gx = goalPlatForBounce.x + goalPlatForBounce.w * 0.5;
        if (gx > pad.x + pad.w + 16) goalDir = 1;
        else if (gx < pad.x - 16) goalDir = -1;
      }
      const travelDir = (bot.dx || 0) < -0.4 ? -1 : (bot.dx || 0) > 0.4 ? 1 : (cx < pad.x + pad.w * 0.5 ? -1 : 1);

      if (ai.bounceLoopCount >= 2) {
        ai.bounceLoopCount = 0;
        ai.bounceAvoidUntil = now + 6000;
        if (padIdx >= 0) {
          const padEdges = navGraph[padIdx] || [];
          for (let ei = 0; ei < padEdges.length; ei++) {
            if (padEdges[ei].mode === "bounce") ai.badEdges.set(`${padIdx}_${padEdges[ei].to}_bounce`, now + 6000);
          }
          // Also stop walking back onto this pad for a while.
          for (let u = 0; u < navGraph.length; u++) {
            const ue = navGraph[u];
            if (!ue || u === padIdx) continue;
            for (let ei = 0; ei < ue.length; ei++) {
              if (ue[ei].to === padIdx && ue[ei].mode === "mount") ai.badEdges.set(`${u}_${padIdx}_mount`, now + 6000);
            }
          }
        }
        ai.navEdge = null;
        ai.navEdgeSince = 0;
        ai.navNextAt = 0;
        ai.bounceEscFlip = !ai.bounceEscFlip;
        const escDir = ai.bounceEscFlip ? -1 : 1;
        ai.bounceEscDir = escDir;
        ai.bounceEscUntil = now + 1800;
        ai.bounceEscPadX = pad.x;
        ai.bounceEscPadW = pad.w;
        ai.bounceFlight = null;
      } else {
        let flight = null;
        // followNavTo may already have advanced navEdge to the bounce edge leaving this pad,
        // or it may still point at the mount edge that walks onto the pad.
        let navBounceEd = null;
        if (padIdx >= 0 && ai.navGoalIdx >= 0 && ai.navGoalIdx !== padIdx) {
          if (ai.navEdge && ai.navEdge.mode === "bounce" && ai.navStartIdx === padIdx) {
            navBounceEd = ai.navEdge;
          } else if (ai.navEdge && ai.navEdge.mode === "mount" && ai.navEdge.to === padIdx) {
            const ed = findFirstPathEdge(padIdx, ai.navGoalIdx, cx, navPlats, navGraph, ai.badEdges, now, ai.laneY, botReachMult, botJumpMult, ai.laneWeight || 0.24, bounceCap, ai.routeSeed || 0, getGravReachMult(stage));
            if (ed && ed.mode === "bounce") navBounceEd = ed;
          }
        }
        if (navBounceEd && navPlats[navBounceEd.to]) {
          const dst = navPlats[navBounceEd.to];
          const minX = dst.x + 12;
          const maxX = dst.x + dst.w - 12;
          const sim0 = simAirLanding(cx, feetY, bot.dy || 0, bot.dx || 0, bot, stage, navBounceEd.landX, minX, maxX, dst.y, navPlats, 0, now);
          flight = {
            landX: navBounceEd.landX,
            landMinX: minX,
            landMaxX: maxX,
            landY: dst.y,
            targetIdx: navBounceEd.to,
            allowJump: maxAirJumps > 0,
            needJump: !sim0.ok,
            escaped: false,
            fromHop: false,
            padX: pad.x,
            padY: pad.y,
            padW: pad.w,
            padIdx,
            startedAt: now,
            lastJumpAt: 0
          };
          ai.navEdge = navBounceEd;
          ai.navStartIdx = padIdx;
          ai.navEdgeSince = now;
          ai.navNextAt = now + 700;
        }
        if (!flight) {
          const preferDir = goalDir || travelDir;
          const land = pickBounceLanding(pad, safeMinX, safeMaxX, hazardY, navPlats, stage, bounceCap, preferDir, 48);
          if (land) flight = makePadLandingFlight(land, pad);
        }
        ai.bounceFlight = flight;
      }
    }
  }

  if (bot.grounded) ai.wallClimbCount = 0;
  const lethal = findNearestLethalHazard(cx + (bot.dx || 0) * 5, cy + (bot.dy || 0) * 5, bot.grounded, stage, room.boxes);
  if (ai.bounceEscUntil && bot.grounded && now < ai.bounceEscUntil && ai.bounceEscDir) {
    const escPadL = ai.bounceEscPadX || 0;
    const escPadR = escPadL + (ai.bounceEscPadW || 0);
    const escOffPad = !hasBounceAt(cx, feetY, plats, 10) && (cx < escPadL - 24 || cx > escPadR + 24);
    if (escOffPad) {
      ai.bounceEscUntil = 0;
      ai.bounceEscDir = 0;
    }
  }
  if (ai.bounceFlight && !bot.grounded) {
    const fl = ai.bounceFlight;
    const flMaxY = Math.max(fl.landY, fl.padY || fl.landY);
    if ((bot.dy || 0) > 0 && feetY > flMaxY + 34) {
      ai.bounceFlight = null; // missed the landing; rescue logic takes over
    }
  }
  if (ai.diagClimb && !isDontJump) {
    // Abort diagonal climb immediately when lethal or urgent hazards appear so dodge logic takes over.
    const diagThreat = !!(
      lethal ||
      (room._suddenDeath && (cx < safeMinX || cx > safeMaxX)) ||
      (hazardY !== null && feetY > hazardY - 210) ||
      (room._lightningWarnTicks > 0 && Array.isArray(room._lightningXs) && room._lightningXs.some((lx) => Math.abs(cx - lx) < 76)) ||
      (Array.isArray(room.projectiles) && room.projectiles.some((pr) => pr && !pr.dead && (pr.type === "grenade" || pr.type === "freeze") && Math.hypot(cx - pr.x, cy - pr.y) < 175))
    );
    if (diagThreat) {
      ai.diagClimb = null;
      ai.diagCdUntil = now + 500;
    } else {
    // Diagonal under-ceiling climb controller (walk -> rise/bonk -> dash -> air jump -> wall jump -> land).
    const dg = ai.diagClimb;
    const dir = dg.dir;
    const tp = (dg.platRef && !dg.platRef._broken && !dg.platRef._hidden && plats.includes(dg.platRef))
      ? dg.platRef
      : plats.find((p) => p && Math.abs(p.x - dg.platX) <= 2 && Math.abs(p.y - dg.platY) <= 2 && Math.abs((p.w || 0) - dg.platW) <= 2);
    let dgDone = false;
    let dgAbort = false;
    if (!tp) {
      dgAbort = true;
    } else {
      // Keep live geometry synced for moving platforms.
      const stopDist = dg.stopDist !== void 0 ? dg.stopDist : DIAG_STOP_DIST;
      const landInset = dg.landInset !== void 0 ? dg.landInset : DIAG_LAND_INSET;
      dg.platRef = tp;
      dg.platX = tp.x;
      dg.platY = tp.y;
      dg.platW = tp.w || dg.platW;
      dg.platH = tp.h || dg.platH;
      dg.platTop = tp.y;
      dg.platBottom = tp.y + dg.platH;
      dg.edgeX = dir < 0 ? tp.x : tp.x + dg.platW;
      dg.stopX = dg.edgeX - dir * stopDist;
      dg.landX = dg.edgeX - dir * landInset;
      if (dg.floorRef && !dg.floorRef._broken && !dg.floorRef._hidden) {
        dg.floorY = dg.floorRef.y;
        dg.floorEnd = dir < 0 ? dg.floorRef.x : dg.floorRef.x + (dg.floorRef.w || 0);
      }
      if (bot.grounded && Math.abs(feetY - dg.platTop) <= 4 && cx >= dg.platX - 6 && cx <= dg.platX + dg.platW + 6) {
        dgDone = true;
      } else if (now - dg.startedAt > 9000) {
        dgAbort = true;
      } else {
        // Advance phases from the state at the start of this tick so the follow-up
        // input is issued on the very next tick (the air jump must fire right after
        // the dash ends and the wall jump as soon as the wall is grabbed).
        if (dg.phase === "dash" && dg.dashSeen && (bot.dashTimer || 0) <= 0) {
          dg.phase = "aj";
          dg.ajAt = now;
        }
        if (dg.phase === "aj" && now > dg.ajAt && (bot._jumpCount || 0) >= 2) {
          dg.phase = "land";
          dg.landAt = now;
        }
        if (dg.phase === "walk") {
          if (!bot.grounded || Math.abs(feetY - dg.floorY) > 10) {
            dgAbort = true;
          } else {
            const inward = (dg.floorEnd - cx) * dir;
            const canJump = (bot.dashCooldown || 0) <= 0 && now > (ai.nextJumpAt || 0) && maxAirJumps > 0;
            if (canJump && inward <= 6 && inward >= -14) {
              ctx.jump = true;
              if (dir > 0) ctx.right = true;
              else ctx.left = true;
              dg.phase = "rise";
              dg.t0 = now;
            } else {
              const tx = canJump ? dg.floorEnd + dir * 30 : dg.floorEnd - dir * 24;
              if (tx < cx - 6) ctx.left = true;
              else if (tx > cx + 6) ctx.right = true;
            }
          }
        } else if (dg.phase === "rise") {
          if (bot.grounded || feetY > dg.floorY + 24) {
            dgAbort = true;
          } else if (Math.abs(bot.dy || 0) <= 1.5 && Math.abs(feetY - (dg.platBottom + bh)) <= DIAG_BONK_TOL && cx + bw * 0.5 > dg.platX + 2 && cx - bw * 0.5 < dg.platX + dg.platW - 2) {
            // Head bonked the underside (or reached apex right beneath it): dash out past the platform edge.
            dg.phase = "dash";
            dg.bonkAt = now;
            dg.dashSeen = false;
            if (dir > 0) ctx.right = true;
            else ctx.left = true;
            if (bot.dashReleased !== false) ctx.dash = true;
          } else if ((cx - dg.stopX) * dir < 0) {
            if (dir > 0) ctx.right = true;
            else ctx.left = true;
          }
          if (dg.phase === "rise" && now - dg.t0 > 1400) dgAbort = true;
        } else if (dg.phase === "dash") {
          if (dir > 0) ctx.right = true;
          else ctx.left = true;
          if ((bot.dashTimer || 0) > 0) {
            dg.dashSeen = true;
          } else if (!dg.dashSeen) {
            if (bot.dashReleased !== false) ctx.dash = true;
            if (now - dg.bonkAt > DIAG_BONK_WAIT_MS) dgAbort = true;
          }
        } else if (dg.phase === "aj") {
          if (dir > 0) ctx.left = true;
          else ctx.right = true;
          ctx.jump = true;
          if (now - dg.ajAt > 120 && (bot._jumpCount || 0) < 2) dgAbort = true;
        } else if (dg.phase === "land") {
          if (bot.grounded || feetY > dg.floorY + 30) {
            dgAbort = true;
          } else {
            if (cx < dg.landX - 6) ctx.right = true;
            else if (cx > dg.landX + 6) ctx.left = true;
            if (bot.onWall && bot.wallDir && (bot.dy || 0) > -6.5 && (!dg.lastWjAt || now - dg.lastWjAt > 160)) {
              ctx.jump = true;
              dg.lastWjAt = now;
              dg.wjCount = (dg.wjCount || 0) + 1;
              if (dg.wjCount > 4) dgAbort = true;
            }
          }
          if (now - dg.landAt > 2600) dgAbort = true;
        }
      }
    }
    if (dgDone) {
      ai.diagClimb = null;
      ai.diagCdUntil = 0;
      ai.nextJumpAt = now + 140;
      ai.navEdge = null;
      ai.navStartIdx = -1;
      ai.navNextAt = 0;
      ai.climbCommitUntil = 0;
    } else if (dgAbort) {
      ai.diagClimb = null;
      ai.diagCdUntil = now + 900;
    } else {
      ctx.urgentMove = true;
    }
    }
  } else if (ai.bounceFlight && !bot.grounded) {
    const fl = ai.bounceFlight;
    const vy = bot.dy || 0;
    moveTowardX(fl.landX, 6);
    let doJump = false;
    if (fl.allowJump && vy >= -1.35 && vy <= 1.6 && hasAirJump && (!fl.lastJumpAt || now - fl.lastJumpAt > 170)) {
      const simNoJump = simAirLanding(cx, feetY, vy, bot.dx || 0, bot, stage, fl.landX, fl.landMinX, fl.landMaxX, fl.landY, navPlats, 0, now);
      if (!simNoJump.ok) doJump = true;
    }
    if (doJump) {
      ctx.jump = true;
      fl.lastJumpAt = now;
    } else if (vy > 0.6 && now > ai.dashCdUntil && Math.abs(fl.landX - cx) > 34) {
      const simNoDash = simAirLanding(cx, feetY, vy, bot.dx || 0, bot, stage, fl.landX, fl.landMinX, fl.landMaxX, fl.landY, navPlats, 0, now);
      if (!simNoDash.ok && simAirDashOk(cx, feetY, bot.dx || 0, bot, stage, fl.landX, fl.landMinX, fl.landMaxX, fl.landY, navPlats, now)) {
        ctx.dash = true;
        ai.dashCdUntil = now + 950;
      }
    }
    ctx.urgentMove = true;
  } else if (now < (ai.dropCommitUntil || 0) && bot.grounded && ai.floorPlat && ai.floorPlat.type === "thin") {
    ctx.crouch = true;
    ctx.jump = false;
    ctx.urgentMove = true;
  } else if (now < (ai.bounceEscUntil || 0) && ai.bounceEscDir) {
    if (ai.bounceEscDir > 0) ctx.right = true;
    else ctx.left = true;
    ctx.urgentMove = true;
  } else if (!isDontJump && !bot.grounded && now < (ai.climbCommitUntil || 0) && feetY > (ai.climbCommitY || 0) - 30) {
    // Stay committed to the platform we jumped for; otherwise long-range
    // enemy logic can yank the bot back mid-air and waste the jump.
    moveTowardX(ai.climbCommitX, 8);
    if (hasAirJump && bot.dy > -2.2 && bot.dy < 2.8 && feetY > (ai.climbCommitY || 0) + 4) {
      const simNo = simAirLanding(cx, feetY, bot.dy || 0, bot.dx || 0, bot, stage, ai.climbCommitX, ai.climbCommitX - 20, ai.climbCommitX + 20, ai.climbCommitY, navPlats, 0, now);
      if (!simNo.ok) ctx.jump = true;
    }
    ctx.urgentMove = true;
  } else if (!isDontJump && !lethal && now < (ai.wallVaultUntil || 0) && ai.wallVaultDir) {
    if (bot.grounded && feetY <= (ai.wallVaultTopY || 0) + 12) {
      ai.wallVaultUntil = 0;
    } else {
      if (ai.wallVaultDir > 0) ctx.right = true;
      else ctx.left = true;
      if (!bot.grounded && hasAirJump && bot.dy > -3.5 && feetY > (ai.wallVaultTopY || 0) + 2) {
        ctx.jump = true;
      }
      ctx.urgentMove = true;
    }
  } else if (!isDontJump && bot.onWall && bot.wallDir) {
    const hasCeil = plats.some((p) => p && !isThinPlat(p) && cx >= p.x - 16 && cx <= p.x + p.w + 16 && (p.y + (p.h || 20)) <= (bot.y || 0) + 18 && (p.y + (p.h || 20)) >= (bot.y || 0) - 75);
    const wantWallDrop = !!(ai.navEdge && (ai.navEdge.mode === "drop_edge" || ai.navEdge.mode === "drop_thin"));
    const canClimbWall = !hasCeil && !wantWallDrop && (ai.wallClimbCount || 0) < 3;
    if (canClimbWall) {
      if (!ai.lastWallJumpAt || now - ai.lastWallJumpAt > 170) {
        ctx.jump = true;
        ai.lastWallJumpAt = now;
        ai.wallClimbCount = (ai.wallClimbCount || 0) + 1;
      }
      ai.wallKickDir = -bot.wallDir;
      ai.wallKickUntil = now + 260;
    } else {
      ai.wallKickDir = bot.wallDir;
      ai.wallKickUntil = now + 380;
      ai.wallClimbCount = 0;
    }
    if (ai.wallKickDir > 0) ctx.right = true;
    else ctx.left = true;
    ctx.urgentMove = true;
  } else if (!isDontJump && now < ai.wallKickUntil && ai.wallKickDir !== 0) {
    if (ai.wallKickDir > 0) ctx.right = true;
    else ctx.left = true;
    ctx.urgentMove = true;
  } else if (!isDontJump && now < ai.climbBackUntil && feetY < worldH - 130) {
    if (bot.grounded && now >= ai.climbBackAt) {
      // Landed cleanly — cancel climbBack so it never overrides loot/combat into left-right oscillation on the ground.
      ai.climbBackUntil = 0;
    } else if (now < ai.climbBackAt) {
      if (ai.climbHopDir > 0) ctx.right = true;
      else ctx.left = true;
    } else {
      moveTowardX(ai.climbBackX, 12);
      if (!bot.grounded && bot.dy > -2.5) {
        ctx.jump = true;
      }
    }
    ctx.urgentMove = true;
  } else if (!isDontJump && now < ai.crossUntil && ai.crossDir !== 0 && feetY < worldH - 160) {
    if (!bot.grounded) ai.crossAirborne = true;
    if (bot.grounded && ai.crossAirborne) {
      // Finished the jump and touched down: clear cross state so we don't blindly run off the next ledge.
      ai.crossUntil = 0;
      ai.crossClimb = false;
      ai.crossAirborne = false;
      ai.crossLandX = 0;
    } else if (ai.crossClimb && ai.crossTargetY > 0) {
      if (bot.grounded && feetY <= ai.crossTargetY + 18) {
        ai.crossUntil = 0;
        ai.crossClimb = false;
        ai.crossAirborne = false;
        ai.crossLandX = 0;
      } else if (feetY > ai.crossTargetY + 6) {
        moveTowardX(ai.crossEntryX || cx, 10);
        if (hasAirJump && !bot.grounded && bot.dy > -2.5) {
          ctx.jump = true;
        }
      } else {
        moveTowardX(ai.crossLandX || (cx + ai.crossDir * 60), 8);
      }
      ctx.urgentMove = true;
    } else {
      if (ai.crossLandX) {
        const off = ai.crossLandX - cx;
        const pastFar = (ai.crossDir > 0 && off < -36) || (ai.crossDir < 0 && off > 36);
        if (pastFar) {
          // Only pull back until back inside the landing zone; deadzone=36 matches the threshold
          // so we never oscillate L-R on the crossLandX ± 36 knife edge.
          moveTowardX(ai.crossLandX, 36);
        } else if ((ai.crossDir > 0 && off > 12) || (ai.crossDir < 0 && off < -12)) {
          if (ai.crossDir > 0) ctx.right = true;
          else ctx.left = true;
        }
      } else if (ai.crossDir > 0) {
        ctx.right = true;
      } else {
        ctx.left = true;
      }
      const overFloorSpike = !bot.grounded && bot.dy > -1.0 && hasSpikeNear(cx, ai.crossTargetY || feetY, stage, 48);
      const needApexJump = !bot.grounded && bot.dy > -1.2 && ai.crossTargetY > 0 && feetY > ai.crossTargetY - 6;
      if (hasAirJump && (needApexJump || overFloorSpike || (!bot.grounded && bot.dy > 2.6 && !underPlat))) {
        ctx.jump = true;
      } else if (!bot.grounded && !underPlat && bot.dy > -1 && bot.dy < 7 && (ai.crossTargetY === 0 || feetY <= ai.crossTargetY + 45) && (!ai.crossLandX || Math.abs(cx - ai.crossLandX) > 110) && now > ai.dashCdUntil) {
        ctx.dash = true;
        ai.dashCdUntil = now + 950;
      }
      // Keep steering through the whole flight (dash + air jump can take longer than 620ms).
      if (!bot.grounded && feetY < (ai.crossTargetY > 0 ? ai.crossTargetY - 4 : worldH - 160)) ai.crossUntil = now + 140;
      ctx.urgentMove = true;
    }
  } else if (!bot.grounded && !(ai.navEdge && (ai.navEdge.mode === "drop_edge" || ai.navEdge.mode === "drop_thin") && navPlats[ai.navEdge.to] && cx >= navPlats[ai.navEdge.to].x + 8 && cx <= navPlats[ai.navEdge.to].x + navPlats[ai.navEdge.to].w - 8) && ((!underPlat && bot.dy > 2.0 && !(Math.abs(bot.dx || 0) > 1.5 && feetY < worldH - 220 && (isPointOverPlatform(cx + (bot.dx || 0) * 12, feetY, plats, 420, stage) || isPointOverPlatform(cx + (bot.dx || 0) * 20, feetY, plats, 420, stage)))) || feetY > worldH - 180)) {
    const rescue = findNearestSafePlatform(cx, feetY, plats, safeMinX, safeMaxX, hazardY, stage, hasAirJump ? 185 : 35, bot.dx || 0);
    if (rescue) {
      moveTowardX(rescue.landX, 8);
      if (hasAirJump && (bot.dy > 0.9 || feetY > rescue.y - 10)) {
        ctx.jump = true;
      } else if (Math.abs(rescue.landX - cx) > 36 && now > ai.dashCdUntil) {
        ctx.dash = true;
        ai.dashCdUntil = now + 900;
      }
      ctx.urgentMove = true;
    }
  }

  if (!ctx.urgentMove && lethal) {
    if (cx < lethal.x) ctx.left = true;
    else ctx.right = true;
    if (lethal.y >= cy - 12 && bot.grounded && !hasLowCeilingAbove(cx, feetY, plats) && now > ai.nextJumpAt) {
      ctx.jump = true;
      ai.nextJumpAt = now + 850;
    }
    if (lethal.d < 20 && now > ai.dashCdUntil) {
      ctx.dash = true;
      ai.dashCdUntil = now + 850;
    }
    ctx.urgentMove = true;
  }
  if (!ctx.urgentMove && !bot.grounded && (bot.dy || 0) > 2.5 && underPlat && underPlat.y - feetY < 150 && stage && Array.isArray(stage.spikes) && stage.spikes.length > 0) {
    // Only steer away if our predicted landing spot actually lands on a spike (never repel a bot leaping cleanly past it!).
    const ticksToLand = Math.max(2, Math.min(12, Math.round((underPlat.y - feetY) / Math.max(3, bot.dy || 3))));
    const predX = cx + (bot.dx || 0) * ticksToLand;
    if (hasSpikeNear(predX, underPlat.y, stage, 20)) {
      const leftSafe = predX - 68 > underPlat.x + 12 && !hasSpikeNear(predX - 68, underPlat.y, stage, 24);
      const rightSafe = predX + 68 < underPlat.x + underPlat.w - 12 && !hasSpikeNear(predX + 68, underPlat.y, stage, 24);
      if (leftSafe && !rightSafe) ctx.left = true;
      else if (rightSafe && !leftSafe) ctx.right = true;
      else if (cx < underPlat.x + underPlat.w * 0.5) ctx.right = true;
      else ctx.left = true;
      if (hasAirJump && !isDontJump && underPlat.y - feetY < 90) {
        ctx.jump = true;
      }
      ctx.urgentMove = true;
    }
  }

  if (!ctx.urgentMove && (room._suddenDeath || hasSawWalls)) {
    const dashL = Math.max(room._suddenDeath ? sdMargin + 50 : -999, hasSawWalls ? sawWallL + 75 : -999);
    const dashR = Math.min(room._suddenDeath ? worldW - sdMargin - 50 : 99999, hasSawWalls ? sawWallR - 75 : 99999);
    if (cx < safeMinX) {
      ctx.right = true;
      ctx.urgentMove = true;
      if (cx < dashL && now > ai.dashCdUntil) {
        ctx.dash = true;
        ai.dashCdUntil = now + 950;
      }
    } else if (cx > safeMaxX) {
      ctx.left = true;
      ctx.urgentMove = true;
      if (cx > dashR && now > ai.dashCdUntil) {
        ctx.dash = true;
        ai.dashCdUntil = now + 950;
      }
    }
  }

  if (!ctx.urgentMove && hazardY !== null && feetY > hazardY - 235) {
    const highP = findHighestSafePlatform(cx, plats, safeMinX, safeMaxX, hazardY);
    if (highP) {
      const hx = highP.x + highP.w * 0.5;
      if (!followNavTo(hx, highP.y)) {
        moveTowardX(hx, 22);
        if (highP.y < feetY - 24 && bot.grounded && now > ai.nextJumpAt) {
          ctx.jump = true;
          ai.nextJumpAt = now + 850;
        }
      }
      ctx.urgentMove = true;
    }
  }

  if (!ctx.urgentMove && stage.mutator === "black_hole") {
    const bh = room._blackHole || stage.blackHole;
    if (bh) {
      const bhx = bh.x;
      const bhy = bh.y;
      const bhr = bh.r || 60;
      const dBh = Math.hypot(cx - bhx, cy - bhy);
      if (dBh < bhr * 2.6) {
        if (cx < bhx) ctx.left = true;
        else ctx.right = true;
        if (cy > bhy - 20) ctx.jump = true;
        if (dBh < bhr * 1.6 && now > ai.dashCdUntil) {
          ctx.dash = true;
          ai.dashCdUntil = now + 900;
        }
        ctx.urgentMove = true;
      }
    }
  }

  if (!ctx.urgentMove && room._lightningWarnTicks > 0 && Array.isArray(room._lightningXs)) {
    if (!ai._skyLightRolls) ai._skyLightRolls = new WeakMap();
    for (let i = 0; i < room._lightningXs.length; i++) {
      const lx = room._lightningXs[i];
      if (Math.abs(cx - lx) < 76) {
        if (cx < lx) ctx.left = true;
        else ctx.right = true;
        if (!ai._skyLightRolls.has(room._lightningXs)) {
          ai._skyLightRolls.set(room._lightningXs, Math.random() < effDodge);
        }
        if (ai._skyLightRolls.get(room._lightningXs) && now > ai.dashCdUntil) {
          ctx.dash = true;
          ai.dashCdUntil = now + 850;
        }
        ctx.urgentMove = true;
        break;
      }
    }
  }

  if (!ctx.urgentMove && Array.isArray(room.boxes) && room.boxes.length > 0) {
    for (let i = 0; i < room.boxes.length; i++) {
      const b = room.boxes[i];
      if (!b || b.broken || b.hp <= 0) continue;
      if ((b.dy || 0) > 4.5 && b.y < (bot.y || 0) && (bot.y || 0) - b.y < 190) {
        const bx = b.x + (b.w || 40) * 0.5;
        if (Math.abs(cx - bx) < 46) {
          if (cx < bx) ctx.left = true;
          else ctx.right = true;
          if (now > ai.dashCdUntil) {
            ctx.dash = true;
            ai.dashCdUntil = now + 900;
          }
          ctx.urgentMove = true;
          break;
        }
      }
    }
  }

  if (!ctx.urgentMove && room._staffLightnings && room._staffLightnings.length > 0) {
    const reactTicks = botDiff === "hard" ? 32 : botDiff === "normal" ? 20 : 9;
    const reactChance = botDiff === "hard" ? 0.9 : botDiff === "normal" ? 0.55 : 0.14;
    if (!ai._staffLightRolls) ai._staffLightRolls = new WeakMap();
    for (let i = 0; i < room._staffLightnings.length; i++) {
      const st = room._staffLightnings[i];
      if ((st.warnTicks || 0) <= reactTicks && Math.abs(cx - st.x) < 68) {
        let roll = ai._staffLightRolls.get(st);
        if (!roll) {
          roll = {
            dodge: Math.random() < reactChance,
            dash: botDiff !== "easy" && Math.random() < (botDiff === "hard" ? 0.25 : 0.1)
          };
          ai._staffLightRolls.set(st, roll);
        }
        if (roll.dodge) {
          if (cx < st.x) ctx.left = true;
          else ctx.right = true;
          if (roll.dash && now > ai.dashCdUntil) {
            ctx.dash = true;
            ai.dashCdUntil = now + 950;
          }
          ctx.urgentMove = true;
          break;
        }
      }
    }
  }
  ctx.makePadLandingFlight = makePadLandingFlight;
  ctx.lethal = lethal;
}
