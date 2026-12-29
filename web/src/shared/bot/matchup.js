// Weapon & combat matchup evaluation + Utility AI intent scoring.
// Pure base WEAPON_POWER is used (no favorite-weapon bias).
import { WEAPON_POWER, getWeaponCfg } from "./weapons_cfg.js";

function getEffectiveWeaponPower(fighter, isLowBloodStaff = false) {
  if (!fighter || !fighter.weapon) return 0;
  const t = fighter.weapon.type;
  if (!t) return 0;
  const cfg = getWeaponCfg(t);
  if (cfg.utility || isLowBloodStaff) return 0;
  const hasAmmo = fighter.weapon.ammo > 0 || !!cfg.melee;
  return hasAmmo ? (WEAPON_POWER[t] || 0) : 0;
}

/**
 * Evaluates a bot's matchup against a target enemy.
 * Returns normalized advantage (-1..+1) and tactical flags.
 */
export function evaluateMatchup({
  bot, enemy, enemyDist, myWepType, myWepPower, enemyWepPower,
  iAmUnarmed, enemyIsArmed, canSee, hpFrac, enemyHpFrac, isTeamMode, enemyInView = true
}) {
  if (!enemy || bot.isJuggernaut || !enemyInView) {
    return {
      advantage: 0.4,
      isMelee: !myWepType || !!getWeaponCfg(myWepType).melee,
      enemyHasRanged: false,
      enemyHasLongGun: false,
      meleeVsRangedFar: false,
      outgunned: false,
      canCloseMelee: true
    };
  }

  const myCfg = getWeaponCfg(myWepType);
  const ewType = enemy.weapon && (enemy.weapon.ammo > 0 || !!getWeaponCfg(enemy.weapon.type).melee)
    ? enemy.weapon.type
    : null;
  const ewCfg = getWeaponCfg(ewType);

  const isMelee = iAmUnarmed || !!myCfg.melee;
  const enemyHasRanged = !!ewType && !ewCfg.melee && !ewCfg.utility;
  const enemyHasLongGun = !!ewCfg.enemyLong || !!ewCfg.longRole;

  // Melee is allowed to fight when already close (< 220px, or < 250px if martial artist).
  const closeEngageDist = bot.perk === "martial_artist" ? 250 : 220;
  const canCloseMelee = isMelee && enemyDist <= closeEngageDist;
  const meleeVsRangedFar = isMelee && enemyHasRanged && enemyDist > closeEngageDist && enemyDist < 1150;

  // Normalized weapon power difference (-1..+1)
  const powerDiff = Math.max(-10, Math.min(10, myWepPower - enemyWepPower)) / 10;
  // HP difference (-1..+1)
  const hpDiff = Math.max(-1, Math.min(1, (hpFrac ?? 1) - (enemyHpFrac ?? 1)));

  let advantage = powerDiff * 0.65 + hpDiff * 0.25;
  if (iAmUnarmed && enemyIsArmed) advantage -= 0.45;
  if (meleeVsRangedFar) advantage -= enemyHasLongGun ? 0.50 : 0.30;
  if (meleeVsRangedFar && canSee) advantage -= 0.15;
  if (isTeamMode && meleeVsRangedFar) advantage -= 0.10;
  if (canCloseMelee && !iAmUnarmed) advantage += 0.20;
  advantage = Math.max(-1, Math.min(1, advantage));

  const outgunned = (
    (iAmUnarmed && enemyIsArmed && enemyDist > 150 && enemyDist < 1100) ||
    (meleeVsRangedFar && canSee && enemyWepPower >= 6.0) ||
    (myWepPower <= 5.5 && enemyWepPower >= 7.5 && enemyDist > 210 && enemyDist < 1100)
  );

  return {
    advantage,
    isMelee,
    enemyHasRanged,
    enemyHasLongGun,
    meleeVsRangedFar,
    outgunned,
    canCloseMelee
  };
}

/**
 * Utility AI intent chooser with hysteresis so bots don't flicker between intents.
 * Returns one of: "loot_pickup" | "loot_crate" | "retreat" | "fight" | "wander"
 */
export function selectUtilityIntent({
  prevIntent, intentLocked, enemy, enemyDist, matchup,
  pickupTarget, crateTarget, wantsWeapon, wantsMedkit, urgentMedkit = false,
  pickupIsMedkit = false, pickupIsGoodBuff = false, isTeamMode, isEarlyLoot,
  pickupIsRangedGun = false, pickupPower = 0, enemyInView = true, hasLoadedGun = false,
  enemyFrozen = false
}) {
  const scores = {
    loot_pickup: 0,
    loot_crate: 0,
    retreat: 0,
    fight: 0,
    wander: 0.15
  };

  if (pickupTarget) {
    const isStrongPickup = pickupIsRangedGun || pickupPower >= 6;
    if (wantsWeapon) scores.loot_pickup = isStrongPickup ? 0.99 : 0.94;
    else if (pickupIsMedkit && wantsMedkit) scores.loot_pickup = urgentMedkit ? 0.97 : 0.90;
    else if (pickupIsGoodBuff) scores.loot_pickup = !(enemyInView && hasLoadedGun && enemyDist < 340) ? 0.88 : 0.62;
    else if (wantsMedkit) scores.loot_pickup = 0.85;
    else if (isStrongPickup && matchup && (matchup.outgunned || matchup.isMelee)) scores.loot_pickup = Math.min(0.99, 0.93 + pickupPower * 0.006);
    else if (isStrongPickup && pickupPower >= 7.0 && !(enemyInView && hasLoadedGun && enemyDist < 420)) scores.loot_pickup = Math.min(0.97, 0.89 + pickupPower * 0.006);
    else scores.loot_pickup = (matchup && matchup.outgunned) ? 0.84 : 0.50;
  }

  if (crateTarget) {
    // When holding a loaded gun and an enemy is right on screen, kill the enemy instead of breaking a crate!
    if (enemyInView && hasLoadedGun && enemyDist < 650) {
      scores.loot_crate = 0.15;
    } else {
      const teamMeleeLootBoost = isTeamMode && matchup && matchup.isMelee && (isEarlyLoot || matchup.enemyHasRanged) ? 0.22 : 0;
      const baseCrate = wantsWeapon ? 0.86 : (matchup && matchup.outgunned) ? 0.78 : isEarlyLoot ? 0.62 : 0.45;
      const maxCrate = (pickupTarget && (pickupIsRangedGun || pickupPower >= 6)) ? 0.82 : 0.92;
      scores.loot_crate = Math.min(maxCrate, baseCrate + teamMeleeLootBoost);
    }
  }

  if (enemy) {
    if (enemyFrozen && enemyDist < 440) {
      scores.fight = 0.995;
    } else if (enemyInView && hasLoadedGun) {
      scores.fight = 0.94;
    } else if (matchup && matchup.canCloseMelee && enemyDist < 220) {
      scores.fight = 0.90;
    } else if (matchup && matchup.outgunned && enemyInView) {
      scores.retreat = enemyDist < 340 ? 0.80 : 0.65;
      scores.fight = 0.35;
    } else {
      scores.fight = 0.72 + Math.max(-0.2, Math.min(0.2, (matchup ? matchup.advantage : 0) * 0.25));
    }
  }

  // Hysteresis bonus keeps the current intent sticky when scores are close.
  const hysteresis = intentLocked ? 0.14 : 0.06;
  if (prevIntent && Object.prototype.hasOwnProperty.call(scores, prevIntent) && scores[prevIntent] > 0.05) {
    scores[prevIntent] += hysteresis;
  }

  let best = "wander";
  let bestScore = -1;
  for (const [k, v] of Object.entries(scores)) {
    if (v > bestScore) {
      bestScore = v;
      best = k;
    }
  }
  return best;
}

export { getEffectiveWeaponPower };
