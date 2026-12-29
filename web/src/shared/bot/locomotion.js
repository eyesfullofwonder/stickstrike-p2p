// Single grounded locomotion safety controller:
// handles box/wall/bounce/gap jumping and two-sided ledge/spike safety without ledgeFlip ping-pong.
import {
  hasSolidPlatformAt, isPointOverPlatform, hasSpikeNear,
  getBoxAhead, getWallAhead, getBlockingPlatCornerAhead, hasLandingAhead, findBounceAt
} from "./geometry.js";
import { pickBounceLanding, simAirLanding } from "./nav.js";

export function applyGroundedLocomotion(ctx, lowCeilAbove) {
  const {
    bot, room, now, stage, ai, cx, cy, feetY,
    isDontJump, plats, botJumpMult, botExtraJumps, botReachMult, bounceCap,
    navPlats, myPlatIdx, safeMinX, safeMaxX, hazardY,
    makePadLandingFlight, enemy, wType, pickupTarget, crateTarget, pickupCenter
  } = ctx;

  if (!bot.grounded || !(ctx.left || ctx.right) || ai.diagClimb) return;

  const isJumpBlocked = (key) => {
    const rec = ai.failedJumps && ai.failedJumps.get(key);
    return !!(rec && rec.count >= 2 && now < rec.until);
  };

  const moveDir = ctx.right ? 1 : -1;
  const rawBoxAhead = crateTarget ? null : getBoxAhead(cx, feetY, moveDir, room.boxes);
  let boxAhead = rawBoxAhead;
  if (boxAhead) {
    const boxFarX = moveDir > 0 ? boxAhead.x + (boxAhead.w || 40) : boxAhead.x;
    const pickupBeforeBox = !!(pickupCenter && (pickupCenter.x - boxFarX) * moveDir < 8);
    if (now < (ai.crateBreakNoJumpUntil || 0) || isDontJump || lowCeilAbove || pickupBeforeBox) {
      boxAhead = null;
    }
  }
  if (boxAhead && now > ai.nextJumpAt) {
    ctx.jump = true;
    ai.nextJumpAt = now + 950;
  } else if (rawBoxAhead && (isDontJump || lowCeilAbove) && !rawBoxAhead.tnt && !rawBoxAhead.isTNT && rawBoxAhead.type !== "tnt") {
    const bx2 = rawBoxAhead.x + (rawBoxAhead.w || 50) * 0.5;
    const by2 = rawBoxAhead.y + (rawBoxAhead.h || 50) * 0.5;
    ai.aimAngle = Math.atan2(by2 - cy, bx2 - cx);
    if (!bot.weapon && !bot.isJuggernaut) {
      ctx.throwWep = true;
      ctx.shoot = false;
    } else if (wType !== "rocket" && wType !== "grenade" && wType !== "freeze") {
      if (wType === "hammer" && (bot._hammerCharge || 0) >= 16) ctx.shoot = false;
      else if (wType === "bow" && (bot._bowCharge || 0) >= 30) ctx.shoot = false;
      else ctx.shoot = true;
      ctx.throwWep = false;
    }
  }

  const rawWallAhead = !isDontJump ? (getWallAhead(cx, feetY, moveDir, plats) || getBlockingPlatCornerAhead(cx, bot.y || 0, feetY, moveDir, plats)) : null;
  const wallNearX = rawWallAhead ? (moveDir > 0 ? rawWallAhead.x : rawWallAhead.x + rawWallAhead.w) : 0;
  const pickupBeforeWall = !!(rawWallAhead && pickupCenter && pickupTarget.y >= feetY - 52 && (wallNearX - pickupCenter.x) * moveDir >= -6);
  const wallAhead = pickupBeforeWall ? null : rawWallAhead;
  const wallJumpKey = `${myPlatIdx}_${moveDir}_wall`;
  if (wallAhead && now > ai.nextJumpAt && !isJumpBlocked(wallJumpKey)) {
    ctx.jump = true;
    ai.nextJumpAt = now + 900;
    ai.wallVaultDir = moveDir;
    ai.wallVaultTopY = wallAhead.y;
    ai.wallVaultUntil = now + 780;
    ai.lastJumpMeta = { key: wallJumpKey, platIdx: myPlatIdx, x: cx, y: feetY, dir: moveDir, at: now };
  }

  const probeDist = 34 + Math.min(28, Math.abs(bot.dx || 0) * 3.5);
  const probeX = cx + moveDir * probeDist;
  const navWantsPad = !!(ai.navEdge && (ai.navEdge.mode === "mount" || ai.navEdge.mode === "bounce"));
  if (!navWantsPad && !isDontJump && !ai.bounceFlight && now > ai.nextJumpAt) {
    const padAhead = findBounceAt(probeX, feetY, plats, 10);
    if (padAhead) {
      const land = pickBounceLanding(padAhead, safeMinX, safeMaxX, hazardY, navPlats, stage, bounceCap, moveDir, 46);
      if (land && land.dir === moveDir) {
        ctx.jump = true;
        ai.nextJumpAt = now + 520;
        ai.bounceFlight = makePadLandingFlight(land, padAhead, { groundedJump: true });
      }
    }
  }

  const ice = stage && stage._iceTerrain && stage._iceTerrain.hasIce ? stage._iceTerrain : null;
  const hasFloorAt = (x) => !!(
    isPointOverPlatform(x, feetY, plats, 88, stage) ||
    (ice && ice.isSolid(x, feetY + 18))
  );
  const floorAhead = isPointOverPlatform(probeX, feetY, plats, 88, stage) || !!(ice && ice.isSolid(probeX, feetY + 18));
  const spikeAhead = hasSpikeNear(probeX, feetY, stage, 22);
  const walkOutUnderOverhang = spikeAhead && lowCeilAbove && !hasSpikeNear(cx + moveDir * 24, feetY, stage, 12);

  // Two-sided safe stop helper:
  // Never press opposite direction for 1 tick at a dead-end edge (causes 60Hz ping-pong).
  // Stop cleanly and report the blocked direction to decide_* so it chooses a different intent.
  const stopAtDeadEnd = () => {
    ctx.left = false;
    ctx.right = false;
    ai.strafeDir = 0;
    ai.blockedDir = moveDir;
    ai.blockedPlat = ai.floorPlat;
    ai.blockedX = cx;
    ai.blockedAt = now;
  };

  if ((!floorAhead || spikeAhead) && !walkOutUnderOverhang) {
    const wantDropDown = !spikeAhead && (
      (ai.navEdge && ai.navEdge.mode === "drop_edge") ||
      (enemy && ((enemy.y || 0) + (enemy.h || 50) * 0.5) > feetY + 85) ||
      (pickupTarget && pickupTarget.y > feetY + 25)
    );
    const safeBelow = wantDropDown ? isPointOverPlatform(probeX, feetY + 40, plats, 460, stage) : null;
    if (safeBelow && !hasSpikeNear(probeX, safeBelow.y, stage, 20)) {
      ctx.jump = false;
    } else if (isDontJump) {
      stopAtDeadEnd();
    } else if ((!enemy && !pickupTarget && !crateTarget && !ctx.urgentMove) || (!spikeAhead && ai._holdRangedPlat)) {
      stopAtDeadEnd();
      ai.nextWanderAt = Math.max(ai.nextWanderAt || 0, now + 900);
    } else {
      let landing = hasLandingAhead(cx, feetY, moveDir, plats, stage, botReachMult, botJumpMult);
      if (!landing && spikeAhead && floorAhead && typeof floorAhead === "object") {
        for (let d = 140; d <= 240; d += 20) {
          const lx = cx + moveDir * d;
          if (lx > floorAhead.x + 16 && lx < floorAhead.x + floorAhead.w - 16 && hasSolidPlatformAt(floorAhead, lx, stage) && !hasSpikeNear(lx, floorAhead.y, stage, 34)) {
            landing = { p: floorAhead, dist: d, dy: 0 };
            break;
          }
        }
      }
      const onNarrowPillar = !!(ai.floorPlat && (ai.floorPlat.w || 0) < 52 && (ai.floorPlat.h || 0) >= 75);
      const gapJumpKey = `${myPlatIdx}_${moveDir}_gap`;
      if (landing && (onNarrowPillar || !isJumpBlocked(gapJumpKey))) {
        const lp = landing.p;
        const lPad = lp ? Math.min(26, (lp.w || 40) * 0.25) : 16;
        const lMinX = lp ? lp.x + lPad : (cx + moveDir * Math.max(40, landing.dist));
        const lMaxX = lp ? lp.x + lp.w - lPad : (cx + moveDir * Math.max(90, landing.dist + 50));
        const lX = lp
          ? Math.max(lMinX, Math.min(lMaxX, cx + moveDir * Math.max(40, landing.dist + 36)))
          : (cx + moveDir * Math.max(60, landing.dist + 36));
        const lY = lp ? lp.y : feetY;
        const isUpwardJump = !!(lp && lp.y < feetY - 12);
        let simOk = true;
        // Validate gap jumps with physics (only skip for narrow-pillar escapes so bots never freeze there).
        if (lp && !onNarrowPillar) {
          const airJumps = 1 + (botExtraJumps || 0);
          const jumpVy = -15.5 * (botJumpMult || 1);
          const launchVx = moveDir * Math.max(Math.abs(bot.dx || 0), isUpwardJump ? 4.5 : 3.5);
          simOk = simAirLanding(cx, feetY, jumpVy, launchVx, bot, stage, lX, lMinX, lMaxX, lY, navPlats, 0, now).ok
            || (airJumps > 0 && simAirLanding(cx, feetY, jumpVy, launchVx, bot, stage, lX, lMinX, lMaxX, lY, navPlats, airJumps, now).ok);
        }
        if (!simOk) {
          stopAtDeadEnd();
          if (ai.navEdge && myPlatIdx >= 0) {
            ai.badEdges.set(`${myPlatIdx}_${ai.navEdge.to}_${ai.navEdge.mode}`, now + 6000);
            ai.navEdge = null;
          }
        } else if (now > ai.nextJumpAt && (onNarrowPillar || spikeAhead || landing.dist > 78 || (landing.dy < -12 && landing.dist > 28))) {
          ctx.jump = true;
          ai.nextJumpAt = now + (onNarrowPillar ? 420 : 900);
          ai.crossDir = moveDir;
          ai.crossClimb = false;
          ai.crossEntryX = cx;
          ai.crossLandX = lX;
          ai.crossTargetY = lY;
          ai.crossAirborne = false;
          ai.crossUntil = now + 540;
          if (!onNarrowPillar) ai.lastJumpMeta = { key: gapJumpKey, platIdx: myPlatIdx, x: cx, y: feetY, dir: moveDir, at: now };
        }
      } else if (onNarrowPillar && now > ai.nextJumpAt) {
        // Never freeze forever on top of a narrow pillar — hop off toward the current moveDir.
        ctx.jump = true;
        ai.nextJumpAt = now + 420;
      } else {
        stopAtDeadEnd();
        if (spikeAhead && ai.navEdge && ai.navStartIdx >= 0) {
          ai.badEdges.set(`${ai.navStartIdx}_${ai.navEdge.to}_${ai.navEdge.mode}`, now + 6000);
          ai.navEdge = null;
          ai.navNextAt = 0;
        }
        if (spikeAhead && bot.grounded && ai.floorPlat && ai.floorPlat.type === "thin" && enemy && ((enemy.y || 0) + (enemy.h || 50) * 0.5) > feetY + 20) {
          ctx.crouch = true;
          ai.dropCommitUntil = now + 520;
        }
      }
    }
  }
}
