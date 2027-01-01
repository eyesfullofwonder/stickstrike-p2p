const WEAPONS = {
  pistol: { name: "PISTOL", dmg: 16, fireRate: 340, speed: 23, ammo: 12, type: "bullet", color: "#aaa", grav: 0.065, recoil: 1.5, hitKb: 2.5, w: 20, h: 14, mass: 1.5 },
  ak47: { name: "AK-47", dmg: 20, fireRate: 150, speed: 26, ammo: 30, type: "bullet", color: "#855", grav: 0.055, recoil: 2.2, hitKb: 3, w: 55, h: 22, mass: 3.5 },
  m4: { name: "M4A1", dmg: 13, fireRate: 110, speed: 28, ammo: 35, type: "bullet", color: "#558", grav: 0.05, recoil: 1.6, hitKb: 2.2, w: 58, h: 24, mass: 3 },
  shotgun: { name: "SHOTGUN", dmg: 10, fireRate: 1200, speed: 18, ammo: 8, type: "pellet", color: "#f8c200", grav: 0.25, count: 6, spread: 0.35, knockback: 15, recoil: 15, hitKb: 2.5, w: 50, h: 15, mass: 3.2 },
  rocket: { name: "SHRAPNEL ROCKET", dmg: 55, fireRate: 1800, speed: 20, ammo: 3, type: "missile", color: "#f55", area: 125, grav: 0.1, recoil: 7, hitKb: 15, w: 75, h: 16, mass: 4 },
  laser: { name: "LASER", dmg: 10, fireRate: 900, speed: 0, ammo: 3, type: "laser_beam", color: "#22d3ee", grav: 0, w: 50, h: 12, mass: 2.5, chargeTicks: 24, beamTicks: 60, tickEvery: 6, range: 2000, beamWidth: 42, mapOnly: true },
  awp: { name: "AWP", dmg: 110, fireRate: 2e3, speed: 80, ammo: 4, type: "bolt", color: "#0f0", grav: 0, recoil: 9, hitKb: 14, w: 85, h: 15, mass: 5 },
  // --- YENİ ATEŞLİ SİLAHLAR ---
  revolver: { name: "REVOLVER", dmg: 34, fireRate: 480, speed: 34, ammo: 6, type: "bullet", color: "#cbd5e1", grav: 0.04, recoil: 5.5, hitKb: 6.5, w: 30, h: 16, mass: 1.8 },
  smg_m45: { name: "M45 SMG", dmg: 11, fireRate: 102, speed: 25, ammo: 28, type: "bullet", color: "#64748b", grav: 0.07, recoil: 1.3, hitKb: 1.8, w: 46, h: 20, mass: 2.6 },
  smg_ppsh: { name: "PPSH-41", dmg: 7, fireRate: 62, speed: 24, ammo: 42, type: "bullet", color: "#a16207", grav: 0.08, recoil: 1.1, hitKb: 1.4, w: 54, h: 22, mass: 2.9 },
  lever: { name: "WINCHESTER", dmg: 48, fireRate: 760, speed: 38, ammo: 6, type: "bullet", color: "#b45309", grav: 0.035, recoil: 6, hitKb: 7.5, w: 66, h: 16, mass: 3.4 },
  silenced: { name: "SILENCED", dmg: 14, fireRate: 260, speed: 26, ammo: 10, type: "bullet", color: "#475569", grav: 0.055, recoil: 0.9, hitKb: 2, w: 34, h: 13, mass: 1.6 },
  sks: { name: "SKS", dmg: 34, fireRate: 400, speed: 36, ammo: 10, type: "bullet", color: "#92400e", grav: 0.035, recoil: 3.8, hitKb: 5, w: 64, h: 18, mass: 3.3 },
  freeze: { name: "FREEZE BOMB", dmg: 10, fireRate: 800, speed: 18, ammo: 1, type: "freeze", color: "#00ffff", area: 100, grav: 0.4, w: 12, h: 12, mass: 1 },
  grenade: { name: "GRENADE", dmg: 50, fireRate: 800, speed: 18, ammo: 1, type: "grenade", color: "#27ae60", area: 120, grav: 0.4, hitKb: 12, w: 12, h: 12, mass: 1 },
  // --- YAKINDÖVÜŞ / ÖZEL SİLAHLAR ---
  sword: { name: "SWORD", dmg: 35, fireRate: 680, speed: 0, ammo: 1, type: "melee_sword", color: "#ecf0f1", grav: 0, hitKb: 10, w: 60, h: 10, mass: 2 },
  javelin: { name: "JAVELIN", dmg: 30, fireRate: 600, speed: 22, ammo: 1, type: "melee_javelin", color: "#e67e22", grav: 0.3, hitKb: 9, w: 80, h: 6, mass: 1.5 },
  bow: { name: "BOW", dmg: 10, fireRate: 100, speed: 0, ammo: 10, type: "melee_bow", color: "#8B4513", grav: 0, hitKb: 4.5, w: 20, h: 60, mass: 1.2 },
  ninjaStar: { name: "NINJA STAR", dmg: 15, fireRate: 260, speed: 18, ammo: 3, type: "melee_ninja_star", color: "#95a5a6", grav: 0.22, w: 16, h: 16, mass: 0.5 },
  harpoon: { name: "HARPOON", dmg: 12, fireRate: 300, speed: 28, ammo: 999, infiniteAmmo: true, type: "harpoon", color: "#f28c28", grav: 0, hitKb: 0, w: 60, h: 18, mass: 2.2, range: 450, windowMs: 2000, pullMaxMs: 800, reelMs: 1200, meetLockMs: 250, noScavBonus: true },
  hammer: { name: "WARHAMMER", dmg: 35, maxDmg: 60, fireRate: 900, speed: 0, ammo: 999, infiniteAmmo: true, type: "hammer", color: "#ff8a1e", grav: 0, hitKb: 22, w: 64, h: 34, mass: 4.2, chargeTicks: 90, missLockMs: 500, airLockMs: 600, iceBonusDmg: 10 },
  lightning_staff: { name: "LIGHTNING STAFF", dmg: 50, fireRate: 1000, speed: 0, ammo: 3, type: "lightning_staff", color: "#22d3ee", grav: 0, hitKb: 0, w: 66, h: 22, mass: 2, chargeTicks: 0, warnTicks: 54, radius: 58 },
  blood_staff: { name: "BLOOD STAFF", dmg: 22, fireRate: 440, speed: 14, ammo: 12, type: "blood_staff", color: "#ff2b45", grav: 0, hitKb: 3.5, w: 62, h: 22, mass: 2, hpCost: 6, hpReturn: 10, frenzyMult: 1.35 },
  ice_staff: { name: "ICE STAFF", dmg: 0, fireRate: 800, speed: 0, ammo: 3, type: "ice_staff", color: "#7fe9ff", grav: 0, hitKb: 0, w: 64, h: 22, mass: 2, range: 400 },
  // --- PORTAL LAB DEVICES (single-use) ---
  portal_blue: { name: "BLUE PORTAL", dmg: 0, fireRate: 300, speed: 28, ammo: 1, type: "portal_blue", color: "#38bdf8", grav: 0, w: 36, h: 16, mass: 1.5, mapOnly: true, noScavBonus: true },
  portal_orange: { name: "ORANGE PORTAL", dmg: 0, fireRate: 300, speed: 28, ammo: 1, type: "portal_orange", color: "#fb923c", grav: 0, w: 36, h: 16, mass: 1.5, mapOnly: true, noScavBonus: true }
};
export { WEAPONS };
