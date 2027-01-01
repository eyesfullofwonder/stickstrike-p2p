import { WeaponPickup } from "./game_logic.js";
const BUFFS = {
  medkit: {
    id: "medkit",
    name: "MEDKIT",
    color: "#2ecc71",
    glowColor: "#27ae60",
    isTrap: false,
    emoji: "\u{1F48A}",
    apply(fighter, room) {
      fighter.health = Math.min(fighter.maxHealth, fighter.health + 50);
      if (room) room.io.to(room.id).emit("sfx", { type: "buff_medkit", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  adrenaline: {
    id: "adrenaline",
    name: "ADRENALINE",
    color: "#f1c40f",
    glowColor: "#e67e22",
    isTrap: false,
    emoji: "\u26A1",
    apply(fighter, room) {
      fighter.buffAdrenaline = 600;
      if (room) room.io.to(room.id).emit("sfx", { type: "buff_adrenaline", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  phantom: {
    id: "phantom",
    name: "PHANTOM",
    color: "#9b59b6",
    glowColor: "#8e44ad",
    isTrap: false,
    emoji: "\u{1F47B}",
    apply(fighter, room) {
      fighter.buffPhantom = 480;
      if (room) room.io.to(room.id).emit("sfx", { type: "buff_phantom", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  overdrive: {
    id: "overdrive",
    name: "OVERDRIVE",
    color: "#1abc9c",
    glowColor: "#16a085",
    isTrap: false,
    emoji: "\u{1F680}",
    apply(fighter, room) {
      fighter.dashCooldown = 0;
      fighter.buffOverdriveDashes = 3;
      fighter.dashCooldown = 0;
      if (room) room.io.to(room.id).emit("sfx", { type: "buff_overdrive", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  aegis: {
    id: "aegis",
    name: "AEGIS",
    color: "#3498db",
    glowColor: "#2980b9",
    isTrap: false,
    emoji: "\u{1F6E1}\uFE0F",
    apply(fighter, room) {
      fighter.buffAegis = true;
      if (room) room.io.to(room.id).emit("sfx", { type: "buff_aegis", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  // --- TRAPLAR (görsel olarak benzer ama efekt kötü) ---
  poison: {
    id: "poison",
    name: "POISON",
    color: "#2ecc71",
    glowColor: "#27ae60",
    // Medkit gibi görünür
    isTrap: true,
    emoji: "\u2620\uFE0F",
    apply(fighter, room) {
      fighter.trapPoison = 300;
      if (room) room.io.to(room.id).emit("sfx", { type: "debuff_poison", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  confusion: {
    id: "confusion",
    name: "CONFUSION",
    color: "#1abc9c",
    glowColor: "#16a085",
    // Overdrive gibi görünür
    isTrap: true,
    emoji: "\u{1F300}",
    apply(fighter, room) {
      fighter.trapConfusion = 300;
      if (room) room.io.to(room.id).emit("sfx", { type: "debuff_confusion", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  frostbite: {
    id: "frostbite",
    name: "FROSTBITE",
    color: "#f1c40f",
    glowColor: "#e67e22",
    // Adrenaline gibi görünür
    isTrap: true,
    emoji: "\u{1F9CA}",
    apply(fighter, room) {
      fighter.iceTimer = 180;
      if (room) room.io.to(room.id).emit("sfx", { type: "frost_effect", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  disarm: {
    id: "disarm",
    name: "DISARM",
    color: "#9b59b6",
    glowColor: "#8e44ad",
    // Phantom gibi görünür
    isTrap: true,
    emoji: "\u{1F6AB}",
    apply(fighter, room) {
      if (fighter.weapon && room) {
        const pickup = new WeaponPickup(
          fighter.weapon.type,
          fighter.x,
          fighter.y - 24,
          (Math.random() - 0.5) * 9,
          -7,
          fighter.id,
          fighter.weapon.ammo
        );
        pickup.roomRef = room;
        pickup._bonusApplied = true;
        room.pickups.push(pickup);
        if (room._createP2BodyForPickup) {
          room._createP2BodyForPickup(pickup);
          pickup.useP2 = true;
        }
        fighter.weapon = null;
      }
      fighter.trapDisarm = 240;
      if (room) room.io.to(room.id).emit("sfx", { type: "debuff_disarm", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  },
  jackinthebox: {
    id: "jackinthebox",
    name: "JACK-IN-THE-BOX",
    color: "#3498db",
    glowColor: "#2980b9",
    // Aegis gibi görünür
    isTrap: true,
    emoji: "\u{1F4A5}",
    apply(fighter, room) {
      fighter.trapJackTimer = 60;
      if (room) room.io.to(room.id).emit("sfx", { type: "debuff_jackinthebox", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    }
  }
};
const BUFF_KEYS = Object.keys(BUFFS).filter((k) => !BUFFS[k].isTrap);
const TRAP_KEYS = Object.keys(BUFFS).filter((k) => BUFFS[k].isTrap);
function randomCapsuleType() {
  return Math.random() < 0.75 ? BUFF_KEYS[Math.floor(Math.random() * BUFF_KEYS.length)] : TRAP_KEYS[Math.floor(Math.random() * TRAP_KEYS.length)];
}
function tickBuffs(fighter, room) {
  if (fighter.buffAdrenaline > 0) {
    fighter._speedMult = 1.5;
    fighter.buffAdrenaline--;
    if (fighter.buffAdrenaline <= 0) fighter._speedMult = fighter._baseSpeedMult !== void 0 ? fighter._baseSpeedMult : (fighter.perk === "tank" ? 0.9 : 1);
  }
  if (fighter.buffPhantom > 0) fighter.buffPhantom--;
  if (fighter.trapPoison > 0) {
    fighter.trapPoison--;
    if (fighter.trapPoison % 60 === 0) {
      fighter.health = Math.max(1, fighter.health - 5);
    }
  }
  if (fighter.trapConfusion > 0) fighter.trapConfusion--;
  if (fighter.trapDisarm > 0) {
    fighter.trapDisarm--;
  }
  if (fighter.trapJackTimer > 0) {
    fighter.trapJackTimer--;
    if (fighter.trapJackTimer === 0) {
      if (fighter.buffAegis) {
        fighter.buffAegis = false;
        if (room) {
          room.io.to(room.id).emit("vfx", { type: "aegis_break", x: fighter.x + 16, y: fighter.y + 25 });
          room.io.to(room.id).emit("sfx", { type: "parry", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
        }
      } else {
        fighter.health = Math.max(0, fighter.health - 80);
      }
      if (room) {
        room.io.to(room.id).emit("vfx", { type: "explosion", x: fighter.x + 16, y: fighter.y + 25 });
        room.io.to(room.id).emit("sfx", { type: "explode", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
      }
    }
  }
}
export { BUFFS, randomCapsuleType, tickBuffs };
