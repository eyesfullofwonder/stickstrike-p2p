const _wpGradCaches = typeof WeakMap !== "undefined" ? new WeakMap() : null;
function createGradient(ctx2, x1, y1, x2, y2, stops) {
  let cache = null;
  let key = "";
  if (_wpGradCaches) {
    cache = _wpGradCaches.get(ctx2);
    if (!cache) {
      cache = new Map();
      _wpGradCaches.set(ctx2, cache);
    }
    key = `${x1},${y1},${x2},${y2}`;
    for (let i = 0; i < stops.length; i++) key += `|${stops[i][0]}:${stops[i][1]}`;
    const hit = cache.get(key);
    if (hit) return hit;
  }
  const grad = ctx2.createLinearGradient(x1, y1, x2, y2);
  for (const [pos, color] of stops) {
    grad.addColorStop(pos, color);
  }
  if (cache) {
    if (cache.size > 256) cache.clear();
    cache.set(key, grad);
  }
  return grad;
}
function wpFill(pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function wpBox(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
function wpDisc(x, y, r, fill, outline) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = "#0d0f17";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}
function wpShape(pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "#0d0f17";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function wpLine(pts, color, width) {
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function wpNoise(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}
function wpZap(x1, y1, x2, y2, seed, amp, color, width) {
  const pts = [[x1, y1]];
  for (let i = 1; i < 7; i++) {
    pts.push([
      x1 + (x2 - x1) * i / 7 + (wpNoise(seed + i) - 0.5) * amp,
      y1 + (y2 - y1) * i / 7 + (wpNoise(seed + i + 40) - 0.5) * amp
    ]);
  }
  pts.push([x2, y2]);
  wpLine(pts, color, width);
}
function wpGlow(x, y, r, rgb, alpha) {
  if (r <= 1 || alpha <= 0.01) return;
  if (typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled()) {
    let kind = "cyan";
    if (rgb.startsWith("255,43") || rgb.startsWith("235,") || rgb.startsWith("220,")) kind = "red";
    else if (rgb.startsWith("255,138") || rgb.startsWith("255,140") || rgb.startsWith("251,146")) kind = "fire";
    else if (rgb.startsWith("250,204") || rgb.startsWith("253,224")) kind = "gold";
    else if (rgb.startsWith("168,85") || rgb.startsWith("217,70")) kind = "purple";
    window.SSGlow.drawRadial(ctx, kind, x, y, r * 1.65, Math.min(1, alpha * 1.15));
    return;
  }
  ctx.fillStyle = `rgba(${rgb},${(alpha * 0.35).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(${rgb},${(alpha * 0.72).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}
function drawHarpoonHook(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const steel = createGradient(ctx, 0, -11, 0, 11, [[0, "#f8fafc"], [0.5, "#aab6c6"], [1, "#56657a"]]);
  const paint = () => {
    ctx.strokeStyle = "#0d0f17";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = steel;
    ctx.fill();
  };
  for (const m of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(6, 2 * m);
    ctx.bezierCurveTo(16, 4 * m, 17, 13 * m, 5, 11 * m);
    ctx.lineTo(1, 7 * m);
    ctx.bezierCurveTo(9, 9 * m, 11, 6 * m, 6, 4.5 * m);
    ctx.closePath();
    paint();
  }
  ctx.beginPath();
  ctx.roundRect(-2, -2.5, 16, 5, 1.5);
  paint();
  ctx.beginPath();
  ctx.moveTo(23, 0);
  ctx.lineTo(12, -5);
  ctx.lineTo(14, 0);
  ctx.lineTo(12, 5);
  ctx.closePath();
  paint();
  wpBox(2, -4, 4, 8, 1, "#facc15");
  wpLine([[15, -1.5], [20, 0]], "#ffffff", 1);
  ctx.restore();
}
const _wpSpriteCache = new Map();
const _WP_STATIC_TYPES = new Set([
  "ak47", "m4", "shotgun", "awp", "sks", "lever", "smg_m45", "smg_ppsh",
  "pistol", "revolver", "silenced", "rocket", "laser", "sword", "javelin",
  "knife", "grenade", "freeze", "ninjaStar", "portal_gun"
]);
function drawWeaponModel(type, opts) {
  if (_WP_STATIC_TYPES.has(type) && typeof document !== "undefined") {
    let entry = _wpSpriteCache.get(type);
    if (!entry) {
      const spr = document.createElement("canvas");
      spr.width = 240;
      spr.height = 120;
      const sctx = spr.getContext("2d");
      sctx.save();
      sctx.scale(2, 2);
      sctx.translate(40, 30);
      const savedCtx = ctx;
      ctx = sctx;
      try {
        _drawWeaponModelRaw(type, null);
      } finally {
        ctx = savedCtx;
      }
      sctx.restore();
      entry = { img: spr };
      _wpSpriteCache.set(type, entry);
      if (typeof createImageBitmap === "function") {
        createImageBitmap(spr).then((bmp) => { entry.img = bmp; }).catch(() => {});
      }
    }
    ctx.drawImage(entry.img, -40, -30, 120, 60);
    return;
  }
  _drawWeaponModelRaw(type, opts);
}
function _drawWeaponModelRaw(type, opts) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = "transparent";
  if (type === "ak47") {
    const wood = createGradient(ctx, 0, -5, 0, 6, [[0, "#b86b2b"], [0.5, "#8b4513"], [1, "#4a2509"]]);
    const metal = createGradient(ctx, 0, -5, 0, 5, [[0, "#64748b"], [0.4, "#334155"], [1, "#1e293b"]]);
    const darkMetal = createGradient(ctx, 0, -5, 0, 5, [[0, "#334155"], [1, "#0f172a"]]);
    wpShape([[-3, -3.5], [-19, -1.5], [-19, 5.5], [-12, 5.5], [-3, 2.5]], wood);
    wpShape([[-2.5, 2], [3, 2], [1, 10.5], [-4, 10]], "#5c2e0b");
    wpShape([[6, 3.5], [12, 3.5], [15.5, 15], [10.5, 16]], darkMetal);
    wpLine([[9.5, 6], [12, 13.5]], "rgba(255,255,255,0.16)", 1);
    wpShape([[-3.5, -4.5], [15.5, -4.5], [15.5, 4], [-3.5, 4]], metal);
    wpShape([[15, -2.8], [28, -2.8], [28, 3.2], [15, 3.2]], wood);
    wpShape([[28, -2.2], [42, -2.2], [42, 1.2], [28, 1.2]], darkMetal);
    wpShape([[16, -4.5], [26, -4.5], [26, -2.2], [16, -2.2]], metal);
    wpShape([[37, -2.2], [39.5, -6], [41, -2.2]], darkMetal);
    wpBox(-1, -3.4, 14, 1.4, 0.5, "rgba(255,255,255,0.28)");
    wpBox(6, -1.2, 6, 2, 0.5, "#94a3b8");
  } else if (type === "m4") {
    const gunmetal = createGradient(ctx, 0, -6, 0, 6, [[0, "#64748b"], [0.45, "#475569"], [1, "#1e293b"]]);
    const matte = createGradient(ctx, 0, -6, 0, 6, [[0, "#334155"], [0.5, "#1e293b"], [1, "#0f172a"]]);
    wpShape([[-17, -3.5], [-11, -3.5], [-11, 6], [-17, 6]], matte);
    wpShape([[-11, -2], [-4, -2], [-4, 2.5], [-11, 2.5]], gunmetal);
    wpShape([[-4, 2.5], [1, 2.5], [-1.5, 11.5], [-6, 11]], matte);
    wpShape([[8, 4], [13.5, 4], [15.5, 15.5], [10.2, 16]], gunmetal);
    wpLine([[11, 6], [12.5, 13.5]], "rgba(255,255,255,0.16)", 1);
    wpShape([[-5, -4.5], [13.5, -4.5], [13.5, 4.5], [-5, 4.5]], gunmetal);
    wpShape([[13.5, -3.4], [32, -3.4], [32, 3], [13.5, 3]], matte);
    for (let i = 0; i < 5; i++) wpLine([[16 + i * 3.4, -2.6], [16 + i * 3.4, 2.2]], "#0d0f17", 1.2);
    wpShape([[32, -1.8], [41, -1.8], [41, 1.4], [32, 1.4]], gunmetal);
    wpShape([[41, -2.6], [46, -2.6], [46, 2.2], [41, 2.2]], matte);
    wpShape([[-2, -4.5], [0, -8], [10.5, -8], [12.5, -4.5]], matte);
    wpBox(-3, -3.4, 14, 1.3, 0.5, "rgba(255,255,255,0.28)");
  } else if (type === "awp") {
    const olive = createGradient(ctx, 0, -6, 0, 8, [[0, "#658354"], [0.45, "#4a633d"], [1, "#24331d"]]);
    const steel = createGradient(ctx, 0, -5, 0, 5, [[0, "#475569"], [0.5, "#1e293b"], [1, "#0f172a"]]);
    wpShape([[2, 4.5], [9, 4.5], [9, 10.5], [2, 10.5]], steel);
    wpShape([[-23, -2.5], [16, -2.5], [16, 5], [6, 5], [1, 8.5], [-12, 8.5], [-16, 5], [-23, 5]], olive);
    wpBox(-15, 0.8, 7, 3.2, 1.5, "#0d0f17");
    wpShape([[-25.5, -2.8], [-22.5, -2.8], [-22.5, 5.2], [-25.5, 5.2]], steel);
    wpShape([[16, -1.8], [58, -1.8], [58, 1.8], [16, 1.8]], steel);
    wpShape([[57.5, -2.8], [65, -2.8], [65, 2.8], [57.5, 2.8]], steel);
    wpShape([[-3, -9.2], [20, -9.2], [20, -4.2], [-3, -4.2]], steel);
    wpShape([[-5.5, -10.2], [-1.5, -10.2], [-1.5, -3.2], [-5.5, -3.2]], steel);
    wpShape([[18, -10.8], [24.5, -10.8], [24.5, -2.8], [18, -2.8]], steel);
    wpBox(-1, -8, 19, 1.4, 0.5, "rgba(255,255,255,0.34)");
    wpBox(22, -9.5, 1.6, 5.2, 0.5, "#38bdf8");
    wpLine([[25, 2], [31, 8.5]], "#0d0f17", 2.4);
    wpDisc(-5, 0.5, 2.2, "#cbd5e1", true);
  } else if (type === "rocket") {
    const green = createGradient(ctx, 0, -9, 0, 9, [[0, "#4d7c4d"], [0.5, "#2d4f2d"], [1, "#162916"]]);
    const metal = createGradient(ctx, 0, -7, 0, 7, [[0, "#94a3b8"], [0.5, "#475569"], [1, "#1e293b"]]);
    wpShape([[-9, 5.5], [-4, 5.5], [-4, 12.5], [-9, 12.5]], "#1e293b");
    wpShape([[11, 5.5], [16, 5.5], [16, 12.5], [11, 12.5]], "#1e293b");
    wpShape([[-22, -6.5], [32, -6.5], [32, 6.5], [-22, 6.5]], green);
    wpShape([[32, -5.5], [45, -2], [45, 2], [32, 5.5]], "#dc2626");
    wpShape([[-27, -5.5], [-22, -5.5], [-22, 5.5], [-27, 5.5]], metal);
    wpShape([[-19, -7.5], [-15.5, -7.5], [-15.5, 7.5], [-19, 7.5]], metal);
    wpShape([[24, -7.5], [27.5, -7.5], [27.5, 7.5], [24, 7.5]], metal);
    wpShape([[4, -10.5], [13, -10.5], [13, -6.2], [4, -6.2]], "#1e293b");
    wpBox(10, -9.5, 2.2, 2.2, 0.5, "#38bdf8");
    wpBox(-14, -4.8, 36, 1.8, 0.8, "rgba(255,255,255,0.22)");
  } else if (type === "laser") {
    const whiteArmor = createGradient(ctx, 0, -7, 0, 7, [[0, "#ffffff"], [0.5, "#e2e8f0"], [1, "#94a3b8"]]);
    const darkArmor = createGradient(ctx, 0, -7, 0, 7, [[0, "#334155"], [0.5, "#1e293b"], [1, "#0f172a"]]);
    wpShape([[-2, 4.5], [3, 4.5], [1, 12.5], [-5, 12]], darkArmor);
    wpShape([[-11, -5.5], [29, -5.5], [29, 5.5], [-11, 5.5]], whiteArmor);
    wpBox(-6, -2.5, 31, 5, 1.5, darkArmor);
    wpGlow(7, 0, 11, "0,255,255", 0.35);
    wpBox(-1, -1.3, 18, 2.6, 1, "#22d3ee");
    wpDisc(-1, 0, 3.2, "#a5f3fc", true);
    wpShape([[29, -4.5], [33.5, -4.5], [33.5, 4.5], [29, 4.5]], whiteArmor);
    wpShape([[34.5, -3.5], [38, -3.5], [38, 3.5], [34.5, 3.5]], whiteArmor);
    wpDisc(39.5, 0, 2.2, "#22d3ee");
  } else if (type === "portal_blue" || type === "portal_orange") {
    const pCol = type === "portal_blue" ? "#38bdf8" : "#fb923c";
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-10, -6, 26, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pCol;
    ctx.beginPath();
    ctx.roundRect(-3, -3.5, 13, 7, 3);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, -1.5, 7, 3);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(24, -6);
    ctx.moveTo(16, 0);
    ctx.lineTo(26, 0);
    ctx.moveTo(16, 4);
    ctx.lineTo(24, 6);
    ctx.stroke();
    ctx.fillStyle = pCol;
    ctx.beginPath();
    ctx.arc(24, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "shotgun") {
    const wood = createGradient(ctx, 0, -4, 0, 6, [[0, "#b86b2b"], [0.5, "#8b4513"], [1, "#4a2509"]]);
    const steel = createGradient(ctx, 0, -4, 0, 5, [[0, "#64748b"], [0.5, "#334155"], [1, "#0f172a"]]);
    wpShape([[-19, -2], [-6, -2.5], [-6, 4], [-13, 6.5], [-19, 4.5]], wood);
    wpShape([[-6, -3.5], [9, -3.5], [9, 4], [-6, 4]], steel);
    wpShape([[9, -2.8], [33, -2.8], [33, 0.8], [9, 0.8]], steel);
    wpShape([[9, 0.8], [28, 0.8], [28, 3.2], [9, 3.2]], "#1e293b");
    wpShape([[11, -0.2], [23, -0.2], [23, 4.6], [11, 4.6]], wood);
    for (let i = 0; i < 4; i++) wpLine([[13 + i * 2.7, 0.4], [13 + i * 2.7, 4]], "#3a1c06", 1);
    wpBox(-4, -2.5, 11, 1.3, 0.5, "rgba(255,255,255,0.28)");
  } else if (type === "pistol") {
    const gunmetal = createGradient(ctx, 0, -5, 0, 4, [[0, "#94a3b8"], [0.35, "#475569"], [1, "#1e293b"]]);
    wpShape([[-3, 1], [3.5, 1], [1.5, 11], [-5.5, 10.5]], "#1e293b");
    wpLine([[3, 2], [7, 2], [7, 5.5], [2.5, 6]], "#0d0f17", 1.5);
    wpShape([[-5, -4.8], [17, -4.8], [17, 1.6], [-5, 1.6]], gunmetal);
    wpBox(-3.5, -3.6, 18, 1.4, 0.5, "rgba(255,255,255,0.34)");
    wpBox(14, -6.2, 2.2, 1.5, 0.4, "#facc15");
    wpBox(-4.5, -6, 2.2, 1.3, 0.4, "#0d0f17");
  } else if (type === "revolver") {
    const chrome = createGradient(ctx, 0, -6, 0, 5, [[0, "#f1f5f9"], [0.45, "#94a3b8"], [1, "#334155"]]);
    const grip = createGradient(ctx, -6, 1, 2, 12, [[0, "#9a4f1f"], [0.5, "#6b320e"], [1, "#3b1806"]]);
    wpShape([[-2, 1], [3, 1], [0.5, 11.5], [-6.5, 10.5], [-4.5, 4.5]], grip);
    wpShape([[-5.5, -3.5], [-2.5, -6.2], [-1.2, -3.5]], "#475569");
    wpLine([[2.5, 2], [7, 2], [6.5, 5.8], [1.5, 6]], "#0d0f17", 1.6);
    wpShape([[-2.5, -4.5], [10.5, -4.5], [10.5, 2.8], [-2.5, 2.8]], chrome);
    wpBox(1.5, -4.2, 7.5, 6.6, 1.5, "#64748b");
    for (const cy of [-2.3, -0.5, 1.3]) wpLine([[2.3, cy], [8.2, cy]], "#1e293b", 0.9);
    wpShape([[10.5, -4.2], [25, -4.2], [25, 0.2], [10.5, 0.2]], chrome);
    wpBox(11.5, 0.2, 10.5, 1.9, 0.6, "#334155");
    wpBox(22.2, -5.8, 2.2, 1.7, 0.4, "#facc15");
    wpBox(11.5, -3.3, 12, 1.2, 0.4, "rgba(255,255,255,0.45)");
  } else if (type === "smg_m45") {
    const steel = createGradient(ctx, 0, -5, 0, 5, [[0, "#64748b"], [0.45, "#334155"], [1, "#0f172a"]]);
    const dark = createGradient(ctx, 0, -5, 0, 5, [[0, "#334155"], [1, "#0f172a"]]);
    wpLine([[-16, -2], [-5, -2], [-5, 3], [-15, 3.8], [-16, -2]], "#1e293b", 2.2);
    wpShape([[-3, 2.5], [2.5, 2.5], [0.5, 11], [-4.5, 10.5]], "#1e293b");
    wpShape([[10.5, 3.2], [15, 3.2], [14.2, 15.5], [9.8, 15.2]], dark);
    wpLine([[11.6, 5], [11.2, 13.5]], "rgba(255,255,255,0.16)", 1);
    wpShape([[-5.5, -4.2], [18, -4.2], [18, 3.2], [-5.5, 3.2]], steel);
    wpShape([[18, -3.1], [31, -3.1], [31, 1.9], [18, 1.9]], dark);
    for (let i = 0; i < 4; i++) wpDisc(20.5 + i * 2.8, -0.6, 1.0, "#0d0f17");
    wpShape([[31, -1.6], [36, -1.6], [36, 0.6], [31, 0.6]], steel);
    wpBox(-4, -3.2, 19, 1.3, 0.4, "rgba(255,255,255,0.28)");
    wpBox(33.5, -3.5, 1.8, 1.9, 0.4, "#94a3b8");
  } else if (type === "smg_ppsh") {
    const wood = createGradient(ctx, 0, -4, 0, 8, [[0, "#c27a38"], [0.5, "#8b4b16"], [1, "#4a2408"]]);
    const steel = createGradient(ctx, 0, -5, 0, 5, [[0, "#64748b"], [0.45, "#334155"], [1, "#0f172a"]]);
    wpShape([[-20, -1.8], [-3, -3.2], [6, -2.8], [6, 3.5], [-1.5, 4.8], [-12, 6.2], [-20, 5.2]], wood);
    wpDisc(12, 9.2, 7.6, createGradient(ctx, 6, 3, 18, 15, [[0, "#475569"], [0.5, "#1e293b"], [1, "#0f172a"]]), true);
    wpDisc(12, 9.2, 4.6, "#334155", true);
    wpDisc(12, 9.2, 1.8, "#94a3b8");
    wpShape([[4, -4.4], [18, -4.4], [18, 2.8], [4, 2.8]], steel);
    wpShape([[18, -3.8], [38, -3.8], [38, 2.2], [18, 2.2]], steel);
    for (let i = 0; i < 6; i++) wpBox(20 + i * 2.8, -2.6, 1.4, 3.2, 0.4, "#0d0f17");
    wpShape([[38, -3.2], [43, -2.4], [43, 1.8], [38, 2.2]], "#1e293b");
    wpBox(5, -3.4, 11, 1.2, 0.4, "rgba(255,255,255,0.3)");
  } else if (type === "lever") {
    const wood = createGradient(ctx, 0, -4, 0, 7, [[0, "#a85a24"], [0.5, "#78350f"], [1, "#3b1705"]]);
    const brass = createGradient(ctx, 0, -5, 0, 5, [[0, "#fde047"], [0.45, "#ca8a04"], [1, "#713f12"]]);
    const steel = createGradient(ctx, 0, -4, 0, 4, [[0, "#64748b"], [0.5, "#334155"], [1, "#0f172a"]]);
    wpShape([[-22, -1.8], [-5, -2.6], [-5, 3.8], [-15, 6.2], [-22, 4.8]], wood);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(-2, 2.8, 9, 5.2, 2.5);
    ctx.stroke();
    wpShape([[-5.5, -3.8], [10.5, -3.8], [10.5, 3.6], [-5.5, 3.6]], brass);
    wpShape([[10.5, -2.2], [24, -2.2], [24, 2.6], [10.5, 2.6]], wood);
    wpShape([[24, -2.6], [46, -2.6], [46, 0.2], [24, 0.2]], steel);
    wpShape([[24, 0.2], [44, 0.2], [44, 2.2], [24, 2.2]], "#1e293b");
    wpBox(43, -4.4, 2, 1.9, 0.4, "#facc15");
    wpBox(-3.5, -2.7, 12, 1.2, 0.4, "rgba(255,255,255,0.45)");
  } else if (type === "silenced") {
    const slide = createGradient(ctx, 0, -5, 0, 4, [[0, "#475569"], [0.5, "#1e293b"], [1, "#0f172a"]]);
    wpShape([[-3, 1], [3.2, 1], [1.2, 11], [-5.5, 10.5]], "#1e293b");
    wpBox(-2.8, 4.5, 5.5, 1.8, 0.5, "#475569");
    wpLine([[2.8, 2], [6.8, 2], [6.5, 5.2], [2.2, 5.6]], "#0d0f17", 1.4);
    wpShape([[-5, -4.5], [15.5, -4.5], [15.5, 1.4], [-5, 1.4]], slide);
    wpShape([[15.5, -3.5], [32.5, -3.5], [32.5, 0.9], [15.5, 0.9]], "#0f172a");
    for (let x = 19.5; x < 31; x += 3.5) wpLine([[x, -3.1], [x, 0.5]], "#475569", 1.0);
    wpBox(-3.5, -3.5, 16, 1.2, 0.4, "rgba(255,255,255,0.22)");
    wpBox(13, -5.6, 2, 1.2, 0.3, "#22d3ee");
  } else if (type === "sks") {
    const wood = createGradient(ctx, 0, -4, 0, 7, [[0, "#b86b2b"], [0.5, "#854d0e"], [1, "#422006"]]);
    const steel = createGradient(ctx, 0, -5, 0, 5, [[0, "#64748b"], [0.45, "#334155"], [1, "#0f172a"]]);
    wpShape([[-22, -1.6], [-4, -2.8], [26, -2.8], [26, 2.8], [-2, 4.5], [-13, 6.2], [-22, 4.8]], wood);
    wpShape([[7, 2.4], [14.5, 2.4], [13.2, 9.8], [6.2, 9.2]], "#1e293b");
    wpShape([[-4, -4.2], [17, -4.2], [17, 1.8], [-4, 1.8]], steel);
    wpShape([[17, -3.6], [30, -3.6], [30, -1.2], [17, -1.2]], "#1e293b");
    wpShape([[26, -1.8], [46, -1.8], [46, 0.9], [26, 0.9]], steel);
    wpShape([[30, 1.0], [45, 1.0], [47, 2.0], [30, 2.2]], "#cbd5e1");
    wpShape([[42, -1.8], [44, -5.2], [45.5, -1.8]], "#0f172a");
    wpBox(-2, -3.2, 17, 1.2, 0.4, "rgba(255,255,255,0.28)");
  } else if (type === "knife") {
    const ink = "#0d0f17";
    const accent = opts && opts.accent || "#ed4245";
    ctx.fillStyle = "#1e2433";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-7, -2.4, 10, 4.8, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(2, -4.2, 2.4, 8.4);
    ctx.strokeRect(2, -4.2, 2.4, 8.4);
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(4.4, -2.5);
    ctx.lineTo(21, -0.8);
    ctx.quadraticCurveTo(14.5, 3.2, 4.4, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(5.2, -1.6, 11.5, 1.2);
  } else if (type === "sword" || type === "melee_sword") {
    const ink = "#0d0f17";
    const accent = opts && opts.accent || "#facc15";
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-13, 0, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1e2433";
    ctx.fillRect(-11, -2.3, 10, 4.6);
    ctx.strokeRect(-11, -2.3, 10, 4.6);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(-2.5, -8, 4, 16, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(1.5, -3.4);
    ctx.lineTo(52, -2);
    ctx.lineTo(58, 0);
    ctx.lineTo(52, 2);
    ctx.lineTo(1.5, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(2.2, -2.5);
    ctx.lineTo(51, -1.3);
    ctx.lineTo(56, 0);
    ctx.lineTo(2.2, 0);
    ctx.closePath();
    ctx.fill();
  } else if (type === "javelin" || type === "melee_javelin" || type === "melee_javelin_throw") {
    const ink = "#0d0f17";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(50, 0);
    ctx.stroke();
    ctx.strokeStyle = "#8b4d23";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(50, 0);
    ctx.stroke();
    ctx.fillStyle = "#252b3b";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.fillRect(-5, -2.3, 12, 4.6);
    ctx.strokeRect(-5, -2.3, 12, 4.6);
    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(48, -4.4);
    ctx.lineTo(71, 0);
    ctx.lineTo(48, 4.4);
    ctx.lineTo(51, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(50, -2.6);
    ctx.lineTo(68, 0);
    ctx.lineTo(52, 0);
    ctx.closePath();
    ctx.fill();
  } else if (type === "bow" || type === "melee_bow") {
    const ink = "#0d0f17";
    const charge = Math.max(0, Math.min(1, opts && opts.charge || 0));
    const vib = opts && opts.vib || 0;
    const accent = opts && opts.accent || "#ed4245";
    const hasAmmo = !(opts && opts.ammo === 0);
    const flex = charge * 4.2;
    const topX = -flex;
    const topY = -17.5 + flex * 0.35;
    const botX = -flex;
    const botY = 17.5 - flex * 0.35;
    const pullX = -3 - charge * 13 + vib;
    ctx.strokeStyle = "rgba(241, 245, 249, 0.9)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(pullX, 0);
    ctx.lineTo(botX, botY);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(10, -10, 8, 0);
    ctx.quadraticCurveTo(10, 10, botX, botY);
    ctx.stroke();
    ctx.strokeStyle = "#9a5b2c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(10, -10, 8, 0);
    ctx.quadraticCurveTo(10, 10, botX, botY);
    ctx.stroke();
    ctx.strokeStyle = "#1e2433";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(8.2, -3.5);
    ctx.lineTo(8.2, 3.5);
    ctx.stroke();
    if (hasAmmo && (charge > 0.01 || Math.abs(vib) < 0.2)) {
      const ax = pullX;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.lineTo(ax + 26, 0);
      ctx.stroke();
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.lineTo(ax + 26, 0);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.lineTo(ax + 5, -3.5);
      ctx.lineTo(ax + 7, 0);
      ctx.lineTo(ax + 5, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(ax + 24, -3);
      ctx.lineTo(ax + 32, 0);
      ctx.lineTo(ax + 24, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (charge > 0.85 && typeof Cosmetics !== "undefined" && Cosmetics._drawStar4) {
        ctx.fillStyle = "#fef08a";
        Cosmetics._drawStar4(ctx, ax + 31, 0, 5.2, 1.5, performance.now() * 8e-3);
      }
    }
  } else if (type === "melee_bow_arrow") {
    // Centered around arrowhead tip (0,0) so 10x10 physics hitbox matches visual tip symmetrically in all 360° directions
    const wood = "#d35400";
    ctx.fillStyle = wood;
    ctx.fillRect(-38, -1, 38, 2);
    ctx.fillStyle = "#bdc3c7";
    ctx.beginPath();
    ctx.moveTo(0, -2.6);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 2.6);
    ctx.fill();
    ctx.fillStyle = "#ecf0f1";
    ctx.beginPath();
    ctx.moveTo(-38, -1);
    ctx.lineTo(-32, -4);
    ctx.lineTo(-30, -1);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-38, 1);
    ctx.lineTo(-32, 4);
    ctx.lineTo(-30, 1);
    ctx.fill();
  } else if (type === "ninjaStar" || type === "melee_ninja_star") {
    const metal = createGradient(ctx, -5, -5, 5, 5, [[0, "#fff"], [0.5, "#aaa"], [1, "#555"]]);
    ctx.fillStyle = metal;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 2 + Math.PI / 4);
      ctx.moveTo(2, 2);
      ctx.lineTo(12, 0);
      ctx.lineTo(2, -2);
      ctx.restore();
    }
    ctx.fill();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === "freeze") {
    const iceGrad = createGradient(ctx, -6, -6, 6, 6, [[0, "#ffffff"], [0.45, "#38bdf8"], [1, "#0284c7"]]);
    wpGlow(0, -1, 12, "56,189,248", 0.32);
    wpDisc(0, -1, 8.5, iceGrad, true);
    wpDisc(-2.5, -3.5, 2.4, "rgba(255,255,255,0.88)");
    wpBox(-3, -11.5, 6, 3.2, 1, "#1e293b");
  } else if (type === "grenade") {
    const bodyGrad = createGradient(ctx, -6, -6, 6, 6, [[0, "#4ade80"], [0.6, "#16a34a"], [1, "#14532d"]]);
    wpDisc(0, 0, 8, bodyGrad, true);
    wpLine([[-7, 0], [7, 0]], "rgba(13,15,23,0.45)", 1.2);
    wpLine([[0, -7], [0, 7]], "rgba(13,15,23,0.45)", 1.2);
    wpShape([[-3, -10.5], [3, -10.5], [3, -7], [-3, -7]], "#334155");
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-5, -9, 2.6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === "harpoon") {
    const t = opts && opts.t !== void 0 ? opts.t : performance.now() / 1e3;
    const metal = createGradient(ctx, 0, -8, 0, 4, [[0, "#8a93a0"], [0.35, "#5b6066"], [1, "#1f2226"]]);
    const black = createGradient(ctx, 0, -8, 0, 8, [[0, "#3a3d40"], [0.5, "#1a1a1a"], [1, "#0c0c0c"]]);
    const wood = createGradient(ctx, -8, 0, 6, 12, [[0, "#8B4513"], [1, "#3A1C06"]]);
    wpFill([[-9, -5], [-17, -3], [-18, 4], [-13, 5], [-8, 1]], wood);
    wpFill([[-4, 2], [3, 2], [-1, 14], [-8, 13]], wood);
    wpLine([[3, 3], [8, 4], [7, 8], [1, 9]], "#111111", 1);
    wpBox(-10, -6, 24, 9, 2, metal);
    wpBox(14, -5, 24, 6, 1, black);
    wpBox(14, -8, 22, 2.5, 1, metal);
    for (let x = 17; x < 34; x += 5) wpBox(x, -6, 2, 8, 0.5, metal);
    wpBox(37, -7, 5, 10, 1.5, metal);
    wpBox(-4, -10, 12, 3, 1, black);
    wpBox(-6, -4.5, 18, 1.2, 0, "rgba(255,255,255,0.28)");
    const a = opts && opts.reel ? t * 14 : 0;
    wpDisc(14, 7, 7.5, createGradient(ctx, 8, 1, 20, 13, [[0, "#ffb347"], [1, "#a34f0b"]]));
    for (const r of [5.5, 3.5]) {
      ctx.strokeStyle = "rgba(60,25,0,0.6)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(14, 7, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const b = a + i * Math.PI * 2 / 3;
      wpLine([[14, 7], [14 + Math.cos(b) * 6, 7 + Math.sin(b) * 6]], "#3a3d40", 1.4);
    }
    wpDisc(14, 7, 2, "#cbd5e1");
    if (!(opts && (opts.empty || opts.ammo === 0))) drawHarpoonHook(42, -2);
  } else if (type === "hammer") {
    const t = opts && opts.t !== void 0 ? opts.t : performance.now() / 1e3;
    const k = Math.max(0, Math.min(1, opts && opts.charge || 0));
    const mix = (a, b) => Math.round(a + (b - a) * k);
    wpShape([[-12, -2.8], [40, -2.8], [40, 2.8], [-12, 2.8]], createGradient(ctx, 0, -3, 0, 3, [[0, "#b5763f"], [1, "#5C2E0B"]]));
    wpShape([[-11, -3.8], [5, -3.8], [5, 3.8], [-11, 3.8]], "#1e2433");
    for (let x = -9; x < 3; x += 3.5) wpLine([[x, -3.4], [x + 2.5, 3.4]], "#64748b", 1);
    wpDisc(-13.5, 0, 3.6, "#facc15", true);
    wpShape([[30, -5], [37, -5], [37, 5], [30, 5]], "#facc15");
    ctx.save();
    if (k > 0.3) ctx.translate(Math.sin(t * 90) * k * 1.6, Math.cos(t * 77) * k * 1.6);
    if (k > 0.05) wpGlow(47, 0, 22 + k * 18, "255,138,30", k * 0.55);
    wpShape([[36, -13], [39, -17], [55, -17], [58, -13], [58, 13], [55, 17], [39, 17], [36, 13]], createGradient(ctx, 36, 0, 58, 0, [[0, `rgb(${mix(120, 255)},${mix(130, 160)},${mix(145, 60)})`], [1, `rgb(${mix(55, 190)},${mix(62, 70)},${mix(75, 20)})`]]));
    for (const y of [-19, 12]) {
      wpShape([[34, y], [60, y], [60, y + 7], [34, y + 7]], createGradient(ctx, 0, y, 0, y + 7, [[0, "#f1f5f9"], [1, "#64748b"]]));
      for (const x of [38, 56]) wpDisc(x, y + 3.5, 1.4, "#1e2433");
    }
    wpShape([[36, -5], [28, 0], [36, 5]], "#cbd5e1");
    wpLine([[41, -9], [41, 9]], "rgba(255,255,255,0.55)", 2);
    wpLine([[50, -8], [46, -2], [51, 1], [47, 8]], k > 0 ? `rgba(254,240,138,${0.3 + k * 0.7})` : "#2a2f3a", 1.4);
    if (k >= 1) {
      for (let i = 0; i < 6; i++) {
        const q = wpNoise(i + Math.floor(t * 18) * 7) * Math.PI * 2;
        wpLine([[47 + Math.cos(q) * 20, Math.sin(q) * 20], [47 + Math.cos(q) * 30, Math.sin(q) * 30]], "#fef08a", 2);
      }
    }
    ctx.restore();
  } else if (type === "lightning_staff") {
    const t = opts && opts.t !== void 0 ? opts.t : performance.now() / 1e3;
    const k = Math.max(0, Math.min(1, opts && opts.charge || 0));
    const shaft = createGradient(ctx, 0, -3, 0, 3, [[0, "#5b7bd5"], [0.5, "#2b4486"], [1, "#16224a"]]);
    const gold = createGradient(ctx, 0, -12, 0, 12, [[0, "#fef08a"], [0.5, "#facc15"], [1, "#a16207"]]);
    wpShape([[-13, -2.5], [42, -2.5], [42, 2.5], [-13, 2.5]], shaft);
    wpShape([[-19, 0], [-13, -4], [-11, 0], [-13, 4]], gold);
    for (const x of [-4, 16, 36]) wpBox(x, -3.8, 3.5, 7.6, 1, gold);
    wpLine([[2, -1], [8, 1], [12, -1], [15, 1]], "#8ff6ff", 1);
    wpLine([[22, -1], [27, 1], [31, -1], [35, 1]], "#8ff6ff", 1);
    for (const m of [1, -1]) wpShape([[40, -3 * m], [46, -11 * m], [57, -13 * m], [66, -8 * m], [57, -9 * m], [49, -7 * m], [46, -2 * m]], gold);
    wpGlow(55, 0, 14 + k * 18, "102,255,255", 0.35 + k * 0.35);
    const orbR = 5.5 + k * 3 + Math.sin(t * 8) * 0.6;
    wpDisc(55, 0, orbR, "#22d3ee");
    wpDisc(54.5, -0.5, orbR * 0.66, "#fef08a");
    wpDisc(53.8, -1.2, orbR * 0.34, "#ffffff");
    for (let i = 0; i < 2; i++) {
      const q = Math.floor(t * 12) * 9 + i, a = wpNoise(q) * Math.PI * 2;
      wpZap(55, 0, 55 + Math.cos(a) * (10 + k * 18), Math.sin(a) * (10 + k * 18), q, 7, "#bbffff", 1.2);
    }
  } else if (type === "blood_staff") {
    const t = opts && opts.t !== void 0 ? opts.t : performance.now() / 1e3;
    const hp = Math.max(0, Math.min(1, opts && opts.hp !== void 0 ? opts.hp : 1));
    const beat = Math.pow(Math.abs(Math.sin(t * 3.5)), 8);
    const bark = createGradient(ctx, 0, -5, 0, 6, [[0, "#7a1c30"], [0.5, "#3d0b17"], [1, "#160307"]]);
    const bone = createGradient(ctx, 0, -12, 0, 12, [[0, "#f1e4d0"], [1, "#8c7560"]]);
    wpShape([[-16, 0], [-6, -4], [8, -5], [24, -1], [42, -4], [44, 2], [24, 5], [8, 1], [-6, 3]], bark);
    for (const [x, y, d] of [[-2, -4, -1], [16, 3, 1], [32, -2, -1]]) wpShape([[x, y], [x + 2, y + d * 6], [x + 6, y]], bone);
    wpLine([[-10, 0], [2, -2], [16, 0], [30, 2], [40, -1]], `rgba(255,60,80,${0.35 + beat * 0.6 * hp})`, 1.2);
    for (const x of [-10, -6, -2]) wpLine([[x, -3.5], [x + 2, 3]], "#c9a06a", 1.4);
    for (const m of [1, -1]) wpShape([[40, -2 * m], [45, -11 * m], [56, -13 * m], [66, -5 * m], [56, -8 * m], [49, -7 * m], [47, -m]], bone);
    wpGlow(53, 0, 12 + beat * 12, "255,43,69", (0.28 + beat * 0.35) * hp);
    ctx.save();
    ctx.translate(53, 0);
    ctx.scale(1 + beat * 0.18, 1 + beat * 0.18);
    const red = Math.round(90 + 150 * hp);
    wpShape([[-7, 0], [-2, -7], [4, -5], [8, 0], [4, 5], [-2, 7]], createGradient(ctx, -6, -6, 6, 6, [[0, `rgb(${red},90,110)`], [0.5, `rgb(${red},20,45)`], [1, "#4a0512"]]));
    wpFill([[-4, -1], [-1, -5], [2, -4], [0, -1]], "rgba(255,255,255,0.6)");
    ctx.restore();
    const drip = t * 0.8 % 1;
    wpDisc(53, 8 + drip * 12, 1.8 * (1 - drip) * hp, "#e11d48");
  } else if (type === "ice_staff") {
    const t = opts && opts.t !== void 0 ? opts.t : performance.now() / 1e3;
    const frost = createGradient(ctx, 0, -3, 0, 3, [[0, "#f0faff"], [0.5, "#a9c9de"], [1, "#4f728e"]]);
    const silver = createGradient(ctx, 0, -10, 0, 10, [[0, "#ffffff"], [0.5, "#b8c7d9"], [1, "#5b6b80"]]);
    const ice = createGradient(ctx, 46, -12, 64, 10, [[0, "#ffffff"], [0.45, "#8fe8ff"], [1, "#1d8fd1"]]);
    wpShape([[-13, -2.5], [40, -2.5], [40, 2.5], [-13, 2.5]], frost);
    wpShape([[-20, 0], [-13, -3.5], [-13, 3.5]], ice);
    wpBox(-6, -3.8, 12, 7.6, 1.5, "#1e3a5f");
    for (let x = -3; x < 5; x += 3) wpLine([[x, -3], [x + 2, 3]], "#7dd3fc", 0.9);
    wpShape([[36, -4], [44, -8], [48, -5], [46, 0], [48, 5], [44, 8], [36, 4]], silver);
    wpGlow(55, 0, 18, "127,233,255", 0.35);
    wpShape([[46, -4], [53, -15], [55, -4]], ice);
    wpShape([[46, 4], [52, 13], [55, 3]], ice);
    wpShape([[45, 0], [52, -8], [66, 0], [52, 8]], ice);
    wpLine([[45, 0], [66, 0]], "rgba(255,255,255,0.7)", 0.9);
    wpFill([[49, -2], [53, -6], [58, -3]], "rgba(255,255,255,0.65)");
    for (const [x, h] of [[22, 6], [28, 9], [33, 5]]) wpFill([[x - 1.8, 2.5], [x + 1.8, 2.5], [x, 2.5 + h]], "rgba(190,240,255,0.9)");
    for (let i = 0; i < 3; i++) {
      const a = t * 1.8 + i * Math.PI * 2 / 3, x = 54 + Math.cos(a) * 18, y = Math.sin(a) * 16;
      for (let j = 0; j < 3; j++) {
        const b = j * Math.PI / 3;
        wpLine([[x - Math.cos(b) * 3, y - Math.sin(b) * 3], [x + Math.cos(b) * 3, y + Math.sin(b) * 3]], "#e8fbff", 1);
      }
    }
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = "transparent";
}
