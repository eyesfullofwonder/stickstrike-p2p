// Consolidated Bot AI weapon properties table:
// power, preferred range bands, ballistic parameters, and classification flags.

const BOT_WEAPONS = {
  awp:             { power: 10,  range: { min: 360, max: 750, fireMax: 1750 }, fireKind: "semi",    ballistic: null,                                                               longRole: true,  enemyLong: true, precisionBallistic: true, lowJitter: true, iceShootable: true },
  laser:           { power: 10,  range: { min: 300, max: 740, fireMax: 1950 }, fireKind: "beam",    ballistic: null,                                                               longRole: true,  enemyLong: true, autoOrCharge: true, lowJitter: true, iceShootable: true },
  rocket:          { power: 9.5, range: { min: 240, max: 820, fireMax: 1650 }, fireKind: "semi",    ballistic: { speed: 20, grav: 0.1,  barrelOff: 44, minDxForOff: 50 },          longRole: true,  enemyLong: true, explosive: true, precisionBallistic: true, lowJitter: true, iceShootable: false },
  lightning_staff: { power: 9,   range: { min: 250, max: 640, fireMax: 880  }, fireKind: "charge",  ballistic: null,                                                               autoOrCharge: true, iceShootable: false },
  ak47:            { power: 8.5, range: { min: 220, max: 580, fireMax: 1350 }, fireKind: "auto",    ballistic: null,                                                               enemyLong: true, autoGun: true, autoOrCharge: true, iceShootable: true },
  m4:              { power: 8.5, range: { min: 220, max: 580, fireMax: 1350 }, fireKind: "auto",    ballistic: null,                                                               enemyLong: true, autoGun: true, autoOrCharge: true, iceShootable: true },
  sks:             { power: 8.0, range: { min: 270, max: 680, fireMax: 1600 }, fireKind: "semi",    ballistic: null,                                                               enemyLong: true, iceShootable: true },
  blood_staff:     { power: 7.5, range: { min: 230, max: 600, fireMax: 950  }, fireKind: "semi",    ballistic: null,                                                               iceShootable: true },
  lever:           { power: 7.4, range: { min: 260, max: 660, fireMax: 1550 }, fireKind: "semi",    ballistic: null,                                                               enemyLong: true, iceShootable: true },
  smg_ppsh:        { power: 7.4, range: { min: 120, max: 390, fireMax: 950  }, fireKind: "auto",    ballistic: null,                                                               enemyLong: true, autoGun: true, iceShootable: true },
  smg_m45:         { power: 7.2, range: { min: 140, max: 440, fireMax: 1100 }, fireKind: "auto",    ballistic: null,                                                               enemyLong: true, autoGun: true, iceShootable: true },
  bow:             { power: 7.2, range: { min: 290, max: 720, fireMax: 1450 }, fireKind: "charge",  ballistic: { dynamic: "bow", barrelOff: 40, minDxForOff: 40 },                 longRole: true,  enemyLong: true, autoOrCharge: true, precisionBallistic: true, lowJitter: true, iceShootable: false },
  revolver:        { power: 6.4, range: { min: 200, max: 560, fireMax: 1450 }, fireKind: "semi",    ballistic: null,                                                               enemyLong: true, iceShootable: true },
  shotgun:         { power: 6.2, range: { min: 90,  max: 320, fireMax: 420  }, fireKind: "semi",    ballistic: null,                                                               closeRole: true, iceShootable: true },
  harpoon:         { power: 5.5, range: { min: 130, max: 390, fireMax: 460  }, fireKind: "semi",    ballistic: null,                                                               iceShootable: false },
  hammer:          { power: 5.5, range: null,                                  fireKind: "charge",  ballistic: null,                                                               melee: true, closeRole: true, autoOrCharge: true, iceShootable: false },
  sword:           { power: 5,   range: null,                                  fireKind: "melee",   ballistic: null,                                                               melee: true, closeRole: true, iceShootable: false },
  javelin:         { power: 5,   range: { min: 200, max: 560, fireMax: 780  }, fireKind: "lob",     ballistic: { speed: 22, grav: 0.3,  barrelOff: 0,  minDxForOff: 0  },          precisionBallistic: true, iceShootable: true },
  silenced:        { power: 5,   range: { min: 185, max: 540, fireMax: 1350 }, fireKind: "semi",    ballistic: null,                                                               enemyLong: true, iceShootable: true },
  pistol:          { power: 4,   range: { min: 185, max: 520, fireMax: 1350 }, fireKind: "semi",    ballistic: null,                                                               iceShootable: true },
  ninjaStar:       { power: 4,   range: { min: 170, max: 480, fireMax: 1350 }, fireKind: "lob",     ballistic: { speed: 18, grav: 0.22, barrelOff: 0,  minDxForOff: 0  },          thrownConsumable: true, iceShootable: true },
  grenade:         { power: 3.5, range: { min: 220, max: 580, fireMax: 820  }, fireKind: "lob",     ballistic: { speed: 18, grav: 0.4,  barrelOff: 24, minDxForOff: 28 },          explosive: true, selfBomb: true, thrownConsumable: true, precisionBallistic: true, lowJitter: true, iceShootable: false },
  freeze:          { power: 3.5, range: { min: 240, max: 580, fireMax: 820  }, fireKind: "lob",     ballistic: { speed: 18, grav: 0.4,  barrelOff: 24, minDxForOff: 28 },          explosive: true, selfBomb: true, thrownConsumable: true, precisionBallistic: true, lowJitter: true, iceShootable: false },
  ice_staff:       { power: 0,   range: null,                                  fireKind: "utility", ballistic: null,                                                               utility: true, iceShootable: false },
  portal_blue:     { power: 0,   range: null,                                  fireKind: "utility", ballistic: null,                                                               utility: true, iceShootable: false },
  portal_orange:   { power: 0,   range: null,                                  fireKind: "utility", ballistic: null,                                                               utility: true, iceShootable: false }
};

const EMPTY_WEP_CFG = Object.freeze({
  power: 0, range: null, fireKind: "melee", ballistic: null, iceShootable: false
});

function getWeaponCfg(wType) {
  return (wType && BOT_WEAPONS[wType]) || EMPTY_WEP_CFG;
}

const WEAPON_POWER = Object.fromEntries(
  Object.entries(BOT_WEAPONS).filter(([, v]) => v.power > 0).map(([k, v]) => [k, v.power])
);

const WEAPON_RANGE_BANDS = Object.fromEntries(
  Object.entries(BOT_WEAPONS).filter(([, v]) => v.range).map(([k, v]) => [k, v.range])
);

function getWeaponRangeBand(wType, effRangeMult = 1, isDemo = false) {
  const base = WEAPON_RANGE_BANDS[wType];
  if (!base) return null;
  let min = base.min * Math.max(0.75, Math.min(1.25, effRangeMult));
  let max = base.max * Math.max(0.75, Math.min(1.3, effRangeMult));
  if (wType === "freeze") min = Math.max(min, isDemo ? 235 : 220);
  else if (wType === "grenade") min = Math.max(min, isDemo ? 160 : 205);
  else if (wType === "rocket") min = Math.max(min, isDemo ? 160 : 205);
  const hardMax = Math.min(750, Math.round(base.fireMax * 0.88));
  max = Math.min(max, hardMax);
  min = Math.min(min, Math.max(70, max - 80));
  return { min, max, fireMax: base.fireMax };
}

function getWeaponPower(type, prof) {
  if (!type) return 0;
  const base = WEAPON_POWER[type] || 0;
  if (!base) return 0;
  return base + (prof && Array.isArray(prof.favWep) && prof.favWep.includes(type) ? 1.5 : 0);
}

export {
  BOT_WEAPONS, EMPTY_WEP_CFG, WEAPON_POWER, WEAPON_RANGE_BANDS,
  getWeaponCfg, getWeaponRangeBand, getWeaponPower
};
