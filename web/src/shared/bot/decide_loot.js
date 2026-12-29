// Phase 2B (Decide - Targets & Loot): enemy selection, weapon/pickup/crate pursuit, and projectile dodge.
import { isPointOverPlatform, hasSpikeNear, getPickupCenter, getLineOfSightKind, hasLineOfSight, hasCloseWallAhead, isThinPlat, hasBounceAt, isInOwnBase } from "./geometry.js";
import { lerpAngle } from "./ballistics.js";
import { hashRouteJitter, findClimbWaypoint } from "./nav.js";
import { WEAPON_POWER, ARCHETYPE_CFG, getWeaponCfg, getWeaponPower } from "./config.js";
import { evaluateMatchup, selectUtilityIntent } from "./matchup.js";

export function decideTargetsAndLoot(ctx) {
  const {
    bot, room, now, stage, botDiff, cfg, prof, effDodge, ai,
    bw, bh, cx, cy, feetY, worldW, isDontJump, hasAirJump,
    plats, botJumpMult, botMaxClimb, followNavTo, safeMinX, safeMaxX,
    hazardY, moveTowardX
  } = ctx;
  let enemy = null;
  let enemyDist = Infinity;
  let bestEnemyScore = Infinity;
  let altEnemy = null;
  let altDist = Infinity;
  const isOpportunistFfa = ai.archetype === "opportunist" && room.modeType === "ffa" && !room.isJuggernautRound;
  for (let i = 0; i < room.fighters.length; i++) {
    const f = room.fighters[i];
    if (!f || f.id === bot.id || f.isDead || f.isSpectator) continue;
    if (room.isJuggernautRound) {
      if (!bot.isJuggernaut && !f.isJuggernaut) continue;
      if (bot.isJuggernaut && f.isJuggernaut) continue;
    } else if (room.modeType === "team" && bot.team && f.team === bot.team) {
      continue;
    }
    if (f.buffPhantom > 0 && !(f._revealUntil && now < f._revealUntil)) continue;
    const fcx = (f.x || 0) + (f.w || 32) * 0.5;
    const fcy = (f.y || 0) + (f.h || 50) * 0.5;
    const d = Math.hypot(fcx - cx, fcy - cy);
    if (now < ai.altTargetUntil && f.id === ai.altTargetId) {
      altEnemy = f;
      altDist = d;
    }
    let score = (isOpportunistFfa && d < 600 && (f.health || 0) / (f.maxHealth || 100) < 0.55) ? d * 0.6 : d;
    if (ai.lastEnemyId && f.id === ai.lastEnemyId) {
      score -= (now < (ai.enemyCommitUntil || 0)) ? 260 : 110; // target commitment prevents LOS-flicker switching
    }
    if (room.modeType === "team" && bot.team && d > 280) {
      // Spread team focus across lanes/targets instead of all 5 clumping onto 1 enemy.
      let mateFocus = 0;
      for (let m = 0; m < room.fighters.length; m++) {
        const tm = room.fighters[m];
        if (tm && tm.id !== bot.id && !tm.isDead && tm.team === bot.team && tm._ai && tm._ai.lastEnemyId === f.id) {
          mateFocus++;
        }
      }
      if (mateFocus >= 2) score += 240;
      if (d > 420 && ai.laneY) score += Math.abs(fcy - ai.laneY) * 0.35;
    }
    if (d < 1400) {
      const losKind = getLineOfSightKind(cx, cy, fcx, fcy, plats);
      if (losKind === "thin" && d > 260) score += 320;
      else if (losKind === "solid" && d > 200) score += 950;
    }
    if (score < bestEnemyScore) {
      bestEnemyScore = score;
      enemyDist = d;
      enemy = f;
    }
  }
  if (altEnemy) {
    enemy = altEnemy;
    enemyDist = altDist;
  }
  const nextEnemyId = enemy ? enemy.id : null;
  if (nextEnemyId !== ai.lastEnemyId) {
    ai.lastEnemyId = nextEnemyId;
    ai.enemyCommitUntil = nextEnemyId ? now + 750 : 0;
  }

  const hpHolderId = room._hotPotato && room._hotPotato.holderId ? room._hotPotato.holderId : null;
  const isHotPotato = stage.mutator === "hot_potato" && !!hpHolderId;
  const iHaveBomb = isHotPotato && hpHolderId === bot.id;
  const bombHolder = isHotPotato && !iHaveBomb
    ? room.fighters.find((f) => f.id === hpHolderId && !f.isDead)
    : null;

  if (!ctx.urgentMove && iHaveBomb && enemy) {
    const ex = (enemy.x || 0) + (enemy.w || 32) * 0.5;
    const ey = (enemy.y || 0) + (enemy.h || 50) * 0.5;
    if (!followNavTo(ex, ey)) {
      moveTowardX(ex, 12);
    }
    if (enemyDist > 110 && enemyDist < 340 && now > ai.dashCdUntil) {
      ctx.dash = true;
      ai.dashCdUntil = now + 900;
    }
    ctx.urgentMove = true;
  } else if (!ctx.urgentMove && bombHolder) {
    const bx = (bombHolder.x || 0) + (bombHolder.w || 32) * 0.5;
    const by = (bombHolder.y || 0) + (bombHolder.h || 50) * 0.5;
    const bd = Math.hypot(bx - cx, by - cy);
    if (bd < 340) {
      if (cx < bx) ctx.left = true;
      else ctx.right = true;
      if (bot.grounded && now > ai.nextJumpAt && bd < 110 && Math.abs(by - cy) < 48) {
        ctx.jump = true;
        ai.nextJumpAt = now + 700;
      }
      if (bd < 140 && now > ai.dashCdUntil) {
        ctx.dash = true;
        ai.dashCdUntil = now + 1000;
      }
      ctx.urgentMove = true;
    }
  }

  if (!ctx.urgentMove && stage.mutator === "kings_crown" && !room._crownHolderId) {
    const crownPlat = plats.find((p) => p._isCrown);
    if (crownPlat) {
      const crownX = crownPlat.x + crownPlat.w * 0.5;
      if (!followNavTo(crownX, crownPlat.y)) {
        moveTowardX(crownX, 18);
        if (crownPlat.y < feetY - 26 && isThinPlat(crownPlat)) ctx.jump = true;
      }
      ctx.urgentMove = true;
    }
  }

  const wType = bot.weapon ? bot.weapon.type : null;
  const hasAmmo = !!(bot.weapon && (bot.weapon.ammo > 0 || wType === "sword" || wType === "hammer"));
  const wepCfg = getWeaponCfg(wType);
  const isUtilityWep = !!wepCfg.utility;
  const isLowBloodStaff = wType === "blood_staff" && (bot.health || 100) <= 34;
  const hasLoadedGun = !!(bot.weapon && bot.weapon.ammo > 0 && wType !== "sword" && wType !== "hammer" && !isUtilityWep && !isLowBloodStaff);
  const mapHasBoxes = Array.isArray(room.boxes) && room.boxes.some((b) => b && !b.broken && b.hp > 0 && !b.tnt && !b.isTNT && b.type !== "tnt");
  const mapHasWeapons = !stage.noDrops || mapHasBoxes || (Array.isArray(room.pickups) && room.pickups.some((p) => p && !p.collected && p.type !== "__capsule__" && !p.capsuleType && !(p.type || "").startsWith("buff_") && p.type !== "blood_orb" && p.type !== "ice_staff"));
  const myWepPower = hasAmmo && !isUtilityWep && !isLowBloodStaff ? getWeaponPower(wType) : 0;
  const enemyWepPower = enemy && enemy.weapon && (enemy.weapon.ammo > 0 || enemy.weapon.type === "sword" || enemy.weapon.type === "hammer") ? (WEAPON_POWER[enemy.weapon.type] || 0) : 0;
  const iAmUnarmed = !hasAmmo || isUtilityWep || isLowBloodStaff;
  const enemyIsArmed = enemyWepPower > 0;
  const isTeamMode = room.modeType === "team";
  const canSeeEnemyApprox = !!(enemy && enemyDist < 1100 && getLineOfSightKind(cx, cy, (enemy.x || 0) + (enemy.w || 32) * 0.5, (enemy.y || 0) + (enemy.h || 50) * 0.5, plats) !== "solid");
  const isFullScreenLoot = (stage.width || 1600) <= 1850;
  const enemyInView = !!(enemy && (isFullScreenLoot || (Math.abs((enemy.x || 0) + (enemy.w || 32) * 0.5 - cx) <= 770 && Math.abs((enemy.y || 0) + (enemy.h || 50) * 0.5 - cy) <= 415)));
  const matchup = evaluateMatchup({
    bot,
    enemy,
    enemyDist,
    myWepType: wType,
    myWepPower,
    enemyWepPower,
    iAmUnarmed,
    enemyIsArmed,
    canSee: canSeeEnemyApprox && enemyInView,
    hpFrac: (bot.health || 100) / (bot.maxHealth || 100),
    enemyHpFrac: enemy ? (enemy.health || 100) / (enemy.maxHealth || 100) : 1,
    isTeamMode,
    enemyInView
  });
  const enemyIsFrozen = !!(enemy && (enemy.iceTimer || 0) > 8);
  const unarmedVsArmed = !bot.isJuggernaut && !enemyIsFrozen && iAmUnarmed && enemy && enemyIsArmed && (bot.perk !== "martial_artist" || enemyDist > 220);
  const enterOutgunned = !bot.isJuggernaut && !enemyIsFrozen && mapHasWeapons && enemy && (
    (unarmedVsArmed && enemyDist >= 210) ||
    matchup.meleeVsRangedFar ||
    (myWepPower <= 5.5 && enemyWepPower >= 7.5 && enemyDist > 260)
  );
  const keepOutgunned = !bot.isJuggernaut && !enemyIsFrozen && mapHasWeapons && enemy && (
    (unarmedVsArmed && enemyDist >= 130) ||
    (matchup.meleeVsRangedFar && enemyDist >= 180) ||
    (myWepPower <= 5.5 && enemyWepPower >= 7.5 && enemyDist > 190)
  );
  ai.isOutgunned = ai.isOutgunned ? !!keepOutgunned : !!enterOutgunned;
  const outgunned = ai.isOutgunned;
  const archName = ai.archetype || "chill";
  const archCfg = ARCHETYPE_CFG[archName] || ARCHETYPE_CFG.chill;
  if ((bot.health || 100) < (ai.lastHp || 100)) {
    ai.lastCombatAt = now;
    ai.lastDamageAt = now;
  }
  ai.lastHp = bot.health || 100;
  ai._holdingWait = false;

  const isLooterHungry = archName === "looter" && !bot.isJuggernaut && myWepPower < 7.0;
  const isTeamMeleeNeedGun = isTeamMode && !bot.isJuggernaut && matchup.isMelee && (matchup.enemyHasRanged || (room._roundTicks || 0) <= 600);
  const isMeleeNeedGun = !bot.isJuggernaut && matchup.isMelee;
  const isEarlyLoot = (room._roundTicks || 0) <= (archName === "looter" ? 300 : isTeamMode ? 360 : 180);
  const hungry = isEarlyLoot || !hasAmmo || outgunned || isLooterHungry || isTeamMeleeNeedGun || isMeleeNeedGun;
  const hasSelfHazardBomb = hasAmmo && !!wepCfg.selfBomb && bot.perk !== "demolition";
  const isRangedGunType = (t) => {
    if (!t) return false;
    const c = getWeaponCfg(t);
    return !c.melee && !c.utility && !c.selfBomb && getWeaponPower(t) >= 4;
  };
  const isMeleeOrWeakStarter = matchup.isMelee || wType === "javelin" || wType === "ninjaStar" || hasSelfHazardBomb;
  const isDisarmed = (bot.trapDisarm || 0) > 0;
  const wantsWeapon = mapHasWeapons && !bot.isJuggernaut && !isDisarmed && iAmUnarmed;
  const wantsRangedOverMeleeOrBomb = mapHasWeapons && !bot.isJuggernaut && !isDisarmed && isMeleeOrWeakStarter;
  const wantsUpgrade = mapHasWeapons && !bot.isJuggernaut && !isDisarmed && (wantsWeapon || wantsRangedOverMeleeOrBomb || outgunned || (myWepPower < 8.5 && now > ai.swapCdUntil));
  const hpFrac = (bot.health || 100) / (bot.maxHealth || 100);
  const wantsMedkit = hpFrac < 0.72;
  const urgentMedkit = hpFrac < 0.50;
  const TRAP_DISGUISE = {
    poison: "medkit",
    frostbite: "adrenaline",
    confusion: "overdrive",
    disarm: "phantom",
    jackinthebox: "aegis"
  };
  const GOOD_BUFFS = { medkit: true, aegis: true, overdrive: true, adrenaline: true, phantom: true };
  const readCapsuleBuff = (p) => {
    if (!p || (p.type !== "__capsule__" && !p.capsuleType)) return null;
    const raw = p.capsuleType || "";
    if (GOOD_BUFFS[raw]) return raw;
    if (TRAP_DISGUISE[raw]) {
      let perceived = ai.capsuleReads ? ai.capsuleReads.get(p) : undefined;
      if (perceived === undefined) {
        const avoidChance = cfg.avoidTraps ? 0.78 : 0.35;
        perceived = Math.random() < avoidChance ? "__trap__" : TRAP_DISGUISE[raw];
        if (ai.capsuleReads) ai.capsuleReads.set(p, perceived);
      }
      return perceived;
    }
    return null;
  };

  let pickupTarget = null;
  if (!ctx.urgentMove && Array.isArray(room.pickups) && room.pickups.length > 0) {
    const pickupsChanged = room.pickups.length !== (ai._lastPickupCount || 0);
    ai._lastPickupCount = room.pickups.length;
    let needPickupRecalc = pickupsChanged || now >= (ai.pickupRecalcAt || 0);
    if (!needPickupRecalc && ai.cachedPickup) {
      const cp = ai.cachedPickup;
      const cpc = getPickupCenter(cp);
      const cpKey = `${cp.type}_${cp.capsuleType || ""}_${Math.round(cp.x / 30)}_${Math.round(cp.y / 30)}`;
      const cpCap = readCapsuleBuff(cp);
      const cpIsBuff = !!(cpCap && cpCap !== "__trap__");
      const cpStaleBuff = (cpCap === "medkit" && !wantsMedkit) || (cpCap === "aegis" && bot.buffAegis) || (cpCap === "overdrive" && (bot.buffOverdriveDashes || 0) >= 2);
      const cpTooFarAfterEarly = !hungry && !cpIsBuff && (Math.abs(cpc.y - (feetY - 25)) > 65 || Math.hypot(cpc.x - cx, cpc.y - cy) > 240);
      const cpIsDiscarded = !!(ai.discardedType && now < ai.discardedUntil && cp.type === ai.discardedType && cp.ownerId === bot.id);
      const cpType = cp.type || "";
      const cpCfg = !cpIsBuff && cpType ? getWeaponCfg(cpType) : null;
      const cpEmpty = !!(cpCfg && !cpCfg.melee && !cpCfg.utility && typeof cp.ammo === "number" && cp.ammo <= 0);
      if (cp.collected || cp.grace === -999 || cpEmpty || cpStaleBuff || cpTooFarAfterEarly || cpIsDiscarded || (now < ai.ignorePickupUntil && ai.ignorePickupKey === cpKey)) {
        needPickupRecalc = true;
      } else {
        pickupTarget = cp;
      }
    }
    if (needPickupRecalc) {
      let bestPScore = Infinity;
      const pMult = prof.pickupMult || 1;
      for (let i = 0; i < room.pickups.length; i++) {
        const p = room.pickups[i];
        if (!p || p.collected) continue;
        const pc = getPickupCenter(p);
        if (pc.x < safeMinX || pc.x > safeMaxX) continue;
        if (hazardY !== null && pc.y > hazardY - 120) continue;
        // Skip loot sitting on / right above a bounce pad: grabbing it means bouncing on the pad.
        if (hasBounceAt(pc.x, pc.y + 12, plats, 26)) continue;
        const isCapsule = p.type === "__capsule__" || !!p.capsuleType;
        const capBuff = isCapsule ? readCapsuleBuff(p) : null;
        if (capBuff === "__trap__") continue;
        if (capBuff === "medkit" && !wantsMedkit) continue;
        if (capBuff === "aegis" && bot.buffAegis) continue;
        if (capBuff === "overdrive" && (bot.buffOverdriveDashes || 0) >= 2) continue;
        const isGoodBuff = !!capBuff;
        const isMedkitCap = capBuff === "medkit";
        const sameFloor = Math.abs(pc.y - (feetY - 25)) < 65;
        if (!hungry && !sameFloor && !isGoodBuff) continue;
        if (isDontJump && p.y + 30 < (bot.y || 0)) continue;
        const isOwnBaseHighBalcony = isTeamMode && p.y < feetY - 110 && isInOwnBase(pc.x, bot, stage, room) && ((pc.x - cx) * (bot.team === "red" ? 1 : -1) < 80);
        if (isOwnBaseHighBalcony) continue;
        if (p.y < feetY - 65) {
          const pPlat = isPointOverPlatform(pc.x, pc.y, plats, 80, stage);
          const allowSolidClimb = wantsWeapon || wantsRangedOverMeleeOrBomb || (urgentMedkit && isMedkitCap) || (isGoodBuff && !enemy);
          if (!pPlat || (!allowSolidClimb && !isThinPlat(pPlat)) || p.y < feetY - (allowSolidClimb ? Math.max(240, botMaxClimb) : 200)) continue;
          if (!allowSolidClimb && !hasLineOfSight(cx, cy, pc.x, pc.y, plats)) continue;
        } else if (getLineOfSightKind(cx, cy, pc.x, pc.y, plats) === "solid" && !wantsWeapon && !wantsRangedOverMeleeOrBomb && !(urgentMedkit && isMedkitCap)) {
          // Ignore pickups tucked behind solid walls/pillars so bots don't stare at the wall.
          continue;
        }
        const pKey = `${p.type}_${p.capsuleType || ""}_${Math.round(p.x / 30)}_${Math.round(p.y / 30)}`;
        if (now < ai.ignorePickupUntil && ai.ignorePickupKey === pKey) continue;
        if (p.y < feetY - 52 && !findClimbWaypoint(cx, feetY, pc.x, pc.y, plats, safeMinX, safeMaxX, stage, null, now, botMaxClimb, ai.floorPlat, { bw, bh, jm: botJumpMult })) continue;
        const pt = p.type || "";
        if (ai.discardedType && now < ai.discardedUntil && pt === ai.discardedType && p.ownerId === bot.id) continue;
        if (pt === "blood_orb" && (bot.perk !== "vampire" || p.orbSourceId === bot.id || (p.orbTeam && p.orbTeam === bot.team) || (bot.health || 0) >= (bot.maxHealth || 100))) continue;
        const isWep = !isCapsule && !pt.startsWith("buff_") && pt !== "blood_orb" && pt !== "portal_blue" && pt !== "portal_orange" && pt !== "ice_staff";
        const pCfg = isWep ? getWeaponCfg(pt) : null;
        if (pCfg && !pCfg.melee && !pCfg.utility && typeof p.ammo === "number" && p.ammo <= 0) continue;
        const pPower = isWep ? getWeaponPower(pt) : 0;
        const d = Math.hypot(pc.x - cx, pc.y - cy);
        const lootMult = pMult * (archName === "looter" ? 1.45 : archCfg.lootPriority < 0.6 ? 0.75 : 1);
        const wepRange = hungry ? 480 * lootMult : 240;
        const medRange = (urgentMedkit ? 780 : 520) * lootMult;
        const buffRange = (isEarlyLoot ? 420 : 320) * lootMult;
        let score = Infinity;
        const isRangedUpgrade = wantsRangedOverMeleeOrBomb && isRangedGunType(pt);
        if (wantsWeapon && isWep && d < wepRange) {
          score = d * (1.22 - Math.min(0.65, pPower * 0.06));
        } else if (wantsUpgrade && isWep && (isRangedUpgrade || pPower >= myWepPower + 1.5) && (sameFloor || hungry || isRangedUpgrade) && d < (outgunned || isRangedUpgrade ? 820 : 340) * pMult) {
          score = d * (1.15 - Math.min(0.6, pPower * 0.055));
          if (isRangedUpgrade) score *= 0.72;
        } else if (wantsMedkit && isMedkitCap && d < medRange) {
          score = d * (urgentMedkit ? 0.32 : 0.48);
        } else if (isGoodBuff && !isMedkitCap && d < buffRange) {
          score = d * 0.72;
        } else if (pt === "blood_orb" && bot.perk === "vampire" && d < (isEarlyLoot ? 400 : 200)) score = d * 0.55;
        if (score < Infinity && ai.routeSeed) {
          score *= 1 + hashRouteJitter(ai.routeSeed, Math.round(p.x / 40), Math.round(p.y / 40), 7) * 0.18;
        }
        if (score < bestPScore) {
          bestPScore = score;
          pickupTarget = p;
        }
      }
      ai.cachedPickup = pickupTarget;
      const fastLoot = wantsWeapon || outgunned || isTeamMeleeNeedGun;
      ai.pickupRecalcAt = now + (pickupTarget ? (fastLoot ? 240 : 600) : (fastLoot ? 120 : 240));
    }
  } else if (!Array.isArray(room.pickups) || room.pickups.length === 0) {
    ai.cachedPickup = null;
  }

  let crateTarget = null;
  ctx.discardAimAngle = null;
  const isDefaultMapWep = !!(stage.defaultWeapon && wType === stage.defaultWeapon);
  const isDiscardForCrateWep = !isDefaultMapWep && (hasSelfHazardBomb || wType === "harpoon" || wType === "blood_staff");
  const canSwapDiscard = !isDiscardForCrateWep || now > ai.swapCdUntil || isLowBloodStaff;
  // Never gamble away the map's signature default weapon (e.g. snowball/grenade) or bombs on tick 1.
  // Patient archetypes (camper/ambusher/highground) don't abandon a good weapon (>=5.5) for random crate gambling.
  const archAllowsGamble = archCfg.lootPriority >= 0.75 || myWepPower < 5.5;
  const isCrateGambleEligible = archAllowsGamble && !isDefaultMapWep && !hasSelfHazardBomb && canSwapDiscard && isEarlyLoot && !wantsWeapon && !bot.isJuggernaut && myWepPower > 0 && myWepPower < 8.5 && now > ai.swapCdUntil && (!enemy || enemyDist > 280);
  let earlyCrateGamble = false;
  if (isCrateGambleEligible) {
    const tierChance = Math.max(0.12, Math.min(0.95, (8.8 - myWepPower) / 5.5));
    const perkBonus = bot.perk === "scavenger" || archName === "looter" ? 0.22 : archName === "opportunist" ? 0.1 : (archName === "rusher" || bot.perk === "tank") ? -0.15 : 0;
    const gambleChance = Math.max(0.05, Math.min(0.98, tierChance + perkBonus));
    const roll = (hashRouteJitter(ai.routeSeed || 1, Math.round(myWepPower * 10), wType ? wType.length : 0, 19) + 1) * 0.5;
    earlyCrateGamble = roll < gambleChance;
  }
  const wantCrate = !isDisarmed && canSwapDiscard && (wantsWeapon || isTeamMeleeNeedGun || (outgunned && myWepPower <= 5.5) || earlyCrateGamble);
  const enterCrateMinDist = wantsWeapon ? 110 : isTeamMeleeNeedGun ? (canSeeEnemyApprox ? 360 : 170) : earlyCrateGamble && !outgunned ? 280 : 155;
  // Dual-threshold hysteresis: once committed to a crate, don't drop it right at the enter boundary (prevents left-right flicker).
  const crateMinEnemyDist = (ai.intent === "loot_crate" && now < (ai.intentUntil || 0)) ? Math.max(120, enterCrateMinDist - 130) : enterCrateMinDist;
  if (!ctx.urgentMove && wantCrate && (hungry || stage.noDrops) && Array.isArray(room.boxes) && room.boxes.length > 0 && (!enemy || enemyDist > crateMinEnemyDist)) {
    const pkc = pickupTarget ? getPickupCenter(pickupTarget) : null;
    const pickupD = pkc ? Math.hypot(pkc.x - cx, pkc.y - cy) : Infinity;
    const maxVert = (wantsWeapon || isTeamMeleeNeedGun) && !pickupTarget ? 220 : 65;
    const baseMaxD = (wantsWeapon || outgunned || isTeamMeleeNeedGun) ? 880 : 260;
    let bestBDist = pickupTarget ? Math.min(wantsWeapon ? 340 : 220, Math.max(0, pickupD - 60)) : baseMaxD;
    for (let i = 0; i < room.boxes.length; i++) {
      const b = room.boxes[i];
      if (!b || b.broken || b.hp <= 0 || b.tnt || b.isTNT || b.type === "tnt") continue;
      const bx = b.x + (b.w || 50) * 0.5;
      const by = b.y + (b.h || 50) * 0.5;
      if (bx < safeMinX || bx > safeMaxX) continue;
      if (hazardY !== null && by > hazardY - 120) continue;
      if (hasSpikeNear(bx, by + 24, stage, 38)) continue;
      if (Math.abs(by - (feetY - 25)) > maxVert) continue;
      if (by < feetY - 56) {
        // Skip crates sitting on a thin platform above us if the entire thin platform is covered by crates (unreachable from below).
        const cPlat = isPointOverPlatform(bx, by + 28, plats, 48, stage);
        if (cPlat && isThinPlat(cPlat)) {
          let hasOpenJumpSpot = false;
          for (let sx = cPlat.x + 22; sx <= cPlat.x + cPlat.w - 22; sx += 28) {
            const covered = room.boxes.some((ob) => ob && !ob.broken && ob.hp > 0 && Math.abs((ob.y + (ob.h || 50)) - cPlat.y) <= 48 && sx >= ob.x - 32 && sx <= ob.x + (ob.w || 50) + 32);
            if (!covered && !hasSpikeNear(sx, cPlat.y, stage, 32)) {
              hasOpenJumpSpot = true;
              break;
            }
          }
          if (!hasOpenJumpSpot) continue;
        }
      }
      const bd = Math.hypot(bx - cx, by - cy);
      if (bd < bestBDist) {
        bestBDist = bd;
        crateTarget = { x: bx, y: by, d: bd };
      }
    }
  }

  // Utility AI intent selection with hysteresis so pickup/crate/retreat/fight don't flicker every tick.
  if (!ctx.urgentMove) {
    const intentLocked = now < (ai.intentUntil || 0);
    const pickupType = pickupTarget ? (pickupTarget.type || "") : "";
    const pickupIsWep = !!pickupType && pickupType !== "__capsule__" && !(pickupTarget && pickupTarget.capsuleType) && !pickupType.startsWith("buff_") && pickupType !== "blood_orb" && pickupType !== "portal_blue" && pickupType !== "portal_orange" && pickupType !== "ice_staff";
    const pickupPower = pickupIsWep ? getWeaponPower(pickupType) : 0;
    const pickupIsRangedGun = pickupIsWep && isRangedGunType(pickupType);
    const targetCapBuff = pickupTarget ? readCapsuleBuff(pickupTarget) : null;
    const pickupIsMedkit = targetCapBuff === "medkit";
    const pickupIsGoodBuff = !!(targetCapBuff && targetCapBuff !== "__trap__" && !pickupIsMedkit);
    const nextIntent = selectUtilityIntent({
      prevIntent: ai.intent,
      intentLocked,
      enemy,
      enemyDist,
      matchup,
      pickupTarget,
      crateTarget,
      wantsWeapon,
      wantsMedkit,
      urgentMedkit,
      pickupIsMedkit,
      pickupIsGoodBuff,
      isTeamMode,
      isEarlyLoot,
      pickupIsRangedGun,
      pickupPower,
      enemyInView,
      hasLoadedGun,
      enemyFrozen: enemyIsFrozen
    });
    if (nextIntent === "fight" && ((!wantsWeapon && !wantsMedkit) || (enemyIsFrozen && enemyDist < 420 && !urgentMedkit))) {
      pickupTarget = null;
      crateTarget = null;
    } else if (nextIntent === "loot_crate" && crateTarget) {
      pickupTarget = null;
    } else if (nextIntent === "loot_pickup" && pickupTarget) {
      crateTarget = null;
    } else if (nextIntent === "retreat") {
      // Allow moving toward a safe crate/pickup if already retreating out of enemy sight, otherwise clear crate flicker.
      if (!pickupTarget) crateTarget = null;
    }
    if (nextIntent !== ai.intent) {
      ai.intent = nextIntent;
      ai.intentUntil = now + 1100;
    }
  }

  if (ai.hadCrateTarget && !crateTarget) {
    // Suppress mindless hopping into an adjacent box right after a crate breaks.
    ai.crateBreakNoJumpUntil = now + 750;
  }
  ai.hadCrateTarget = !!crateTarget;

  const pickupCenter = pickupTarget ? getPickupCenter(pickupTarget) : null;
  if (!ctx.urgentMove && pickupTarget && pickupCenter) {
    const pkx = pickupCenter.x;
    const pky = pickupCenter.y;
    if (!followNavTo(pkx, pky)) {
      const pkPlat = isPointOverPlatform(pkx, pky + 20, plats, 80, stage);
      const pkOnSamePlat = !!(pkPlat && ai.floorPlat && pkPlat === ai.floorPlat);
      if (!pkOnSamePlat && pickupTarget.y < feetY - 52) {
        const climb = findClimbWaypoint(cx, feetY, pkx, pky, plats, safeMinX, safeMaxX, stage, ai, now, botMaxClimb, ai.floorPlat, { bw, bh, jm: botJumpMult });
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
          } else {
          moveTowardX(climb.x, 14);
          if (climb.shouldJump) {
            if (bot.grounded && now > ai.nextJumpAt) {
              ctx.jump = true;
              ai.nextJumpAt = now + 460;
              if (climb.hopDir) {
                ai.climbHopDir = climb.hopDir;
                ai.climbBackX = climb.backX;
                ai.climbBackAt = now + 220;
                ai.climbBackUntil = now + 760;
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
          if (bot.grounded && Math.abs(pkx - cx) < 42 && (pickupTarget.y + 35) <= (bot.y || 0) + 12 && now > ai.nextJumpAt) {
            ctx.jump = true;
            ai.nextJumpAt = now + 420;
          }
          moveTowardX(pkx, 10);
        }
      } else {
        if (pickupTarget.y > feetY + 10 && Math.abs(pkx - cx) < 30) {
          if (bot.grounded && ai.floorPlat && ai.floorPlat.type === "thin" && pickupTarget.y > feetY + 24) {
            ctx.crouch = true;
            ai.dropCommitUntil = now + 520;
          } else if (pkx > cx + 2) ctx.right = true;
          else if (pkx < cx - 2) ctx.left = true;
          else if (ai.strafeDir > 0) ctx.right = true;
          else ctx.left = true;
        } else {
          // Walk all the way into the pickup collision box [p.x, p.x+40] without
          // overshooting left-right at full run speed (maxSpd ~8-10 px/tick).
          moveTowardX(pkx, 10);
        }
        // Pickup hovering slightly above our head in a corner/ledge: hop to grab it.
        if (bot.grounded && Math.abs(pkx - cx) < 42 && (pickupTarget.y + 35) <= (bot.y || 0) + 12 && now > ai.nextJumpAt) {
          ctx.jump = true;
          ai.nextJumpAt = now + 420;
        }
        const pt = pickupTarget.type || "";
        const isPickupWep = !pt.startsWith("buff_") && pt !== "blood_orb";
        const isRangedOverMeleeOrBomb = isPickupWep && wantsRangedOverMeleeOrBomb && isRangedGunType(pt);
        const isBetterPickup = isPickupWep && (isRangedOverMeleeOrBomb || getWeaponPower(pt) >= myWepPower + 1.5 || !hasLoadedGun);
        const canDropNow = now > ai.swapCdUntil || isRangedOverMeleeOrBomb || !hasLoadedGun;
        if (isBetterPickup && bot.weapon && canDropNow && Math.hypot(pkx - cx, pky - cy) < 68) {
          ctx.throwWep = true;
          ctx.isDiscardThrow = true;
          ai.swapCdUntil = now + 1200;
        }
      }
    }
    ctx.urgentMove = true;
  } else if (!ctx.urgentMove && crateTarget) {
    const isDemo = bot.perk === "demolition";
    const crateSafeDist = wType === "rocket" ? (isDemo ? 0 : 160) : 0;
    ai.aimAngle = lerpAngle(ai.aimAngle, Math.atan2(crateTarget.y - cy, crateTarget.x - cx), Math.max(0.3, cfg.aimLerp));
    if (isDiscardForCrateWep) {
      // Toss grenade/freeze/harpoon/blood_staff backward away from the crate (like ice_staff)
      // so the bot can safely knife the crate and pick up the drop.
      const awayDir = cx <= crateTarget.x ? -1 : 1;
      const backCandidates = awayDir < 0
        ? [-Math.PI * 0.88, Math.PI, -Math.PI * 0.72, -Math.PI * 0.5]
        : [-Math.PI * 0.12, 0, -Math.PI * 0.28, -Math.PI * 0.5];
      ctx.discardAimAngle = backCandidates[0];
      for (let di = 0; di < backCandidates.length; di++) {
        if (!hasCloseWallAhead(cx, cy, backCandidates[di], 120, plats, room.boxes)) {
          ctx.discardAimAngle = backCandidates[di];
          break;
        }
      }
      ai.aimAngle = ctx.discardAimAngle;
      ctx.throwWep = true;
      ctx.isDiscardThrow = true;
      ctx.shoot = false;
      ai.discardedType = wType;
      ai.discardedUntil = now + 2800;
      ai.swapCdUntil = now + 1200;
      ai.cachedPickup = null;
      ai.pickupRecalcAt = 0;
      moveTowardX(crateTarget.x, 34);
    } else if (wType === "rocket") {
      if (crateTarget.d < crateSafeDist) {
        if (cx < crateTarget.x) ctx.left = true;
        else ctx.right = true;
      } else if (crateTarget.d > 340) {
        moveTowardX(crateTarget.x, 48);
      } else if (!hasCloseWallAhead(cx, cy, ai.aimAngle, Math.max(40, crateSafeDist - 20), plats, room.boxes)) {
        ctx.shoot = true;
      }
    } else {
      const isMeleeCrate = !bot.weapon || wType === "sword" || wType === "hammer" || wType === "javelin";
      const crateAbove = crateTarget.y < feetY - 56;
      const crateBelow = crateTarget.y > feetY + 42;
      const sameLevelAsCrate = Math.abs(crateTarget.y - (feetY - 25)) < 44;
      const onTopOfCrate = !!(crateTarget.y > feetY - 8 && Math.abs(crateTarget.x - cx) < 52);
      const steppingOffCrate = !!(ai.crateStepDir && now < (ai.crateStepUntil || 0) && feetY < crateTarget.y + 6);
      const iceUnderMe = !!(crateBelow && stage && stage._iceTerrain && stage._iceTerrain.hasIce && stage._iceTerrain.isSolid(cx, feetY + 22));
      if (onTopOfCrate || steppingOffCrate) {
        // Commit to walking cleanly off the crate in one direction until our feet drop beside it (zero left-right dancing).
        if (!steppingOffCrate) {
          const prefDir = enemy ? (enemy.x < cx ? -1 : 1) : (cx < worldW * 0.5 ? 1 : -1);
          const prefSafe = !!isPointOverPlatform(cx + prefDir * 56, crateTarget.y + 24, plats, 65, stage) && !hasSpikeNear(cx + prefDir * 56, crateTarget.y + 24, stage, 22);
          ai.crateStepDir = prefSafe ? prefDir : -prefDir;
          ai.crateStepUntil = now + 520;
        }
        if (ai.crateStepDir < 0) ctx.left = true;
        else ctx.right = true;
      } else if (iceUnderMe && Math.abs(crateTarget.x - cx) < 95 && (isMeleeCrate || wType === "ak47" || wType === "m4" || wType === "smg_m45" || wType === "smg_ppsh")) {
        // Only carve downward through ice with melee or high-ammo automatic weapons.
        moveTowardX(crateTarget.x, 18);
        ctx.iceBreakAim = { x: cx, y: feetY + 44 };
        ai.aimAngle = Math.PI * 0.5;
        ctx.shoot = true;
        ctx.throwWep = false;
      } else {
        const navToCrate = (crateAbove || crateBelow) && followNavTo(crateTarget.x, crateTarget.y);
        if (!navToCrate) {
          if (crateAbove) {
            const climb = findClimbWaypoint(cx, feetY, crateTarget.x, crateTarget.y, plats, safeMinX, safeMaxX, stage, ai, now, botMaxClimb, ai.floorPlat, { bw, bh, jm: botJumpMult });
            if (climb && !climb.diag) {
              // Never jump directly underneath the crate on a thin platform — offset to the clear side first.
              let climbX = climb.x;
              if (Math.abs(climbX - crateTarget.x) < 50) {
                const cPlat = isPointOverPlatform(crateTarget.x, crateTarget.y + 24, plats, 48, stage);
                const leftSpot = crateTarget.x - 68;
                const rightSpot = crateTarget.x + 68;
                const leftOk = !cPlat || (leftSpot >= cPlat.x + 18 && leftSpot <= cPlat.x + cPlat.w - 18);
                const rightOk = !cPlat || (rightSpot >= cPlat.x + 18 && rightSpot <= cPlat.x + cPlat.w - 18);
                if (leftOk && (!rightOk || Math.abs(cx - leftSpot) <= Math.abs(cx - rightSpot))) climbX = leftSpot;
                else if (rightOk) climbX = rightSpot;
              }
              moveTowardX(climbX, 14);
              const clearOfCrate = Math.abs(cx - crateTarget.x) >= 48;
              if (climb.shouldJump && clearOfCrate && bot.grounded && now > ai.nextJumpAt) {
                ctx.jump = true;
                ai.nextJumpAt = now + 850;
                ai.climbCommitX = climbX;
                ai.climbCommitY = climb.y;
                ai.climbCommitUntil = now + 1100;
              }
            } else {
              moveTowardX(crateTarget.x, isMeleeCrate ? 34 : 48);
            }
          } else {
            moveTowardX(crateTarget.x, isMeleeCrate ? 34 : 48);
          }
          const crateHitReach = !bot.weapon && !bot.isJuggernaut ? 86 : isMeleeCrate ? 78 : 135;
          if (crateTarget.d < crateHitReach && (sameLevelAsCrate || !isMeleeCrate)) {
            if (!bot.weapon && !bot.isJuggernaut) {
              // Unarmed right-click heavy strike one-shots crates cleanly without pushing them off ledges.
              ctx.throwWep = true;
              ctx.shoot = false;
            } else {
              if (wType === "hammer" && (bot._hammerCharge || 0) >= 16) ctx.shoot = false;
              else if (wType === "bow" && (bot._bowCharge || 0) >= 30) ctx.shoot = false;
              else ctx.shoot = true;
              ctx.throwWep = false;
            }
            if (isMeleeCrate) ai.aimAngle = Math.atan2(crateTarget.y - cy, crateTarget.x - cx);
          }
        }
      }
    }
    ctx.urgentMove = true;
  }

  if (!ctx.urgentMove && Array.isArray(room.projectiles) && room.projectiles.length > 0) {
    for (let i = 0; i < room.projectiles.length; i++) {
      const pr = room.projectiles[i];
      if (!pr || pr.dead) continue;
      if (pr.type === "grenade" || pr.type === "freeze") {
        if (pr.ownerId === bot.id && bot.perk === "demolition") continue;
        const gd = Math.hypot(cx - pr.x, cy - pr.y);
        if (gd < 175) {
          let seenAt = ai.seenThreats.get(pr);
          if (seenAt === void 0) {
            seenAt = now;
            ai.seenThreats.set(pr, seenAt);
          }
          if (!cfg.reactMs || now - seenAt >= cfg.reactMs) {
            if (cx < pr.x) ctx.left = true;
            else ctx.right = true;
            if (bot.grounded && gd < 130 && now > ai.nextJumpAt) {
              ctx.jump = true;
              ai.nextJumpAt = now + 850;
            }
            if (gd < 115 && now > ai.dashCdUntil && (botDiff !== "easy" || Math.random() < 0.25)) {
              ctx.dash = true;
              ai.dashCdUntil = now + 900;
            }
            ctx.urgentMove = true;
            break;
          }
          continue;
        }
      }
      if (pr.ownerId === bot.id) continue;
      if (room.modeType === "team" && bot.team && pr.ownerTeam === bot.team) continue;
      if (room.isJuggernautRound && !bot.isJuggernaut) {
        const jugg = room.fighters.find((f) => f.isJuggernaut);
        if (jugg && pr.ownerId !== jugg.id) continue;
      }
      const pdx = cx - pr.x;
      const pdy = cy - pr.y;
      const pd = Math.hypot(pdx, pdy);
      if (pd < 195) {
        const dot = pdx * (pr.dx || 0) + pdy * (pr.dy || 0);
        if (dot > 0) {
          let seenAt = ai.seenThreats.get(pr);
          if (seenAt === void 0) {
            seenAt = now;
            ai.seenThreats.set(pr, seenAt);
          }
          const threatReacted = !cfg.reactMs || now - seenAt >= cfg.reactMs;
          if (threatReacted) {
            ctx.incomingThreat = pr;
            const isHeavyThreat = pr.type === "missile" || pr.type === "grenade" || pr.type === "freeze" || pr.type === "bolt" || pr.type === "harpoon" || pr.type === "melee_javelin" || pr.type === "melee_javelin_throw" || pr.type === "blood_bolt";
            if (isHeavyThreat && now > ai.dodgeCdUntil && Math.random() < effDodge * 0.24) {
              ai.dodgeCdUntil = now + 2400;
              if (bot.grounded && now > ai.nextJumpAt) {
                ctx.jump = true;
                ai.nextJumpAt = now + 1300;
              } else if (now > ai.dashCdUntil) {
                ctx.dash = true;
                ai.dashCdUntil = now + 2400;
              }
              break;
            }
          }
        }
      }
    }
  }

  if (now > ai.nextStrafeAt) {
    const rStrafe = Math.random();
    if (rStrafe < 0.42) {
      ai.strafeDir = 0; // Pause calmly to aim like a human instead of pacing nonstop
      ai.nextStrafeAt = now + 900 + Math.random() * 1100;
    } else {
      ai.strafeDir = rStrafe < 0.71 ? -1 : 1;
      ai.nextStrafeAt = now + Math.max(1350, prof.strafeMs * 1.8) * (0.75 + Math.random() * 0.55);
    }
  }

  Object.assign(ctx, {
    enemy, enemyDist, iHaveBomb, wType, hasAmmo, hasLoadedGun,
    unarmedVsArmed, outgunned, matchup, archName, archCfg,
    pickupTarget, crateTarget, pickupCenter
  });
}
