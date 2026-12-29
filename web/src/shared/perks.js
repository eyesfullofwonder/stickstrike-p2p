import { WEAPONS } from "./weapons.js";
const PERKS = {
  none: {
    id: "none",
    name: "SURVIVOR",
    emoji: "\u{1F9D1}",
    desc: "Regenerates +4 HP/s after 4s without taking damage."
  },
  tank: {
    id: "tank",
    name: "TANK",
    emoji: "\u{1F6E1}\uFE0F",
    desc: "+50 max HP, heavier & slower.",
    apply(f) {
      f.maxHealth = 150;
      f.health = 150;
      f._speedMult = 0.9;
      f._jumpMult = 0.9;
      f._dashCdMult = 1.2;
    }
  },
  assassin: {
    id: "assassin",
    name: "ASSASSIN",
    emoji: "\u{1F5E1}\uFE0F",
    desc: "Fast flanker. Backstab deals 1.75x damage.",
    apply(f) {
      f.maxHealth = 90;
      f.health = 90;
      f._speedMult = 1.26;
      f._jumpMult = 1.08;
      f._dashCdMult = 0.78;
    }
  },
  acrobat: {
    id: "acrobat",
    name: "ACROBAT",
    emoji: "\u{1F938}",
    desc: "Triple jump, shorter dash CD, -20 max HP.",
    apply(f) {
      f.maxHealth = 80;
      f.health = 80;
      f.extraJumps = 1;
      f._speedMult = 1.16;
      f._jumpMult = 1.15;
      f._dashCdMult = 0.8;
    }
  },
  scavenger: {
    id: "scavenger",
    name: "SCAVENGER",
    emoji: "\u{1F392}",
    desc: "+50% weapon ammo. +15% speed running toward nearby weapons.",
    apply(f) {
      f.maxHealth = 100;
      f.health = 100;
      f._speedMult = 1;
      f._jumpMult = 0.97;
      f._dashCdMult = 1;
    }
  },
  sprinter: {
    id: "sprinter",
    name: "SPRINTER",
    emoji: "\u{1F3C3}",
    desc: "Fastest sprint speed (+38%) & shorter dash CD.",
    apply(f) {
      f.maxHealth = 90;
      f.health = 90;
      f._speedMult = 1.38;
      f._jumpMult = 1.1;
      f._dashCdMult = 0.85;
    }
  },
  vampire: {
    id: "vampire",
    name: "VAMPIRE",
    emoji: "\u{1F9DB}",
    desc: "Kills +15 HP. Injured foes drop +10 HP Blood Orbs every 50 dmg (no overheal).",
    apply(f) {
      f.maxHealth = 100;
      f.health = 100;
      f._speedMult = 1.02;
      f._jumpMult = 1.02;
      f._dashCdMult = 0.92;
    }
  },
  martial_artist: {
    id: "martial_artist",
    name: "MARTIAL ARTIST",
    emoji: "\u{1F94B}",
    desc: "Unarmed punch: 27 dmg + 32% faster. Heavy hit disarms (5s target CD).",
    apply(f) {
      f.maxHealth = 100;
      f.health = 100;
      f._speedMult = 1.04;
      f._jumpMult = 1.05;
      f._dashCdMult = 0.85;
      f._punchDmg = 27;
      f._punchKb = 14;
      f._punchCd = 340;
    }
  },
  demolition: {
    id: "demolition",
    name: "DEMOLITION EXPERT",
    emoji: "\u{1F9E8}",
    desc: "Explosive area +20%, self-immune. Extra ammo on Rockets (5) & Bombs (2).",
    apply(f) {
      f.maxHealth = 105;
      f.health = 105;
      f._speedMult = 0.95;
      f._jumpMult = 0.96;
      f._dashCdMult = 1.1;
    }
  },
  ninja: {
    id: "ninja",
    name: "NINJA",
    emoji: "\u{1F977}",
    desc: "High speed & jumps, faster punches. Ninja Star: 2x dmg & 5 ammo.",
    apply(f) {
      f.maxHealth = 85;
      f.health = 85;
      f._speedMult = 1.3;
      f._jumpMult = 1.15;
      f._dashCdMult = 0.75;
      f._punchCd = 450;
    }
  }
};
function applyPerk(fighter, perkId) {
  fighter.perk = perkId || "none";
  fighter._speedMult = 1;
  fighter._baseSpeedMult = 1;
  fighter._dashCdMult = 1;
  fighter.extraJumps = 0;
  fighter._punchDmg = 25;
  fighter._punchKb = 8;
  fighter._punchCd = 500;
  fighter._jumpMult = 1;
  const perk = PERKS[perkId];
  if (perk && perk.apply) perk.apply(fighter);
  fighter._baseSpeedMult = fighter._speedMult;
}
function getPerkWeaponAmmo(perk, wepType, baseAmmo) {
  const cfg = wepType && WEAPONS[wepType];
  let ammo = baseAmmo !== void 0 && baseAmmo !== null ? baseAmmo : (cfg ? cfg.ammo : 0);
  if (!cfg) return ammo;
  if (perk === "scavenger" && !cfg.noScavBonus) {
    ammo = Math.ceil(ammo * 1.5);
  } else if (perk === "demolition") {
    if (wepType === "rocket") ammo = Math.max(ammo, 5);
    else if (wepType === "grenade" || wepType === "freeze") ammo = Math.max(ammo, 2);
  } else if (perk === "ninja" && wepType === "ninjaStar") {
    ammo = Math.max(ammo, 5);
  }
  return ammo;
}
function getPerkList() {
  return Object.values(PERKS).map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, desc: p.desc }));
}
export { PERKS, applyPerk, getPerkList, getPerkWeaponAmmo };
