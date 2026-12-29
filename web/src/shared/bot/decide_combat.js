// Phase 2C (Decide - Combat & Wander): perception, ballistic aiming, archetype movement, firing, and wander.
import { isPointOverPlatform, hasSpikeNear, findForwardHighPlatform, isInOwnBase, getLineOfSightKind, hasCloseWallAhead, hasBounceAt, hasPickupBlockingLine } from "./geometry.js";
import { getBowBallistics, getBowDrawTarget, solveBowAim, isArcClear, lerpAngle } from "./ballistics.js";
import { getPlatformIndexAt, findClimbWaypoint } from "./nav.js";
import { getWeaponCfg, getWeaponRangeBand, getPerceivedPos } from "./config.js";

export function decideCombatAndWander(ctx) {
  const {
    bot, room, now, stage, botDiff, cfg, prof, effDash, ai, justKilled,
    bw, bh, cx, cy, feetY, worldW, worldH, hasAirJump, isLongGunRole,
    plats, botJumpMult, botMaxClimb, navPlats, myPlatIdx, followNavTo,
    safeMinX, safeMaxX, hazardY, moveTowardX, underPlat,
    enemy, enemyDist, iHaveBomb, wType, hasAmmo, hasLoadedGun,
    unarmedVsArmed, outgunned, archName, archCfg, pickupTarget, pickupCenter, crateTarget
  } = ctx;
  let enemyOnScreen = false;
  let enemyVisible = false;
  if (enemy) {
    const arch = archName;
    const archRangeMult = archCfg.rangeMult;
    const archDashMult = archCfg.dashMult;
    const effRangeMult = prof.rangeMult * archRangeMult;
    if (enemyDist < 360) ai.lastCombatAt = now;
    const perc = getPerceivedPos(enemy, now, cfg.reactMs);
    const eh = perc.h;
    const ex = perc.x;
    const ey = perc.y;
    const leadMult = (wType === "awp" || wType === "laser") ? 0.1 : 1;
    let leadFrames = Math.min(20, enemyDist / 26) * cfg.lead * leadMult;
    const wepCfg = getWeaponCfg(wType);
    const isMelee = bot.isJuggernaut || !hasAmmo || !!wepCfg.melee;
    const enemyFrozen = (enemy.iceTimer || 0) > 8;
    const isExplosive = !!wepCfg.explosive;
    const isDemo = bot.perk === "demolition";
    const rangeBand = !isMelee ? getWeaponRangeBand(wType, effRangeMult, isDemo) : null;
    const isEmptyGun = !!(bot.weapon && bot.weapon.ammo <= 0 && wType !== "sword" && wType !== "hammer" && !(wType === "harpoon" && bot._harpoon) && !(wType === "laser" && bot._laserState));
    const enemyStandingPlat = isPointOverPlatform(ex, ey + eh * 0.5, plats, 26, stage);
    const enemyFeetPlat = enemyStandingPlat || isPointOverPlatform(ex, ey + eh, plats, 34, stage);
    // Bullets collide with thin platforms too, so LOS must not ignore them:
    // treating a thin platform as transparent made bots "see" enemies standing on
    // T/p16 from below, stand under them shooting the underside, and pace around.
    const enemyOnBreakable = !!(enemyStandingPlat && (enemyStandingPlat.type === "glass" || enemyStandingPlat.breakable));
    const isSpleef = stage.mutator === "spleef";
    let bowWantDraw = 90;
    let bowCurReachable = true;
    let bowUrgentShot = false;
    if (wType === "bow" && !isSpleef) {
      const ewNow = enemy.weapon && enemy.weapon.ammo > 0 ? enemy.weapon.type : null;
      const eCloseNow = !ewNow || ewNow === "sword" || ewNow === "hammer" || ewNow === "shotgun";
      const botHpFrac = (bot.health || 100) / (bot.maxHealth || 100);
      bowUrgentShot = !!(
        enemyDist < 220 ||
        (eCloseNow && enemyDist < 300) ||
        botHpFrac < 0.35 ||
        ctx.incomingThreat
      );
      bowWantDraw = getBowDrawTarget(enemyDist, bowUrgentShot);
      const curBall = getBowBallistics(bot._bowCharge || 0);
      const curSol = solveBowAim(ex - cx, ey - cy, curBall.speed, curBall.grav);
      bowCurReachable = curSol.reachable;
      if (!bowCurReachable) {
        // Not enough arrow speed to reach target yet: keep charging until reachable or max charge.
        for (let c = Math.max(bowWantDraw, bot._bowCharge || 0); c <= 90; c += 6) {
          const b = getBowBallistics(c);
          if (solveBowAim(ex - cx, ey - cy, b.speed, b.grav).reachable) {
            bowWantDraw = c;
            break;
          }
          bowWantDraw = 90;
        }
      }
      const planBall = getBowBallistics(Math.max(bot._bowCharge || 0, bowWantDraw));
      const planSol = solveBowAim(ex - cx, ey - cy, planBall.speed, planBall.grav);
      leadFrames = Math.min(34, planSol.flightTicks) * cfg.lead;
    }
    const aimX = ex + perc.dx * leadFrames;
    let aimY = (isSpleef || (enemyOnBreakable && hasAmmo && !isExplosive && wType !== "sword" && wType !== "hammer"))
      ? ey + eh * 0.5 + 14
      : ey + perc.dy * leadFrames * 0.45;
    let bowSolvedAngle = null;
    let ballisticSol = null;
    const wCfg = getWeaponCfg(wType);
    if (!isSpleef && wCfg.ballistic) {
      const b = wCfg.ballistic;
      const ball = b.dynamic === "bow" ? getBowBallistics(Math.max(bot._bowCharge || 0, bowWantDraw)) : b;
      const relX = aimX - cx;
      const effDx = b.minDxForOff > 0 && Math.abs(relX) > b.minDxForOff ? relX - Math.sign(relX) * b.barrelOff : relX;
      const sol = solveBowAim(effDx, aimY - cy, ball.speed, ball.grav);
      bowSolvedAngle = sol.angle;
      ballisticSol = { speed: ball.speed, grav: ball.grav, sol };
    }
    const muzzleY = cy + (bot.isCrouching ? 8 : -2);
    const realEx = (enemy.x || 0) + (enemy.w || 32) * 0.5;
    const realEy = (enemy.y || 0) + (enemy.h || 50) * 0.5;
    let losKind = getLineOfSightKind(cx, muzzleY, ex, ey, plats, room.boxes, isSpleef ? null : stage);
    if (losKind === "solid" && !isMelee && hasLoadedGun && Math.abs(ey - cy) < 90) {
      // Low floor rock clipping waist-height LOS: if upper-chest/head line is clear, aim slightly higher and shoot!
      if (getLineOfSightKind(cx, muzzleY - 8, ex, ey - 12, plats, room.boxes, isSpleef ? null : stage) === "clear") {
        aimY -= 12;
        losKind = "clear";
      }
    }
    let pickupBlockedShot = false;
    if (!isMelee && hasLoadedGun && wType !== "laser" && wType !== "lightning_staff" && wType !== "harpoon" && losKind === "clear" && Array.isArray(room.pickups) && room.pickups.length > 0) {
      const checkX = bowSolvedAngle !== null ? cx + Math.cos(bowSolvedAngle) * Math.min(180, enemyDist) : aimX;
      const checkY = bowSolvedAngle !== null ? muzzleY + Math.sin(bowSolvedAngle) * Math.min(180, enemyDist) : aimY;
      if (hasPickupBlockingLine(cx, muzzleY, checkX, checkY, room.pickups, now)) {
        const highY = ey - eh * 0.34;
        if (bowSolvedAngle === null && !hasPickupBlockingLine(cx, muzzleY, aimX, highY, room.pickups, now)) {
          aimY = highY;
        } else {
          // Floor weapon directly blocks the shot plane: hop to shoot cleanly over it!
          pickupBlockedShot = true;
          const isDontJumpMap = stage.mutator === "dont_jump" || stage.id === "dont_jump";
          if (bot.grounded && !isDontJumpMap) ctx.jump = true;
        }
      }
    }
    const isFullScreenArena = (stage.width || 1600) <= 1850;
    const inHumanView = isFullScreenArena || (Math.abs(ex - cx) <= 770 && Math.abs(ey - cy) <= 415);
    enemyOnScreen = inHumanView;
    const jitterScale = wCfg.lowJitter ? 0.35 : 1;
    const jitter = Math.sin(now * 0.006 + ai.jitterPhase) * cfg.aimJitter * jitterScale;
    const desiredAngle = (bowSolvedAngle !== null ? bowSolvedAngle : Math.atan2(aimY - muzzleY, aimX - cx)) + jitter;
    const isLaserPierce = wType === "laser" && hasAmmo && inHumanView;
    if (!crateTarget) {
      if (inHumanView || isLaserPierce) {
        ai.aimAngle = lerpAngle(ai.aimAngle, desiredAngle, cfg.aimLerp);
      } else {
        const lookAng = pickupCenter
          ? Math.atan2(pickupCenter.y - cy, pickupCenter.x - cx)
          : (ex >= cx ? 0 : Math.PI) + Math.sin(now * 0.002 + ai.jitterPhase) * 0.16;
        ai.aimAngle = lerpAngle(ai.aimAngle, lookAng, 0.1);
      }
    }
    const realLos = !isLaserPierce && !isSpleef ? getLineOfSightKind(cx, muzzleY, realEx, realEy, plats, null, stage) : "clear";
    const realWallBlocked = realLos === "solid" || realLos === "thin";
    const aimRayBlocked = !isLaserPierce && !isMelee && !isSpleef && hasCloseWallAhead(cx, muzzleY, ai.aimAngle, Math.min(140, Math.max(30, enemyDist - 24)), plats, null, stage);
    const arcClear = ballisticSol
      ? (ballisticSol.sol.reachable && isArcClear(cx, muzzleY, ballisticSol.sol.angle, ballisticSol.speed, ballisticSol.grav, ballisticSol.sol.flightTicks, plats, room.boxes, isSpleef ? null : stage))
      : false;
    const canLob = (wType === "grenade" || wType === "freeze") && losKind !== "ice" && !hasCloseWallAhead(cx, muzzleY, ai.aimAngle, 140, plats, room.boxes, stage) && (arcClear || (ballisticSol && ballisticSol.sol.reachable && losKind === "clear" && !realWallBlocked));
    const curAmmo = bot.weapon ? (bot.weapon.ammo || 0) : 0;
    const canShootThruSingleBox = hasLoadedGun && !isExplosive && wType !== "bow" && wType !== "harpoon" && losKind === "box1" && curAmmo >= 2 && !realWallBlocked && !aimRayBlocked;
    const canShootThruIceWall = hasLoadedGun && !isExplosive && wType !== "bow" && wType !== "harpoon" && losKind === "ice" && curAmmo >= 3 && Math.abs(ey - cy) < 85 && enemyDist < 620 && !realWallBlocked;
    const awpTowerCrateShot = wType === "awp" && hasAmmo && (losKind === "box" || losKind === "box1") && !!(ai.floorPlat && ai.floorPlat.w <= 340) && !realWallBlocked && !aimRayBlocked;
    const canSee = isMelee
      ? (losKind === "clear" && !realWallBlocked)
      : pickupBlockedShot
        ? false
        : (isLaserPierce || awpTowerCrateShot || canShootThruSingleBox || canShootThruIceWall)
          ? true
          : (wType === "grenade" || wType === "freeze")
            ? canLob
            : ballisticSol
              ? (arcClear && !aimRayBlocked)
              : (losKind === "clear" && !realWallBlocked && !aimRayBlocked);
    enemyVisible = canSee;
    if (canSee) ai.seenMoveUntil = now + 350;
    const canSeeMove = canSee || now < (ai.seenMoveUntil || 0);
    if (canSee && (!ai.prevCanSee || ai.spottedEnemyId !== enemy.id)) {
      ai.spottedEnemyId = enemy.id;
      ai.spottedAt = now;
    }
    ai.prevCanSee = canSee;
    const enemyReacted = !cfg.reactMs || now - (ai.spottedAt || 0) >= cfg.reactMs;
    const angleErr = Math.abs(Math.atan2(Math.sin(desiredAngle - ai.aimAngle), Math.cos(desiredAngle - ai.aimAngle)));
    const isPrecisionBallistic = !!wepCfg.precisionBallistic;
    const goodAngle = (isMelee && enemyDist < 44) || angleErr < (isMelee ? 0.95 : isPrecisionBallistic ? 0.08 + cfg.aimJitter * 0.5 : isLaserPierce ? 0.48 + cfg.aimJitter : 0.34 + cfg.aimJitter);

    const isSafeForPersonality = !ctx.urgentMove && !ctx.incomingThreat && !iHaveBomb && !room._suddenDeath && hazardY === null && bot.grounded;
    const pickEm = (list) => list[Math.floor(Math.random() * list.length)];

    if (justKilled && !ctx.incomingThreat && !iHaveBomb && !room._suddenDeath && bot.grounded && now > ai.emoteCdUntil) {
      // Only BM-emote after a kill when no other enemy is alive nearby (avoid emoting into a 1v4!).
      let nearbyEnemies = 0;
      for (let ei = 0; ei < room.fighters.length; ei++) {
        const ef = room.fighters[ei];
        if (!ef || ef.id === bot.id || ef.isDead || ef.isSpectator) continue;
        if (room.modeType === "team" && bot.team && ef.team === bot.team) continue;
        if (room.isJuggernautRound && !bot.isJuggernaut && !ef.isJuggernaut) continue;
        if (Math.hypot((ef.x || 0) - cx, (ef.y || 0) - cy) < 520) {
          nearbyEnemies++;
          break;
        }
      }
      if (nearbyEnemies === 0 && enemyDist > 520 && Math.random() < archCfg.bmChance) {
        ctx.triggerEmote = pickEm(archCfg.emotes);
        ai.emoteUntil = now + 900 + Math.random() * 450;
        ai.emoteCdUntil = now + 4500;
      }
    }

    if (!ctx.triggerEmote && isSafeForPersonality && enemy.currentEmote && enemyDist < 480 && now - (enemy.lastFireTime || 0) > 800 && now > ai.emoteCdUntil) {
      if ((botDiff !== "hard" || arch === "chill") && Math.random() < archCfg.friendlyChance * 0.28) {
        ctx.triggerEmote = pickEm(["wave", "dance", "salute", "sit"]);
        ai.emoteUntil = now + 1500 + Math.random() * 800;
        ai.emoteCdUntil = now + 3800;
      }
    }

    let isWatchingFight = false;
    if (isSafeForPersonality && !ctx.triggerEmote && wType !== "laser" && room.modeType === "ffa" && !room.isJuggernautRound && stage.id !== "warmup_arena" && enemyDist > 340 && (arch === "opportunist" || arch === "camper" || arch === "chill")) {
      const otherAlive = room.fighters.filter((f) => f && f.id !== bot.id && !f.isDead && !f.isSpectator);
      if (otherAlive.length >= 2) {
        let twoHealthyFighting = false;
        for (let a = 0; a < otherAlive.length; a++) {
          for (let b = a + 1; b < otherAlive.length; b++) {
            const dAB = Math.hypot((otherAlive[a].x || 0) - (otherAlive[b].x || 0), (otherAlive[a].y || 0) - (otherAlive[b].y || 0));
            if (dAB < 360) {
              const hpA = (otherAlive[a].health || 100) / (otherAlive[a].maxHealth || 100);
              const hpB = (otherAlive[b].health || 100) / (otherAlive[b].maxHealth || 100);
              if (hpA > 0.55 && hpB > 0.55) twoHealthyFighting = true;
            }
          }
        }
        const allowIdleWatch = stage.id !== "ice_prison" && !stage.iceCarves;
        if (twoHealthyFighting && allowIdleWatch) {
          if (now < ai.watchUntil) {
            isWatchingFight = true;
          } else if (now > ai.watchCdUntil && Math.random() < (arch === "opportunist" ? 0.12 : 0.08)) {
            ai.watchUntil = now + 2600 + Math.random() * 2200;
            ai.watchCdUntil = now + 6000;
            isWatchingFight = true;
            if (now > ai.emoteCdUntil && Math.random() < 0.65) {
              ctx.triggerEmote = pickEm(["sit", "taunt", "wave", "dance"]);
              ai.emoteUntil = now + 1700;
              ai.emoteCdUntil = now + 4500;
            }
          }
        }
      }
    }

    if (!ctx.triggerEmote && isSafeForPersonality && !isWatchingFight && room.modeType !== "team" && (stage.id === "warmup_arena" || enemyDist > 520) && now > ai.emoteCdUntil) {
      if (botDiff !== "hard" && Math.random() < archCfg.idleEmoteChance) {
        ctx.triggerEmote = pickEm(stage.id === "warmup_arena" ? ["wave", "dance", "sit", "flip", "flex", "spin"] : ["sit", "wave", "salute", "taunt"]);
        ai.emoteUntil = now + 1400 + Math.random() * 900;
        ai.emoteCdUntil = now + 5200;
      }
    }

    const standingPlatNow = isPointOverPlatform(cx, feetY, plats, 24, stage);
    const canCrouchSafe = !!(standingPlatNow && standingPlatNow.type !== "thin" && standingPlatNow.type !== "rotating" && standingPlatNow.type !== "cloud" && standingPlatNow.type !== "conveyor");
    const holdMaxDist = wType === "shotgun"
      ? 290
      : (wType === "grenade" || wType === "freeze")
        ? 580
        : Math.round((rangeBand ? rangeBand.fireMax : 1100) * archCfg.holdFireFrac);
    const isSniperWep = wType === "awp" || (arch === "camper" && hasLoadedGun && wType !== "shotgun" && wType !== "harpoon") || ((arch === "opportunist" || arch === "highground") && (wType === "bow" || wType === "laser" || wType === "lever" || wType === "sks"));
    const inCampRange = !rangeBand || (enemyDist >= rangeBand.min && enemyDist <= holdMaxDist);
    let isCamping = false;
    const allowCampHere = stage.id !== "ice_prison" && !stage.iceCarves;
    if (allowCampHere && isSafeForPersonality && !isWatchingFight && isSniperWep && hasAmmo && canCrouchSafe && inCampRange && enemyDist > 260) {
      if (now < ai.campUntil) {
        isCamping = true;
      } else if (canSee && now > ai.campCdUntil && Math.random() < (wType === "awp" || arch === "camper" ? 0.38 : 0.16)) {
        ai.campUntil = now + (arch === "camper" ? 4200 : 2400) + Math.random() * 2000;
        ai.campCdUntil = now + 4200 + Math.random() * 1800;
        isCamping = true;
      }
    }
    if (enemyDist < 220 || (rangeBand && (enemyDist < rangeBand.min || enemyDist > holdMaxDist)) || ctx.incomingThreat || !canCrouchSafe) {
      ai.campUntil = 0;
      isCamping = false;
    }

    if (!ctx.urgentMove) {
      const verticalGap = feetY - (ey + eh * 0.5);
      const standingPlat = standingPlatNow;
      const ewType = enemy.weapon && enemy.weapon.ammo > 0 ? enemy.weapon.type : null;
      const ewCfg = getWeaponCfg(ewType);
      const enemyHasLongGun = !!ewCfg.enemyLong;
      const enemyIsClose = !ewType || !!ewCfg.closeRole;
      const timeSinceCombat = now - (ai.lastCombatAt || 0);
      const canPatientHold = allowCampHere && !room._suddenDeath && hazardY === null && !ctx.incomingThreat && !iHaveBomb && bot.grounded && archCfg.holdWaitMs > 0 && timeSinceCombat < archCfg.holdWaitMs && enemyDist > 360 && enemyDist < 1100;
      const inOwnBase = isInOwnBase(cx, bot, stage, room);
      const tookDamageRecently = now - (ai.lastDamageAt || 0) < 2500;
      const bowEmpty = wType === "bow" && (!bot.weapon || (bot.weapon.ammo || 0) <= 0);
      const canCrouchSafeHere = canCrouchSafe && !inOwnBase && inHumanView && !tookDamageRecently && !ctx.incomingThreat && !bowEmpty;
      if (!canCrouchSafeHere || enemyDist < 260) {
        ai.campUntil = 0;
        isCamping = false;
      }
      const intentIsRetreat = ai.intent === "retreat" && inHumanView;
      const isPatientWaiting = canCrouchSafeHere && !intentIsRetreat && !canSee && canPatientHold && (
        (arch === "camper" && hasLoadedGun) ||
        (arch === "ambusher" && (hasLoadedGun || (standingPlat && standingPlat.y < worldH * 0.62)))
      );
      const wantHighGround = !intentIsRetreat && !inOwnBase && !room._suddenDeath && hazardY === null && !ctx.incomingThreat && !iHaveBomb && (
        now < (ai.highGroundCommitUntil || 0) ||
        (archCfg.preferHighGround && !canSeeMove) ||
        (room.modeType === "team" && ai.laneY < worldH * 0.35 && hasLoadedGun && !canSeeMove && enemyDist > 420 && feetY > worldH * 0.56)
      );
      let highGroundHandled = false;
      if (wantHighGround) {
        const topP = findForwardHighPlatform(cx, ex, plats, safeMinX, safeMaxX, worldW, worldH);
        if (topP && topP.y < feetY - 55) {
          if (now >= (ai.highGroundCommitUntil || 0)) ai.highGroundCommitUntil = now + 2400;
          highGroundHandled = followNavTo(topP.x + topP.w * 0.5, topP.y);
        } else {
          ai.highGroundCommitUntil = 0;
        }
      }
      if (isWatchingFight) {
        if (canCrouchSafeHere && now >= ai.emoteUntil) ctx.crouch = true;
      } else if (intentIsRetreat) {
        // Single source of truth: honor Utility AI "retreat" intent without letting highground/camp/nav override it.
        ai.highGroundCommitUntil = 0;
        ai.campUntil = 0;
        ai._holdingWait = false;
        const safeBackDist = unarmedVsArmed ? 460 : 420;
        if (enemyDist < safeBackDist) {
          const awayDir = cx < ex ? -1 : 1;
          if (ai.blockedDir !== awayDir) {
            if (awayDir < 0) ctx.left = true;
            else ctx.right = true;
          }
          if (enemyDist < 190 && now > ai.dashCdUntil) {
            ctx.dash = true;
            ai.dashCdUntil = now + 2600;
          }
        }
      } else if (isCamping && inHumanView) {
        ctx.crouch = true;
      } else if (isPatientWaiting) {
        // Camper / Ambusher holds current position and waits for the opponent to walk into sight (auto-breaks after holdWaitMs).
        ai._holdingWait = true;
        if (canCrouchSafe && (arch === "camper" || arch === "ambusher")) ctx.crouch = true;
      } else if (highGroundHandled) {
        // Highground archetype climbs to top vantage platform first.
      } else if (arch === "skirmisher" && now < (ai.repositionUntil || 0) && bot.grounded && !ctx.incomingThreat) {
        // Skirmisher hit-and-run: smoothly shift to a new angle after a burst of shots.
        if (ai.repositionDir < 0) ctx.left = true;
        else ctx.right = true;
      } else {
      // Enemy visible but standing on a different (nearby) platform: don't just
      // strafe on our own ledge — walk the nav path onto their platform first.
      // Never path straight toward an armed enemy while unarmed.
      let canHoldRangedShot = false;
      const enemyPlatIdx = getPlatformIndexAt(ex, ey + eh * 0.5, navPlats, stage, 120, true);
      canHoldRangedShot = !isMelee && hasLoadedGun && canSee && inHumanView && enemyDist <= holdMaxDist;
      ai._holdRangedPlat = canHoldRangedShot;
      const enemyOnOtherPlat = !canHoldRangedShot && enemyPlatIdx >= 0 && myPlatIdx >= 0 && enemyPlatIdx !== myPlatIdx && Math.abs(verticalGap) <= 110;
      const avoidOpenMeleeRush = !enemyFrozen && !!(ctx.matchup && ctx.matchup.meleeVsRangedFar && canSeeMove);
      const needNav = !((unarmedVsArmed || avoidOpenMeleeRush) && canSeeMove) && (!canSeeMove || !inHumanView || (!canHoldRangedShot && Math.abs(verticalGap) > (isMelee ? 75 : 210)) || (isMelee && !avoidOpenMeleeRush && !enemyFrozen && enemyDist > 130) || enemyOnOtherPlat);
      const usedNav = needNav ? followNavTo(ex, ey + eh * 0.5) : false;

      if (usedNav) {
      } else if ((outgunned || avoidOpenMeleeRush) && canSeeMove) {
        const safeBackDist = unarmedVsArmed ? 460 : avoidOpenMeleeRush ? 420 : 380;
        if (enemyDist < safeBackDist) {
          // Calmly back away from a stronger/longer-range weapon until at safe distance instead of rushing into fire.
          const awayDir = cx < ex ? -1 : 1;
          if (ai.blockedDir !== awayDir) {
            if (awayDir < 0) ctx.left = true;
            else ctx.right = true;
          }
          if (enemyDist < 190 && now > ai.dashCdUntil) {
            ctx.dash = true;
            ai.dashCdUntil = now + 2800;
          }
        }
      } else if (!inOwnBase && verticalGap > 65 && (!canSee || isMelee || enemyDist < 260)) {
        const climb = findClimbWaypoint(cx, feetY, ex, ey, plats, safeMinX, safeMaxX, stage, ai, now, botMaxClimb, ai.floorPlat, { bw, bh, jm: botJumpMult });
        if (climb) {
          if (climb.diag) {
            if (bot.grounded && now >= (ai.diagCdUntil || 0)) {
              ai.diagClimb = Object.assign({}, climb.diag, { phase: "walk", startedAt: now, t0: now, ticks: 0, dashSeen: false });
              ai.crossUntil = 0;
              ai.climbCommitUntil = 0;
              if (climb.diag.dir > 0) ctx.right = true;
              else ctx.left = true;
            } else {
              moveTowardX(climb.x, 14);
            }
            ctx.urgentMove = true;
          } else {
          moveTowardX(climb.x, 14);
          if (climb.shouldJump) {
            const climbKey = `${myPlatIdx}_${climb.x >= cx ? 1 : -1}_climb`;
            const climbRec = ai.failedJumps && ai.failedJumps.get(climbKey);
            const climbBlocked = !!(climbRec && climbRec.count >= 2 && now < climbRec.until);
            if (bot.grounded && now > ai.nextJumpAt && !climbBlocked) {
              ctx.jump = true;
              ai.nextJumpAt = now + 460;
              ai.lastJumpMeta = { key: climbKey, platIdx: myPlatIdx, x: cx, y: feetY, dir: climb.x >= cx ? 1 : -1, at: now };
              if (climb.hopDir) {
                ai.climbHopDir = climb.hopDir;
                ai.climbBackX = climb.backX;
                ai.climbBackAt = now + 220;
                ai.climbBackUntil = now + 760;
                ctx.urgentMove = true;
              } else {
                ai.climbCommitX = climb.x;
                ai.climbCommitY = climb.y;
                ai.climbCommitUntil = now + 1100;
              }
            } else if (hasAirJump && !bot.grounded && bot.dy > -2.2 && bot.dy < 2.8 && feetY > climb.y + 4) {
              ctx.jump = true;
            }
          }
          }
        } else {
          // No local climb from this floor. If the enemy is overhead (we're under
          // their platform) just hold; otherwise keep walking toward them. Pacing
          // under an unreachable enemy used to bounce back and forth over pads.
          const underEnemyPlat = enemyFeetPlat
            ? (cx >= enemyFeetPlat.x - 24 && cx <= enemyFeetPlat.x + enemyFeetPlat.w + 24)
            : (ey > feetY - 60);
          if (!underEnemyPlat && Math.abs(ex - cx) >= 150) {
            moveTowardX(ex, 24);
          }
        }
      } else if (verticalGap < -95 && standingPlat && (!canSee || isMelee) && !(isLongGunRole && enemyIsClose && canSee)) {
        if (standingPlat.type === "thin") {
          moveTowardX(ex, 18);
          if (!hasBounceAt(cx, feetY + 120, plats, 24)) {
            ctx.crouch = true;
            ai.dropCommitUntil = now + 520;
          }
        } else {
          const leftDrop = standingPlat.x - 28;
          const rightDrop = standingPlat.x + standingPlat.w + 28;
          const leftOk = leftDrop > safeMinX && !!isPointOverPlatform(leftDrop, feetY + 30, plats, 480, stage);
          const rightOk = rightDrop < safeMaxX && !!isPointOverPlatform(rightDrop, feetY + 30, plats, 480, stage);
          let dropX;
          if (leftOk && !rightOk) dropX = leftDrop;
          else if (rightOk && !leftOk) dropX = rightDrop;
          else dropX = Math.abs(cx - leftDrop) < Math.abs(cx - rightDrop) ? leftDrop : rightDrop;
          moveTowardX(dropX, 10);
        }
      } else if (enemyFrozen && canSee && enemyDist < 480 && (isMelee || wType === "freeze")) {
        // Enemy is frozen solid: safely rush in (and dash if mid-range) to punish with melee!
        const fDir = ex > cx ? 1 : -1;
        if (Math.abs(ex - cx) > 32 && ai.blockedDir !== fDir) {
          if (fDir < 0) ctx.left = true;
          else ctx.right = true;
        }
        if (enemyDist > 110 && enemyDist < 360 && now > ai.dashCdUntil) {
          ctx.dash = true;
          ai.dashCdUntil = now + 2200;
        }
      } else if (isLongGunRole && !enemyFrozen && canSee && enemyIsClose && enemyDist < Math.max(340, rangeBand ? rangeBand.min : 340)) {
        const backDir = cx < ex ? -1 : 1;
        if (ai.blockedDir !== backDir) {
          if (backDir < 0) ctx.left = true;
          else ctx.right = true;
          if (enemyDist < 155 && now > ai.dashCdUntil) {
            ctx.dash = true;
            ai.dashCdUntil = now + 2800;
          }
        }
      } else if (isMelee) {
        // Fluid melee combat rhythm: commit decisively when attack is ready,
        // micro-disengage while on attack cooldown vs another melee fighter (no jittery back-and-forth!).
        const isLongMelee = wType === "sword" || wType === "hammer";
        const meleeCdMs = wType === "sword" ? 680 : wType === "hammer" ? 900 : (bot._punchCd || 500);
        const onMeleeCd = ((bot.lastFireTime || 0) + meleeCdMs - now) > 90;
        const enemyIsMelee = !enemy.weapon || enemy.weapon.ammo <= 0 || enemy.weapon.type === "sword" || enemy.weapon.type === "hammer";
        const adx = Math.abs(ex - cx);
        const mDir = ex > cx ? 1 : -1;
        if (onMeleeCd && enemyIsMelee && !enemyFrozen && adx < 105 && Math.abs(ey - cy) < 65) {
          // Recovering from a swing vs melee opponent: brief spacing step back until cooldown is nearly ready.
          const backDir = -mDir;
          const hasSafeBack = ai.blockedDir !== backDir && !!isPointOverPlatform(cx + backDir * 44, feetY, plats, 80, stage) && !hasSpikeNear(cx + backDir * 44, feetY, stage, 20);
          if (hasSafeBack) {
            if (backDir < 0) ctx.left = true;
            else ctx.right = true;
          } else if (bot.grounded && !(stage.mutator === "dont_jump" || stage.id === "dont_jump") && now > ai.nextJumpAt) {
            ctx.jump = true;
            ai.nextJumpAt = now + 520;
          }
          ai.meleeMoving = true;
        } else {
          const strikeHoldDist = isLongMelee ? 46 : 34;
          if (adx > strikeHoldDist && ai.blockedDir !== mDir) {
            if (mDir < 0) ctx.left = true;
            else ctx.right = true;
          }
        }
        const hasOverdrive = (bot.buffOverdriveDashes || 0) > 0;
        if (!onMeleeCd && enemyDist > 110 && enemyDist < (hasOverdrive ? 310 : 240) && Math.random() < effDash * (hasOverdrive ? 0.06 : 0.012) && now > ai.dashCdUntil) {
          ctx.dash = true;
          ai.dashCdUntil = now + (hasOverdrive ? 260 : 2800);
        }
      } else if (!canSeeMove && !(isExplosive && enemyDist < 200)) {
        const cDir = ex > cx ? 1 : -1;
        if (ai.blockedDir !== cDir) moveTowardX(ex, 26);
      } else if ((bot.health || 100) < (bot.maxHealth || 100) * prof.retreatHp && enemyDist < 240) {
        const rDir = cx < ex ? -1 : 1;
        if (ai.blockedDir !== rDir) {
          if (rDir < 0) ctx.left = true;
          else ctx.right = true;
        }
      } else if (rangeBand) {
        // Combat spacing state machine with dual-threshold hysteresis (replaces retreatUntil & cornerEscape timers):
        // retreat: enter < min - 15, exit > min + 75
        // advance: enter > max + 35 (when not holding ranged shot), exit < max - 45
        const enterRetreat = rangeBand.min - 15;
        const exitRetreat = rangeBand.min + 75;
        const enterAdvance = rangeBand.max + 35;
        const exitAdvance = rangeBand.max - 45;
        let cMode = ai.combatMode || "hold";
        if (cMode === "retreat") {
          if (enemyDist > exitRetreat) cMode = "hold";
        } else if (cMode === "advance") {
          if (canHoldRangedShot || enemyDist < exitAdvance) cMode = "hold";
        } else {
          if (enemyDist < enterRetreat) cMode = "retreat";
          else if (enemyDist > enterAdvance && !canHoldRangedShot) cMode = "advance";
        }
        ai.combatMode = cMode;

        if (cMode === "advance") {
          const aDir = ex >= cx ? 1 : -1;
          if (ai.blockedDir !== aDir) {
            moveTowardX(ex, 28);
            ai.strafeDir = aDir;
          }
        } else if (cMode === "retreat") {
          const rawAway = Math.abs(cx - ex) < 42 ? (ai.strafeDir || (cx <= ex ? -1 : 1)) : (cx < ex ? -1 : 1);
          const hasRoomBehind = ai.blockedDir !== rawAway && !!isPointOverPlatform(cx + rawAway * 65, feetY, plats, 88, stage) && !hasSpikeNear(cx + rawAway * 65, feetY, stage, 22);
          if (hasRoomBehind) {
            if (rawAway < 0) ctx.left = true;
            else ctx.right = true;
            ai.strafeDir = rawAway;
            if (now < ai.nextStrafeAt) ai.nextStrafeAt = Math.max(ai.nextStrafeAt, now + 600);
            if (enemyDist < Math.max(115, rangeBand.min * 0.55) && now > ai.dashCdUntil && (isExplosive || isLongGunRole || enemyIsClose)) {
              ctx.dash = true;
              ai.dashCdUntil = now + 2600;
            }
          } else {
            // Backed against a dead-end edge/spike: if holding an explosive too close, jump/dash past or up to escape!
            if (isExplosive && enemyDist < 200) {
              const escapeDir = -rawAway;
              if (escapeDir < 0) ctx.left = true;
              else ctx.right = true;
              if (bot.grounded) ctx.jump = true;
              if (enemyDist < 130 && now > ai.dashCdUntil) {
                ctx.dash = true;
                ai.dashCdUntil = now + 2400;
              }
              ai.strafeDir = escapeDir;
            } else {
              ai.combatMode = "hold";
              ai.strafeDir = 0;
            }
          }
        } else {
          const holdPlat = standingPlat || underPlat;
          const activeStrafe = ctx.incomingThreat && ai.strafeDir === 0 ? (cx < ex ? -1 : 1) : ai.strafeDir;
          if (canHoldRangedShot && holdPlat) {
            if (!bot.grounded && !underPlat) {
              const platMid = holdPlat.x + holdPlat.w * 0.5;
              if (cx < holdPlat.x + 42 || cx > holdPlat.x + holdPlat.w - 42) moveTowardX(platMid, 24);
            } else if (bot.grounded && activeStrafe !== 0) {
              if (holdPlat.w < 130 || (activeStrafe < 0 && cx < holdPlat.x + 52) || (activeStrafe > 0 && cx > holdPlat.x + holdPlat.w - 52)) {
                ai.strafeDir = 0;
              } else if (ai.blockedDir !== activeStrafe) {
                if (activeStrafe < 0) ctx.left = true;
                else if (activeStrafe > 0) ctx.right = true;
                if ((bot.buffOverdriveDashes || 0) > 0 && canSee && enemyDist < 420 && now > ai.dashCdUntil && (ctx.incomingThreat || Math.random() < 0.035)) {
                  ctx.dash = true;
                  ai.dashCdUntil = now + 260;
                }
              }
            }
          } else if (activeStrafe !== 0 && ai.blockedDir !== activeStrafe) {
            if (activeStrafe < 0) ctx.left = true;
            else if (activeStrafe > 0) ctx.right = true;
          }
        }
      } else {
        if (enemyDist > 480 * effRangeMult) {
          moveTowardX(ex, 24);
          ai.strafeDir = ex >= cx ? 1 : -1;
        } else if (enemyDist < 145 * effRangeMult) {
          const away = cx < ex ? -1 : 1;
          if (away < 0) ctx.left = true;
          else ctx.right = true;
          ai.strafeDir = away;
        } else {
          const holdPlat = standingPlat || underPlat;
          const activeStrafe = ctx.incomingThreat && ai.strafeDir === 0 ? (cx < ex ? -1 : 1) : ai.strafeDir;
          if (canHoldRangedShot && holdPlat) {
            if (!bot.grounded) {
              // Land cleanly on our platform instead of drifting off the edge mid-air
              const platMid = holdPlat.x + holdPlat.w * 0.5;
              if (cx < holdPlat.x + 42 || cx > holdPlat.x + holdPlat.w - 42) moveTowardX(platMid, 16);
            } else if (activeStrafe !== 0) {
              if (cx < holdPlat.x + 48) ai.strafeDir = 1;
              else if (cx > holdPlat.x + holdPlat.w - 48) ai.strafeDir = -1;
              if (ai.strafeDir < 0) ctx.left = true;
              else if (ai.strafeDir > 0) ctx.right = true;
            }
          } else if (activeStrafe < 0) {
            ctx.left = true;
          } else if (activeStrafe > 0) {
            ctx.right = true;
          }
        }
      }
      }
    }

    const hp = bot._harpoon;
    if (wType === "harpoon" && hp) {
      if (hp.phase === "latched_wall" || hp.phase === "latched_fighter") {
        if (!bot._harpoonNeedRelease) ctx.shoot = true;
      } else if (hp.phase === "missed") {
        if (!bot._harpoonNeedRelease) ctx.shoot = true;
      }
    } else if (isLaserPierce && !iHaveBomb && !isWatchingFight) {
      // Laser pierces walls, ice, and crates — fire anytime within range and hold through charge/beam.
      if (bot._laserState || (goodAngle && enemyReacted)) {
        ctx.shoot = true;
      }
    } else if (wType === "lightning_staff" && hasAmmo && !iHaveBomb) {
      if (inHumanView && enemyDist < 880 && now > ai.chargeReleaseUntil && !bot._lightningNeedRelease) {
        if ((bot._lightningCharge || 0) < 30) {
          ctx.shoot = true;
        } else {
          ctx.shoot = false;
          ai.chargeReleaseUntil = now + 450;
        }
      }
    } else if (wType === "hammer" && (bot._hammerCharge || 0) > 0) {
      if ((bot._hammerCharge || 0) < 22 && enemyDist < 195) {
        ctx.shoot = true;
      } else {
        ctx.shoot = false;
      }
    } else if (wType === "bow" && !hasAmmo) {
      // Empty bow: drop immediately so bot picks up another weapon or uses melee.
      ctx.throwWep = true;
      ctx.isDiscardThrow = true;
      ctx.shoot = false;
    } else if (wType === "bow" && hasAmmo && !iHaveBomb && !isWatchingFight) {
      // Holding bow charge has no speed penalty or overcharge in game_logic/melee.js,
      // so keep the bow pre-drawn and only release when charge + line of sight + aim align.
      const charge = bot._bowCharge || 0;
      const bowBlockedNow = hasCloseWallAhead(cx, cy, ai.aimAngle, Math.min(72, enemyDist * 0.4), plats, room.boxes);
      const readyToFire = canSee && goodAngle && enemyReacted && inHumanView && !bowBlockedNow && enemyDist < 1450 && (bowCurReachable || charge >= 90);
      if (charge > 0 && readyToFire && charge >= bowWantDraw) {
        ctx.shoot = false;
        ai.chargeReleaseUntil = now + 80;
      } else if (now > ai.chargeReleaseUntil || charge > 0) {
        ctx.shoot = true;
      }
    } else if (isEmptyGun || wType === "ice_staff" || (wType === "freeze" && enemyFrozen && enemyDist < 240 && inHumanView)) {
      ctx.throwWep = true;
      if ((isEmptyGun || wType === "freeze") && canSee && enemy && !!enemy.weapon && enemyDist < 460 && inHumanView) {
        ai.aimAngle = Math.atan2(ey - cy, ex - cx);
        ctx.isDiscardThrow = false;
      } else {
        ctx.isDiscardThrow = true;
      }
    } else if (ctx.incomingThreat && (wType === "sword" || !bot.weapon) && !bot.isJuggernaut && Math.hypot(ctx.incomingThreat.x - cx, ctx.incomingThreat.y - cy) < 150 && Math.random() < Math.max(0.32, cfg.dodgeChance * 0.85)) {
      // Deflect/parry incoming projectile back with sword or knife!
      ai.aimAngle = Math.atan2(ctx.incomingThreat.y - cy, ctx.incomingThreat.x - cx);
      ctx.shoot = true;
      ctx.throwWep = false;
    } else if (cfg.blockBulletsWithThrow && ctx.incomingThreat && bot.weapon && wType !== "sword" && wType !== "hammer" && wType !== "ninjaStar" && wType !== "javelin" && wType !== "grenade" && wType !== "freeze" && Math.hypot(ctx.incomingThreat.x - cx, ctx.incomingThreat.y - cy) < 155 && Math.random() < cfg.dodgeChance * 0.55) {
      ai.aimAngle = Math.atan2(ctx.incomingThreat.y - cy, ctx.incomingThreat.x - cx);
      ctx.throwWep = true;
    } else if (crateTarget && !bot.weapon && !bot.isJuggernaut && crateTarget.d < 92 && (!enemy || enemyDist > 85)) {
      // Unarmed bot breaking a crate: keep right-click heavy stab (ctx.throwWep) intact instead of overwriting with left-click!
    } else if (canSee && goodAngle && enemyReacted && inHumanView && !iHaveBomb && !isWatchingFight) {
      if (wType === "javelin") {
        if (enemyDist < 88) {
          if (Math.random() < cfg.fireRateGate) ctx.shoot = true;
        } else if (enemyDist <= 780 && Math.random() < cfg.fireRateGate * 0.7) {
          ctx.throwWep = true;
        }
      } else if (wType === "portal_blue" || wType === "portal_orange") {
        if (enemyDist < 650) {
          ctx.throwWep = true;
          ctx.isDiscardThrow = true;
        }
      } else if (isMelee) {
        const meleeReach = bot.isJuggernaut ? 128 : wType === "hammer" ? 185 : wType === "sword" ? 88 : 68;
        const knifeHeavyReach = 84;
        if ((wType === "sword" || wType === "hammer") && !!enemy.weapon && (enemy.health || 100) <= 20 && enemyDist > meleeReach && enemyDist < 420 && Math.random() < cfg.fireRateGate * 0.85) {
          ai.aimAngle = Math.atan2(ey - cy, ex - cx);
          ctx.throwWep = true;
          ctx.shoot = false;
        } else if (!bot.weapon && !bot.isJuggernaut && enemyDist >= 56 && enemyDist < knifeHeavyReach && Math.random() < (enemyFrozen ? 0.90 : 0.72)) {
          // Knife heavy lunge (dx += 6) bridges the 56..84px gap cleanly for 2x damage!
          ctx.throwWep = true;
        } else if (enemyDist < meleeReach) {
          if (wType === "hammer") {
            ctx.shoot = true;
          } else if (!bot.weapon && !bot.isJuggernaut && Math.random() < (enemyFrozen ? 0.85 : 0.30)) {
            ctx.throwWep = true;
          } else if (Math.random() < cfg.fireRateGate) {
            ctx.shoot = true;
          }
        }
      } else if (isExplosive) {
        const expMin = wType === "freeze" ? (isDemo ? 165 : 145) : wType === "rocket" ? (isDemo ? 120 : 175) : (isDemo ? 125 : 185);
        const expMax = rangeBand ? rangeBand.fireMax : (wType === "rocket" ? 1450 : 820);
        const muzzleDist = wType === "freeze" ? (isDemo ? 155 : 140) : wType === "rocket" ? (isDemo ? 105 : 140) : (isDemo ? 120 : 155);
        const muzzleBlocked = hasCloseWallAhead(cx, cy, ai.aimAngle, muzzleDist, plats, room.boxes, stage);
        const aimingIntoFloor = (wType === "freeze" || wType === "grenade") && bot.grounded && Math.sin(ai.aimAngle) > 0.18;
        const fireP = isDemo ? Math.min(1, cfg.fireRateGate * 0.85) : cfg.fireRateGate * 0.65;
        if (enemyDist >= expMin && enemyDist <= expMax && !muzzleBlocked && !aimingIntoFloor && Math.random() < fireP) {
          ctx.shoot = true;
          ai.closeBombTicks = 0;
        } else if ((wType === "grenade" || wType === "freeze") && enemyDist < expMin) {
          if (wType === "freeze" && enemyFrozen && enemyDist < 120) {
            // Enemy is already frozen right next to us: drop freeze bomb immediately to knife-punish!
            ctx.throwWep = true;
            ctx.isDiscardThrow = true;
            ai.closeBombTicks = 0;
          } else {
            ai.closeBombTicks = (ai.closeBombTicks || 0) + 1;
            if (ai.closeBombTicks >= 50) {
              // Trapped too close to use bomb safely: drop it like a normal weapon so we can switch to melee immediately.
              ctx.throwWep = true;
              ctx.isDiscardThrow = true;
              ai.closeBombTicks = 0;
            }
          }
        } else {
          ai.closeBombTicks = 0;
        }
      } else if (wType === "blood_staff") {
        if ((bot.health || 100) > 34 && enemyDist < 950 && Math.random() < cfg.fireRateGate * 0.5) {
          ctx.shoot = true;
        } else if ((bot.health || 100) <= 34 && enemyDist < 420) {
          ctx.throwWep = true;
        }
      } else {
        const maxRange = rangeBand ? rangeBand.fireMax : 1350;
        if (enemyDist <= maxRange && Math.random() < cfg.fireRateGate) {
          ctx.shoot = true;
        }
      }
    }
    // Tactical TNT detonation: if an enemy is standing near a TNT box while we're safely away with a loaded gun, shoot the TNT!
    if (!ctx.shoot && hasLoadedGun && !isExplosive && wType !== "bow" && wType !== "harpoon" && !iHaveBomb && !isWatchingFight && inHumanView && Array.isArray(room.boxes) && room.boxes.length > 0) {
      for (let ti = 0; ti < room.boxes.length; ti++) {
        const tb = room.boxes[ti];
        if (!tb || tb.broken || tb.hp <= 0 || (!tb.isTNT && !tb.tnt && tb.type !== "tnt")) continue;
        const tbx = tb.x + (tb.w || 40) * 0.5;
        const tby = tb.y + (tb.h || 40) * 0.5;
        const myTntD = Math.hypot(tbx - cx, tby - cy);
        const enTntD = Math.hypot(tbx - ex, tby - ey);
        if (myTntD > 180 && myTntD < 920 && enTntD < 145) {
          const tntAng = Math.atan2(tby - cy, tbx - cx);
          const tntLos = getLineOfSightKind(cx, cy, tbx, tby, plats, room.boxes, stage);
          if (tntLos !== "solid" && !hasCloseWallAhead(cx, cy, tntAng, 55, plats, room.boxes, stage)) {
            ai.aimAngle = lerpAngle(ai.aimAngle, tntAng, Math.max(0.4, cfg.aimLerp));
            if (Math.abs(Math.atan2(Math.sin(ai.aimAngle - tntAng), Math.cos(ai.aimAngle - tntAng))) < 0.22) {
              ctx.shoot = true;
            }
            break;
          }
        }
      }
    }
    // Heavy recoil safety (AWP / shotgun / rocket): don't recoil yourself off a cliff or into spikes!
    if (ctx.shoot && (wType === "awp" || wType === "shotgun" || wType === "rocket")) {
      const kickDir = Math.cos(ai.aimAngle) >= 0 ? -1 : 1;
      const safeBack = !!isPointOverPlatform(cx + kickDir * 75, feetY, plats, 95, stage) && !hasSpikeNear(cx + kickDir * 75, feetY, stage, 24);
      if (!safeBack) {
        ctx.shoot = false;
        if (kickDir < 0) { ctx.right = true; ctx.left = false; }
        else { ctx.left = true; ctx.right = false; }
      }
    }
  } else if (!ctx.urgentMove) {
    if (wType === "bow" && hasAmmo && !iHaveBomb && !crateTarget && !pickupTarget && now > ai.chargeReleaseUntil) {
      // Pre-charge bow while patrolling so the bot is ready with a full-speed arrow on contact.
      ctx.shoot = true;
    }
    const curW = isPointOverPlatform(cx, feetY, plats, 32, stage);
    if (curW) {
      const wMin = Math.max(safeMinX, curW.x + 36);
      const wMax = Math.min(safeMaxX, curW.x + curW.w - 36);
      if (wMax > wMin + 24) {
        if (now < (ai.wanderPauseUntil || 0)) {
          // Calm pause at patrol waypoint instead of pacing end-to-end continuously.
        } else if (Math.abs(cx - ai.wanderX) < 34) {
          ai.wanderPauseUntil = now + 1400 + Math.random() * 1400;
          ai.wanderX = cx < (wMin + wMax) * 0.5
            ? wMax - Math.random() * Math.min(80, (wMax - wMin) * 0.35)
            : wMin + Math.random() * Math.min(80, (wMax - wMin) * 0.35);
          ai.nextWanderAt = ai.wanderPauseUntil + 2200 + Math.random() * 1400;
        } else {
          if (now > ai.nextWanderAt || ai.wanderX < wMin || ai.wanderX > wMax) {
            ai.wanderX = cx < (wMin + wMax) * 0.5
              ? wMax - Math.random() * Math.min(80, (wMax - wMin) * 0.35)
              : wMin + Math.random() * Math.min(80, (wMax - wMin) * 0.35);
            ai.nextWanderAt = now + 2400 + Math.random() * 1600;
          }
          const wDir = ai.wanderX > cx ? 1 : -1;
          if (ai.blockedDir === wDir) {
            ai.wanderPauseUntil = now + 1200;
            ai.wanderX = cx < (wMin + wMax) * 0.5 ? wMax : wMin;
            ai.nextWanderAt = ai.wanderPauseUntil + 2000;
          } else {
            moveTowardX(ai.wanderX, 24);
          }
        }
      } else {
        moveTowardX(curW.x + curW.w * 0.5, 14);
      }
    } else {
      if (now > ai.nextWanderAt || Math.abs(cx - ai.wanderX) < 35) {
        ai.wanderX = safeMinX + Math.random() * Math.max(80, safeMaxX - safeMinX);
        ai.nextWanderAt = now + 2200 + Math.random() * 1800;
      }
      moveTowardX(ai.wanderX, 24);
    }
    if (ctx.left || ctx.right) ai.aimAngle = lerpAngle(ai.aimAngle, ctx.right ? 0 : Math.PI, 0.12);
  }
  ctx.enemyOnScreen = enemyOnScreen;
  ctx.enemyVisible = enemyVisible;
}
