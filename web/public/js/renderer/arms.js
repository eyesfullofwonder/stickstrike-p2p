const WEAPON_GRIPS = {
  ak47: { main: [-0.5, 6], off: [20, 2.5] },
  m4: { main: [-2.5, 6.5], off: [20, 2.5] },
  shotgun: { main: [-6, 3.5], off: [17, 3.5] },
  awp: { main: [-5, 5.5], off: [12, 4.5] },
  rocket: { main: [-6.5, 8.5], off: [13.5, 8.5] },
  laser: { main: [-1, 8], off: [15, 5.5] },
  harpoon: { main: [-2.5, 7.5], off: [19, 2] },
  bow: { main: [-3, 0], off: [8.2, 0] },
  pistol: { main: [-1, 5.5] },
  revolver: { main: [-1.5, 5.5] },
  silenced: { main: [-1, 5.5] },
  smg_m45: { main: [-2, 6], off: [13, 3.5] },
  smg_ppsh: { main: [-2.5, 6], off: [15, 3] },
  lever: { main: [-5, 4.5], off: [15, 3] },
  sks: { main: [-4, 5], off: [16, 3] },
  portal_blue: { main: [-4, 4.5] },
  portal_orange: { main: [-4, 4.5] },
  grenade: { main: [-5.5, 4.5] },
  freeze: { main: [-5.5, 4.5] },
  ninjaStar: { main: [-4.5, 2] },
  sword: { main: [-6, 0] },
  melee_sword: { main: [-6, 0] },
  knife: { main: [-2, 0] },
  hammer: { main: [-4, 0], off: [14, 0] },
  lightning_staff: { main: [-2, 0], off: [14, 0] },
  blood_staff: { main: [-2, 0], off: [14, 0] },
  ice_staff: { main: [-2, 0], off: [14, 0] }
};
const EQUIP_HAND_ANIMS = {
  pistol: { anim: "slide_rack", dur: 340 },
  silenced: { anim: "slide_rack", dur: 320 },
  ak47: { anim: "charging_handle", dur: 360 },
  m4: { anim: "charging_handle", dur: 360 },
  shotgun: { anim: "pump_action", dur: 390 },
  awp: { anim: "bolt_cycle", dur: 450 },
  revolver: { anim: "cylinder_snap", dur: 340 },
  smg_m45: { anim: "bolt_pull", dur: 340 },
  smg_ppsh: { anim: "bolt_pull", dur: 340 },
  sks: { anim: "bolt_pull", dur: 350 },
  lever: { anim: "lever_flick", dur: 380 },
  rocket: { anim: "heavy_shoulder", dur: 360 },
  bow: { anim: "nock_arrow", dur: 360 },
  harpoon: { anim: "cock_latch", dur: 360 },
  hammer: { anim: "heavy_grip", dur: 360 }
};
function getEquipAnimSpec(wType) {
  return wType && EQUIP_HAND_ANIMS[wType] || null;
}
function getAnimatedWeaponGrip(weapon, equipAnim) {
  const base = getWeaponGrip(weapon);
  if (weapon && weapon.type === "bow" && (weapon._bowCharge > 0 || weapon._bowVib)) {
    const pullX = -3 - Math.max(0, Math.min(1, weapon._bowCharge || 0)) * 13 + (weapon._bowVib || 0);
    return { main: [pullX, 0], off: [8.2, 0] };
  }
  if (!equipAnim || !equipAnim.anim || equipAnim.p <= 0 || equipAnim.p >= 1) return base;
  const p = equipAnim.p;
  const main = [base.main[0], base.main[1]];
  let off = base.off ? [base.off[0], base.off[1]] : null;
  const bell = Math.sin(p * Math.PI);
  const rack = p < 0.2 ? p / 0.2 : p < 0.58 ? 1 - (p - 0.2) / 0.38 * 0.15 : p < 0.85 ? 0.85 * (1 - (p - 0.58) / 0.27) : 0;
  switch (equipAnim.anim) {
    case "pump_action":
      if (off) {
        const pull = p < 0.14 ? 0 : p < 0.52 ? Math.sin((p - 0.14) / 0.38 * Math.PI * 0.5) : p < 0.9 ? Math.cos((p - 0.52) / 0.38 * Math.PI * 0.5) : 0;
        off[0] -= pull * 10.5;
        off[1] += pull * 0.8;
      }
      break;
    case "bolt_cycle": {
      const up = p < 0.22 ? p / 0.22 : p < 0.78 ? 1 : (1 - p) / 0.22;
      const back = p < 0.22 ? 0 : p < 0.52 ? (p - 0.22) / 0.3 : p < 0.8 ? 1 - (p - 0.52) / 0.28 : 0;
      main[0] += 2.5 * up - 5.5 * back;
      main[1] -= 4.2 * up;
      break;
    }
    case "slide_rack":
      off = [main[0] + 6 - rack * 9.5, main[1] - 7.5 + (1 - bell) * 2.5];
      break;
    case "charging_handle": {
      const up = p < 0.2 ? p / 0.2 : p < 0.8 ? 1 : (1 - p) / 0.2;
      const pull = p > 0.2 && p < 0.78 ? Math.sin((p - 0.2) / 0.58 * Math.PI) : 0;
      main[0] += 3.2 * up - 5.5 * pull;
      main[1] -= 4.2 * up;
      break;
    }
    case "bolt_pull":
      if (off) {
        const reach = bell;
        const pull = p > 0.2 && p < 0.78 ? Math.sin((p - 0.2) / 0.58 * Math.PI) : 0;
        off[0] = off[0] * (1 - reach) + (main[0] + 4 - pull * 7) * reach;
        off[1] = off[1] * (1 - reach) + (main[1] - 5) * reach;
      }
      break;
    case "cylinder_snap":
      if (p > 0.15 && p < 0.82) {
        const t = Math.sin((p - 0.15) / 0.67 * Math.PI);
        off = [main[0] + 5.5, main[1] - 3.5 - t * 2];
      }
      break;
    case "lever_flick": {
      const dip = Math.sin(p * Math.PI);
      main[0] += dip * 4.5;
      main[1] += dip * 6.5;
      break;
    }
    case "cock_latch":
      if (off) {
        const pull = p > 0.15 && p < 0.85 ? Math.sin((p - 0.15) / 0.7 * Math.PI) : 0;
        off[0] -= pull * 8.5;
      }
      break;
    case "nock_arrow":
      main[0] = -3 - bell * 7.5;
      main[1] = -1.5 * bell;
      break;
    case "tech_powerup":
      if (off) {
        off[1] -= bell * 2.5;
      }
      break;
  }
  return off ? { main, off } : { main };
}
function getWeaponGrip(weapon) {
  const wType = weapon && weapon.type;
  return wType && WEAPON_GRIPS[wType] || { main: [0, 0] };
}
function _getGloveColor(perk, weapon) {
  const palette = getCharacterPalette(perk);
  if (perk === "martial_artist") return weapon ? "#e2e8f0" : "#dc2626";
  if (perk === "acrobat") return "#10b981";
  return palette.glove || "#1a1f2d";
}
function _drawGrippingHand(ctx, hx, hy, gloveColor, isBack) {
  const outlineC = "#0d0f17";
  const r = isBack ? 3.1 : 3.4;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.fillStyle = gloveColor;
  ctx.strokeStyle = outlineC;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-r * 1.05, -r * 0.9, r * 2.1, r * 1.85, r * 0.72);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(13,15,23,0.45)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-0.4, -r * 0.55);
  ctx.lineTo(-0.4, r * 0.6);
  ctx.moveTo(1.2, -r * 0.55);
  ctx.lineTo(1.2, r * 0.6);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.35, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
const ALL_EMOTES_SET = ["wave", "taunt", "sit", "bow", "dance", "flip", "flex", "laugh", "salute", "spin"];
function drawWeaponGripHands(ctx, gripX, gripY, perk, weapon, emote, equipAnim) {
  if (ALL_EMOTES_SET.includes(emote)) return;
  const gloveColor = _getGloveColor(perk, weapon);
  const g = getAnimatedWeaponGrip(weapon, equipAnim);
  const mx = gripX !== null && gripX !== void 0 ? gripX : g.main[0];
  const my = gripY !== null && gripY !== void 0 ? gripY : g.main[1];
  if (g.off) {
    _drawGrippingHand(ctx, g.off[0], g.off[1], gloveColor, true);
  }
  _drawGrippingHand(ctx, mx, my, gloveColor, false);
}
function drawStyledIKArm(ctx, rx, ry, hx, hy, perk, weapon, isBack, kick, noHand) {
  const outlineC = "#0d0f17";
  const palette = getCharacterPalette(perk);
  const skinColor = palette.skin;
  const isClassic = !perk || perk === "none";
  const sleeveColor = isClassic ? "#2b3142" : palette.vest || palette.shirt || "#2b3142";
  const backSleeve = isClassic ? "#1e2330" : palette.vestDark || "#1b202c";
  const gloveColor = _getGloveColor(perk, weapon);
  const isShortSleeve = perk === "acrobat" || perk === "martial_artist" || perk === "sprinter";
  const k = Math.max(0, Math.min(1.4, kick || 0));
  const L1 = isBack ? 9.5 : 9.8;
  const L2 = isBack ? 9.5 : 9.6;
  const dx = hx - rx;
  const dy = hy - ry;
  const dist = Math.sqrt(dx * dx + dy * dy) || 0.1;
  const mx = (rx + hx) / 2;
  const my = (ry + hy) / 2;
  // Clockwise perpendicular in right-facing local space:
  // forward (+x) -> elbow down (+y), down (+y) -> elbow back (-x), up (-y) -> elbow forward (+x).
  // Never flips abruptly across dx = 0 when aiming straight down!
  const nx = -dy / dist;
  const ny = dx / dist;
  const maxLen = L1 + L2;
  let offset = 0;
  if (dist < maxLen) {
    const halfD = dist / 2;
    const hSq = L1 * L1 - halfD * halfD;
    if (hSq > 0) offset = Math.min(Math.sqrt(hSq), dist * 0.68);
  }
  const elbowScale = isBack ? 0.78 : 0.62;
  const ex = mx + nx * offset * elbowScale - k * 2.8;
  const ey = my + ny * offset * elbowScale + Math.min(2.2, Math.max(0, (maxLen - dist) * 0.12)) + k * 2.2;
  const upperW = isBack ? 4.4 : 5.1;
  const foreW = isBack ? 3.5 : 4.0;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = outlineC;
  ctx.lineWidth = upperW + 2.8;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.lineWidth = foreW + 2.6;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = isShortSleeve ? skinColor : isBack ? backSleeve : sleeveColor;
  ctx.lineWidth = foreW;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = isBack ? backSleeve : sleeveColor;
  ctx.lineWidth = upperW;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  if (!isBack) {
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rx, ry - 0.8);
    ctx.lineTo(ex, ey - 0.8);
    ctx.stroke();
  }
  if (perk === "tank" && !isBack) {
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(rx, ry, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.arc(rx - 0.8, ry - 1, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if ((perk === "scavenger" || perk === "demolition") && !isBack) {
    ctx.fillStyle = perk === "scavenger" ? "#78350f" : "#334155";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ex, ey, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const wx = ex + (hx - ex) * 0.74;
  const wy = ey + (hy - ey) * 0.74;
  if (perk === "ninja" || perk === "martial_artist") {
    const fAng = Math.atan2(hy - ey, hx - ex);
    ctx.save();
    ctx.translate(ex + (hx - ex) * 0.55, ey + (hy - ey) * 0.55);
    ctx.rotate(fAng);
    ctx.fillStyle = perk === "ninja" ? "#e2e8f0" : "#ef4444";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-2.6, -foreW * 0.52, 5.2, foreW * 1.04, 1);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (perk === "acrobat") {
    ctx.fillStyle = "#10b981";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(wx, wy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (perk === "assassin" && !isBack) {
    const fAng = Math.atan2(hy - ey, hx - ex);
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(fAng);
    ctx.fillStyle = "#312e81";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-2.4, -2.5, 4.8, 5, 1.2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = "#111622";
    ctx.beginPath();
    ctx.arc(wx, wy, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!noHand && !weapon) {
    _drawGrippingHand(ctx, hx, hy, gloveColor, isBack);
  }
  ctx.restore();
}
function drawPremiumWeaponArm(ctx, armLen, isCrouching, drawColor, perk, weapon, facingLeft, totalAngle, emote, extraRot, recoilKick, equipAnim, layer, turnFactor, extraOffY, animShoulder) {
  facingLeft = !!facingLeft;
  totalAngle = Number.isFinite(totalAngle) ? totalAngle : 0;
  const kick = Math.max(0, Math.min(1.4, recoilKick || 0));
  const aimSin = Math.sin(totalAngle);
  const cT = typeof isCrouching === "number" ? isCrouching : (isCrouching ? 1 : 0);
  const baseShY = (animShoulder && Number.isFinite(animShoulder.y)) ? animShoulder.y : (-7.5 + cT * 9.5);
  const shLeanX = (animShoulder && Number.isFinite(animShoulder.leanX)) ? animShoulder.leanX : 0;
  const shoulderY = baseShY + aimSin * 1.6;
  const armDir = facingLeft ? -1 : 1;
  const shPull = Math.abs(aimSin) * 1.6;
  const c = Math.cos(totalAngle);
  const s = Math.sin(totalAngle);
  const hasInvertY = facingLeft && !ALL_EMOTES_SET.includes(emote);
  const toLocalShoulder = (shX, shY) => {
    const rx = shX * c + shY * s;
    let ry = -shX * s + shY * c;
    if (hasInvertY) ry = -ry;
    return [rx, ry];
  };
  const drawSingleIKArm = (rx, ry, hx, hy, isBack) => {
    drawStyledIKArm(ctx, rx, ry, hx, hy, perk, weapon, isBack, kick, false);
  };
  const hy = (-2 + cT * 10) + (extraOffY || 0);
  const g = getAnimatedWeaponGrip(weapon, equipAnim);
  const rot = extraRot || 0;
  const gCos = Math.cos(rot), gSin = Math.sin(rot);
  const tFac = Number.isFinite(turnFactor) ? Math.max(0.05, Math.min(1, turnFactor)) : 1;
  const gxScale = 0.35 + 0.65 * tFac;
  if (layer !== "front" && g.off && !ALL_EMOTES_SET.includes(emote)) {
    const [brx, bry] = toLocalShoulder(shLeanX + armDir * (4.5 - shPull) * tFac, shoulderY + 2.5);
    const ox = g.off[0] * gxScale;
    const fhX = armLen + ox * gCos - g.off[1] * gSin;
    const fhY = hy + ox * gSin + g.off[1] * gCos;
    drawSingleIKArm(brx, bry, fhX, fhY, true);
  }
  if (layer !== "back") {
    const [rx, ry] = toLocalShoulder(shLeanX - armDir * (4.5 - shPull) * tFac, shoulderY + 2.5);
    const mxG = g.main[0] * gxScale;
    const mhX = armLen + mxG * gCos - g.main[1] * gSin;
    const mhY = hy + mxG * gSin + g.main[1] * gCos;
    drawSingleIKArm(rx, ry, mhX, mhY, false);
  }
}
