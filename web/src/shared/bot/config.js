// Bot identity pools, difficulty presets, perk profiles, archetypes, and perceived position.
import {
  BOT_WEAPONS, WEAPON_POWER, WEAPON_RANGE_BANDS,
  getWeaponCfg, getWeaponRangeBand, getWeaponPower
} from "./weapons_cfg.js";

const BOT_NAMES = [
  "Vortex", "Kairo", "Nyx", "Blaze", "Sora", "Riko", "Echo", "Zephyr",
  "Nova", "Cobra", "Lynx", "Frost", "Jinx", "Orion", "Viper", "Milo"
];
const BOT_PERKS = [
  "none", "tank", "assassin", "acrobat", "scavenger",
  "sprinter", "vampire", "martial_artist", "demolition", "ninja"
];
const BOT_HATS = [
  "none", "cap", "cowboy", "halo", "mohawk", "afro", "crown", "wizard",
  "ninja", "rgb", "tophat", "demon", "cat", "kabuto", "astronaut",
  "duck", "propeller", "pumpkin", "knight"
];
const BOT_AURAS = [
  "none", "none", "none", "none",
  "smoke", "fire", "frost", "nature", "sparkle", "hearts",
  "money", "shadow", "void", "glitch", "matrix", "rainbow", "electric"
];

const DIFF_CFG = {
  easy: {
    reactMs: 320,
    aimLerp: 0.11,
    aimJitter: 0.24,
    lead: 0.15,
    dodgeChance: 0.10,
    dashChance: 0.10,
    fireRateGate: 0.28,
    avoidTraps: false,
    blockBulletsWithThrow: false
  },
  normal: {
    reactMs: 185,
    aimLerp: 0.21,
    aimJitter: 0.095,
    lead: 0.55,
    dodgeChance: 0.22,
    dashChance: 0.22,
    fireRateGate: 0.62,
    avoidTraps: true,
    blockBulletsWithThrow: false
  },
  hard: {
    reactMs: 100,
    aimLerp: 0.36,
    aimJitter: 0.035,
    lead: 0.94,
    dodgeChance: 0.30,
    dashChance: 0.30,
    fireRateGate: 0.96,
    avoidTraps: true,
    blockBulletsWithThrow: true
  }
};

const PERK_PROFILES = {
  none: { rangeMult: 1.0, dashMult: 1.0, dodgeMult: 1.0, pickupMult: 1.0, jumpChance: 0.0007, strafeMs: 1100, retreatHp: 0.55 },
  tank: { rangeMult: 0.72, dashMult: 0.75, dodgeMult: 0.6, pickupMult: 1.0, jumpChance: 0.0003, strafeMs: 1450, retreatHp: 0.25 },
  assassin: { rangeMult: 0.65, dashMult: 1.45, dodgeMult: 1.25, pickupMult: 1.15, jumpChance: 0.001, strafeMs: 780, retreatHp: 0.35 },
  acrobat: { rangeMult: 0.92, dashMult: 1.2, dodgeMult: 1.3, pickupMult: 1.1, jumpChance: 0.0010, strafeMs: 850, retreatHp: 0.45 },
  scavenger: { rangeMult: 1.05, dashMult: 1.1, dodgeMult: 1.0, pickupMult: 1.55, jumpChance: 0.0007, strafeMs: 1000, retreatHp: 0.5 },
  sprinter: { rangeMult: 0.85, dashMult: 1.65, dodgeMult: 1.3, pickupMult: 1.2, jumpChance: 0.0014, strafeMs: 560, retreatHp: 0.45 },
  vampire: { rangeMult: 0.76, dashMult: 1.25, dodgeMult: 1.05, pickupMult: 1.3, jumpChance: 0.0009, strafeMs: 900, retreatHp: 0.3 },
  martial_artist: { rangeMult: 0.65, dashMult: 1.5, dodgeMult: 1.35, pickupMult: 1.0, jumpChance: 0.0012, strafeMs: 720, retreatHp: 0.3 },
  demolition: { rangeMult: 1.1, dashMult: 0.95, dodgeMult: 0.95, pickupMult: 1.25, jumpChance: 0.0006, strafeMs: 1050, retreatHp: 0.4 },
  ninja: { rangeMult: 0.8, dashMult: 1.4, dodgeMult: 1.5, pickupMult: 1.15, jumpChance: 0.0016, strafeMs: 660, retreatHp: 0.4 }
};

function createBotIdentity(existingNames) {
  const used = new Set((existingNames || []).map((n) => String(n || "").toLowerCase()));
  const pool = BOT_NAMES.filter((n) => !used.has(n.toLowerCase()));
  const baseName = pool.length > 0
    ? pool[Math.floor(Math.random() * pool.length)]
    : `Bot${Math.floor(10 + Math.random() * 89)}`;
  return {
    name: baseName,
    perk: BOT_PERKS[Math.floor(Math.random() * BOT_PERKS.length)],
    hat: BOT_HATS[Math.floor(Math.random() * BOT_HATS.length)],
    aura: BOT_AURAS[Math.floor(Math.random() * BOT_AURAS.length)]
  };
}

const ARCHETYPE_CFG = {
  rusher: {
    rangeMult: 0.60,
    dashMult: 1.35,
    holdFireFrac: 0.55,
    holdWaitMs: 0,
    lootPriority: 0.6,
    repositionAfterShots: 0,
    preferHighGround: false,
    bmChance: 0.55,
    friendlyChance: 0.20,
    idleEmoteChance: 0.004,
    emotes: ["flex", "spin", "bow", "taunt"]
  },
  camper: {
    rangeMult: 1.45,
    dashMult: 0.65,
    holdFireFrac: 0.95,
    holdWaitMs: 7500,
    lootPriority: 0.4,
    repositionAfterShots: 0,
    preferHighGround: false,
    bmChance: 0.50,
    friendlyChance: 0.35,
    idleEmoteChance: 0.008,
    emotes: ["salute", "bow", "taunt", "sit"]
  },
  ambusher: {
    rangeMult: 0.85,
    dashMult: 1.15,
    holdFireFrac: 0.72,
    holdWaitMs: 6500,
    lootPriority: 0.5,
    repositionAfterShots: 0,
    preferHighGround: false,
    bmChance: 0.60,
    friendlyChance: 0.25,
    idleEmoteChance: 0.005,
    emotes: ["laugh", "taunt", "sit", "flip"]
  },
  skirmisher: {
    rangeMult: 1.00,
    dashMult: 1.15,
    holdFireFrac: 0.80,
    holdWaitMs: 0,
    lootPriority: 0.9,
    repositionAfterShots: 3,
    preferHighGround: false,
    bmChance: 0.70,
    friendlyChance: 0.50,
    idleEmoteChance: 0.009,
    emotes: ["flip", "spin", "flex", "wave"]
  },
  opportunist: {
    rangeMult: 1.25,
    dashMult: 1.00,
    holdFireFrac: 0.88,
    holdWaitMs: 5000,
    lootPriority: 1.1,
    repositionAfterShots: 0,
    preferHighGround: false,
    bmChance: 0.60,
    friendlyChance: 0.50,
    idleEmoteChance: 0.010,
    emotes: ["laugh", "spin", "wave", "taunt"]
  },
  looter: {
    rangeMult: 1.00,
    dashMult: 1.05,
    holdFireFrac: 0.82,
    holdWaitMs: 0,
    lootPriority: 1.6,
    repositionAfterShots: 0,
    preferHighGround: false,
    bmChance: 0.55,
    friendlyChance: 0.45,
    idleEmoteChance: 0.008,
    emotes: ["flex", "laugh", "wave", "dance"]
  },
  highground: {
    rangeMult: 1.30,
    dashMult: 0.90,
    holdFireFrac: 0.90,
    holdWaitMs: 5500,
    lootPriority: 0.7,
    repositionAfterShots: 0,
    preferHighGround: true,
    bmChance: 0.55,
    friendlyChance: 0.35,
    idleEmoteChance: 0.007,
    emotes: ["salute", "taunt", "bow", "flex"]
  },
  chill: {
    rangeMult: 1.00,
    dashMult: 0.90,
    holdFireFrac: 0.85,
    holdWaitMs: 3500,
    lootPriority: 0.85,
    repositionAfterShots: 0,
    preferHighGround: false,
    bmChance: 0.85,
    friendlyChance: 0.92,
    idleEmoteChance: 0.022,
    emotes: ["wave", "dance", "sit", "salute", "flex", "flip"]
  }
};

function pickArchetypeForPerk(perk) {
  // Flexible weighted pool: any perk can roll almost any playstyle (e.g. Assassin can be ambusher, skirmisher, rusher, or camper).
  const weights = {
    rusher: 12,
    camper: 12,
    ambusher: 14,
    skirmisher: 14,
    opportunist: 12,
    looter: 12,
    highground: 12,
    chill: 12
  };
  if (perk === "assassin" || perk === "ninja" || perk === "acrobat") {
    weights.ambusher = 24;
    weights.skirmisher = 22;
    weights.rusher = 18;
    weights.highground = 14;
  } else if (perk === "scavenger") {
    weights.looter = 28;
    weights.opportunist = 18;
    weights.highground = 14;
  } else if (perk === "tank" || perk === "vampire" || perk === "sprinter") {
    weights.rusher = 24;
    weights.ambusher = 18;
    weights.skirmisher = 18;
  } else if (perk === "demolition") {
    weights.highground = 22;
    weights.camper = 18;
    weights.opportunist = 16;
  } else if (perk === "martial_artist") {
    weights.camper = 4;
    weights.looter = 10;
    weights.rusher = 26;
    weights.ambusher = 22;
    weights.skirmisher = 18;
    weights.opportunist = 10;
    weights.highground = 6;
    weights.chill = 8;
  }
  let total = 0;
  const keys = Object.keys(weights);
  for (let i = 0; i < keys.length; i++) total += weights[keys[i]];
  let r = Math.random() * total;
  for (let i = 0; i < keys.length; i++) {
    r -= weights[keys[i]];
    if (r <= 0) return keys[i];
  }
  return "chill";
}

function getPerceivedPos(enemy, now, reactMs) {
  const ew = enemy.w || (enemy.isJuggernaut ? 48 : 32);
  const eh = enemy.h || (enemy.isJuggernaut ? 84 : 50);
  if (!reactMs || !enemy._posHist || enemy._posHist.length === 0) {
    return {
      x: (enemy.x || 0) + ew * 0.5,
      y: (enemy.y || 0) + eh * 0.45,
      dx: enemy.dx || 0,
      dy: enemy.dy || 0,
      w: ew,
      h: eh
    };
  }
  const targetTs = now - reactMs;
  const hist = enemy._posHist;
  let idx = 0;
  for (let i = hist.length - 1; i >= 0; i--) {
    if (hist[i].ts <= targetTs) {
      idx = i;
      break;
    }
  }
  const s = hist[idx];
  const prev = idx > 0 ? hist[idx - 1] : s;
  return {
    x: (s.x || 0) + (s.w || ew) * 0.5,
    y: (s.y || 0) + (s.h || eh) * 0.45,
    dx: idx > 0 ? (s.x - prev.x) : (enemy.dx || 0),
    dy: idx > 0 ? (s.y - prev.y) : (enemy.dy || 0),
    w: s.w || ew,
    h: s.h || eh
  };
}


export {
  BOT_NAMES, BOT_PERKS, BOT_HATS, BOT_AURAS,
  DIFF_CFG, PERK_PROFILES, BOT_WEAPONS, WEAPON_POWER, WEAPON_RANGE_BANDS,
  getWeaponCfg, getWeaponRangeBand, getWeaponPower,
  ARCHETYPE_CFG, pickArchetypeForPerk, getPerceivedPos,
  createBotIdentity
};
