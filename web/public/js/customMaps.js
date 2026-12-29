// StickStrike Custom Maps: schema validation, localStorage library, .json import/export,
// and deflate-raw + Base64URL shareable map codes (SSMAP-...) & URLs (?map=...).
(function (global) {
  "use strict";

  const STORAGE_KEY = "ss_custom_maps_v1";
  const AUTOSAVE_KEY = "ss_editor_autosave_v1";
  const CODE_PREFIX = "SSMAP-";

  const VALID_THEMES = new Set([
    "nature", "military", "urban", "ice", "desert", "volcano",
    "neon", "space", "dark", "dungeon", "sky", "night_town",
    "haunted_forest", "industrial", "scifi_lab", "ruins", "sunset"
  ]);
  const VALID_HAZARDS = new Set(["none", "lava", "poison_rise", "saws"]);
  const VALID_MUTATORS = new Set([
    "none", "one_hp", "spleef", "crate_rain",
    "black_hole", "weapon_roulette"
  ]);
  const VALID_PLAT_TYPES = new Set([
    "solid", "thin", "glass", "cloud", "bounce", "moving",
    "rotating", "conveyor", "bumper"
  ]);
  const VALID_WEAPONS = new Set([
    "pistol", "revolver", "silenced", "smg_m45", "smg_ppsh",
    "ak47", "m4", "sks", "lever", "shotgun", "awp", "laser",
    "rocket", "grenade", "freeze", "sword", "hammer", "javelin",
    "bow", "ninjaStar", "harpoon", "lightning_staff", "blood_staff",
    "ice_staff", "portal_blue", "portal_orange"
  ]);
  const VALID_DECORS = new Set([
    "tree", "bush", "rock", "lantern_post", "broken_pillar",
    "ice_crystal", "charred_pillar", "antenna", "grass_tuft"
  ]);
  const LIMITS = {
    platform: 80,
    spawn_ffa: 12,
    spawn_red: 8,
    spawn_blue: 8,
    spike: 48,
    box: 32,
    weapon: 24,
    capsule: 16,
    decor: 40,
    total: 180
  };

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function cleanStr(v, maxLen, fallback) {
    if (typeof v !== "string") return fallback;
    const s = v.trim().slice(0, maxLen);
    return s || fallback;
  }

  function slugifyId(name) {
    const s = String(name || "custom_map")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 32);
    return s || ("custom_" + Date.now().toString(36));
  }

  function createEmptyMap(opts = {}) {
    const mode = opts.mode === "team" || opts.isTeam ? "team" : opts.mode === "deathmatch" ? "deathmatch" : "ffa";
    const isTeam = mode === "team";
    const isDm = mode === "deathmatch";
    const w = isTeam ? 3200 : isDm ? 3400 : 1600;
    const h = isTeam ? 1000 : isDm ? 1400 : 800;
    return {
      id: "custom_" + Math.random().toString(36).slice(2, 8),
      name: opts.name || (isDm ? "My DM Arena" : "My Arena"),
      theme: opts.theme || "nature",
      mode,
      hazard: "none",
      mutator: "none",
      defaultWeapon: "none",
      cameraMode: "auto",
      noDrops: false,
      noDespawn: false,
      width: w,
      height: h,
      gravity: 0.7,
      spawnPoints: isTeam ? [] : isDm ? [
        { x: 260, y: 840 }, { x: 2140, y: 840 },
        { x: 760, y: 840 }, { x: 1640, y: 840 },
        { x: 420, y: 580 }, { x: 1980, y: 580 },
        { x: 960, y: 420 }, { x: 1440, y: 420 }
      ] : [
        { x: 320, y: 420 },
        { x: 1280, y: 420 },
        { x: 640, y: 240 },
        { x: 960, y: 240 }
      ],
      redSpawns: isTeam ? [{ x: 300, y: 600 }, { x: 420, y: 600 }] : [],
      blueSpawns: isTeam ? [{ x: 2900, y: 600 }, { x: 2780, y: 600 }] : [],
      platforms: isTeam ? [
        { x: 120, y: 700, w: 720, h: 36 },
        { x: 2360, y: 700, w: 720, h: 36 },
        { x: 1120, y: 560, w: 960, h: 28 }
      ] : isDm ? [
        { x: 140, y: 920, w: 2120, h: 38 },
        { x: 260, y: 660, w: 460, h: 24, type: "thin" },
        { x: 1680, y: 660, w: 460, h: 24, type: "thin" },
        { x: 940, y: 490, w: 520, h: 28 }
      ] : [
        { x: 160, y: 520, w: 1280, h: 36 },
        { x: 460, y: 360, w: 260, h: 20, type: "thin" },
        { x: 880, y: 360, w: 260, h: 20, type: "thin" }
      ],
      fixedWeapons: [],
      boxes: [],
      capsules: [],
      spikes: [],
      decors: [],
      updatedAt: Date.now()
    };
  }

  function sanitizeMapData(raw) {
    if (!raw || typeof raw !== "object") return null;
    const isTeam = raw.mode === "team" || (Array.isArray(raw.redSpawns) && raw.redSpawns.length > 0 && Array.isArray(raw.blueSpawns) && raw.blueSpawns.length > 0);
    const isDm = !isTeam && raw.mode === "deathmatch";
    const width = isTeam ? Math.round(clampNum(raw.width, 1600, 5600, 3200)) : isDm ? Math.round(clampNum(raw.width, 2000, 4800, 3400)) : 1600;
    const height = isTeam ? Math.round(clampNum(raw.height, 800, 2000, 1000)) : isDm ? Math.round(clampNum(raw.height, 1000, 1800, 1400)) : 800;
    const name = cleanStr(raw.name, 36, "Custom Map");
    const id = cleanStr(raw.id, 40, slugifyId(name)).replace(/[^a-zA-Z0-9_-]/g, "_") || slugifyId(name);
    const theme = VALID_THEMES.has(raw.theme) ? raw.theme : "nature";
    const hazard = VALID_HAZARDS.has(raw.hazard) ? raw.hazard : "none";
    const mutator = VALID_MUTATORS.has(raw.mutator) ? raw.mutator : "none";
    const defaultWeapon = raw.defaultWeapon && VALID_WEAPONS.has(raw.defaultWeapon) ? raw.defaultWeapon : "none";
    const cameraMode = raw.cameraMode === "follow" || raw.cameraMode === "full" ? raw.cameraMode : "auto";
    const gravity = +clampNum(raw.gravity, 0.2, 2.5, 0.7).toFixed(2);

    const platforms = [];
    if (Array.isArray(raw.platforms)) {
      for (let i = 0; i < raw.platforms.length && platforms.length < LIMITS.platform; i++) {
        const p = raw.platforms[i];
        if (!p || typeof p !== "object") continue;
        const type = p.type && VALID_PLAT_TYPES.has(p.type) ? p.type : "solid";
        const out = {
          x: Math.round(clampNum(p.x, -200, width + 200, 0)),
          y: Math.round(clampNum(p.y, -200, height + 200, 400)),
          w: Math.round(clampNum(p.w, 16, 4000, 160)),
          h: Math.round(clampNum(p.h, 12, 1200, 24))
        };
        if (type !== "solid") out.type = type;
        if (type === "glass" || p.breakable) {
          out.breakable = true;
          out.hp = Math.round(clampNum(p.hp, 10, 400, 50));
        }
        if (type === "moving") {
          out.moveX = Math.round(clampNum(p.moveX, -1200, 1200, 160));
          out.moveY = Math.round(clampNum(p.moveY, -800, 800, 0));
          out.speed = +clampNum(p.speed, 0.002, 0.12, 0.025).toFixed(4);
        }
        if (type === "rotating") {
          out.rotSpeed = +clampNum(p.rotSpeed, -0.05, 0.05, 0.008).toFixed(4);
        }
        if (type === "conveyor") {
          const bs = +clampNum(p.beltSpeed ?? p.conveyorSpeed ?? p.speed, -8, 8, 2.8).toFixed(2);
          out.beltSpeed = bs === 0 ? 2.8 : bs;
        }
        if (type === "bumper") {
          out.r = Math.round(clampNum(p.r, 16, 90, Math.round(Math.min(out.w, out.h) * 0.5) || 32));
          out.w = out.r * 2;
          out.h = out.r * 2;
          out.power = Math.round(clampNum(p.power, 8, 35, 18));
        }
        if (platforms.some((e) => (e.type || "solid") === (out.type || "solid") && Math.abs(e.x - out.x) <= 4 && Math.abs(e.y - out.y) <= 4 && Math.abs(e.w - out.w) <= 4 && Math.abs(e.h - out.h) <= 4)) continue;
        platforms.push(out);
      }
    }

    const cleanPts = (arr, limit) => {
      const out = [];
      if (!Array.isArray(arr)) return out;
      for (let i = 0; i < arr.length && out.length < limit; i++) {
        const pt = arr[i];
        if (!pt || typeof pt !== "object") continue;
        const x = Math.round(clampNum(pt.x, 20, width - 20, width * 0.5));
        const y = Math.round(clampNum(pt.y, 20, height - 20, height * 0.4));
        if (out.some((e) => Math.hypot(e.x - x, e.y - y) <= 14)) continue;
        out.push({ x, y });
      }
      return out;
    };

    const spawnPoints = cleanPts(raw.spawnPoints, LIMITS.spawn_ffa);
    const redSpawns = cleanPts(raw.redSpawns, LIMITS.spawn_red);
    const blueSpawns = cleanPts(raw.blueSpawns, LIMITS.spawn_blue);

    const spikes = [];
    if (Array.isArray(raw.spikes)) {
      for (let i = 0; i < raw.spikes.length && spikes.length < LIMITS.spike; i++) {
        const s = raw.spikes[i];
        if (!s || typeof s !== "object") continue;
        const dir = [0, 90, 180, 270].includes(Number(s.dir)) ? Number(s.dir) : 0;
        const out = {
          x: Math.round(clampNum(s.x, 0, width, 400)),
          y: Math.round(clampNum(s.y, 0, height, 400)),
          w: Math.round(clampNum(s.w, 24, 600, 90)),
          h: Math.round(clampNum(s.h, 14, 48, 22)),
          dir
        };
        if (spikes.some((e) => e.dir === out.dir && Math.hypot(e.x - out.x, e.y - out.y) <= 10)) continue;
        spikes.push(out);
      }
    }

    const boxes = [];
    if (Array.isArray(raw.boxes)) {
      for (let i = 0; i < raw.boxes.length && boxes.length < LIMITS.box; i++) {
        const b = raw.boxes[i];
        if (!b || typeof b !== "object") continue;
        const out = {
          x: Math.round(clampNum(b.x, 0, width, 400)),
          y: Math.round(clampNum(b.y, 0, height, 400))
        };
        if (b.isTNT || b.tnt || b.type === "tnt") {
          out.type = "tnt";
          out.isTNT = true;
        }
        if (boxes.some((e) => Math.hypot(e.x - out.x, e.y - out.y) <= 16)) continue;
        boxes.push(out);
      }
    }

    const fixedWeapons = [];
    if (Array.isArray(raw.fixedWeapons)) {
      for (let i = 0; i < raw.fixedWeapons.length && fixedWeapons.length < LIMITS.weapon; i++) {
        const fw = raw.fixedWeapons[i];
        if (!fw || typeof fw !== "object" || !VALID_WEAPONS.has(fw.type)) continue;
        const out = {
          type: fw.type,
          x: Math.round(clampNum(fw.x, 0, width, 400)),
          y: Math.round(clampNum(fw.y, 0, height, 400))
        };
        if (fixedWeapons.some((e) => Math.hypot(e.x - out.x, e.y - out.y) <= 14)) continue;
        fixedWeapons.push(out);
      }
    }

    const capsules = [];
    if (Array.isArray(raw.capsules)) {
      for (let i = 0; i < raw.capsules.length && capsules.length < LIMITS.capsule; i++) {
        const c = raw.capsules[i];
        if (!c || typeof c !== "object") continue;
        const out = {
          x: Math.round(clampNum(c.x, 0, width, 400)),
          y: Math.round(clampNum(c.y, 0, height, 400)),
          type: typeof c.type === "string" ? c.type.slice(0, 24) : "random"
        };
        if (capsules.some((e) => Math.hypot(e.x - out.x, e.y - out.y) <= 14)) continue;
        capsules.push(out);
      }
    }

    const decors = [];
    if (Array.isArray(raw.decors)) {
      for (let i = 0; i < raw.decors.length && decors.length < LIMITS.decor; i++) {
        const d = raw.decors[i];
        if (!d || typeof d !== "object" || !VALID_DECORS.has(d.type)) continue;
        const out = {
          type: d.type,
          x: Math.round(clampNum(d.x, 0, width, 400)),
          y: Math.round(clampNum(d.y, 0, height, 400)),
          w: Math.round(clampNum(d.w, 16, 180, 64)),
          h: Math.round(clampNum(d.h, 16, 180, 64))
        };
        if (decors.some((e) => e.type === out.type && Math.hypot(e.x - out.x, e.y - out.y) <= 12)) continue;
        decors.push(out);
      }
    }

    const result = {
      id,
      name,
      theme,
      mode: isTeam ? "team" : isDm ? "deathmatch" : "ffa",
      width,
      height,
      gravity,
      cameraMode,
      noDrops: !!raw.noDrops,
      noDespawn: !!raw.noDespawn,
      platforms,
      spawnPoints,
      redSpawns,
      blueSpawns,
      spikes,
      boxes,
      fixedWeapons,
      capsules,
      decors,
      updatedAt: Number(raw.updatedAt) || Date.now()
    };
    if (hazard !== "none") result.hazard = hazard;
    if (mutator !== "none") result.mutator = mutator;
    if (defaultWeapon !== "none") result.defaultWeapon = defaultWeapon;
    return result;
  }

  function validateMapForPlay(mapData) {
    const errors = [];
    if (!mapData || !Array.isArray(mapData.platforms) || mapData.platforms.length < 1) {
      errors.push("Add at least 1 platform.");
    }
    if (mapData && mapData.mode === "team") {
      if (!mapData.redSpawns || mapData.redSpawns.length < 1) errors.push("Add at least 1 Red spawn.");
      if (!mapData.blueSpawns || mapData.blueSpawns.length < 1) errors.push("Add at least 1 Blue spawn.");
    } else {
      if (!mapData || !mapData.spawnPoints || mapData.spawnPoints.length < 2) {
        errors.push("Add at least 2 FFA spawn points.");
      }
    }
    return { ok: errors.length === 0, errors };
  }

  // Convert sanitized mapData to engine stage object (ready for GameRoom / STAGES)
  function toEngineStage(raw) {
    const m = sanitizeMapData(raw);
    if (!m) return null;
    const stage = {
      id: m.id,
      name: m.name.toUpperCase(),
      theme: m.theme,
      width: m.width,
      height: m.height,
      gravity: m.gravity,
      isCustom: true,
      platforms: m.platforms.map((p) => ({ ...p })),
      spawnPoints: m.spawnPoints.length ? m.spawnPoints.map((s) => ({ ...s })) : [{ x: m.width * 0.25, y: 260 }, { x: m.width * 0.75, y: 260 }],
      spikes: m.spikes.map((s) => ({ ...s })),
      boxes: m.boxes.map((b) => ({ ...b })),
      fixedWeapons: m.fixedWeapons.map((w) => ({ ...w })),
      decors: m.decors.map((d) => ({ ...d }))
    };
    if (m.mode === "team") {
      stage.redSpawns = m.redSpawns.length ? m.redSpawns.map((s) => ({ ...s })) : [{ x: 260, y: 300 }];
      stage.blueSpawns = m.blueSpawns.length ? m.blueSpawns.map((s) => ({ ...s })) : [{ x: m.width - 260, y: 300 }];
    }
    if (m.hazard && m.hazard !== "none") stage.hazard = m.hazard;
    if (m.mutator && m.mutator !== "none") stage.mutator = m.mutator;
    if (m.defaultWeapon && m.defaultWeapon !== "none") stage.defaultWeapon = m.defaultWeapon;
    if (m.noDrops) stage.noDrops = true;
    if (m.noDespawn) stage.noDespawn = true;
    if (m.cameraMode && m.cameraMode !== "auto") stage.cameraMode = m.cameraMode;
    return stage;
  }

  // ── LOCAL LIBRARY (localStorage) ──
  function listMaps() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.map(sanitizeMapData).filter(Boolean).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } catch {
      return [];
    }
  }

  function saveMap(mapData) {
    const clean = sanitizeMapData(mapData);
    if (!clean) return null;
    clean.updatedAt = Date.now();
    const list = listMaps();
    const idx = list.findIndex((m) => m.id === clean.id);
    if (idx >= 0) list[idx] = clean;
    else list.unshift(clean);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      console.error("[CustomMaps] Save failed:", e);
      return null;
    }
    return clean;
  }

  function deleteMap(id) {
    const list = listMaps().filter((m) => m.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {}
    return list;
  }

  function getMap(id) {
    return listMaps().find((m) => m.id === id) || null;
  }

  function saveAutosave(mapData) {
    try {
      const clean = sanitizeMapData(mapData);
      if (clean) localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(clean));
    } catch {}
  }

  function loadAutosave() {
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      return raw ? sanitizeMapData(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  // ── SHAREABLE CODE & URL (deflate-raw + Base64URL) ──
  function bytesToBase64Url(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function base64UrlToBytes(str) {
    let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function encodeMapCode(mapData) {
    const clean = sanitizeMapData(mapData);
    if (!clean) throw new Error("Invalid map data");
    const compact = { ...clean };
    delete compact.updatedAt;
    if (!compact.redSpawns.length) delete compact.redSpawns;
    if (!compact.blueSpawns.length) delete compact.blueSpawns;
    if (!compact.fixedWeapons.length) delete compact.fixedWeapons;
    if (!compact.boxes.length) delete compact.boxes;
    if (!compact.capsules.length) delete compact.capsules;
    if (!compact.spikes.length) delete compact.spikes;
    if (!compact.decors.length) delete compact.decors;
    if (!compact.noDrops) delete compact.noDrops;
    if (!compact.noDespawn) delete compact.noDespawn;
    const jsonBytes = new TextEncoder().encode(JSON.stringify(compact));
    if (typeof CompressionStream !== "undefined") {
      const cs = new CompressionStream("deflate-raw");
      const writer = cs.writable.getWriter();
      writer.write(jsonBytes);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return CODE_PREFIX + "Z." + bytesToBase64Url(new Uint8Array(buf));
    }
    return CODE_PREFIX + "R." + bytesToBase64Url(jsonBytes);
  }

  async function decodeMapCode(input) {
    if (typeof input !== "string") return null;
    let s = input.trim();
    // Allow full URL with ?map=...
    if (s.includes("map=")) {
      try {
        const u = new URL(s);
        const param = u.searchParams.get("map");
        if (param) s = param.trim();
      } catch {
        const m = s.match(/[?&]map=([^&#]+)/);
        if (m) s = decodeURIComponent(m[1]).trim();
      }
    }
    // Allow raw JSON paste
    if (s.startsWith("{")) {
      return sanitizeMapData(JSON.parse(s));
    }
    if (!s.startsWith(CODE_PREFIX)) return null;
    const body = s.slice(CODE_PREFIX.length);
    const mode = body.slice(0, 2);
    const payload = body.slice(2);
    const bytes = base64UrlToBytes(payload);
    if (mode === "Z." && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const text = await new Response(ds.readable).text();
      return sanitizeMapData(JSON.parse(text));
    }
    if (mode === "R.") {
      const text = new TextDecoder().decode(bytes);
      return sanitizeMapData(JSON.parse(text));
    }
    return null;
  }

  async function buildShareUrl(mapData) {
    const code = await encodeMapCode(mapData);
    const origin = (typeof location !== "undefined" && location.protocol && location.protocol.startsWith("http"))
      ? (location.origin + location.pathname)
      : "https://eyesfullofwonder.github.io/stickstrike-p2p/";
    return `${origin}?map=${encodeURIComponent(code)}`;
  }

  function downloadMapJson(mapData) {
    const clean = sanitizeMapData(mapData);
    if (!clean) return;
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clean.id || "custom_map"}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function getMapFingerprint(mapData) {
    const clean = sanitizeMapData(mapData);
    if (!clean) return "";
    const canonical = JSON.stringify({
      theme: clean.theme,
      mode: clean.mode,
      width: clean.width,
      height: clean.height,
      gravity: clean.gravity,
      hazard: clean.hazard || "none",
      mutator: clean.mutator || "none",
      defaultWeapon: clean.defaultWeapon || "none",
      noDrops: !!clean.noDrops,
      noDespawn: !!clean.noDespawn,
      platforms: clean.platforms,
      spawnPoints: clean.spawnPoints,
      redSpawns: clean.redSpawns,
      blueSpawns: clean.blueSpawns,
      spikes: clean.spikes,
      boxes: clean.boxes,
      fixedWeapons: clean.fixedWeapons,
      capsules: clean.capsules,
      decors: clean.decors
    });
    if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < canonical.length; i++) {
      h ^= canonical.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "fnv_" + (h >>> 0).toString(16);
  }

  global.CustomMaps = {
    LIMITS,
    VALID_THEMES: Array.from(VALID_THEMES),
    VALID_HAZARDS: Array.from(VALID_HAZARDS),
    VALID_MUTATORS: Array.from(VALID_MUTATORS),
    VALID_PLAT_TYPES: Array.from(VALID_PLAT_TYPES),
    VALID_WEAPONS: Array.from(VALID_WEAPONS),
    VALID_DECORS: Array.from(VALID_DECORS),
    createEmptyMap,
    sanitizeMapData,
    getMapFingerprint,
    validateMapForPlay,
    toEngineStage,
    listMaps,
    saveMap,
    deleteMap,
    getMap,
    saveAutosave,
    loadAutosave,
    encodeMapCode,
    decodeMapCode,
    buildShareUrl,
    downloadMapJson
  };
})(typeof window !== "undefined" ? window : globalThis);
