// StickStrike — Modern Studio Map Editor
// Multi-select (box marquee + Shift+Click), live Mirror X sync on move/resize/delete,
// right-click context menu + right-drag pan, real 8px+ grid, stylized decor previews,
// Undo/Redo (60 steps), Copy/Paste/Duplicate, instant Test <-> Back to Editor,
// SSMAP-... share codes/URLs, .json import/export, and Discord submission.
(function (global) {
  "use strict";

  const SUBMIT_ENDPOINT = "https://stickstrike-signal.baglac.workers.dev/submit-map";
  const THEME_BG = {
    nature: ["#0d1b2a", "#1b3a4b"],
    military: ["#121820", "#1f2d38"],
    urban: ["#111827", "#1e293b"],
    ice: ["#0b1c2c", "#163850"],
    desert: ["#24180f", "#3d2616"],
    volcano: ["#220d0d", "#3d1510"],
    neon: ["#0b091c", "#1d103a"],
    space: ["#04060f", "#0b1128"],
    dark: ["#07080d", "#131522"],
    dungeon: ["#120f1a", "#21192e"],
    sky: ["#102542", "#1e4b7a"],
    night_town: ["#0a0f1f", "#182442"],
    haunted_forest: ["#0b1218", "#17242b"],
    industrial: ["#161518", "#272329"],
    scifi_lab: ["#0a1924", "#123244"],
    ruins: ["#1a1714", "#2e2720"],
    sunset: ["#241224", "#472128"]
  };
  const PLAT_COLORS = {
    solid: "#334155",
    thin: "#64748b",
    glass: "#38bdf8",
    cloud: "#e2e8f0",
    bounce: "#22c55e",
    moving: "#a855f7",
    rotating: "#f59e0b",
    conveyor: "#eab308",
    bumper: "#ec4899"
  };

  let overlay, canvas, ctx, ctxMenu;
  let initialized = false;
  let isOpen = false;
  let mapData = null;
  let camX = 800, camY = 400, zoom = 0.72;
  let currentTool = "select";
  let selectedWeapon = "ak47";
  let selectedDecor = "tree";
  let spikeDir = 0;
  let gridSnap = true, gridSize = 16, showGrid = true, mirrorMode = false;

  // Multi-selection: array of { kind, item }
  let selection = [];
  let clipboard = [];
  let dragMode = null; // "pan" | "move" | "resize" | "create" | "marquee" | "erase"
  let dragStartWorld = { x: 0, y: 0 };
  let dragStartScreen = { x: 0, y: 0 };
  let dragMoved = false;
  let dragOrig = null;
  let resizeCorner = null;
  let createDraft = null;
  let marqueeRect = null;
  let spacePan = false;
  let animTime = 0;
  let rafId = 0;

  const MAX_HIST = 60;
  let history = [];
  let histIdx = -1;

  function $(id) { return document.getElementById(id); }

  function toast(msg, kind = "") {
    const wrap = $("edToastWrap");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = "ed-toast" + (kind ? " " + kind : "");
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 2400);
  }

  function snap(v) { return gridSnap ? Math.round(v / gridSize) * gridSize : Math.round(v); }

  function screenToWorld(sx, sy) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: camX + (sx - rect.left - rect.width * 0.5) / zoom,
      y: camY + (sy - rect.top - rect.height * 0.5) / zoom
    };
  }

  function getArrayForKind(kind) {
    if (!mapData) return null;
    return {
      platform: mapData.platforms,
      spawn_ffa: mapData.spawnPoints,
      spawn_red: mapData.redSpawns,
      spawn_blue: mapData.blueSpawns,
      spike: mapData.spikes,
      box: mapData.boxes,
      weapon: mapData.fixedWeapons,
      capsule: mapData.capsules,
      decor: mapData.decors
    }[kind] || null;
  }

  function isRectKind(kind) { return kind === "platform" || kind === "box"; }

  function getItemBounds(kind, item) {
    if (kind === "platform") {
      if (item.type === "bumper") {
        const r = item.r || 32;
        return { x: item.x, y: item.y, w: r * 2, h: r * 2 };
      }
      return { x: item.x, y: item.y, w: item.w || 120, h: item.h || 24 };
    }
    if (kind === "spike") {
      const vert = item.dir === 90 || item.dir === 270;
      const w = vert ? (item.h || 22) : (item.w || 90);
      const h = vert ? (item.w || 90) : (item.h || 22);
      return { x: item.x - w * 0.5, y: item.y - h * 0.5, w, h };
    }
    if (kind === "box") return { x: item.x, y: item.y, w: 46, h: 46 };
    if (kind === "weapon") return { x: item.x - 24, y: item.y - 12, w: 48, h: 24 };
    if (kind === "capsule") return { x: item.x - 16, y: item.y - 16, w: 32, h: 32 };
    if (kind === "decor") {
      const dw = item.w || 56, dh = item.h || 64;
      return { x: item.x - dw * 0.5, y: item.y - dh, w: dw, h: dh };
    }
    return { x: item.x - 16, y: item.y - 16, w: 32, h: 32 };
  }

  let _pairSeq = 1;
  function nextPairId() { return "p_" + (_pairSeq++) + "_" + Date.now().toString(36); }

  function getMirrorKind(kind) {
    if (kind === "spawn_red") return "spawn_blue";
    if (kind === "spawn_blue") return "spawn_red";
    return kind;
  }

  function getMirrorX(kind, item) {
    if (!mapData) return item.x;
    if (kind === "platform") {
      const w = item.type === "bumper" ? (item.r || 32) * 2 : (item.w || 120);
      return Math.round(mapData.width - (item.x + w));
    }
    if (kind === "box") return Math.round(mapData.width - (item.x + 46));
    return Math.round(mapData.width - item.x);
  }

  function findMirrorTwin(kind, item) {
    if (!mapData || !item) return null;
    const mKind = getMirrorKind(kind);
    const arr = getArrayForKind(mKind);
    if (!arr) return null;
    // 1. Exact pair link first (survives any grid snap / offset!)
    if (item._pairId) {
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] !== item && arr[i]._pairId === item._pairId) {
          return { kind: mKind, item: arr[i] };
        }
      }
    }
    // 2. Geometric fallback with generous grid-aware tolerance
    const mx = getMirrorX(kind, item);
    let best = null, bestD = Math.max(28, gridSize + 10);
    for (let i = 0; i < arr.length; i++) {
      const c = arr[i];
      if (c === item) continue;
      if (kind === "platform") {
        if ((c.type || "solid") !== (item.type || "solid")) continue;
        if (Math.abs((c.w || 120) - (item.w || 120)) > 16 || Math.abs((c.h || 24) - (item.h || 24)) > 16) continue;
      }
      const d = Math.hypot((c.x || 0) - mx, (c.y || 0) - (item.y || 0));
      if (d < bestD) { bestD = d; best = c; }
    }
    return best ? { kind: mKind, item: best } : null;
  }

  function clampItemToArena(kind, item) {
    if (!mapData || !item) return;
    if (kind === "platform") return; // platforms may slightly overhang edges intentionally
    if (kind === "box") {
      item.x = Math.max(0, Math.min(mapData.width - 46, item.x));
      item.y = Math.max(0, Math.min(mapData.height - 46, item.y));
    } else {
      item.x = Math.max(20, Math.min(mapData.width - 20, item.x));
      item.y = Math.max(20, Math.min(mapData.height - 20, item.y));
    }
  }

  function setMirrorMode(val) {
    mirrorMode = !!val;
    const chk = $("edMirrorMode");
    if (chk) chk.checked = mirrorMode;
    const btn = $("edBtnMirrorTop");
    if (btn) btn.classList.toggle("mirror-on", mirrorMode);
  }

  function applyModeUI() {
    if (!mapData) return;
    const isTeam = mapData.mode === "team";
    const isDm = mapData.mode === "deathmatch";
    // Lock FFA to 1600x800 and hide Width/Height inputs; show & allow resize in Team and Deathmatch
    const sizeRow = $("edSizeRow");
    if (sizeRow) sizeRow.style.display = (isTeam || isDm) ? "" : "none";
    if (!isTeam && !isDm) {
      mapData.width = 1600;
      mapData.height = 800;
      const wEl = $("edMapW"), hEl = $("edMapH");
      if (wEl) wEl.value = 1600;
      if (hEl) hEl.value = 800;
    }
    // Disable irrelevant spawn tools for the active mode
    const btnFfa = overlay?.querySelector('.ed-tool[data-tool="spawn_ffa"]');
    const btnRed = overlay?.querySelector('.ed-tool[data-tool="spawn_red"]');
    const btnBlue = overlay?.querySelector('.ed-tool[data-tool="spawn_blue"]');
    if (btnFfa) { btnFfa.disabled = isTeam; btnFfa.title = isTeam ? "Only available in FFA / Deathmatch" : ""; }
    if (btnRed) { btnRed.disabled = !isTeam; btnRed.title = !isTeam ? "Only available in Team mode" : ""; }
    if (btnBlue) { btnBlue.disabled = !isTeam; btnBlue.title = !isTeam ? "Only available in Team mode" : ""; }
    if (isTeam && currentTool === "spawn_ffa") setTool("spawn_red");
    if (!isTeam && (currentTool === "spawn_red" || currentTool === "spawn_blue")) setTool("spawn_ffa");
    updateBadges();
  }

  function isSelected(kind, item) {
    return selection.some((s) => s.kind === kind && s.item === item);
  }

  function pushHistory() {
    if (!mapData) return;
    const s = JSON.stringify(mapData);
    if (history[histIdx] === s) return;
    history = history.slice(0, histIdx + 1);
    history.push(s);
    if (history.length > MAX_HIST) history.shift();
    histIdx = history.length - 1;
    updateUndoBtns();
    updateBadges();
    if (global.CustomMaps) global.CustomMaps.saveAutosave(mapData);
  }

  function undo() {
    if (histIdx <= 0) return;
    histIdx--;
    mapData = JSON.parse(history[histIdx]);
    selection = [];
    syncSettingsFromMap();
    updateUndoBtns();
    updateBadges();
    renderInspector();
  }

  function redo() {
    if (histIdx >= history.length - 1) return;
    histIdx++;
    mapData = JSON.parse(history[histIdx]);
    selection = [];
    syncSettingsFromMap();
    updateUndoBtns();
    updateBadges();
    renderInspector();
  }

  function updateUndoBtns() {
    const u = $("edBtnUndo"), r = $("edBtnRedo");
    if (u) u.disabled = histIdx <= 0;
    if (r) r.disabled = histIdx >= history.length - 1;
  }

  function updateZoomLabel() {
    const el = $("edZoomVal");
    if (el) el.textContent = `${Math.round(zoom * 100)}%`;
  }

  function fitView() {
    if (!canvas || !mapData) return;
    const rect = canvas.getBoundingClientRect();
    camX = mapData.width * 0.5;
    camY = mapData.height * 0.5;
    zoom = Math.max(0.25, Math.min(1.5, Math.min((rect.width - 80) / mapData.width, (rect.height - 80) / mapData.height)));
    updateZoomLabel();
  }

  function getLimits() {
    return (global.CustomMaps && global.CustomMaps.LIMITS) || {
      platform: 80, spawn_ffa: 12, spawn_red: 8, spawn_blue: 8,
      spike: 48, box: 32, weapon: 24, capsule: 16, decor: 40, total: 180
    };
  }

  function getTotalObjectCount() {
    if (!mapData) return 0;
    return (mapData.platforms?.length || 0)
      + (mapData.spawnPoints?.length || 0)
      + (mapData.redSpawns?.length || 0)
      + (mapData.blueSpawns?.length || 0)
      + (mapData.spikes?.length || 0)
      + (mapData.boxes?.length || 0)
      + (mapData.fixedWeapons?.length || 0)
      + (mapData.capsules?.length || 0)
      + (mapData.decors?.length || 0);
  }

  function hasDuplicateAtSpot(kind, obj) {
    if (!mapData || !obj) return false;
    if (kind === "platform") {
      const t = obj.type || "solid";
      return mapData.platforms.some((e) =>
        (e.type || "solid") === t
        && Math.abs(e.x - obj.x) <= 4
        && Math.abs(e.y - obj.y) <= 4
        && Math.abs(e.w - obj.w) <= 4
        && Math.abs(e.h - obj.h) <= 4
      );
    }
    if (kind === "spawn_ffa" || kind === "spawn_red" || kind === "spawn_blue") {
      const allSpawns = [...(mapData.spawnPoints || []), ...(mapData.redSpawns || []), ...(mapData.blueSpawns || [])];
      return allSpawns.some((e) => Math.hypot(e.x - obj.x, e.y - obj.y) <= 18);
    }
    if (kind === "spike") {
      return mapData.spikes.some((e) => (e.dir || 0) === (obj.dir || 0) && Math.hypot(e.x - obj.x, e.y - obj.y) <= 12);
    }
    if (kind === "box") {
      return mapData.boxes.some((e) => Math.hypot(e.x - obj.x, e.y - obj.y) <= 20);
    }
    if (kind === "weapon") {
      return mapData.fixedWeapons.some((e) => Math.hypot(e.x - obj.x, e.y - obj.y) <= 18);
    }
    if (kind === "capsule") {
      return mapData.capsules.some((e) => Math.hypot(e.x - obj.x, e.y - obj.y) <= 18);
    }
    if (kind === "decor") {
      return mapData.decors.some((e) => e.type === obj.type && Math.hypot(e.x - obj.x, e.y - obj.y) <= 14);
    }
    return false;
  }

  let _lastLimitToastAt = 0;
  function limitToast(msg) {
    const now = Date.now();
    if (now - _lastLimitToastAt < 900) return;
    _lastLimitToastAt = now;
    toast(msg, "err");
  }

  function tryAddItem(kind, obj, silent = false) {
    const arr = getArrayForKind(kind);
    if (!arr) return false;
    const lim = getLimits();
    if (getTotalObjectCount() >= lim.total) {
      if (!silent) limitToast(`Max total object limit reached (${lim.total})`);
      return false;
    }
    const maxForKind = lim[kind] || 40;
    if (arr.length >= maxForKind) {
      if (!silent) limitToast(`Limit reached: max ${maxForKind} ${kind.replace("_", " ")}s`);
      return false;
    }
    if (hasDuplicateAtSpot(kind, obj)) {
      if (!silent) limitToast("Already an object at this spot");
      return false;
    }
    arr.push(obj);
    return true;
  }

  function updateBadges() {
    const wrap = $("edBadges");
    if (!wrap || !mapData) return;
    const lim = getLimits();
    const spCount = mapData.mode === "team"
      ? (mapData.redSpawns.length + mapData.blueSpawns.length)
      : mapData.spawnPoints.length;
    const spMax = mapData.mode === "team" ? (lim.spawn_red + lim.spawn_blue) : lim.spawn_ffa;
    const total = getTotalObjectCount();
    const totalCls = total >= lim.total ? "warn" : total >= lim.total * 0.85 ? "warn" : "";
    const selTxt = selection.length > 0 ? `<span class="ed-badge ok">SEL ${selection.length}</span>` : "";
    wrap.innerHTML = [
      `<span class="ed-badge ${mapData.platforms.length > 0 ? "ok" : ""}">PLAT ${mapData.platforms.length}/${lim.platform}</span>`,
      `<span class="ed-badge ${spCount >= 2 ? "ok" : ""}">SPAWN ${spCount}/${spMax}</span>`,
      `<span class="ed-badge ${totalCls}">OBJ ${total}/${lim.total}</span>`,
      selTxt
    ].join("");
  }

  function syncSettingsFromMap() {
    if (!mapData) return;
    const setVal = (id, v) => { const el = $(id); if (el) el.value = v; };
    const setChk = (id, v) => { const el = $(id); if (el) el.checked = !!v; };
    setVal("edMapName", mapData.name || "Custom Map");
    setVal("edMapTheme", mapData.theme || "nature");
    setVal("edMapMode", mapData.mode || "ffa");
    setVal("edMapHazard", mapData.hazard || "none");
    setVal("edMapMutator", mapData.mutator || "none");
    setVal("edMapDefaultWep", mapData.defaultWeapon || "none");
    setVal("edMapGravity", mapData.gravity || 0.7);
    setVal("edMapW", mapData.width || 1600);
    setVal("edMapH", mapData.height || 800);
    setChk("edNoDrops", mapData.noDrops);
    setChk("edNoDespawn", mapData.noDespawn);
    applyModeUI();
  }

  function readSettingsToMap() {
    if (!mapData) return;
    const prevMode = mapData.mode || "ffa";
    const rawMode = $("edMapMode")?.value || "ffa";
    const nextMode = rawMode === "team" ? "team" : rawMode === "deathmatch" ? "deathmatch" : "ffa";
    mapData.name = ($("edMapName")?.value || "Custom Map").trim().slice(0, 36) || "Custom Map";
    mapData.theme = $("edMapTheme")?.value || "nature";
    mapData.mode = nextMode;
    const hz = $("edMapHazard")?.value || "none";
    if (hz === "none") delete mapData.hazard; else mapData.hazard = hz;
    const mt = $("edMapMutator")?.value || "none";
    if (mt === "none") delete mapData.mutator; else mapData.mutator = mt;
    const dw = $("edMapDefaultWep")?.value || "none";
    if (dw === "none") delete mapData.defaultWeapon; else mapData.defaultWeapon = dw;
    mapData.gravity = Math.max(0.2, Math.min(2.5, parseFloat($("edMapGravity")?.value) || 0.7));
    if (nextMode === "team") {
      if (prevMode !== "team" && mapData.width <= 2400) {
        mapData.width = 3200;
        mapData.height = 1000;
        if ($("edMapW")) $("edMapW").value = 3200;
        if ($("edMapH")) $("edMapH").value = 1000;
      } else {
        mapData.width = Math.max(1600, Math.min(5600, parseInt($("edMapW")?.value, 10) || 3200));
        mapData.height = Math.max(800, Math.min(2000, parseInt($("edMapH")?.value, 10) || 1000));
      }
    } else if (nextMode === "deathmatch") {
      if (prevMode !== "deathmatch") {
        mapData.width = 3400;
        mapData.height = 1400;
        if ($("edMapW")) $("edMapW").value = 3400;
        if ($("edMapH")) $("edMapH").value = 1400;
      } else {
        mapData.width = Math.max(2000, Math.min(4800, parseInt($("edMapW")?.value, 10) || 3400));
        mapData.height = Math.max(1000, Math.min(1800, parseInt($("edMapH")?.value, 10) || 1400));
      }
    } else {
      mapData.width = 1600;
      mapData.height = 800;
    }
    mapData.noDrops = !!$("edNoDrops")?.checked;
    mapData.noDespawn = !!$("edNoDespawn")?.checked;
    applyModeUI();
    if (prevMode !== nextMode) fitView();
    pushHistory();
  }

  function setTool(t) {
    currentTool = t;
    document.querySelectorAll("#map-editor-overlay .ed-tool[data-tool]").forEach((b) => {
      b.classList.toggle("active", b.dataset.tool === t);
    });
    if (canvas) canvas.style.cursor = t === "select" ? "default" : t === "eraser" ? "not-allowed" : "crosshair";
  }

  function hitTest(wx, wy) {
    const isTeam = mapData.mode === "team";
    const lists = [
      ...(isTeam ? [["spawn_red", mapData.redSpawns], ["spawn_blue", mapData.blueSpawns]] : [["spawn_ffa", mapData.spawnPoints]]),
      ["weapon", mapData.fixedWeapons],
      ["capsule", mapData.capsules],
      ["box", mapData.boxes],
      ["spike", mapData.spikes],
      ["decor", mapData.decors],
      ["platform", mapData.platforms]
    ];
    for (const [kind, arr] of lists) {
      if (!Array.isArray(arr)) continue;
      for (let i = arr.length - 1; i >= 0; i--) {
        const b = getItemBounds(kind, arr[i]);
        if (wx >= b.x - 6 && wx <= b.x + b.w + 6 && wy >= b.y - 6 && wy <= b.y + b.h + 6) {
          return { kind, item: arr[i] };
        }
      }
    }
    return null;
  }

  function hitResizeHandle(wx, wy) {
    if (selection.length !== 1 || selection[0].kind !== "platform") return null;
    const b = getItemBounds("platform", selection[0].item);
    const tol = 12 / zoom;
    const corners = [
      ["nw", b.x, b.y], ["ne", b.x + b.w, b.y],
      ["sw", b.x, b.y + b.h], ["se", b.x + b.w, b.y + b.h]
    ];
    for (const [c, cx, cy] of corners) {
      if (Math.hypot(wx - cx, wy - cy) <= tol) return c;
    }
    return null;
  }

  function deleteSelection() {
    if (!selection.length || !mapData) return;
    const toRemove = new Set();
    for (const s of selection) {
      toRemove.add(s.item);
      if (mirrorMode) {
        const twin = findMirrorTwin(s.kind, s.item);
        if (twin) toRemove.add(twin.item);
      }
    }
    ["platform", "spawn_ffa", "spawn_red", "spawn_blue", "spike", "box", "weapon", "capsule", "decor"].forEach((k) => {
      const arr = getArrayForKind(k);
      if (!arr) return;
      for (let i = arr.length - 1; i >= 0; i--) {
        if (toRemove.has(arr[i])) arr.splice(i, 1);
      }
    });
    selection = [];
    pushHistory();
    renderInspector();
  }

  function copySelection() {
    if (!selection.length) return;
    clipboard = selection.map((s) => ({ kind: s.kind, item: JSON.parse(JSON.stringify(s.item)) }));
    toast(`Copied ${clipboard.length} item${clipboard.length > 1 ? "s" : ""}`);
  }

  function pasteClipboard(offsetX = 32, offsetY = 24) {
    if (!clipboard.length || !mapData) return;
    const nextSel = [];
    let blocked = 0;
    for (const entry of clipboard) {
      const copy = JSON.parse(JSON.stringify(entry.item));
      copy.x = snap((copy.x || 0) + offsetX);
      copy.y = snap((copy.y || 0) + offsetY);
      if (tryAddItem(entry.kind, copy, true)) {
        nextSel.push({ kind: entry.kind, item: copy });
      } else {
        blocked++;
      }
    }
    if (nextSel.length) {
      selection = nextSel;
      pushHistory();
      renderInspector();
    }
    if (blocked > 0) {
      limitToast(nextSel.length ? `Skipped ${blocked} item(s) (limit/overlap)` : "Cannot paste: limit reached or spot occupied");
    }
  }

  function duplicateSelection() {
    if (!selection.length) return;
    copySelection();
    pasteClipboard(32, 24);
  }

  function mirrorSelectedCopies() {
    if (!selection.length || !mapData) return;
    let added = 0;
    let blocked = 0;
    for (const s of selection) {
      const mKind = getMirrorKind(s.kind);
      const m = JSON.parse(JSON.stringify(s.item));
      const pid = s.item._pairId || nextPairId();
      s.item._pairId = pid;
      m._pairId = pid;
      m.x = getMirrorX(s.kind, s.item);
      if (m.dir === 90) m.dir = 270;
      else if (m.dir === 270) m.dir = 90;
      if (typeof m.beltSpeed === "number") m.beltSpeed = -m.beltSpeed;
      if (typeof m.moveX === "number") m.moveX = -m.moveX;
      if (tryAddItem(mKind, m, true)) added++;
      else blocked++;
    }
    if (added) {
      pushHistory();
      toast(`Mirrored ${added} item${added > 1 ? "s" : ""}`);
    } else if (blocked) {
      limitToast("Cannot mirror: limit reached or already mirrored");
    }
  }

  function addWithMirror(kind, obj) {
    clampItemToArena(kind, obj);
    if (!tryAddItem(kind, obj, false)) return false;
    if (mirrorMode && mapData) {
      const mKind = getMirrorKind(kind);
      const m = JSON.parse(JSON.stringify(obj));
      m.x = getMirrorX(kind, obj);
      if (m.dir === 90) m.dir = 270;
      else if (m.dir === 270) m.dir = 90;
      if (typeof m.beltSpeed === "number") m.beltSpeed = -m.beltSpeed;
      if (typeof m.moveX === "number") m.moveX = -m.moveX;
      const pid = nextPairId();
      obj._pairId = pid;
      m._pairId = pid;
      if (!tryAddItem(mKind, m, true)) {
        delete obj._pairId;
      }
    }
    return true;
  }

  // ── CONTEXT MENU (Right-Click) ──
  function hideContextMenu() {
    if (ctxMenu) ctxMenu.classList.add("hidden");
  }

  function showContextMenu(sx, sy, hit) {
    if (!ctxMenu) return;
    const items = [];
    if (hit) {
      if (!isSelected(hit.kind, hit.item)) {
        selection = [hit];
        renderInspector();
        updateBadges();
      }
      const single = selection.length === 1 ? selection[0] : null;
      items.push({ label: `Duplicate (${selection.length})`, key: "Ctrl+D", fn: duplicateSelection });
      items.push({ label: "Mirror Across X", fn: mirrorSelectedCopies });
      if (single && single.kind === "spike") {
        items.push({ label: "Rotate Spike +90°", key: "R", fn: () => {
          single.item.dir = ((single.item.dir || 0) + 90) % 360;
          if (mirrorMode) {
            const tw = findMirrorTwin("spike", single.item);
            if (tw) tw.item.dir = single.item.dir === 90 ? 270 : single.item.dir === 270 ? 90 : single.item.dir;
          }
          pushHistory(); renderInspector();
        } });
      }
      if (single && single.kind === "platform" && single.item.type === "conveyor") {
        items.push({ label: "Flip Belt Direction", fn: () => {
          single.item.beltSpeed = -(single.item.beltSpeed || 2.8);
          if (mirrorMode) {
            const tw = findMirrorTwin("platform", single.item);
            if (tw) tw.item.beltSpeed = -single.item.beltSpeed;
          }
          pushHistory(); renderInspector();
        } });
      }
      if (single && single.kind === "platform") {
        items.push({ label: "Center Horizontally", fn: () => {
          const w = single.item.type === "bumper" ? (single.item.r || 32) * 2 : (single.item.w || 120);
          single.item.x = snap((mapData.width - w) * 0.5);
          pushHistory(); renderInspector();
        } });
      }
      items.push({ sep: true });
      items.push({ label: `Delete (${selection.length})`, key: "Del", danger: true, fn: deleteSelection });
    } else {
      if (clipboard.length) {
        const w = screenToWorld(sx, sy);
        items.push({ label: `Paste (${clipboard.length})`, key: "Ctrl+V", fn: () => {
          const ref = clipboard[0].item;
          pasteClipboard(w.x - (ref.x || 0), w.y - (ref.y || 0));
        } });
      }
      items.push({ label: "Fit Arena to View", fn: fitView });
      items.push({ label: mirrorMode ? "Disable Mirror X" : "Enable Mirror X", fn: () => setMirrorMode(!mirrorMode) });
      items.push({ label: "Clear Selection", fn: () => { selection = []; renderInspector(); updateBadges(); } });
    }

    ctxMenu.innerHTML = "";
    for (const it of items) {
      if (it.sep) {
        const sep = document.createElement("div");
        sep.className = "ed-ctx-sep";
        ctxMenu.appendChild(sep);
        continue;
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ed-ctx-item" + (it.danger ? " danger" : "");
      btn.innerHTML = `<span>${it.label}</span>${it.key ? `<span style="opacity:.45;font-size:10px">${it.key}</span>` : ""}`;
      btn.onclick = () => { hideContextMenu(); it.fn(); };
      ctxMenu.appendChild(btn);
    }
    ctxMenu.classList.remove("hidden");
    const mw = ctxMenu.offsetWidth || 180;
    const mh = ctxMenu.offsetHeight || 140;
    ctxMenu.style.left = Math.min(window.innerWidth - mw - 10, Math.max(8, sx)) + "px";
    ctxMenu.style.top = Math.min(window.innerHeight - mh - 10, Math.max(8, sy)) + "px";
  }

  // ── INSPECTOR ──
  function renderInspector() {
    const box = $("edInspector");
    if (!box) return;
    if (selection.length === 0) {
      box.innerHTML = `<div style="font-size:11px;color:#64748b;line-height:1.5">Drag on empty space to box-select. Shift+Click to multi-select. Right-click objects for actions.</div>`;
      return;
    }
    if (selection.length > 1) {
      box.innerHTML = `
        <div style="font-size:11px;font-weight:700;color:#7dd3fc;margin-bottom:8px">${selection.length} OBJECTS SELECTED</div>
        <div class="ed-row" style="margin-bottom:6px">
          <button type="button" class="ed-btn" id="edInspCopy">Copy</button>
          <button type="button" class="ed-btn" id="edInspDup">Dup</button>
        </div>
        <div class="ed-row">
          <button type="button" class="ed-btn" id="edInspMir">Mirror X</button>
          <button type="button" class="ed-btn danger" id="edInspDel">Delete</button>
        </div>`;
      $("edInspCopy").onclick = copySelection;
      $("edInspDup").onclick = duplicateSelection;
      $("edInspMir").onclick = mirrorSelectedCopies;
      $("edInspDel").onclick = deleteSelection;
      return;
    }

    const { kind, item } = selection[0];
    let html = `<div style="font-size:11px;font-weight:700;color:#7dd3fc;margin-bottom:7px">${kind.toUpperCase()}${item.type ? " · " + item.type.toUpperCase() : ""}</div>`;
    html += `<div class="ed-row"><div class="ed-field"><label>X</label><input class="ed-input" type="number" data-k="x" value="${Math.round(item.x || 0)}"></div><div class="ed-field"><label>Y</label><input class="ed-input" type="number" data-k="y" value="${Math.round(item.y || 0)}"></div></div>`;
    if (kind === "platform" && item.type === "bumper") {
      html += `<div class="ed-row"><div class="ed-field"><label>Radius</label><input class="ed-input" type="number" min="16" max="90" data-k="r" value="${Math.round(item.r || 32)}"></div><div class="ed-field"><label>Bounce Power</label><input class="ed-input" type="number" min="8" max="35" step="1" data-k="power" value="${item.power || 18}"></div></div>`;
    } else if (kind === "platform" || kind === "spike" || kind === "decor") {
      html += `<div class="ed-row"><div class="ed-field"><label>W</label><input class="ed-input" type="number" data-k="w" value="${Math.round(item.w || 80)}"></div><div class="ed-field"><label>H</label><input class="ed-input" type="number" data-k="h" value="${Math.round(item.h || 24)}"></div></div>`;
    }
    if (kind === "platform" && item.type === "glass") {
      html += `<div class="ed-field"><label>Glass HP</label><input class="ed-input" type="number" data-k="hp" value="${item.hp || 50}"></div>`;
    }
    if (kind === "platform" && item.type === "moving") {
      html += `<div class="ed-row"><div class="ed-field"><label>Move X</label><input class="ed-input" type="number" data-k="moveX" value="${item.moveX || 160}"></div><div class="ed-field"><label>Move Y</label><input class="ed-input" type="number" data-k="moveY" value="${item.moveY || 0}"></div></div>`;
      html += `<div class="ed-field"><label>Speed</label><input class="ed-input" type="number" step="0.005" data-k="speed" value="${item.speed || 0.025}"></div>`;
    }
    if (kind === "platform" && item.type === "rotating") {
      html += `<div class="ed-field"><label>Rot Speed</label><input class="ed-input" type="number" step="0.002" data-k="rotSpeed" value="${item.rotSpeed || 0.008}"></div>`;
    }
    if (kind === "platform" && item.type === "conveyor") {
      html += `<div class="ed-field"><label>Belt Speed (- left / + right)</label><input class="ed-input" type="number" step="0.4" data-k="beltSpeed" value="${item.beltSpeed ?? 2.8}"></div>`;
    }
    if (kind === "spike") {
      html += `<div class="ed-field"><label>Direction</label><select class="ed-select" data-k="dir">
        <option value="0" ${item.dir === 0 ? "selected" : ""}>0° (Up / Floor)</option>
        <option value="90" ${item.dir === 90 ? "selected" : ""}>90° (Right Wall)</option>
        <option value="180" ${item.dir === 180 ? "selected" : ""}>180° (Down / Ceiling)</option>
        <option value="270" ${item.dir === 270 ? "selected" : ""}>270° (Left Wall)</option>
      </select></div>`;
    }
    if (kind === "capsule") {
      const caps = ["random", "medkit", "adrenaline", "phantom", "overdrive", "aegis", "poison", "confusion", "frostbite", "disarm", "jackinthebox"];
      html += `<div class="ed-field"><label>Buff / Trap Type</label><select class="ed-select" data-s="type">${caps.map((c) => `<option value="${c}" ${(item.type || "random") === c ? "selected" : ""}>${c.toUpperCase()}</option>`).join("")}</select></div>`;
    }
    if (kind === "weapon" && global.CustomMaps) {
      html += `<div class="ed-field"><label>Weapon</label><select class="ed-select" data-s="type">${global.CustomMaps.VALID_WEAPONS.map((w) => `<option value="${w}" ${item.type === w ? "selected" : ""}>${w.replace(/_/g, " ").toUpperCase()}</option>`).join("")}</select></div>`;
    }
    if (kind === "decor" && global.CustomMaps) {
      html += `<div class="ed-field"><label>Decor</label><select class="ed-select" data-s="type">${global.CustomMaps.VALID_DECORS.map((d) => `<option value="${d}" ${item.type === d ? "selected" : ""}>${d.replace(/_/g, " ").toUpperCase()}</option>`).join("")}</select></div>`;
    }
    html += `<div class="ed-row" style="margin-top:8px"><button type="button" class="ed-btn" id="edInspDup">Dup</button><button type="button" class="ed-btn danger" id="edInspDel">Delete</button></div>`;
    box.innerHTML = html;
    box.querySelectorAll("[data-k]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const k = inp.dataset.k;
        const val = parseFloat(inp.value);
        if (!Number.isFinite(val)) return;
        const twinRef = mirrorMode ? findMirrorTwin(kind, item) : null;
        const twin = twinRef ? twinRef.item : null;
        if (kind === "platform" && item.type === "bumper" && k === "r") {
          item.r = Math.max(16, Math.min(90, Math.round(val)));
          item.w = item.r * 2;
          item.h = item.r * 2;
        } else {
          item[k] = val;
        }
        clampItemToArena(kind, item);
        if (twin) {
          if (k === "x" || k === "w" || k === "r") {
            if (k === "r") { twin.r = item.r; twin.w = item.w; twin.h = item.h; }
            else { twin.w = item.w; }
            twin.x = getMirrorX(kind, item);
          } else if (k === "beltSpeed") twin.beltSpeed = -val;
          else if (k === "moveX") twin.moveX = -val;
          else if (k === "dir") twin.dir = val === 90 ? 270 : val === 270 ? 90 : val;
          else twin[k] = val;
          clampItemToArena(twinRef.kind, twin);
        }
        pushHistory();
      });
    });
    box.querySelectorAll("[data-s]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const k = sel.dataset.s;
        const twinRef = mirrorMode ? findMirrorTwin(kind, item) : null;
        item[k] = sel.value;
        if (twinRef) twinRef.item[k] = sel.value;
        pushHistory();
        renderInspector();
      });
    });
    const dBtn = $("edInspDup"); if (dBtn) dBtn.onclick = duplicateSelection;
    const xBtn = $("edInspDel"); if (xBtn) xBtn.onclick = deleteSelection;
  }

  // ── STYLIZED DECOR DRAWING ──
  function drawStylizedDecor(c, d) {
    const x = d.x, y = d.y, w = d.w || 56, h = d.h || 64;
    c.save();
    if (d.type === "tree") {
      c.fillStyle = "#5c3a21";
      c.fillRect(x - w * 0.12, y - h * 0.48, w * 0.24, h * 0.48);
      c.fillStyle = "#1f6f43";
      c.beginPath(); c.arc(x, y - h * 0.66, w * 0.38, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#2ea05f";
      c.beginPath(); c.arc(x - w * 0.18, y - h * 0.56, w * 0.26, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(x + w * 0.18, y - h * 0.56, w * 0.26, 0, Math.PI * 2); c.fill();
    } else if (d.type === "bush") {
      c.fillStyle = "#1e6b3f";
      c.beginPath(); c.arc(x - w * 0.22, y - h * 0.28, w * 0.26, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(x + w * 0.22, y - h * 0.28, w * 0.26, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#2b8a52";
      c.beginPath(); c.arc(x, y - h * 0.38, w * 0.3, 0, Math.PI * 2); c.fill();
    } else if (d.type === "rock") {
      c.fillStyle = "#475569";
      c.beginPath();
      c.moveTo(x - w * 0.46, y);
      c.lineTo(x - w * 0.32, y - h * 0.55);
      c.lineTo(x + w * 0.06, y - h * 0.72);
      c.lineTo(x + w * 0.42, y - h * 0.38);
      c.lineTo(x + w * 0.48, y);
      c.closePath();
      c.fill();
      c.strokeStyle = "#94a3b8";
      c.lineWidth = 1.5;
      c.stroke();
    } else if (d.type === "lantern_post") {
      c.fillStyle = "#475569";
      c.fillRect(x - 3, y - h * 0.88, 6, h * 0.88);
      c.fillRect(x - 3, y - h * 0.88, 16, 4);
      c.fillStyle = "#fbbf24";
      c.beginPath(); c.arc(x + 11, y - h * 0.78, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(251, 191, 36, 0.2)";
      c.beginPath(); c.arc(x + 11, y - h * 0.78, 18, 0, Math.PI * 2); c.fill();
    } else if (d.type === "broken_pillar" || d.type === "charred_pillar") {
      c.fillStyle = d.type === "charred_pillar" ? "#292524" : "#64748b";
      c.beginPath();
      c.moveTo(x - w * 0.28, y);
      c.lineTo(x - w * 0.28, y - h * 0.82);
      c.lineTo(x - w * 0.05, y - h * 0.68);
      c.lineTo(x + w * 0.14, y - h * 0.92);
      c.lineTo(x + w * 0.28, y - h * 0.74);
      c.lineTo(x + w * 0.28, y);
      c.closePath();
      c.fill();
    } else if (d.type === "ice_crystal") {
      c.fillStyle = "rgba(125, 211, 252, 0.78)";
      c.beginPath();
      c.moveTo(x - w * 0.28, y); c.lineTo(x - w * 0.14, y - h * 0.68); c.lineTo(x, y);
      c.moveTo(x - w * 0.12, y); c.lineTo(x + w * 0.04, y - h * 0.95); c.lineTo(x + w * 0.22, y);
      c.moveTo(x + w * 0.1, y); c.lineTo(x + w * 0.3, y - h * 0.55); c.lineTo(x + w * 0.38, y);
      c.fill();
    } else if (d.type === "antenna") {
      c.strokeStyle = "#94a3b8";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(x - 10, y); c.lineTo(x, y - h * 0.9); c.lineTo(x + 10, y);
      c.moveTo(x - 6, y - h * 0.35); c.lineTo(x + 6, y - h * 0.35);
      c.stroke();
      c.fillStyle = "#ef4444";
      c.beginPath(); c.arc(x, y - h * 0.92, 4, 0, Math.PI * 2); c.fill();
    } else if (d.type === "grass_tuft") {
      c.strokeStyle = "#4ade80";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(x - 10, y); c.lineTo(x - 14, y - 16);
      c.moveTo(x, y); c.lineTo(x, y - 20);
      c.moveTo(x + 10, y); c.lineTo(x + 14, y - 15);
      c.stroke();
    }
    c.restore();
  }

  // ── RENDER ──
  function drawEditor(targetCtx, targetW, targetH, fitAll) {
    if (!mapData) return;
    const c = targetCtx;
    const colors = THEME_BG[mapData.theme] || THEME_BG.nature;
    const bgG = c.createLinearGradient(0, 0, 0, targetH);
    bgG.addColorStop(0, colors[0]);
    bgG.addColorStop(1, colors[1]);
    c.fillStyle = bgG;
    c.fillRect(0, 0, targetW, targetH);

    c.save();
    if (fitAll) {
      const sc = Math.min((targetW - 40) / mapData.width, (targetH - 40) / mapData.height);
      c.translate(targetW * 0.5, targetH * 0.5);
      c.scale(sc, sc);
      c.translate(-mapData.width * 0.5, -mapData.height * 0.5);
    } else {
      c.translate(targetW * 0.5, targetH * 0.5);
      c.scale(zoom, zoom);
      c.translate(-camX, -camY);
    }

    // Arena boundary
    c.strokeStyle = "rgba(56, 189, 248, 0.35)";
    c.lineWidth = 2 / (fitAll ? 1 : zoom);
    c.strokeRect(0, 0, mapData.width, mapData.height);

    // Real Grid (supports 8px, 16px, 20px, 32px, 64px!)
    if (!fitAll && showGrid) {
      const step = Math.max(4, gridSize);
      const pxStep = step * zoom;
      if (pxStep >= 5) {
        c.strokeStyle = "rgba(148, 163, 184, 0.065)";
        c.lineWidth = 1 / zoom;
        c.beginPath();
        for (let x = 0; x <= mapData.width; x += step) { c.moveTo(x, 0); c.lineTo(x, mapData.height); }
        for (let y = 0; y <= mapData.height; y += step) { c.moveTo(0, y); c.lineTo(mapData.width, y); }
        c.stroke();
      }
      const major = step * 4;
      c.strokeStyle = "rgba(148, 163, 184, 0.14)";
      c.lineWidth = 1 / zoom;
      c.beginPath();
      for (let x = 0; x <= mapData.width; x += major) { c.moveTo(x, 0); c.lineTo(x, mapData.height); }
      for (let y = 0; y <= mapData.height; y += major) { c.moveTo(0, y); c.lineTo(mapData.width, y); }
      c.stroke();
    }

    // Mirror center line
    if (!fitAll && mirrorMode) {
      c.save();
      c.strokeStyle = "rgba(245, 158, 11, 0.65)";
      c.setLineDash([8 / zoom, 6 / zoom]);
      c.lineWidth = 2 / zoom;
      c.beginPath();
      c.moveTo(mapData.width * 0.5, 0);
      c.lineTo(mapData.width * 0.5, mapData.height);
      c.stroke();
      c.restore();
    }

    // Hazard preview tint
    if (mapData.hazard === "lava" || mapData.hazard === "poison_rise") {
      c.fillStyle = mapData.hazard === "lava" ? "rgba(239, 68, 68, 0.22)" : "rgba(34, 197, 94, 0.2)";
      c.fillRect(0, mapData.height - 64, mapData.width, 64);
    }
    if (mapData.hazard === "saws") {
      c.fillStyle = "rgba(239, 68, 68, 0.16)";
      c.fillRect(0, 0, 50, mapData.height);
      c.fillRect(mapData.width - 50, 0, 50, mapData.height);
    }

    // Stylized Decors
    for (const d of mapData.decors) drawStylizedDecor(c, d);

    // Platforms
    for (const p of mapData.platforms) {
      const pt = p.type || "solid";
      const col = PLAT_COLORS[pt] || PLAT_COLORS.solid;
      c.save();
      if (pt === "bumper") {
        const r = p.r || Math.min(p.w, p.h) * 0.5 || 32;
        c.beginPath();
        c.arc(p.x + r, p.y + r, r, 0, Math.PI * 2);
        c.fillStyle = "rgba(236, 72, 153, 0.32)";
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = col;
        c.stroke();
      } else {
        if (pt === "rotating") {
          c.translate(p.x + p.w * 0.5, p.y + p.h * 0.5);
          c.rotate(fitAll ? 0 : Math.sin(animTime * 0.002) * 0.45);
          c.translate(-(p.x + p.w * 0.5), -(p.y + p.h * 0.5));
        }
        c.fillStyle = pt === "cloud" ? "rgba(226, 232, 240, 0.45)" : pt === "glass" ? "rgba(56, 189, 248, 0.32)" : col;
        c.fillRect(p.x, p.y, p.w, p.h);
        c.strokeStyle = pt === "thin" ? "#94a3b8" : "rgba(255,255,255,0.28)";
        c.lineWidth = 2;
        c.strokeRect(p.x, p.y, p.w, p.h);
        if (pt === "conveyor") {
          const spd = p.beltSpeed ?? 2.8;
          const dir = spd >= 0 ? 1 : -1;
          c.save();
          c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip();
          c.strokeStyle = "rgba(15, 23, 42, 0.55)";
          c.lineWidth = 2;
          const off = fitAll ? 0 : ((animTime * 0.04 * spd) % 24);
          for (let cx2 = p.x - 24 + off; cx2 < p.x + p.w + 24; cx2 += 24) {
            c.beginPath();
            c.moveTo(cx2 - dir * 5, p.y + 4);
            c.lineTo(cx2 + dir * 5, p.y + p.h * 0.5);
            c.lineTo(cx2 - dir * 5, p.y + p.h - 4);
            c.stroke();
          }
          c.restore();
        } else if (pt === "bounce") {
          c.fillStyle = "#052e16";
          c.font = "bold 11px Inter";
          c.textAlign = "center";
          c.fillText("BOUNCE", p.x + p.w * 0.5, p.y + p.h * 0.5 + 4);
        } else if (pt === "moving") {
          c.strokeStyle = "rgba(168, 85, 247, 0.65)";
          c.setLineDash([5, 5]);
          c.beginPath();
          c.moveTo(p.x + p.w * 0.5, p.y + p.h * 0.5);
          c.lineTo(p.x + p.w * 0.5 + (p.moveX || 0), p.y + p.h * 0.5 + (p.moveY || 0));
          c.stroke();
          c.setLineDash([]);
        }
      }
      c.restore();
    }

    // Spikes
    for (const s of mapData.spikes) {
      c.save();
      c.translate(s.x, s.y);
      c.rotate(((s.dir || 0) * Math.PI) / 180);
      const sw = s.w || 90, sh = s.h || 22;
      const count = Math.max(2, Math.round(sw / 18));
      const tw = sw / count;
      c.fillStyle = "#ef4444";
      c.strokeStyle = "#fee2e2";
      c.lineWidth = 1.2;
      for (let i = 0; i < count; i++) {
        const tx = -sw * 0.5 + i * tw;
        c.beginPath();
        c.moveTo(tx, 0);
        c.lineTo(tx + tw * 0.5, -sh);
        c.lineTo(tx + tw, 0);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.restore();
    }

    // Boxes & TNT
    for (const b of mapData.boxes) {
      const isTnt = !!(b.isTNT || b.type === "tnt");
      c.fillStyle = isTnt ? "#dc2626" : "#92400e";
      c.fillRect(b.x, b.y, 46, 46);
      c.strokeStyle = isTnt ? "#fca5a5" : "#d97706";
      c.lineWidth = 2;
      c.strokeRect(b.x, b.y, 46, 46);
      c.fillStyle = "#fff";
      c.font = "bold 10px Orbitron";
      c.textAlign = "center";
      c.fillText(isTnt ? "TNT" : "BOX", b.x + 23, b.y + 27);
    }

    // Fixed Weapons
    for (const w of mapData.fixedWeapons) {
      c.fillStyle = "rgba(245, 158, 11, 0.22)";
      c.strokeStyle = "#f59e0b";
      c.lineWidth = 1.8;
      c.fillRect(w.x - 24, w.y - 11, 48, 22);
      c.strokeRect(w.x - 24, w.y - 11, 48, 22);
      c.fillStyle = "#fef3c7";
      c.font = "bold 9.5px monospace";
      c.textAlign = "center";
      c.fillText(w.type.slice(0, 8).toUpperCase(), w.x, w.y + 3);
    }

    // Capsules
    for (const cap of mapData.capsules) {
      c.beginPath();
      c.arc(cap.x, cap.y, 14, 0, Math.PI * 2);
      c.fillStyle = "rgba(34, 197, 94, 0.26)";
      c.fill();
      c.strokeStyle = "#4ade80";
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = "#dcfce7";
      c.font = "bold 9px Inter";
      c.textAlign = "center";
      c.fillText("BUFF", cap.x, cap.y + 3);
    }

    // Spawns
    const drawSpawn = (pt, col, label) => {
      c.beginPath();
      c.arc(pt.x, pt.y, 15, 0, Math.PI * 2);
      c.fillStyle = col;
      c.fill();
      c.strokeStyle = "#fff";
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = "#fff";
      c.font = "bold 10px Orbitron";
      c.textAlign = "center";
      c.fillText(label, pt.x, pt.y + 4);
    };
    if (mapData.mode === "team") {
      mapData.redSpawns.forEach((s, i) => drawSpawn(s, "rgba(239, 68, 68, 0.88)", "R" + (i + 1)));
      mapData.blueSpawns.forEach((s, i) => drawSpawn(s, "rgba(59, 130, 246, 0.88)", "B" + (i + 1)));
    } else {
      mapData.spawnPoints.forEach((s, i) => drawSpawn(s, "rgba(56, 189, 248, 0.85)", "P" + (i + 1)));
    }

    // Create draft
    if (!fitAll && createDraft) {
      c.strokeStyle = "#38bdf8";
      c.lineWidth = 2 / zoom;
      c.setLineDash([6 / zoom, 4 / zoom]);
      c.strokeRect(createDraft.x, createDraft.y, createDraft.w, createDraft.h);
      c.setLineDash([]);
    }

    // Marquee selection box
    if (!fitAll && marqueeRect) {
      c.fillStyle = "rgba(56, 189, 248, 0.14)";
      c.strokeStyle = "#38bdf8";
      c.lineWidth = 1.5 / zoom;
      c.fillRect(marqueeRect.x, marqueeRect.y, marqueeRect.w, marqueeRect.h);
      c.strokeRect(marqueeRect.x, marqueeRect.y, marqueeRect.w, marqueeRect.h);
    }

    // Multi-selection highlight & resize handles
    if (!fitAll && selection.length > 0) {
      for (const s of selection) {
        const b = getItemBounds(s.kind, s.item);
        c.strokeStyle = "#38bdf8";
        c.lineWidth = 2 / zoom;
        c.strokeRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6);
        if (selection.length === 1 && s.kind === "platform") {
          const hs = 7 / zoom;
          c.fillStyle = "#f8fafc";
          [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].forEach(([hx, hy]) => {
            c.fillRect(hx - hs * 0.5, hy - hs * 0.5, hs, hs);
          });
        }
      }
    }

    c.restore();
  }

  function loop(ts) {
    if (!isOpen) return;
    animTime = ts;
    if (canvas && ctx) {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      drawEditor(ctx, rect.width, rect.height, false);
      ctx.restore();
    }
    rafId = requestAnimationFrame(loop);
  }

  function captureThumbnailDataUrl() {
    const off = document.createElement("canvas");
    off.width = 800;
    off.height = 400;
    drawEditor(off.getContext("2d"), 800, 400, true);
    return off.toDataURL("image/png");
  }

  // ── MOUSE & KEYBOARD ──
  function onMouseDown(e) {
    if (!isOpen || !mapData) return;
    hideContextMenu();
    const w = screenToWorld(e.clientX, e.clientY);
    dragStartWorld = w;
    dragStartScreen = { x: e.clientX, y: e.clientY };
    dragMoved = false;

    if (e.button === 1 || e.button === 2 || spacePan) {
      dragMode = "pan";
      dragOrig = { camX, camY, button: e.button };
      return;
    }
    if (currentTool === "eraser") {
      dragMode = "erase";
      const h = hitTest(w.x, w.y);
      if (h) { selection = [h]; deleteSelection(); }
      return;
    }
    if (currentTool === "select") {
      const corner = hitResizeHandle(w.x, w.y);
      if (corner) {
        dragMode = "resize";
        resizeCorner = corner;
        const item = selection[0].item;
        const twinRef = mirrorMode ? findMirrorTwin("platform", item) : null;
        const twin = twinRef ? twinRef.item : null;
        dragOrig = { item: { ...item }, twin, twinOrig: twin ? { ...twin } : null };
        return;
      }
      const h = hitTest(w.x, w.y);
      if (h) {
        if (e.shiftKey) {
          if (isSelected(h.kind, h.item)) selection = selection.filter((s) => !(s.kind === h.kind && s.item === h.item));
          else selection.push(h);
        } else if (!isSelected(h.kind, h.item)) {
          selection = [h];
        }
        renderInspector();
        updateBadges();
        dragMode = "move";
        const moveEntries = selection.map((s) => {
          const twinRef = mirrorMode ? findMirrorTwin(s.kind, s.item) : null;
          // Don't double-move if twin is already in selection
          const safeTwin = twinRef && !isSelected(twinRef.kind, twinRef.item) ? twinRef : null;
          return { kind: s.kind, item: s.item, ox: s.item.x, oy: s.item.y, twin: safeTwin ? safeTwin.item : null, twinKind: safeTwin ? safeTwin.kind : null };
        });
        dragOrig = { entries: moveEntries };
      } else {
        if (!e.shiftKey) selection = [];
        renderInspector();
        updateBadges();
        dragMode = "marquee";
        marqueeRect = { x: w.x, y: w.y, w: 0, h: 0 };
      }
      return;
    }
    if (currentTool.startsWith("plat_")) {
      dragMode = "create";
      const sx = snap(w.x), sy = snap(w.y);
      createDraft = { x: sx, y: sy, w: 0, h: 0, platType: currentTool.slice(5) };
      return;
    }
    const sx = snap(w.x), sy = snap(w.y);
    let added = false;
    if (currentTool === "spawn_ffa") added = addWithMirror("spawn_ffa", { x: sx, y: sy });
    else if (currentTool === "spawn_red") added = addWithMirror("spawn_red", { x: sx, y: sy });
    else if (currentTool === "spawn_blue") added = addWithMirror("spawn_blue", { x: sx, y: sy });
    else if (currentTool === "spikes") added = addWithMirror("spike", { x: sx, y: sy, w: 90, h: 22, dir: spikeDir });
    else if (currentTool === "box") added = addWithMirror("box", { x: sx - 23, y: sy - 23 });
    else if (currentTool === "tnt") added = addWithMirror("box", { x: sx - 23, y: sy - 23, type: "tnt", isTNT: true });
    else if (currentTool === "capsule") added = addWithMirror("capsule", { x: sx, y: sy, type: "random" });
    else if (currentTool === "weapon") added = addWithMirror("weapon", { type: selectedWeapon, x: sx, y: sy });
    else if (currentTool === "decor") added = addWithMirror("decor", { type: selectedDecor, x: sx, y: sy, w: 56, h: 64 });
    if (added) pushHistory();
  }

  function onMouseMove(e) {
    if (!isOpen || !mapData) return;
    const w = screenToWorld(e.clientX, e.clientY);
    const cEl = $("edCoords");
    if (cEl) cEl.textContent = `${Math.round(w.x)}, ${Math.round(w.y)}`;
    if (!dragMode) return;
    if (Math.hypot(e.clientX - dragStartScreen.x, e.clientY - dragStartScreen.y) > 4) dragMoved = true;

    if (dragMode === "pan" && dragOrig) {
      camX = dragOrig.camX - (e.clientX - dragStartScreen.x) / zoom;
      camY = dragOrig.camY - (e.clientY - dragStartScreen.y) / zoom;
      return;
    }
    if (dragMode === "erase") {
      const h = hitTest(w.x, w.y);
      if (h) { selection = [h]; deleteSelection(); }
      return;
    }
    if (dragMode === "move" && dragOrig && dragOrig.entries) {
      const dx = w.x - dragStartWorld.x;
      const dy = w.y - dragStartWorld.y;
      for (const en of dragOrig.entries) {
        en.item.x = snap(en.ox + dx);
        en.item.y = snap(en.oy + dy);
        clampItemToArena(en.kind, en.item);
        if (en.twin) {
          en.twin.x = getMirrorX(en.kind, en.item);
          en.twin.y = en.item.y;
          clampItemToArena(en.twinKind, en.twin);
        }
      }
      return;
    }
    if (dragMode === "resize" && selection.length === 1 && dragOrig) {
      const p = selection[0].item;
      const o = dragOrig.item;
      const dx = snap(w.x - dragStartWorld.x);
      const dy = snap(w.y - dragStartWorld.y);
      if (resizeCorner.includes("e")) p.w = Math.max(24, o.w + dx);
      if (resizeCorner.includes("s")) p.h = Math.max(16, o.h + dy);
      if (resizeCorner.includes("w")) {
        const nw = Math.max(24, o.w - dx);
        p.x = o.x + (o.w - nw);
        p.w = nw;
      }
      if (resizeCorner.includes("n")) {
        const nh = Math.max(16, o.h - dy);
        p.y = o.y + (o.h - nh);
        p.h = nh;
      }
      if (p.type === "bumper") {
        p.r = Math.max(16, Math.round(Math.min(p.w, p.h) * 0.5));
        p.w = p.r * 2; p.h = p.r * 2;
      }
      if (dragOrig.twin) {
        dragOrig.twin.w = p.w;
        dragOrig.twin.h = p.h;
        if (p.type === "bumper") dragOrig.twin.r = p.r;
        dragOrig.twin.x = getMirrorX("platform", p);
        dragOrig.twin.y = p.y;
      }
      return;
    }
    if (dragMode === "marquee" && marqueeRect) {
      marqueeRect.x = Math.min(dragStartWorld.x, w.x);
      marqueeRect.y = Math.min(dragStartWorld.y, w.y);
      marqueeRect.w = Math.abs(w.x - dragStartWorld.x);
      marqueeRect.h = Math.abs(w.y - dragStartWorld.y);
      return;
    }
    if (dragMode === "create" && createDraft) {
      const sx = snap(w.x), sy = snap(w.y);
      createDraft.x = Math.min(snap(dragStartWorld.x), sx);
      createDraft.y = Math.min(snap(dragStartWorld.y), sy);
      createDraft.w = Math.abs(sx - snap(dragStartWorld.x));
      createDraft.h = Math.abs(sy - snap(dragStartWorld.y));
    }
  }

  function onMouseUp(e) {
    if (!isOpen || !mapData) return;
    if (dragMode === "pan" && dragOrig && dragOrig.button === 2 && !dragMoved) {
      const w = screenToWorld(e.clientX, e.clientY);
      showContextMenu(e.clientX, e.clientY, hitTest(w.x, w.y));
    } else if (dragMode === "marquee" && marqueeRect) {
      const r = marqueeRect;
      if (r.w > 4 || r.h > 4) {
        const isTeam = mapData.mode === "team";
        const lists = [
          ["platform", mapData.platforms], ["spike", mapData.spikes], ["box", mapData.boxes],
          ["weapon", mapData.fixedWeapons], ["capsule", mapData.capsules], ["decor", mapData.decors],
          ...(isTeam ? [["spawn_red", mapData.redSpawns], ["spawn_blue", mapData.blueSpawns]] : [["spawn_ffa", mapData.spawnPoints]])
        ];
        for (const [kind, arr] of lists) {
          for (const item of arr) {
            const b = getItemBounds(kind, item);
            if (b.x + b.w >= r.x && b.x <= r.x + r.w && b.y + b.h >= r.y && b.y <= r.y + r.h) {
              if (!isSelected(kind, item)) selection.push({ kind, item });
            }
          }
        }
      }
      marqueeRect = null;
      renderInspector();
      updateBadges();
    } else if (dragMode === "create" && createDraft) {
      const pt = createDraft.platType;
      const w = Math.max(pt === "bumper" ? 64 : 48, createDraft.w || (pt === "bumper" ? 64 : 180));
      const h = Math.max(pt === "thin" || pt === "bounce" ? 18 : 22, createDraft.h || (pt === "bumper" ? 64 : pt === "solid" ? 28 : 20));
      const obj = { x: createDraft.x, y: createDraft.y, w, h };
      if (pt !== "solid") obj.type = pt;
      if (pt === "glass") { obj.breakable = true; obj.hp = 50; }
      if (pt === "moving") { obj.moveX = 160; obj.moveY = 0; obj.speed = 0.025; }
      if (pt === "rotating") { obj.rotSpeed = 0.008; }
      if (pt === "conveyor") { obj.beltSpeed = 2.8; }
      if (pt === "bumper") { obj.r = Math.round(Math.min(w, h) * 0.5); obj.w = obj.r * 2; obj.h = obj.r * 2; obj.power = 18; }
      if (addWithMirror("platform", obj)) {
        selection = [{ kind: "platform", item: obj }];
        pushHistory();
        renderInspector();
      }
      createDraft = null;
    } else if ((dragMode === "move" || dragMode === "resize") && dragMoved) {
      pushHistory();
      renderInspector();
    }
    dragMode = null;
    dragOrig = null;
    resizeCorner = null;
  }

  function onWheel(e) {
    if (!isOpen) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    zoom = Math.max(0.25, Math.min(2.5, zoom * factor));
    updateZoomLabel();
  }

  function onKeyDown(e) {
    if (!isOpen) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.code === "Space") { spacePan = true; e.preventDefault(); return; }
    if (e.key === "Escape") { hideContextMenu(); selection = []; renderInspector(); updateBadges(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") { e.preventDefault(); copySelection(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") { e.preventDefault(); pasteClipboard(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") { e.preventDefault(); duplicateSelection(); return; }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); deleteSelection(); return; }
    if (e.key.toLowerCase() === "v") { setTool("select"); return; }
    if (e.key.toLowerCase() === "e") { setTool("eraser"); return; }
    if (e.key.toLowerCase() === "r") {
      const spikes = selection.filter((s) => s.kind === "spike");
      if (spikes.length) {
        spikes.forEach((s) => {
          s.item.dir = ((s.item.dir || 0) + 90) % 360;
          if (mirrorMode) {
            const tw = findMirrorTwin("spike", s.item);
            if (tw && !isSelected("spike", tw.item)) {
              tw.item.dir = s.item.dir === 90 ? 270 : s.item.dir === 270 ? 90 : s.item.dir;
            }
          }
        });
        pushHistory(); renderInspector();
      } else {
        spikeDir = (spikeDir + 90) % 360;
        toast(`Spike direction: ${spikeDir}°`);
      }
      return;
    }
    if (selection.length && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const step = e.shiftKey ? 1 : (gridSnap ? gridSize : 8);
      const ndx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const ndy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      for (const s of selection) {
        const tw = mirrorMode ? findMirrorTwin(s.kind, s.item) : null;
        s.item.x += ndx;
        s.item.y += ndy;
        clampItemToArena(s.kind, s.item);
        if (tw && !isSelected(tw.kind, tw.item)) {
          tw.item.x = getMirrorX(s.kind, s.item);
          tw.item.y = s.item.y;
          clampItemToArena(tw.kind, tw.item);
        }
      }
      pushHistory();
      renderInspector();
      return;
    }
    const panStep = 64 / zoom;
    if (e.key.toLowerCase() === "a") camX -= panStep;
    if (e.key.toLowerCase() === "d") camX += panStep;
    if (e.key.toLowerCase() === "w") camY -= panStep;
    if (e.key.toLowerCase() === "s") camY += panStep;
  }

  function onKeyUp(e) { if (e.code === "Space") spacePan = false; }

  // ── ACTIONS ──
  function saveCurrentMap() {
    readSettingsToMap();
    const saved = global.CustomMaps.saveMap(mapData);
    if (saved) {
      mapData = JSON.parse(JSON.stringify(saved));
      toast(`Saved "${saved.name}" to My Maps`, "ok");
      if (typeof global.refreshMyMapsDrawer === "function") global.refreshMyMapsDrawer();
    } else {
      toast("Save failed (storage full?)", "err");
    }
  }

  function testCurrentMap() {
    const check = global.CustomMaps.validateMapForPlay(mapData);
    if (!check.ok) { toast(check.errors[0], "err"); return; }
    global.CustomMaps.saveAutosave(mapData);
    closeEditor(false);
    if (typeof global.playCustomMap === "function") {
      global.playCustomMap(mapData, { mode: "training", isEditorTest: true });
    }
  }

  async function openShareModal() {
    try {
      const code = await global.CustomMaps.encodeMapCode(mapData);
      const url = await global.CustomMaps.buildShareUrl(mapData);
      $("edShareCodeText").value = code;
      $("edShareUrlText").value = url;
      $("edShareModal").classList.remove("hidden");
    } catch (err) {
      toast("Could not encode map: " + err.message, "err");
    }
  }

  const SUBMITTED_KEY = "ss_submitted_maps_v1";
  function loadSubmittedStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(SUBMITTED_KEY) || "{}");
      return {
        ids: Array.isArray(raw.ids) ? raw.ids : [],
        hashes: Array.isArray(raw.hashes) ? raw.hashes : []
      };
    } catch { return { ids: [], hashes: [] }; }
  }
  function markMapSubmitted(id, hash) {
    const store = loadSubmittedStore();
    if (id && !store.ids.includes(id)) store.ids.push(id);
    if (hash && !store.hashes.includes(hash)) store.hashes.push(hash);
    if (store.ids.length > 200) store.ids.splice(0, store.ids.length - 200);
    if (store.hashes.length > 200) store.hashes.splice(0, store.hashes.length - 200);
    try { localStorage.setItem(SUBMITTED_KEY, JSON.stringify(store)); } catch {}
  }
  async function isMapAlreadySubmitted(map) {
    const store = loadSubmittedStore();
    if (map && map.id && store.ids.includes(map.id)) return true;
    if (global.CustomMaps && typeof global.CustomMaps.getMapFingerprint === "function") {
      const h = await global.CustomMaps.getMapFingerprint(map);
      if (h && store.hashes.includes(h)) return true;
    }
    return false;
  }

  async function openSubmitModal() {
    const check = global.CustomMaps.validateMapForPlay(mapData);
    if (!check.ok) { toast(check.errors[0], "err"); return; }
    if (await isMapAlreadySubmitted(mapData)) {
      toast("This map has already been submitted!", "err");
      return;
    }
    const creatorInp = $("edSubmitCreator");
    if (creatorInp && !creatorInp.value) {
      const pn = document.getElementById("playerNameInput");
      creatorInp.value = (pn && pn.value.trim()) || "Stickman";
    }
    const thumb = captureThumbnailDataUrl();
    const img = $("edSubmitThumb");
    if (img) img.src = thumb;
    $("edSubmitModal").dataset.thumb = thumb;
    $("edSubmitModal").classList.remove("hidden");
  }

  async function submitMapToDiscord() {
    const btn = $("edSubmitSendBtn");
    if (!btn) return;
    if (await isMapAlreadySubmitted(mapData)) {
      $("edSubmitModal").classList.add("hidden");
      toast("This map has already been submitted!", "err");
      return;
    }
    btn.disabled = true;
    btn.textContent = "Sending...";
    try {
      const creator = ($("edSubmitCreator")?.value || "Anonymous").trim().slice(0, 32);
      const note = ($("edSubmitNote")?.value || "").trim().slice(0, 220);
      const clean = global.CustomMaps.sanitizeMapData(mapData);
      const fingerprint = await global.CustomMaps.getMapFingerprint(clean);
      const shareCode = await global.CustomMaps.encodeMapCode(clean);
      const thumbnailPng = $("edSubmitModal").dataset.thumb || captureThumbnailDataUrl();
      const res = await fetch(SUBMIT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mapData: clean, creator, note, shareCode, thumbnailPng })
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 409) {
        markMapSubmitted(clean.id, fingerprint);
        $("edSubmitModal").classList.add("hidden");
        toast(json.error || "This map has already been submitted!", "err");
        return;
      }
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      markMapSubmitted(clean.id, fingerprint);
      $("edSubmitModal").classList.add("hidden");
      toast("Map submitted to Discord for review!", "ok");
    } catch (err) {
      toast("Submit failed: " + err.message, "err");
    } finally {
      btn.disabled = false;
      btn.textContent = "Send Request";
    }
  }

  function initDom() {
    if (initialized) return;
    initialized = true;
    overlay = $("map-editor-overlay");
    canvas = $("edCanvas");
    ctxMenu = $("edCtxMenu");
    if (!overlay || !canvas) return;
    ctx = canvas.getContext("2d");

    const themeSel = $("edMapTheme");
    if (themeSel && global.CustomMaps) {
      themeSel.innerHTML = global.CustomMaps.VALID_THEMES.map((t) => `<option value="${t}">${t.replace(/_/g, " ").toUpperCase()}</option>`).join("");
    }
    const wepSel = $("edWeaponSelect");
    const defWepSel = $("edMapDefaultWep");
    if (global.CustomMaps) {
      const wOpts = global.CustomMaps.VALID_WEAPONS.map((w) => `<option value="${w}">${w.replace(/_/g, " ").toUpperCase()}</option>`).join("");
      if (wepSel) {
        wepSel.innerHTML = wOpts;
        wepSel.value = selectedWeapon;
        wepSel.addEventListener("change", () => { selectedWeapon = wepSel.value; setTool("weapon"); });
      }
      if (defWepSel) defWepSel.innerHTML = `<option value="none">NONE</option>` + wOpts;
    }
    const decSel = $("edDecorSelect");
    if (decSel && global.CustomMaps) {
      decSel.innerHTML = global.CustomMaps.VALID_DECORS.map((d) => `<option value="${d}">${d.replace(/_/g, " ").toUpperCase()}</option>`).join("");
      decSel.value = selectedDecor;
      decSel.addEventListener("change", () => { selectedDecor = decSel.value; setTool("decor"); });
    }

    overlay.querySelectorAll(".ed-tool[data-tool]").forEach((btn) => {
      btn.addEventListener("click", () => setTool(btn.dataset.tool));
    });

    ["edMapName", "edMapTheme", "edMapMode", "edMapHazard", "edMapMutator", "edMapDefaultWep", "edMapGravity", "edMapW", "edMapH", "edNoDrops", "edNoDespawn"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("change", readSettingsToMap);
    });
    const snapChk = $("edGridSnap");
    if (snapChk) snapChk.addEventListener("change", () => { gridSnap = snapChk.checked; });
    const snapSz = $("edGridSize");
    if (snapSz) snapSz.addEventListener("change", () => { gridSize = parseInt(snapSz.value, 10) || 16; });
    const showG = $("edShowGrid");
    if (showG) showG.addEventListener("change", () => { showGrid = showG.checked; });
    const mirChk = $("edMirrorMode");
    if (mirChk) mirChk.addEventListener("change", () => setMirrorMode(mirChk.checked));
    const mirTop = $("edBtnMirrorTop");
    if (mirTop) mirTop.addEventListener("click", () => setMirrorMode(!mirrorMode));

    $("edBtnBack").onclick = () => closeEditor(true);
    $("edBtnUndo").onclick = undo;
    $("edBtnRedo").onclick = redo;
    $("edBtnFit").onclick = fitView;
    $("edBtnTest").onclick = testCurrentMap;
    $("edBtnSave").onclick = saveCurrentMap;
    $("edBtnShare").onclick = openShareModal;
    $("edBtnSubmit").onclick = openSubmitModal;
    $("edBtnExportJson").onclick = () => global.CustomMaps.downloadMapJson(mapData);
    $("edBtnImportJson").onclick = () => $("edJsonFileInput")?.click();
    $("edJsonFileInput")?.addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = global.CustomMaps.sanitizeMapData(JSON.parse(String(reader.result || "")));
          if (!parsed) throw new Error("Invalid map JSON");
          mapData = parsed;
          selection = [];
          history = [];
          histIdx = -1;
          syncSettingsFromMap();
          pushHistory();
          renderInspector();
          fitView();
          toast(`Loaded "${parsed.name}"`, "ok");
        } catch {
          toast("Invalid JSON file", "err");
        }
      };
      reader.readAsText(file);
      ev.target.value = "";
    });
    $("edBtnClear").onclick = () => {
      if (!confirm("Reset this map to an empty template?")) return;
      mapData = global.CustomMaps.createEmptyMap({ isTeam: mapData.mode === "team", name: mapData.name });
      selection = [];
      syncSettingsFromMap();
      pushHistory();
      renderInspector();
    };

    $("edShareCloseBtn").onclick = () => $("edShareModal").classList.add("hidden");
    $("edCopyUrlBtn").onclick = () => { navigator.clipboard?.writeText($("edShareUrlText").value); toast("Share link copied!", "ok"); };
    $("edCopyCodeBtn").onclick = () => { navigator.clipboard?.writeText($("edShareCodeText").value); toast("Map code copied!", "ok"); };
    $("edSubmitCancelBtn").onclick = () => $("edSubmitModal").classList.add("hidden");
    $("edSubmitSendBtn").onclick = submitMapToDiscord;

    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousedown", (e) => {
      if (ctxMenu && !ctxMenu.classList.contains("hidden") && !ctxMenu.contains(e.target)) hideContextMenu();
    });
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
  }

  function openEditor(mapOrNull, resumeCurrent = false) {
    initDom();
    if (!overlay) return;
    // Completely kill the menu demo worker so zero battle SFX/announcer plays inside the editor!
    if (typeof global._stopMenuDemo === "function") global._stopMenuDemo(true);
    if (typeof global.closeLobbyDrawer === "function") global.closeLobbyDrawer();

    if (!resumeCurrent || !mapData) {
      if (mapOrNull) {
        mapData = JSON.parse(JSON.stringify(global.CustomMaps.sanitizeMapData(mapOrNull)));
      } else {
        mapData = global.CustomMaps.createEmptyMap({});
      }
      history = [];
      histIdx = -1;
      selection = [];
      syncSettingsFromMap();
      pushHistory();
      renderInspector();
    }

    isOpen = true;
    overlay.classList.remove("hidden");
    if (!resumeCurrent) setTimeout(fitView, 20);
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function closeEditor(restartMenuDemo = true) {
    isOpen = false;
    hideContextMenu();
    cancelAnimationFrame(rafId);
    if (overlay) overlay.classList.add("hidden");
    if (restartMenuDemo && typeof global._scheduleMenuDemo === "function") {
      global._scheduleMenuDemo(100);
    }
  }

  global.openMapEditor = openEditor;
  global.closeMapEditor = closeEditor;
})(typeof window !== "undefined" ? window : globalThis);
