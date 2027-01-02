const MELEE_WEAPONS = {
  sword: {
    name: "SWORD",
    dmg: 35,
    fireRate: 680,
    speed: 0,
    ammo: 1,
    type: "melee_sword",
    color: "#ecf0f1",
    grav: 0,
    range: 30,
    // Vuruş mesafesi
    knockback: 12
  },
  javelin: {
    name: "JAVELIN",
    dmg: 30,
    fireRate: 600,
    speed: 22,
    ammo: 1,
    type: "melee_javelin",
    color: "#e67e22",
    grav: 0.3,
    meleeDmg: 30,
    throwDmg: 70,
    throwSpeed: 26,
    range: 55
  },
  bow: {
    name: "BOW",
    dmg: 10,
    fireRate: 100,
    speed: 0,
    ammo: 10,
    type: "melee_bow",
    color: "#8B4513",
    grav: 0,
    minDmg: 10,
    maxDmg: 60,
    chargeTime: 45,
    // 0.75sn @ 60fps
    minSpeed: 10,
    maxSpeed: 27
  },
  ninjaStar: {
    name: "NINJA STAR",
    dmg: 15,
    fireRate: 260,
    speed: 18,
    ammo: 3,
    type: "melee_ninja_star",
    color: "#95a5a6",
    grav: 0,
    count: 1,
    spreadAngle: 0
  }
};
function inOverheadSwingArc(cx, cy, dir, reach, tx, ty, tw, th) {
  const px = Math.max(tx, Math.min(cx, tx + tw));
  const py = Math.max(ty, Math.min(cy, ty + th));
  const dx = px - cx;
  const dy = py - cy;
  if (dx * dx + dy * dy > reach * reach) return false;
  const rx = dx * dir;
  if (rx < -18 && dy >= -10) return false;
  if (dy > 58) return false;
  return true;
}
function fireSword(fighter, projectiles, room, now, Projectile) {
  const w = MELEE_WEAPONS.sword;
  if (now - fighter.lastFireTime < w.fireRate) return;
  if (fighter.input.attack2) {
    fighter.parryTimer = 18;
    fighter.lastFireTime = now;
    if (room) room.io.to(room.id).emit("sfx", { type: "sword_slash", x: Math.round((fighter.x || 0) + 16), y: Math.round((fighter.y || 0) + 25) });
    return;
  }
  fighter.lastFireTime = now;
  if (fighter._lastSwordMs && now - fighter._lastSwordMs < 950) {
    fighter._swordCombo = fighter._swordCombo ? 0 : 1;
  } else {
    fighter._swordCombo = 0;
  }
  fighter._lastSwordMs = now;
  const isSweep = fighter._swordCombo === 1;
  fighter.anim = "sword_swing";
  fighter.animT = 16;
  const centerX = fighter.isJuggernaut ? fighter.x + 24 : fighter.x + 16;
  const centerY = (fighter.isJuggernaut ? fighter.y + 42 : fighter.y + 25) - (fighter.isCrouching ? 20 : 0);
  const aim = fighter.angle || 0;
  const facingLeft = Math.abs(aim) > Math.PI / 2;
  const fSign = facingLeft ? -1 : 1;
  const sc = fighter.isJuggernaut ? 1.35 : 1;
  const sharedHits = [];
  // Hit 1 (Overhead Chop): high-to-front arc, high headshot chance, light knockback
  // Hit 2 (Low Sweep): low-to-front arc, no headshot (doesn't reach head), light upward pop-up!
  const arcOffsets = isSweep
    ? [0.65 * fSign, 0.20 * fSign, -0.15 * fSign]
    : [-1.05 * fSign, -0.35 * fSign, 0.35 * fSign];
  const yBias = (isSweep ? 8 : -7) * sc;
  const hitKb = isSweep ? 3.5 : 4.0;
  const upLift = isSweep ? -5.2 : -1.0;
  for (let i = 0; i < arcOffsets.length; i++) {
    const a = aim + arcOffsets[i];
    const dist = (isSweep ? 36 : 33) * sc;
    const bw = (isSweep ? 54 : 50) * sc;
    const bh = (isSweep ? 32 : 42) * sc;
    projectiles.push(new Projectile(fighter, {
      x: centerX + Math.cos(a) * dist - bw * 0.5,
      y: centerY + yBias + Math.sin(a) * dist - bh * 0.5,
      dx: Math.cos(a) * 2,
      dy: Math.sin(a) * 2,
      dmg: fighter.isJuggernaut ? w.dmg * 2 : w.dmg,
      col: w.color,
      type: "melee_sword",
      w: bw,
      h: bh,
      life: 5,
      angle: aim,
      grav: 0,
      isPunch: true,
      noHeadshot: isSweep,
      hitKb,
      upLift,
      knockback: w.knockback,
      hitTargets: sharedHits
    }));
  }
  if (room) room.io.to(room.id).emit("sfx", { type: "sword_slash", x: Math.round(centerX), y: Math.round(centerY) });
  fighter.weapon.ammo = 999;
}
function fireJavelin(fighter, projectiles, room, now, Projectile) {
  const w = MELEE_WEAPONS.javelin;
  if (now - fighter.lastFireTime < w.fireRate) return;
  fighter.lastFireTime = now;
  fighter.anim = "javelin_thrust";
  fighter.animT = 12;
  const centerX = fighter.x + 16;
  const centerY = fighter.y + (fighter.isCrouching ? 14 : 25);
  const isThrow = fighter.input.throw;
  if (isThrow) {
    fighter.anim = "javelin_thrust";
    fighter.animT = 12;
    projectiles.push(new Projectile(fighter, {
      x: centerX + Math.cos(fighter.angle) * 40 - 25,
      // w/2 (w=50)
      y: centerY + Math.sin(fighter.angle) * 40 - 4,
      // h/2 (h=8)
      dx: Math.cos(fighter.angle) * w.throwSpeed,
      dy: Math.sin(fighter.angle) * w.throwSpeed,
      dmg: w.throwDmg,
      col: w.color,
      type: "melee_javelin_throw",
      w: 50,
      h: 8,
      life: 80,
      angle: fighter.angle,
      grav: w.grav,
      stun: true
    }));
    fighter.weapon.ammo--;
    if (fighter.weapon.ammo <= 0) fighter.weapon = null;
    if (room) room.io.to(room.id).emit("sfx", { type: "javelin_throw", x: Math.round(centerX), y: Math.round(centerY) });
  } else {
    const sc = fighter.isJuggernaut ? 1.35 : 1;
    const hitY = fighter.y + (fighter.isCrouching ? 16 : 25);
    const sharedHits = [];
    const ca = Math.cos(fighter.angle);
    const sa = Math.sin(fighter.angle);
    const boxSize = Math.round(20 * sc);
    // 3 aligned boxes along the spear shaft -> tip so horizontal, diagonal & up/down reach all match the 92-95px spear tip!
    const dists = [34, 58, 80];
    for (let i = 0; i < dists.length; i++) {
      const d = dists[i] * sc;
      projectiles.push(new Projectile(fighter, {
        x: centerX + ca * d - boxSize * 0.5,
        y: hitY + sa * d - boxSize * 0.5,
        dx: ca * 2.5,
        dy: sa * 2.5,
        dmg: fighter.isJuggernaut ? w.meleeDmg * 2 : w.meleeDmg,
        col: w.color,
        type: "melee_javelin",
        w: boxSize,
        h: boxSize,
        life: 5,
        angle: fighter.angle,
        grav: 0,
        isPunch: true,
        hitTargets: sharedHits
      }));
    }
    if (room) room.io.to(room.id).emit("sfx", { type: "sword_slash", x: Math.round(centerX), y: Math.round(hitY) });
  }
}
function fireBow(fighter, projectiles, room, now, Projectile) {
  const w = MELEE_WEAPONS.bow;
  if (fighter.weapon && fighter.weapon.ammo <= 0) {
    fighter._bowCharge = 0;
    return;
  }
  if (fighter.input.attack) {
    fighter._bowCharge = (fighter._bowCharge || 0) + 1;
    return;
  }
  const charge = Math.min(fighter._bowCharge || 0, w.chargeTime);
  fighter._bowCharge = 0;
  if (charge < 3) return;
  if (now - fighter.lastFireTime < w.fireRate) return;
  fighter.lastFireTime = now;
  fighter.anim = "punch";
  fighter.animT = 8;
  const t = charge / w.chargeTime;
  const dmg = Math.round(w.minDmg + (w.maxDmg - w.minDmg) * t);
  const speed = w.minSpeed + (w.maxSpeed - w.minSpeed) * t;
  const arrowGrav = 0.50 - t * 0.30;
  const centerX = fighter.x + 16;
  const centerY = fighter.y + (fighter.isCrouching ? 14 : 25);
  projectiles.push(new Projectile(fighter, {
    x: centerX + Math.cos(fighter.angle) * 40,
    y: centerY + Math.sin(fighter.angle) * 40,
    dx: Math.cos(fighter.angle) * speed,
    dy: Math.sin(fighter.angle) * speed,
    dmg,
    col: "#8B4513",
    type: "melee_bow_arrow",
    w: 10,
    h: 10,
    life: 160,
    angle: fighter.angle,
    grav: arrowGrav,
    ownerGrace: 10,
    charged: t > 0.9
    // Tam şarj parlıyor
  }));
  fighter.weapon.ammo--;
  if (room) room.io.to(room.id).emit("sfx", { type: "bow_release", x: Math.round(centerX), y: Math.round(centerY) });
}
function fireNinjaStar(fighter, projectiles, room, now, Projectile) {
  const w = MELEE_WEAPONS.ninjaStar;
  if (fighter.weapon && fighter.weapon.ammo <= 0) return;
  if (now - fighter.lastFireTime < w.fireRate) return;
  fighter.lastFireTime = now;
  const centerX = fighter.x + 16;
  const centerY = fighter.y + (fighter.isCrouching ? 14 : 25);
  projectiles.push(new Projectile(fighter, {
    x: centerX + Math.cos(fighter.angle) * 30,
    y: centerY + Math.sin(fighter.angle) * 30,
    dx: Math.cos(fighter.angle) * w.speed,
    dy: Math.sin(fighter.angle) * w.speed,
    dmg: fighter.perk === "ninja" ? w.dmg * 2 : w.dmg,
    col: w.color,
    type: "melee_ninja_star",
    w: 14,
    h: 14,
    life: 180,
    angle: fighter.angle,
    grav: 0.22,
    spin: true
  }));
  fighter.weapon.ammo--;
  if (room) room.io.to(room.id).emit("sfx", { type: "ninjastar_throw", x: Math.round(centerX), y: Math.round(centerY) });
  if (fighter.weapon.ammo <= 0) fighter.weapon = null;
}
function checkParry(fighter, projectile) {
  if (!fighter.parryTimer || fighter.parryTimer <= 0) return false;
  if (fighter.weapon && fighter.weapon.type !== "sword") return false;
  if (projectile.type === "hammer_swing") return false;
  const cx = fighter.x + 16;
  const cy = fighter.y + 25;
  const dist = Math.hypot(projectile.x - cx, projectile.y - cy);
  if (dist > 80) return false;
  if (projectile.type === "harpoon_hook") {
    projectile.dead = true;
    if (projectile.owner && projectile.owner._harpoon && projectile.owner._harpoon.projId === projectile.id) {
      projectile.owner._harpoon = {
        phase: "missed",
        x: projectile.x,
        y: projectile.y,
        reelMs: 0
      };
    }
    return true;
  }
  projectile.dx = -projectile.dx * 1.2;
  projectile.dy = -projectile.dy * 1.2;
  projectile.dmg = Math.round(projectile.dmg * 1.5);
  projectile.owner = fighter;
  projectile._parried = true;
  return true;
}
function clearSpecialWeaponStates(fighter) {
  if (!fighter) return;
  fighter._harpoon = null;
  fighter._harpoonNeedRelease = false;
  fighter._isHarpoonPulled = false;
  fighter._hammerCharge = 0;
  fighter._hammerMissLockUntil = 0;
  fighter._lightningCharge = 0;
  fighter._lightningNeedRelease = false;
}
function clearHarpoonTether(fighter) {
  if (!fighter) return;
  fighter._harpoon = null;
  fighter._isHarpoonPulled = false;
}
function raycastFirstSurface(ox, oy, angle, maxDist, stage, worldW, worldH) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const step = 12;
  const plats = stage && stage.platforms ? stage.platforms : [];
  const ice = stage && stage._iceTerrain && stage._iceTerrain.hasIce ? stage._iceTerrain : null;
  let lastX = ox;
  let lastY = oy;
  for (let d = step; d <= maxDist; d += step) {
    const px = ox + cos * d;
    const py = oy + sin * d;
    if (px < 20 || px > (worldW || 1600) - 20 || py < 20 || py > (worldH || 800) - 20) {
      return { x: lastX, y: lastY };
    }
    if (ice && ice.overlapsRect(px - 2, py - 2, 4, 4)) {
      return { x: px, y: py };
    }
    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      if (!p || p._broken || p._hidden || p.type === "cloud") continue;
      if (ice && (p.type === "glass" || p.breakable)) continue;
      if (px >= p.x && px <= p.x + (p.w || 50) && py >= p.y && py <= p.y + (p.h || 10)) {
        return { x: px, y: py };
      }
    }
    lastX = px;
    lastY = py;
  }
  return { x: lastX, y: lastY };
}
function computeIceBlockPlacement(fighter, tx, ty, range, stage, fighters, worldW, worldH, orientOverride) {
  const cx = fighter.x + (fighter.w || 32) * 0.5;
  const cy = fighter.y + (fighter.h || 50) * 0.5;
  let dx = tx - cx;
  let dy = ty - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > range && dist > 0.001) {
    tx = cx + dx / dist * range;
    ty = cy + dy / dist * range;
  }
  const footY = fighter.y + (fighter.h || 50);
  const isStep = orientOverride === "h" ? true : orientOverride === "v" ? false : (ty >= footY - 4 || ty <= fighter.y + 4) && Math.abs(tx - cx) <= 95;
  const bw = isStep ? 90 : 24;
  const bh = isStep ? 24 : 90;
  const bx = Math.round(tx - bw * 0.5);
  const by = Math.round(ty - bh * 0.5);
  let valid = bx >= 8 && by >= 8 && bx + bw <= (worldW || 1600) - 8 && by + bh <= (worldH || 800) - 8;
  if (valid && fighters) {
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (!f || f.isDead || f.isSpectator) continue;
      const fw = f.w || 32;
      const fh = f.h || 50;
      if (bx < f.x + fw && bx + bw > f.x && by < f.y + fh && by + bh > f.y) {
        valid = false;
        break;
      }
    }
  }
  if (valid && stage && stage.platforms) {
    const ice = stage._iceTerrain && stage._iceTerrain.hasIce ? stage._iceTerrain : null;
    if (ice && ice.overlapsRect(bx, by, bw, bh)) {
      valid = false;
    }
    if (valid) {
      for (let i = 0; i < stage.platforms.length; i++) {
        const p = stage.platforms[i];
        if (!p || p._broken || p._hidden || p.type === "cloud") continue;
        if (ice && (p.type === "glass" || p.breakable)) continue;
        const pw = p.w || 50;
        const ph = p.h || 10;
        if (p.type === "rotating" && p._rotAngle) {
          const th = p._rotAngle;
          const ac = Math.abs(Math.cos(th)), as = Math.abs(Math.sin(th));
          const rc = Math.cos(-th), rs = Math.sin(-th);
          const ahw = bw * 0.5, ahh = bh * 0.5, phw = pw * 0.5, phh = ph * 0.5;
          const rx = (bx + ahw) - (p.x + phw), ry = (by + ahh) - (p.y + phh);
          const lx = rx * rc - ry * rs, ly = rx * rs + ry * rc;
          if (Math.abs(rx) < ahw + phw * ac + phh * as && Math.abs(ry) < ahh + phw * as + phh * ac && Math.abs(lx) < phw + ahw * ac + ahh * as && Math.abs(ly) < phh + ahw * as + ahh * ac) {
            valid = false;
            break;
          }
        } else if (bx < p.x + pw && bx + bw > p.x && by < p.y + ph && by + bh > p.y) {
          valid = false;
          break;
        }
      }
    }
  }
  return { bx, by, bw, bh, isStep, valid };
}
export {
  MELEE_WEAPONS,
  fireSword,
  fireJavelin,
  fireBow,
  fireNinjaStar,
  checkParry,
  clearSpecialWeaponStates,
  clearHarpoonTether,
  raycastFirstSurface,
  computeIceBlockPlacement,
  inOverheadSwingArc
};
