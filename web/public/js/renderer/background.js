// Procedural pixel-art parallax background renderer (0 KB image assets).
// Focus: iconic landmark silhouettes per theme + muted misty contrast so playable platforms pop sharply.
// Baked once per theme at 480x270 and scaled with imageSmoothingEnabled = false.

const BG_STAGE_OVERRIDES = {
  sniper_towers: "night_town",
  thunder_dome: "night_town",
  shuriken_rooftops: "night_town",
  ghost_forest: "haunted_forest",
  glitch_lab: "neon",
  laser_lab: "scifi_lab",
  blackout_lab: "scifi_lab",
  kings_crown: "treasure_hoard",
  wind_canyon: "rocky_pass",
  boulder_canyon: "rocky_pass",
  team_battleground: "volcano",
  factory_belt: "industrial",
  saw_corridor: "industrial",
  toxic_cage: "scifi_lab",
  hot_potato: "night_town",
  black_hole: "space",
  portal_arena: "neon",
  conveyor_factory: "industrial",
  tnt_tilt: "industrial",
  endless_well: "space",
  glass_apartment: "volcano",
  clock_tower: "dungeon"
};

const PW = 480;
const PH = 270;

const PROC_THEMES = {
  urban:          { kind: "monolith_city", seed: 11, sky: ["#162033", "#263652", "#474659"], far: "#28354f", mid: "#1d273c", accent: "#f6c177", haze: "rgba(56, 62, 86, 0.34)", glow: { x: 0.5, y: 0.62, r: 155, c: "rgba(246, 193, 119, 0.22)" } },
  night_town:     { kind: "cathedral_city",seed: 22, sky: ["#0e172c", "#1b2a4a", "#33476b"], far: "#223354", mid: "#192642", accent: "#fde68a", haze: "rgba(42, 58, 90, 0.32)", glow: { x: 0.72, y: 0.28, r: 115, c: "rgba(210, 228, 255, 0.26)" }, moon: true },
  neon:           { kind: "synth_disc",    seed: 33, sky: ["#140c2b", "#2a1650", "#5b2468"], far: "#2d1a52", mid: "#1e133b", accent: "#38bdf8", accent2: "#f472b6", haze: "rgba(62, 26, 84, 0.26)", glow: { x: 0.5, y: 0.62, r: 165, c: "rgba(244, 114, 182, 0.28)" } },
  volcano:        { kind: "volcano",       seed: 44, sky: ["#1e1010", "#3a1b16", "#6d2e1b"], far: "#42211a", mid: "#2b1613", accent: "#ff9b42", haze: "rgba(86, 36, 22, 0.34)", glow: { x: 0.5, y: 0.58, r: 160, c: "rgba(255, 130, 50, 0.34)" } },
  industrial:     { kind: "reactor_yard",  seed: 55, sky: ["#181c24", "#282f3a", "#473b34"], far: "#2b313b", mid: "#20252e", accent: "#fbbf24", haze: "rgba(54, 48, 46, 0.36)", glow: { x: 0.48, y: 0.62, r: 150, c: "rgba(251, 146, 60, 0.22)" } },
  nature:         { kind: "valley_tree",   seed: 66, sky: ["#142926", "#23453e", "#456b5d"], far: "#24433c", mid: "#1a332d", accent: "#fef08a", haze: "rgba(48, 84, 72, 0.34)", glow: { x: 0.38, y: 0.36, r: 145, c: "rgba(220, 248, 210, 0.24)" } },
  haunted_forest: { kind: "valley_tree",   seed: 77, sky: ["#0e1a18", "#1a302b", "#314f45"], far: "#1c332d", mid: "#132420", accent: "#bef264", haze: "rgba(32, 58, 50, 0.36)", glow: { x: 0.66, y: 0.26, r: 120, c: "rgba(190, 242, 100, 0.24)" }, moon: true },
  sky:            { kind: "floating_isle", seed: 88, sky: ["#1b2a4a", "#354b75", "#8a5a68"], far: "#3b4c70", mid: "#2a3857", accent: "#fef3c7", haze: "rgba(110, 82, 98, 0.28)", glow: { x: 0.5, y: 0.62, r: 175, c: "rgba(253, 224, 150, 0.32)" } },
  ice:            { kind: "glacier_spire", seed: 99, sky: ["#0d1e36", "#1b3b5c", "#3c688a"], far: "#234869", mid: "#193652", accent: "#bae6fd", haze: "rgba(48, 92, 128, 0.32)", glow: { x: 0.5, y: 0.32, r: 155, c: "rgba(145, 220, 255, 0.26)" } },
  desert:         { kind: "mesa_arch",     seed: 111, sky: ["#2e1a12", "#59301e", "#a15832"], far: "#5c3321", mid: "#3d2217", accent: "#fde68a", haze: "rgba(118, 66, 38, 0.30)", glow: { x: 0.56, y: 0.58, r: 165, c: "rgba(254, 215, 140, 0.34)" } },
  sunset:         { kind: "mesa_arch",     seed: 118, sky: ["#24122b", "#6e2a3c", "#c95f36"], far: "#592836", mid: "#381a28", accent: "#fde047", haze: "rgba(148, 64, 52, 0.28)", glow: { x: 0.5, y: 0.58, r: 185, c: "rgba(251, 176, 86, 0.38)" } },
  rocky_pass:     { kind: "mesa_arch",     seed: 122, sky: ["#201b24", "#3b2c32", "#6e473c"], far: "#423032", mid: "#2c2022", accent: "#fdba74", haze: "rgba(80, 52, 48, 0.32)", glow: { x: 0.42, y: 0.56, r: 150, c: "rgba(251, 146, 60, 0.24)" } },
  space:          { kind: "ringed_planet", seed: 133, sky: ["#070a1c", "#111b3b", "#1f3061"], far: "#1b2952", mid: "#131d3b", accent: "#7dd3fc", haze: "rgba(24, 38, 82, 0.22)", glow: { x: 0.72, y: 0.30, r: 145, c: "rgba(56, 189, 248, 0.26)" } },
  dungeon:        { kind: "cathedral",     seed: 144, sky: ["#121124", "#22203e", "#3c365c"], far: "#272442", mid: "#1b1930", accent: "#e9d5ff", haze: "rgba(48, 44, 78, 0.36)", glow: { x: 0.5, y: 0.26, r: 125, c: "rgba(220, 200, 255, 0.26)" }, moon: true },
  dark:           { kind: "cathedral",     seed: 155, sky: ["#0b0b18", "#16162b", "#2a2745"], far: "#1c1b33", mid: "#131224", accent: "#fde68a", haze: "rgba(26, 25, 48, 0.42)", glow: { x: 0.5, y: 0.26, r: 105, c: "rgba(180, 195, 225, 0.18)" }, moon: true },
  military:       { kind: "fortress_dish", seed: 166, sky: ["#181f26", "#27313b", "#45463b"], far: "#2a333b", mid: "#1f262e", accent: "#fbbf24", haze: "rgba(54, 58, 52, 0.34)", glow: { x: 0.5, y: 0.32, r: 145, c: "rgba(251, 191, 36, 0.18)" } },
  scifi_lab:      { kind: "core_ring",     seed: 177, sky: ["#08161d", "#112b36", "#1e4b57"], far: "#173742", mid: "#102730", accent: "#5eead4", haze: "rgba(22, 62, 74, 0.30)", glow: { x: 0.5, y: 0.46, r: 150, c: "rgba(94, 234, 212, 0.28)" } },
  treasure_hoard: { kind: "vault_arch",    seed: 188, sky: ["#1d1408", "#382610", "#69461a"], far: "#422d12", mid: "#2b1d0b", accent: "#fde047", haze: "rgba(82, 54, 18, 0.30)", glow: { x: 0.5, y: 0.56, r: 160, c: "rgba(250, 204, 21, 0.30)" } }
};

function _rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function _pxDisc(c, cx, cy, rad, col) {
  c.fillStyle = col;
  const r2 = rad * rad;
  for (let y = -rad; y <= rad; y++) {
    const hw = Math.round(Math.sqrt(Math.max(0, r2 - y * y)));
    c.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2, 1);
  }
}

function _pxRing(c, cx, cy, rOuter, rInner, col) {
  c.fillStyle = col;
  const o2 = rOuter * rOuter;
  const i2 = rInner * rInner;
  for (let y = -rOuter; y <= rOuter; y++) {
    const hwO = Math.round(Math.sqrt(Math.max(0, o2 - y * y)));
    const hwI = Math.abs(y) < rInner ? Math.round(Math.sqrt(Math.max(0, i2 - y * y))) : 0;
    if (hwI <= 0) {
      c.fillRect(Math.round(cx - hwO), Math.round(cy + y), hwO * 2, 1);
    } else {
      c.fillRect(Math.round(cx - hwO), Math.round(cy + y), hwO - hwI, 1);
      c.fillRect(Math.round(cx + hwI), Math.round(cy + y), hwO - hwI, 1);
    }
  }
}

function _pxRidge(c, r, baseY, amp, step, col, rimCol) {
  const count = Math.floor(PW / step);
  const hs = [];
  for (let i = 0; i < count; i++) {
    const macro = Math.sin((i / count) * Math.PI * 4) * amp * 0.34;
    hs.push(Math.round(baseY - Math.abs((r() - 0.25) * amp * 0.65) - macro));
  }
  c.fillStyle = col;
  for (let x = 0; x < PW; x++) {
    const i0 = Math.floor(x / step) % count;
    const i1 = (i0 + 1) % count;
    const frac = (x % step) / step;
    const y = Math.round(hs[i0] + (hs[i1] - hs[i0]) * frac);
    c.fillRect(x, y, 1, PH - y);
    if (rimCol) {
      c.fillStyle = rimCol;
      c.fillRect(x, y, 1, 1);
      c.fillStyle = col;
    }
  }
}

function _pxArch(c, cx, baseY, w, h, col) {
  c.fillStyle = col;
  const hw = Math.round(w * 0.5);
  c.fillRect(cx - hw - 10, baseY - h, 10, h);
  c.fillRect(cx + hw, baseY - h, 10, h);
  for (let x = -hw; x <= hw; x++) {
    const t = x / hw;
    const archY = Math.round(baseY - h + (1 - Math.sqrt(Math.max(0, 1 - t * t))) * (h * 0.42));
    c.fillRect(cx + x, archY - 8, 1, 10);
  }
}

function _bakeThemeLayers(key) {
  const th = PROC_THEMES[key] || PROC_THEMES.urban;
  const r = _rng(th.seed * 97 + 17);
  const make = () => {
    const lc = document.createElement("canvas");
    lc.width = PW;
    lc.height = PH;
    const lctx = lc.getContext("2d");
    lctx.imageSmoothingEnabled = false;
    return { lc, c: lctx };
  };
  const sky = make();
  const far = make();
  const mid = make();

  // 1. Atmospheric sky gradient + glow
  const sg = sky.c.createLinearGradient(0, 0, 0, PH);
  sg.addColorStop(0, th.sky[0]);
  sg.addColorStop(0.55, th.sky[1]);
  sg.addColorStop(1, th.sky[2]);
  sky.c.fillStyle = sg;
  sky.c.fillRect(0, 0, PW, PH);

  if (th.glow) {
    const gx = Math.round(PW * th.glow.x);
    const gy = Math.round(PH * th.glow.y);
    const gg = sky.c.createRadialGradient(gx, gy, 6, gx, gy, th.glow.r);
    gg.addColorStop(0, th.glow.c);
    gg.addColorStop(1, "rgba(0,0,0,0)");
    sky.c.fillStyle = gg;
    sky.c.fillRect(0, 0, PW, PH);
  }

  if (th.moon) {
    _pxDisc(sky.c, PW * th.glow.x, PH * th.glow.y, 18, "rgba(244, 246, 255, 0.85)");
  }

  // Soft wide pixel clouds
  if (th.kind !== "ringed_planet" && th.kind !== "core_ring" && th.kind !== "vault_arch") {
    sky.c.fillStyle = "rgba(255,255,255,0.06)";
    for (let i = 0; i < 4; i++) {
      const cx = Math.floor(r() * PW);
      const cy = Math.floor(38 + r() * 78);
      const cw = Math.floor(66 + r() * 88);
      for (const ox of [-PW, 0, PW]) {
        sky.c.fillRect(cx + ox, cy, cw, 6);
        sky.c.fillRect(cx + ox + 12, cy - 4, cw - 24, 4);
      }
    }
  }

  // 2. Iconic centerpiece per theme (refined pixel-art micro-detail, clean silhouettes & readable contrast)
  if (th.kind === "volcano") {
    _pxRidge(far.c, r, 212, 46, 26, th.far, "rgba(255,140,65,0.20)");
    const vx = 240;
    // Soft stepped smoke plume drifting gently up from caldera
    far.c.fillStyle = "rgba(65, 36, 30, 0.45)";
    for (let i = 0; i < 6; i++) {
      const sy = 78 - i * 10;
      const sx = vx + i * 11;
      far.c.fillRect(sx - (12 + i * 4), sy, (12 + i * 4) * 2, 10);
      far.c.fillStyle = `rgba(92, 46, 34, ${(0.36 - i * 0.05).toFixed(2)})`;
    }
    // Massive central volcano cone with left rim light + right shade
    for (let y = 84; y < PH; y++) {
      const t = (y - 84) / (PH - 84);
      const hw = Math.round(18 + t * 146);
      far.c.fillStyle = th.mid;
      far.c.fillRect(vx - hw, y, hw * 2, 1);
      // Warm rim highlight on crater-facing slope
      far.c.fillStyle = "rgba(255, 130, 55, 0.22)";
      far.c.fillRect(vx - hw, y, 2, 1);
      far.c.fillRect(vx + hw - 2, y, 2, 1);
    }
    // Glowing caldera rim + branching molten lava veins
    far.c.fillStyle = "#ffc178";
    far.c.fillRect(vx - 16, 82, 32, 2);
    far.c.fillStyle = th.accent;
    far.c.fillRect(vx - 18, 84, 36, 3);
    for (let y = 87; y < 228; y += 3) {
      const ox = Math.round(Math.sin(y * 0.11) * 9);
      far.c.fillRect(vx + ox, y, 2, 3);
      if (y > 125 && y % 9 === 0) far.c.fillRect(vx + ox + 10, y + 2, 2, 4);
      if (y > 140 && y % 12 === 0) far.c.fillRect(vx - ox - 12, y + 1, 2, 4);
    }
    // Stone viaduct arches with subtle top bevel & keystone detail
    for (const ax of [92, 388]) {
      _pxArch(mid.c, ax, PH, 96, 56, th.mid);
      mid.c.fillStyle = "rgba(255, 145, 75, 0.18)";
      mid.c.fillRect(ax - 58, PH - 65, 116, 2);
      mid.c.fillStyle = "rgba(0,0,0,0.22)";
      for (let bx = -48; bx <= 48; bx += 16) mid.c.fillRect(ax + bx, PH - 63, 1, 5);
    }
  } else if (th.kind === "glacier_spire") {
    // Two-band aurora ribbon
    for (let x = 0; x < PW; x++) {
      const ay1 = Math.round(58 + Math.sin(x * 0.026) * 16);
      const ay2 = Math.round(82 + Math.cos(x * 0.022) * 12);
      sky.c.fillStyle = "rgba(125, 211, 252, 0.13)";
      sky.c.fillRect(x, ay1, 1, 12);
      sky.c.fillStyle = "rgba(94, 234, 212, 0.08)";
      sky.c.fillRect(x, ay2, 1, 10);
    }
    _pxRidge(far.c, r, 198, 72, 22, th.far, "rgba(186,230,253,0.44)");
    // Colossal crystal monolith with faceted light/shadow halves
    for (let y = 50; y < PH; y++) {
      const t = (y - 50) / (PH - 50);
      const hw = Math.round(t < 0.24 ? t * 4.1 * 26 : 26 + (t - 0.24) * 44);
      mid.c.fillStyle = th.mid;
      mid.c.fillRect(240 - hw, y, hw, 1);
      mid.c.fillStyle = "rgba(38, 76, 110, 0.85)";
      mid.c.fillRect(240, y, hw, 1);
      mid.c.fillStyle = "rgba(186,230,253,0.48)";
      mid.c.fillRect(240 - hw, y, 2, 1);
    }
    // Flanking smaller crystal shards
    for (const [sx, sy, sh, sw] of [[156, 152, PH - 152, 16], [324, 144, PH - 144, 18]]) {
      for (let y = sy; y < sy + sh; y++) {
        const t = (y - sy) / sh;
        const hw = Math.max(1, Math.round(t < 0.25 ? t * 4 * sw : sw));
        mid.c.fillStyle = th.far;
        mid.c.fillRect(sx - hw, y, hw * 2, 1);
        mid.c.fillStyle = "rgba(186,230,253,0.32)";
        mid.c.fillRect(sx - hw, y, 1, 1);
      }
    }
    _pxRidge(mid.c, r, 238, 22, 20, th.mid, "rgba(186,230,253,0.28)");
  } else if (th.kind === "cathedral" || th.kind === "cathedral_city") {
    _pxRidge(far.c, r, 216, 40, 26, th.far, null);
    const cx = 240;
    mid.c.fillStyle = th.mid;
    // Nave + stepped roofline
    mid.c.fillRect(cx - 56, 152, 112, PH - 152);
    mid.c.fillRect(cx - 60, 150, 120, 4);
    // Twin belltowers + cornice bands
    mid.c.fillRect(cx - 72, 108, 28, PH - 108);
    mid.c.fillRect(cx + 44, 108, 28, PH - 108);
    mid.c.fillStyle = "rgba(255,255,255,0.08)";
    mid.c.fillRect(cx - 74, 108, 32, 2);
    mid.c.fillRect(cx + 42, 108, 32, 2);
    mid.c.fillRect(cx - 74, 146, 32, 2);
    mid.c.fillRect(cx + 42, 146, 32, 2);
    // Central + twin spires with tiny cross finials
    mid.c.fillStyle = th.mid;
    for (let y = 58; y < 152; y++) {
      const hw = Math.max(1, Math.round(((y - 58) / 94) * 18));
      mid.c.fillRect(cx - hw, y, hw * 2, 1);
    }
    for (let y = 78; y < 108; y++) {
      const hw = Math.max(1, Math.round(((y - 78) / 30) * 14));
      mid.c.fillRect(cx - 58 - hw, y, hw * 2, 1);
      mid.c.fillRect(cx + 58 - hw, y, hw * 2, 1);
    }
    mid.c.fillRect(cx - 1, 50, 2, 8);
    mid.c.fillRect(cx - 3, 52, 6, 2);
    // Belltower arched slit windows (warm lit + dark mullions)
    for (const tx of [cx - 62, cx + 54]) {
      mid.c.fillStyle = th.accent;
      mid.c.fillRect(tx, 122, 8, 16);
      mid.c.fillStyle = th.mid;
      mid.c.fillRect(tx + 3, 122, 2, 16);
      mid.c.fillRect(tx, 129, 8, 2);
    }
    // Glowing rose window with inner spokes
    _pxRing(mid.c, cx, 184, 13, 8, th.accent);
    mid.c.fillStyle = th.mid;
    mid.c.fillRect(cx - 1, 171, 2, 26);
    mid.c.fillRect(cx - 13, 183, 26, 2);
    // Outer bridge arches with battlements
    for (const ax of [74, 406]) {
      _pxArch(mid.c, ax, PH, 84, 48, th.far);
      mid.c.fillStyle = th.far;
      for (let bx = -48; bx <= 44; bx += 10) mid.c.fillRect(ax + bx, PH - 60, 5, 4);
    }
  } else if (th.kind === "synth_disc") {
    const sx = 240, sy = 152, sr = 66;
    for (let y = -sr; y <= sr; y++) {
      if (y > 8 && y % 9 < 3) continue;
      const hw = Math.round(Math.sqrt(Math.max(0, sr * sr - y * y)));
      sky.c.fillStyle = y < 0 ? "#fde047" : y < 28 ? "#fb7185" : "#c084fc";
      sky.c.fillRect(sx - hw, sy + y, hw * 2, 1);
    }
    // Subtle retro perspective horizon lines
    far.c.fillStyle = "rgba(244, 114, 182, 0.22)";
    for (let y = 216; y < PH; y += Math.max(4, Math.round((y - 208) * 0.28))) {
      far.c.fillRect(0, y, PW, 1);
    }
    _pxRidge(far.c, r, 210, 44, 24, th.far, "rgba(244,114,182,0.38)");
    // Twin megatowers + illuminated skybridge + roof antennas
    mid.c.fillStyle = th.mid;
    for (const tx of [88, 358]) {
      mid.c.fillRect(tx, 132, 34, PH - 132);
      mid.c.fillRect(tx + 16, 108, 2, 24);
      mid.c.fillStyle = th.accent2;
      mid.c.fillRect(tx + 15, 106, 4, 2);
      mid.c.fillStyle = th.accent;
      mid.c.fillRect(tx + 5, 146, 2, 74);
      mid.c.fillRect(tx + 27, 146, 2, 74);
      mid.c.fillStyle = th.mid;
    }
    mid.c.fillRect(88, 152, 304, 9);
    mid.c.fillStyle = th.accent;
    mid.c.fillRect(88, 152, 304, 2);
    mid.c.fillStyle = "rgba(56, 189, 248, 0.28)";
    for (let bx = 104; bx < 372; bx += 22) mid.c.fillRect(bx, 156, 10, 2);
  } else if (th.kind === "ringed_planet") {
    // Two-tier crisp stars (1px + tiny glints)
    for (let i = 0; i < 72; i++) {
      const sx = Math.floor(r() * PW);
      const sy = Math.floor(r() * (PH - 48));
      sky.c.fillStyle = i % 5 === 0 ? "#7dd3fc" : "#e2e8f0";
      sky.c.fillRect(sx, sy, 1, 1);
      if (i % 14 === 0) {
        sky.c.fillStyle = "rgba(186,230,253,0.45)";
        sky.c.fillRect(sx - 1, sy, 3, 1);
        sky.c.fillRect(sx, sy - 1, 1, 3);
      }
    }
    // Giant gas giant with crescent shade + tilted pixel ring
    const px = 342, py = 88, pr = 44;
    _pxDisc(sky.c, px, py, pr, "#14274d");
    for (let y = -pr; y <= pr; y++) {
      const hw = Math.round(Math.sqrt(Math.max(0, pr * pr - y * y)));
      // Cloud bands
      if (y % 11 === 0) {
        sky.c.fillStyle = "rgba(56, 189, 248, 0.14)";
        sky.c.fillRect(px - hw, py + y, hw * 2, 3);
      }
      // Bright crescent rim on left-top side
      sky.c.fillStyle = "rgba(148, 224, 255, 0.42)";
      sky.c.fillRect(px - hw, py + y, Math.min(hw, 3), 1);
    }
    sky.c.fillStyle = "rgba(125,211,252,0.42)";
    for (let x = -78; x <= 78; x++) {
      const ry = Math.round(py + x * 0.18 + Math.sqrt(Math.max(0, 1 - (x / 78) * (x / 78))) * 6);
      sky.c.fillRect(px + x, ry, 1, 2);
    }
    _pxRidge(far.c, r, 216, 46, 22, th.far, "rgba(125,211,252,0.32)");
    _pxRidge(mid.c, r, 236, 24, 18, th.mid, null);
  } else if (th.kind === "core_ring") {
    // Vertical cooling pylons flanking the central ring
    far.c.fillStyle = "rgba(14, 38, 48, 0.9)";
    for (const px of [126, 336]) {
      far.c.fillRect(px, 44, 18, PH - 44);
      far.c.fillStyle = th.accent;
      for (let ly = 70; ly < 220; ly += 28) far.c.fillRect(px + 4, ly, 10, 2);
      far.c.fillStyle = "rgba(14, 38, 48, 0.9)";
    }
    // Concentric glowing reactor core ring
    _pxRing(far.c, 240, 126, 80, 62, th.far);
    _pxRing(far.c, 240, 126, 62, 57, th.accent);
    _pxRing(far.c, 240, 126, 40, 37, "rgba(94,234,212,0.32)");
    _pxDisc(far.c, 240, 126, 20, "rgba(94,234,212,0.22)");
    // Radial support struts
    far.c.fillStyle = th.far;
    far.c.fillRect(160, 123, 160, 6);
    far.c.fillRect(237, 46, 6, 160);
    for (const ax of [86, 394]) {
      _pxArch(mid.c, ax, PH, 108, 64, th.mid);
      mid.c.fillStyle = "rgba(94,234,212,0.24)";
      mid.c.fillRect(ax - 62, PH - 73, 124, 2);
    }
  } else if (th.kind === "valley_tree") {
    _pxRidge(far.c, r, 200, 52, 26, th.far, null);
    // Flanking distant pine silhouettes
    for (const fx of [72, 108, 372, 408]) {
      far.c.fillStyle = th.far;
      far.c.fillRect(fx - 2, 178, 4, 48);
      for (let py = 0; py < 30; py++) {
        const hw = Math.max(1, Math.round((py / 30) * 14));
        far.c.fillRect(fx - hw, 152 + py, hw * 2, 1);
      }
    }
    // Iconic ancient gnarled tree on central ridge
    const tx = 240;
    mid.c.fillStyle = th.mid;
    mid.c.fillRect(tx - 10, 146, 20, PH - 146);
    // Spreading roots
    mid.c.fillRect(tx - 24, PH - 34, 16, 12);
    mid.c.fillRect(tx + 8, PH - 34, 16, 12);
    // Canopy + subtle top rim highlight
    for (const [ox, oy, rr] of [[0, 134, 42], [-34, 148, 28], [34, 148, 28], [-18, 114, 22], [20, 118, 20]]) {
      _pxDisc(mid.c, tx + ox, oy, rr, th.mid);
    }
    mid.c.fillStyle = "rgba(255,255,255,0.06)";
    mid.c.fillRect(tx - 24, 94, 48, 2);
    _pxRidge(mid.c, r, 236, 22, 22, th.mid, null);
  } else if (th.kind === "floating_isle") {
    _pxDisc(sky.c, 240, 152, 34, "rgba(255, 228, 175, 0.34)");
    _pxRidge(far.c, r, 206, 56, 24, th.far, "rgba(255,226,168,0.32)");
    // Floating citadel island + waterfall ribbon + keep crenellations
    const ix = 240;
    mid.c.fillStyle = th.mid;
    mid.c.fillRect(ix - 58, 124, 116, 16);
    for (let y = 140; y < 178; y++) {
      const hw = Math.round(((178 - y) / 38) * 56);
      mid.c.fillRect(ix - hw, y, hw * 2, 1);
    }
    mid.c.fillStyle = "rgba(255,226,168,0.28)";
    mid.c.fillRect(ix - 58, 124, 116, 2);
    mid.c.fillStyle = th.mid;
    mid.c.fillRect(ix - 20, 88, 14, 36);
    mid.c.fillRect(ix + 6, 100, 12, 24);
    mid.c.fillRect(ix - 38, 112, 12, 12);
    mid.c.fillRect(ix + 26, 114, 10, 10);
    mid.c.fillStyle = th.accent;
    mid.c.fillRect(ix - 15, 96, 4, 7);
    mid.c.fillRect(ix + 10, 106, 3, 5);
    // Faint falling mist waterfall
    mid.c.fillStyle = "rgba(255, 244, 214, 0.22)";
    mid.c.fillRect(ix + 34, 140, 3, 98);
    // Two tiny distant floating rocklets
    mid.c.fillStyle = th.far;
    mid.c.fillRect(142, 148, 22, 6);
    mid.c.fillRect(146, 154, 14, 4);
    mid.c.fillRect(322, 136, 18, 5);
    mid.c.fillRect(326, 141, 10, 4);
  } else if (th.kind === "mesa_arch" || th.kind === "vault_arch") {
    _pxDisc(sky.c, 268, 148, 30, "rgba(254, 215, 140, 0.40)");
    _pxRidge(far.c, r, 198, 58, 24, th.far, "rgba(253,186,116,0.28)");
    // Sedimentary rock bands
    far.c.fillStyle = "rgba(255,210,160,0.06)";
    for (let y = 178; y < PH; y += 16) far.c.fillRect(0, y, PW, 2);
    _pxArch(mid.c, 240, PH, 180, 118, th.mid);
    mid.c.fillStyle = "rgba(253, 186, 116, 0.24)";
    mid.c.fillRect(140, PH - 127, 200, 2);
  } else {
    // monolith_city / reactor_yard / fortress_dish
    _pxRidge(far.c, r, 206, 50, 26, th.far, null);
    // Stepped colossal citadel monolith with clean slit windows & antenna
    mid.c.fillStyle = th.mid;
    mid.c.fillRect(188, 118, 104, PH - 118);
    mid.c.fillRect(202, 88, 76, 30);
    mid.c.fillRect(222, 64, 36, 24);
    mid.c.fillRect(239, 44, 2, 20);
    mid.c.fillStyle = th.accent;
    mid.c.fillRect(236, 72, 8, 4);
    mid.c.fillRect(238, 42, 4, 2);
    // Subtle clean horizontal deck lines & aligned slit windows
    mid.c.fillStyle = "rgba(255,255,255,0.06)";
    mid.c.fillRect(188, 118, 104, 2);
    mid.c.fillRect(202, 88, 76, 2);
    for (let wx = 204; wx <= 268; wx += 16) {
      mid.c.fillStyle = wx === 236 ? th.accent : th.far;
      mid.c.fillRect(wx, 134, 6, 12);
    }
    for (const ax of [92, 388]) {
      _pxArch(mid.c, ax, PH, 102, 54, th.mid);
      mid.c.fillStyle = "rgba(255,255,255,0.07)";
      mid.c.fillRect(ax - 60, PH - 63, 120, 2);
    }
  }

  return { th, layers: [sky.lc, far.lc, mid.lc] };
}

const _procCache = new Map();
function _getProcTheme(key) {
  const k = PROC_THEMES[key] ? key : "urban";
  let entry = _procCache.get(k);
  if (!entry) {
    entry = _bakeThemeLayers(k);
    entry.bitmaps = [null, null, null];
    if (typeof createImageBitmap === "function" && typeof document !== "undefined") {
      // Pre-upscale each 480x270 pixel-art layer 2x (960x540) with nearest-neighbor so sub-pixel scrolling never shimmers!
      entry.layers.forEach((lc, idx) => {
        const up = document.createElement("canvas");
        up.width = PW * 2;
        up.height = PH * 2;
        const uctx = up.getContext("2d");
        uctx.imageSmoothingEnabled = false;
        uctx.drawImage(lc, 0, 0, PW * 2, PH * 2);
        createImageBitmap(up).then((b) => { entry.bitmaps[idx] = b; }).catch(() => {});
      });
    }
    _procCache.set(k, entry);
  }
  return entry;
}

let _vignetteCanvas = null;
let _vignetteBmp = null;
let _vignetteKey = "";
function _getVignetteCanvas(w, h) {
  const key = `${w}x${h}`;
  if (_vignetteCanvas && _vignetteKey === key) return _vignetteBmp || _vignetteCanvas;
  if (!_vignetteCanvas) _vignetteCanvas = document.createElement("canvas");
  _vignetteCanvas.width = w;
  _vignetteCanvas.height = h;
  _vignetteKey = key;
  if (_vignetteBmp && _vignetteBmp.close) _vignetteBmp.close();
  _vignetteBmp = null;
  const vctx = _vignetteCanvas.getContext("2d");
  const r = Math.hypot(w, h) * 0.58;
  const grad = vctx.createRadialGradient(w * 0.5, h * 0.48, r * 0.42, w * 0.5, h * 0.5, r);
  grad.addColorStop(0, "rgba(0, 0, 0, 0)");
  grad.addColorStop(1, "rgba(2, 4, 10, 0.36)");
  vctx.fillStyle = grad;
  vctx.fillRect(0, 0, w, h);
  if (typeof createImageBitmap === "function") {
    const snapKey = key;
    createImageBitmap(_vignetteCanvas).then((b) => {
      if (_vignetteKey === snapKey) _vignetteBmp = b;
      else if (b && b.close) b.close();
    }).catch(() => {});
  }
  return _vignetteCanvas;
}

let _bgLastCamX = -1e9;
let _bgLastCamY = -1e9;
let _bgDomLayers = null;

function _ensureBgDomLayers(bgEl) {
  if (_bgDomLayers && _bgDomLayers.wrap && _bgDomLayers.wrap.isConnected) return _bgDomLayers;
  const parent = bgEl && bgEl.parentNode;
  if (!parent || typeof document === "undefined") return null;
  let wrap = document.getElementById("bgParallaxWrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.id = "bgParallaxWrap";
    wrap.style.cssText =
      "position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0;";
    const makeLayer = (z) => {
      const c = document.createElement("canvas");
      c.width = PW * 2;
      c.height = PH;
      c.style.cssText =
        `position:absolute;top:0;left:0;z-index:${z};pointer-events:none;` +
        "image-rendering:pixelated;will-change:transform;transform:translate3d(0,0,0);";
      return c;
    };
    const farC = makeLayer(1);
    const hazeDiv = document.createElement("div");
    hazeDiv.style.cssText = "position:absolute;inset:0;z-index:2;pointer-events:none;";
    const midC = makeLayer(3);
    const vigDiv = document.createElement("div");
    vigDiv.style.cssText =
      "position:absolute;inset:0;z-index:4;pointer-events:none;" +
      "background:radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 42%, rgba(2,4,10,0.36) 100%);";
    wrap.appendChild(farC);
    wrap.appendChild(hazeDiv);
    wrap.appendChild(midC);
    wrap.appendChild(vigDiv);
    parent.insertBefore(wrap, bgEl.nextSibling);
    _bgDomLayers = { wrap, farC, hazeDiv, midC, vigDiv, lastPack: "", lastTileW: 0, lastTileH: 0 };
  }
  return _bgDomLayers;
}

function drawBackgroundFullScreen(ctx, theme, w, h, camX, camY, stageId) {
  // Zero-redraw GPU-composited parallax: static sky on #bgCanvas + 2 tiled GPU layers shifted via translate3d (~0.01ms/frame!)
  const rawW = Math.max(1, Math.round(w));
  const rawH = Math.max(1, Math.round(h));
  const packKey = (stageId && BG_STAGE_OVERRIDES[stageId]) || (PROC_THEMES[theme] ? theme : "urban");
  const showParallax = typeof window !== "undefined" ? window.SS_PARALLAX_BG !== false : true;
  const cxNum = typeof camX === "number" ? camX : 0;
  const cyNum = typeof camY === "number" ? camY : 0;
  const bgEl = window._bgDomCanvas || (window._bgDomCanvas = document.getElementById("bgCanvas"));

  if (bgEl) {
    const domL = _ensureBgDomLayers(bgEl);
    const key = `proc3_${packKey}_${showParallax ? "p1" : "p0"}_${rawW}x${rawH}`;
    if (window._bgCacheKey !== key) {
      window._bgCacheKey = key;
      const entry = _getProcTheme(packKey);
      const { th, layers } = entry;
      // 1. Static sky on #bgCanvas (drawn ONCE per theme/resize!)
      if (bgEl.width !== PW || bgEl.height !== PH) {
        bgEl.width = PW;
        bgEl.height = PH;
        bgEl.style.imageRendering = "pixelated";
      }
      const bctx = bgEl.getContext("2d", { alpha: false });
      bctx.imageSmoothingEnabled = false;
      if (!showParallax) {
        const sky = th.sky || ["#141b2d", "#1e293b", "#2a3548"];
        const grad = bctx.createLinearGradient(0, 0, 0, PH);
        grad.addColorStop(0, sky[0]);
        grad.addColorStop(0.55, sky[1]);
        grad.addColorStop(1, sky[2]);
        bctx.fillStyle = grad;
        bctx.fillRect(0, 0, PW, PH);
        if (domL) domL.wrap.style.display = "none";
        return;
      }
      bctx.drawImage(layers[0], 0, 0, PW, PH);
      if (domL) {
        domL.wrap.style.display = "block";
        if (domL.lastPack !== packKey) {
          domL.lastPack = packKey;
          const fctx = domL.farC.getContext("2d");
          fctx.clearRect(0, 0, PW * 2, PH);
          fctx.imageSmoothingEnabled = false;
          fctx.drawImage(layers[1], 0, 0);
          fctx.drawImage(layers[1], PW, 0);
          const mctx = domL.midC.getContext("2d");
          mctx.clearRect(0, 0, PW * 2, PH);
          mctx.imageSmoothingEnabled = false;
          mctx.drawImage(layers[2], 0, 0);
          mctx.drawImage(layers[2], PW, 0);
          domL.hazeDiv.style.background = th.haze || "transparent";
        }
        const coverScale = Math.max(rawW / PW, rawH / PH);
        const tileW = Math.ceil(PW * coverScale);
        const tileH = Math.ceil(PH * coverScale);
        if (domL.lastTileW !== tileW || domL.lastTileH !== tileH) {
          domL.lastTileW = tileW;
          domL.lastTileH = tileH;
          domL.coverScale = coverScale;
          const cssW = (tileW * 2) + "px";
          const cssH = tileH + "px";
          domL.farC.style.width = cssW;
          domL.farC.style.height = cssH;
          domL.midC.style.width = cssW;
          domL.midC.style.height = cssH;
        }
      }
      _bgLastCamX = -1e9;
      _bgLastCamY = -1e9;
    }

    if (showParallax && domL && domL.lastTileW > 0) {
      if (Math.abs(cxNum - _bgLastCamX) >= 0.05 || Math.abs(cyNum - _bgLastCamY) >= 0.05) {
        _bgLastCamX = cxNum;
        _bgLastCamY = cyNum;
        const tileW = domL.lastTileW;
        const tileH = domL.lastTileH;
        const s = domL.coverScale || (tileW / PW);
        const maxY = 16 * s;

        // Far layer (0.06x)
        const raw1 = -(cxNum * 0.06 * s);
        const offX1 = ((raw1 % tileW) + tileW) % tileW - tileW;
        const offY1 = Math.max(-maxY, Math.min(maxY, -cyNum * (0.06 * 0.12) * s));
        domL.farC.style.transform = `translate3d(${offX1.toFixed(2)}px, ${(rawH - tileH + offY1).toFixed(2)}px, 0)`;

        // Mid layer (0.16x)
        const raw2 = -(cxNum * 0.16 * s);
        const offX2 = ((raw2 % tileW) + tileW) % tileW - tileW;
        const offY2 = Math.max(-maxY, Math.min(maxY, -cyNum * (0.16 * 0.12) * s));
        domL.midC.style.transform = `translate3d(${offX2.toFixed(2)}px, ${(rawH - tileH + offY2).toFixed(2)}px, 0)`;
      }
    }
    return;
  }

  const bgScale = rawW > 480 ? 480 / rawW : 1;
  const cw = Math.max(1, Math.round(rawW * bgScale));
  const ch = Math.max(1, Math.round(rawH * bgScale));
  const key = `proc2_${packKey}_${showParallax ? "p1" : "p0"}_${cw}x${ch}`;
  if (!window._bgCacheCanvas) window._bgCacheCanvas = document.createElement("canvas");
  if (window._bgCacheKey !== key || window._bgCacheCanvas.width !== cw || window._bgCacheCanvas.height !== ch || (showParallax && Math.abs(cxNum - _bgLastCamX) >= 0.25)) {
    window._bgCacheCanvas.width = cw;
    window._bgCacheCanvas.height = ch;
    window._bgCacheKey = key;
    _bgLastCamX = cxNum;
    _bgLastCamY = cyNum;
    _renderProcToCtx(window._bgCacheCanvas.getContext("2d", { alpha: false }), packKey, cw, ch, cxNum, cyNum, showParallax, showParallax);
  }
  ctx.drawImage(window._bgCacheCanvas, 0, 0, cw, ch);
}

function _renderProcToCtx(bctx, packKey, cw, ch, camX, camY, enableMotion, showParallax = true) {
  const entry = _getProcTheme(packKey);
  const { th, layers } = entry;
  bctx.save();
  if (!showParallax) {
    const sky = th.sky || ["#141b2d", "#1e293b", "#2a3548"];
    const grad = bctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, sky[0]);
    grad.addColorStop(0.55, sky[1]);
    grad.addColorStop(1, sky[2]);
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, cw, ch);
    bctx.drawImage(_getVignetteCanvas(cw, ch), 0, 0);
    bctx.restore();
    return;
  }
  // Layers are pre-upscaled 2x with nearest-neighbor, so bilinear here gives buttery smooth X/Y motion without pixel stretching
  bctx.imageSmoothingEnabled = true;
  const scale = Math.max(cw / PW, ch / PH);
  const drawW = Math.ceil(PW * scale);
  const drawH = Math.ceil(PH * scale);
  const speeds = [0, 0.06, 0.16];

  for (let i = 0; i < layers.length; i++) {
    const sx = enableMotion ? speeds[i] : 0;
    const raw = -(camX * sx * scale);
    const offX = ((raw % drawW) + drawW) % drawW - drawW;
    const maxY = 16 * scale;
    const offY = enableMotion && i > 0 ? Math.max(-maxY, Math.min(maxY, -camY * (sx * 0.12) * scale)) : 0;
    const drawY = ch - drawH + offY;
    const src = (entry.bitmaps && entry.bitmaps[i]) || layers[i];
    for (let dx = offX; dx < cw; dx += drawW) {
      bctx.drawImage(src, dx, drawY, drawW + 1, drawH);
    }
    // Misty atmospheric veil separates background from dark foreground platforms!
    if (i === 1 && th.haze) {
      bctx.fillStyle = th.haze;
      bctx.fillRect(0, 0, cw, ch);
    }
  }
  // Subtle lower haze band right behind arena platforms for instant figure-ground contrast
  if (th.haze) {
    bctx.fillStyle = th.haze;
    bctx.fillRect(0, Math.round(ch * 0.45), cw, Math.round(ch * 0.55));
  }
  bctx.drawImage(_getVignetteCanvas(cw, ch), 0, 0);
  bctx.restore();
}
