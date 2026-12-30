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
function _renderCharacterHead(ctx2, f, now, opts) {
  const { headW, headH, perk, outlineC, skinColor, skinShade, accent, drawColor, blink, faceShift, dead } = opts;
  const headBaseColor = perk === "tank" ? "#4a5568" : perk === "ninja" ? "#161530" : perk === "assassin" ? "#1a1d2e" : skinColor;
  ctx2.fillStyle = headBaseColor;
  ctx2.strokeStyle = outlineC;
  ctx2.lineWidth = 2.1;
  _chibiRR(ctx2, -headW * 0.5, -headH * 0.5, headW, headH, 7.8);
  ctx2.fill();
  ctx2.save();
  ctx2.clip();
  if (perk === "none") {
    ctx2.fillStyle = "#252b3b";
    ctx2.beginPath();
    ctx2.ellipse(-2, -8.5, 14.5, 9, -0.1, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = accent;
    ctx2.fillRect(-12, -5.8, 24, 3);
    ctx2.fillStyle = skinShade;
    ctx2.fillRect(-12, 5.8, 24, 4.5);
  } else if (perk === "tank") {
    ctx2.fillStyle = "#334155";
    ctx2.fillRect(-12, 3.5, 24, 7.5);
    ctx2.fillStyle = "#94a3b8";
    ctx2.beginPath();
    ctx2.ellipse(-1, -7.8, 7.5, 2.2, -0.12, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "#0d1320";
    _chibiRR(ctx2, -4.5, -3.6, 16.5, 7.6, 3);
    ctx2.fill();
  } else if (perk === "assassin") {
    ctx2.fillStyle = "#0f111c";
    ctx2.fillRect(-12, -11, 24, 15);
    ctx2.fillStyle = "#25283d";
    ctx2.fillRect(-12, 3.8, 24, 7);
  } else if (perk === "acrobat") {
    ctx2.fillStyle = skinShade;
    ctx2.fillRect(-12, 5.8, 24, 4.5);
    ctx2.fillStyle = "#10b981";
    ctx2.fillRect(-12, -6.2, 24, 3);
  } else if (perk === "scavenger") {
    ctx2.fillStyle = "#b45309";
    ctx2.fillRect(-12, -10.5, 24, 5.2);
    ctx2.fillStyle = skinShade;
    ctx2.fillRect(-12, 5.8, 24, 4.5);
  } else if (perk === "sprinter") {
    ctx2.fillStyle = "#0891b2";
    ctx2.fillRect(-12, -10.5, 24, 4.8);
    ctx2.fillStyle = skinShade;
    ctx2.fillRect(-12, 5.8, 24, 4.5);
  } else if (perk === "vampire") {
    ctx2.fillStyle = "#161421";
    ctx2.beginPath();
    ctx2.moveTo(-12, -11);
    ctx2.lineTo(12, -11);
    ctx2.lineTo(12, -4.5);
    ctx2.lineTo(4, -5.8);
    ctx2.lineTo(1.5, -2.5);
    ctx2.lineTo(-2.5, -5.8);
    ctx2.lineTo(-12, -3.5);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = skinShade;
    ctx2.fillRect(-12, 6.2, 24, 4.5);
  } else if (perk === "martial_artist") {
    ctx2.fillStyle = "#181822";
    ctx2.fillRect(-12, -10.5, 24, 5);
    ctx2.fillStyle = "#dc2626";
    ctx2.fillRect(-12, -6.2, 24, 3);
    ctx2.fillStyle = skinShade;
    ctx2.fillRect(-12, 5.8, 24, 4.5);
  } else if (perk === "demolition") {
    ctx2.fillStyle = "#334155";
    ctx2.fillRect(-12, -11, 24, 7.6);
    ctx2.fillStyle = "#f59e0b";
    ctx2.fillRect(-12, -4.4, 24, 1.8);
    ctx2.fillStyle = skinShade;
    ctx2.fillRect(-12, 5.8, 24, 4.5);
  } else if (perk === "ninja") {
    ctx2.fillStyle = skinColor;
    _chibiRR(ctx2, -2.8, -2.6, 13.8, 6.6, 2.4);
    ctx2.fill();
    ctx2.fillStyle = accent;
    ctx2.fillRect(-12, -6.4, 24, 3.2);
  }
  ctx2.restore();
  ctx2.strokeStyle = outlineC;
  ctx2.lineWidth = 2.1;
  _chibiRR(ctx2, -headW * 0.5, -headH * 0.5, headW, headH, 7.8);
  ctx2.stroke();
  ctx2.save();
  ctx2.translate(faceShift || 0, 0);
  if (perk === "assassin") {
    ctx2.fillStyle = "#151726";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.7;
    ctx2.beginPath();
    ctx2.moveTo(-11.5, -3);
    ctx2.quadraticCurveTo(-14.5, -11.5, -3, -11.5);
    ctx2.lineTo(10, -9.5);
    ctx2.lineTo(10, -5.5);
    ctx2.quadraticCurveTo(0, -8, -11.5, -3);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
  } else if (perk === "acrobat") {
    ctx2.fillStyle = "#ff2e88";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath();
    ctx2.moveTo(-10, -6.5);
    ctx2.lineTo(-13, -12.5);
    ctx2.lineTo(-6, -10);
    ctx2.lineTo(-3, -15);
    ctx2.lineTo(2, -10.2);
    ctx2.lineTo(7, -14);
    ctx2.lineTo(9.5, -6.5);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
  } else if (perk === "scavenger") {
    ctx2.fillStyle = "#78350f";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.5;
    ctx2.fillRect(-11.8, -7.2, 23.6, 3.2);
    ctx2.fillStyle = "#f59e0b";
    ctx2.beginPath();
    ctx2.arc(0.5, -5.8, 3.6, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.stroke();
    ctx2.beginPath();
    ctx2.arc(7.8, -5.8, 3.4, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#fef08a";
    ctx2.beginPath();
    ctx2.arc(1.2, -6.4, 1.3, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.arc(8.4, -6.4, 1.2, 0, Math.PI * 2);
    ctx2.fill();
  } else if (perk === "sprinter") {
    ctx2.fillStyle = "#06b6d4";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.6;
    ctx2.beginPath();
    ctx2.moveTo(-9, -6.5);
    ctx2.lineTo(-17, -11.5);
    ctx2.lineTo(-9, -10);
    ctx2.lineTo(-14, -14.8);
    ctx2.lineTo(-2, -11);
    ctx2.lineTo(8, -10.5);
    ctx2.lineTo(9.5, -6.5);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
  } else if (perk === "martial_artist") {
    const wave = Math.sin(now * 9e-3) * 3;
    ctx2.fillStyle = "#dc2626";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.moveTo(-11, -5.5);
    ctx2.quadraticCurveTo(-18, -5 + wave * 0.5, -23, -2 + wave);
    ctx2.lineTo(-21.5, 1 + wave);
    ctx2.quadraticCurveTo(-16, -2 + wave * 0.4, -11, -3.2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.strokeStyle = "#dc2626";
    ctx2.lineWidth = 1.2;
    ctx2.beginPath();
    ctx2.moveTo(-5.8, 2.5);
    ctx2.lineTo(-3.4, 4.9);
    ctx2.moveTo(-3.4, 2.5);
    ctx2.lineTo(-5.8, 4.9);
    ctx2.stroke();
  } else if (perk === "demolition") {
    ctx2.fillStyle = "rgba(245, 158, 11, 0.72)";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.5;
    _chibiRR(ctx2, -3.5, -9.8, 15.8, 5.2, 2);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "rgba(255,255,255,0.45)";
    ctx2.fillRect(-1.5, -8.8, 11, 1.4);
  } else if (perk === "ninja") {
    ctx2.fillStyle = "#cbd5e1";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.4;
    _chibiRR(ctx2, -2.5, -6.4, 11.2, 3.6, 1);
    ctx2.fill();
    ctx2.stroke();
  }
  if (dead) {
    if (perk === "tank") {
      ctx2.fillStyle = "#1e293b";
      _chibiRR(ctx2, -2.5, -1.8, 13, 4.2, 1.6);
      ctx2.fill();
      ctx2.strokeStyle = "#64748b";
      ctx2.lineWidth = 1.1;
      ctx2.beginPath();
      ctx2.moveTo(1.5, -1.4);
      ctx2.lineTo(4.2, 1.8);
      ctx2.moveTo(4.2, -1.4);
      ctx2.lineTo(1.5, 1.8);
      ctx2.stroke();
    } else if (perk === "sprinter") {
      ctx2.fillStyle = "#0f172a";
      ctx2.strokeStyle = outlineC;
      ctx2.lineWidth = 1.5;
      ctx2.beginPath();
      ctx2.moveTo(-3.5, -2.4);
      ctx2.lineTo(11.8, -2.8);
      ctx2.lineTo(11.2, 3.2);
      ctx2.lineTo(-1.8, 2.8);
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
    ctx2.fillStyle = "rgba(0, 229, 255, 0.32)";
    _chibiRR(ctx2, -2.5, -1.8, 13, 4.2, 1.6);
    ctx2.fill();
    ctx2.fillStyle = accent;
    _chibiRR(ctx2, -1.5, -1, 11, 2.6, 1.2);
    ctx2.fill();
    ctx2.fillStyle = "#ffffff";
    ctx2.fillRect(0, -0.4, 7.5, 1);
  } else if (perk === "assassin") {
    ctx2.fillStyle = "rgba(197, 108, 240, 0.35)";
    ctx2.beginPath();
    ctx2.ellipse(1.2, 0.6, 3.8, 2.6, -0.15, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.ellipse(7.8, 0.6, 3.4, 2.4, -0.15, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = accent;
    ctx2.beginPath();
    ctx2.moveTo(-1.5, 0.2);
    ctx2.lineTo(3.4, -0.8);
    ctx2.lineTo(2.6, 1.8);
    ctx2.lineTo(-0.8, 1.6);
    ctx2.closePath();
    ctx2.fill();
    ctx2.beginPath();
    ctx2.moveTo(5.4, 0.2);
    ctx2.lineTo(9.8, -0.8);
    ctx2.lineTo(9.2, 1.8);
    ctx2.lineTo(6, 1.6);
    ctx2.closePath();
    ctx2.fill();
  } else if (perk === "sprinter") {
    ctx2.fillStyle = "#0f172a";
    ctx2.strokeStyle = outlineC;
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.moveTo(-3.5, -2.4);
    ctx2.lineTo(11.8, -2.8);
    ctx2.lineTo(11.2, 3.2);
    ctx2.lineTo(-1.8, 2.8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = accent;
    ctx2.fillRect(-1.5, -1.4, 11.5, 1.5);
    ctx2.fillStyle = "#ffffff";
    ctx2.fillRect(2.5, -1.2, 5, 0.9);
  } else if (perk === "vampire") {
    if (!blink) {
      ctx2.fillStyle = "#0d0f17";
      _chibiRR(ctx2, -1, -1, 4, 5.2, 1.6);
      ctx2.fill();
      _chibiRR(ctx2, 5.6, -1, 3.8, 5.2, 1.6);
      ctx2.fill();
      ctx2.fillStyle = "#ef4444";
      ctx2.beginPath();
      ctx2.arc(1.2, 1.4, 1.5, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.beginPath();
      ctx2.arc(7.6, 1.4, 1.4, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = "#ffffff";
      ctx2.fillRect(0.6, 0.2, 1.1, 1.1);
      ctx2.fillRect(7.1, 0.2, 1.1, 1.1);
    } else {
      ctx2.strokeStyle = "#0d0f17";
      ctx2.lineWidth = 1.6;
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
      ctx2.fillStyle = "#0d0f17";
      _chibiRR(ctx2, -1, -1, 3.9, 5.2, 1.6);
      ctx2.fill();
      ctx2.fillStyle = "#ffffff";
      ctx2.fillRect(0.7, -0.2, 1.4, 1.8);
      ctx2.fillStyle = "#0d0f17";
      _chibiRR(ctx2, 5.5, -1, 3.9, 5.2, 1.6);
      ctx2.fill();
      ctx2.fillStyle = "#ffffff";
      ctx2.fillRect(7.2, -0.2, 1.4, 1.8);
      ctx2.strokeStyle = "#0d0f17";
      ctx2.lineWidth = 1.5;
      ctx2.beginPath();
      ctx2.moveTo(-2, -2.3);
      ctx2.lineTo(3.4, -1.2);
      ctx2.moveTo(10.2, -2.3);
      ctx2.lineTo(5, -1.2);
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
  if (typeof Cosmetics !== "undefined" && f.hat && f.hat !== "none") {
    const fs = faceShift || 0;
    ctx2.save();
    ctx2.translate(fs * 0.55, -headH * 0.5 + 1 + 26);
    Cosmetics.drawHat(ctx2, f.hat, accent || drawColor, false, now);
    ctx2.restore();
  }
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
  const torsoPitch = pose.torsoPitch, hipY = pose.hipY, shoulderY = pose.shoulderY;
  const ALL_EMOTES = ["sit", "bow", "taunt", "dance", "flip", "wave", "flex", "laugh", "salute", "spin"];
  const canTrackAim = (!f._hideWeapon || f._allowHeadTrack) && f.angle !== void 0 && !ALL_EMOTES.includes(f.emote);
  const rawAimSin = canTrackAim ? Math.sin(f.angle) : 0;
  const targetHeadAim = rawAimSin < 0 ? rawAimSin * 0.34 : rawAimSin * 0.28;
  if (pState.headAim === void 0) pState.headAim = targetHeadAim;
  pState.headAim += (targetHeadAim - pState.headAim) * (1 - Math.exp(-14 * dt));
  const headPitch = pose.headPitch + pState.headAim;
  const isFiringNow = f.lastFireTime && now - f.lastFireTime < 180;
  f._weaponBobY = isFiringNow ? 0 : Math.max(-1.8, Math.min(1.8, (shoulderY - (isCrouching ? 1.5 : -10.2)) * 0.45));
  const lFootX = pose.lFootX, lFootY = pose.lFootY, lKnee = pose.lKnee;
  const rFootX = pose.rFootX, rFootY = pose.rFootY, rKnee = pose.rKnee;
  const bShX = pose.bShX, bShY = pose.bShY, bElbX = pose.bElbX, bElbY = pose.bElbY, bHandX = pose.bHandX, bHandY = pose.bHandY;
  const fShX = pose.fShX, fShY = pose.fShY, fElbX = pose.fElbX, fElbY = pose.fElbY, fHandX = pose.fHandX, fHandY = pose.fHandY;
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
  const hasTwoHanded = isHoldingWeapon && f.weapon && f.weapon.type === "javelin";
  const hasIkOffHand = isHoldingWeapon && f.weapon && typeof getWeaponGrip === "function" && !!getWeaponGrip(f.weapon).off;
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
    if (typeof _drawGrippingHand === "function") {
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
  const centerX = isJugg ? x + 24 : x + 12;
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
    Cosmetics.drawAuraBack(ctx, f.aura, now);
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
  pState.comboStep = 0;
  const rawAnimT = f.animT || 0;
  if (pState.lastAnim !== f.anim || rawAnimT > (pState.lastAnimT || 0) + 1) {
    pState.smoothAnimT = rawAnimT;
  } else {
    pState.smoothAnimT = (pState.smoothAnimT ?? rawAnimT) + (rawAnimT - (pState.smoothAnimT ?? rawAnimT)) * Math.min(1, dt * (_slowMoOn ? 4.5 : 22));
  }
  const smoothAnimT = pState.smoothAnimT ?? rawAnimT;
  if (f.anim === "sword_swing" && (pState.lastAnim !== "sword_swing" || rawAnimT > (pState.lastAnimT || 0) + 3)) {
    pState.swordStartMs = now;
    pState.swordSmoothP = 0;
  }
  if (f.anim === "sword_swing") {
    pState.swordSmoothP = Math.min(1, (pState.swordSmoothP || 0) + dt * (_slowMoOn ? 1.05 : 4.0));
  } else {
    pState.swordSmoothP = 0;
  }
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
  const comboStep = 0;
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
  if ((!_hideWepPre || f._isCatchingPickup && !_ALL_EM.includes(f.emote)) && f.weapon && typeof getWeaponGrip === "function") {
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
      drawPremiumWeaponArm(ctx, _armLenPre, isCrouching, drawColor, f.perk || "none", f.weapon, facingLeft, effAimAngle, f.emote, _preSpecialRot, f._fireKick || 0, _preEquipAnim, "back", absFace);
      ctx.restore();
    }
  }
  ctx.save();
  const baseScaleX = pState.faceLerp >= 0 ? 1 : -1;
  const shoulderTurn = 0.88 + 0.12 * absFace;
  ctx.scale(baseScaleX * shoulderTurn, 1);
  drawPremiumCharacterBody(ctx, f, animNow, x, y, drawColor);
  ctx.restore();
  ctx.save();
  if (f._weaponBobY) ctx.translate(0, f._weaponBobY);
  const swordSwingP = f.anim === "sword_swing" ? Math.min(1, Math.max(0, pState.swordSmoothP || 0)) : 0;
  let activeWeaponRot = 0;
  if (f.anim === "sword_swing") {
    ctx.rotate(f.angle);
    const swing = swordSwingP;
    let rot = 0;
    if (swing < 0.1) {
      const u = swing / 0.1;
      rot = -0.35 - 0.9 * u;
    } else if (swing < 0.44) {
      const u = (swing - 0.1) / 0.34;
      rot = -1.25 + 2.4 * (1 - Math.pow(1 - u, 3));
    } else if (swing < 0.58) {
      rot = 1.15;
    } else {
      const u = (swing - 0.58) / 0.42;
      rot = 1.15 * (1 - u * u * (3 - 2 * u));
    }
    activeWeaponRot = rot;
    ctx.rotate(rot * (facingLeft ? -1 : 1));
  } else if (f.anim === "javelin_thrust") {
    ctx.rotate(f.angle);
    const jp = Math.min(1, Math.max(0, (12 - smoothAnimT) / 12));
    const isRising = comboStep === 1;
    let rot = 0;
    if (!isRising) {
      rot = jp < 0.25 ? -0.14 * (jp / 0.25) : -0.14 * Math.max(0, 1 - (jp - 0.25) / 0.35);
    } else {
      if (jp < 0.22) rot = 0.15 * (jp / 0.22);
      else if (jp < 0.62) rot = 0.15 - 0.41 * (1 - Math.pow(1 - (jp - 0.22) / 0.4, 3));
      else rot = -0.26 * (1 - (jp - 0.62) / 0.38);
    }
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
  } else if (f.anim === "punch" || f.anim === "heavy_punch") {
    const isHeavy = f.anim === "heavy_punch";
    const duration = isHeavy ? 30 : 15;
    ctx.rotate(f.angle);
    const punchT = Math.min(1, Math.max(0, (duration - smoothAnimT) / duration));
    let rot = 0;
    if (isHeavy) {
      if (punchT < 0.25) rot = -0.12 * (punchT / 0.25);
      else if (punchT < 0.55) rot = -0.12 * (1 - (punchT - 0.25) / 0.3);
      else rot = 0;
    } else {
      const isUp = comboStep === 1;
      if (!isUp) {
        if (punchT < 0.22) rot = -0.8 * (punchT / 0.22);
        else if (punchT < 0.58) rot = -0.8 + 1.9 * (1 - Math.pow(1 - (punchT - 0.22) / 0.36, 3));
        else rot = 1.1 * (1 - Math.pow((punchT - 0.58) / 0.42, 2));
      } else {
        if (punchT < 0.18) rot = 0.85 * (punchT / 0.18);
        else if (punchT < 0.58) rot = 0.85 - 1.8 * (1 - Math.pow(1 - (punchT - 0.18) / 0.4, 3));
        else rot = -0.95 * (1 - Math.pow((punchT - 0.58) / 0.42, 2));
      }
    }
    activeWeaponRot = rot;
    ctx.rotate(rot * (facingLeft ? -1 : 1));
  } else {
    ctx.rotate(effAimAngle);
  }
  if (facingLeft && !_ALL_EM.includes(f.emote)) ctx.scale(1, -1);
  let recoil = f.weapon && f.weapon.type !== "laser" ? -8 * (f._fireKick || 0) : 0;
  if (f.weapon && f.weapon.type === "bow") {
    recoil = bowRecoil;
  }
  if (!f.weapon && (f.anim === "punch" || f.anim === "heavy_punch")) {
    const isHeavy = f.anim === "heavy_punch";
    const duration = isHeavy ? 30 : 15;
    const punchT = Math.min(1, Math.max(0, (duration - smoothAnimT) / duration));
    if (isHeavy) {
      if (punchT < 0.26) recoil = -9 * (punchT / 0.26);
      else if (punchT < 0.56) recoil = -9 + 33 * (1 - Math.pow(1 - (punchT - 0.26) / 0.3, 3));
      else recoil = 24 * (1 - Math.pow((punchT - 0.56) / 0.44, 2));
    } else {
      if (punchT < 0.22) recoil = -3 * (punchT / 0.22);
      else if (punchT < 0.58) recoil = -3 + 11 * Math.sin((punchT - 0.22) / 0.36 * Math.PI);
      else recoil = 0;
    }
  }
  if (f.anim === "javelin_thrust") {
    const jp = Math.min(1, Math.max(0, (12 - smoothAnimT) / 12));
    if (jp < 0.22) recoil = -8 * (jp / 0.22);
    else if (jp < 0.58) recoil = -8 + 32 * (1 - Math.pow(1 - (jp - 0.22) / 0.36, 3));
    else recoil = 24 * (1 - Math.pow((jp - 0.58) / 0.42, 2));
  }
  if (f.anim === "sword_swing") recoil = 4;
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
  let specialRot = 0;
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
    const weaponY = isCrouching ? 8 : -2;
    let wX = (15 + recoil) * wepTurnPull;
    if (isSwordOrJav) {
      wX = (f.weapon.type === "sword" || f.weapon.type === "melee_sword" ? 16 : 11) + recoil;
      if (f.anim === "sword_swing" && f.weapon.type === "sword") {
        const swing = swordSwingP;
        if (swing > 0.08 && swing < 0.56) {
          wX += Math.sin((swing - 0.08) / 0.48 * Math.PI) * 7;
        }
      }
    }
    ctx.translate(wX, weaponY);
    if (f.anim === "sword_swing" && f.animT > 0 && f.weapon && f.weapon.type === "sword") {
      const swing = swordSwingP;
      if (swing > 0.08 && swing < 0.58) {
        const u = (swing - 0.08) / 0.5;
        const cleaveProg = Math.min(1, u * 1.45);
        const cleaveAlpha = u < 0.18 ? u / 0.18 : 1 - (u - 0.18) / 0.82;
        ctx.save();
        ctx.translate(-wX, -weaponY);
        ctx.rotate(-activeWeaponRot);
        const aStart = -1.16 + 0.55 * cleaveProg;
        const aEnd = -1.12 + 2.24 * cleaveProg;
        const span = aEnd - aStart;
        if (span > 0.06) {
          ctx.globalAlpha = cleaveAlpha * 0.52;
          ctx.fillStyle = drawColor;
          _drawTaperedCrescent(ctx, 10, 0, 52, 15, aStart, aEnd, 16);
          ctx.globalAlpha = cleaveAlpha * 0.82;
          ctx.fillStyle = "#bae6fd";
          _drawTaperedCrescent(ctx, 10, 0, 52, 9, aStart + span * 0.18, aEnd, 14);
          ctx.globalAlpha = cleaveAlpha;
          ctx.fillStyle = "#ffffff";
          _drawTaperedCrescent(ctx, 10, 0, 52, 4.5, aStart + span * 0.36, aEnd, 12);
          if (span > 0.14) {
            ctx.lineCap = "round";
            ctx.globalAlpha = cleaveAlpha * 0.85;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(10, 0, 56, aStart + span * 0.25, aEnd, false);
            ctx.stroke();
          }
          if (typeof Cosmetics !== "undefined" && Cosmetics._drawStar4) {
            ctx.globalAlpha = cleaveAlpha;
            ctx.fillStyle = "#fef08a";
            Cosmetics._drawStar4(ctx, 10 + Math.cos(aEnd) * 52, Math.sin(aEnd) * 52, 4.4, 1.3, cleaveProg * 8);
          }
        }
        ctx.restore();
      }
      if (swing > 0.1 && swing < 0.46 && typeof drawWeaponModel === "function") {
        for (let g = 1; g <= 2; g++) {
          ctx.save();
          ctx.globalAlpha = 0.26 - g * 0.09;
          ctx.translate(-wX, -weaponY);
          ctx.rotate(-g * 0.28);
          ctx.translate(wX, weaponY);
          drawWeaponModel("sword", { accent: drawColor });
          ctx.restore();
        }
      }
    }
    if (f.anim === "javelin_thrust" && f.animT > 0 && f.weapon && ["javelin", "melee_javelin", "melee_javelin_throw"].includes(f.weapon.type)) {
      const jp = Math.min(1, Math.max(0, (12 - smoothAnimT) / 12));
      if (jp > 0.2 && jp < 0.72) {
        const u = (jp - 0.2) / 0.52;
        const thrustAlpha = Math.sin(u * Math.PI);
        ctx.save();
        ctx.globalAlpha = thrustAlpha * 0.85;
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(46 + u * 12, 0, 2.8 + u * 2.5, 6 + u * 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = thrustAlpha * 0.72;
        ctx.fillStyle = drawColor;
        _drawSpeedNeedle(ctx, 32, 0, 82 + u * 10, 0, 5.2);
        ctx.globalAlpha = thrustAlpha;
        ctx.fillStyle = "#ffffff";
        _drawSpeedNeedle(ctx, 40, 0, 79 + u * 10, 0, 2.4);
        ctx.globalAlpha = thrustAlpha * 0.88;
        ctx.fillStyle = "#e0f2fe";
        _drawSpeedNeedle(ctx, 18 - u * 6, -8, 62 + u * 6, -4.5, 1.3);
        _drawSpeedNeedle(ctx, 14 - u * 4, 8.5, 60 + u * 8, 4.8, 1.3);
        ctx.fillStyle = "#ffffff";
        _drawSpeedNeedle(ctx, 28, -12, 56 + u * 10, -8.5, 0.9);
        _drawSpeedNeedle(ctx, 26, 12, 54 + u * 10, 8.5, 0.9);
        ctx.restore();
      }
    }
    if (!f.weapon && (f.anim === "punch" || f.anim === "heavy_punch") && f.animT > 0) {
      const isHeavy = f.anim === "heavy_punch";
      const duration = isHeavy ? 30 : 15;
      const punchT = Math.min(1, Math.max(0, (duration - smoothAnimT) / duration));
      if (!isHeavy && punchT > 0.18 && punchT < 0.72) {
        const u = (punchT - 0.18) / 0.54;
        const slashProg = Math.min(1, u * 1.3);
        const slashAlpha = Math.sin(u * Math.PI);
        const isUp = comboStep === 1;
        const dir = isUp ? -1 : 1;
        ctx.save();
        ctx.rotate(-activeWeaponRot);
        const aStart = -1 + 0.35 * slashProg;
        const aEnd = -0.9 + 2.15 * slashProg;
        const kSpan = aEnd - aStart;
        if (kSpan > 0.06) {
          ctx.globalAlpha = slashAlpha * 0.68;
          ctx.fillStyle = drawColor;
          _drawTaperedCrescent(ctx, 0, 0, 28, 7.8, aStart, aEnd, 14);
          ctx.globalAlpha = slashAlpha;
          ctx.fillStyle = "#ffffff";
          _drawTaperedCrescent(ctx, 0, 0, 28, 3.8, aStart + kSpan * 0.2, aEnd, 12);
          if (kSpan > 0.14) {
            ctx.globalAlpha = slashAlpha * 0.78;
            ctx.strokeStyle = "#e0f2fe";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, 32, aStart + kSpan * 0.28, aEnd, false);
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (isHeavy && punchT > 0.24 && punchT < 0.66) {
        const u = (punchT - 0.24) / 0.42;
        const stabAlpha = Math.sin(u * Math.PI);
        ctx.save();
        ctx.globalAlpha = stabAlpha * 0.85;
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(12 + u * 6, 0, 2.2 + u * 2, 5 + u * 7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = stabAlpha * 0.8;
        ctx.fillStyle = drawColor;
        _drawSpeedNeedle(ctx, 2, 0, 36 + u * 6, 0, 4.5);
        ctx.globalAlpha = stabAlpha;
        ctx.fillStyle = "#ffffff";
        _drawSpeedNeedle(ctx, 6, 0, 34 + u * 6, 0, 2);
        ctx.globalAlpha = stabAlpha * 0.85;
        ctx.fillStyle = "#e0f2fe";
        _drawSpeedNeedle(ctx, -6, -6.5, 24 + u * 5, -3.5, 1);
        _drawSpeedNeedle(ctx, -8, 6.5, 22 + u * 6, 3.5, 1);
        ctx.restore();
      }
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
      drawPremiumWeaponArm(ctx, exactFrontArmX, isCrouching, drawColor, f.perk || "none", f.weapon, facingLeft, effAimAngle, f.emote, fireRecoilAngle + specialRot, armKick, equipAnim, "front", absFace, specialOffY);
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
      drawPremiumWeaponArm(ctx, armLen, isCrouching, drawColor, f.perk || "none", null, facingLeft, f.angle, f.emote, specialRot, armKick, equipAnim, "front", absFace);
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
      drawPremiumWeaponArm(ctx, armLen, isCrouching, drawColor, f.perk || "none", null, facingLeft, f.angle, f.emote, specialRot, armKick, equipAnim, "front", absFace);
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
            ctx.globalCompositeOperation = "screen";
            ctx.rotate(Math.PI / 2);
            ctx.drawImage(img, -60, -120, 120, 120);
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
    const _catchWY = isCrouching ? 8 : -2;
    drawPremiumWeaponArm(ctx, _catchWX, isCrouching, drawColor, f.perk || "none", f.weapon, facingLeft, effAimAngle, f.emote, 0, 0, null, "front", absFace, 0);
    if (typeof drawWeaponGripHands === "function" && f.weapon) {
      ctx.save();
      ctx.translate(_catchWX, _catchWY);
      ctx.scale(wepTurnScaleX, 1);
      drawWeaponGripHands(ctx, null, null, f.perk || "none", f.weapon, f.emote, null);
      ctx.restore();
    }
  }
  ctx.restore();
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
  if (_aurasOn && !isEnemyPhantom && typeof Cosmetics !== "undefined" && Cosmetics.drawAuraFront && f.aura && f.aura !== "none") {
    Cosmetics.drawAuraFront(ctx, f.aura, now);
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
