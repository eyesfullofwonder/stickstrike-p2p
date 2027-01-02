const muzzleSprites = {
  assault: new Image(),
  pistol: new Image(),
  sniper: new Image(),
  laser: []
};
muzzleSprites.assault.src = "assets/effects/[FULL_MUZZLE_FLASH] Assault_rifle_V1.00.png";
muzzleSprites.pistol.src = "assets/effects/[FULL_MUZZLE_FLASH] PistolV1.00.png";
muzzleSprites.sniper.src = "assets/effects/[SNIPER_MUZZLE_FLASH]_Sniper_rifle_[KAR98]_V1.00.png";
for (let i = 1; i <= 20; i++) {
  const img = new Image();
  img.src = `assets/effects/laser muzzle/comp_${String(i).padStart(4, "0")}.png`;
  muzzleSprites.laser.push(img);
}
function _chibiRR(ctx2, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx2.beginPath();
  ctx2.moveTo(x + rr, y);
  ctx2.arcTo(x + w, y, x + w, y + h, rr);
  ctx2.arcTo(x + w, y + h, x, y + h, rr);
  ctx2.arcTo(x, y + h, x, y, rr);
  ctx2.arcTo(x, y, x + w, y, rr);
  ctx2.closePath();
}
function _drawTaperedCrescent(ctx2, cx, cy, rOuter, maxThick, aStart, aEnd, steps) {
  const n = steps || 18;
  if (Math.abs(aEnd - aStart) < 0.04) return;
  ctx2.beginPath();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = aStart + (aEnd - aStart) * u;
    const px = cx + Math.cos(a) * rOuter;
    const py = cy + Math.sin(a) * rOuter;
    if (i === 0) ctx2.moveTo(px, py);
    else ctx2.lineTo(px, py);
  }
  for (let i = n; i >= 0; i--) {
    const u = i / n;
    const a = aStart + (aEnd - aStart) * u;
    const profile = Math.pow(Math.sin(u * Math.PI), 0.75) * (0.45 + 0.55 * u);
    const rIn = rOuter - maxThick * profile;
    ctx2.lineTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
  }
  ctx2.closePath();
  ctx2.fill();
}
function _drawSpeedNeedle(ctx2, x1, y1, x2, y2, halfW) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const mx = x1 + dx * 0.68;
  const my = y1 + dy * 0.68;
  ctx2.beginPath();
  ctx2.moveTo(x1, y1);
  ctx2.lineTo(mx + nx * halfW, my + ny * halfW);
  ctx2.lineTo(x2, y2);
  ctx2.lineTo(mx - nx * halfW, my - ny * halfW);
  ctx2.closePath();
  ctx2.fill();
}
const _SWORD_IDLE = { hx: 5, hy: 5, ba: -0.73, ox: -6, oy: 8, sx: 0, hd: 0, tp: 0, hp: 0, ff: 4, bf: -4, bl: 0 };
// Goblin attack2 (Overhead Heavy Chop — ~0.49s): clear windup -> smooth sweeping chop -> follow-through -> return
const _SWORD_CHOP_KEYS = [
  { t: 0.00, hx: 5,   hy: 5,   ba: -0.73, ox: -6,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,    bf: -4,    bl: 0,   ease: "out" },
  { t: 0.12, hx: 1,   hy: -9,  ba: -1.85, ox: -10, oy: 5,  sx: -1.8, hd: 1.4, tp: -0.10, hp: 0.05,  ff: 3,    bf: -6,    bl: 0.7, ease: "out" },
  { t: 0.25, hx: 3,   hy: -19, ba: -2.85, ox: -14, oy: 4,  sx: -3.2, hd: 2.2, tp: -0.18, hp: 0.10,  ff: 5,    bf: -8,    bl: 1,   ease: "inOut" },
  { t: 0.34, hx: 17,  hy: -3,  ba: -0.45, ox: 3,   oy: 9,  sx: 3.8,  hd: 3.6, tp: 0.16,  hp: -0.07, ff: 9,    bf: -10,   bl: 1,   ease: "linear" },
  { t: 0.44, hx: 7,   hy: 13,  ba: 2.05,  ox: 10,  oy: 10, sx: 6.2,  hd: 4.2, tp: 0.26,  hp: -0.13, ff: 10,   bf: -10.5, bl: 1,   ease: "out" },
  { t: 0.68, hx: -12, hy: 7,   ba: 2.75,  ox: 11,  oy: 10, sx: 5.0,  hd: 3.4, tp: 0.20,  hp: -0.09, ff: 9.2,  bf: -9.8,  bl: 1,   ease: "out" },
  { t: 0.85, hx: -2,  hy: 8,   ba: 0.90,  ox: 1,   oy: 9,  sx: 2.0,  hd: 1.5, tp: 0.08,  hp: -0.04, ff: 6,    bf: -6.5,  bl: 0.5, ease: "inOut" },
  { t: 1.00, hx: 5,   hy: 5,   ba: -0.73, ox: -6,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,    bf: -4,    bl: 0,   ease: "inOut" }
];
// Goblin attack1 (Low-Back Wide Sweep — ~0.49s): deep low-back coil -> smooth sweeping cut -> forward extension -> return
const _SWORD_SWEEP_KEYS = [
  { t: 0.00, hx: 5,   hy: 5,   ba: -0.73, ox: -6,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,    bf: -4,    bl: 0,   ease: "out" },
  { t: 0.22, hx: -15, hy: 5,   ba: 3.05,  ox: 11,  oy: 3,  sx: -3.8, hd: 4.0, tp: -0.18, hp: 0.11,  ff: 6,    bf: -9,    bl: 1,   ease: "out" },
  { t: 0.33, hx: 5,   hy: 12,  ba: 1.35,  ox: -4,  oy: 4,  sx: 2.8,  hd: 4.2, tp: 0.12,  hp: -0.05, ff: 9,    bf: -10.5, bl: 1,   ease: "linear" },
  { t: 0.45, hx: 20,  hy: -1,  ba: 0.06,  ox: -15, oy: 2,  sx: 6.8,  hd: 3.6, tp: 0.24,  hp: -0.13, ff: 10,   bf: -11,   bl: 1,   ease: "out" },
  { t: 0.70, hx: 15,  hy: 2,   ba: -0.18, ox: -13, oy: 4,  sx: 5.0,  hd: 3.0, tp: 0.16,  hp: -0.07, ff: 9,    bf: -9.5,  bl: 1,   ease: "out" },
  { t: 1.00, hx: 5,   hy: 5,   ba: -0.73, ox: -6,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,    bf: -4,    bl: 0,   ease: "inOut" }
];
function _evalSwordKeyframes(keys, t) {
  const ct = Math.max(0, Math.min(1, t));
  let i = 0;
  while (i < keys.length - 2 && ct > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const span = Math.max(0.0001, b.t - a.t);
  let u = Math.max(0, Math.min(1, (ct - a.t) / span));
  if (b.ease === "linear") { /* constant angular velocity during peak sweep */ }
  else if (b.ease === "whip") u = 1 - Math.pow(1 - u, 3);
  else if (b.ease === "out") u = 1 - Math.pow(1 - u, 2);
  else u = u * u * (3 - 2 * u);
  const lerp = (v0, v1) => v0 + (v1 - v0) * u;
  return {
    hx: lerp(a.hx, b.hx), hy: lerp(a.hy, b.hy), ba: lerp(a.ba, b.ba),
    ox: lerp(a.ox, b.ox), oy: lerp(a.oy, b.oy),
    shiftX: lerp(a.sx, b.sx), hipDrop: lerp(a.hd, b.hd),
    torsoPitch: lerp(a.tp, b.tp), headPitch: lerp(a.hp, b.hp),
    frontFootX: lerp(a.ff, b.ff), backFootX: lerp(a.bf, b.bf),
    backHandX: lerp(a.ox, b.ox), backHandY: lerp(a.oy, b.oy),
    blend: lerp(a.bl, b.bl)
  };
}
function _drawGoblinSwordArm(ctx2, f, pState, swordPose, facingLeft, crouchT, aimPitch, drawColor, wepOpts, now, isSwinging, swProg) {
  const perk = f.perk || "none";
  const outlineC = "#0d0f17";
  const gloveColor = typeof _getGloveColor === "function" ? _getGloveColor(perk, f.weapon) : "#1e293b";
  const p = swordPose || _SWORD_IDLE;
  const shX = -4.2;
  const shY = -5.5 + crouchT * 9.5;
  const ap = Math.max(-1.15, Math.min(1.15, aimPitch || 0));
  const ca = Math.cos(ap), sa = Math.sin(ap);
  // Smooth 240ms raise from horizontal catch grip into _SWORD_IDLE guard after picking up sword
  let eqE = 1;
  if (!isSwinging && pState.swordEquipMs) {
    const eqDur = (typeof window !== "undefined" && window._isSlowMoActive) ? 680 : 240;
    const eqU = (now - pState.swordEquipMs) / eqDur;
    if (eqU >= 1 || eqU < 0) {
      pState.swordEquipMs = 0;
    } else {
      eqE = 1 - Math.pow(1 - eqU, 3);
    }
  }
  const curHx = eqE < 1 ? (12 + (p.hx - 12) * eqE) : p.hx;
  const curHy = eqE < 1 ? (0 + (p.hy - 0) * eqE) : p.hy;
  const curBa = eqE < 1 ? (0 + (p.ba - 0) * eqE) : p.ba;
  const relX = curHx - shX;
  const relY = (curHy + crouchT * 7.5) - shY;
  let hx = shX + relX * ca - relY * sa;
  let hy = shY + relX * sa + relY * ca;
  const bladeA = curBa + ap;
  const maxReach = 19.0;
  let dx = hx - shX, dy = hy - shY;
  let dist = Math.hypot(dx, dy) || 0.1;
  if (dist > maxReach) {
    const s = maxReach / dist;
    hx = shX + dx * s;
    hy = shY + dy * s;
  }

  ctx2.save();
  const _flSw = pState.faceLerp !== void 0 ? pState.faceLerp : (facingLeft ? -1 : 1);
  ctx2.scale((_flSw >= 0 ? 1 : -1) * (0.35 + 0.65 * Math.abs(_flSw)), 1);

  // Blade-locked Goblin smear ribbon (touches the EXACT physical sword edge every frame — zero strobe!)
  if (!pState.swordTrail) pState.swordTrail = [];
  const trail = pState.swordTrail;
  const cb = Math.cos(bladeA), sb = Math.sin(bladeA);
  // Sword blade runs from ~+10px (guard) to ~+46px (tip) from hand
  const tipX = hx + cb * 46, tipY = hy + sb * 46;
  const baseX = hx + cb * 14, baseY = hy + sb * 14;
  if (isSwinging && swProg >= 0.21 && swProg <= 0.56) {
    const last = trail.length ? trail[trail.length - 1] : null;
    if (!last || Math.hypot(tipX - last.tx, tipY - last.ty) > 3.5) {
      trail.push({ bx: baseX, by: baseY, tx: tipX, ty: tipY, ms: now });
      if (trail.length > 18) trail.shift();
    }
  }
  const maxAge = (typeof window !== "undefined" && window._isSlowMoActive) ? 380 : 145;
  while (trail.length && now - trail[0].ms > maxAge) trail.shift();
  if (trail.length >= 2) {
    const n = trail.length;
    const drawRibbon = (innerFrac, col, alphaScale) => {
      ctx2.beginPath();
      for (let i = 0; i < n; i++) {
        const pt = trail[i];
        if (i === 0) ctx2.moveTo(pt.tx, pt.ty);
        else ctx2.lineTo(pt.tx, pt.ty);
      }
      for (let i = n - 1; i >= 0; i--) {
        const pt = trail[i];
        const ageF = i / Math.max(1, n - 1);
        const f = innerFrac + (1 - innerFrac) * (1 - ageF * 0.92);
        const ix = pt.tx + (pt.bx - pt.tx) * (1 - f);
        const iy = pt.ty + (pt.by - pt.ty) * (1 - f);
        ctx2.lineTo(ix, iy);
      }
      ctx2.closePath();
      const newestAlpha = Math.max(0, 1 - (now - trail[n - 1].ms) / maxAge);
      ctx2.globalAlpha = newestAlpha * alphaScale;
      ctx2.fillStyle = col;
      ctx2.fill();
    };
    ctx2.save();
    // 1. Dark comic shadow rim (Goblin attack_vfx contrast!)
    drawRibbon(0.0, "#0b0d14", 0.36);
    // 2. Character accent energy body
    drawRibbon(0.18, drawColor || "#38bdf8", 0.72);
    // 3. Hot cream-white leading blade edge directly touching the steel!
    drawRibbon(0.62, "#fffef0", 0.96);
    // 4. Dissolving trailing sparks at the tail of the ribbon
    for (let i = 0; i < Math.min(5, n - 1); i++) {
      const pt = trail[i];
      const age = (now - pt.ms) / maxAge;
      const sr = 2.6 * (1 - age);
      if (sr > 0.5) {
        ctx2.globalAlpha = (1 - age) * 0.8;
        ctx2.fillStyle = i % 2 === 0 ? "#fffef0" : (drawColor || "#38bdf8");
        ctx2.fillRect(pt.tx - sr * 0.5, pt.ty - sr * 0.5, sr, sr);
      }
    }
    ctx2.restore();
  }

  // 1. Sword model anchored at hand (handle is at x=-6 in weapon space, so translate +6!)
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.rotate(bladeA);
  ctx2.translate(6, 0);
  drawWeaponModel(f.weapon.type, wepOpts);
  ctx2.restore();
  // 2. Same shared weapon IK arm used by all weapons in arms.js
  if (typeof drawStyledIKArm === "function") {
    drawStyledIKArm(ctx2, shX, shY, hx, hy, perk, f.weapon, false, 0, true);
  }
  // 3. Gripping gloved hand on top of sword handle
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.rotate(bladeA);
  if (typeof _drawGrippingHand === "function") {
    _drawGrippingHand(ctx2, 0, 0, gloveColor, false);
  } else {
    ctx2.fillStyle = gloveColor;
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath(); ctx2.arc(0, 0, 3.2, 0, Math.PI * 2); ctx2.fill(); ctx2.stroke();
  }
  ctx2.restore();
  ctx2.restore();
}
const _KNIFE_IDLE = { hx: 11, hy: -1, ba: -0.14, ox: -5, oy: 8, sx: 0, hd: 0, tp: 0, hp: 0, ff: 4, bf: -4, bl: 0 };
// Knife Light Hit 1: quick up-back coil -> fast diagonal down-forward slash -> brief hold -> ready
const _KNIFE_SLASH1_KEYS = [
  { t: 0.00, hx: 11,  hy: -1,  ba: -0.14, ox: -5,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "out" },
  { t: 0.16, hx: -1,  hy: -10, ba: -1.35, ox: -8,  oy: 6,  sx: -1.5, hd: 1.0, tp: -0.09, hp: 0.04,  ff: 4,   bf: -6,   bl: 0.7, ease: "out" },
  { t: 0.28, hx: 18,  hy: -1,  ba: -0.10, ox: 2,   oy: 8,  sx: 3.5,  hd: 2.0, tp: 0.14,  hp: -0.06, ff: 7,   bf: -7.5, bl: 0.85, ease: "linear" },
  { t: 0.40, hx: 12,  hy: 11,  ba: 1.25,  ox: -9,  oy: 6,  sx: 4.5,  hd: 2.2, tp: 0.16,  hp: -0.07, ff: 7.5, bf: -8,   bl: 0.85, ease: "out" },
  { t: 0.64, hx: 7,   hy: 8,   ba: 1.15,  ox: -8,  oy: 7,  sx: 3.0,  hd: 1.5, tp: 0.10,  hp: -0.04, ff: 6.5, bf: -7,   bl: 0.6, ease: "out" },
  { t: 1.00, hx: 11,  hy: -1,  ba: -0.14, ox: -5,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "inOut" }
];
// Knife Light Hit 2: quick low-back dip -> fast rising reverse slash -> brief high hold -> ready
const _KNIFE_SLASH2_KEYS = [
  { t: 0.00, hx: 11,  hy: -1,  ba: -0.14, ox: -5,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "out" },
  { t: 0.16, hx: -7,  hy: 9,   ba: 1.75,  ox: 6,   oy: 6,  sx: -2.0, hd: 1.8, tp: -0.10, hp: 0.05,  ff: 4.5, bf: -6.5, bl: 0.75, ease: "out" },
  { t: 0.28, hx: 17,  hy: 3,   ba: 0.25,  ox: -5,  oy: 6,  sx: 3.5,  hd: 2.2, tp: 0.14,  hp: -0.06, ff: 7,   bf: -7.5, bl: 0.85, ease: "linear" },
  { t: 0.40, hx: 13,  hy: -11, ba: -1.15, ox: -10, oy: 5,  sx: 4.8,  hd: 1.8, tp: 0.16,  hp: -0.07, ff: 7.5, bf: -8,   bl: 0.85, ease: "out" },
  { t: 0.64, hx: 10,  hy: -7,  ba: -0.95, ox: -8,  oy: 6,  sx: 3.0,  hd: 1.2, tp: 0.09,  hp: -0.04, ff: 6,   bf: -6.5, bl: 0.55, ease: "out" },
  { t: 1.00, hx: 11,  hy: -1,  ba: -0.14, ox: -5,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "inOut" }
];
// Knife Heavy Stab: deep coil back + tip glint -> explosive straight lunge -> hold -> smooth retract
const _KNIFE_HEAVY_KEYS = [
  { t: 0.00, hx: 11,  hy: -1,  ba: -0.14, ox: -5,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "out" },
  { t: 0.26, hx: -11, hy: 2,   ba: 0.04,  ox: 8,   oy: 4,  sx: -3.5, hd: 2.8, tp: -0.18, hp: 0.10,  ff: 5,   bf: -8,   bl: 1,   ease: "out" },
  { t: 0.42, hx: 19,  hy: -2,  ba: 0.00,  ox: -10, oy: 4,  sx: 7.0,  hd: 3.6, tp: 0.24,  hp: -0.12, ff: 9.5, bf: -10,  bl: 1,   ease: "whip" },
  { t: 0.66, hx: 16,  hy: -1,  ba: -0.04, ox: -8,  oy: 5,  sx: 5.5,  hd: 2.8, tp: 0.18,  hp: -0.08, ff: 8.5, bf: -9,   bl: 0.9, ease: "out" },
  { t: 1.00, hx: 11,  hy: -1,  ba: -0.14, ox: -5,  oy: 8,  sx: 0,    hd: 0,   tp: 0,     hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "inOut" }
];
function _drawKnifeArm(ctx2, f, pState, knifePose, facingLeft, crouchT, aimPitch, drawColor, wepOpts, now, activePunchType, punchP) {
  const perk = f.perk || "none";
  const outlineC = "#0d0f17";
  const gloveColor = typeof _getGloveColor === "function" ? _getGloveColor(perk, { type: "knife" }) : "#1e293b";
  const p = knifePose || _KNIFE_IDLE;
  const shX = -4.2;
  const shY = -5.5 + crouchT * 9.5;
  const ap = Math.max(-1.45, Math.min(1.45, aimPitch || 0));
  const ca = Math.cos(ap), sa = Math.sin(ap);
  // Stylish 340ms hip-draw + 360° finger-spin when switching back to knife after throwing/emptying a weapon
  let drawU = 1;
  if (!activePunchType && pState.knifeDrawMs) {
    const drawDur = (typeof window !== "undefined" && window._isSlowMoActive) ? 950 : 340;
    drawU = (now - pState.knifeDrawMs) / drawDur;
    if (drawU >= 1 || drawU < 0) {
      drawU = 1;
      pState.knifeDrawMs = 0;
    }
  }
  const drawEase = drawU < 1 ? (1 - Math.pow(1 - Math.min(1, drawU / 0.42), 3)) : 1;
  const relX = (p.hx - (1 - drawEase) * 6.5) - shX;
  const relY = ((p.hy + (1 - drawEase) * 7.5) + crouchT * 7.5) - shY;
  let hx = shX + relX * ca - relY * sa;
  let hy = shY + relX * sa + relY * ca;
  const spinU = drawU < 1 ? Math.max(0, Math.min(1, (drawU - 0.12) / 0.72)) : 1;
  const spinRot = drawU < 1 ? -(1 - Math.pow(1 - spinU, 3)) * Math.PI * 2 + Math.PI * 2 : 0;
  const bladeA = p.ba + ap + spinRot;
  const maxReach = 19.0;
  let dx = hx - shX, dy = hy - shY;
  let dist = Math.hypot(dx, dy) || 0.1;
  if (dist > maxReach) {
    const s = maxReach / dist;
    hx = shX + dx * s;
    hy = shY + dy * s;
  }

  ctx2.save();
  const _flKn = pState.faceLerp !== void 0 ? pState.faceLerp : (facingLeft ? -1 : 1);
  ctx2.scale((_flKn >= 0 ? 1 : -1) * (0.35 + 0.65 * Math.abs(_flKn)), 1);

  // Blade-locked knife smear ribbon for light slashes (touches exact knife tip & guard!)
  if (!pState.knifeTrail) pState.knifeTrail = [];
  const trail = pState.knifeTrail;
  const cb = Math.cos(bladeA), sb = Math.sin(bladeA);
  const tipX = hx + cb * 23, tipY = hy + sb * 23;
  const baseX = hx + cb * 7, baseY = hy + sb * 7;
  if (activePunchType === "punch" && punchP >= 0.15 && punchP <= 0.48) {
    const last = trail.length ? trail[trail.length - 1] : null;
    if (!last || Math.hypot(tipX - last.tx, tipY - last.ty) > 2.5) {
      trail.push({ bx: baseX, by: baseY, tx: tipX, ty: tipY, ms: now });
      if (trail.length > 14) trail.shift();
    }
  }
  const maxAge = (typeof window !== "undefined" && window._isSlowMoActive) ? 300 : 115;
  while (trail.length && now - trail[0].ms > maxAge) trail.shift();
  if (trail.length >= 2) {
    const n = trail.length;
    const drawRibbon = (innerFrac, col, alphaScale) => {
      ctx2.beginPath();
      for (let i = 0; i < n; i++) {
        const pt = trail[i];
        if (i === 0) ctx2.moveTo(pt.tx, pt.ty);
        else ctx2.lineTo(pt.tx, pt.ty);
      }
      for (let i = n - 1; i >= 0; i--) {
        const pt = trail[i];
        const ageF = i / Math.max(1, n - 1);
        const f2 = innerFrac + (1 - innerFrac) * (1 - ageF * 0.92);
        const ix = pt.tx + (pt.bx - pt.tx) * (1 - f2);
        const iy = pt.ty + (pt.by - pt.ty) * (1 - f2);
        ctx2.lineTo(ix, iy);
      }
      ctx2.closePath();
      const newestAlpha = Math.max(0, 1 - (now - trail[n - 1].ms) / maxAge);
      ctx2.globalAlpha = newestAlpha * alphaScale;
      ctx2.fillStyle = col;
      ctx2.fill();
    };
    ctx2.save();
    drawRibbon(0.0, "#0b0d14", 0.32);
    drawRibbon(0.20, drawColor || "#38bdf8", 0.70);
    drawRibbon(0.60, "#fffef0", 0.96);
    ctx2.restore();
  }

  // 1. Knife model anchored at hand (handle center is at x=-2 in weapon space, so translate +2!)
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.rotate(bladeA);
  if (drawU < 0.25) {
    const scD = 0.55 + (drawU / 0.25) * 0.45;
    ctx2.scale(scD, scD);
  }
  ctx2.translate(2, 0);
  drawWeaponModel("knife", wepOpts);
  // Crisp white flash glint on the blade tip right as the spin-draw locks into the hand!
  if (drawU >= 0.74 && drawU < 0.98 && typeof Cosmetics !== "undefined" && Cosmetics._drawStar4) {
    const gD = Math.sin(((drawU - 0.74) / 0.24) * Math.PI);
    ctx2.globalAlpha = gD * 0.92;
    ctx2.fillStyle = "#fffef0";
    Cosmetics._drawStar4(ctx2, 20, 0, 5.2 * gD, 1.4 * gD, drawU * 14);
  }
  // Crisp white telegraph glint on knife tip right before heavy thrust!
  if (activePunchType === "heavy_punch" && punchP > 0.12 && punchP < 0.28 && typeof Cosmetics !== "undefined" && Cosmetics._drawStar4) {
    const gA = Math.sin(((punchP - 0.12) / 0.16) * Math.PI);
    ctx2.globalAlpha = gA * 0.95;
    ctx2.fillStyle = "#fffef0";
    Cosmetics._drawStar4(ctx2, 20, 0, 5.5 * gA, 1.5 * gA, punchP * 10);
  }
  // Blade-anchored heavy thrust VFX (matched to actual heavy melee reach right at knife tip!)
  if (activePunchType === "heavy_punch" && punchP >= 0.26 && punchP <= 0.62) {
    const u = (punchP - 0.26) / 0.36;
    const al = u < 0.16 ? u / 0.16 : Math.pow(1 - (u - 0.16) / 0.84, 1.45);
    const tipStart = 11;
    const tipEnd = 22 + (1 - Math.pow(1 - Math.min(1, u * 1.9), 3)) * 13;
    const ringX = 18 + u * 4.5;
    ctx2.save();
    ctx2.lineCap = "round";
    // 1. Pierced thrust lance hugging the knife tip to exact hit reach
    ctx2.globalAlpha = al * 0.36;
    ctx2.fillStyle = "#0b0d14";
    _drawSpeedNeedle(ctx2, tipStart - 2, 0, tipEnd + 1.5, 0, 4.4 * (1 - u * 0.35));
    ctx2.globalAlpha = al * 0.82;
    ctx2.fillStyle = drawColor || "#38bdf8";
    _drawSpeedNeedle(ctx2, tipStart, 0, tipEnd, 0, 3.2 * (1 - u * 0.35));
    ctx2.globalAlpha = al * 0.98;
    ctx2.fillStyle = "#fffef0";
    _drawSpeedNeedle(ctx2, tipStart + 3, 0, tipEnd - 1.5, 0, 1.5 * (1 - u * 0.35));
    // 2. Expanding sonic ring right around the knife blade tip
    const rY = 5.0 + u * 7.5;
    const rX = 1.8 + u * 2.0;
    ctx2.globalAlpha = al * 0.36;
    ctx2.strokeStyle = "#0b0d14";
    ctx2.lineWidth = 3.6;
    ctx2.beginPath(); ctx2.ellipse(ringX, 0, rX, rY, 0, 0, Math.PI * 2); ctx2.stroke();
    ctx2.globalAlpha = al * 0.88;
    ctx2.strokeStyle = drawColor || "#38bdf8";
    ctx2.lineWidth = 2.0;
    ctx2.beginPath(); ctx2.ellipse(ringX, 0, rX, rY, 0, 0, Math.PI * 2); ctx2.stroke();
    ctx2.globalAlpha = al * 0.96;
    ctx2.strokeStyle = "#fffef0";
    ctx2.lineWidth = 1.1;
    ctx2.beginPath(); ctx2.ellipse(ringX + 0.7, 0, rX * 0.8, rY * 0.82, 0, -1.2, 1.2); ctx2.stroke();
    // 3. Tiny crisp sparks off the blade tip
    for (let k = 0; k < 4; k++) {
      const sy = (k % 2 === 0 ? 1 : -1) * (2.5 + k * 1.8 + u * 3.5);
      const sx = ringX + 2 + k * 2.4;
      const sr = 2.0 * (1 - u * 0.65);
      if (sr > 0.4) {
        ctx2.globalAlpha = al * 0.85;
        ctx2.fillStyle = k % 2 === 0 ? "#fffef0" : (drawColor || "#38bdf8");
        ctx2.fillRect(sx - sr * 0.5, sy - sr * 0.5, sr, sr);
      }
    }
    ctx2.restore();
  }
  ctx2.restore();
  // 2. Same shared weapon IK arm used by all weapons in arms.js
  if (typeof drawStyledIKArm === "function") {
    drawStyledIKArm(ctx2, shX, shY, hx, hy, perk, { type: "knife" }, false, 0, true);
  }
  // 3. Gripping gloved hand
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.rotate(bladeA);
  if (typeof _drawGrippingHand === "function") {
    _drawGrippingHand(ctx2, 0, 0, gloveColor, false);
  } else {
    ctx2.fillStyle = gloveColor;
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath(); ctx2.arc(0, 0, 3.2, 0, Math.PI * 2); ctx2.fill(); ctx2.stroke();
  }
  ctx2.restore();
  ctx2.restore();
}
// Javelin 2D Keyframe Thrust (based on Knife Heavy stab: deep coil back + glint -> explosive straight lunge -> hold -> smooth retract)
const _JAV_IDLE = { hx: 2, hy: -4, ba: 0.0, ox: 14, oy: -4, sx: 0, hd: 0, tp: 0.04, hp: 0, ff: 4, bf: -4, bl: 0 };
const _JAV_THRUST_KEYS = [
  { t: 0.00, hx: 2,   hy: -4, ba: 0.00,  ox: 14, oy: -4, sx: 0,    hd: 0,   tp: 0.04,  hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "out" },
  { t: 0.24, hx: -13, hy: -3, ba: -0.04, ox: 0,  oy: -3, sx: -4.2, hd: 2.8, tp: -0.18, hp: 0.09,  ff: 5,   bf: -8.5, bl: 1,   ease: "out" },
  { t: 0.40, hx: 17,  hy: -5, ba: 0.00,  ox: 20, oy: -5, sx: 7.5,  hd: 3.4, tp: 0.24,  hp: -0.11, ff: 10,  bf: -10,  bl: 1,   ease: "whip" },
  { t: 0.64, hx: 14,  hy: -4, ba: 0.02,  ox: 18, oy: -4, sx: 5.5,  hd: 2.4, tp: 0.16,  hp: -0.07, ff: 8.5, bf: -9,   bl: 0.9, ease: "out" },
  { t: 1.00, hx: 2,   hy: -4, ba: 0.00,  ox: 14, oy: -4, sx: 0,    hd: 0,   tp: 0.04,  hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "inOut" }
];
function _computeJavelinHandPose(javPose, crouchT, aimPitch) {
  const p = javPose || _JAV_IDLE;
  const shX = -4.2;
  const shY = -5.5 + crouchT * 9.5;
  const ap = Math.max(-1.45, Math.min(1.45, aimPitch || 0));
  const ca = Math.cos(ap), sa = Math.sin(ap);
  const relX = p.hx - shX;
  const relY = (p.hy + crouchT * 7.5) - shY;
  let hx = shX + relX * ca - relY * sa;
  let hy = shY + relX * sa + relY * ca;
  const bladeA = p.ba + ap;
  const maxReach = 19.0;
  let dx = hx - shX, dy = hy - shY;
  let dist = Math.hypot(dx, dy) || 0.1;
  if (dist > maxReach) {
    const s = maxReach / dist;
    hx = shX + dx * s;
    hy = shY + dy * s;
  }
  return { shX, shY, hx, hy, ap, bladeA };
}
function _drawJavelinArm(ctx2, f, pState, javPose, facingLeft, crouchT, aimPitch, drawColor, wepOpts, now, isThrusting, javP) {
  const perk = f.perk || "none";
  const outlineC = "#0d0f17";
  const gloveColor = typeof _getGloveColor === "function" ? _getGloveColor(perk, { type: "javelin" }) : "#1e293b";
  const g = _computeJavelinHandPose(javPose, crouchT, aimPitch);
  const { shX, shY, hx, hy, bladeA } = g;

  ctx2.save();
  const _flJv = pState.faceLerp !== void 0 ? pState.faceLerp : (facingLeft ? -1 : 1);
  ctx2.scale((_flJv >= 0 ? 1 : -1) * (0.35 + 0.65 * Math.abs(_flJv)), 1);

  // 1. Javelin model anchored at hand (grip tape centered around x=+1 in weapon space)
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.rotate(bladeA);
  ctx2.translate(-1, 0);
  drawWeaponModel(f.weapon ? f.weapon.type : "javelin", wepOpts);
  // Crisp white telegraph glint on spearhead right before thrust!
  if (isThrusting && javP > 0.10 && javP < 0.26 && typeof Cosmetics !== "undefined" && Cosmetics._drawStar4) {
    const gA = Math.sin(((javP - 0.10) / 0.16) * Math.PI);
    ctx2.globalAlpha = gA * 0.95;
    ctx2.fillStyle = "#fffef0";
    Cosmetics._drawStar4(ctx2, 68, 0, 6.2 * gA, 1.7 * gA, javP * 10);
  }
  // Spearhead-anchored thrust VFX (matched to actual javelin hit reach right around the spearhead x=48..82!)
  if (isThrusting && javP >= 0.24 && javP <= 0.60) {
    const u = (javP - 0.24) / 0.36;
    const al = u < 0.16 ? u / 0.16 : Math.pow(1 - (u - 0.16) / 0.84, 1.45);
    const tipStart = 46;
    const tipEnd = 68 + (1 - Math.pow(1 - Math.min(1, u * 1.9), 3)) * 14;
    const ringX = 60 + u * 5;
    ctx2.save();
    ctx2.lineCap = "round";
    // 1. Pierced spearhead thrust lance hugging the metal blade to exact hit reach
    ctx2.globalAlpha = al * 0.36;
    ctx2.fillStyle = "#0b0d14";
    _drawSpeedNeedle(ctx2, tipStart - 2, 0, tipEnd + 1.5, 0, 5.0 * (1 - u * 0.35));
    ctx2.globalAlpha = al * 0.82;
    ctx2.fillStyle = drawColor || "#38bdf8";
    _drawSpeedNeedle(ctx2, tipStart, 0, tipEnd, 0, 3.6 * (1 - u * 0.35));
    ctx2.globalAlpha = al * 0.98;
    ctx2.fillStyle = "#fffef0";
    _drawSpeedNeedle(ctx2, tipStart + 5, 0, tipEnd - 1.5, 0, 1.7 * (1 - u * 0.35));
    // 2. Expanding sonic shockwave ring right around the spearhead
    const rY = 6.5 + u * 8.5;
    const rX = 2.0 + u * 2.2;
    ctx2.globalAlpha = al * 0.36;
    ctx2.strokeStyle = "#0b0d14";
    ctx2.lineWidth = 3.8;
    ctx2.beginPath(); ctx2.ellipse(ringX, 0, rX, rY, 0, 0, Math.PI * 2); ctx2.stroke();
    ctx2.globalAlpha = al * 0.88;
    ctx2.strokeStyle = drawColor || "#38bdf8";
    ctx2.lineWidth = 2.1;
    ctx2.beginPath(); ctx2.ellipse(ringX, 0, rX, rY, 0, 0, Math.PI * 2); ctx2.stroke();
    ctx2.globalAlpha = al * 0.96;
    ctx2.strokeStyle = "#fffef0";
    ctx2.lineWidth = 1.1;
    ctx2.beginPath(); ctx2.ellipse(ringX + 0.8, 0, rX * 0.8, rY * 0.82, 0, -1.2, 1.2); ctx2.stroke();
    // 3. Crisp sparks bursting off the spearhead
    for (let k = 0; k < 4; k++) {
      const sy = (k % 2 === 0 ? 1 : -1) * (3.5 + k * 2.0 + u * 4);
      const sx = ringX + 2.5 + k * 2.8;
      const sr = 2.2 * (1 - u * 0.65);
      if (sr > 0.4) {
        ctx2.globalAlpha = al * 0.85;
        ctx2.fillStyle = k % 2 === 0 ? "#fffef0" : (drawColor || "#38bdf8");
        ctx2.fillRect(sx - sr * 0.5, sy - sr * 0.5, sr, sr);
      }
    }
    ctx2.restore();
  }
  ctx2.restore();

  // 2. Same shared weapon IK arm used by all weapons in arms.js
  if (typeof drawStyledIKArm === "function") {
    drawStyledIKArm(ctx2, shX, shY, hx, hy, perk, f.weapon || { type: "javelin" }, false, 0, true);
  }

  // 3. Gripping gloved hand
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.rotate(bladeA);
  if (typeof _drawGrippingHand === "function") {
    _drawGrippingHand(ctx2, 0, 0, gloveColor, false);
  } else {
    ctx2.fillStyle = gloveColor;
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath(); ctx2.arc(0, 0, 3.2, 0, Math.PI * 2); ctx2.fill(); ctx2.stroke();
  }
  ctx2.restore();
  ctx2.restore();
}
// Warhammer 2D Keyframe Animations: Iconic shoulder-rested idle, live charge windup, light cleave, and charged earth-shattering slam!
const _HAM_IDLE = { hx: 9, hy: -5, ba: -2.72, ox: -4, oy: 8, sx: 0, hd: 0, tp: -0.04, hp: 0, ff: 5, bf: -5, bl: 0 };
// Equip animation: heavy two-handed catch low in front -> weight dip -> mighty heave up & settle onto shoulder!
const _HAM_EQUIP_KEYS = [
  { t: 0.00, hx: 11,  hy: 5,   ba: 0.36,  ox: 16, oy: 8,   sx: 2.0,  hd: 2.6, tp: 0.12,  hp: -0.04, ff: 7,   bf: -7,   bl: 0.85, ease: "out" },
  { t: 0.24, hx: 10,  hy: 7,   ba: 0.56,  ox: 15, oy: 11,  sx: 2.5,  hd: 3.8, tp: 0.18,  hp: -0.06, ff: 7.5, bf: -7.5, bl: 0.90, ease: "inOut" },
  { t: 0.56, hx: 8,   hy: -11, ba: -1.32, ox: 2,  oy: -12, sx: -0.5, hd: 0.4, tp: -0.06, hp: 0.03,  ff: 6,   bf: -6,   bl: 0.65, ease: "inOut" },
  { t: 0.84, hx: 9.5, hy: -6,  ba: -2.86, ox: -3, oy: 4,   sx: -0.6, hd: 1.5, tp: -0.09, hp: 0.02,  ff: 5.5, bf: -5.5, bl: 0.25, ease: "out" },
  { t: 1.00, hx: 9,   hy: -5,  ba: -2.72, ox: -4, oy: 8,   sx: 0,    hd: 0,   tp: -0.04, hp: 0,     ff: 5,   bf: -5,   bl: 0,    ease: "out" }
];
// Light left-click: launches right off the shoulder -> crisp overhead-to-front cleave (stops cleanly in front, not into the floor!) -> heft back onto shoulder
const _HAM_LIGHT_KEYS = [
  { t: 0.00, hx: 9,   hy: -5,  ba: -2.72, ox: -4, oy: 8,  sx: 0,    hd: 0,   tp: -0.04, hp: 0,     ff: 5,   bf: -5,   bl: 0,   ease: "out" },
  { t: 0.16, hx: -2,  hy: -13, ba: -2.30, ox: -8, oy: -18,sx: -2.8, hd: 2.0, tp: -0.16, hp: 0.08,  ff: 5.5, bf: -8.5, bl: 0.9, ease: "out" },
  { t: 0.29, hx: 14,  hy: -7,  ba: -0.45, ox: 20, oy: -7, sx: 4.5,  hd: 2.4, tp: 0.14,  hp: -0.06, ff: 8.5, bf: -9,   bl: 1.0, ease: "linear" },
  { t: 0.42, hx: 13,  hy: 4,   ba: 0.34,  ox: 19, oy: 8,  sx: 6.0,  hd: 3.0, tp: 0.20,  hp: -0.08, ff: 9.5, bf: -10,  bl: 1.0, ease: "out" },
  { t: 0.64, hx: 11,  hy: 3,   ba: 0.28,  ox: 17, oy: 7,  sx: 4.0,  hd: 2.0, tp: 0.12,  hp: -0.05, ff: 8,   bf: -8.5, bl: 0.75,ease: "out" },
  { t: 0.84, hx: 7,   hy: -9,  ba: -1.45, ox: 2,  oy: -10,sx: 0.5,  hd: 0.8, tp: -0.04, hp: 0.02,  ff: 6,   bf: -6,   bl: 0.35,ease: "inOut" },
  { t: 1.00, hx: 9,   hy: -5,  ba: -2.72, ox: -4, oy: 8,  sx: 0,    hd: 0,   tp: -0.04, hp: 0,     ff: 5,   bf: -5,   bl: 0,   ease: "out" }
];
// Charged Heavy Slam: launches from deep back-coiled charge -> massive overhead crush stopping cleanly in front -> heavy hold -> hoist back onto shoulder
const _HAM_HEAVY_KEYS = [
  { t: 0.00, hx: -7,  hy: -15, ba: -2.42, ox: -10,oy: -20,sx: -5.5, hd: 4.2, tp: -0.26, hp: 0.12,  ff: 6,   bf: -10,  bl: 1.0, ease: "linear" },
  { t: 0.14, hx: 14,  hy: -10, ba: -0.60, ox: 20, oy: -12,sx: 4.5,  hd: 2.6, tp: 0.16,  hp: -0.07, ff: 9,   bf: -9.5, bl: 1.0, ease: "linear" },
  { t: 0.28, hx: 14,  hy: 5,   ba: 0.44,  ox: 20, oy: 10, sx: 8.0,  hd: 4.2, tp: 0.28,  hp: -0.12, ff: 11,  bf: -11,  bl: 1.0, ease: "whip" },
  { t: 0.58, hx: 12,  hy: 4,   ba: 0.38,  ox: 18, oy: 9,  sx: 6.5,  hd: 3.4, tp: 0.22,  hp: -0.09, ff: 10,  bf: -10,  bl: 0.95,ease: "out" },
  { t: 0.80, hx: 6,   hy: -10, ba: -1.50, ox: 0,  oy: -10,sx: 1.0,  hd: 1.2, tp: -0.05, hp: 0.02,  ff: 6.5, bf: -6.5, bl: 0.45,ease: "inOut" },
  { t: 1.00, hx: 9,   hy: -5,  ba: -2.72, ox: -4, oy: 8,  sx: 0,    hd: 0,   tp: -0.04, hp: 0,     ff: 5,   bf: -5,   bl: 0,   ease: "out" }
];
function _computeHammerChargePose(charge, now) {
  const k = Math.max(0, Math.min(1, charge || 0));
  const e = k * k * (3 - 2 * k);
  const trem = k > 0.35 ? Math.sin(now * 0.085) * (k - 0.35) * 1.4 : 0;
  return {
    hx: 9 + (-7 - 9) * e + trem * 0.5,
    hy: -5 + (-15 - (-5)) * e + trem * 0.4,
    ba: -2.72 + (-2.42 - (-2.72)) * e + trem * 0.03,
    shiftX: -5.5 * e,
    hipDrop: 4.2 * e,
    torsoPitch: -0.04 + (-0.26 - (-0.04)) * e,
    headPitch: 0.12 * e,
    frontFootX: 5 + 1.0 * e,
    backFootX: -5 - 5.0 * e,
    backHandX: -10,
    backHandY: -14,
    blend: e
  };
}
function _computeHammerHandPose(hamPose, crouchT, aimPitch) {
  const p = hamPose || _HAM_IDLE;
  const shX = -4.2;
  const shY = -5.5 + crouchT * 9.5;
  const ap = Math.max(-1.05, Math.min(1.05, aimPitch || 0));
  const ca = Math.cos(ap), sa = Math.sin(ap);
  const relX = p.hx - shX;
  const relY = (p.hy + crouchT * 7.5) - shY;
  let hx = shX + relX * ca - relY * sa;
  let hy = shY + relX * sa + relY * ca;
  const bladeA = p.ba + ap;
  const maxReach = 19.0;
  let dx = hx - shX, dy = hy - shY;
  let dist = Math.hypot(dx, dy) || 0.1;
  if (dist > maxReach) {
    const s = maxReach / dist;
    hx = shX + dx * s;
    hy = shY + dy * s;
  }
  return { shX, shY, hx, hy, ap, bladeA };
}
function _drawHammerArm(ctx2, f, pState, hamPose, facingLeft, crouchT, aimPitch, drawColor, wepOpts, now, hamAnimType, hamP) {
  const perk = f.perk || "none";
  const outlineC = "#0d0f17";
  const gloveColor = typeof _getGloveColor === "function" ? _getGloveColor(perk, f.weapon) : "#1e293b";
  const g = _computeHammerHandPose(hamPose, crouchT, aimPitch);
  const { shX, shY, hx, hy, bladeA } = g;
  const isHeavy = hamAnimType === "hammer_heavy";
  const isSwinging = hamAnimType === "hammer_swing" || isHeavy;

  ctx2.save();
  const _flHm = pState.faceLerp !== void 0 ? pState.faceLerp : (facingLeft ? -1 : 1);
  ctx2.scale((_flHm >= 0 ? 1 : -1) * (0.35 + 0.65 * Math.abs(_flHm)), 1);

  // Hammerhead-locked smear ribbon (traces the heavy iron head x=34..61 during peak swing!)
  if (!pState.hammerTrail) pState.hammerTrail = [];
  const trail = pState.hammerTrail;
  const cb = Math.cos(bladeA), sb = Math.sin(bladeA);
  // Hammer model is translated +4 along bladeA so handle x=-4 sits at hand; head spans x=38..62
  const tipX = hx + cb * 61, tipY = hy + sb * 61;
  const baseX = hx + cb * 34, baseY = hy + sb * 34;
  const inPeak = isHeavy ? (hamP >= 0.02 && hamP <= 0.32) : (hamP >= 0.16 && hamP <= 0.44);
  if (isSwinging && inPeak && pState.hamBlockedP == null) {
    const last = trail.length ? trail[trail.length - 1] : null;
    if (!last || Math.hypot(tipX - last.tx, tipY - last.ty) > 2.5) {
      trail.push({ bx: baseX, by: baseY, tx: tipX, ty: tipY, ms: now, heavy: isHeavy });
      if (trail.length > 20) trail.shift();
    }
  }
  const maxAge = (typeof window !== "undefined" && window._isSlowMoActive) ? 420 : (isHeavy ? 185 : 145);
  while (trail.length && now - trail[0].ms > maxAge) trail.shift();
  if (trail.length >= 2) {
    const n = trail.length;
    const isH = trail[n - 1].heavy;
    const smearCol = isH ? "#ff8a1e" : (drawColor || "#f59e0b");
    const drawRibbon = (innerFrac, col, alphaScale) => {
      ctx2.beginPath();
      for (let i = 0; i < n; i++) {
        const pt = trail[i];
        if (i === 0) ctx2.moveTo(pt.tx, pt.ty);
        else ctx2.lineTo(pt.tx, pt.ty);
      }
      for (let i = n - 1; i >= 0; i--) {
        const pt = trail[i];
        const ageF = i / Math.max(1, n - 1);
        const f2 = innerFrac + (1 - innerFrac) * (1 - ageF * 0.90);
        const ix = pt.tx + (pt.bx - pt.tx) * (1 - f2);
        const iy = pt.ty + (pt.by - pt.ty) * (1 - f2);
        ctx2.lineTo(ix, iy);
      }
      ctx2.closePath();
      const newestAlpha = Math.max(0, 1 - (now - trail[n - 1].ms) / maxAge);
      ctx2.globalAlpha = newestAlpha * alphaScale;
      ctx2.fillStyle = col;
      ctx2.fill();
    };
    ctx2.save();
    drawRibbon(0.0, "#0b0d14", 0.38);
    drawRibbon(0.14, smearCol, isH ? 0.82 : 0.72);
    drawRibbon(0.56, isH ? "#fef08a" : "#fffef0", 0.96);
    for (let i = 0; i < Math.min(6, n - 1); i++) {
      const pt = trail[i];
      const age = (now - pt.ms) / maxAge;
      const sr = (isH ? 3.2 : 2.5) * (1 - age);
      if (sr > 0.5) {
        ctx2.globalAlpha = (1 - age) * 0.85;
        ctx2.fillStyle = i % 2 === 0 ? "#fef08a" : smearCol;
        ctx2.fillRect(pt.tx - sr * 0.5, pt.ty - sr * 0.5, sr, sr);
      }
    }
    ctx2.restore();
  }

  // 1. Warhammer model anchored at front hand (handle grip center x=-4 -> translate +4)
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.rotate(bladeA);
  ctx2.translate(4, 0);
  drawWeaponModel("hammer", wepOpts);
  ctx2.restore();

  // 2. Same shared weapon IK arm used by all weapons in arms.js
  if (typeof drawStyledIKArm === "function") {
    drawStyledIKArm(ctx2, shX, shY, hx, hy, perk, f.weapon, false, 0, true);
  }

  // 3. Gripping gloved front hand
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.rotate(bladeA);
  if (typeof _drawGrippingHand === "function") {
    _drawGrippingHand(ctx2, 0, 0, gloveColor, false);
  } else {
    ctx2.fillStyle = gloveColor;
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath(); ctx2.arc(0, 0, 3.2, 0, Math.PI * 2); ctx2.fill(); ctx2.stroke();
  }
  ctx2.restore();
  ctx2.restore();
}
// Martial Artist / Juggernaut two-fisted 1-2 combo + heavy haymaker!
const _MA_IDLE = { hx: 10, hy: -2, ba: 0, ox: 15.5, oy: 6, sx: 0, hd: 0, tp: 0.04, hp: 0, ff: 4, bf: -4, bl: 0 };
// Hit 1: Snappy front-hand jab (lead back hand holds guard!)
const _MA_JAB_KEYS = [
  { t: 0.00, hx: 10,  hy: -2, ba: 0, ox: 15.5, oy: 6,   sx: 0,    hd: 0,   tp: 0.04,  hp: 0,     ff: 4,   bf: -4,   bl: 0.3, ease: "out" },
  { t: 0.14, hx: 2,   hy: -3, ba: 0, ox: 16.5, oy: 5,   sx: -1.5, hd: 0.8, tp: -0.06, hp: 0.03,  ff: 4,   bf: -5.5, bl: 0.7, ease: "out" },
  { t: 0.30, hx: 21,  hy: -3, ba: 0, ox: 11.5, oy: 7,   sx: 4.5,  hd: 1.8, tp: 0.16,  hp: -0.06, ff: 7.5, bf: -7.5, bl: 0.9, ease: "whip" },
  { t: 0.56, hx: 18,  hy: -2, ba: 0, ox: 13.0, oy: 6.5, sx: 3.2,  hd: 1.2, tp: 0.10,  hp: -0.04, ff: 6.5, bf: -6.5, bl: 0.7, ease: "out" },
  { t: 1.00, hx: 10,  hy: -2, ba: 0, ox: 15.5, oy: 6,   sx: 0,    hd: 0,   tp: 0.04,  hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "inOut" }
];
// Hit 2: Explosive rear-hand cross (front hand pulls back to guard while back fist rockets forward!)
const _MA_CROSS_KEYS = [
  { t: 0.00, hx: 10,  hy: -2, ba: 0, ox: 15.5, oy: 6,   sx: 0,    hd: 0,   tp: 0.04,  hp: 0,     ff: 4,   bf: -4,   bl: 0.3, ease: "out" },
  { t: 0.16, hx: 12,  hy: -1, ba: 0, ox: 6.5,  oy: 7.5, sx: -2.2, hd: 1.6, tp: -0.12, hp: 0.05,  ff: 4.5, bf: -6.5, bl: 0.85, ease: "out" },
  { t: 0.32, hx: -4,  hy: 3,  ba: 0, ox: 22.5, oy: 3,   sx: 5.5,  hd: 2.2, tp: 0.22,  hp: -0.09, ff: 8.5, bf: -8.5, bl: 1.0, ease: "whip" },
  { t: 0.58, hx: -2,  hy: 3,  ba: 0, ox: 19.0, oy: 4,   sx: 4.0,  hd: 1.5, tp: 0.14,  hp: -0.05, ff: 7,   bf: -7,   bl: 0.8, ease: "out" },
  { t: 1.00, hx: 10,  hy: -2, ba: 0, ox: 15.5, oy: 6,   sx: 0,    hd: 0,   tp: 0.04,  hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "inOut" }
];
// Heavy: Coiled double-palm / lunging rear haymaker
const _MA_HEAVY_KEYS = [
  { t: 0.00, hx: 10,  hy: -2, ba: 0, ox: 15.5, oy: 6,   sx: 0,    hd: 0,   tp: 0.04,  hp: 0,     ff: 4,   bf: -4,   bl: 0.3, ease: "out" },
  { t: 0.26, hx: -9,  hy: 4,  ba: 0, ox: 3.0,  oy: 7,   sx: -4.0, hd: 3.2, tp: -0.20, hp: 0.10,  ff: 5,   bf: -8.5, bl: 1.0, ease: "out" },
  { t: 0.42, hx: 20,  hy: -4, ba: 0, ox: 22.5, oy: 4.5, sx: 7.5,  hd: 3.8, tp: 0.26,  hp: -0.13, ff: 10,  bf: -10.5,bl: 1.0, ease: "whip" },
  { t: 0.66, hx: 17,  hy: -3, ba: 0, ox: 19.0, oy: 5.5, sx: 5.5,  hd: 2.8, tp: 0.18,  hp: -0.08, ff: 8.5, bf: -9,   bl: 0.85,ease: "out" },
  { t: 1.00, hx: 10,  hy: -2, ba: 0, ox: 15.5, oy: 6,   sx: 0,    hd: 0,   tp: 0.04,  hp: 0,     ff: 4,   bf: -4,   bl: 0,   ease: "inOut" }
];
function _drawMartialArtistArm(ctx2, f, pState, maPose, facingLeft, crouchT, aimPitch, drawColor, now, activePunchType, punchP) {
  const outlineC = "#0d0f17";
  const perk = f.perk || "none";
  const gloveColor = typeof _getGloveColor === "function" ? _getGloveColor(perk, null) : "#1e293b";
  const p = maPose || _MA_IDLE;
  const shX = -4.2;
  const shY = -5.5 + crouchT * 9.5;
  const ap = Math.max(-1.2, Math.min(1.2, aimPitch || 0));
  const ca = Math.cos(ap), sa = Math.sin(ap);
  const relX = p.hx - shX;
  const relY = (p.hy + crouchT * 7.5) - shY;
  let hx = shX + relX * ca - relY * sa;
  let hy = shY + relX * sa + relY * ca;
  const maxReach = 19.0;
  let dx = hx - shX, dy = hy - shY;
  let dist = Math.hypot(dx, dy) || 0.1;
  if (dist > maxReach) {
    const s = maxReach / dist;
    hx = shX + dx * s;
    hy = shY + dy * s;
  }

  ctx2.save();
  const _flMa = pState.faceLerp !== void 0 ? pState.faceLerp : (facingLeft ? -1 : 1);
  ctx2.scale((_flMa >= 0 ? 1 : -1) * (0.35 + 0.65 * Math.abs(_flMa)), 1);
  // Crisp modern punch shockwave + knuckle air-burst aligned to exact aimPitch (works up/down/left/right!)
  if (activePunchType === "punch" && punchP > 0.16 && punchP < 0.46) {
    const u = (punchP - 0.16) / 0.30;
    const al = u < 0.18 ? u / 0.18 : Math.pow(1 - (u - 0.18) / 0.82, 1.4);
    const py = pState.comboStep === 1 ? 2 : 0;
    const px = 22 + u * 10;
    ctx2.save();
    ctx2.translate(shX, shY);
    ctx2.rotate(ap);
    // Crisp expanding shockwave crescent in front of fist along aim axis
    ctx2.globalAlpha = al * 0.40;
    ctx2.strokeStyle = "#0b0d14";
    ctx2.lineWidth = 4.2;
    ctx2.beginPath(); ctx2.arc(px - 8, py, 10 + u * 8, -0.78, 0.78); ctx2.stroke();
    ctx2.globalAlpha = al * 0.85;
    ctx2.strokeStyle = drawColor || "#ef4444";
    ctx2.lineWidth = 2.6;
    ctx2.beginPath(); ctx2.arc(px - 8, py, 10 + u * 8, -0.75, 0.75); ctx2.stroke();
    ctx2.globalAlpha = al * 0.98;
    ctx2.strokeStyle = "#fffef0";
    ctx2.lineWidth = 1.4;
    ctx2.beginPath(); ctx2.arc(px - 7, py, 10.5 + u * 8, -0.58, 0.58); ctx2.stroke();
    // 3 tiny crisp air-burst sparks
    for (let k = -1; k <= 1; k++) {
      const sx = px + 3 + Math.abs(k) * -2;
      const sy = py + k * (4.5 + u * 5);
      const sr = (2.2 - Math.abs(k) * 0.4) * (1 - u * 0.6);
      if (sr > 0.4) {
        ctx2.globalAlpha = al * 0.85;
        ctx2.fillStyle = k === 0 ? "#fffef0" : (drawColor || "#ef4444");
        ctx2.fillRect(sx - sr * 0.5, sy - sr * 0.5, sr, sr);
      }
    }
    ctx2.restore();
  }
  // Same shared weapon IK arm used by all weapons in arms.js (respects fighter's own perk!)
  if (typeof drawStyledIKArm === "function") {
    drawStyledIKArm(ctx2, shX, shY, hx, hy, perk, null, false, 0, true);
  }
  // Taped/gloved fist
  ctx2.fillStyle = gloveColor;
  ctx2.strokeStyle = outlineC;
  ctx2.lineWidth = 1.6;
  ctx2.beginPath(); ctx2.arc(hx, hy, 3.7, 0, Math.PI * 2); ctx2.fill(); ctx2.stroke();
  ctx2.fillStyle = "rgba(255,255,255,0.28)";
  ctx2.beginPath(); ctx2.arc(hx - 1.0, hy - 1.0, 1.1, 0, Math.PI * 2); ctx2.fill();
  ctx2.restore();
}
const _meleeSlashes = [];
function _spawnMeleeSlash(x, y, angle, facingLeft, dir, kind, col, now) {
  if (_meleeSlashes.length > 24) _meleeSlashes.shift();
  _meleeSlashes.push({
    x, y, angle,
    facingLeft: !!facingLeft,
    dir: dir || 1,
    kind,
    col: col || "#38bdf8",
    startMs: now,
    durMs: kind === "sword" ? 150 : kind === "knife" ? 125 : 155
  });
}
function renderMeleeSlashes(ctx2, now) {
  if (!_meleeSlashes.length) return;
  const slowMult = (typeof window !== "undefined" && window._isSlowMoActive) ? 2.6 : 1;
  for (let i = _meleeSlashes.length - 1; i >= 0; i--) {
    const s = _meleeSlashes[i];
    const u = (now - s.startMs) / (s.durMs * slowMult);
    if (u >= 1 || u < 0) {
      _meleeSlashes.splice(i, 1);
      continue;
    }
    ctx2.save();
    ctx2.translate(s.x, s.y);
    ctx2.rotate(s.angle);
    if (s.facingLeft) ctx2.scale(1, -1);
    if (s.kind === "sword" || s.kind === "knife") {
      if (s.dir < 0) ctx2.scale(1, -1);
      const isSw = s.kind === "sword";
      // Forward-reaching elliptical smear (inspired by basic player-Sheet & attack_vfx!)
      const rx = isSw ? 56 : 33;
      const ry = isSw ? 40 : 22;
      const ox = isSw ? 10 : 12;
      const sweep = Math.min(1, u * 3.8);
      const tail = Math.max(0, (u - 0.14) / 0.86);
      const alpha = u < 0.10 ? u / 0.10 : Math.pow(1 - (u - 0.10) / 0.90, 1.45);
      const a0 = isSw ? -1.38 : -0.95;
      const aSpan = isSw ? 2.72 : 1.92;
      const aStart = a0 + aSpan * 0.68 * tail;
      const aEnd = a0 + aSpan * sweep;
      const span = aEnd - aStart;
      if (span > 0.05) {
        const drawEllipCrescent = (rX, rY, maxT, t0, t1, steps) => {
          ctx2.beginPath();
          for (let j = 0; j <= steps; j++) {
            const f = j / steps;
            const a = t0 + (t1 - t0) * f;
            const px = ox + Math.cos(a) * rX;
            const py = Math.sin(a) * rY;
            if (j === 0) ctx2.moveTo(px, py);
            else ctx2.lineTo(px, py);
          }
          for (let j = steps; j >= 0; j--) {
            const f = j / steps;
            const a = t0 + (t1 - t0) * f;
            const thick = maxT * Math.pow(f, 0.72) * (1 - 0.18 * Math.pow(f, 4));
            const px = ox + Math.cos(a) * Math.max(2, rX - thick);
            const py = Math.sin(a) * Math.max(2, rY - thick * (rY / rX));
            ctx2.lineTo(px, py);
          }
          ctx2.closePath();
          ctx2.fill();
        };
        // 1. Dark crisp comic shadow edge at tail (adds punchy contrast like attack_vfx!)
        ctx2.globalAlpha = alpha * 0.35;
        ctx2.fillStyle = "#0b0d14";
        drawEllipCrescent(rx + 1.5, ry + 1.5, isSw ? 17 : 10, aStart, aEnd, 16);
        // 2. Colored vibrant smear body
        ctx2.globalAlpha = alpha * 0.72;
        ctx2.fillStyle = s.col;
        drawEllipCrescent(rx, ry, isSw ? 15 : 9, aStart, aEnd, 16);
        // 3. Hot white-cream leading blade edge
        ctx2.globalAlpha = alpha * 0.98;
        ctx2.fillStyle = "#fffef0";
        drawEllipCrescent(rx + 0.8, ry + 0.8, isSw ? 6.2 : 3.6, aStart + span * 0.22, aEnd, 14);
        // 4. Dissolving tail sparks/fragments along the trailing wake!
        const sparkCount = isSw ? 6 : 4;
        for (let k = 0; k < sparkCount; k++) {
          const sf = k / sparkCount;
          const sa = aStart - 0.08 - sf * 0.42;
          const radOff = ((k * 37) % 9) - 4;
          const sx = ox + Math.cos(sa) * (rx - 4 + radOff);
          const sy = Math.sin(sa) * (ry - 3 + radOff * 0.7);
          const sr = (isSw ? 2.4 : 1.6) * (1 - sf * 0.65) * (1 - u * 0.5);
          if (sr > 0.4) {
            ctx2.globalAlpha = alpha * (0.75 - sf * 0.5);
            ctx2.fillStyle = k % 2 === 0 ? "#fffef0" : s.col;
            ctx2.fillRect(sx - sr * 0.5, sy - sr * 0.5, sr, sr);
          }
        }
      }
    } else if (s.kind === "knife_heavy" || s.kind === "ma_heavy" || s.kind === "javelin") {
      const isJav = s.kind === "javelin";
      const isMa = s.kind === "ma_heavy";
      const alpha = u < 0.14 ? u / 0.14 : Math.pow(1 - (u - 0.14) / 0.86, 1.45);
      const reach = isJav ? (80 + u * 18) : isMa ? (46 + u * 14) : (52 + u * 12);
      const ringX = isJav ? (40 + u * 14) : isMa ? (26 + u * 12) : (26 + u * 10);
      // 1. Expanding comic-outlined sonic shockwave ring(s)
      ctx2.lineCap = "round";
      ctx2.globalAlpha = alpha * 0.36;
      ctx2.strokeStyle = "#0b0d14";
      ctx2.lineWidth = isJav ? 4.4 : 4.0;
      ctx2.beginPath();
      ctx2.ellipse(ringX, 0, 2.4 + u * 2.8, (isJav ? 8 : isMa ? 9 : 6.5) + u * (isJav ? 10 : 9), 0, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.globalAlpha = alpha * 0.88;
      ctx2.strokeStyle = s.col;
      ctx2.lineWidth = isJav ? 2.4 : 2.2;
      ctx2.beginPath();
      ctx2.ellipse(ringX, 0, 2.4 + u * 2.8, (isJav ? 8 : isMa ? 9 : 6.5) + u * (isJav ? 10 : 9), 0, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.globalAlpha = alpha * 0.96;
      ctx2.strokeStyle = "#fffef0";
      ctx2.lineWidth = 1.2;
      ctx2.beginPath();
      ctx2.ellipse(ringX + 1, 0, 1.8 + u * 2.2, (isJav ? 6 : isMa ? 7 : 5) + u * (isJav ? 8 : 7), 0, -1.2, 1.2);
      ctx2.stroke();
      if (isMa) {
        // Double-fist heavy shock crescent in front!
        ctx2.globalAlpha = alpha * 0.42;
        ctx2.strokeStyle = "#0b0d14";
        ctx2.lineWidth = 5.4;
        ctx2.beginPath(); ctx2.arc(ringX - 6, 0, 15 + u * 12, -0.92, 0.92); ctx2.stroke();
        ctx2.globalAlpha = alpha * 0.88;
        ctx2.strokeStyle = s.col;
        ctx2.lineWidth = 3.2;
        ctx2.beginPath(); ctx2.arc(ringX - 6, 0, 15 + u * 12, -0.88, 0.88); ctx2.stroke();
        ctx2.globalAlpha = alpha * 0.98;
        ctx2.strokeStyle = "#fffef0";
        ctx2.lineWidth = 1.6;
        ctx2.beginPath(); ctx2.arc(ringX - 5, 0, 15.5 + u * 12, -0.70, 0.70); ctx2.stroke();
      } else {
        // Crisp 3-layer pierced thrust lance (dark rim + accent + cream-white razor core)
        ctx2.globalAlpha = alpha * 0.36;
        ctx2.fillStyle = "#0b0d14";
        _drawSpeedNeedle(ctx2, isJav ? 18 : 10, 0, reach + 2, 0, isJav ? 5.6 : 4.8);
        ctx2.globalAlpha = alpha * 0.78;
        ctx2.fillStyle = s.col;
        _drawSpeedNeedle(ctx2, isJav ? 20 : 12, 0, reach, 0, isJav ? 4.2 : 3.6);
        ctx2.globalAlpha = alpha * 0.98;
        ctx2.fillStyle = "#fffef0";
        _drawSpeedNeedle(ctx2, isJav ? 28 : 16, 0, reach - 2, 0, isJav ? 2.0 : 1.7);
      }
      // 4 crisp trailing impact sparks
      for (let k = 0; k < 4; k++) {
        const sy = (k % 2 === 0 ? 1 : -1) * (4 + k * 2.4 + u * 4);
        const sx = ringX + 4 + k * 4 - u * 4;
        const sr = 2.4 * (1 - u * 0.65);
        if (sr > 0.4) {
          ctx2.globalAlpha = alpha * 0.82;
          ctx2.fillStyle = k % 2 === 0 ? "#fffef0" : s.col;
          ctx2.fillRect(sx - sr * 0.5, sy - sr * 0.5, sr, sr);
        }
      }
    }
    ctx2.restore();
  }
}
const _headSpriteCache = new Map();
function _renderCharacterHead(ctx2, f, now, opts) {
  const { headW, headH, perk, outlineC, skinColor, skinShade, accent, drawColor, blink, faceShift, dead } = opts;
  const hw = perk === "tank" || perk === "assassin" || perk === "ninja" ? 23.2 : (headW || 22.8);
  const hh = perk === "tank" || perk === "assassin" || perk === "ninja" ? 21.2 : (headH || 20.8);
  const fs = faceShift || 0;
  let useCache = !opts._noCache && perk !== "martial_artist" && typeof document !== "undefined";
  if (useCache && f && f._lobbyPreview) {
    const tr = ctx2.getTransform ? ctx2.getTransform() : null;
    if (tr && Math.hypot(tr.a, tr.b) > 2.2) useCache = false;
  }
  if (useCache) {
    const key = `${perk}|${accent || ""}|${drawColor || ""}|${skinColor || ""}|${blink ? 1 : 0}|${dead ? 1 : 0}|${Math.round(fs)}`;
    let entry = _headSpriteCache.get(key);
    if (!entry) {
      if (window._charProf) window._charProf.miss++;
      const spr = document.createElement("canvas");
      spr.width = 128;
      spr.height = 128;
      const sctx = spr.getContext("2d");
      sctx.save();
      sctx.scale(2, 2);
      sctx.translate(32, 32);
      _renderCharacterHeadRaw(sctx, f, 0, opts);
      sctx.restore();
      entry = { canvas: spr, bmp: null };
      if (typeof createImageBitmap === "function") {
        createImageBitmap(spr).then((b) => { entry.bmp = b; }).catch(() => {});
      }
      if (_headSpriteCache.size > 400) {
        for (const v of _headSpriteCache.values()) {
          if (v && v.bmp && v.bmp.close) v.bmp.close();
        }
        _headSpriteCache.clear();
      }
      _headSpriteCache.set(key, entry);
    }
    ctx2.drawImage(entry.bmp || entry.canvas, -32, -32, 64, 64);
  } else {
    _renderCharacterHeadRaw(ctx2, f, now, opts);
  }
  if (typeof Cosmetics !== "undefined" && f.hat && f.hat !== "none") {
    ctx2.save();
    ctx2.translate(fs * 0.55, -hh * 0.5 + 1 + 26);
    Cosmetics.drawHat(ctx2, f.hat, accent || drawColor, false, now, !(f && f._lobbyPreview));
    ctx2.restore();
  }
}
function _renderCharacterHeadRaw(ctx2, f, now, opts) {
  const { headW, headH, perk, outlineC, skinColor, skinShade, accent, drawColor, blink, faceShift, dead } = opts;
  const hw = perk === "tank" || perk === "assassin" || perk === "ninja" ? 23.2 : (headW || 22.8);
  const hh = perk === "tank" || perk === "assassin" || perk === "ninja" ? 21.2 : (headH || 20.8);
  const rad = perk === "tank" || perk === "assassin" || perk === "ninja" ? 8.0 : 8.6;
  const lw = 2.15;
  const headBaseColor = perk === "tank" ? "#5c6d82" : perk === "ninja" ? "#25263d" : perk === "assassin" ? "#181a2b" : skinColor;
  const fs = faceShift || 0;

  ctx2.save();
  ctx2.lineJoin = "round";
  ctx2.lineCap = "round";

  // Behind-head silhouette extras (Martial Artist flowing 2-tail silk ribbon, Assassin/Ninja hood fold, Acrobat ponytail)
  if (perk === "martial_artist") {
    const t = now * 0.0085;
    const w1 = Math.sin(t) * 2.2;
    const w2 = Math.sin(t - 1.35) * 3.4;
    const w3 = Math.sin(t - 0.7) * 2.4;
    const w4 = Math.sin(t - 2.1) * 3.2;
    ctx2.fillStyle = "#991b1b";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.45;
    ctx2.beginPath();
    ctx2.moveTo(-10.2, -4.4);
    ctx2.quadraticCurveTo(-15.5, -2.5 + w3 * 0.6, -20.8, 0.8 + w4);
    ctx2.lineTo(-19.2, 3.2 + w4);
    ctx2.quadraticCurveTo(-14.6, 0.0 + w3 * 0.5, -10.0, -2.6);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#dc2626";
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.moveTo(-10.4, -5.8);
    ctx2.quadraticCurveTo(-16.2, -6.2 + w1, -22.8, -3.4 + w2);
    ctx2.lineTo(-21.6, -0.4 + w2);
    ctx2.quadraticCurveTo(-15.6, -3.2 + w1 * 0.85, -10.2, -3.4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.strokeStyle = "rgba(255,255,255,0.28)";
    ctx2.lineWidth = 0.85;
    ctx2.beginPath();
    ctx2.moveTo(-11.2, -5.0);
    ctx2.quadraticCurveTo(-16.2, -5.2 + w1 * 0.9, -21.2, -2.6 + w2 * 0.95);
    ctx2.stroke();
  } else if (perk === "assassin") {
    ctx2.fillStyle = "#181a2b";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.85;
    ctx2.beginPath();
    ctx2.moveTo(-10.5, -5.5);
    ctx2.lineTo(-14.2, -5.8);
    ctx2.quadraticCurveTo(-12.5, -10.2, -7.5, -10.4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
  } else if (perk === "ninja") {
    ctx2.fillStyle = "#25263d";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.85;
    ctx2.beginPath();
    ctx2.moveTo(-10.5, -4.5);
    ctx2.lineTo(-14.0, -6.2);
    ctx2.quadraticCurveTo(-12.0, -10.2, -7.2, -10.4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
  } else if (perk === "acrobat") {
    ctx2.fillStyle = "#ff2e88";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.65;
    ctx2.beginPath();
    ctx2.moveTo(-9.5, -8.5);
    ctx2.quadraticCurveTo(-15.5, -13.5, -19.5, -8.2);
    ctx2.quadraticCurveTo(-16.2, -5.8, -11.8, -7.2);
    ctx2.quadraticCurveTo(-15.5, -4.5, -17.2, -2.5);
    ctx2.quadraticCurveTo(-12.5, -2.8, -9.2, -5.8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#10b981";
    ctx2.lineWidth = 1.3;
    _chibiRR(ctx2, -11.8, -9.2, 3.6, 4.4, 1.5);
    ctx2.fill();
    ctx2.stroke();
  }

  // Main head fill
  ctx2.fillStyle = headBaseColor;
  _chibiRR(ctx2, -hw * 0.5, -hh * 0.5, hw, hh, rad);
  ctx2.fill();

  // Interior shading, hair & headgear clipped inside head
  ctx2.save();
  _chibiRR(ctx2, -hw * 0.5, -hh * 0.5, hw, hh, rad);
  ctx2.clip();

  if (perk !== "tank" && perk !== "assassin" && perk !== "ninja") {
    ctx2.fillStyle = skinShade;
    ctx2.beginPath();
    ctx2.moveTo(-13, 5.2);
    ctx2.quadraticCurveTo(0, 7.6, 13, 5.2);
    ctx2.lineTo(13, 13);
    ctx2.lineTo(-13, 13);
    ctx2.closePath();
    ctx2.fill();
  }
  ctx2.fillStyle = "rgba(11, 13, 20, 0.14)";
  ctx2.fillRect(-13, -13, 5.8, 26);

  if (perk === "none") {
    ctx2.fillStyle = "#232a3c";
    ctx2.beginPath();
    ctx2.ellipse(-1.5, -8.8, 15, 8.6, -0.08, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "rgba(255,255,255,0.14)";
    ctx2.beginPath();
    ctx2.ellipse(1, -8.4, 6.2, 1.6, -0.08, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = accent;
    ctx2.beginPath();
    ctx2.moveTo(-13, -6.2);
    ctx2.quadraticCurveTo(1, -7.6, 13, -6.0);
    ctx2.lineTo(13, -3.0);
    ctx2.quadraticCurveTo(1, -4.4, -13, -3.2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(255,255,255,0.3)";
    ctx2.fillRect(-12, -6.1, 24, 0.9);
    ctx2.fillStyle = "rgba(11,13,20,0.18)";
    ctx2.fillRect(-12, -3.4, 24, 1.2);
  } else if (perk === "tank") {
    ctx2.fillStyle = "#8596ab";
    ctx2.beginPath();
    ctx2.ellipse(0.5, -8.2, 12, 5.8, -0.06, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "#323e4f";
    ctx2.fillRect(-13, 4.8, 26, 8);
    ctx2.fillStyle = "rgba(15,23,42,0.28)";
    ctx2.fillRect(-13, -13, 6.0, 26);
    ctx2.fillStyle = "rgba(255,255,255,0.34)";
    ctx2.beginPath();
    ctx2.ellipse(2.0, -9.0, 5.2, 1.5, -0.08, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "#9fb0c4";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.45;
    ctx2.beginPath();
    ctx2.moveTo(-2.5, -11.5);
    ctx2.lineTo(4.2, -11.5);
    ctx2.lineTo(5.6, -5.2);
    ctx2.lineTo(0.8, -5.2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
  } else if (perk === "assassin") {
    ctx2.fillStyle = "#2b2f48";
    ctx2.beginPath();
    ctx2.ellipse(-0.5, -8.8, 10.5, 4.2, -0.08, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "#080911";
    _chibiRR(ctx2, -5.5, -5.5, 18.5, 10.5, 4);
    ctx2.fill();
    ctx2.fillStyle = "#25293e";
    ctx2.beginPath();
    ctx2.moveTo(-12, 3.4);
    ctx2.lineTo(3.8, 1.8);
    ctx2.lineTo(12, 3.4);
    ctx2.lineTo(12, 12);
    ctx2.lineTo(-12, 12);
    ctx2.closePath();
    ctx2.fill();
    ctx2.strokeStyle = accent;
    ctx2.lineWidth = 1.4;
    ctx2.beginPath();
    ctx2.moveTo(-11, 3.7);
    ctx2.lineTo(3.8, 2.2);
    ctx2.lineTo(11.5, 3.7);
    ctx2.stroke();
  } else if (perk === "ninja") {
    ctx2.fillStyle = "#3a3c5c";
    ctx2.beginPath();
    ctx2.ellipse(0.5, -8.8, 10.5, 4.2, -0.08, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "#141526";
    ctx2.fillRect(-13, -12, 6.2, 24);
    ctx2.fillStyle = accent;
    ctx2.beginPath();
    ctx2.moveTo(-12, -7.0);
    ctx2.quadraticCurveTo(1.5, -8.4, 12, -6.6);
    ctx2.lineTo(12, -3.2);
    ctx2.quadraticCurveTo(1.5, -4.6, -12, -3.4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(255,255,255,0.28)";
    ctx2.beginPath();
    ctx2.moveTo(-12, -6.6);
    ctx2.quadraticCurveTo(1.5, -7.9, 12, -6.2);
    ctx2.lineTo(12, -5.3);
    ctx2.quadraticCurveTo(1.5, -6.8, -12, -5.7);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = skinColor;
    _chibiRR(ctx2, -3.6, -3.6, 14.8, 7.6, 2.8);
    ctx2.fill();
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.45;
    _chibiRR(ctx2, -3.6, -3.6, 14.8, 7.6, 2.8);
    ctx2.stroke();
    ctx2.fillStyle = "#1b1d30";
    ctx2.beginPath();
    ctx2.moveTo(-12, 2.4);
    ctx2.quadraticCurveTo(-2, 3.8, 3.8, 2.0);
    ctx2.quadraticCurveTo(8.5, 3.6, 12, 2.2);
    ctx2.lineTo(12, 12);
    ctx2.lineTo(-12, 12);
    ctx2.closePath();
    ctx2.fill();
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.55;
    ctx2.beginPath();
    ctx2.moveTo(-12, 2.4);
    ctx2.quadraticCurveTo(-2, 3.8, 3.8, 2.0);
    ctx2.quadraticCurveTo(8.5, 3.6, 12, 2.2);
    ctx2.stroke();
  } else if (perk === "acrobat") {
    ctx2.fillStyle = "#10b981";
    ctx2.beginPath();
    ctx2.moveTo(-13, -6.6);
    ctx2.quadraticCurveTo(1, -7.8, 13, -6.4);
    ctx2.lineTo(13, -3.4);
    ctx2.quadraticCurveTo(1, -4.6, -13, -3.6);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(255,255,255,0.3)";
    ctx2.fillRect(-12, -6.4, 24, 0.9);
  } else if (perk === "scavenger") {
    ctx2.fillStyle = "#92400e";
    ctx2.fillRect(-13, -12, 26, 6.6);
    ctx2.fillStyle = "#d97706";
    ctx2.beginPath();
    ctx2.ellipse(0, -8.8, 7.2, 1.8, -0.1, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "#5c2708";
    ctx2.beginPath();
    ctx2.moveTo(-13, -7.2);
    ctx2.quadraticCurveTo(1, -8.4, 13, -7.0);
    ctx2.lineTo(13, -3.8);
    ctx2.quadraticCurveTo(1, -5.0, -13, -4.0);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(255,255,255,0.18)";
    ctx2.beginPath();
    ctx2.moveTo(-12, -7.0);
    ctx2.quadraticCurveTo(1, -8.1, 12, -6.8);
    ctx2.lineTo(12, -6.0);
    ctx2.quadraticCurveTo(1, -7.2, -12, -6.2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(11,13,20,0.2)";
    ctx2.fillRect(-12, -4.2, 24, 1.1);
  } else if (perk === "sprinter") {
    ctx2.fillStyle = "#0284c7";
    ctx2.fillRect(-13, -12, 26, 6.4);
    ctx2.fillStyle = "#38bdf8";
    ctx2.beginPath();
    ctx2.ellipse(0, -8.6, 7.5, 1.8, -0.1, 0, Math.PI * 2);
    ctx2.fill();
  } else if (perk === "vampire") {
    ctx2.fillStyle = "#181326";
    ctx2.beginPath();
    ctx2.moveTo(-13, -12);
    ctx2.lineTo(13, -12);
    ctx2.lineTo(13, -4.4);
    ctx2.lineTo(4.6, -6.0);
    ctx2.lineTo(1.8, -2.0);
    ctx2.lineTo(-2.4, -6.0);
    ctx2.lineTo(-13, -3.4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(167,139,250,0.22)";
    ctx2.beginPath();
    ctx2.ellipse(-1, -8.5, 6.5, 1.8, -0.12, 0, Math.PI * 2);
    ctx2.fill();
  } else if (perk === "martial_artist") {
    ctx2.fillStyle = "#181824";
    ctx2.fillRect(-13, -12, 26, 6.4);
    ctx2.fillStyle = "rgba(255,255,255,0.14)";
    ctx2.beginPath();
    ctx2.ellipse(0, -8.8, 6.5, 1.5, -0.1, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "#dc2626";
    ctx2.beginPath();
    ctx2.moveTo(-13, -6.4);
    ctx2.quadraticCurveTo(1, -7.6, 13, -6.2);
    ctx2.lineTo(13, -3.2);
    ctx2.quadraticCurveTo(1, -4.4, -13, -3.4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(255,255,255,0.28)";
    ctx2.fillRect(-12, -6.2, 24, 0.9);
  } else if (perk === "demolition") {
    ctx2.fillStyle = "#334155";
    ctx2.fillRect(-13, -12, 26, 8.6);
    ctx2.fillStyle = "#64748b";
    ctx2.beginPath();
    ctx2.ellipse(0, -8.8, 7.5, 2.0, -0.1, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "#f59e0b";
    ctx2.fillRect(-13, -4.6, 26, 2.0);
    ctx2.fillStyle = "rgba(11,13,20,0.22)";
    ctx2.fillRect(-13, -2.6, 26, 1.2);
  }
  ctx2.restore();

  // Crisp outer head stroke
  ctx2.strokeStyle = outlineC;
  ctx2.lineWidth = lw;
  _chibiRR(ctx2, -hw * 0.5, -hh * 0.5, hw, hh, rad);
  ctx2.stroke();

  // Exterior headgear & face features (shifted with faceShift)
  ctx2.save();
  ctx2.translate(fs, 0);

  if (perk === "tank") {
    // Chin guard + side ear-pod + angular V-visor housing
    ctx2.fillStyle = "#475569";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath();
    ctx2.moveTo(1.2, 5.8);
    ctx2.lineTo(6.6, 5.8);
    ctx2.lineTo(5.8, 10.6);
    ctx2.lineTo(1.8, 10.6);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#64748b";
    ctx2.lineWidth = 1.75;
    _chibiRR(ctx2, -12.6, -2.6, 5.2, 8.2, 2.4);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#334155";
    _chibiRR(ctx2, -11.4, -0.8, 2.6, 4.6, 1.2);
    ctx2.fill();
    ctx2.fillStyle = "#0b1220";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.75;
    ctx2.beginPath();
    ctx2.moveTo(-3.6, -3.4);
    ctx2.lineTo(4.0, -1.6);
    ctx2.lineTo(11.4, -3.5);
    ctx2.lineTo(10.8, 3.2);
    ctx2.lineTo(4.0, 5.0);
    ctx2.lineTo(-2.8, 2.9);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
  } else if (perk === "assassin") {
    ctx2.fillStyle = "#1b1e33";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.75;
    ctx2.beginPath();
    ctx2.moveTo(-11.4, -3.2);
    ctx2.quadraticCurveTo(-13.8, -11.0, -2.5, -11.2);
    ctx2.lineTo(10.8, -9.2);
    ctx2.lineTo(10.5, -5.0);
    ctx2.quadraticCurveTo(0.5, -7.8, -11.4, -3.2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
  } else if (perk === "acrobat") {
    ctx2.fillStyle = "#ff2e88";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath();
    ctx2.moveTo(-10.5, -6.2);
    ctx2.quadraticCurveTo(-2, -13.8, 10.2, -6.4);
    ctx2.quadraticCurveTo(1, -8.2, -10.5, -6.2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "rgba(255,255,255,0.32)";
    ctx2.beginPath();
    ctx2.ellipse(0, -9.8, 4.8, 1.2, -0.1, 0, Math.PI * 2);
    ctx2.fill();
  } else if (perk === "scavenger") {
    for (const [gx, gr] of [[0.5, 3.7], [7.8, 3.5]]) {
      ctx2.fillStyle = "#d97706";
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.55;
      ctx2.beginPath();
      ctx2.arc(gx, -5.9, gr, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.stroke();
      ctx2.fillStyle = "#fde047";
      ctx2.beginPath();
      ctx2.arc(gx, -5.9, gr - 1.3, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = "#ffffff";
      ctx2.beginPath();
      ctx2.arc(gx + 0.7, -6.6, 1.0, 0, Math.PI * 2);
      ctx2.fill();
    }
  } else if (perk === "sprinter") {
    ctx2.fillStyle = "#0e7490";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.75;
    ctx2.beginPath();
    ctx2.moveTo(-11.2, -4.8);
    ctx2.lineTo(-16.2, -8.8);
    ctx2.quadraticCurveTo(-8.5, -13.8, 2.5, -13.2);
    ctx2.quadraticCurveTo(9.8, -12.4, 11.4, -5.4);
    ctx2.quadraticCurveTo(0, -7.2, -11.2, -4.8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = accent;
    ctx2.beginPath();
    ctx2.moveTo(-13.4, -8.4);
    ctx2.quadraticCurveTo(-5, -11.8, 6.2, -10.8);
    ctx2.lineTo(5.6, -9.2);
    ctx2.quadraticCurveTo(-4.8, -10.0, -12.2, -7.2);
    ctx2.closePath();
    ctx2.fill();
  } else if (perk === "martial_artist") {
    ctx2.strokeStyle = "#dc2626";
    ctx2.lineWidth = 1.25;
    ctx2.beginPath();
    ctx2.moveTo(-5.8, 2.5);
    ctx2.lineTo(-3.4, 4.9);
    ctx2.moveTo(-3.4, 2.5);
    ctx2.lineTo(-5.8, 4.9);
    ctx2.stroke();
  } else if (perk === "demolition") {
    ctx2.fillStyle = "#f59e0b";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.55;
    _chibiRR(ctx2, -3.5, -9.8, 16.0, 5.2, 2.2);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#fef08a";
    ctx2.fillRect(-1.5, -8.8, 11.2, 1.5);
    ctx2.fillStyle = "#ffffff";
    ctx2.fillRect(0.5, -8.6, 5.0, 0.9);
  } else if (perk === "ninja") {
    ctx2.fillStyle = "#cbd5e1";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.35;
    _chibiRR(ctx2, -1.8, -7.0, 9.8, 3.2, 1.1);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#ffffff";
    ctx2.fillRect(-0.4, -6.3, 4.4, 0.9);
  }

  // Eyes / Visors (alive vs dead)
  if (dead) {
    if (perk === "tank") {
      ctx2.fillStyle = "#1e293b";
      ctx2.beginPath();
      ctx2.moveTo(-2.3, -1.9);
      ctx2.lineTo(4.0, -0.3);
      ctx2.lineTo(10.1, -2.0);
      ctx2.lineTo(9.5, 2.2);
      ctx2.lineTo(4.0, 3.7);
      ctx2.lineTo(-1.6, 1.8);
      ctx2.closePath();
      ctx2.fill();
      ctx2.strokeStyle = "#64748b";
      ctx2.lineWidth = 1.2;
      ctx2.beginPath();
      ctx2.moveTo(2.4, -0.4);
      ctx2.lineTo(5.4, 2.4);
      ctx2.moveTo(5.4, -0.4);
      ctx2.lineTo(2.4, 2.4);
      ctx2.stroke();
    } else if (perk === "sprinter") {
      ctx2.fillStyle = "#0f172a";
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.55;
      ctx2.beginPath();
      ctx2.moveTo(-3.6, -2.5);
      ctx2.lineTo(12.2, -3.0);
      ctx2.lineTo(11.4, 3.3);
      ctx2.lineTo(-1.8, 2.9);
      ctx2.closePath();
      ctx2.fill();
      ctx2.stroke();
      ctx2.strokeStyle = "#94a3b8";
      ctx2.lineWidth = 1.2;
      ctx2.beginPath();
      ctx2.moveTo(0.2, -1.2);
      ctx2.lineTo(2.8, 1.4);
      ctx2.moveTo(2.8, -1.2);
      ctx2.lineTo(0.2, 1.4);
      ctx2.moveTo(6.2, -1.2);
      ctx2.lineTo(8.8, 1.4);
      ctx2.moveTo(8.8, -1.2);
      ctx2.lineTo(6.2, 1.4);
      ctx2.stroke();
    } else {
      ctx2.strokeStyle = perk === "assassin" ? accent : "#0d0f17";
      ctx2.lineWidth = 1.7;
      ctx2.beginPath();
      ctx2.moveTo(-0.8, -0.4);
      ctx2.lineTo(2.6, 3);
      ctx2.moveTo(2.6, -0.4);
      ctx2.lineTo(-0.8, 3);
      ctx2.moveTo(5.6, -0.4);
      ctx2.lineTo(9, 3);
      ctx2.moveTo(9, -0.4);
      ctx2.lineTo(5.6, 3);
      ctx2.stroke();
    }
  } else if (perk === "tank") {
    ctx2.fillStyle = accent;
    ctx2.beginPath();
    ctx2.moveTo(-2.3, -1.9);
    ctx2.lineTo(4.0, -0.3);
    ctx2.lineTo(10.1, -2.0);
    ctx2.lineTo(9.5, 2.2);
    ctx2.lineTo(4.0, 3.7);
    ctx2.lineTo(-1.6, 1.8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(255,255,255,0.68)";
    ctx2.beginPath();
    ctx2.moveTo(-0.5, -1.1);
    ctx2.lineTo(2.4, -0.4);
    ctx2.lineTo(0.8, 2.4);
    ctx2.lineTo(-1.1, 1.4);
    ctx2.closePath();
    ctx2.fill();
  } else if (perk === "assassin") {
    ctx2.fillStyle = accent;
    ctx2.beginPath();
    ctx2.moveTo(-2.0, -1.5);
    ctx2.lineTo(2.9, 0.0);
    ctx2.lineTo(2.1, 1.8);
    ctx2.lineTo(-1.6, 1.0);
    ctx2.closePath();
    ctx2.fill();
    ctx2.beginPath();
    ctx2.moveTo(5.6, 0.0);
    ctx2.lineTo(10.0, -1.5);
    ctx2.lineTo(9.4, 1.0);
    ctx2.lineTo(6.2, 1.8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "#ffe4e6";
    ctx2.fillRect(-0.6, -0.3, 1.8, 0.8);
    ctx2.fillRect(6.8, -0.3, 1.8, 0.8);
  } else if (perk === "sprinter") {
    ctx2.fillStyle = "#0f172a";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath();
    ctx2.moveTo(-3.6, -2.5);
    ctx2.lineTo(12.2, -3.0);
    ctx2.lineTo(11.4, 3.3);
    ctx2.lineTo(-1.8, 2.9);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = accent;
    ctx2.fillRect(-1.6, -1.4, 11.8, 1.8);
    ctx2.fillStyle = "#ffffff";
    ctx2.fillRect(2.5, -1.2, 5.2, 0.95);
  } else if (perk === "ninja") {
    if (!blink) {
      for (const ex of [0.8, 7.2]) {
        ctx2.fillStyle = "#0d0f17";
        _chibiRR(ctx2, ex - 1.9, -1.8, 3.8, 4.4, 1.5);
        ctx2.fill();
        ctx2.fillStyle = "#ffffff";
        ctx2.beginPath();
        ctx2.arc(ex + 0.3, -0.3, 0.95, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.7;
      ctx2.beginPath();
      ctx2.moveTo(-2.4, -2.9);
      ctx2.lineTo(3.2, -1.3);
      ctx2.moveTo(10.0, -2.9);
      ctx2.lineTo(5.2, -1.3);
      ctx2.stroke();
    } else {
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.7;
      ctx2.beginPath();
      ctx2.moveTo(-1.2, 0.5);
      ctx2.lineTo(2.4, 0.5);
      ctx2.moveTo(5.6, 0.5);
      ctx2.lineTo(9.0, 0.5);
      ctx2.stroke();
    }
  } else if (perk === "vampire") {
    if (!blink) {
      for (const [ex, ew] of [[1.0, 4.1], [7.5, 3.9]]) {
        ctx2.fillStyle = "#0d0f17";
        _chibiRR(ctx2, ex - ew / 2, -1.2, ew, 5.4, 1.7);
        ctx2.fill();
        ctx2.fillStyle = "#ef4444";
        ctx2.beginPath();
        ctx2.arc(ex + 0.2, 1.6, 1.5, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.fillStyle = "#ffffff";
        ctx2.beginPath();
        ctx2.arc(ex - 0.5, 0.1, 0.9, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.5;
      ctx2.beginPath();
      ctx2.moveTo(-2.0, -2.4);
      ctx2.lineTo(3.4, -1.2);
      ctx2.moveTo(10.2, -2.4);
      ctx2.lineTo(5.0, -1.2);
      ctx2.stroke();
    } else {
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.7;
      ctx2.beginPath();
      ctx2.moveTo(-1, 1.4);
      ctx2.lineTo(3, 1.4);
      ctx2.moveTo(5.6, 1.4);
      ctx2.lineTo(9.4, 1.4);
      ctx2.stroke();
    }
    ctx2.strokeStyle = "#3b1026";
    ctx2.lineWidth = 1.1;
    ctx2.beginPath();
    ctx2.moveTo(1.2, 6.2);
    ctx2.lineTo(6.8, 6.2);
    ctx2.stroke();
    ctx2.fillStyle = "#ffffff";
    ctx2.beginPath();
    ctx2.moveTo(1.8, 6.2);
    ctx2.lineTo(2.4, 8.2);
    ctx2.lineTo(3.1, 6.2);
    ctx2.moveTo(5, 6.2);
    ctx2.lineTo(5.6, 8.2);
    ctx2.lineTo(6.2, 6.2);
    ctx2.fill();
  } else {
    if (!blink) {
      for (const ex of [0.9, 7.4]) {
        ctx2.fillStyle = "#0d0f17";
        _chibiRR(ctx2, ex - 2.1, -1.2, 4.2, 5.4, 1.7);
        ctx2.fill();
        ctx2.fillStyle = "#ffffff";
        ctx2.beginPath();
        ctx2.arc(ex + 0.4, 0.25, 1.0, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.strokeStyle = "#0d0f17";
      ctx2.lineWidth = 1.7;
      ctx2.beginPath();
      ctx2.moveTo(-2.1, -2.4);
      ctx2.lineTo(3.4, -1.2);
      ctx2.moveTo(10.3, -2.4);
      ctx2.lineTo(5.0, -1.2);
      ctx2.stroke();
    } else {
      ctx2.strokeStyle = "#0d0f17";
      ctx2.lineWidth = 1.7;
      ctx2.beginPath();
      ctx2.moveTo(-0.8, 1.5);
      ctx2.lineTo(2.8, 1.5);
      ctx2.moveTo(5.6, 1.5);
      ctx2.lineTo(9.2, 1.5);
      ctx2.stroke();
    }
  }
  ctx2.restore();
  ctx2.restore();
}
function drawCharacterHeadPortrait(ctx2, f, now, radius) {
  const perk = f && f.perk || "none";
  const palette = getCharacterPalette(perk);
  const drawColor = f && f.color || (typeof PLAYER_BODY_COLOR !== "undefined" ? PLAYER_BODY_COLOR : "#ed4245");
  const isClassic = perk === "none";
  const isTeamMode = !!(f && f.team);
  const skinColor = palette.skin;
  const skinShade = palette.skinShade || (typeof darkenColor === "function" ? darkenColor(skinColor, 0.88) : "#dfb197");
  const accent = isClassic || isTeamMode ? drawColor : palette.accent || drawColor;
  const hasHat = !!(f && f.hat && f.hat !== "none");
  const pScale = (radius * (hasHat ? 1.05 : 1.18)) / 14;
  ctx2.save();
  ctx2.beginPath();
  ctx2.arc(0, 0, Math.max(2, radius), 0, Math.PI * 2);
  ctx2.clip();
  ctx2.translate(0, hasHat ? radius * 0.22 : radius * 0.08);
  ctx2.scale(pScale, pScale);
  _renderCharacterHead(ctx2, f || {}, now, {
    headW: 23,
    headH: 20,
    perk,
    outlineC: "#0d0f17",
    skinColor,
    skinShade,
    accent,
    drawColor,
    blink: false,
    faceShift: 0
  });
  ctx2.restore();
}
const _blendCache = new Map();
function _blendHex(c1, c2, t) {
  if (!c1 || typeof c1 !== "string" || c1[0] !== "#") return c2;
  const key = c1 + "|" + c2 + "|" + t;
  const hit = _blendCache.get(key);
  if (hit) return hit;
  const p = (h) => {
    const s = h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1, 7);
    const n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const a = p(c1), b = p(c2);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  const out = `rgb(${r},${g},${bl})`;
  if (_blendCache.size < 400) _blendCache.set(key, out);
  return out;
}
function drawPremiumCharacterBody(ctx2, f, now, x, y, overrideColor) {
  const animStates = typeof playerAnimationStates !== "undefined" ? playerAnimationStates : window.playerAnimationStates = window.playerAnimationStates || /* @__PURE__ */ new Map();
  let pState = animStates.get(f.id);
  if (!pState) {
    pState = { lastTime: Date.now() };
    animStates.set(f.id, pState);
  }
  const outlineC = "#0d0f17";
  const perk = f.perk || "none";
  const palette = getCharacterPalette(perk);
  const drawColor = overrideColor || f.color || (typeof PLAYER_BODY_COLOR !== "undefined" ? PLAYER_BODY_COLOR : "#ed4245");
  const isClassic = perk === "none";
  const isTeamMode = !!f.team;
  const isIceTint = !!f.ice;
  const isPoisonTint = !isIceTint && !!f.poison;
  const _tint = (col, iceT, poisT) => isIceTint ? _blendHex(col, "#bae6fd", iceT) : isPoisonTint ? _blendHex(col, "#bef264", poisT) : col;
  const skinColor = _tint(palette.skin, 0.70, 0.34);
  const skinShade = _tint(palette.skinShade || (typeof darkenColor === "function" ? darkenColor(palette.skin, 0.88) : "#dfb197"), 0.68, 0.34);
  const accent = _tint(isClassic || isTeamMode ? drawColor : palette.accent || drawColor, 0.58, 0.18);
  const accentLight = typeof shadeColor === "function" && accent[0] === "#" ? shadeColor(accent, 0.28) : accent;
  const accentDark = typeof shadeColor === "function" && accent[0] === "#" ? shadeColor(accent, -0.32) : "#1e2433";
  const vestColor = _tint(palette.vest || "#2b3142", 0.65, 0.16);
  const pantsColor = _tint(palette.pants || "#232838", 0.60, 0.12);
  const pantsBack = _tint(palette.pantsBack || "#171b26", 0.58, 0.12);
  const bootColor = _tint(palette.boot || "#202535", 0.58, 0.10);
  const bootSole = _tint(isClassic || isTeamMode ? drawColor : palette.bootSole || accent, 0.58, 0.15);
  const gloveColor = _tint(perk === "martial_artist" && f.weapon ? "#e2e8f0" : palette.glove || "#1a1f2d", 0.62, 0.15);
  const isShortSleeve = perk === "acrobat" || perk === "martial_artist" || perk === "sprinter";
  const isCrouching = !!f.isCrouching;
  const cO = 0;
  const facingLeft = Math.abs(f.angle || 0) > Math.PI / 2;
  const timeNow = Date.now();
  const dt = Math.min(0.1, (timeNow - (pState.lastTimePremium || timeNow)) / 1e3) || 0.016;
  pState.lastTimePremium = timeNow;
  if (pState.landingTimer === void 0) pState.landingTimer = 0;
  if (pState.lastGrounded === void 0) pState.lastGrounded = true;
  if (pState.airTime === void 0) pState.airTime = 0;
  if (!f.grounded) {
    pState.airTime += dt;
  }
  if (f.grounded && !pState.lastGrounded) {
    if (pState.airTime > 0.15) {
      pState.landingTimer = 10;
      if (typeof spawnParticles === "function") {
        const baseFloorY = f.targetY !== void 0 ? f.targetY : y;
        const bottomY = baseFloorY + (f.h || (f.jg ? 84 : 56));
        spawnParticles(x + 12, bottomY, "rgba(150, 150, 140, 0.7)", 1, "landing_dust");
      }
    }
    pState.airTime = 0;
  }
  pState.lastGrounded = !!f.grounded;
  if (f.grounded) pState.airTime = 0;
  if (pState.landingTimer > 0) {
    pState.landingTimer -= dt * 60;
    if (pState.landingTimer < 0) pState.landingTimer = 0;
  }
  const isLocomoting = f.anim === "walk" || !!f._isRunning && !f.onPlat;
  const pose = calculateCharacterPose(f, now, pState, cO, isLocomoting, isCrouching, perk);
  f._footFollow = pose.footFollow;
  const _swP = f._swordPose;
  const torsoPitch = _swP ? _swP.torsoPitch : (pose.torsoPitch + (f._meleeTorsoLean || 0));
  const hipY = pose.hipY, shoulderY = pose.shoulderY;
  const ALL_EMOTES = ["sit", "bow", "taunt", "dance", "flip", "wave", "flex", "laugh", "salute", "spin"];
  const canTrackAim = (!f._hideWeapon || f._allowHeadTrack) && f.angle !== void 0 && !ALL_EMOTES.includes(f.emote);
  const rawAimSin = canTrackAim ? Math.sin(f.angle) : 0;
  const targetHeadAim = rawAimSin < 0 ? rawAimSin * 0.34 : rawAimSin * 0.28;
  if (pState.headAim === void 0) pState.headAim = targetHeadAim;
  pState.headAim += (targetHeadAim - pState.headAim) * (1 - Math.exp(-14 * dt));
  const headPitch = pose.headPitch + pState.headAim + (_swP ? _swP.headPitch : 0);
  const isFiringNow = f.lastFireTime && now - f.lastFireTime < 180;
  f._weaponBobY = isFiringNow ? 0 : Math.max(-1.8, Math.min(1.8, (shoulderY - (isCrouching ? 1.5 : -10.2)) * 0.45));
  const _shFaceSign = facingLeft ? -1 : 1;
  const _shLeanX = _shFaceSign * Math.sin(torsoPitch || 0) * Math.max(8, (hipY - shoulderY) * 0.72);
  f._animShoulder = { y: shoulderY - (f._weaponBobY || 0) + 1.0, leanX: _shLeanX };
  let lFootX = pose.lFootX, lFootY = pose.lFootY, lKnee = pose.lKnee;
  let rFootX = pose.rFootX, rFootY = pose.rFootY, rKnee = pose.rKnee;
  let bShX = pose.bShX, bShY = pose.bShY, bElbX = pose.bElbX, bElbY = pose.bElbY, bHandX = pose.bHandX, bHandY = pose.bHandY;
  const fShX = pose.fShX, fShY = pose.fShY, fElbX = pose.fElbX, fElbY = pose.fElbY, fHandX = pose.fHandX, fHandY = pose.fHandY;
  // Full-body warrior sword/knife/MA stance: wide planted lunge legs (only when standing!) + counterweight/combat back arm!
  if (_swP && (_swP.blend > 0.01 || _swP.backArmOnly || _swP.maGuard)) {
    const bl = _swP.backArmOnly ? 0.9 : _swP.blend;
    const floorY = 29 - (_swP.hipDrop || 0);
    if (!_swP.backArmOnly && f.grounded && !isCrouching && (pState.moveSpeed || 0) < 28) {
      const tFrontX = _swP.frontFootX;
      const tBackX = _swP.backFootX;
      lFootX = lFootX + (tFrontX - lFootX) * bl;
      lFootY = lFootY + (floorY - lFootY) * bl;
      rFootX = rFootX + (tBackX - rFootX) * bl;
      rFootY = rFootY + (floorY - rFootY) * bl;
      lKnee = {
        x: lKnee.x + (((-1.5 + tFrontX) * 0.5 + 3.2) - lKnee.x) * bl,
        y: lKnee.y + (((hipY + floorY) * 0.5 - 1.5) - lKnee.y) * bl
      };
      rKnee = {
        x: rKnee.x + (((1.5 + tBackX) * 0.5 + 1.5) - rKnee.x) * bl,
        y: rKnee.y + (((hipY + floorY) * 0.5 - 1.0) - rKnee.y) * bl
      };
    }
    // Counterweight / combat back arm (supports exactBackHand for two-handed Javelin & aimPitch rotation for Martial Artist!)
    if (_swP.exactBackHand) {
      let tBHX = _swP.exactBackHandX;
      let tBHY = _swP.exactBackHandY;
      const dxB = tBHX - bShX, dyB = tBHY - bShY;
      const distB = Math.hypot(dxB, dyB) || 0.1;
      const maxReachB = 19.0;
      if (distB > maxReachB) {
        tBHX = bShX + (dxB / distB) * maxReachB;
        tBHY = bShY + (dyB / distB) * maxReachB;
      }
      const cdx = tBHX - bShX, cdy = tBHY - bShY;
      const cdist = Math.hypot(cdx, cdy) || 0.1;
      const bnx = -cdy / cdist, bny = cdx / cdist;
      const hSqB = 9.5 * 9.5 - (cdist * 0.5) * (cdist * 0.5);
      const offB = hSqB > 0 ? Math.min(Math.sqrt(hSqB), cdist * 0.65) : 0;
      bHandX = tBHX;
      bHandY = tBHY;
      bElbX = (bShX + tBHX) * 0.5 + bnx * offB * 0.72;
      bElbY = (bShY + tBHY) * 0.5 + bny * offB * 0.72;
    } else {
      let tBHX = _swP.backHandX;
      let tBHY = shoulderY + _swP.backHandY;
      if (_swP.aimPitch) {
        const ca = Math.cos(_swP.aimPitch), sa = Math.sin(_swP.aimPitch);
        const rx = tBHX - bShX, ry = tBHY - bShY;
        tBHX = bShX + rx * ca - ry * sa;
        tBHY = bShY + rx * sa + ry * ca;
      }
      const dxB = tBHX - bShX, dyB = tBHY - bShY;
      const distB = Math.hypot(dxB, dyB) || 0.1;
      const maxReachB = 19.0;
      if (distB > maxReachB) {
        tBHX = bShX + (dxB / distB) * maxReachB;
        tBHY = bShY + (dyB / distB) * maxReachB;
      }
      const cdx = tBHX - bShX, cdy = tBHY - bShY;
      const cdist = Math.hypot(cdx, cdy) || 0.1;
      let bnx = -cdy / cdist, bny = cdx / cdist;
      if (bny < 0) { bnx = -bnx; bny = -bny; }
      const hSqB = 9.5 * 9.5 - (cdist * 0.5) * (cdist * 0.5);
      const offB = hSqB > 0 ? Math.min(Math.sqrt(hSqB), cdist * 0.65) : 0;
      const tBEX = (bShX + tBHX) * 0.5 + bnx * offB * 0.58;
      const tBEY = (bShY + tBHY) * 0.5 + bny * offB * 0.58;
      const armBl = _swP.maGuard ? 1.0 : bl;
      bHandX = bHandX + (tBHX - bHandX) * armBl;
      bHandY = bHandY + (tBHY - bHandY) * armBl;
      bElbX = bElbX + (tBEX - bElbX) * armBl;
      bElbY = bElbY + (tBEY - bElbY) * armBl;
    }
  }
  const blink = (now * 1e-3 + (f.id ? String(f.id).length * 0.7 : 0)) % 3.8 > 3.66;
  const isHeavy = perk === "tank" || perk === "demolition";
  function drawChibiLimb(x1, y1, mx, my, x2, y2, w, lowerCol, upperCol) {
    ctx2.save();
    ctx2.lineCap = "round";
    ctx2.lineJoin = "round";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = w + 2.8;
    ctx2.beginPath();
    ctx2.moveTo(x1, y1);
    ctx2.lineTo(mx, my);
    ctx2.lineTo(x2, y2);
    ctx2.stroke();
    ctx2.strokeStyle = lowerCol;
    ctx2.lineWidth = w;
    ctx2.beginPath();
    ctx2.moveTo(mx, my);
    ctx2.lineTo(x2, y2);
    ctx2.stroke();
    ctx2.strokeStyle = upperCol || lowerCol;
    ctx2.lineWidth = w;
    ctx2.beginPath();
    ctx2.moveTo(x1, y1);
    ctx2.lineTo(mx, my);
    ctx2.stroke();
    ctx2.restore();
  }
  function drawChibiBoot(fx, fy, kx, ky, col, soleCol) {
    // Bot bilek (fx, fy-2) etrafında döner ve baldırın açısını takip eder.
    const shin = Math.atan2(kx - fx, Math.max(0.001, fy - 2 - ky));
    // Yere yakınlık: 1 = basıyor (düz), 0 = havada (baldıra bağlı).
    const contact = f.grounded ? Math.max(0, Math.min(1, (fy - 24.5) / 3)) : 0;
    let rot = Math.max(-0.45, Math.min(1.25, shin * 0.9)) * (1 - contact);
    if (f._footFollow && f.grounded) rot = Math.max(-0.9, Math.min(2.2, shin));
    else if (f.isCrouching && f.grounded && fx < -3) rot = Math.max(rot, Math.min(0.58, (-fx - 3) * 0.085));
    if (f.emote === "sit") rot = -0.5 * Math.max(0, Math.min(1, (27 - fy) / 6));
    const bw = isHeavy ? 11.2 : 10;
    const sole = 2.9;
    const toe = -3.8 + bw;
    ctx2.save();
    ctx2.translate(fx, fy - 2);
    ctx2.rotate(rot);
    ctx2.lineJoin = "round";
    ctx2.fillStyle = col;
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath();
    ctx2.moveTo(-3, -3.6);
    ctx2.lineTo(2.4, -3.6);
    ctx2.quadraticCurveTo(2.8, -1.4, 4.2, -1);
    ctx2.quadraticCurveTo(toe, -0.4, toe, 1.4);
    ctx2.quadraticCurveTo(toe, sole, toe - 1.6, sole);
    ctx2.lineTo(-2.4, sole);
    ctx2.quadraticCurveTo(-3.9, sole, -3.9, 1.2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = soleCol;
    ctx2.fillRect(-3, sole - 1.6, bw - 1.8, 1.4);
    ctx2.restore();
  }
  const isHoldingWeapon = (!f._hideWeapon || !!f._isCatchingPickup) && !ALL_EMOTES.includes(f.emote);
  const hasTwoHanded = false;
  const hasIkOffHand = isHoldingWeapon && f.weapon && f.weapon.type !== "hammer" && typeof getWeaponGrip === "function" && !!getWeaponGrip(f.weapon).off;
  const backSleeveCol = typeof shadeColor === "function" ? shadeColor(vestColor, -0.24) : "#181c27";
  if (hasTwoHanded) {
    const recoil = (f._fireKick || 0) * -7;
    const armLen = 15 + recoil;
    const localAim = facingLeft ? Math.PI - (f.angle || 0) : f.angle || 0;
    const S_x = 4.5, S_y = shoulderY + 3;
    const isBow = f.weapon && f.weapon.type === "bow";
    const gripDist = isBow ? 12 - (f.bowCharge || 0) * 13 : armLen - 5;
    const G_x = gripDist * Math.cos(localAim);
    const G_y = gripDist * Math.sin(localAim) - 2 + cO;
    const E_x = (S_x + G_x) * 0.5 - (G_x < S_x ? 1.5 : 2);
    const E_y = (S_y + G_y) * 0.5 + 4.5;
    drawChibiLimb(S_x, S_y, E_x, E_y, G_x, G_y, 4.4, isShortSleeve ? skinShade : backSleeveCol, backSleeveCol);
    ctx2.fillStyle = gloveColor;
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.arc(G_x, G_y, 3, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.stroke();
  } else if (!hasIkOffHand) {
    drawChibiLimb(bShX, bShY, bElbX, bElbY, bHandX, bHandY, 4.4, isShortSleeve ? skinShade : backSleeveCol, backSleeveCol);
    if (!f.weapon && (f.jg || perk === "martial_artist")) {
      ctx2.fillStyle = gloveColor;
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.6;
      ctx2.beginPath();
      ctx2.arc(bHandX, bHandY, 3.5, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.stroke();
      ctx2.fillStyle = "rgba(255,255,255,0.22)";
      ctx2.beginPath();
      ctx2.arc(bHandX - 0.9, bHandY - 0.9, 1.0, 0, Math.PI * 2);
      ctx2.fill();
    } else if (typeof _drawGrippingHand === "function") {
      ctx2.save();
      ctx2.translate(bHandX, bHandY);
      ctx2.rotate(Math.atan2(bHandY - bElbY, bHandX - bElbX));
      _drawGrippingHand(ctx2, 0, 0, gloveColor, true);
      ctx2.restore();
    } else {
      ctx2.fillStyle = gloveColor;
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.5;
      ctx2.beginPath();
      ctx2.arc(bHandX, bHandY, 3, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.stroke();
    }
  }
  if (perk === "scavenger") {
    ctx2.save();
    ctx2.translate(0, (shoulderY + hipY) * 0.5);
    ctx2.rotate(torsoPitch);
    ctx2.translate(0, -(shoulderY + hipY) * 0.5);
    ctx2.fillStyle = "#5c4028";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.8;
    _chibiRR(ctx2, -14.5, shoulderY + 1, 8.5, 15.5, 3);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#7c5838";
    _chibiRR(ctx2, -14.8, shoulderY - 1.5, 9, 5.2, 2);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#d97706";
    ctx2.fillRect(-12, shoulderY + 4.5, 3.5, 2.2);
    ctx2.restore();
  } else if (perk === "vampire") {
    const sway = Math.sin(now * 6e-3) * 3.2;
    ctx2.save();
    ctx2.fillStyle = "#191322";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.8;
    ctx2.beginPath();
    ctx2.moveTo(-6, shoulderY - 3);
    ctx2.lineTo(-14, shoulderY - 5);
    ctx2.lineTo(-15 + sway * 0.6, hipY + 11);
    ctx2.lineTo(-7 + sway, hipY + 14);
    ctx2.lineTo(1, hipY + 4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#991b1b";
    ctx2.beginPath();
    ctx2.moveTo(-6, shoulderY);
    ctx2.lineTo(-11 + sway * 0.6, hipY + 11);
    ctx2.lineTo(-4 + sway * 0.8, hipY + 12);
    ctx2.lineTo(0, hipY + 3);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();
  }
  const legW = isHeavy ? 5.6 : 5;
  const backLeg = "right";
  if (backLeg === "left") {
    drawChibiLimb(-1.5, hipY, lKnee.x, lKnee.y, lFootX, lFootY - 2, legW, pantsBack, pantsBack);
    drawChibiBoot(lFootX, lFootY, lKnee.x, lKnee.y, typeof shadeColor === "function" ? shadeColor(bootColor, -0.25) : "#141824", accentDark);
  } else {
    drawChibiLimb(1.5, hipY, rKnee.x, rKnee.y, rFootX, rFootY - 2, legW, pantsBack, pantsBack);
    drawChibiBoot(rFootX, rFootY, rKnee.x, rKnee.y, typeof shadeColor === "function" ? shadeColor(bootColor, -0.25) : "#141824", accentDark);
  }
  if (backLeg === "left") {
    drawChibiLimb(1.5, hipY, rKnee.x, rKnee.y, rFootX, rFootY - 2, legW + 0.2, pantsColor, pantsColor);
    drawChibiBoot(rFootX, rFootY, rKnee.x, rKnee.y, bootColor, bootSole);
  } else {
    drawChibiLimb(-1.5, hipY, lKnee.x, lKnee.y, lFootX, lFootY - 2, legW + 0.2, pantsColor, pantsColor);
    drawChibiBoot(lFootX, lFootY, lKnee.x, lKnee.y, bootColor, bootSole);
  }
  ctx2.save();
  ctx2.translate(0, (shoulderY + hipY) * 0.5);
  ctx2.rotate(torsoPitch);
  ctx2.translate(0, -(shoulderY + hipY) * 0.5);
  const torsoW = isHeavy ? 19 : 16.5;
  const torsoH = Math.max(15, hipY - shoulderY + 1.5);
  const tx = -torsoW * 0.5;
  const ty = shoulderY - 0.5;
  if (!f._lobbyPreview && typeof document !== "undefined") {
    const _tCache = window._torsoSpriteCache || (window._torsoSpriteCache = new Map());
    const tHq = Math.round(torsoH);
    const hipRel = Math.round(hipY - ty);
    const tKey = `${perk}|${vestColor}|${accent}|${accentLight}|${outlineC}|${torsoW}|${tHq}|${hipRel}`;
    let tEntry = _tCache.get(tKey);
    if (!tEntry) {
      if (window._charProf) window._charProf.miss++;
      const spr = document.createElement("canvas");
      spr.width = 64;
      spr.height = 64;
      const g = spr.getContext("2d");
      g.save();
      g.scale(2, 2);
      g.translate(16, 8);
      const ltx = -torsoW * 0.5;
      const lty = 0;
      const lshY = 0.5;
      const lhipY = hipRel;
      g.fillStyle = vestColor;
      g.strokeStyle = outlineC;
      g.lineWidth = 2;
      _chibiRR(g, ltx, lty, torsoW, tHq, 4.8);
      g.fill();
      g.save();
      g.clip();
      if (perk === "none") {
        g.fillStyle = accent;
        _chibiRR(g, ltx + 2, lty + 2.2, torsoW - 3.6, tHq * 0.48, 2.2);
        g.fill();
        g.fillStyle = accentLight;
        g.fillRect(ltx + 3.2, lty + 3.2, torsoW - 6, 2);
      } else if (perk === "tank") {
        g.fillStyle = "#334155";
        g.fillRect(ltx, lty, 5.5, tHq);
        g.fillStyle = "#64748b";
        _chibiRR(g, ltx + 2.5, lty + 2, torsoW - 4.5, tHq * 0.52, 2.2);
        g.fill();
        g.fillStyle = "rgba(0, 229, 255, 0.35)";
        g.fillRect(ltx + 5.2, lty + 4.4, 8.8, 4.2);
        g.fillStyle = accent;
        g.fillRect(ltx + 6.2, lty + 5.4, 6.8, 2.2);
      } else if (perk === "assassin") {
        g.fillStyle = "#121420";
        g.fillRect(ltx, lty, 6, tHq);
        g.strokeStyle = accent;
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(ltx + 1, lty + 1);
        g.lineTo(ltx + torsoW - 1, lty + tHq - 4);
        g.stroke();
        g.fillStyle = "#e2e8f0";
        g.fillRect(0.5, lty + tHq * 0.36, 3.2, 3.2);
      } else if (perk === "acrobat") {
        g.fillStyle = "#d9a416";
        g.fillRect(ltx, lty, 5.5, tHq);
        g.fillStyle = "#10b981";
        g.fillRect(ltx + 5.5, lty, 4, tHq);
        g.fillStyle = "#ff2e88";
        g.fillRect(ltx, lty + tHq * 0.55, torsoW, 2.4);
      } else if (perk === "scavenger") {
        g.fillStyle = "#34495e";
        g.fillRect(ltx + 5.5, lty, 5.5, tHq);
        g.fillStyle = "#523b27";
        _chibiRR(g, ltx + 1.5, lty + 5.5, 4.8, 5.5, 1.2);
        g.fill();
        _chibiRR(g, ltx + torsoW - 6.3, lty + 5.5, 4.8, 5.5, 1.2);
        g.fill();
        g.fillStyle = accent;
        g.fillRect(ltx + 2.4, lty + 6.5, 3, 1.6);
        g.fillRect(ltx + torsoW - 5.4, lty + 6.5, 3, 1.6);
      } else if (perk === "sprinter") {
        g.fillStyle = "#be123c";
        g.fillRect(ltx, lty, 5.5, tHq);
        g.fillStyle = accent;
        g.beginPath();
        g.moveTo(ltx + 3, lty + 5);
        g.lineTo(ltx + torsoW - 2, lty + 2.5);
        g.lineTo(ltx + torsoW - 2, lty + 5.5);
        g.lineTo(ltx + 3, lty + 8);
        g.closePath();
        g.fill();
        g.fillStyle = "#ffffff";
        g.fillRect(ltx + 3, lty + 9.5, torsoW - 5, 1.8);
      } else if (perk === "vampire") {
        g.fillStyle = "#7f1d1d";
        g.beginPath();
        g.moveTo(-2.5, lty);
        g.lineTo(4.5, lty);
        g.lineTo(1.5, lty + 11);
        g.closePath();
        g.fill();
        g.fillStyle = "#facc15";
        g.fillRect(0.2, lty + 3.5, 2.2, 2.2);
        g.fillRect(0.2, lty + 8, 2.2, 2.2);
      } else if (perk === "martial_artist") {
        g.fillStyle = "#f1f5f9";
        g.beginPath();
        g.moveTo(-4, lty);
        g.lineTo(5, lty);
        g.lineTo(1, lty + 11);
        g.closePath();
        g.fill();
        g.strokeStyle = outlineC;
        g.lineWidth = 1.2;
        g.stroke();
      } else if (perk === "demolition") {
        g.fillStyle = "#27303f";
        g.fillRect(ltx, lty, 5.5, tHq);
        g.fillStyle = "#f59e0b";
        g.fillRect(ltx, lty + 6.5, torsoW, 4.6);
        g.fillStyle = "#111827";
        for (let sx = -10; sx < 14; sx += 5.5) {
          g.beginPath();
          g.moveTo(sx, lty + 11.1);
          g.lineTo(sx + 2.6, lty + 6.5);
          g.lineTo(sx + 5, lty + 6.5);
          g.lineTo(sx + 2.4, lty + 11.1);
          g.closePath();
          g.fill();
        }
      } else if (perk === "ninja") {
        g.fillStyle = "#0e0d22";
        g.fillRect(ltx, lty, 5.5, tHq);
        g.strokeStyle = "#334155";
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(ltx + torsoW - 1, lty + 1);
        g.lineTo(ltx + 1, lty + tHq - 4);
        g.stroke();
        g.fillStyle = accent;
        g.fillRect(ltx, lty + tHq - 4.8, torsoW, 3);
      }
      g.fillStyle = perk === "martial_artist" ? "#dc2626" : "#141722";
      g.fillRect(ltx, lhipY - 2.6, torsoW, 3.6);
      g.fillStyle = perk === "vampire" || perk === "scavenger" || perk === "demolition" ? "#f59e0b" : "#cbd5e1";
      _chibiRR(g, -1.5, lhipY - 2.4, 4.4, 3.2, 0.8);
      g.fill();
      g.restore();
      g.strokeStyle = outlineC;
      g.lineWidth = 2;
      _chibiRR(g, ltx, lty, torsoW, tHq, 4.8);
      g.stroke();
      if (perk === "assassin") {
        g.fillStyle = "#25283d";
        g.strokeStyle = outlineC;
        g.lineWidth = 1.6;
        _chibiRR(g, -8.5, lshY - 2.8, 17, 4.5, 2);
        g.fill();
        g.stroke();
      }
      g.restore();
      tEntry = { canvas: spr, bmp: null };
      if (typeof createImageBitmap === "function") {
        createImageBitmap(spr).then((b) => { tEntry.bmp = b; }).catch(() => {});
      }
      if (_tCache.size > 300) {
        for (const v of _tCache.values()) {
          if (v && v.bmp && v.bmp.close) v.bmp.close();
        }
        _tCache.clear();
      }
      _tCache.set(tKey, tEntry);
    }
    ctx2.drawImage(tEntry.bmp || tEntry.canvas, -16, ty - 8, 32, 32);
  } else {
    ctx2.fillStyle = vestColor;
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 2;
    _chibiRR(ctx2, tx, ty, torsoW, torsoH, 4.8);
    ctx2.fill();
    ctx2.save();
    ctx2.clip();
    if (perk === "none") {
      ctx2.fillStyle = accent;
      _chibiRR(ctx2, tx + 2, ty + 2.2, torsoW - 3.6, torsoH * 0.48, 2.2);
      ctx2.fill();
      ctx2.fillStyle = accentLight;
      ctx2.fillRect(tx + 3.2, ty + 3.2, torsoW - 6, 2);
    } else if (perk === "tank") {
      ctx2.fillStyle = "#334155";
      ctx2.fillRect(tx, ty, 5.5, torsoH);
      ctx2.fillStyle = "#64748b";
      _chibiRR(ctx2, tx + 2.5, ty + 2, torsoW - 4.5, torsoH * 0.52, 2.2);
      ctx2.fill();
      ctx2.fillStyle = "rgba(0, 229, 255, 0.35)";
      ctx2.fillRect(tx + 5.2, ty + 4.4, 8.8, 4.2);
      ctx2.fillStyle = accent;
      ctx2.fillRect(tx + 6.2, ty + 5.4, 6.8, 2.2);
    } else if (perk === "assassin") {
      ctx2.fillStyle = "#121420";
      ctx2.fillRect(tx, ty, 6, torsoH);
      ctx2.strokeStyle = accent;
      ctx2.lineWidth = 3.2;
      ctx2.beginPath();
      ctx2.moveTo(tx + 1, ty + 1);
      ctx2.lineTo(tx + torsoW - 1, ty + torsoH - 4);
      ctx2.stroke();
      ctx2.fillStyle = "#e2e8f0";
      ctx2.fillRect(0.5, ty + torsoH * 0.36, 3.2, 3.2);
    } else if (perk === "acrobat") {
      ctx2.fillStyle = "#d9a416";
      ctx2.fillRect(tx, ty, 5.5, torsoH);
      ctx2.fillStyle = "#10b981";
      ctx2.fillRect(tx + 5.5, ty, 4, torsoH);
      ctx2.fillStyle = "#ff2e88";
      ctx2.fillRect(tx, ty + torsoH * 0.55, torsoW, 2.4);
    } else if (perk === "scavenger") {
      ctx2.fillStyle = "#34495e";
      ctx2.fillRect(tx + 5.5, ty, 5.5, torsoH);
      ctx2.fillStyle = "#523b27";
      _chibiRR(ctx2, tx + 1.5, ty + 5.5, 4.8, 5.5, 1.2);
      ctx2.fill();
      _chibiRR(ctx2, tx + torsoW - 6.3, ty + 5.5, 4.8, 5.5, 1.2);
      ctx2.fill();
      ctx2.fillStyle = accent;
      ctx2.fillRect(tx + 2.4, ty + 6.5, 3, 1.6);
      ctx2.fillRect(tx + torsoW - 5.4, ty + 6.5, 3, 1.6);
    } else if (perk === "sprinter") {
      ctx2.fillStyle = "#be123c";
      ctx2.fillRect(tx, ty, 5.5, torsoH);
      ctx2.fillStyle = accent;
      ctx2.beginPath();
      ctx2.moveTo(tx + 3, ty + 5);
      ctx2.lineTo(tx + torsoW - 2, ty + 2.5);
      ctx2.lineTo(tx + torsoW - 2, ty + 5.5);
      ctx2.lineTo(tx + 3, ty + 8);
      ctx2.closePath();
      ctx2.fill();
      ctx2.fillStyle = "#ffffff";
      ctx2.fillRect(tx + 3, ty + 9.5, torsoW - 5, 1.8);
    } else if (perk === "vampire") {
      ctx2.fillStyle = "#7f1d1d";
      ctx2.beginPath();
      ctx2.moveTo(-2.5, ty);
      ctx2.lineTo(4.5, ty);
      ctx2.lineTo(1.5, ty + 11);
      ctx2.closePath();
      ctx2.fill();
      ctx2.fillStyle = "#facc15";
      ctx2.fillRect(0.2, ty + 3.5, 2.2, 2.2);
      ctx2.fillRect(0.2, ty + 8, 2.2, 2.2);
    } else if (perk === "martial_artist") {
      ctx2.fillStyle = "#f1f5f9";
      ctx2.beginPath();
      ctx2.moveTo(-4, ty);
      ctx2.lineTo(5, ty);
      ctx2.lineTo(1, ty + 11);
      ctx2.closePath();
      ctx2.fill();
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.2;
      ctx2.stroke();
    } else if (perk === "demolition") {
      ctx2.fillStyle = "#27303f";
      ctx2.fillRect(tx, ty, 5.5, torsoH);
      ctx2.fillStyle = "#f59e0b";
      ctx2.fillRect(tx, ty + 6.5, torsoW, 4.6);
      ctx2.fillStyle = "#111827";
      for (let sx = -10; sx < 14; sx += 5.5) {
        ctx2.beginPath();
        ctx2.moveTo(sx, ty + 11.1);
        ctx2.lineTo(sx + 2.6, ty + 6.5);
        ctx2.lineTo(sx + 5, ty + 6.5);
        ctx2.lineTo(sx + 2.4, ty + 11.1);
        ctx2.closePath();
        ctx2.fill();
      }
    } else if (perk === "ninja") {
      ctx2.fillStyle = "#0e0d22";
      ctx2.fillRect(tx, ty, 5.5, torsoH);
      ctx2.strokeStyle = "#334155";
      ctx2.lineWidth = 3.2;
      ctx2.beginPath();
      ctx2.moveTo(tx + torsoW - 1, ty + 1);
      ctx2.lineTo(tx + 1, ty + torsoH - 4);
      ctx2.stroke();
      ctx2.fillStyle = accent;
      ctx2.fillRect(tx, ty + torsoH - 4.8, torsoW, 3);
    }
    ctx2.fillStyle = perk === "martial_artist" ? "#dc2626" : "#141722";
    ctx2.fillRect(tx, hipY - 2.6, torsoW, 3.6);
    ctx2.fillStyle = perk === "vampire" || perk === "scavenger" || perk === "demolition" ? "#f59e0b" : "#cbd5e1";
    _chibiRR(ctx2, -1.5, hipY - 2.4, 4.4, 3.2, 0.8);
    ctx2.fill();
    ctx2.restore();
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 2;
    _chibiRR(ctx2, tx, ty, torsoW, torsoH, 4.8);
    ctx2.stroke();
    if (perk === "assassin") {
      ctx2.fillStyle = "#25283d";
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.6;
      _chibiRR(ctx2, -8.5, shoulderY - 2.8, 17, 4.5, 2);
      ctx2.fill();
      ctx2.stroke();
    }
  }
  ctx2.restore();
  const isEmoteActive = ALL_EMOTES.includes(f.emote);
  const drawFrontIdleArm = () => {
    drawChibiLimb(fShX, fShY, fElbX, fElbY, fHandX, fHandY, 4.6, isShortSleeve ? skinColor : vestColor, vestColor);
    if (typeof _drawGrippingHand === "function") {
      ctx2.save();
      ctx2.translate(fHandX, fHandY);
      ctx2.rotate(Math.atan2(fHandY - fElbY, fHandX - fElbX));
      _drawGrippingHand(ctx2, 0, 0, gloveColor, false);
      ctx2.restore();
    } else {
      ctx2.fillStyle = gloveColor;
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.5;
      ctx2.beginPath();
      ctx2.arc(fHandX, fHandY, 3.2, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.stroke();
    }
  };
  if (!isHoldingWeapon && !isEmoteActive) {
    drawFrontIdleArm();
  }
  const headW = 23, headH = 20;
  const headCenterY = shoulderY - 10.5;
  const headTopY = headCenterY - headH * 0.5;
  ctx2.save();
  ctx2.translate(0.5, headCenterY);
  ctx2.rotate(headPitch);
  const _cHead0 = window.SS_PERF_LOG ? performance.now() : 0;
  _renderCharacterHead(ctx2, f, now, {
    headW,
    headH,
    perk,
    outlineC,
    skinColor,
    skinShade,
    accent,
    drawColor,
    blink,
    faceShift: f._faceShift || 0
  });
  if (_cHead0 && window._charProf) window._charProf.head += performance.now() - _cHead0;
  ctx2.restore();
  if (!isHoldingWeapon && isEmoteActive) {
    drawFrontIdleArm();
  }
}
function _drawAegisPlates(ctx2, now, cO, layer) {
  const baseA = now * 0.0026;
  const rx = 22;
  const ry = 6.5;
  const cy = -1 + cO;
  ctx2.save();
  for (let i = 0; i < 3; i++) {
    const a = baseA + i * (Math.PI * 2 / 3);
    const s = Math.sin(a);
    if (layer === "back" && s >= 0) continue;
    if (layer === "front" && s < 0) continue;
    const px = Math.cos(a) * rx;
    const py = cy + s * ry;
    const depthScale = 0.78 + (s + 1) * 0.16;
    const w = 9.5 * depthScale * (0.45 + 0.55 * Math.abs(s));
    const h = 15 * depthScale;
    ctx2.save();
    ctx2.translate(px, py);
    ctx2.fillStyle = layer === "front" ? "rgba(56, 189, 248, 0.84)" : "rgba(14, 165, 233, 0.55)";
    ctx2.strokeStyle = "#0d0f17";
    ctx2.lineWidth = 1.6;
    ctx2.beginPath();
    ctx2.moveTo(0, -h * 0.54);
    ctx2.lineTo(w * 0.55, -h * 0.28);
    ctx2.lineTo(w * 0.44, h * 0.26);
    ctx2.lineTo(0, h * 0.54);
    ctx2.lineTo(-w * 0.44, h * 0.26);
    ctx2.lineTo(-w * 0.55, -h * 0.28);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "rgba(224, 242, 254, 0.72)";
    ctx2.beginPath();
    ctx2.moveTo(0, -h * 0.42);
    ctx2.lineTo(w * 0.36, -h * 0.22);
    ctx2.lineTo(0, -h * 0.04);
    ctx2.lineTo(-w * 0.36, -h * 0.22);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();
  }
  ctx2.restore();
}
function drawCharacter(x, y, f, now) {
  ctx.save();
  let drawColor = f.color || PLAYER_BODY_COLOR;
  if (gameState.mode && gameState.mode.type === "team" && f.team) {
    drawColor = f.team === "red" ? "#ed4245" : "#5865F2";
  } else if (f.team) {
    drawColor = f.team === "red" ? "#ed4245" : "#5865F2";
  }
  const isMe = f.id === myId;
  const isPhantom = f.phantom > 0;
  const isEnemyPhantom = isPhantom && !isMe;
  const isJugg = f.jg;
  const isCrouching = !!f.isCrouching;
  const cO = 0;
  const centerX = isJugg ? x + 18 : x + 12;
  const centerY = isJugg ? y + 38 - (isCrouching ? 28 : 0) : y + 25 - (isCrouching ? 20 : 0);
  ctx.translate(centerX, centerY);
  if (isJugg) ctx.scale(1.5, 1.5);
  const _aurasOn = typeof window === "undefined" || window.SS_SHOW_AURAS !== false;
  if (_aurasOn && f.aura === "glitch" && !isEnemyPhantom && Math.floor(now / 70) % 5 === 0) {
    ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2);
  }
  if (f.ice && f.iceTicks > 0 && f.iceTicks < 36) {
    ctx.translate(Math.sin(now * 0.085) * 1.4, 0);
  }
  if (_aurasOn && !isEnemyPhantom && typeof Cosmetics !== "undefined" && Cosmetics.drawAuraBack && f.aura && f.aura !== "none") {
    const _cAu0 = window.SS_PERF_LOG ? performance.now() : 0;
    Cosmetics.drawAuraBack(ctx, f.aura, now);
    if (_cAu0 && window._charProf) window._charProf.aura += performance.now() - _cAu0;
  }
  if (!isEnemyPhantom && f.overdriveDashes > 0) {
    const odCount = Math.min(5, f.overdriveDashes);
    const odBase = now * 0.0042;
    ctx.save();
    for (let oi = 0; oi < odCount; oi++) {
      const ang = odBase + (oi / odCount) * Math.PI * 2;
      if (Math.sin(ang) >= 0) continue;
      const ox = Math.cos(ang) * 20;
      const oy = 4 + Math.sin(ang) * 6;
      const sc = 0.78 + (Math.sin(ang) + 1) * 0.16;
      ctx.fillStyle = "rgba(45, 212, 191, 0.35)";
      ctx.beginPath();
      ctx.arc(ox, oy, 5.2 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2dd4bf";
      ctx.strokeStyle = "#0d0f17";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(ox, oy, 3.4 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  if (!isEnemyPhantom && f.aegis) {
    _drawAegisPlates(ctx, now, cO, "back");
  }
  const isFiringLaserBeam = !!(f.weapon && f.weapon.type === "laser" && f.laserState && f.laserState.p === 2);
  let effAimAngle = isFiringLaserBeam
    ? (typeof f._dispLaserA === "number" ? f._dispLaserA : (f.laserState.a || 0))
    : (f.angle || 0);
  const rawFacingLeft = Math.abs(effAimAngle) > Math.PI / 2;
  let pState = playerAnimationStates.get(f.id);
  if (!pState) {
    pState = {
      facingLeft: rawFacingLeft,
      faceLerp: rawFacingLeft ? -1 : 1,
      turnAngle: rawFacingLeft ? Math.PI : 0,
      targetAngle: rawFacingLeft ? Math.PI : 0,
      walkPhase: 0,
      moveSpeed: 0,
      fireKick: 0,
      lastX: x,
      lastY: y,
      lastTime: now
    };
    playerAnimationStates.set(f.id, pState);
  }
  const _slowMoOn = typeof window !== "undefined" && !!window._isSlowMoActive;
  const _animSlowScale = _slowMoOn ? 0.32 : 1;
  const _simNow = (typeof window !== "undefined" && window._emoteAnimTime) ? window._emoteAnimTime : now;
  let animNow = now;
  const _origAngle = f.angle;
  if (f.ice) {
    if (typeof pState.frozenAngle !== "number") {
      pState.frozenAngle = effAimAngle;
      pState.frozenFacingLeft = pState.facingLeft;
      pState.frozenFaceLerp = pState.faceLerp;
      pState.frozenNow = now;
    }
    effAimAngle = pState.frozenAngle;
    pState.facingLeft = pState.frozenFacingLeft;
    pState.faceLerp = pState.frozenFaceLerp;
    animNow = pState.frozenNow;
    f.angle = effAimAngle;
  } else {
    pState.frozenAngle = null;
    pState.frozenNow = null;
    const cosAim = Math.cos(effAimAngle);
    if (Math.abs(cosAim) >= 0.14) {
      pState.facingLeft = rawFacingLeft;
    }
  }
  const facingLeft = pState.facingLeft;
  pState.targetAngle = facingLeft ? Math.PI : 0;
  const rawDt = (now - (pState.lastTime || now)) / 1e3;
  const dt = Number.isFinite(rawDt) && rawDt > 0 ? Math.min(rawDt, 0.1) : 0.016;
  pState.lastTime = now;
  const horizPx = Math.abs(x - (pState.lastX ?? x)) || 0;
  const instantSpeed = horizPx / Math.max(dt, 0.002);
  const spdAlpha = 1 - Math.exp(-15 * dt);
  pState.moveSpeed += ((Number.isFinite(instantSpeed) ? instantSpeed : 0) - pState.moveSpeed) * spdAlpha;
  if (!Number.isFinite(pState.moveSpeed)) pState.moveSpeed = 0;
  const isCrouchMoving = isCrouching && pState.moveSpeed > 22;
  const _targetCrouchT = isCrouching ? 1 : 0;
  if (pState.crouchT === void 0) pState.crouchT = _targetCrouchT;
  else pState.crouchT += (_targetCrouchT - pState.crouchT) * (1 - Math.exp(-16 * dt));
  const crouchT = pState.crouchT;
  f._smoothCrouchT = crouchT;
  const isMeleeAnim = f.anim === "sword_swing" || f.anim === "javelin_thrust" || f.anim === "punch" || f.anim === "heavy_punch" || f.anim === "hammer_swing" || f.anim === "hammer_heavy";
  const isRunning = f.anim === "walk" || f.isDashing || isCrouchMoving || (isMeleeAnim || !f.anim) && pState.moveSpeed > 24;
  if (isRunning) {
    const isHeavyRun = f.jg || f.perk === "tank" || f.perk === "demolition";
    const cadenceMult = isHeavyRun ? 0.90 : (f.perk === "sprinter" || f.perk === "ninja" ? 1.08 : 1);
    const cadence = Math.min(34, Math.max(12.5, pState.moveSpeed * 0.068 * cadenceMult));
    const dx = x - (pState.lastX || x);
    if (Math.abs(dx) > 0.15) pState.lastMoveSign = dx > 0 ? 1 : -1;
    const moveSign = pState.lastMoveSign || (facingLeft ? -1 : 1);
    const isMovingBackwards = moveSign > 0 && facingLeft || moveSign < 0 && !facingLeft;
    pState.walkPhase += cadence * dt * _animSlowScale * (isMovingBackwards ? -1 : 1);
  } else {
    pState.walkPhase += 2.2 * dt * _animSlowScale;
  }
  if (f.lastFireTime) {
    const fireAge = Math.max(0, now - f.lastFireTime);
    const fireKickDur = _slowMoOn ? 760 : 190;
    const fireT = Math.max(0, 1 - fireAge / fireKickDur);
    pState.fireKick += (fireT * fireT - pState.fireKick) * 0.42;
  } else {
    pState.fireKick *= 0.72;
  }
  if (!Number.isFinite(pState.fireKick)) pState.fireKick = 0;
  pState.lastX = x;
  pState.lastY = y;
  f._walkPhase = pState.walkPhase;
  f._moveSpeed = pState.moveSpeed;
  f._isRunning = isRunning;
  f._fireKick = pState.fireKick;
  let phantomAlpha = 1;
  if (isPhantom) {
    const fireReveal = f.lastFireTime ? Math.max(0, 1 - (now - f.lastFireTime) / 320) * 0.42 : 0;
    const hitReveal = f._lastHitAt ? Math.max(0, 1 - (now - f._lastHitAt) / 340) * 0.48 : 0;
    const meleeReveal = isMeleeAnim ? 0.28 : 0;
    const actionReveal = Math.max(fireReveal, hitReveal, meleeReveal);
    if (isMe) {
      phantomAlpha = Math.min(0.68, 0.36 + actionReveal * 0.45);
    } else {
      const moveReveal = Math.min(1, pState.moveSpeed / 260) * 0.085 + (f.isDashing ? 0.08 : 0);
      const targetAlpha = Math.min(0.58, 0.045 + moveReveal + actionReveal);
      if (typeof pState.phantomAlpha !== "number") pState.phantomAlpha = targetAlpha;
      const rate = targetAlpha > pState.phantomAlpha ? 24 : 7;
      pState.phantomAlpha += (targetAlpha - pState.phantomAlpha) * (1 - Math.exp(-rate * dt));
      phantomAlpha = pState.phantomAlpha;
    }
    ctx.globalAlpha = phantomAlpha;
  } else {
    pState.phantomAlpha = 1;
  }
  pState.turnAngle += (pState.targetAngle - pState.turnAngle) * (1 - Math.exp(-14 * dt));
  if (!Number.isFinite(pState.turnAngle)) pState.turnAngle = pState.targetAngle;
  const targetFaceLerp = facingLeft ? -1 : 1;
  if (pState.faceLerp === void 0) pState.faceLerp = targetFaceLerp;
  if (!f.ice) {
    pState.faceLerp += (targetFaceLerp - pState.faceLerp) * (1 - Math.exp(-22 * dt));
    if (Math.abs(targetFaceLerp - pState.faceLerp) < 0.01) pState.faceLerp = targetFaceLerp;
  }
  const absFace = Math.abs(pState.faceLerp);
  f._faceShift = -(1 - absFace) * 4.2;
  const rawAnimT = f.animT || 0;
  if (pState.lastAnim !== f.anim || rawAnimT > (pState.lastAnimT || 0) + 1) {
    pState.smoothAnimT = rawAnimT;
  } else {
    pState.smoothAnimT = (pState.smoothAnimT ?? rawAnimT) + (rawAnimT - (pState.smoothAnimT ?? rawAnimT)) * Math.min(1, dt * (_slowMoOn ? 4.5 : 22));
  }
  const smoothAnimT = pState.smoothAnimT ?? rawAnimT;
  const advanceCombo = () => {
    if (pState.lastMeleeMs && now - pState.lastMeleeMs < 950) {
      pState.comboStep = pState.comboStep ? 0 : 1;
    } else {
      pState.comboStep = 0;
    }
    pState.lastMeleeMs = now;
  };
  if (f.anim === "sword_swing" && (pState.lastAnim !== "sword_swing" || rawAnimT > (pState.lastAnimT || 0) + 3)) {
    pState.swordStartMs = now;
    pState.swordSmoothP = 0;
    pState.swordActive = true;
    pState.swordTrail = [];
    if (f._swordCombo !== void 0) pState.comboStep = f._swordCombo ? 1 : 0;
    else advanceCombo();
  }
  const hasSwordWep = !!(f.weapon && (f.weapon.type === "sword" || f.weapon.type === "melee_sword"));
  const swordVisibleNow = hasSwordWep && !f._hideWeapon;
  if (swordVisibleNow && !pState.hadSwordVisible) {
    pState.swordEquipMs = now;
  }
  pState.hadSwordVisible = swordVisibleNow;
  if (!hasSwordWep || (f.anim && f.anim !== "sword_swing" && f.anim !== "idle" && f.anim !== "walk" && f.anim !== "jump" && f.anim !== "fall" && f.anim !== "crouch")) {
    pState.swordSmoothP = 0;
    pState.swordActive = false;
    if (!hasSwordWep) pState.swordTrail = [];
  } else if (pState.swordActive || f.anim === "sword_swing") {
    pState.swordSmoothP = Math.min(1, (pState.swordSmoothP || 0) + dt * (_slowMoOn ? 0.72 : 2.05));
    if (pState.swordSmoothP >= 1 && f.anim !== "sword_swing") {
      pState.swordActive = false;
      pState.swordSmoothP = 0;
    }
  }
  const isSwordSwinging = hasSwordWep && (f.anim === "sword_swing" || (pState.swordActive && (pState.swordSmoothP || 0) < 1));
  const hasJavWep = !!(f.weapon && (f.weapon.type === "javelin" || f.weapon.type === "melee_javelin" || f.weapon.type === "melee_javelin_throw"));
  if (f.anim === "javelin_thrust" && (pState.lastAnim !== "javelin_thrust" || rawAnimT > (pState.lastAnimT || 0) + 2)) {
    pState.javSmoothP = 0;
    pState.javActive = true;
    pState.javVfxSpawned = false;
    advanceCombo();
  }
  if (!hasJavWep || (f.anim && f.anim !== "javelin_thrust" && f.anim !== "idle" && f.anim !== "walk" && f.anim !== "jump" && f.anim !== "fall" && f.anim !== "crouch")) {
    pState.javSmoothP = 0;
    pState.javActive = false;
    pState.javVfxSpawned = false;
  } else if (pState.javActive || f.anim === "javelin_thrust") {
    pState.javSmoothP = Math.min(1, (pState.javSmoothP || 0) + dt * (_slowMoOn ? 0.85 : 2.55));
    if (pState.javSmoothP >= 1 && f.anim !== "javelin_thrust") {
      pState.javActive = false;
      pState.javSmoothP = 0;
    }
  }
  const isJavThrusting = hasJavWep && (f.anim === "javelin_thrust" || (pState.javActive && (pState.javSmoothP || 0) < 1));
  const javP = isJavThrusting ? Math.min(1, Math.max(0, pState.javSmoothP || 0)) : 0;
  const hasHammerWep = !!(f.weapon && f.weapon.type === "hammer");
  const isHamAnimNow = f.anim === "hammer_swing" || f.anim === "hammer_heavy";
  if (hasHammerWep && isHamAnimNow && (pState.lastAnim !== f.anim || rawAnimT > (pState.lastAnimT || 0) + 2)) {
    pState.hamSmoothP = 0;
    pState.hamType = f.anim;
    pState.hamDurSec = f.anim === "hammer_heavy" ? 0.56 : 0.42;
    pState.hammerTrail = [];
    pState.hamBlockedP = null;
    pState.hamBlockedAt = 0;
  }
  if (!hasHammerWep || (f.hammerCharge || 0) > 0 || (f.anim && f.anim !== "hammer_swing" && f.anim !== "hammer_heavy" && f.anim !== "idle" && f.anim !== "walk" && f.anim !== "jump" && f.anim !== "fall" && f.anim !== "crouch")) {
    pState.hamSmoothP = 1;
    pState.hamType = null;
    pState.hamBlockedP = null;
    if (!hasHammerWep) pState.hammerTrail = [];
  } else if (pState.hamType && (pState.hamSmoothP ?? 1) < 1) {
    const hDur = (pState.hamDurSec || 0.44) * (_slowMoOn ? 3.0 : 1);
    pState.hamSmoothP = Math.min(1, (pState.hamSmoothP || 0) + dt / hDur);
    if (pState.hamSmoothP >= 1 && !isHamAnimNow) {
      pState.hamType = null;
      pState.hamBlockedP = null;
    }
  }
  const activeHamType = (hasHammerWep && pState.hamType && (pState.hamSmoothP ?? 1) < 1)
    ? pState.hamType
    : (hasHammerWep && isHamAnimNow ? f.anim : null);
  const activeHamP = activeHamType ? Math.min(1, Math.max(0, pState.hamSmoothP ?? 0)) : 0;
  const isPunchAnimNow = f.anim === "punch" || f.anim === "heavy_punch";
  const hasKnifeWep = !f.weapon && !f._lobbyPreview && f.perk !== "martial_artist" && !f.jg;
  const hasMaUnarmed = !f.weapon && !f._lobbyPreview && (f.perk === "martial_artist" || !!f.jg);
  if (hasKnifeWep && pState.hadWeaponBefore) {
    pState.knifeDrawMs = now;
  }
  pState.hadWeaponBefore = !!f.weapon;
  if (isPunchAnimNow && (pState.lastAnim !== f.anim || rawAnimT > (pState.lastAnimT || 0) + 2)) {
    pState.punchSmoothP = 0;
    pState.punchType = f.anim;
    pState.punchDurSec = f.anim === "heavy_punch" ? 0.46 : (rawAnimT <= 12 ? 0.27 : 0.32);
    pState.knifeTrail = [];
    if (f.anim === "punch") {
      advanceCombo();
    } else if (f.anim === "heavy_punch") {
      pState.heavyVfxSpawned = false;
    }
  }
  if (f.weapon || (f.anim && f.anim !== "punch" && f.anim !== "heavy_punch" && f.anim !== "idle" && f.anim !== "walk" && f.anim !== "jump" && f.anim !== "fall" && f.anim !== "crouch")) {
    pState.punchSmoothP = 1;
    pState.punchType = null;
    if (f.weapon) pState.knifeTrail = [];
  } else if (pState.punchType && (pState.punchSmoothP ?? 1) < 1) {
    const dur = (pState.punchDurSec || 0.30) * (_slowMoOn ? 3.1 : 1);
    pState.punchSmoothP = Math.min(1, (pState.punchSmoothP || 0) + dt / dur);
    if (pState.punchType === "heavy_punch" && hasMaUnarmed && !pState.heavyVfxSpawned && pState.punchSmoothP >= 0.27) {
      pState.heavyVfxSpawned = true;
      let hLocalAim = facingLeft ? Math.PI - effAimAngle : effAimAngle;
      hLocalAim = Math.atan2(Math.sin(hLocalAim), Math.cos(hLocalAim));
      const hClamped = Math.max(-1.2, Math.min(1.2, hLocalAim * 0.90));
      const hWorldAngle = facingLeft ? Math.PI - hClamped : hClamped;
      const vfxX = centerX + (facingLeft ? -1 : 1) * -4.2;
      const vfxY = centerY - 5.5 + crouchT * 9.5;
      _spawnMeleeSlash(vfxX, vfxY, hWorldAngle, facingLeft, 1, "ma_heavy", drawColor, now);
    }
    if (pState.punchSmoothP >= 1 && !isPunchAnimNow) pState.punchType = null;
  }
  const activePunchType = (!f.weapon && pState.punchType && (pState.punchSmoothP ?? 1) < 1)
    ? pState.punchType
    : (isPunchAnimNow ? f.anim : null);
  const activePunchP = activePunchType ? Math.min(1, Math.max(0, pState.punchSmoothP ?? 0)) : 0;
  // Full-body 2D keyframe pose for Sword, Javelin, Knife & Martial Artist!
  if (!hasHammerWep || f._hideWeapon) pState._wasHammerReady = false;
  let swordPose = null;
  if (hasSwordWep && !f.emote) {
    if (isSwordSwinging) {
      const sw = Math.min(1, Math.max(0, pState.swordSmoothP || 0));
      const keys = pState.comboStep === 1 ? _SWORD_SWEEP_KEYS : _SWORD_CHOP_KEYS;
      swordPose = _evalSwordKeyframes(keys, sw);
    }
  } else if (hasJavWep && !f.emote) {
    let jAimPitch = facingLeft ? Math.PI - effAimAngle : effAimAngle;
    jAimPitch = Math.max(-1.45, Math.min(1.45, Math.atan2(Math.sin(jAimPitch), Math.cos(jAimPitch))));
    const jPoseRaw = isJavThrusting ? _evalSwordKeyframes(_JAV_THRUST_KEYS, javP) : {
      hx: _JAV_IDLE.hx, hy: _JAV_IDLE.hy, ba: _JAV_IDLE.ba,
      shiftX: 0, hipDrop: 0, torsoPitch: 0.04, headPitch: 0,
      frontFootX: 4, backFootX: -4, backHandX: 14, backHandY: 0, blend: 0, backArmOnly: true
    };
    const jHand = _computeJavelinHandPose(jPoseRaw, crouchT, jAimPitch);
    const supportOff = 13;
    jPoseRaw.exactBackHand = true;
    jPoseRaw.exactBackHandX = jHand.hx + Math.cos(jHand.bladeA) * supportOff;
    jPoseRaw.exactBackHandY = jHand.hy + Math.sin(jHand.bladeA) * supportOff;
    swordPose = jPoseRaw;
  } else if (hasHammerWep && !f.emote) {
    const isHamActive = (f.hammerCharge || 0) > 0 || !!activeHamType;
    let hAimPitch = facingLeft ? Math.PI - effAimAngle : effAimAngle;
    hAimPitch = Math.max(-1.05, Math.min(1.05, Math.atan2(Math.sin(hAimPitch), Math.cos(hAimPitch)) * (isHamActive ? 0.80 : 0.30)));
    let hPoseRaw;
    if ((f.hammerCharge || 0) > 0) {
      hPoseRaw = _computeHammerChargePose(f.hammerCharge, now);
    } else if (activeHamType) {
      const hKeys = activeHamType === "hammer_heavy" ? _HAM_HEAVY_KEYS : _HAM_LIGHT_KEYS;
      const swingStartP = activeHamType === "hammer_heavy" ? 0.02 : 0.16;
      const swingEndP = activeHamType === "hammer_heavy" ? 0.30 : 0.44;
      const holdEndP = activeHamType === "hammer_heavy" ? 0.58 : 0.64;
      // Check real-time hammer head contact with solid platforms during the downswing and STOP right at the impact point!
      if (pState.hamBlockedP == null && activeHamP >= swingStartP && activeHamP <= swingEndP && typeof gameState !== "undefined" && gameState && gameState.platforms) {
        const probePose = _evalSwordKeyframes(hKeys, activeHamP);
        const probeHand = _computeHammerHandPose(probePose, crouchT, hAimPitch);
        const hSc = f.jg ? 1.5 : 1;
        const fSign = facingLeft ? -1 : 1;
        const wx = centerX + fSign * (probePose.shiftX + probeHand.hx + Math.cos(probeHand.bladeA) * 51) * hSc;
        const wy = centerY + (probePose.hipDrop + probeHand.hy + Math.sin(probeHand.bladeA) * 51) * hSc;
        const stopR = 14 * hSc;
        const platsC = gameState.platforms;
        for (let pi = 0; pi < platsC.length; pi++) {
          const pl = platsC[pi];
          if (!pl || pl._broken || pl._hidden || pl.isGhost || pl.breakable || pl.type === "glass" || pl.type === "lava" || pl.type === "water" || pl.type === "bounce") continue;
          const cx = Math.max(pl.x, Math.min(wx, pl.x + (pl.w || 50)));
          const cy = Math.max(pl.y, Math.min(wy, pl.y + (pl.h || 20)));
          if ((cx - wx) * (cx - wx) + (cy - wy) * (cy - wy) <= stopR * stopR) {
            pState.hamBlockedP = activeHamP;
            pState.hamBlockedAt = now;
            break;
          }
        }
      }
      if (pState.hamBlockedP != null) {
        const bp = pState.hamBlockedP;
        const blockedPose = _evalSwordKeyframes(hKeys, bp);
        if (activeHamP <= holdEndP) {
          // Held right at the impact angle with a crisp tiny metallic recoil bounce!
          const sinceHit = Math.max(0, (now - (pState.hamBlockedAt || now)) / 1000);
          const bounce = -0.10 * Math.sin(Math.min(1, sinceHit * 18) * Math.PI) * Math.exp(-sinceHit * 8);
          hPoseRaw = Object.assign({}, blockedPose, { ba: blockedPose.ba + bounce });
        } else {
          // Smoothly hoist back from the exact blocked impact pose onto the shoulder
          const u = Math.min(1, (activeHamP - holdEndP) / (1 - holdEndP));
          const e = u * u * (3 - 2 * u);
          hPoseRaw = {
            hx: blockedPose.hx + (_HAM_IDLE.hx - blockedPose.hx) * e,
            hy: blockedPose.hy + (_HAM_IDLE.hy - blockedPose.hy) * e,
            ba: blockedPose.ba + (_HAM_IDLE.ba - blockedPose.ba) * e,
            shiftX: blockedPose.shiftX * (1 - e),
            hipDrop: blockedPose.hipDrop * (1 - e),
            torsoPitch: blockedPose.torsoPitch + (_HAM_IDLE.tp - blockedPose.torsoPitch) * e,
            headPitch: blockedPose.headPitch * (1 - e),
            frontFootX: blockedPose.frontFootX + (_HAM_IDLE.ff - blockedPose.frontFootX) * e,
            backFootX: blockedPose.backFootX + (_HAM_IDLE.bf - blockedPose.backFootX) * e,
            backHandX: blockedPose.backHandX,
            backHandY: blockedPose.backHandY,
            blend: blockedPose.blend * (1 - e)
          };
        }
      } else {
        hPoseRaw = _evalSwordKeyframes(hKeys, activeHamP);
      }
    } else {
      // Trigger heavy shoulder-heft equip animation when catching / equipping warhammer
      if (!pState._wasHammerReady && !f._hideWeapon) {
        pState._wasHammerReady = true;
        pState.hamEquipAt = now;
      }
      const eqAge = pState.hamEquipAt ? (now - pState.hamEquipAt) : 9999;
      const eqDur = 460;
      if (eqAge >= 0 && eqAge < eqDur) {
        const eqP = eqAge / eqDur;
        hPoseRaw = _evalSwordKeyframes(_HAM_EQUIP_KEYS, eqP);
        if (eqP < 0.66) {
          const hHandEq = _computeHammerHandPose(hPoseRaw, crouchT, hAimPitch);
          hPoseRaw.exactBackHand = true;
          hPoseRaw.exactBackHandX = hHandEq.hx + Math.cos(hHandEq.bladeA) * 14;
          hPoseRaw.exactBackHandY = hHandEq.hy + Math.sin(hHandEq.bladeA) * 14;
        }
      } else {
        // Shoulder-rested idle: front hand holds handle in front of chest while hammer head rests behind shoulder; back arm relaxes naturally
        hPoseRaw = {
          hx: _HAM_IDLE.hx, hy: _HAM_IDLE.hy, ba: _HAM_IDLE.ba,
          shiftX: 0, hipDrop: 0, torsoPitch: -0.04, headPitch: 0,
          frontFootX: 5, backFootX: -5, backHandX: -4, backHandY: 8, blend: 0
        };
      }
    }
    if (isHamActive) {
      const hHand = _computeHammerHandPose(hPoseRaw, crouchT, hAimPitch);
      const supportOff = 14;
      hPoseRaw.exactBackHand = true;
      hPoseRaw.exactBackHandX = hHand.hx + Math.cos(hHand.bladeA) * supportOff;
      hPoseRaw.exactBackHandY = hHand.hy + Math.sin(hHand.bladeA) * supportOff;
    }
    swordPose = hPoseRaw;
  } else if (hasKnifeWep && !f.emote && activePunchType) {
    pState._wasHammerReady = false;
    const kKeys = activePunchType === "heavy_punch"
      ? _KNIFE_HEAVY_KEYS
      : (pState.comboStep === 1 ? _KNIFE_SLASH2_KEYS : _KNIFE_SLASH1_KEYS);
    swordPose = _evalSwordKeyframes(kKeys, activePunchP);
  } else if (hasMaUnarmed && !f.emote) {
    pState._wasHammerReady = false;
    let maAimPitch = facingLeft ? Math.PI - effAimAngle : effAimAngle;
    maAimPitch = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(maAimPitch), Math.cos(maAimPitch)) * 0.90));
    if (activePunchType) {
      const maKeys = activePunchType === "heavy_punch"
        ? _MA_HEAVY_KEYS
        : (pState.comboStep === 1 ? _MA_CROSS_KEYS : _MA_JAB_KEYS);
      swordPose = _evalSwordKeyframes(maKeys, activePunchP);
      swordPose.aimPitch = maAimPitch;
      swordPose.maGuard = true;
    } else {
      // Idle martial arts guard: keep back (lead) fist cleanly forward outside torso without overriding legs
      swordPose = {
        shiftX: 0, hipDrop: 0, torsoPitch: 0.03, headPitch: 0,
        frontFootX: 4, backFootX: -4, backHandX: 15.5, backHandY: 6, blend: 0, backArmOnly: true, maGuard: true, aimPitch: maAimPitch
      };
    }
  }
  f._swordPose = swordPose;
  // Subtle natural torso lean for non-sword melee
  let meleeLean = 0;
  if (isJavThrusting) {
    meleeLean = javP < 0.16 ? -0.06 * (javP / 0.16) : javP < 0.36 ? -0.06 + 0.18 * ((javP - 0.16) / 0.20) : 0.12 * (1 - (javP - 0.36) / 0.64);
  } else if (activePunchType === "heavy_punch") {
    meleeLean = activePunchP < 0.24 ? -0.08 * (activePunchP / 0.24) : activePunchP < 0.40 ? -0.08 + 0.22 * ((activePunchP - 0.24) / 0.16) : 0.14 * (1 - (activePunchP - 0.40) / 0.60);
  } else if (activePunchType === "punch") {
    meleeLean = activePunchP < 0.26 ? 0.08 * Math.sin((activePunchP / 0.26) * Math.PI * 0.5) : 0.08 * (1 - (activePunchP - 0.26) / 0.74);
  }
  f._meleeTorsoLean = meleeLean;
  const curBowCharge = f.weapon && f.weapon.type === "bow" ? f.bowCharge || 0 : 0;
  if ((pState.lastBowCharge || 0) > 0.05 && curBowCharge <= 0.01) {
    pState.bowReleaseTime = now;
  }
  pState.lastBowCharge = curBowCharge;
  const curLightCharge = f.weapon && f.weapon.type === "lightning_staff" ? f.lightningCharge || 0 : 0;
  if ((pState.lastLightCharge || 0) > 0.05 && curLightCharge <= 0.01) {
    if ((pState.lastLightCharge || 0) >= 0.85) {
      pState.lightCastMs = now;
      pState.lightCancelMs = 0;
    } else {
      pState.lightCancelMs = now;
      pState.lightCancelFrom = -0.25 - 1.15 * (1 - Math.pow(1 - Math.min(1, pState.lastLightCharge), 3));
    }
  }
  pState.lastLightCharge = curLightCharge;
  pState.lastAnim = f.anim;
  pState.lastAnimT = f.animT || 0;
  const comboStep = pState.comboStep || 0;
  let bowVib = 0;
  let bowRecoil = 0;
  if (pState.bowReleaseTime && now - pState.bowReleaseTime < 240) {
    const bu = (now - pState.bowReleaseTime) / 240;
    bowVib = Math.sin(bu * Math.PI * 6) * Math.exp(-bu * 4.2) * 4.8;
    bowRecoil = -Math.sin(Math.min(1, bu * 2.5) * Math.PI) * 3.8;
  }
  let emoteX = 0, emoteY = 0, emoteRot = 0, emoteScaleX = 1, emoteScaleY = 1;
  const _ALL_EM = ["sit", "bow", "taunt", "dance", "flip", "wave", "flex", "laugh", "salute", "spin"];
  if (f.emote && _ALL_EM.includes(f.emote)) {
    const emNow = f.emote === "flip" ? _simNow : _simNow * 0.65;
    const maxTimer = 120;
    const rawEmoteT = f.emoteT || 0;
    if (pState.lastEmoteName !== f.emote || rawEmoteT > (pState.lastRawEmoteT || 0) + 4) {
      pState.smoothEmoteT = rawEmoteT;
      pState.lastEmoteName = f.emote;
    } else {
      pState.smoothEmoteT = (pState.smoothEmoteT ?? rawEmoteT) + (rawEmoteT - (pState.smoothEmoteT ?? rawEmoteT)) * Math.min(1, dt * (_slowMoOn ? 4.5 : 18));
    }
    pState.lastRawEmoteT = rawEmoteT;
    const prog = Math.min(1, Math.max(0, (maxTimer - (pState.smoothEmoteT ?? rawEmoteT)) / maxTimer));
    f._smoothEmoteProg = prog;
    const sm = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
    const fDir = facingLeft ? -1 : 1;
    if (f.emote === "flip") {
      if (prog < 0.18) {
        const e = sm(prog / 0.18);
        emoteY = e * 2; emoteScaleX = 1 + e * 0.1; emoteScaleY = 1 - e * 0.1;
      } else if (prog < 0.64) {
        const u = (prog - 0.18) / 0.46;
        const inB = sm(u / 0.22);
        emoteY = 2 * (1 - inB) - Math.sin(u * Math.PI) * 48;
        const easeSpin = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        emoteRot = -easeSpin * Math.PI * 2 * fDir;
      } else if (prog < 0.80) {
        const u = (prog - 0.64) / 0.16, sq = Math.sin(u * Math.PI);
        emoteY = sq * 2.5; emoteScaleX = 1 + sq * 0.14; emoteScaleY = 1 - sq * 0.14;
      }
    } else if (f.emote === "dance") {
      const beat = emNow * 0.0125;
      const sway = Math.sin(beat), bounce = Math.abs(Math.sin(beat * 2));
      emoteX = sway * 5; emoteY = -bounce * 3; emoteRot = sway * 0.07 * fDir;
    } else if (f.emote === "wave") {
      emoteRot = (-0.05 + Math.sin(emNow * 0.02) * 0.025) * fDir;
    } else if (f.emote === "sit") {
      emoteY = sm(Math.min(1, prog / 0.24)) * 9;
    } else if (f.emote === "taunt") {
      const slip = Math.sin(emNow * 0.02);
      emoteX = slip * 4.5; emoteY = Math.abs(Math.cos(emNow * 0.02)) * 2; emoteRot = slip * 0.06 * fDir;
    } else if (f.emote === "bow") {
      const bCurve = prog < 0.24 ? prog / 0.24 : prog < 0.76 ? 1 : 1 - (prog - 0.76) / 0.24;
      const e = sm(bCurve);
      emoteRot = e * 0.04 * fDir;
    } else if (f.emote === "flex") {
      const snap = Math.min(1, prog / 0.18), e = 1 - Math.pow(1 - snap, 3);
      const pumpL = Math.max(0, Math.sin(emNow * 0.02)), pumpR = Math.max(0, -Math.sin(emNow * 0.02));
      emoteScaleX = 1 + e * 0.07 + (pumpL + pumpR) * 0.025;
      emoteRot = (pumpR - pumpL) * 0.04 * fDir;
    } else if (f.emote === "laugh") {
      const cyc = Math.sin(emNow * 0.024);
      const slap = Math.max(0, cyc), back = Math.max(0, -cyc);
      emoteY = slap * 2 - back * 1; emoteRot = (slap * 0.06 - back * 0.07) * fDir;
    } else if (f.emote === "salute") {
      if (prog < 0.14) emoteY = -Math.sin((prog / 0.14) * Math.PI) * 4.5;
    } else if (f.emote === "spin") {
      if (prog < 0.18) {
        const e = sm(prog / 0.18);
        emoteY = e * -4; emoteRot = e * Math.PI * 0.95 * fDir;
      } else if (prog < 0.74) {
        const u = (prog - 0.18) / 0.56;
        const scis = Math.sin(u * Math.PI * 6);
        emoteY = -4 - Math.abs(Math.cos(u * Math.PI * 3)) * 2.5;
        emoteRot = (Math.PI + scis * 0.14) * fDir;
      } else {
        const u = (prog - 0.74) / 0.26;
        const flipBack = Math.min(1, u / 0.58), ef = sm(flipBack);
        emoteY = -4 * (1 - ef) - Math.sin(flipBack * Math.PI) * 14;
        emoteRot = Math.PI * (1 + ef) * fDir;
      }
    }
  }
  // Takla ve amuda dönüş gövde merkezinden döner; yerde yapılan emote'larda pivot ayak tabanıdır.
  const pivotY = f.emote === "flip" && emoteY < -4 || f.emote === "spin" ? 0 : 29;
  ctx.translate(emoteX, emoteY + pivotY);
  ctx.rotate(emoteRot);
  ctx.scale(emoteScaleX, emoteScaleY);
  ctx.translate(0, -pivotY);
  if (swordPose) {
    const sDir = facingLeft ? -1 : 1;
    const canHipDrop = f.grounded && !isCrouching && crouchT < 0.15 && (pState.moveSpeed || 0) < 28;
    const effShiftX = (isCrouching || crouchT >= 0.15) ? 0 : swordPose.shiftX;
    const effHipDrop = canHipDrop ? swordPose.hipDrop : 0;
    ctx.translate(effShiftX * sDir, effHipDrop);
  }
  if (f._fireKick && !(f.weapon && f.weapon.type === "laser") && !_ALL_EM.includes(f.emote)) {
    const kickDir = facingLeft ? -1 : 1;
    ctx.translate(-kickDir * f._fireKick * 2.2, -f._fireKick * 0.6);
    ctx.rotate(-kickDir * f._fireKick * 0.045);
  }
  // Sync bow live draw/vibration onto weapon object so both arms + grip hands lock onto the riser & string
  if (f.weapon && f.weapon.type === "bow") {
    f.weapon._bowCharge = curBowCharge;
    f.weapon._bowVib = bowVib;
  }
  const wepTurnScaleX = 0.35 + 0.65 * absFace;
  const wepTurnPull = 0.55 + 0.45 * absFace;
  // Sync equip timer BEFORE both back-arm and front-arm passes so frame 1 is aligned
  const _hideWepPre = f._hideWeapon || _ALL_EM.includes(f.emote);
  const _curWepPre = f.weapon ? f.weapon.type : null;
  if (_curWepPre && (pState.lastWepType !== void 0 && pState.lastWepType !== _curWepPre || pState.wasHidden && !_hideWepPre)) {
    pState.equipMs = now;
  }
  pState.lastWepType = _curWepPre;
  pState.wasHidden = !!_hideWepPre;
  // Draw back/off-hand weapon arm BEHIND the torso so it never overlaps the chest!
  if ((!_hideWepPre || f._isCatchingPickup && !_ALL_EM.includes(f.emote)) && f.weapon && !hasHammerWep && typeof getWeaponGrip === "function") {
    let _preEquipAnim = null;
    let _preSpecialRot = 0;
    let _preSpecialOffX = 0;
    const _wTypePre = f.weapon.type;
    if (pState.equipMs && typeof getEquipAnimSpec === "function") {
      const _sp = getEquipAnimSpec(_wTypePre);
      if (_sp) {
        const _el = now - pState.equipMs;
        if (_el >= 0 && _el < _sp.dur) {
          const _eu = _el / _sp.dur;
          _preEquipAnim = { anim: _sp.anim, p: _eu };
          const _bell = Math.sin(_eu * Math.PI);
          if (_sp.anim === "pump_action") { _preSpecialRot = -0.16 * _bell; _preSpecialOffX = -2.5 * _bell; }
          else if (_sp.anim === "slide_rack" || _sp.anim === "charging_handle" || _sp.anim === "bolt_pull") { _preSpecialRot = -0.2 * _bell; _preSpecialOffX = -2 * _bell; }
          else if (_sp.anim === "cylinder_snap") _preSpecialRot = 0.22 * _bell;
          else if (_sp.anim === "cock_latch" || _sp.anim === "nock_arrow") _preSpecialRot = -0.08 * _bell;
        }
      }
    }
    if (!_preEquipAnim && f.lastFireTime && _wTypePre === "shotgun") {
      const _sf = now - f.lastFireTime;
      if (_sf >= 450 && _sf < 840) {
        const _eu = (_sf - 450) / 390;
        const _bell = Math.sin(_eu * Math.PI);
        _preEquipAnim = { anim: "pump_action", p: _eu };
        _preSpecialRot = -0.16 * _bell;
        _preSpecialOffX = -2.5 * _bell;
      }
    }
    const _gPre = typeof getAnimatedWeaponGrip === "function" ? getAnimatedWeaponGrip(f.weapon, _preEquipAnim) : getWeaponGrip(f.weapon);
    if (_gPre && _gPre.off) {
      const _recoilPre = _wTypePre === "bow" ? bowRecoil : (_wTypePre !== "laser" ? -8 * (f._fireKick || 0) : 0);
      const _armLenPre = (15 + _recoilPre + _preSpecialOffX) * wepTurnPull;
      ctx.save();
      if (f._weaponBobY) ctx.translate(0, f._weaponBobY);
      ctx.rotate(effAimAngle);
      if (facingLeft) ctx.scale(1, -1);
      drawPremiumWeaponArm(ctx, _armLenPre, crouchT, drawColor, f.perk || "none", f.weapon, facingLeft, effAimAngle, f.emote, _preSpecialRot, f._fireKick || 0, _preEquipAnim, "back", absFace, 0, f._animShoulder);
      ctx.restore();
    }
  }
  ctx.save();
  const baseScaleX = pState.faceLerp >= 0 ? 1 : -1;
  const shoulderTurn = 0.88 + 0.12 * absFace;
  ctx.scale(baseScaleX * shoulderTurn, 1);
  const _cBody0 = window.SS_PERF_LOG ? performance.now() : 0;
  drawPremiumCharacterBody(ctx, f, animNow, x, y, drawColor);
  if (_cBody0 && window._charProf) window._charProf.body += performance.now() - _cBody0;
  ctx.restore();
  const _cWep0 = window.SS_PERF_LOG ? performance.now() : 0;
  // Dedicated 2D keyframe melee renderer for Sword, Javelin, Warhammer, Knife & Martial Artist
  if (hasSwordWep && !_ALL_EM.includes(f.emote) && !f._hideWeapon) {
    ctx.save();
    if (f._weaponBobY) ctx.translate(0, f._weaponBobY);
    let localAimPitch = facingLeft ? Math.PI - effAimAngle : effAimAngle;
    localAimPitch = Math.atan2(Math.sin(localAimPitch), Math.cos(localAimPitch));
    const swOpts = { accent: drawColor, ammo: f.weapon ? f.weapon.ammo : 1 };
    _drawGoblinSwordArm(ctx, f, pState, swordPose || _SWORD_IDLE, facingLeft, crouchT, localAimPitch * 0.85, drawColor, swOpts, now, isSwordSwinging, pState.swordSmoothP || 0);
    ctx.restore();
  } else if (hasJavWep && !_ALL_EM.includes(f.emote) && !f._hideWeapon) {
    ctx.save();
    if (f._weaponBobY) ctx.translate(0, f._weaponBobY);
    let localAimPitch = facingLeft ? Math.PI - effAimAngle : effAimAngle;
    localAimPitch = Math.atan2(Math.sin(localAimPitch), Math.cos(localAimPitch));
    const jOpts = { accent: drawColor, ammo: f.weapon ? f.weapon.ammo : 1 };
    _drawJavelinArm(ctx, f, pState, swordPose || _JAV_IDLE, facingLeft, crouchT, localAimPitch, drawColor, jOpts, now, isJavThrusting, javP);
    ctx.restore();
  } else if (hasHammerWep && !_ALL_EM.includes(f.emote) && !f._hideWeapon) {
    ctx.save();
    if (f._weaponBobY) ctx.translate(0, f._weaponBobY);
    const isHamActive = (f.hammerCharge || 0) > 0 || !!activeHamType;
    let localAimPitch = facingLeft ? Math.PI - effAimAngle : effAimAngle;
    localAimPitch = Math.atan2(Math.sin(localAimPitch), Math.cos(localAimPitch));
    const hChargeVis = (f.hammerCharge || 0) > 0 ? f.hammerCharge : (activeHamType === "hammer_heavy" ? Math.max(0, 1 - activeHamP * 1.3) : 0);
    const hOpts = { accent: drawColor, charge: hChargeVis };
    _drawHammerArm(ctx, f, pState, swordPose || _HAM_IDLE, facingLeft, crouchT, localAimPitch * (isHamActive ? 0.80 : 0.30), drawColor, hOpts, now, activeHamType, activeHamP);
    ctx.restore();
  } else if (hasKnifeWep && !_ALL_EM.includes(f.emote) && !f._hideWeapon) {
    ctx.save();
    if (f._weaponBobY) ctx.translate(0, f._weaponBobY);
    let localAimPitch = facingLeft ? Math.PI - effAimAngle : effAimAngle;
    localAimPitch = Math.atan2(Math.sin(localAimPitch), Math.cos(localAimPitch));
    const knOpts = { accent: drawColor };
    _drawKnifeArm(ctx, f, pState, swordPose || _KNIFE_IDLE, facingLeft, crouchT, localAimPitch, drawColor, knOpts, now, activePunchType, activePunchP);
    ctx.restore();
  } else if (hasMaUnarmed && !_ALL_EM.includes(f.emote) && !f._hideWeapon) {
    ctx.save();
    if (f._weaponBobY) ctx.translate(0, f._weaponBobY);
    let localAimPitch = facingLeft ? Math.PI - effAimAngle : effAimAngle;
    localAimPitch = Math.atan2(Math.sin(localAimPitch), Math.cos(localAimPitch));
    _drawMartialArtistArm(ctx, f, pState, (activePunchType ? swordPose : _MA_IDLE), facingLeft, crouchT, localAimPitch * 0.90, drawColor, now, activePunchType, activePunchP);
    ctx.restore();
  } else {
  ctx.save();
  if (f._weaponBobY) ctx.translate(0, f._weaponBobY);
  const swordSwingP = isSwordSwinging ? Math.min(1, Math.max(0, pState.swordSmoothP || 0)) : 0;
  let activeWeaponRot = 0;
  let meleeWristRot = 0;
  if (isSwordSwinging) {
    // Full-body synced sword swing: high-back coil -> explosive forward cleave -> extended follow-through hold -> return!
    ctx.rotate(f.angle);
    const swing = swordSwingP;
    const swDir = comboStep === 1 ? -1 : 1;
    let rot = 0;
    let wrist = 0;
    if (swing < 0.18) {
      const u = swing / 0.18;
      const e = 1 - Math.pow(1 - u, 2);
      rot = -0.78 * swDir * e;
      wrist = -0.68 * swDir * e;
    } else if (swing < 0.34) {
      const u = (swing - 0.18) / 0.16;
      const e = 1 - Math.pow(1 - u, 4);
      rot = (-0.78 + 1.56 * e) * swDir;
      wrist = (-0.68 + 1.38 * e) * swDir;
    } else if (swing < 0.64) {
      const u = (swing - 0.34) / 0.30;
      rot = (0.78 - 0.10 * u) * swDir;
      wrist = (0.70 - 0.14 * u) * swDir;
    } else {
      const u = (swing - 0.64) / 0.36;
      const e = 1 - (u * u * (3 - 2 * u));
      rot = 0.68 * swDir * e;
      wrist = 0.56 * swDir * e;
    }
    activeWeaponRot = rot;
    meleeWristRot = wrist;
    ctx.rotate(rot * (facingLeft ? -1 : 1));
  } else if (isJavThrusting) {
    // Crisp straight polearm thrust: minimal tilt, clean pull-back -> rocket thrust -> retract
    ctx.rotate(f.angle);
    const jp = javP;
    const jDir = comboStep === 1 ? -1 : 1;
    let rot = 0;
    if (jp < 0.16) rot = -0.07 * jDir * (jp / 0.16);
    else if (jp < 0.36) rot = -0.07 * jDir * (1 - (jp - 0.16) / 0.20);
    activeWeaponRot = rot;
    ctx.rotate(rot * (facingLeft ? -1 : 1));
  } else if (f.emote === "wave") {
    const en = (typeof window !== "undefined" && window._emoteAnimTime) || now;
    ctx.rotate(-Math.PI * 0.55 + Math.sin(en * 0.024) * 0.45);
  } else if (f.emote === "taunt") {
    const en = (typeof window !== "undefined" && window._emoteAnimTime) || now;
    ctx.rotate(-Math.PI * 0.25 + Math.sin(en * 0.032) * 0.45);
  } else if (f.emote === "sit") {
    ctx.rotate(Math.PI * 0.18);
  } else if (f.emote === "bow") {
    const en = (typeof window !== "undefined" && window._emoteAnimTime) || now;
    ctx.rotate(Math.PI * 0.12 + Math.sin(en * 0.028) * 0.06);
  } else if (f.emote === "dance") {
    const en = (typeof window !== "undefined" && window._emoteAnimTime) || now;
    ctx.rotate(-Math.PI * 0.12 + Math.sin(en * 0.016) * 0.25);
  } else if (activePunchType === "punch" || activePunchType === "heavy_punch") {
    const isHeavy = activePunchType === "heavy_punch";
    ctx.rotate(f.angle);
    const punchT = activePunchP;
    let rot = 0;
    let wrist = 0;
    if (isHeavy) {
      // Clean straight heavy stab: zero arm spinning, crisp slight wrist cock on windup
      if (punchT < 0.24) wrist = -0.12 * (punchT / 0.24);
      else if (punchT < 0.38) wrist = -0.12 * (1 - (punchT - 0.24) / 0.14);
    } else {
      // Fast forward-back jab + tiny crisp diagonal flick (no giant arm rotation!)
      const kDir = comboStep === 1 ? -1 : 1;
      if (punchT < 0.08) {
        const u = punchT / 0.08;
        rot = -0.18 * kDir * u;
        wrist = -0.22 * kDir * u;
      } else if (punchT < 0.30) {
        const u = (punchT - 0.08) / 0.22;
        const e = 1 - Math.pow(1 - u, 3);
        rot = (-0.18 + 0.42 * e) * kDir;
        wrist = (-0.22 + 0.54 * e) * kDir;
      } else {
        const u = (punchT - 0.30) / 0.70;
        const e = 1 - (u * u * (3 - 2 * u));
        rot = 0.24 * kDir * e;
        wrist = 0.32 * kDir * e;
      }
    }
    activeWeaponRot = rot;
    meleeWristRot = wrist;
    ctx.rotate(rot * (facingLeft ? -1 : 1));
  } else {
    ctx.rotate(effAimAngle);
  }
  if (facingLeft && !_ALL_EM.includes(f.emote)) ctx.scale(1, -1);
  let recoil = f.weapon && f.weapon.type !== "laser" ? -8 * (f._fireKick || 0) : 0;
  if (f.weapon && f.weapon.type === "bow") {
    recoil = bowRecoil;
  }
  if (!f.weapon && (activePunchType === "punch" || activePunchType === "heavy_punch")) {
    const isHeavy = activePunchType === "heavy_punch";
    const punchT = activePunchP;
    if (isHeavy) {
      if (punchT < 0.24) recoil = -10 * (1 - Math.pow(1 - punchT / 0.24, 2));
      else if (punchT < 0.38) recoil = -10 + 34 * (1 - Math.pow(1 - (punchT - 0.24) / 0.14, 4));
      else if (punchT < 0.58) recoil = 24 - 3 * ((punchT - 0.38) / 0.20);
      else recoil = 21 * (1 - Math.pow((punchT - 0.58) / 0.42, 2));
    } else {
      if (punchT < 0.08) recoil = -3 * (punchT / 0.08);
      else if (punchT < 0.30) recoil = -3 + 15 * (1 - Math.pow(1 - (punchT - 0.08) / 0.22, 3));
      else recoil = 12 * (1 - Math.pow((punchT - 0.30) / 0.70, 2));
    }
  }
  if (isJavThrusting) {
    const jp = javP;
    if (jp < 0.16) recoil = -10 * (1 - Math.pow(1 - jp / 0.16, 2));
    else if (jp < 0.34) recoil = -10 + 36 * (1 - Math.pow(1 - (jp - 0.16) / 0.18, 4));
    else if (jp < 0.52) recoil = 26 - 3 * ((jp - 0.34) / 0.18);
    else recoil = 23 * (1 - Math.pow((jp - 0.52) / 0.48, 2));
  }
  if (isSwordSwinging) {
    const sw = swordSwingP;
    if (sw < 0.18) recoil = -5 * (1 - Math.pow(1 - sw / 0.18, 2));
    else if (sw < 0.34) recoil = -5 + 16 * (1 - Math.pow(1 - (sw - 0.18) / 0.16, 4));
    else if (sw < 0.64) recoil = 11 - 2.5 * ((sw - 0.34) / 0.30);
    else recoil = 8.5 * (1 - Math.pow((sw - 0.64) / 0.36, 2));
  }
  const hideWeapon = f._hideWeapon || _ALL_EM.includes(f.emote);
  let fireRecoilX = 0, fireRecoilAngle = 0;
  const isMeleeWep = f.weapon && (f.weapon.type === "sword" || f.weapon.type === "melee_sword" || f.weapon.type === "javelin" || f.weapon.type === "melee_javelin" || f.weapon.type === "hammer" || f.weapon.type === "lightning_staff" || f.weapon.type === "rocket");
  const fireDur = (typeof window !== "undefined" && window._isSlowMoActive) ? 760 : 190;
  if (!isMeleeWep && f.lastFireTime && now - f.lastFireTime < fireDur) {
    const t = (now - f.lastFireTime) / fireDur;
    const recoilIntensity = Math.max(f._fireKick || 0, Math.sin(t * Math.PI) * Math.exp(-t * 1.4));
    fireRecoilX = f.weapon && f.weapon.type === "laser" ? -1.5 * recoilIntensity : -10 * recoilIntensity;
    fireRecoilAngle = f.weapon && f.weapon.type === "laser" ? 0 : -0.06 * recoilIntensity;
  }
  let specialRot = meleeWristRot || 0;
  let specialOffX = 0;
  let specialOffY = 0;
  let hammerGhost = null;
  if (f.weapon && f.weapon.type === "hammer") {
    if (f.hammerCharge > 0) {
      const k = Math.min(1, f.hammerCharge);
      const ease = k * k * (3 - 2 * k);
      specialRot = -0.35 - 1.95 * ease;
      specialOffX = -5 * ease;
      specialOffY = -4 * ease;
    } else if ((f.anim === "hammer_swing" || f.anim === "hammer_heavy") && f.animT > 0) {
      const isHeavy = f.anim === "hammer_heavy";
      const total = isHeavy ? 20 : 14;
      const p = Math.max(0, Math.min(1, 1 - smoothAnimT / total));
      const startA = isHeavy ? -2.3 : -1.25;
      const endA = isHeavy ? 0.95 : 0.75;
      if (p < 0.42) {
        const sw = p / 0.42;
        const e = sw * sw * (2.2 - 1.2 * sw);
        specialRot = startA + (endA - startA) * Math.min(1, e);
        specialOffX = (isHeavy ? 14 : 9) * sw;
        specialOffY = 3 * sw;
        hammerGhost = { startA, curA: specialRot, isHeavy };
      } else {
        const rec = (p - 0.42) / 0.58;
        const e = 1 - Math.pow(1 - rec, 2);
        specialRot = endA + (-0.35 - endA) * e;
        specialOffX = (isHeavy ? 14 : 9) * (1 - e);
        specialOffY = 3 * (1 - e);
      }
    } else {
      specialRot = -0.35;
    }
  } else if (f.weapon && f.weapon.type === "lightning_staff") {
    if (f.lightningCharge > 0) {
      const lk = Math.min(1, f.lightningCharge);
      specialRot = -0.25 - 1.15 * (1 - Math.pow(1 - lk, 3));
      specialOffY = -6 * lk;
    } else if (pState.lightCastMs && now - pState.lightCastMs < 360) {
      const u = (now - pState.lightCastMs) / 360;
      if (u < 0.22) {
        const t = u / 0.22;
        const e = 1 - Math.pow(1 - t, 3);
        specialRot = -1.4 + 1.78 * e;
        specialOffX = 11 * e;
        specialOffY = -6 + 8 * e;
      } else if (u < 0.46) {
        const vib = Math.sin(now * 0.09) * 0.06 * (1 - (u - 0.22) / 0.24);
        specialRot = 0.38 + vib;
        specialOffX = 11;
        specialOffY = 2;
      } else {
        const t = (u - 0.46) / 0.54;
        const e = t * t * (3 - 2 * t);
        specialRot = 0.38 * (1 - e);
        specialOffX = 11 * (1 - e);
        specialOffY = 2 * (1 - e);
      }
    } else if (pState.lightCancelMs && now - pState.lightCancelMs < 180) {
      const t = (now - pState.lightCancelMs) / 180;
      const e = 1 - t * t * (3 - 2 * t);
      specialRot = (pState.lightCancelFrom || -0.5) * e;
      specialOffY = -4 * e;
    }
  } else if (f.weapon && f.weapon.type === "rocket" && f.lastFireTime && now - f.lastFireTime < 420) {
    const u = (now - f.lastFireTime) / 420;
    if (u < 0.16) {
      const t = u / 0.16;
      const e = 1 - Math.pow(1 - t, 3);
      specialOffX = -15 * e;
      specialOffY = -2 * e;
      specialRot = -0.22 * e;
    } else if (u < 0.36) {
      const vib = Math.sin(now * 0.11) * 1.1 * (1 - (u - 0.16) / 0.2);
      specialOffX = -15 + vib;
      specialOffY = -2;
      specialRot = -0.22;
    } else {
      const t = (u - 0.36) / 0.64;
      const e = t * t * (3 - 2 * t);
      specialOffX = -15 * (1 - e);
      specialOffY = -2 * (1 - e);
      specialRot = -0.22 * (1 - e);
    }
  }
  const curWepType = f.weapon ? f.weapon.type : null;
  let equipAnim = null;
  const applyCycleMotion = (animKind, eu) => {
    const bell = Math.sin(eu * Math.PI);
    equipAnim = { anim: animKind, p: eu };
    if (animKind === "pump_action") {
      specialRot += -0.16 * bell;
      specialOffX += -2.5 * bell;
    } else if (animKind === "bolt_cycle") {
      specialRot += -0.14 * bell;
      specialOffY += 2 * bell;
    } else if (animKind === "slide_rack" || animKind === "charging_handle" || animKind === "bolt_pull") {
      specialRot += -0.2 * bell;
      specialOffX += -2 * bell;
    } else if (animKind === "cylinder_snap") {
      specialRot += 0.22 * bell;
    } else if (animKind === "lever_flick") {
      specialRot += -0.25 * bell;
      specialOffY += -2 * bell;
    } else if (animKind === "heavy_shoulder" || animKind === "heavy_grip") {
      specialRot += 0.16 * bell;
      specialOffY += 4.5 * bell;
    } else if (animKind === "cock_latch" || animKind === "nock_arrow") {
      specialRot += -0.08 * bell;
    }
  };
  if (pState.equipMs && curWepType && !hideWeapon) {
    const spec = typeof getEquipAnimSpec === "function" ? getEquipAnimSpec(curWepType) : null;
    if (spec) {
      const elapsed = now - pState.equipMs;
      if (elapsed >= 0 && elapsed < spec.dur) {
        applyCycleMotion(spec.anim, elapsed / spec.dur);
      }
    }
  }
  if (!equipAnim && curWepType && !hideWeapon && f.lastFireTime) {
    const sinceFire = now - f.lastFireTime;
    if (curWepType === "awp" && sinceFire >= 650 && sinceFire < 1100) {
      applyCycleMotion("bolt_cycle", (sinceFire - 650) / 450);
    } else if (curWepType === "shotgun" && sinceFire >= 450 && sinceFire < 840) {
      applyCycleMotion("pump_action", (sinceFire - 450) / 390);
    } else if (curWepType === "lever" && sinceFire >= 240 && sinceFire < 620) {
      applyCycleMotion("lever_flick", (sinceFire - 240) / 380);
    }
  }
  const isHeavyCarry = curWepType === "awp" || curWepType === "rocket" || curWepType === "hammer";
  const isActivelyUsing = !!(f.lastFireTime && now - f.lastFireTime < 260) || !!(f.hammerCharge > 0) || !!(f.animT > 0 && f.anim && f.anim.includes("hammer"));
  const targetCarry = isHeavyCarry && !isActivelyUsing && f.grounded && Math.abs(f.dx || 0) > 4.2 ? 0.14 + Math.sin(now * 0.018) * 0.032 : 0;
  if (pState.carryTilt === void 0) pState.carryTilt = 0;
  pState.carryTilt += (targetCarry - pState.carryTilt) * (isActivelyUsing ? 0.55 : 0.18);
  specialRot += pState.carryTilt;
  const isSwordOrJav = f.weapon && ["sword", "melee_sword", "javelin", "melee_javelin", "melee_javelin_throw"].includes(f.weapon.type);
  const armLen = (hideWeapon ? 12 : (isSwordOrJav ? 11 : 15) + recoil + fireRecoilX * 0.65 + specialOffX * 0.5) * wepTurnPull;
  const armKick = f.weapon && f.weapon.type === "laser" ? 0 : Math.max(f._fireKick || 0, Math.abs(fireRecoilX) * 0.09);
  if (!hideWeapon) {
    const weaponY = -2 + crouchT * 10;
    let wX = (15 + recoil) * wepTurnPull;
    if (isSwordOrJav) {
      wX = (f.weapon.type === "sword" || f.weapon.type === "melee_sword" ? 16 : 11) + recoil;
      if (isSwordSwinging && f.weapon.type === "sword") {
        const swing = swordSwingP;
        if (swing > 0.10 && swing < 0.52) {
          wX += Math.sin((swing - 0.10) / 0.42 * Math.PI) * 7;
        }
      }
    }
    ctx.translate(wX, weaponY);
    // Slash & thrust VFX are now drawn in world-space via renderMeleeSlashes() so they stay where you struck!
    if (!f.weapon && activePunchType === "heavy_punch" && activePunchP > 0.10 && activePunchP < 0.24 && typeof Cosmetics !== "undefined" && Cosmetics._drawStar4) {
      const gAlpha = Math.sin(((activePunchP - 0.10) / 0.14) * Math.PI);
      ctx.save();
      ctx.globalAlpha = gAlpha * 0.9;
      ctx.fillStyle = "#ffffff";
      Cosmetics._drawStar4(ctx, 16, 0, 5.2 * gAlpha, 1.4 * gAlpha, activePunchP * 10);
      ctx.restore();
    }
    const wepCharge = f.weapon && f.weapon.type === "hammer" ? (f.hammerCharge || 0) : f.weapon && f.weapon.type === "lightning_staff" ? (f.lightningCharge || 0) : curBowCharge;
    const wepOpts = {
      charge: wepCharge,
      vib: bowVib,
      accent: drawColor,
      ammo: f.weapon ? f.weapon.ammo : 1,
      empty: !!(f.weapon && f.weapon.type === "harpoon" && (f.weapon.ammo === 0 || f.harpoonTether)),
      reel: !!(f.harpoonTether && f.harpoonTether.r > 0),
      hp: Math.max(0, Math.min(1, (f.health || 0) / (f.maxHealth || 100)))
    };
    if (hammerGhost && f.weapon) {
      for (let g = 3; g >= 1; g--) {
        ctx.save();
        ctx.globalAlpha = 0.24 - g * 0.055;
        ctx.translate(fireRecoilX + specialOffX * (1 - g * 0.15), specialOffY);
        ctx.rotate(fireRecoilAngle + hammerGhost.curA - (hammerGhost.curA - hammerGhost.startA) * (g * 0.18));
        drawWeaponModel("hammer", Object.assign({}, wepOpts, { charge: hammerGhost.isHeavy ? 1 : 0.35 }));
        ctx.restore();
      }
    }
    ctx.save();
    ctx.translate(fireRecoilX + specialOffX, specialOffY);
    ctx.rotate(fireRecoilAngle + specialRot);
    if (f.weapon) {
      if (f.weapon.type === "awp") {
        f._awpLaserRot = (fireRecoilAngle + specialRot) * (facingLeft ? -1 : 1);
        f._awpLaserOffX = recoil + fireRecoilX + specialOffX;
        f._awpLaserOffY = specialOffY;
      }
      ctx.save();
      ctx.scale(wepTurnScaleX, 1);
      drawWeaponModel(f.weapon.type, wepOpts);
      ctx.restore();
      // Draw front/trigger arm AFTER weapon model so the arm wraps cleanly OVER the stock/grip!
      ctx.save();
      ctx.rotate(-(fireRecoilAngle + specialRot));
      ctx.translate(-(fireRecoilX + specialOffX) - wX, -specialOffY - weaponY);
      const exactFrontArmX = wX + fireRecoilX + specialOffX;
      const armTotalAngle = effAimAngle + activeWeaponRot * (facingLeft ? -1 : 1);
      drawPremiumWeaponArm(ctx, exactFrontArmX, crouchT, drawColor, f.perk || "none", f.weapon, facingLeft, armTotalAngle, f.emote, fireRecoilAngle + specialRot, armKick, equipAnim, "front", absFace, specialOffY, f._animShoulder);
      ctx.restore();
      if (typeof drawWeaponGripHands === "function") {
        ctx.save();
        ctx.scale(wepTurnScaleX, 1);
        drawWeaponGripHands(ctx, null, null, f.perk || "none", f.weapon, f.emote, equipAnim);
        ctx.restore();
      }
    } else if (!f._lobbyPreview && f.perk !== "martial_artist" && !f.jg && (f.anim === "punch" || f.weapon === null)) {
      ctx.save();
      ctx.scale(wepTurnScaleX, 1);
      drawWeaponModel("knife", wepOpts);
      ctx.restore();
      ctx.save();
      ctx.rotate(-(fireRecoilAngle + specialRot));
      ctx.translate(-(fireRecoilX + specialOffX) - wX, -specialOffY - weaponY);
      const knifeArmAngle = effAimAngle + activeWeaponRot * (facingLeft ? -1 : 1);
      drawPremiumWeaponArm(ctx, armLen, crouchT, drawColor, f.perk || "none", null, facingLeft, knifeArmAngle, f.emote, specialRot, armKick, equipAnim, "front", absFace, 0, f._animShoulder);
      ctx.restore();
      if (typeof drawWeaponGripHands === "function") {
        ctx.save();
        ctx.scale(wepTurnScaleX, 1);
        drawWeaponGripHands(ctx, null, null, f.perk || "none", { type: "knife" }, f.emote);
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.rotate(-(fireRecoilAngle + specialRot));
      ctx.translate(-(fireRecoilX + specialOffX) - wX, -specialOffY - weaponY);
      const unarmedArmAngle = effAimAngle + activeWeaponRot * (facingLeft ? -1 : 1);
      drawPremiumWeaponArm(ctx, armLen, crouchT, drawColor, f.perk || "none", null, facingLeft, unarmedArmAngle, f.emote, specialRot, armKick, equipAnim, "front", absFace, 0, f._animShoulder);
      ctx.restore();
    }
    let nozzleX = 0, hasMuzzleFlash = false, muzzleInfo = null;
    if (f.weapon) {
      if (f.weapon.type === "ak47" || f.weapon.type === "m4") {
        nozzleX = f.weapon.type === "ak47" ? 40 : 44;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.assault, duration: 350, frames: 16, w: 128, h: 48, offsetX: 80, offsetY: 17 };
      } else if (f.weapon.type === "awp") {
        nozzleX = 70;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.sniper, duration: 600, frames: 28, w: 160, h: 32, vertical: true, offsetX: 118, offsetY: 9 };
      } else if (f.weapon.type === "pistol") {
        nozzleX = 15;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.pistol, duration: 350, frames: 12, w: 64, h: 32, offsetX: 30, offsetY: 14 };
      } else if (f.weapon.type === "revolver") {
        nozzleX = 24;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.pistol, duration: 350, frames: 12, w: 64, h: 32, offsetX: 30, offsetY: 15 };
      } else if (f.weapon.type === "silenced") {
        nozzleX = 32;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.pistol, duration: 350, frames: 12, w: 64, h: 32, offsetX: 30, offsetY: 14 };
      } else if (f.weapon.type === "smg_m45") {
        nozzleX = 36;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.pistol, duration: 350, frames: 12, w: 64, h: 32, offsetX: 30, offsetY: 14 };
      } else if (f.weapon.type === "smg_ppsh") {
        nozzleX = 43;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.assault, duration: 350, frames: 16, w: 128, h: 48, offsetX: 80, offsetY: 17 };
      } else if (f.weapon.type === "lever" || f.weapon.type === "sks") {
        nozzleX = 46;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.assault, duration: 350, frames: 16, w: 128, h: 48, offsetX: 80, offsetY: 17 };
      } else if (f.weapon.type === "shotgun") {
        nozzleX = 33;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.pistol, duration: 350, frames: 12, w: 64, h: 32, offsetX: 30, offsetY: 12 };
      } else if (f.weapon.type === "rocket") {
        nozzleX = 40;
        hasMuzzleFlash = true;
        muzzleInfo = { sprite: muzzleSprites.assault, duration: 350, frames: 16, w: 128, h: 48, offsetX: 80, offsetY: 17 };
      }
    }
    const muzzleTimeElapsed = now - f.lastFireTime;
    const currentMuzzleDuration = muzzleInfo ? muzzleInfo.duration : 0;
    if (hasMuzzleFlash && muzzleInfo && muzzleTimeElapsed < currentMuzzleDuration) {
      const p = muzzleTimeElapsed / currentMuzzleDuration;
      ctx.save();
      ctx.translate(nozzleX * wepTurnScaleX, -1);
      const isArray = Array.isArray(muzzleInfo.sprite);
      const isComplete = isArray ? muzzleInfo.sprite[0] && muzzleInfo.sprite[0].complete : muzzleInfo.sprite.complete && muzzleInfo.sprite.naturalWidth > 0;
      if (isComplete) {
        const frameIndex = isArray ? Math.floor(now / 20 % muzzleInfo.frames) : Math.floor(p * muzzleInfo.frames);
        const frame = (muzzleInfo.startFrame || 0) + Math.min(frameIndex, muzzleInfo.frames - 1);
        if (isArray) {
          const img = muzzleInfo.sprite[frame];
          if (img && img.complete && img.naturalWidth > 0) {
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = 0.82;
            ctx.rotate(Math.PI / 2);
            ctx.drawImage(img, -60, -120, 120, 120);
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = "source-over";
          }
        } else if (muzzleInfo.vertical) {
          ctx.drawImage(muzzleInfo.sprite, 0, frame * muzzleInfo.h, muzzleInfo.w, muzzleInfo.h, -muzzleInfo.offsetX, -muzzleInfo.offsetY, muzzleInfo.w, muzzleInfo.h);
        } else {
          ctx.drawImage(muzzleInfo.sprite, frame * muzzleInfo.w, 0, muzzleInfo.w, muzzleInfo.h, -muzzleInfo.offsetX, -muzzleInfo.offsetY, muzzleInfo.w, muzzleInfo.h);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  } else if (f._isCatchingPickup && !_ALL_EM.includes(f.emote)) {
    const fp = f._flyingPickup;
    if (fp && typeof drawWeaponModel !== "undefined") {
      const invJugg = isJugg ? 1 / 1.5 : 1;
      ctx.save();
      if (facingLeft) ctx.scale(1, -1);
      ctx.rotate(-effAimAngle);
      if (f._weaponBobY) ctx.translate(0, -f._weaponBobY);
      ctx.translate((fp.x - centerX) * invJugg, (fp.y - centerY) * invJugg);
      if (fp._renderFacingLeft) {
        ctx.scale(-1, 1);
        ctx.rotate(Math.PI - fp.angle);
      } else {
        ctx.rotate(fp.angle);
      }
      drawWeaponModel(fp.wType);
      ctx.restore();
      fp._drawnInChar = true;
    }
    const _catchWX = (isSwordOrJav ? (f.weapon && (f.weapon.type === "sword" || f.weapon.type === "melee_sword") ? 16 : 11) : 15 * wepTurnPull);
    const _catchWY = -2 + crouchT * 10;
    drawPremiumWeaponArm(ctx, _catchWX, crouchT, drawColor, f.perk || "none", f.weapon, facingLeft, effAimAngle, f.emote, 0, 0, null, "front", absFace, 0, f._animShoulder);
    if (typeof drawWeaponGripHands === "function" && f.weapon) {
      ctx.save();
      ctx.translate(_catchWX, _catchWY);
      ctx.scale(wepTurnScaleX, 1);
      drawWeaponGripHands(ctx, null, null, f.perk || "none", f.weapon, f.emote, null);
      ctx.restore();
    }
  }
  ctx.restore();
  }
  if (isPhantom) {
    const shimmerStrength = isMe ? 0.32 : Math.min(0.5, (phantomAlpha - 0.04) * 1.15);
    if (shimmerStrength > 0.02) {
      ctx.save();
      ctx.globalAlpha = shimmerStrength;
      const scanY = -28 + ((now * 0.055) % 58);
      ctx.strokeStyle = isMe ? "rgba(192, 132, 252, 0.85)" : "rgba(165, 243, 252, 0.75)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11, scanY);
      ctx.lineTo(11, scanY);
      ctx.stroke();
      const scanY2 = -28 + ((now * 0.055 + 29) % 58);
      ctx.strokeStyle = "rgba(192, 132, 252, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, scanY2);
      ctx.lineTo(8, scanY2);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (_cWep0 && window._charProf) window._charProf.wep += performance.now() - _cWep0;
  if (_aurasOn && !isEnemyPhantom && typeof Cosmetics !== "undefined" && Cosmetics.drawAuraFront && f.aura && f.aura !== "none") {
    const _cAu1 = window.SS_PERF_LOG ? performance.now() : 0;
    Cosmetics.drawAuraFront(ctx, f.aura, now);
    if (_cAu1 && window._charProf) window._charProf.aura += performance.now() - _cAu1;
  }
  const _showStatusFx = !isEnemyPhantom || phantomAlpha >= 0.16;
  if (_showStatusFx && f.aegis) {
    _drawAegisPlates(ctx, now, cO, "front");
  }
  if (_showStatusFx && f.overdriveDashes > 0) {
    const odCount = Math.min(5, f.overdriveDashes);
    const odBase = now * 0.0042;
    ctx.save();
    for (let oi = 0; oi < odCount; oi++) {
      const ang = odBase + (oi / odCount) * Math.PI * 2;
      if (Math.sin(ang) < 0) continue;
      const ox = Math.cos(ang) * 20;
      const oy = 4 + Math.sin(ang) * 6;
      const sc = 0.85 + Math.sin(ang) * 0.25;
      ctx.fillStyle = "rgba(45, 212, 191, 0.36)";
      ctx.beginPath();
      ctx.arc(ox, oy, 5.8 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2dd4bf";
      ctx.strokeStyle = "#0d0f17";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(ox, oy, 3.6 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ccfbf1";
      ctx.beginPath();
      ctx.arc(ox - 1, oy - 1, 1.3 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (_showStatusFx && f.poison) {
    ctx.save();
    // Rising glossy toxic bubbles
    for (let pi = 0; pi < 5; pi++) {
      const prog = ((now * 0.00095 + pi * 0.21) % 1);
      const px = Math.sin(now * 0.004 + pi * 2.1) * (10 + pi * 1.4);
      const py = 18 - prog * 52;
      const br = (2.1 + prog * 2.4) * (prog > 0.85 ? (1 - prog) / 0.15 : 1);
      if (br <= 0.3) continue;
      ctx.fillStyle = "rgba(74, 222, 128, 0.85)";
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(px, py, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(px - br * 0.32, py - br * 0.32, Math.max(0.6, br * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    // Dripping toxic droplets
    for (let di = 0; di < 2; di++) {
      const dp = ((now * 0.0014 + di * 0.5) % 1);
      const dx = di === 0 ? -7 : 8;
      const dy = -4 + dp * 26;
      ctx.fillStyle = `rgba(132, 204, 22, ${(1 - dp * 0.7).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.8, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (_showStatusFx && f.confusion) {
    ctx.save();
    ctx.translate(0, -37 + cO);
    ctx.strokeStyle = "rgba(253, 224, 71, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 4.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    const starCols = ["#fde047", "#f472b6", "#38bdf8"];
    for (let si = 0; si < 3; si++) {
      const a = now * 0.0055 + si * (Math.PI * 2 / 3);
      const sx = Math.cos(a) * 15;
      const sy = Math.sin(a) * 4.8;
      const sc = 0.75 + (Math.sin(a) + 1) * 0.25;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(now * 0.006 + si);
      ctx.scale(sc, sc);
      ctx.fillStyle = starCols[si];
      ctx.strokeStyle = "#0d0f17";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ka = k * Math.PI / 4;
        const kr = k % 2 === 0 ? 4.6 : 1.9;
        if (k === 0) ctx.moveTo(Math.cos(ka) * kr, Math.sin(ka) * kr);
        else ctx.lineTo(Math.cos(ka) * kr, Math.sin(ka) * kr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  if (_showStatusFx && f.disarm > 0) {
    ctx.save();
    const bob = Math.sin(now * 0.008) * 1.8;
    const dx = 14, dy = -6 + cO + bob;
    ctx.fillStyle = "rgba(15, 17, 24, 0.85)";
    ctx.strokeStyle = "#fb923c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(dx, dy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dx - 4.2, dy - 4.2);
    ctx.lineTo(dx + 4.2, dy + 4.2);
    ctx.stroke();
    ctx.restore();
  }
  if (_showStatusFx && f.jackTimer > 0) {
    ctx.save();
    const urgency = Math.max(0, Math.min(1, 1 - f.jackTimer / 180));
    const flashHz = 0.008 + urgency * 0.032;
    const flash = 0.5 + 0.5 * Math.sin(now * flashHz * Math.PI * 2);
    // Flashing red warning target ring around character
    ctx.strokeStyle = `rgba(239, 68, 68, ${(0.35 + flash * 0.6).toFixed(2)})`;
    ctx.lineWidth = 2.2 + urgency * 1.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, -2 + cO, 24 + flash * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Mini swaying cartoon bomb above head
    const by = -44 + cO + Math.sin(now * 0.012) * 2;
    const sway = Math.sin(now * (0.009 + urgency * 0.018)) * (0.14 + urgency * 0.16);
    ctx.translate(0, by);
    ctx.rotate(sway);
    ctx.fillStyle = flash > 0.65 ? "#dc2626" : "#1e293b";
    ctx.strokeStyle = "#0d0f17";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, 2, 0, Math.PI * 2);
    ctx.fill();
    // Cap + burning fuse
    ctx.fillStyle = "#64748b";
    ctx.fillRect(-2.6, -9.8, 5.2, 3);
    ctx.strokeRect(-2.6, -9.8, 5.2, 3);
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(4, -14, 7, -12);
    ctx.stroke();
    // Crackling fuse spark
    const spR = 2.4 + Math.sin(now * 0.06) * 1.3;
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(7, -12, spR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(7 + Math.cos(now * 0.08) * 2.5, -12 + Math.sin(now * 0.09) * 2.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  f.angle = _origAngle;
  ctx.restore();
}
