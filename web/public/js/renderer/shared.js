const VIEW_W = 1600;
const VIEW_H = 800;
const PLAYER_BODY_COLOR = "#ed4245";
function getFighterHurtbox(f) {
  const x = f.x || 0;
  const y = f.y || 0;
  const isC = !!(f.isCrouching || f.anim === "crouch");
  const isJg = !!(f.jg || f.isJuggernaut);
  if (isJg) {
    if (isC) return { x, y: y - 19, w: 36, h: 75, headH: 30, legRatio: 0.72 };
    return { x, y: y - 8, w: 36, h: 92, headH: 30, legRatio: 0.72 };
  }
  if (isC) return { x, y: y - 14, w: 24, h: 50, headH: 20, legRatio: 0.72 };
  return { x, y: y - 6, w: 24, h: 62, headH: 20, legRatio: 0.72 };
}
const PERK_DESC = {
  none: "No perk equipped.",
  vampire: "Heal for a portion of damage dealt with melee.",
  scavenger: "Ammo pickups grant 50% more bullets.",
  tank: "Increased health but slightly slower movement.",
  ninja: "Faster movement and higher jump height.",
  assassin: "Deal more damage when attacking from behind.",
  acrobat: "Gain an additional jump in mid-air.",
  sprinter: "Significantly faster movement speed.",
  martial_artist: "Unarmed attacks deal massive damage and knockback.",
  demolition: "Explosives have a larger radius and self-immunity.",
  ninja: "Faster movement, higher jumps, and 2x Ninja Star damage."
};
const CHARACTER_DATA = {
  none: { name: "SURVIVOR", emoji: "\u{1F9D1}", hp: 67, spd: 62, agi: 62, bio: "Balanced all-rounder who recovers between fights.", perk: "100 HP · Heals +4 HP/s after 4s out of combat." },
  tank: { name: "TANK", emoji: "\u{1F6E1}\uFE0F", hp: 100, spd: 50, agi: 48, bio: "Armored frontline bruiser built to outlast duels.", perk: "150 HP · High durability, slower move & dash." },
  assassin: { name: "ASSASSIN", emoji: "\u{1F5E1}\uFE0F", hp: 60, spd: 82, agi: 78, bio: "Lethal flanker that punishes exposed backs.", perk: "90 HP · Fast flanker · 1.75x damage from behind." },
  acrobat: { name: "ACROBAT", emoji: "\u{1F938}", hp: 53, spd: 74, agi: 100, bio: "Aerial specialist with unmatched vertical control.", perk: "80 HP · Triple jump, higher leaps & fast dash." },
  scavenger: { name: "SCAVENGER", emoji: "\u{1F392}", hp: 67, spd: 66, agi: 60, bio: "First to the loot with deeper magazines.", perk: "100 HP · +50% ammo & +15% speed chasing weapons." },
  sprinter: { name: "SPRINTER", emoji: "\u{1F3C3}", hp: 60, spd: 100, agi: 82, bio: "Pure velocity to dodge, kite, and rush.", perk: "90 HP · +38% sprint speed & faster dash cooldown." },
  vampire: { name: "VAMPIRE", emoji: "\u{1F9DB}", hp: 67, spd: 64, agi: 66, bio: "Sustains through combat by draining enemies.", perk: "100 HP · +15 HP on kill & heals from enemy blood." },
  martial_artist: { name: "MARTIAL ARTIST", emoji: "\u{1F94B}", hp: 67, spd: 66, agi: 74, bio: "Deadly close-quarters brawler even unarmed.", perk: "100 HP · Faster, stronger fists · Heavy hit disarms." },
  demolition: { name: "DEMOLITION EXPERT", emoji: "\u{1F9E8}", hp: 70, spd: 56, agi: 54, bio: "Blast specialist immune to own explosives.", perk: "105 HP · Self-blast immune, +20% radius, extra rockets/bombs." },
  ninja: { name: "NINJA", emoji: "\u{1F977}", hp: 57, spd: 88, agi: 92, bio: "Swift shadow fighter with deadly shurikens.", perk: "85 HP · High speed & jump · Ninja Star 2x dmg & 5 ammo." }
};
let CHARACTER_PALETTES = {
  none: { skin: "#f5d2bc", skinShade: "#dfb197", shirt: "#2b3142", vest: "#2b3142", pants: "#232838", pantsBack: "#171b26", boot: "#202535", bootSole: PLAYER_BODY_COLOR, hair: "#252b3b", accent: PLAYER_BODY_COLOR, glove: "#1a1f2d" },
  tank: { skin: "#ecc8a8", skinShade: "#d2aa88", shirt: "#3a4252", vest: "#4a5568", pants: "#252c3b", pantsBack: "#181d28", boot: "#222836", bootSole: "#00e5ff", hair: "#64748b", accent: "#00e5ff", glove: "#334155" },
  assassin: { skin: "#ebd0bc", skinShade: "#cfa990", shirt: "#171926", vest: "#1c1f30", pants: "#131521", pantsBack: "#0c0e17", boot: "#11131e", bootSole: "#c56cf0", hair: "#151726", accent: "#c56cf0", glove: "#1a1d2e" },
  acrobat: { skin: "#ffd6b8", skinShade: "#e5b594", shirt: "#f5c542", vest: "#f5c542", pants: "#174d56", pantsBack: "#0f363d", boot: "#1e2433", bootSole: "#ff2e88", hair: "#ff2e88", accent: "#10b981", glove: "#10b981" },
  scavenger: { skin: "#e6be98", skinShade: "#c89e78", shirt: "#34495e", vest: "#6d533b", pants: "#4a3d31", pantsBack: "#332921", boot: "#3d2c20", bootSole: "#f59e0b", hair: "#d97706", accent: "#f59e0b", glove: "#5c4028" },
  sprinter: { skin: "#f5cfa8", skinShade: "#d9ae84", shirt: "#e11d48", vest: "#e11d48", pants: "#1e3a8a", pantsBack: "#152861", boot: "#141c2b", bootSole: "#06b6d4", hair: "#06b6d4", accent: "#06b6d4", glove: "#0891b2" },
  vampire: { skin: "#e4eaf5", skinShade: "#c6cfe0", shirt: "#3b1026", vest: "#1f1626", pants: "#181422", pantsBack: "#100d17", boot: "#14101c", bootSole: "#dc2626", hair: "#161421", accent: "#dc2626", glove: "#251a2e" },
  martial_artist: { skin: "#f0c59e", skinShade: "#d4a37b", shirt: "#f1f5f9", vest: "#1e202b", pants: "#e2e8f0", pantsBack: "#b8c2d1", boot: "#1e202b", bootSole: "#ef4444", hair: "#181822", accent: "#ef4444", glove: "#dc2626" },
  demolition: { skin: "#e8c19a", skinShade: "#cca078", shirt: "#334155", vest: "#3d4756", pants: "#274c3c", pantsBack: "#1a3529", boot: "#1e2530", bootSole: "#f59e0b", hair: "#2b3340", accent: "#f59e0b", glove: "#26303d" },
  ninja: { skin: "#ecc4a0", skinShade: "#cfa37e", shirt: "#1b1b36", vest: "#161530", pants: "#121126", pantsBack: "#0b0a1a", boot: "#15142b", bootSole: "#ef4444", hair: "#14132b", accent: "#ef4444", glove: "#1e1d3b" }
};
function getCharacterPalette(perk) {
  const fallback = CHARACTER_PALETTES.none;
  const palettes = CHARACTER_PALETTES || { none: fallback };
  return palettes[perk] || palettes.none || fallback;
}
const _colorRgbCache = /* @__PURE__ */ new Map();
function _parseColorRgb(color) {
  if (!color || typeof color !== "string") return { r: 200, g: 200, b: 200 };
  const cached = _colorRgbCache.get(color);
  if (cached) return cached;
  let r = 200, g = 200, b = 200;
  if (color[0] === "#") {
    let h = color.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length >= 6) {
      r = parseInt(h.slice(0, 2), 16) || 0;
      g = parseInt(h.slice(2, 4), 16) || 0;
      b = parseInt(h.slice(4, 6), 16) || 0;
    }
  } else if (color.startsWith("rgb")) {
    const m = color.match(/\d+/g);
    if (m && m.length >= 3) {
      r = parseInt(m[0], 10) || 0;
      g = parseInt(m[1], 10) || 0;
      b = parseInt(m[2], 10) || 0;
    }
  }
  const res = { r, g, b };
  if (_colorRgbCache.size < 256) _colorRgbCache.set(color, res);
  return res;
}
function darkenColor(color, factor) {
  const { r, g, b } = _parseColorRgb(color);
  const f = Math.max(0, Math.min(2, factor));
  return `rgb(${Math.min(255, Math.round(r * f))},${Math.min(255, Math.round(g * f))},${Math.min(255, Math.round(b * f))})`;
}
function shadeColor(color, pct) {
  const { r, g, b } = _parseColorRgb(color);
  const t = pct < 0 ? 0 : 255;
  const p = Math.abs(pct);
  return `rgb(${Math.round((t - r) * p + r)},${Math.round((t - g) * p + g)},${Math.round((t - b) * p + b)})`;
}
function hexToRgba(color, alpha) {
  const { r, g, b } = _parseColorRgb(color);
  return `rgba(${r},${g},${b},${alpha})`;
}
function extend(a, b) {
  for (var prop in b) {
    a[prop] = b[prop];
  }
  return a;
}
function Vector(x, y) {
  this.x = x || 0;
  this.y = y || 0;
}
Vector.prototype.set = function(v) {
  this.x = v.x;
  this.y = v.y;
};
Vector.prototype.add = function(v) {
  this.x += v.x;
  this.y += v.y;
};
Vector.prototype.subtract = function(v) {
  this.x -= v.x;
  this.y -= v.y;
};
Vector.prototype.scale = function(s) {
  this.x *= s;
  this.y *= s;
};
Vector.subtract = function(a, b) {
  return new Vector(a.x - b.x, a.y - b.y);
};
Vector.addDistance = function(vector, distance, angle) {
  return new Vector(vector.x + Math.cos(angle) * distance, vector.y + Math.sin(angle) * distance);
};
function Particle(x, y) {
  this.position = new Vector(x, y);
  this.previousPosition = new Vector(x, y);
}
Particle.prototype.update = function(friction, gravity) {
  var velocity = Vector.subtract(this.position, this.previousPosition);
  velocity.scale(friction);
  this.previousPosition.set(this.position);
  this.position.add(velocity);
  this.position.add(gravity);
};
function StickConstraint(particleA, particleB, distance) {
  this.particleA = particleA;
  this.particleB = particleB;
  if (distance) {
    this.distance = distance;
  } else {
    var delta = Vector.subtract(particleA.position, particleB.position);
    this.distance = delta.magnitude;
  }
  this.distanceSqrd = this.distance * this.distance;
}
StickConstraint.prototype.update = function() {
  var delta = Vector.subtract(this.particleA.position, this.particleB.position);
  var mag = Math.sqrt(delta.x * delta.x + delta.y * delta.y);
  if (mag === 0) return;
  var scale = (this.distance - mag) / mag * 0.5;
  delta.scale(scale);
  this.particleA.position.add(delta);
  this.particleB.position.subtract(delta);
};
function PinConstraint(particle, position) {
  this.particle = particle;
  this.position = position;
}
PinConstraint.prototype.update = function() {
  this.particle.position.set(this.position);
};
function ChainLinkConstraint(particleA, particleB, distance, shiftEase) {
  this.particleA = particleA;
  this.particleB = particleB;
  this.distance = distance;
  this.distanceSqrd = distance * distance;
  this.shiftEase = shiftEase === void 0 ? 0.85 : shiftEase;
}
ChainLinkConstraint.prototype.update = function() {
  var delta = Vector.subtract(this.particleA.position, this.particleB.position);
  var deltaMagSqrd = delta.x * delta.x + delta.y * delta.y;
  if (deltaMagSqrd <= this.distanceSqrd || deltaMagSqrd === 0) {
    return;
  }
  var mag = Math.sqrt(deltaMagSqrd);
  var invMag = this.distance / mag;
  var newPosX = this.particleA.position.x - delta.x * invMag;
  var newPosY = this.particleA.position.y - delta.y * invMag;
  var shiftX = (newPosX - this.particleB.position.x) * this.shiftEase;
  var shiftY = (newPosY - this.particleB.position.y) * this.shiftEase;
  this.particleB.previousPosition.x += shiftX;
  this.particleB.previousPosition.y += shiftY;
  this.particleB.position.x = newPosX;
  this.particleB.position.y = newPosY;
};
function LinkConstraint(particleA, particleB, distance) {
  this.particleA = particleA;
  this.particleB = particleB;
  this.distance = distance;
  this.distanceSqrd = distance * distance;
}
LinkConstraint.prototype.update = function() {
  var delta = Vector.subtract(this.particleA.position, this.particleB.position);
  var deltaMagSqrd = delta.x * delta.x + delta.y * delta.y;
  if (deltaMagSqrd <= this.distanceSqrd) {
    return;
  }
  var mag = Math.sqrt(delta.x * delta.x + delta.y * delta.y);
  if (mag === 0) return;
  var scale = (this.distance - mag) / mag * 0.5;
  delta.scale(scale);
  this.particleA.position.add(delta);
  this.particleB.position.subtract(delta);
};
