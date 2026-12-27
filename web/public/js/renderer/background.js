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
  team_battleground: "industrial",
  factory_belt: "industrial",
  saw_corridor: "industrial",
  toxic_cage: "scifi_lab",
  hot_potato: "night_town",
  black_hole: "space",
  portal_arena: "neon",
  conveyor_factory: "industrial"
};
const BG_PACKS = {
  urban: {
    veil: "rgba(10, 15, 28, 0.34)",
    layers: [
      "assets/backgrounds/Urban-landscape-files/layers/Sky-layer.png",
      "assets/backgrounds/Urban-landscape-files/layers/buildings-layer.png"
    ]
  },
  night_town: {
    veil: "rgba(8, 12, 24, 0.30)",
    layers: [
      "assets/backgrounds/night-town-background-files/layers/night-town-background-sky.png",
      "assets/backgrounds/night-town-background-files/layers/night-town-background-clouds.png",
      "assets/backgrounds/night-town-background-files/layers/night-town-background-mountains.png",
      "assets/backgrounds/night-town-background-files/layers/night-town-background-mountains-lights.png",
      "assets/backgrounds/night-town-background-files/layers/night-town-background-far-buildings.png",
      "assets/backgrounds/night-town-background-files/layers/night-town-background-town.png"
    ]
  },
  neon: {
    veil: "rgba(10, 4, 24, 0.36)",
    layers: [
      "assets/backgrounds/Synth City/Version 1/PNG/layers/far-buildings.png",
      "assets/backgrounds/Synth City/Version 1/PNG/layers/back-buildings.png",
      "assets/backgrounds/Synth City/Version 1/PNG/layers/foreground.png"
    ]
  },
  volcano: {
    veil: "rgba(20, 6, 4, 0.32)",
    layers: [
      "assets/backgrounds/lava-background/PNG/background.png",
      "assets/backgrounds/lava-background/PNG/middle-rocks.png"
    ]
  },
  industrial: {
    veil: "rgba(14, 12, 18, 0.36)",
    layers: [
      "assets/backgrounds/parallax-industrial-web/Layers/bg.png",
      "assets/backgrounds/parallax-industrial-web/Layers/far-buildings.png",
      "assets/backgrounds/parallax-industrial-web/Layers/buildings.png"
    ]
  },
  nature: {
    veil: "rgba(8, 18, 16, 0.28)",
    layers: [
      "assets/backgrounds/mist-forest-background/layers/mist-forest-background-back.png",
      "assets/backgrounds/mist-forest-background/layers/mist-forest-background-back-trees.png",
      "assets/backgrounds/mist-forest-background/layers/mist-forest-background-rocks.png"
    ]
  },
  haunted_forest: {
    veil: "rgba(6, 10, 18, 0.42)",
    layers: [
      "assets/backgrounds/HauntedForest/Layers/back.png",
      "assets/backgrounds/HauntedForest/Layers/middle.png"
    ]
  },
  sky: {
    veil: "rgba(12, 22, 42, 0.24)",
    layers: [
      "assets/backgrounds/Super Mountain Dusk Files/Assets/version A/Layers/sky.png",
      "assets/backgrounds/Super Mountain Dusk Files/Assets/version A/Layers/far-clouds.png",
      "assets/backgrounds/Super Mountain Dusk Files/Assets/version A/Layers/far-mountains.png",
      "assets/backgrounds/Super Mountain Dusk Files/Assets/version A/Layers/mountains.png",
      "assets/backgrounds/Super Mountain Dusk Files/Assets/version A/Layers/near-clouds.png"
    ]
  },
  ice: {
    veil: "rgba(6, 18, 36, 0.22)",
    cover: true,
    layers: [
      "assets/backgrounds/ice-glacier/bg.jpg"
    ]
  },
  desert: {
    veil: "rgba(24, 14, 6, 0.28)",
    layers: [
      "assets/backgrounds/Junk Wastelands Files/layers/back.png",
      "assets/backgrounds/Junk Wastelands Files/layers/middle.png",
      "assets/backgrounds/Junk Wastelands Files/layers/near.png"
    ]
  },
  rocky_pass: {
    veil: "rgba(18, 12, 10, 0.28)",
    layers: [
      "assets/backgrounds/Rocky Pass Files/PNG/back.png",
      "assets/backgrounds/Rocky Pass Files/PNG/middle.png",
      "assets/backgrounds/Rocky Pass Files/PNG/near.png"
    ]
  },
  space: {
    veil: "rgba(4, 4, 18, 0.22)",
    layers: [
      "assets/backgrounds/space_background_pack/Blue Version/layered/blue-with-stars.png"
    ],
    props: [
      { src: "assets/backgrounds/space_background_pack/Blue Version/layered/prop-planet-big.png", x: 0.78, y: 0.2, scale: 3.5 },
      { src: "assets/backgrounds/space_background_pack/Blue Version/layered/prop-planet-small.png", x: 0.18, y: 0.28, scale: 3 }
    ]
  },
  dungeon: {
    veil: "rgba(8, 6, 16, 0.42)",
    layers: [
      "assets/backgrounds/Gothic-Horror-Files/PNG/layers/clouds.png",
      "assets/backgrounds/Gothic-Horror-Files/PNG/layers/town.png"
    ]
  },
  military: {
    veil: "rgba(12, 16, 20, 0.40)",
    layers: [
      "assets/backgrounds/bulkhead-walls/v2/PNG/bg-wall.png",
      "assets/backgrounds/bulkhead-walls/v2/PNG/bg-wall-with-supports.png"
    ]
  },
  dark: {
    veil: "rgba(4, 4, 12, 0.50)",
    layers: [
      "assets/backgrounds/Gothic-Horror-Files/PNG/layers/clouds.png",
      "assets/backgrounds/Gothic-Horror-Files/PNG/layers/town.png"
    ]
  },
  scifi_lab: {
    veil: "rgba(8, 14, 24, 0.36)",
    layers: [
      "assets/backgrounds/Scifi lab Files/layers/back.png",
      "assets/backgrounds/Scifi lab Files/layers/middle.png"
    ]
  },
  treasure_hoard: {
    veil: "rgba(20, 14, 6, 0.34)",
    layers: [
      "assets/backgrounds/treasure-hoard-platform/PNG/background.png",
      "assets/backgrounds/treasure-hoard-platform/PNG/back-gold.png",
      "assets/backgrounds/treasure-hoard-platform/PNG/gold.png"
    ]
  }
};
const _bgImgCache = /* @__PURE__ */ new Map();
function _loadBgImg(src) {
  let entry = _bgImgCache.get(src);
  if (!entry) {
    const img = new Image();
    entry = { img, loaded: false, failed: false };
    img.onload = () => {
      entry.loaded = true;
      window._bgCacheKey = "";
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = src;
    _bgImgCache.set(src, entry);
  }
  return entry;
}
(function preloadAllBackgrounds() {
  for (const pack of Object.values(BG_PACKS)) {
    for (const src of pack.layers) _loadBgImg(src);
    if (pack.props) {
      for (const pr of pack.props) _loadBgImg(pr.src);
    }
  }
})();
function _getBgPackImages(packKey) {
  const pack = BG_PACKS[packKey] || BG_PACKS.urban;
  if (!pack) return null;
  let allReady = true;
  const imgs = [];
  for (const src of pack.layers) {
    const entry = _loadBgImg(src);
    if (entry.failed) return null;
    if (!entry.loaded) allReady = false;
    imgs.push(entry.img);
  }
  const props = [];
  if (pack.props) {
    for (const pr of pack.props) {
      const entry = _loadBgImg(pr.src);
      if (!entry.failed && entry.loaded) props.push({ img: entry.img, x: pr.x, y: pr.y, scale: pr.scale });
      else if (!entry.failed) allReady = false;
    }
  }
  return allReady ? { pack, imgs, props } : null;
}
function _renderPackToCanvas(bctx, packData, w, h) {
  bctx.save();
  bctx.imageSmoothingEnabled = false;
  const baseImg = packData.imgs[0];
  const baseScale = baseImg && baseImg.naturalHeight ? Math.max(h / baseImg.naturalHeight, 1) : 1;
  if (packData.pack.cover && baseImg && baseImg.naturalWidth && baseImg.naturalHeight) {
    const s = Math.max(w / baseImg.naturalWidth, h / baseImg.naturalHeight);
    const dw = Math.ceil(baseImg.naturalWidth * s);
    const dh = Math.ceil(baseImg.naturalHeight * s);
    bctx.drawImage(baseImg, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);
  } else {
    for (const img of packData.imgs) {
      if (!img.naturalWidth || !img.naturalHeight) continue;
      const drawW = Math.ceil(img.naturalWidth * baseScale);
      const drawH = Math.ceil(img.naturalHeight * baseScale);
      const drawY = h - drawH;
      for (let dx = 0; dx < w; dx += drawW) {
        bctx.drawImage(img, dx, drawY, drawW, drawH);
      }
    }
  }
  if (packData.props) {
    for (const pr of packData.props) {
      const pw = Math.round(pr.img.naturalWidth * pr.scale);
      const ph = Math.round(pr.img.naturalHeight * pr.scale);
      bctx.drawImage(pr.img, Math.round(w * pr.x - pw / 2), Math.round(h * pr.y - ph / 2), pw, ph);
    }
  }
  if (packData.pack.veil) {
    bctx.fillStyle = packData.pack.veil;
    bctx.fillRect(0, 0, w, h);
  }
  bctx.restore();
}
function drawBackgroundFullScreen(ctx, theme, w, h, _unused1, _unused2, stageId) {
  const cw = Math.max(1, Math.round(w));
  const ch = Math.max(1, Math.round(h));
  const packKey = stageId && BG_STAGE_OVERRIDES[stageId] || (BG_PACKS[theme] ? theme : "urban");
  const packData = _getBgPackImages(packKey);
  const key = `${packKey}_${packData ? "png" : "load"}_${cw}x${ch}`;
  const bgEl = window._bgDomCanvas || (window._bgDomCanvas = document.getElementById("bgCanvas"));
  if (bgEl) {
    if (window._bgCacheKey === key && bgEl.width === cw && bgEl.height === ch) {
      return; // Already composited behind #gameCanvas — zero per-frame drawImage!
    }
    if (bgEl.width !== cw || bgEl.height !== ch) {
      bgEl.width = cw;
      bgEl.height = ch;
    }
    window._bgCacheKey = key;
    const bctx = bgEl.getContext("2d", { alpha: false });
    if (packData) {
      _renderPackToCanvas(bctx, packData, cw, ch);
    } else {
      const g = bctx.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, "#0b0e17");
      g.addColorStop(1, "#161b2a");
      bctx.fillStyle = g;
      bctx.fillRect(0, 0, cw, ch);
    }
    return;
  }
  if (!window._bgCacheCanvas || window._bgCacheKey !== key) {
    if (!window._bgCacheCanvas) window._bgCacheCanvas = document.createElement("canvas");
    window._bgCacheCanvas.width = cw;
    window._bgCacheCanvas.height = ch;
    window._bgCacheKey = key;
    const bctx = window._bgCacheCanvas.getContext("2d", { alpha: false });
    if (packData) {
      _renderPackToCanvas(bctx, packData, cw, ch);
    } else {
      const g = bctx.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, "#0b0e17");
      g.addColorStop(1, "#161b2a");
      bctx.fillStyle = g;
      bctx.fillRect(0, 0, cw, ch);
    }
  }
  ctx.drawImage(window._bgCacheCanvas, 0, 0, cw, ch);
}
