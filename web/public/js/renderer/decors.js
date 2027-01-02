// Modular theme-aware decor & platform surface renderer for StickStrike.
// Keeps prop and surface-detail drawing out of client.js.

function _getDecorPalette(theme) {
  const th = theme || "nature";
  if (th === "desert" || th === "rocky_pass") {
    return {
      rBase: "#543222", rLit: "#855237", rDark: "#361e14", rRim: "#c7895f", rCap: null,
      bDark: "#332218", bMid: "#523826", bLit: "#704d34",
      lDark: "#323b22", lMid: "#4d5932", lLit: "#6e7e46", lRim: "#a3b36d",
      accent: "#d6b06b", glow: "rgba(253, 186, 116, 0.24)"
    };
  }
  if (th === "volcano") {
    return {
      rBase: "#241d1e", rLit: "#3d2f2f", rDark: "#161112", rRim: "#8a5343", rCap: null,
      bDark: "#1c1616", bMid: "#2d2321", bLit: "#453430",
      lDark: "#261f1f", lMid: "#3d312f", lLit: "#54413c", lRim: "#8a6252",
      accent: "#fb923c", glow: "rgba(255, 130, 50, 0.28)"
    };
  }
  if (th === "ice") {
    return {
      rBase: "#2a3e52", rLit: "#4b6982", rDark: "#1a2836", rRim: "#b7def5", rCap: "#d8edf9",
      bDark: "#1e2630", bMid: "#32404f", bLit: "#4a5f75",
      lDark: "#18333e", lMid: "#264e5c", lLit: "#3a7082", lRim: "#cce6f5",
      accent: "#e0f2fe", glow: "rgba(145, 220, 255, 0.28)"
    };
  }
  if (th === "haunted_forest" || th === "ghost_forest") {
    return {
      rBase: "#262e36", rLit: "#3f4c59", rDark: "#192026", rRim: "#7b8d9c", rCap: "#2d4a43",
      bDark: "#1c191f", bMid: "#2d2830", bLit: "#453e4a",
      lDark: "#0f2422", lMid: "#1a3c37", lLit: "#295c52", lRim: "#5e9e82",
      accent: "#a3e635", glow: "rgba(163, 230, 53, 0.22)"
    };
  }
  if (th === "dungeon" || th === "dark" || th === "treasure_hoard") {
    return {
      rBase: "#2c2938", rLit: "#454059", rDark: "#1b1924", rRim: "#9f94bd", rCap: null,
      bDark: "#1d1a26", bMid: "#2f2b3d", bLit: "#49435e",
      lDark: "#1a2429", lMid: "#26363d", lLit: "#384e57", lRim: "#7ca1ad",
      accent: th === "treasure_hoard" ? "#fde047" : "#c4b5fd",
      glow: th === "treasure_hoard" ? "rgba(250, 204, 21, 0.24)" : "rgba(196, 181, 253, 0.22)"
    };
  }
  if (th === "industrial" || th === "military" || th === "urban" || th === "night_town" || th === "neon" || th === "scifi_lab") {
    const isNeon = th === "neon";
    const isLab = th === "scifi_lab";
    return {
      rBase: "#2b313a", rLit: "#434c59", rDark: "#1a1e24", rRim: isNeon ? "#38bdf8" : isLab ? "#5eead4" : "#8896a8", rCap: null,
      bDark: "#1e2229", bMid: "#2f3540", bLit: "#485263",
      lDark: "#1d2b2b", lMid: "#2b423f", lLit: "#3e5e59", lRim: "#79b0a6",
      accent: isNeon ? "#f472b6" : isLab ? "#5eead4" : "#fbbf24",
      glow: isNeon ? "rgba(56, 189, 248, 0.24)" : isLab ? "rgba(94, 234, 212, 0.24)" : "rgba(251, 191, 36, 0.22)"
    };
  }
  return {
    rBase: "#343f48", rLit: "#566775", rDark: "#222a32", rRim: "#8ea2ad", rCap: "#2d6342",
    bDark: "#2c1d13", bMid: "#4a3120", bLit: "#69462f",
    lDark: "#143d2a", lMid: "#1f613f", lLit: "#338c5a", lRim: "#5bb87c",
    accent: "#c45b4d", glow: "rgba(254, 240, 138, 0.20)"
  };
}

function _drawDecorCluster(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function _drawShadow(ctx, rx, ry) {
  ctx.fillStyle = "rgba(0,0,0,0.26)";
  ctx.beginPath();
  ctx.ellipse(0, 1, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function _decorHash(x, y) {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// ---------- Core Decors ----------

function _drawRockDecor(ctx, d, pal) {
  ctx.save();
  ctx.globalAlpha = 0.78;
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 80) / 80, (d.h || 80) / 80);
  _drawShadow(ctx, 42, 6);
  ctx.fillStyle = pal.rBase;
  ctx.beginPath();
  ctx.moveTo(-40, 0); ctx.lineTo(-35, -18); ctx.lineTo(-24, -33); ctx.lineTo(-10, -44);
  ctx.lineTo(10, -47); ctx.lineTo(25, -37); ctx.lineTo(36, -19); ctx.lineTo(39, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.rLit;
  ctx.beginPath();
  ctx.moveTo(-35, -18); ctx.lineTo(-24, -33); ctx.lineTo(-10, -44); ctx.lineTo(10, -47);
  ctx.lineTo(2, -26); ctx.lineTo(-14, -14); ctx.lineTo(-28, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.rDark;
  ctx.beginPath();
  ctx.moveTo(10, -47); ctx.lineTo(25, -37); ctx.lineTo(36, -19); ctx.lineTo(39, 0);
  ctx.lineTo(10, 0); ctx.lineTo(2, -26);
  ctx.closePath(); ctx.fill();
  if (pal.rCap) {
    ctx.fillStyle = pal.rCap;
    ctx.beginPath();
    ctx.moveTo(-24, -33); ctx.lineTo(-10, -44); ctx.lineTo(10, -47); ctx.lineTo(22, -39);
    ctx.lineTo(16, -34); ctx.lineTo(4, -40); ctx.lineTo(-12, -35); ctx.lineTo(-20, -28);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = pal.rRim; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-34, -18); ctx.lineTo(-24, -33); ctx.lineTo(-10, -44); ctx.lineTo(10, -47); ctx.lineTo(22, -39);
  ctx.stroke();
  ctx.strokeStyle = "#11161d"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-40, 0); ctx.lineTo(-35, -18); ctx.lineTo(-24, -33); ctx.lineTo(-10, -44);
  ctx.lineTo(10, -47); ctx.lineTo(25, -37); ctx.lineTo(36, -19); ctx.lineTo(39, 0);
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = "rgba(10,14,20,0.52)"; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(2, -26); ctx.lineTo(-6, -16); ctx.lineTo(-3, -6);
  ctx.moveTo(2, -26); ctx.lineTo(14, -20);
  ctx.moveTo(-24, -24); ctx.lineTo(-18, -18);
  ctx.stroke();
  ctx.fillStyle = pal.rLit;
  ctx.beginPath();
  ctx.moveTo(31, 0); ctx.lineTo(34, -9); ctx.lineTo(42, -11); ctx.lineTo(47, -5); ctx.lineTo(48, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#11161d"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

function _drawTreeDecor(ctx, d, pal, now) {
  const sway = Math.sin(now * 0.0011 + d.x * 0.025) * 1.5;
  ctx.save();
  ctx.globalAlpha = 0.78;
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 80) / 80, (d.h || 80) / 80);
  _drawShadow(ctx, 24, 5);
  ctx.fillStyle = pal.bMid;
  ctx.beginPath();
  ctx.moveTo(-17, 0); ctx.lineTo(-10, -10); ctx.lineTo(-8, -46); ctx.lineTo(-22, -62);
  ctx.lineTo(-17, -66); ctx.lineTo(-4, -52); ctx.lineTo(4, -52); ctx.lineTo(18, -64);
  ctx.lineTo(22, -59); ctx.lineTo(8, -45); ctx.lineTo(10, -10); ctx.lineTo(18, 0);
  ctx.lineTo(6, 0); ctx.lineTo(3, -5); ctx.lineTo(-4, -5); ctx.lineTo(-6, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.bDark;
  ctx.beginPath();
  ctx.moveTo(1, -52); ctx.lineTo(4, -52); ctx.lineTo(18, -64); ctx.lineTo(22, -59);
  ctx.lineTo(8, -45); ctx.lineTo(10, -10); ctx.lineTo(18, 0); ctx.lineTo(6, 0);
  ctx.lineTo(3, -5); ctx.lineTo(1, -5);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.bLit; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-15, -2); ctx.lineTo(-9, -10); ctx.lineTo(-7, -46); ctx.stroke();
  ctx.strokeStyle = pal.bDark; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-3, -6); ctx.lineTo(-2, -24); ctx.moveTo(-1, -30); ctx.lineTo(-3, -44); ctx.stroke();
  ctx.strokeStyle = "#120d0a"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-10, -10); ctx.lineTo(-8, -46);
  ctx.moveTo(18, 0); ctx.lineTo(10, -10); ctx.lineTo(8, -45); ctx.stroke();
  ctx.translate(sway, 0);
  _drawDecorCluster(ctx, [
    [-50, -56], [-42, -74], [-28, -80], [-20, -104], [0, -116],
    [22, -104], [30, -82], [44, -74], [52, -56], [38, -46],
    [16, -44], [0, -48], [-18, -44], [-40, -46]
  ], pal.lDark);
  ctx.strokeStyle = "#0e1712"; ctx.lineWidth = 2; ctx.stroke();
  _drawDecorCluster(ctx, [[-44, -58], [-36, -73], [-18, -76], [-8, -62], [-22, -52], [-38, -52]], pal.lMid);
  _drawDecorCluster(ctx, [[6, -60], [20, -78], [38, -72], [46, -58], [34, -50], [16, -50]], pal.lMid);
  _drawDecorCluster(ctx, [[-24, -84], [-14, -104], [4, -112], [22, -98], [20, -78], [0, -70], [-20, -74]], pal.lMid);
  _drawDecorCluster(ctx, [[-18, -94], [-6, -109], [10, -104], [14, -90], [-2, -84], [-16, -86]], pal.lLit);
  _drawDecorCluster(ctx, [[-36, -66], [-26, -75], [-14, -68], [-22, -60]], pal.lLit);
  _drawDecorCluster(ctx, [[12, -68], [24, -74], [34, -64], [22, -58]], pal.lLit);
  ctx.strokeStyle = pal.lRim; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-19, -98); ctx.lineTo(-4, -111); ctx.lineTo(12, -106);
  ctx.moveTo(-41, -72); ctx.lineTo(-27, -79);
  ctx.moveTo(22, -77); ctx.lineTo(36, -71);
  ctx.stroke();
  ctx.restore();
}

function _drawBushDecor(ctx, d, pal) {
  ctx.save();
  ctx.globalAlpha = 0.78;
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 80) / 80, (d.h || 80) / 80);
  _drawShadow(ctx, 44, 5);
  ctx.fillStyle = pal.lDark;
  ctx.beginPath();
  ctx.moveTo(-40, 0); ctx.lineTo(-42, -12); ctx.lineTo(-32, -20); ctx.lineTo(-26, -34);
  ctx.lineTo(-14, -30); ctx.lineTo(-4, -44); ctx.lineTo(10, -34); ctx.lineTo(20, -40);
  ctx.lineTo(28, -26); ctx.lineTo(40, -20); ctx.lineTo(42, -8); ctx.lineTo(38, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#0e1712"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = pal.lMid;
  ctx.beginPath();
  ctx.moveTo(-34, -4); ctx.lineTo(-34, -14); ctx.lineTo(-22, -26); ctx.lineTo(-10, -24);
  ctx.lineTo(-2, -38); ctx.lineTo(12, -28); ctx.lineTo(20, -32); ctx.lineTo(28, -18);
  ctx.lineTo(34, -10); ctx.lineTo(30, -4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.lLit;
  ctx.beginPath();
  ctx.moveTo(-26, -16); ctx.lineTo(-18, -28); ctx.lineTo(-8, -20); ctx.lineTo(-2, -34);
  ctx.lineTo(8, -24); ctx.lineTo(18, -28); ctx.lineTo(20, -14); ctx.lineTo(0, -12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.lRim; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-25, -31); ctx.lineTo(-14, -29); ctx.lineTo(-4, -42); ctx.lineTo(8, -33);
  ctx.moveTo(19, -38); ctx.lineTo(26, -27);
  ctx.stroke();
  ctx.fillStyle = pal.accent;
  for (const [bx, by, br] of [[-18, -15, 2.2], [4, -22, 2], [18, -16, 2.2], [-6, -10, 1.8]]) {
    ctx.fillRect(bx - br * 0.5, by - br * 0.5, br, br);
  }
  ctx.restore();
}

// ---------- Nature / Haunted Forest Props ----------

function _drawGrassTuftDecor(ctx, d, pal, now) {
  const sway = Math.sin(now * 0.002 + d.x * 0.05) * 2.5;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 32) / 32, (d.h || 20) / 20);
  for (const [ox, h, lean, col] of [
    [-10, 13, -5, pal.lDark], [-4, 18, -2, pal.lMid], [1, 15, 2, pal.lLit],
    [6, 19, 4, pal.lMid], [11, 12, 6, pal.lDark]
  ]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(ox - 2.5, 0);
    ctx.lineTo(ox + lean + sway * 0.6, -h);
    ctx.lineTo(ox + 2.5, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function _drawStumpDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 48) / 48, (d.h || 32) / 32);
  _drawShadow(ctx, 24, 4);
  ctx.fillStyle = pal.bMid;
  ctx.beginPath();
  ctx.moveTo(-22, 0); ctx.lineTo(-14, -8); ctx.lineTo(-13, -24);
  ctx.lineTo(13, -24); ctx.lineTo(14, -8); ctx.lineTo(22, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.bDark;
  ctx.fillRect(2, -24, 12, 16);
  ctx.fillStyle = pal.bLit;
  ctx.beginPath(); ctx.ellipse(0, -24, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#120d0a"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(0, -24, 13, 4, 0, 0, Math.PI * 2); ctx.stroke();
  // Small companion mushroom
  ctx.fillStyle = "#d9d0be"; ctx.fillRect(15, -7, 3, 7);
  ctx.fillStyle = pal.accent;
  ctx.beginPath(); ctx.arc(16.5, -7, 5, Math.PI, 0); ctx.fill();
  ctx.restore();
}

function _drawVineDecor(ctx, d, pal, now) {
  const len = d.h || 64;
  const sway = Math.sin(now * 0.0014 + d.x * 0.04) * 3;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.strokeStyle = pal.lDark; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 0.6, len * 0.5, sway, len);
  ctx.stroke();
  ctx.strokeStyle = pal.lMid; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-1, 0);
  ctx.quadraticCurveTo(sway * 0.6 - 1, len * 0.5, sway - 1, len - 2);
  ctx.stroke();
  ctx.fillStyle = pal.lLit;
  for (let y = 12; y < len - 6; y += 16) {
    const t = y / len;
    const vx = sway * t;
    ctx.fillRect(vx + (y % 32 === 12 ? 2 : -7), y, 5, 3);
  }
  ctx.restore();
}

function _drawMushroomClusterDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 36) / 36, (d.h || 28) / 28);
  _drawShadow(ctx, 18, 3);
  for (const [mx, mh, mr] of [[-10, 14, 7], [0, 22, 10], [11, 11, 6]]) {
    ctx.fillStyle = "#cfc6b4";
    ctx.fillRect(mx - 2, -mh + 3, 4, mh - 3);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(mx, -mh + 3, mr, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(mx - mr * 0.4, -mh - mr * 0.35, 2, 2);
    ctx.fillRect(mx + mr * 0.2, -mh - mr * 0.15, 2, 2);
  }
  ctx.restore();
}

function _drawGravestoneDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 36) / 36, (d.h || 46) / 46);
  _drawShadow(ctx, 18, 4);
  ctx.fillStyle = pal.rBase;
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(-13, -32); ctx.arc(0, -32, 13, Math.PI, 0);
  ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.rDark;
  ctx.fillRect(2, -40, 11, 40);
  ctx.strokeStyle = pal.rRim; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-13, -28); ctx.arc(0, -32, 13, Math.PI, -0.3); ctx.stroke();
  ctx.strokeStyle = "#11161d"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-13, -32); ctx.arc(0, -32, 13, Math.PI, 0); ctx.lineTo(14, 0); ctx.closePath(); ctx.stroke();
  // Carved cross
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.fillRect(-1.5, -34, 3, 18);
  ctx.fillRect(-6, -29, 12, 3);
  ctx.restore();
}

function _decorGlowKind(pal) {
  const g = (pal && (pal.glow || pal.accent)) || "";
  if (g.includes("56, 189") || g.includes("94, 234") || g.includes("145, 220") || g.includes("#38bdf8") || g.includes("#5eead4")) return "cyan";
  if (g.includes("196, 181") || g.includes("244, 114") || g.includes("#f472b6")) return "purple";
  if (g.includes("163, 230") || g.includes("#a3e635")) return "green";
  if (g.includes("255, 130") || g.includes("#fb923c")) return "fire";
  return "gold";
}

function _drawLanternPostDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 40) / 40, (d.h || 90) / 90);
  _drawShadow(ctx, 12, 3);
  ctx.fillStyle = pal.bDark;
  ctx.fillRect(-3, -78, 6, 78);
  ctx.fillRect(-12, -4, 24, 4);
  ctx.fillRect(-3, -78, 22, 4);
  // Soft pre-baked ImageBitmap glow when GLOW FX is ON, layered circles fallback when OFF
  if (typeof window !== "undefined" && window._bakingDecorBody) {
    // Solid body only — live SSGlow is emitted after drawImage
  } else if (typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled()) {
    window.SSGlow.drawRadial(ctx, _decorGlowKind(pal), 16, -64, 44, 0.62);
  } else {
    ctx.fillStyle = pal.glow;
    ctx.globalAlpha = 0.28;
    ctx.beginPath(); ctx.arc(16, -64, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.52;
    ctx.beginPath(); ctx.arc(16, -64, 14, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "#1b1d24";
  ctx.fillRect(11, -72, 10, 14);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(13, -70, 6, 10);
  ctx.restore();
}

// ---------- Desert / Canyon Props ----------

function _drawCactusDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 48) / 48, (d.h || 76) / 76);
  _drawShadow(ctx, 16, 4);
  const drawArm = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill();
  };
  drawArm(-7, -70, 14, 70, pal.lMid);
  drawArm(-20, -48, 15, 10, pal.lMid);
  drawArm(-20, -64, 9, 24, pal.lMid);
  drawArm(5, -36, 15, 10, pal.lMid);
  drawArm(11, -54, 9, 26, pal.lMid);
  ctx.fillStyle = pal.lDark;
  ctx.fillRect(1, -68, 6, 68);
  ctx.fillStyle = pal.lRim;
  ctx.fillRect(-6, -66, 2, 62);
  ctx.fillRect(-19, -61, 2, 18);
  ctx.restore();
}

function _drawDryShrubDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 40) / 40, (d.h || 26) / 26);
  ctx.strokeStyle = pal.bMid; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-10, -14); ctx.lineTo(-18, -20);
  ctx.moveTo(-10, -14); ctx.lineTo(-6, -24);
  ctx.moveTo(0, 0); ctx.lineTo(2, -18); ctx.lineTo(8, -25);
  ctx.moveTo(0, 0); ctx.lineTo(12, -12); ctx.lineTo(19, -18);
  ctx.moveTo(12, -12); ctx.lineTo(10, -22);
  ctx.stroke();
  ctx.restore();
}

function _drawSkullDecor(ctx, d) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 34) / 34, (d.h || 22) / 22);
  _drawShadow(ctx, 14, 3);
  ctx.strokeStyle = "#cfc3ad"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -10); ctx.quadraticCurveTo(-20, -14, -18, -22);
  ctx.moveTo(8, -10); ctx.quadraticCurveTo(20, -14, 18, -22);
  ctx.stroke();
  ctx.fillStyle = "#dfd5c3";
  ctx.beginPath();
  ctx.moveTo(-9, -13); ctx.lineTo(9, -13); ctx.lineTo(6, -1); ctx.lineTo(-6, -1);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2b241d";
  ctx.fillRect(-5, -9, 3, 3);
  ctx.fillRect(2, -9, 3, 3);
  ctx.restore();
}

function _drawSandDriftDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 90) / 90, (d.h || 20) / 20);
  ctx.fillStyle = pal.rLit;
  ctx.beginPath();
  ctx.moveTo(-45, 0); ctx.quadraticCurveTo(-18, -18, 8, -10);
  ctx.quadraticCurveTo(28, -4, 45, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.rRim; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-42, -1); ctx.quadraticCurveTo(-18, -17, 6, -9); ctx.stroke();
  ctx.restore();
}

function _drawWoodenSignDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 42) / 42, (d.h || 56) / 56);
  _drawShadow(ctx, 12, 3);
  ctx.fillStyle = pal.bDark; ctx.fillRect(-3, -52, 6, 52);
  ctx.save(); ctx.translate(0, -40); ctx.rotate(-0.08);
  ctx.fillStyle = pal.bMid;
  ctx.beginPath();
  ctx.moveTo(-18, -8); ctx.lineTo(14, -8); ctx.lineTo(22, 0); ctx.lineTo(14, 8); ctx.lineTo(-18, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#140e0a"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// ---------- Ice / Volcano Props ----------

function _drawIceCrystalDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 44) / 44, (d.h || 58) / 58);
  _drawShadow(ctx, 20, 4);
  if (typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled()) {
    window.SSGlow.drawRadial(ctx, "cyan", 0, -28, 38, 0.36);
  }
  for (const [ox, w, h] of [[-12, 9, 34], [0, 12, 54], [12, 8, 28]]) {
    ctx.fillStyle = pal.rLit;
    ctx.beginPath();
    ctx.moveTo(ox - w, 0); ctx.lineTo(ox - w * 0.6, -h * 0.72); ctx.lineTo(ox, -h);
    ctx.lineTo(ox + w * 0.6, -h * 0.72); ctx.lineTo(ox + w, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.rDark;
    ctx.beginPath();
    ctx.moveTo(ox, -h); ctx.lineTo(ox + w * 0.6, -h * 0.72); ctx.lineTo(ox + w, 0); ctx.lineTo(ox, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal.rRim; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(ox - w * 0.85, -h * 0.25); ctx.lineTo(ox - w * 0.6, -h * 0.72); ctx.lineTo(ox, -h); ctx.stroke();
  }
  ctx.restore();
}

function _drawSnowPileDecor(ctx, d) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 80) / 80, (d.h || 18) / 18);
  ctx.fillStyle = "#b8d9f0";
  ctx.beginPath();
  ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-22, -16, -2, -12);
  ctx.quadraticCurveTo(18, -18, 40, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e6f4fc";
  ctx.beginPath();
  ctx.moveTo(-34, -3); ctx.quadraticCurveTo(-20, -14, -2, -10);
  ctx.quadraticCurveTo(16, -14, 30, -3); ctx.quadraticCurveTo(0, -5, -34, -3); ctx.fill();
  ctx.restore();
}

function _drawLavaVentDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 52) / 52, (d.h || 24) / 24);
  ctx.fillStyle = pal.rDark;
  ctx.beginPath();
  ctx.moveTo(-26, 0); ctx.lineTo(-16, -18); ctx.lineTo(16, -18); ctx.lineTo(26, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff9b42";
  ctx.fillRect(-10, -19, 20, 4);
  if (typeof window !== "undefined" && window._bakingDecorBody) {
    // Solid body only
  } else if (typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled()) {
    window.SSGlow.drawEllipse(ctx, "fire", 0, -22, 34, 24, 0.72);
  } else {
    ctx.fillStyle = "rgba(255, 130, 50, 0.25)";
    ctx.beginPath(); ctx.arc(0, -18, 18, Math.PI, 0); ctx.fill();
  }
  ctx.restore();
}

function _drawCharredPillarDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 34) / 34, (d.h || 70) / 70);
  _drawShadow(ctx, 18, 4);
  ctx.fillStyle = pal.rBase;
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(-12, -56); ctx.lineTo(-4, -68); ctx.lineTo(5, -58);
  ctx.lineTo(12, -62); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.rDark;
  ctx.fillRect(2, -58, 12, 58);
  ctx.strokeStyle = pal.rRim; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-12, -56); ctx.lineTo(-4, -68); ctx.stroke();
  ctx.restore();
}

// ---------- Urban / Industrial / Dungeon Props ----------

function _drawStreetLampDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 36) / 36, (d.h || 105) / 105);
  _drawShadow(ctx, 12, 3);
  ctx.fillStyle = "#1b2029";
  ctx.fillRect(-2.5, -94, 5, 94);
  ctx.fillRect(-9, -6, 18, 6);
  ctx.fillRect(-2.5, -94, 18, 4);
  if (typeof window !== "undefined" && window._bakingDecorBody) {
    // Solid body only
  } else if (typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled()) {
    window.SSGlow.drawRadial(ctx, _decorGlowKind(pal), 13, -84, 48, 0.62);
  } else {
    ctx.fillStyle = pal.glow;
    ctx.globalAlpha = 0.26;
    ctx.beginPath(); ctx.arc(13, -86, 28, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(13, -86, 15, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = pal.accent;
  ctx.fillRect(9, -90, 8, 5);
  ctx.restore();
}

function _drawAntennaDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 30) / 30, (d.h || 84) / 84);
  ctx.strokeStyle = "#2b323d"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 0); ctx.lineTo(0, -82); ctx.lineTo(10, 0);
  ctx.moveTo(-7, -24); ctx.lineTo(7, -24);
  ctx.moveTo(-4, -48); ctx.lineTo(4, -48);
  ctx.stroke();
  if (typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled()) {
    window.SSGlow.drawRadial(ctx, _decorGlowKind(pal), 0, -82, 16, 0.55);
  }
  ctx.fillStyle = pal.accent;
  ctx.fillRect(-2, -84, 4, 4);
  ctx.restore();
}

function _drawPipeVentDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 64) / 64, (d.h || 32) / 32);
  ctx.fillStyle = pal.rDark;
  ctx.fillRect(-30, -24, 60, 16);
  ctx.fillStyle = pal.rBase;
  ctx.fillRect(-30, -22, 60, 8);
  ctx.fillStyle = pal.rRim;
  ctx.fillRect(-30, -24, 60, 2);
  ctx.fillStyle = "#16191f";
  for (const fx of [-22, 0, 20]) ctx.fillRect(fx, -26, 4, 20);
  ctx.restore();
}

function _drawCratePropDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 36) / 36, (d.h || 32) / 32);
  _drawShadow(ctx, 20, 3);
  ctx.fillStyle = pal.rDark;
  ctx.fillRect(-16, -28, 32, 28);
  ctx.fillStyle = pal.rBase;
  ctx.fillRect(-14, -26, 28, 24);
  ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 1.5;
  ctx.strokeRect(-16, -28, 32, 28);
  ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(14, -2); ctx.stroke();
  ctx.restore();
}

function _drawSandbagDecor(ctx, d) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 58) / 58, (d.h || 24) / 24);
  _drawShadow(ctx, 30, 3);
  for (const [bx, by] of [[-16, -6], [0, -6], [16, -6], [-8, -14], [8, -14]]) {
    ctx.fillStyle = "#70654f";
    ctx.beginPath(); ctx.roundRect(bx - 10, by - 5, 20, 10, 4); ctx.fill();
    ctx.fillStyle = "#8f8266";
    ctx.fillRect(bx - 7, by - 4, 14, 2);
    ctx.strokeStyle = "#3a3326"; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.restore();
}

function _drawBrokenPillarDecor(ctx, d, pal) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 40) / 40, (d.h || 76) / 76);
  _drawShadow(ctx, 22, 4);
  ctx.fillStyle = pal.rBase;
  ctx.fillRect(-16, -8, 32, 8);
  ctx.beginPath();
  ctx.moveTo(-12, -8); ctx.lineTo(-12, -64); ctx.lineTo(-4, -72); ctx.lineTo(5, -60);
  ctx.lineTo(12, -66); ctx.lineTo(12, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.rDark;
  ctx.fillRect(2, -64, 10, 56);
  ctx.strokeStyle = pal.rRim; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-12, -64); ctx.lineTo(-4, -72); ctx.stroke();
  ctx.strokeStyle = "#11161d"; ctx.lineWidth = 1.5;
  ctx.strokeRect(-16, -8, 32, 8);
  ctx.restore();
}

function _drawBannerDecor(ctx, d, pal, now) {
  const sway = Math.sin(now * 0.0016 + d.x * 0.03) * 2.5;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale((d.w || 36) / 36, (d.h || 64) / 64);
  ctx.fillStyle = "#2b2530";
  ctx.fillRect(-16, 0, 32, 4);
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.moveTo(-12, 4); ctx.lineTo(12, 4);
  ctx.lineTo(12 + sway, 58); ctx.lineTo(sway * 0.7, 46); ctx.lineTo(-12 + sway, 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.fillRect(2, 4, 10, 42);
  ctx.restore();
}

// ---------- Public Render API ----------

const _BACK_DECOR_MAP = {
  rock: _drawRockDecor,
  stump: _drawStumpDecor,
  mushroom_cluster: _drawMushroomClusterDecor,
  gravestone: _drawGravestoneDecor,
  lantern_post: _drawLanternPostDecor,
  cactus: _drawCactusDecor,
  dry_shrub: _drawDryShrubDecor,
  skull: _drawSkullDecor,
  sand_drift: _drawSandDriftDecor,
  wooden_sign: _drawWoodenSignDecor,
  ice_crystal: _drawIceCrystalDecor,
  snow_pile: _drawSnowPileDecor,
  lava_vent: _drawLavaVentDecor,
  charred_pillar: _drawCharredPillarDecor,
  street_lamp: _drawStreetLampDecor,
  antenna: _drawAntennaDecor,
  pipe_vent: _drawPipeVentDecor,
  crate_prop: _drawCratePropDecor,
  sandbag: _drawSandbagDecor,
  broken_pillar: _drawBrokenPillarDecor,
  banner: _drawBannerDecor
};

// ---------- Auto Decor Placement (Deterministic, once per stage) ----------

const _DECOR_STAGE_THEME_MAP = {
  ghost_forest: "haunted_forest",
  shuriken_rooftops: "night_town",
  sniper_towers: "night_town",
  thunder_dome: "night_town",
  glitch_lab: "neon",
  portal_arena: "neon",
  laser_lab: "scifi_lab",
  blackout_lab: "dark",
  factory_belt: "industrial",
  conveyor_factory: "industrial",
  saw_corridor: "dungeon",
  toxic_sewers: "dungeon",
  wind_canyon: "desert",
  boulder_canyon: "desert",
  kings_crown: "dungeon",
  black_hole: "space"
};

const _DECOR_POOLS = {
  nature:         ["grass_tuft", "bush", "rock", "tree"],
  haunted_forest: ["gravestone", "lantern_post", "grass_tuft", "rock"],
  desert:         ["cactus", "dry_shrub", "skull", "sand_drift", "wooden_sign", "rock"],
  rocky_pass:     ["cactus", "dry_shrub", "skull", "sand_drift", "rock"],
  ice:            ["ice_crystal", "snow_pile"],
  volcano:        ["charred_pillar"],
  urban:          ["street_lamp", "antenna"],
  night_town:     ["street_lamp", "antenna"],
  neon:           ["street_lamp", "antenna"],
  industrial:     [],
  military:       ["antenna"],
  dungeon:        ["broken_pillar", "lantern_post", "gravestone"],
  dark:           ["broken_pillar", "lantern_post", "gravestone"],
  treasure_hoard: ["broken_pillar", "lantern_post"],
  sky:            ["grass_tuft"],
  space:          [],
  scifi_lab:      []
};

const _TALL_DECORS = new Set(["tree", "street_lamp", "lantern_post", "antenna", "broken_pillar", "charred_pillar", "cactus", "wooden_sign"]);

function _decorRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function _hasLowCeiling(plats, p, x) {
  for (let i = 0; i < plats.length; i++) {
    const o = plats[i];
    if (!o || o === p) continue;
    if (o.x <= x && x <= o.x + o.w && o.y + o.h <= p.y && (p.y - (o.y + o.h)) < 115) {
      return true;
    }
  }
  return false;
}

function _isSolidDecorSurface(p) {
  if (!p) return false;
  if (p.type === "thin" || p.type === "bounce" || p.type === "bumper" || p.type === "cloud" || p.type === "conveyor" || p.type === "rotating" || p.type === "glass" || p.type === "moving") {
    return false;
  }
  if (p.moving || p.breakable || p.rotSpeed) return false;
  return (p.w || 0) >= 120 && (p.h || 0) >= 16;
}

function _decorSize(type, r) {
  const s = 0.86 + r() * 0.28;
  switch (type) {
    case "tree": return { w: Math.round(78 * s), h: Math.round(80 * s) };
    case "bush": return { w: Math.round(64 * s), h: Math.round(52 * s) };
    case "rock": return { w: Math.round(46 * s), h: Math.round(34 * s) };
    case "grass_tuft": return { w: Math.round(30 * s), h: Math.round(18 * s) };
    case "stump": return { w: Math.round(44 * s), h: Math.round(30 * s) };
    case "mushroom_cluster": return { w: Math.round(34 * s), h: Math.round(26 * s) };
    case "gravestone": return { w: Math.round(34 * s), h: Math.round(44 * s) };
    case "lantern_post": return { w: 40, h: Math.round(86 * s) };
    case "cactus": return { w: Math.round(44 * s), h: Math.round(68 * s) };
    case "dry_shrub": return { w: Math.round(38 * s), h: Math.round(24 * s) };
    case "skull": return { w: Math.round(32 * s), h: Math.round(22 * s) };
    case "sand_drift": return { w: Math.round(84 * s), h: Math.round(18 * s) };
    case "wooden_sign": return { w: 42, h: Math.round(52 * s) };
    case "ice_crystal": return { w: Math.round(40 * s), h: Math.round(52 * s) };
    case "snow_pile": return { w: Math.round(76 * s), h: Math.round(16 * s) };
    case "lava_vent": return { w: Math.round(48 * s), h: Math.round(22 * s) };
    case "charred_pillar": return { w: Math.round(32 * s), h: Math.round(62 * s) };
    case "street_lamp": return { w: 36, h: Math.round(98 * s) };
    case "antenna": return { w: 30, h: Math.round(76 * s) };
    case "pipe_vent": return { w: Math.round(58 * s), h: 28 };
    case "crate_prop": return { w: Math.round(34 * s), h: Math.round(30 * s) };
    case "sandbag": return { w: Math.round(54 * s), h: 22 };
    case "broken_pillar": return { w: Math.round(38 * s), h: Math.round(66 * s) };
    case "vine": return { w: 12, h: Math.round(40 + r() * 34) };
    default: return { w: 40, h: 40 };
  }
}

let _autoDecorCacheKey = "";
let _autoDecorCacheList = [];

function _getMergedDecors(existingDecors, platforms, theme, stageId) {
  const base = Array.isArray(existingDecors) ? existingDecors : [];
  if (!Array.isArray(platforms) || platforms.length === 0) return base;
  const effTheme = (stageId && _DECOR_STAGE_THEME_MAP[stageId]) || theme || "nature";
  const key = `${stageId || ""}|${effTheme}|${platforms.length}|${base.length}`;
  if (key === _autoDecorCacheKey) return _autoDecorCacheList;

  const pool = _DECOR_POOLS[effTheme] || [];
  if (pool.length === 0) {
    _autoDecorCacheKey = key;
    _autoDecorCacheList = base;
    return base;
  }
  const r = _decorRng(`${stageId || "map"}_${effTheme}`);
  const out = base.slice();
  const maxAuto = 8;
  let added = 0;

  for (let i = 0; i < platforms.length && added < maxAuto; i++) {
    const p = platforms[i];
    if (!_isSolidDecorSurface(p)) continue;
    const margin = 42;
    const usableW = p.w - margin * 2;
    if (usableW < 36) continue;

    const cap = p.w < 300 ? 1 : p.w < 600 ? 2 : 3;
    const placedX = [];

    // Seed existing decors on same platform surface so we never overlap them
    for (let j = 0; j < base.length; j++) {
      const ed = base[j];
      if (Math.abs(ed.y - p.y) < 16 && ed.x >= p.x - 40 && ed.x <= p.x + p.w + 40) {
        placedX.push(ed.x);
      }
    }

    for (let slot = 0; slot < cap && added < maxAuto; slot++) {
      const segW = usableW / cap;
      const x = Math.round(p.x + margin + segW * slot + segW * (0.2 + r() * 0.6));
      if (placedX.some((px) => Math.abs(px - x) < 92)) continue;

      let type = pool[Math.floor(r() * pool.length)];
      if (_TALL_DECORS.has(type) && _hasLowCeiling(platforms, p, x)) {
        const nonTall = pool.filter((t) => !_TALL_DECORS.has(t));
        if (nonTall.length === 0) continue;
        type = nonTall[Math.floor(r() * nonTall.length)];
      }
      const sz = _decorSize(type, r);
      out.push({ type, x, y: p.y, w: sz.w, h: sz.h });
      placedX.push(x);
      added++;
    }

    // Occasional hanging vine beneath wide elevated forest platforms
    if ((effTheme === "nature" || effTheme === "haunted_forest") && p.w >= 170 && p.y < 520 && r() > 0.35 && added < maxAuto) {
      const vx = Math.round(p.x + 40 + r() * Math.max(20, p.w - 80));
      const sz = _decorSize("vine", r);
      out.push({ type: "vine", x: vx, y: p.y + p.h, w: sz.w, h: sz.h });
      added++;
    }
  }

  _autoDecorCacheKey = key;
  _autoDecorCacheList = out;
  return out;
}

// Per-(type, theme) ImageBitmap sprite cache for static decors (eliminates per-frame vector paths).
// Animated decors (banner, tree, grass_tuft, vine) stay live. Glowing decors queue SSGlow separately.
const _decorBmpCache = new Map();
const _DECOR_CACHE_BOUNDS = {
  rock:             { w: 68, h: 40, lx: -42, ty: -46, bw: 84, bh: 54 },
  stump:            { w: 50, h: 36, lx: -32, ty: -44, bw: 64, bh: 52 },
  mushroom_cluster: { w: 46, h: 34, lx: -30, ty: -42, bw: 60, bh: 50 },
  gravestone:       { w: 44, h: 52, lx: -28, ty: -60, bw: 56, bh: 68 },
  lantern_post:     { w: 40, h: 90, lx: -22, ty: -86, bw: 62, bh: 94 },
  cactus:           { w: 48, h: 76, lx: -30, ty: -80, bw: 60, bh: 88 },
  dry_shrub:        { w: 40, h: 26, lx: -26, ty: -32, bw: 52, bh: 38 },
  skull:            { w: 34, h: 22, lx: -26, ty: -28, bw: 52, bh: 36 },
  sand_drift:       { w: 90, h: 20, lx: -50, ty: -24, bw: 100, bh: 28 },
  wooden_sign:      { w: 42, h: 56, lx: -26, ty: -60, bw: 56, bh: 68 },
  ice_crystal:      { w: 44, h: 58, lx: -28, ty: -62, bw: 56, bh: 70 },
  snow_pile:        { w: 80, h: 18, lx: -44, ty: -22, bw: 88, bh: 26 },
  lava_vent:        { w: 52, h: 24, lx: -32, ty: -40, bw: 64, bh: 44 },
  charred_pillar:   { w: 34, h: 70, lx: -24, ty: -74, bw: 48, bh: 82 },
  street_lamp:      { w: 36, h: 105, lx: -20, ty: -102, bw: 58, bh: 110 },
  antenna:          { w: 30, h: 84, lx: -18, ty: -90, bw: 36, bh: 96 },
  pipe_vent:        { w: 64, h: 32, lx: -36, ty: -32, bw: 72, bh: 36 },
  crate_prop:       { w: 36, h: 32, lx: -24, ty: -34, bw: 48, bh: 42 },
  sandbag:          { w: 58, h: 24, lx: -34, ty: -24, bw: 68, bh: 32 },
  broken_pillar:    { w: 40, h: 76, lx: -26, ty: -78, bw: 52, bh: 86 },
  bush:             { w: 72, h: 36, lx: -44, ty: -44, bw: 88, bh: 52 }
};

const _isGeckoDecor = typeof navigator !== "undefined" && /Firefox/i.test(navigator.userAgent);
function _getStaticDecorBmp(type, effTheme, pal, drawFn, skipGlow) {
  if (_isGeckoDecor) return null;
  const b = _DECOR_CACHE_BOUNDS[type];
  if (!b) return null;
  const key = `${type}_${effTheme}_${skipGlow ? 1 : 0}`;
  let entry = _decorBmpCache.get(key);
  if (entry) return entry;
  if (_decorBmpCache.size > 96) _decorBmpCache.clear();
  const S = 1.5;
  const c = document.createElement("canvas");
  c.width = Math.ceil(b.bw * S);
  c.height = Math.ceil(b.bh * S);
  const g = c.getContext("2d");
  g.scale(S, S);
  g.translate(-b.lx, -b.ty);
  const prevBake = typeof window !== "undefined" ? window._bakingDecorBody : false;
  if (skipGlow && typeof window !== "undefined") window._bakingDecorBody = true;
  try {
    drawFn(g, { type, x: 0, y: 0, w: b.w, h: b.h }, pal, 0);
  } finally {
    if (skipGlow && typeof window !== "undefined") window._bakingDecorBody = prevBake;
  }
  entry = { img: c, b };
  _decorBmpCache.set(key, entry);
  if (typeof createImageBitmap === "function") {
    createImageBitmap(c).then((bmp) => { entry.img = bmp; }).catch(() => {});
  }
  return entry;
}

function _emitDecorGlow(ctx, d, pal) {
  if (typeof window === "undefined" || !window.SSGlow || !window.SSGlow.isEnabled()) return;
  const type = d.type;
  if (type === "lantern_post") {
    const sx = (d.w || 40) / 40, sy = (d.h || 90) / 90;
    window.SSGlow.drawRadial(ctx, _decorGlowKind(pal), d.x + 16 * sx, d.y - 64 * sy, 44 * Math.max(sx, sy), 0.62);
  } else if (type === "street_lamp") {
    const sx = (d.w || 36) / 36, sy = (d.h || 105) / 105;
    window.SSGlow.drawRadial(ctx, _decorGlowKind(pal), d.x + 13 * sx, d.y - 84 * sy, 48 * Math.max(sx, sy), 0.62);
  } else if (type === "lava_vent") {
    const sx = (d.w || 52) / 52, sy = (d.h || 24) / 24;
    window.SSGlow.drawEllipse(ctx, "fire", d.x, d.y - 22 * sy, 34 * sx, 24 * sy, 0.72);
  } else if (type === "ice_crystal") {
    const sx = (d.w || 44) / 44, sy = (d.h || 58) / 58;
    window.SSGlow.drawRadial(ctx, "cyan", d.x, d.y - 28 * sy, 38 * Math.max(sx, sy), 0.36);
  } else if (type === "antenna") {
    const sx = (d.w || 30) / 30, sy = (d.h || 84) / 84;
    window.SSGlow.drawRadial(ctx, _decorGlowKind(pal), d.x, d.y - 82 * sy, 16 * Math.max(sx, sy), 0.55);
  }
}

function drawBackDecors(ctx, decors, theme, cullLeft, cullRight, now, _platforms, stageId) {
  if (!decors || decors.length === 0) return;
  const effTheme = (stageId && _DECOR_STAGE_THEME_MAP[stageId]) || theme || "nature";
  const pal = _getDecorPalette(effTheme);
  const t = now || 0;
  const glowOn = typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled();
  for (let i = 0; i < decors.length; i++) {
    const d = decors[i];
    if (d.x < cullLeft - 140 || d.x > cullRight + 140) continue;
    const fn = _BACK_DECOR_MAP[d.type];
    if (!fn) continue;
    if (d.type !== "banner" && _DECOR_CACHE_BOUNDS[d.type]) {
      const entry = _getStaticDecorBmp(d.type, effTheme, pal, fn, glowOn);
      if (entry) {
        const b = entry.b;
        const sx = (d.w || b.w) / b.w;
        const sy = (d.h || b.h) / b.h;
        ctx.drawImage(entry.img, d.x + b.lx * sx, d.y + b.ty * sy, b.bw * sx, b.bh * sy);
        if (glowOn) _emitDecorGlow(ctx, d, pal);
        continue;
      }
    }
    fn(ctx, d, pal, t);
  }
}

function drawFrontDecors(ctx, decors, theme, cullLeft, cullRight, now, _platforms, stageId) {
  if (!decors || decors.length === 0) return;
  const effTheme = (stageId && _DECOR_STAGE_THEME_MAP[stageId]) || theme || "nature";
  const pal = _getDecorPalette(effTheme);
  const t = now || 0;
  for (let i = 0; i < decors.length; i++) {
    const d = decors[i];
    if (d.x < cullLeft - 140 || d.x > cullRight + 140) continue;
    if (d.type === "tree") _drawTreeDecor(ctx, d, pal, t);
    else if (d.type === "bush") {
      const entry = _getStaticDecorBmp("bush", effTheme, pal, _drawBushDecor, false);
      if (entry) {
        const b = entry.b;
        const sx = (d.w || b.w) / b.w;
        const sy = (d.h || b.h) / b.h;
        ctx.drawImage(entry.img, d.x + b.lx * sx, d.y + b.ty * sy, b.bw * sx, b.bh * sy);
      } else {
        _drawBushDecor(ctx, d, pal);
      }
    }
    else if (d.type === "grass_tuft") _drawGrassTuftDecor(ctx, d, pal, t);
    else if (d.type === "vine") _drawVineDecor(ctx, d, pal, t);
  }
}

// Automatic subtle platform surface details (grass tufts, snow caps, icicles, vines, rivets, stone seams).
// Skips special mechanic platforms (thin, bounce, conveyor, rotating, glass) so gameplay readability stays crisp.
function drawPlatformSurface(ctx, p, rx, ry, rw, rh, theme) {
  if (!p || p.type === "thin" || p.type === "bounce" || p.type === "bumper" || p.type === "cloud" || p.type === "conveyor" || p.type === "rotating" || p.type === "glass") {
    return;
  }
  if (rw < 48 || rh < 16) return;
  const th = theme || "nature";

  if (th === "nature" || th === "haunted_forest" || th === "ghost_forest") {
    const isHaunt = th !== "nature";
    // Irregular grass / moss edge along top rim
    ctx.fillStyle = isHaunt ? "#274f43" : "#2f7d4d";
    for (let x = rx + 10; x < rx + rw - 16; x += 22) {
      const h = _decorHash(x, ry);
      if (h > 0.25) {
        const tw = 10 + Math.floor(h * 10);
        const thPx = 3 + Math.floor(h * 3);
        ctx.fillRect(x, ry, tw, thPx);
      }
    }
    // Occasional short hanging vines under wide solid platforms
    if (rw >= 140 && rh >= 22) {
      ctx.fillStyle = isHaunt ? "#1c3830" : "#1f5435";
      for (let x = rx + 28; x < rx + rw - 28; x += 68) {
        const h = _decorHash(x * 1.3, ry + 7);
        if (h > 0.45) {
          const vl = 8 + Math.floor(h * 14);
          ctx.fillRect(x, ry + rh, 2, vl);
          ctx.fillRect(x + 2, ry + rh + 4, 2, 2);
        }
      }
    }
  } else if (th === "ice") {
    // Soft snow strip along top
    ctx.fillStyle = "rgba(224, 242, 254, 0.72)";
    ctx.fillRect(rx + 4, ry, rw - 8, 3);
    for (let x = rx + 14; x < rx + rw - 22; x += 28) {
      const h = _decorHash(x, ry);
      if (h > 0.3) ctx.fillRect(x, ry + 3, 8 + Math.floor(h * 10), 2);
    }
    // Hanging icicles underneath
    if (rw >= 90) {
      ctx.fillStyle = "rgba(186, 230, 253, 0.65)";
      for (let x = rx + 20; x < rx + rw - 20; x += 38) {
        const h = _decorHash(x, ry + 11);
        if (h > 0.35) {
          const il = 6 + Math.floor(h * 12);
          ctx.beginPath();
          ctx.moveTo(x - 3, ry + rh); ctx.lineTo(x + 3, ry + rh); ctx.lineTo(x, ry + rh + il);
          ctx.closePath(); ctx.fill();
        }
      }
    }
  } else if (th === "desert" || th === "rocky_pass") {
    // Subtle sloped sand drifts on top
    ctx.fillStyle = "rgba(217, 155, 98, 0.38)";
    for (let x = rx + 12; x < rx + rw - 26; x += 44) {
      const h = _decorHash(x, ry);
      if (h > 0.3) ctx.fillRect(x, ry, 14 + Math.floor(h * 14), 3);
    }
  } else if (th === "volcano") {
    // Faint scorched cracks / warm ember dots
    ctx.fillStyle = "rgba(255, 130, 50, 0.32)";
    for (let x = rx + 22; x < rx + rw - 22; x += 52) {
      const h = _decorHash(x, ry);
      if (h > 0.5) ctx.fillRect(x, ry + rh - 4, 8, 2);
    }
  } else if (th === "industrial" || th === "military" || th === "scifi_lab") {
    // Subtle riveted steel bolts
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    for (let x = rx + 12; x < rx + rw - 10; x += 32) {
      ctx.fillRect(x, ry + 6, 2, 2);
      if (rh >= 24) ctx.fillRect(x, ry + rh - 9, 2, 2);
    }
  } else if (th === "dungeon" || th === "dark" || th === "treasure_hoard") {
    // Subtle stonework block seams
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    for (let x = rx + 28; x < rx + rw - 18; x += 38) {
      ctx.fillRect(x, ry + 4, 1, Math.max(4, rh - 10));
    }
  }
}
