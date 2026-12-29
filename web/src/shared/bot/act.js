// Phase 3 (Act): grounded obstacle/gap safety, stuck recovery, weapon fire-edge gating, aim & setInput.
import {
  isPointOverPlatform, hasSpikeNear, hasCeilingSpikeAbove,
  getBoxAhead, hasLowCeilingAbove, getWallAhead, findIceWallAhead,
  getLineOfSightKind, hasCloseWallAhead, hasLandingAhead, findBounceAt
} from "./geometry.js";
import { getWeaponCfg } from "./config.js";
import { applyGroundedLocomotion } from "./locomotion.js";

export function applyBotActions(ctx) {
  const {
    bot, room, now, stage, ai, bw, bh, cx, cy, feetY, worldW, worldH,
    isDontJump, plats, botJumpMult, botReachMult, myPlatIdx, safeMinX, safeMaxX, hazardY, underPlat,
    lethal,
    enemy, enemyDist, iHaveBomb, wType, hasAmmo, hasLoadedGun, archCfg,
    crateTarget, pickupCenter, enemyOnScreen, enemyVisible
  } = ctx;
  let pickupTarget = ctx.pickupTarget;
  if (bot.grounded) {
    const curStand = isPointOverPlatform(cx, feetY, plats, 28, stage);
    if (curStand) {
      if (curStand.type === "rotating" && Math.abs(Math.sin(curStand._rotAngle || 0)) > 0.52 && now > ai.nextJumpAt) {
        ctx.jump = true;
        ai.nextJumpAt = now + 420;
      } else if (curStand.type === "cloud" && curStand.fadeable && (curStand._fadeTimer || 0) > (curStand.fadeAfter || 120) * 0.45 && now > ai.nextJumpAt) {
        ctx.jump = true;
        ai.nextJumpAt = now + 420;
      } else if (curStand.type === "conveyor" && curStand.beltSpeed) {
        const bDir = Math.sign(curStand.beltSpeed);
        const beltEdge = bDir > 0 ? curStand.x + curStand.w - cx : cx - curStand.x;
        if (beltEdge < 95) {
          if (bDir > 0) {
            ctx.left = true;
            ctx.right = false;
          } else {
            ctx.right = true;
            ctx.left = false;
          }
          if (beltEdge < 48 && now > ai.nextJumpAt) {
            ctx.jump = true;
            ai.nextJumpAt = now + 450;
          }
        }
      }
    }
  }

  const lowCeilAbove = hasLowCeilingAbove(cx, bot.y || 0, plats, 42);
  // Track repeated failed jumps (landing back on the same spot/platform with no vertical or horizontal progress).
  if (bot.grounded && ai.lastJumpMeta && now - ai.lastJumpMeta.at > 260) {
    const jm = ai.lastJumpMeta;
    const stayedNearStart = jm.platIdx === myPlatIdx && Math.abs(cx - jm.x) < 62 && Math.abs(feetY - jm.y) < 30;
    if (stayedNearStart && ai.failedJumps) {
      const prev = ai.failedJumps.get(jm.key);
      const count = (prev && now < prev.until) ? prev.count + 1 : 1;
      ai.failedJumps.set(jm.key, { count, until: now + (count >= 2 ? 4500 : 2500) });
      if (count >= 2 && ai.navEdge && myPlatIdx >= 0) {
        ai.badEdges.set(`${myPlatIdx}_${ai.navEdge.to}_${ai.navEdge.mode}`, now + 6000);
        ai.navEdge = null;
      }
    } else if (!stayedNearStart && ai.failedJumps) {
      ai.failedJumps.delete(jm.key);
    }
    ai.lastJumpMeta = null;
  }
  applyGroundedLocomotion(ctx, lowCeilAbove);

  const movedThisTick = Math.abs((bot.x || 0) - ai.lastX);
  const waitingSpawnSafe = !!(pickupTarget && pickupTarget._spawnSafeUntil && now < pickupTarget._spawnSafeUntil);
  if (pickupTarget && pickupTarget === ai.lastPickupRef && !waitingSpawnSafe && pickupCenter) {
    const pkDist = Math.hypot(pickupCenter.x - cx, pickupCenter.y - cy);
    const blockedByWall = getLineOfSightKind(cx, cy, pickupCenter.x, pickupCenter.y, plats) === "solid";
    if (movedThisTick < 0.7 && (pkDist < 120 || blockedByWall)) {
      ai.pickupStuckTicks = (ai.pickupStuckTicks || 0) + 1;
      if (ai.pickupStuckTicks >= 26) {
        // Unreachable pickup wedged in a wall corner: abandon it instead of staring/jumping.
        ai.ignorePickupKey = `${pickupTarget.type}_${Math.round(pickupTarget.x / 30)}_${Math.round(pickupTarget.y / 30)}`;
        ai.ignorePickupUntil = now + 5000;
        ai.cachedPickup = null;
        ai.pickupRecalcAt = 0;
        ai.pickupStuckTicks = 0;
        ai.stuckTicks = 0;
        pickupTarget = null;
      }
    } else if (movedThisTick >= 0.7) {
      ai.pickupStuckTicks = 0;
    }
  } else {
    ai.pickupStuckTicks = 0;
    ai.lastPickupRef = pickupTarget;
  }

  const stuckMoveDir = ctx.right && !ctx.left ? 1 : ctx.left && !ctx.right ? -1 : 0;
  const stuckIceWall = stuckMoveDir ? findIceWallAhead(bot, bw, bh, stuckMoveDir, stage) : null;
  if ((ctx.left || ctx.right) && movedThisTick < 0.7) {
    ai.stuckTicks++;
    const suppressStuckJump = lowCeilAbove || now < (ai.crateBreakNoJumpUntil || 0) || waitingSpawnSafe || !!stuckIceWall || !!(crateTarget && crateTarget.d < 95);
    const hasJumpableAhead = !!(stuckMoveDir && (getBoxAhead(cx, feetY, stuckMoveDir, room.boxes) || getWallAhead(cx, feetY, stuckMoveDir, plats) || hasLandingAhead(cx, feetY, stuckMoveDir, plats, stage, botReachMult, botJumpMult)));
    const stuckJumpKey = `${myPlatIdx}_${stuckMoveDir}_stuck`;
    const stuckRec = ai.failedJumps && ai.failedJumps.get(stuckJumpKey);
    const stuckJumpBlocked = !!(stuckRec && stuckRec.count >= 2 && now < stuckRec.until);
    if (ai.stuckTicks >= 28 && bot.grounded && now > ai.nextJumpAt && !ai.diagClimb && !suppressStuckJump && !stuckJumpBlocked && hasJumpableAhead) {
      ctx.jump = true;
      ai.nextJumpAt = now + 850;
      ai.lastJumpMeta = { key: stuckJumpKey, platIdx: myPlatIdx, x: cx, y: feetY, dir: stuckMoveDir, at: now };
    }
    if (ai.stuckTicks >= 34 && !stuckIceWall) {
      if (ai.navEdge && myPlatIdx >= 0) {
        ai.badEdges.set(`${myPlatIdx}_${ai.navEdge.to}_${ai.navEdge.mode}`, now + 6500);
        ai.navEdge = null;
      }
      ai.strafeDir = -ai.strafeDir;
      ai.stuckTicks = 0;
    }
  } else {
    ai.stuckTicks = 0;
  }
  ai.lastX = bot.x || 0;

  const activelyTryingToMove = (ctx.left || ctx.right) && movedThisTick < 0.7;
  const sameLevelEnemy = !!(enemy && Math.abs((enemy.y + (enemy.h || 50) * 0.5) - cy) < 90);
  const fightingInPlace = !activelyTryingToMove && !!enemy && enemyVisible && sameLevelEnemy && enemyDist < (bot.weapon && bot.weapon.type !== "sword" && bot.weapon.type !== "hammer" ? 130 : 145);
  const stillOnPurpose = now < ai.campUntil || now < ai.watchUntil || now < ai.emoteUntil || ai._holdingWait || fightingInPlace || (ai._holdRangedPlat && enemyVisible && !activelyTryingToMove);
  if (!stillOnPurpose && !ai.diagClimb && (enemy || pickupTarget || crateTarget) && Math.hypot((bot.x || 0) - ai.lastPosX, (bot.y || 0) - ai.lastPosY) < 36) {
    ai.idleTicks++;
    if (ai.idleTicks >= 55) {
      if (ai.navEdge && myPlatIdx >= 0) {
        ai.badEdges.set(`${myPlatIdx}_${ai.navEdge.to}_${ai.navEdge.mode}`, now + 6500);
        ai.navEdge = null;
      }
      if (pickupTarget) {
        ai.ignorePickupKey = `${pickupTarget.type}_${Math.round(pickupTarget.x / 30)}_${Math.round(pickupTarget.y / 30)}`;
        ai.ignorePickupUntil = now + 5000;
      }
      const otherEnemies = room.fighters.filter((f) =>
        f && f.id !== bot.id && !f.isDead && !f.isSpectator && (!enemy || f.id !== enemy.id) &&
        !(f.buffPhantom > 0 && !(f._revealUntil && now < f._revealUntil)) &&
        !(room.modeType === "team" && bot.team && f.team === bot.team) &&
        !(room.isJuggernautRound && !bot.isJuggernaut && !f.isJuggernaut)
      );
      if (otherEnemies.length > 0) {
        ai.altTargetId = otherEnemies[Math.floor(Math.random() * otherEnemies.length)].id;
        ai.altTargetUntil = now + 4500;
      }
      let escDir = ai.strafeDir ? -ai.strafeDir : (cx < worldW * 0.5 ? 1 : -1);
      const escLandingFor = (d) => (!isDontJump ? hasLandingAhead(cx, feetY, d, plats, stage, botReachMult, botJumpMult) : null);
      const hasWalkEsc = (d) => !!isPointOverPlatform(cx + d * 42, feetY, plats, 88, stage);
      const canEsc = (d) => hasWalkEsc(d) || !!escLandingFor(d);
      if (!canEsc(escDir) && canEsc(-escDir)) escDir = -escDir;
      if (canEsc(escDir)) {
        ai.strafeDir = escDir;
        if (escDir > 0) {
          ctx.right = true;
          ctx.left = false;
        } else {
          ctx.left = true;
          ctx.right = false;
        }
        // Only leap when there is no walkable floor ahead and there is an actual landing across the gap.
        const escLand = !hasWalkEsc(escDir) ? escLandingFor(escDir) : null;
        if (escLand && now > ai.nextJumpAt) {
          ai.crossDir = escDir;
          ai.crossClimb = false;
          ai.crossEntryX = cx;
          ai.crossTargetY = escLand.p ? escLand.p.y : feetY;
          ai.crossLandX = Math.max(escLand.p.x + 16, Math.min(escLand.p.x + escLand.p.w - 16, cx + escDir * Math.max(40, escLand.dist + 40)));
          ai.crossAirborne = false;
          ai.crossUntil = now + 540;
          if (bot.grounded && !hasCeilingSpikeAbove(cx, bot.y || 0, stage)) {
            ctx.jump = true;
            ai.nextJumpAt = now + 900;
          }
        }
      }
      ai.idleTicks = 0;
      ai.lastPosX = bot.x || 0;
      ai.lastPosY = bot.y || 0;
    }
  } else {
    ai.idleTicks = 0;
    ai.lastPosX = bot.x || 0;
    ai.lastPosY = bot.y || 0;
  }

  if (now < ai.dropCommitUntil && (underPlat || feetY < worldH - 160) && !ai.diagClimb) {
    const onThinNow = bot.grounded && isPointOverPlatform(cx, feetY, plats, 24, stage)?.type === "thin";
    if (bot.grounded && !onThinNow) {
      ai.dropCommitUntil = 0;
    } else {
      ctx.jump = false;
      if (now < ai.dropCommitUntil - 240) {
        ctx.crouch = true;
      }
    }
  }

  if (isDontJump || hasCeilingSpikeAbove(cx, bot.y || 0, stage)) {
    ctx.jump = false;
  }

  if (stage.mutator === "wind_canyon" && room._windDir && bot.grounded && !ctx.jump) {
    const nearWindEdge = (room._windDir > 0 && cx > safeMaxX - 120) || (room._windDir < 0 && cx < safeMinX + 120);
    if (nearWindEdge) ctx.crouch = true;
  }

  // Break blocking ice walls ahead: only melee (free) or high-ammo automatic guns when stuck.
  // Never waste low-ammo, single-shot, or explosive weapons (grenade, AWP, revolver, shotgun, bow) on ice.
  if (!ctx.iceBreakAim && (ctx.left || ctx.right) && !ai.diagClimb) {
    const iceMoveDir = ctx.right && !ctx.left ? 1 : ctx.left && !ctx.right ? -1 : 0;
    const iceWall = iceMoveDir ? findIceWallAhead(bot, bw, bh, iceMoveDir, stage) : null;
    if (iceWall) {
      const wepCfg = getWeaponCfg(wType);
      const canKnifeOrMelee = !bot.weapon || !!wepCfg.melee;
      const isAutoGun = !!wepCfg.autoGun;
      const hasEnoughAmmoForIce = hasAmmo && !canKnifeOrMelee && !!wepCfg.iceShootable && (isAutoGun || (bot.weapon && bot.weapon.ammo >= 3));
      const canShootIce = hasEnoughAmmoForIce && (ai.stuckTicks >= 6 || (!!stage.iceCarves && ai.stuckTicks >= 4));
      if (canKnifeOrMelee || canShootIce) {
        ctx.iceBreakAim = iceWall;
        ctx.throwWep = false; // keep unarmed attack as knife slash (not heavy punch)
        if (wType === "hammer" && (bot._hammerCharge || 0) >= 16) ctx.shoot = false;
        else ctx.shoot = true;
        ai.aimAngle = Math.atan2(iceWall.y - cy, iceWall.x - cx);
      }
    }
  }

  if (ai._holdRangedPlat && !ctx.incomingThreat && !lethal) {
    ctx.dash = false;
  }
  if (ctx.dash && !ai.diagClimb && !ai.bounceFlight && (bot.grounded || underPlat)) {
    // A ground dash carries ~120px with no braking: only dash when the whole path
    // has floor under it (same height or lower within reach) and no bounce pad in
    // the way, otherwise the bot dashes straight off ledges or onto pads.
    const dDir = ctx.right && !ctx.left ? 1 : ctx.left && !ctx.right ? -1 : (bot.facing || 1);
    const navWantsPadDash = !!(ai.navEdge && (ai.navEdge.mode === "mount" || ai.navEdge.mode === "bounce"));
    const floorOkNear = !!isPointOverPlatform(cx + dDir * 64, feetY, plats, 88, stage);
    const floorOkMid = !!isPointOverPlatform(cx + dDir * 96, feetY, plats, 88, stage);
    const floorOkFar = !!isPointOverPlatform(cx + dDir * 132, feetY, plats, 88, stage);
    const spikeInPath = hasSpikeNear(cx + dDir * 64, feetY, stage, 18) ||
      hasSpikeNear(cx + dDir * 96, feetY, stage, 18) ||
      hasSpikeNear(cx + dDir * 132, feetY, stage, 18);
    if (!floorOkNear || !floorOkMid || !floorOkFar || spikeInPath || (!navWantsPadDash && findBounceAt(cx + dDir * 74, feetY, plats, 26))) {
      ctx.dash = false;
    }
  }

  if (ctx.jump) {
    ctx.dash = false;
    if (ai._prevUp) {
      ctx.jump = false;
    }
  } else if (bot.grounded) {
    ai.climbCommitUntil = 0;
  }
  ai._prevUp = ctx.jump;

  if (wType === "laser" && bot._laserState) {
    ctx.shoot = true;
  }
  const isHarpoonReel = !!(wType === "harpoon" && bot._harpoon && bot._harpoon.phase === "missed");
  const isAutoOrCharge = isHarpoonReel || !!getWeaponCfg(wType).autoOrCharge;
  if (ctx.shoot && !isAutoOrCharge && ai._prevAttack) {
    ctx.shoot = false;
  }
  if (ctx.shoot && !ai._prevAttack && enemy && enemyVisible) {
    ai.lastCombatAt = now;
    if (archCfg.repositionAfterShots > 0 && hasLoadedGun) {
      ai.skirmishShots = (ai.skirmishShots || 0) + 1;
      if (ai.skirmishShots >= archCfg.repositionAfterShots) {
        ai.skirmishShots = 0;
        ai.repositionDir = Math.random() < 0.5 ? -1 : 1;
        ai.repositionUntil = now + 1250;
      }
    }
  }
  ai._prevAttack = ctx.shoot;

  if (wType === "ice_staff" && !ctx.throwWep) {
    ctx.throwWep = true;
    ctx.isDiscardThrow = true;
  }

  if (ctx.throwWep && ai._prevThrow) {
    ctx.throwWep = false;
  }
  ai._prevThrow = ctx.throwWep;

  const keepEmoting = now < ai.emoteUntil && !ctx.urgentMove && !ctx.incomingThreat && !iHaveBomb && !room._suddenDeath && hazardY === null && bot.grounded && !(wType === "bow" && (bot._bowCharge || 0) > 0) && (!enemy || enemyDist > 190) && !(enemy && (enemy.lastFireTime || 0) > 0 && now - enemy.lastFireTime >= 0 && now - enemy.lastFireTime < 350 && enemyDist < 360);
  if (keepEmoting) {
    ctx.left = false;
    ctx.right = false;
    ctx.jump = false;
    ctx.crouch = false;
    ctx.dash = false;
    ctx.shoot = false;
    ctx.throwWep = false;
  } else if (ai.emoteUntil > 0 && now < ai.emoteUntil) {
    ai.emoteUntil = 0;
  }

  let targetAimDist = 190 + Math.sin(now * 0.0021 + ai.jitterPhase) * 55 + Math.cos(now * 0.0012 + ai.jitterPhase * 1.6) * 35;
  if (crateTarget) {
    targetAimDist = Math.max(45, crateTarget.d);
  } else if (ctx.iceBreakAim) {
    targetAimDist = Math.max(24, Math.hypot(ctx.iceBreakAim.x - cx, ctx.iceBreakAim.y - cy));
  } else if (enemy && enemyOnScreen && (enemyVisible || enemyDist < 520)) {
    targetAimDist = Math.min(720, Math.max(65, enemyDist));
  } else if (pickupCenter) {
    targetAimDist = Math.min(320, Math.max(70, Math.hypot(pickupCenter.x - cx, pickupCenter.y - cy)));
  }
  ai.aimDist = (ai.aimDist || targetAimDist) + (targetAimDist - (ai.aimDist || targetAimDist)) * 0.16;
  const aimDist = ai.aimDist;
  let finalAimAngle = ctx.discardAimAngle !== null
    ? ctx.discardAimAngle
    : ctx.iceBreakAim
      ? Math.atan2(ctx.iceBreakAim.y - cy, ctx.iceBreakAim.x - cx)
      : ai.aimAngle;
  if (ctx.throwWep && ctx.isDiscardThrow && hasCloseWallAhead(cx, cy, finalAimAngle, 145, plats, room.boxes)) {
    const openDirs = [-Math.PI * 0.32, -Math.PI * 0.68, -Math.PI * 0.5, 0, Math.PI];
    for (let di = 0; di < openDirs.length; di++) {
      if (!hasCloseWallAhead(cx, cy, openDirs[di], 130, plats, room.boxes)) {
        finalAimAngle = openDirs[di];
        break;
      }
    }
  }
  bot.setInput({
    left: ctx.left,
    right: ctx.right,
    up: ctx.jump,
    down: ctx.crouch,
    dash: ctx.dash,
    attack: ctx.shoot,
    throw: ctx.throwWep,
    emoteStr: ctx.triggerEmote,
    mousePos: {
      x: cx + Math.cos(finalAimAngle) * aimDist,
      y: cy + Math.sin(finalAimAngle) * aimDist
    }
  });
}
