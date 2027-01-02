let socket;
const playerAnimationStates = /* @__PURE__ */ new Map();
setInterval(() => {
  const now = Date.now();
  for (const [id, state] of playerAnimationStates) {
    if (now - (state.lastTime || 0) > 1e4) {
      playerAnimationStates.delete(id);
    }
  }
}, 5e3);
if (typeof window.Net !== "undefined") {
  socket = window.Net.connect({
    transports: ["polling", "websocket"],
    reconnectionAttempts: 5,
    timeout: 1e4
  });
} else if (typeof io !== "undefined") {
  socket = io({
    transports: ["polling", "websocket"],
    reconnectionAttempts: 5,
    timeout: 1e4
  });
} else {
  console.error("Network transport could not be loaded!");
  socket = { on: () => {
  }, once: () => {
  }, emit: () => {
  }, connected: false };
}
document.addEventListener("DOMContentLoaded", () => {
  const csLabel = document.getElementById("cs-current-label");
  try {
    if (csLabel && typeof CHARACTER_DATA !== "undefined") {
      const savedPerk = localStorage.getItem("stickfight_perk") || "none";
      const charData = CHARACTER_DATA[savedPerk] || CHARACTER_DATA.none;
      if (charData) csLabel.textContent = charData.name;
    }
  } catch (e) {
  }
});
let authUser = null;
const canvas = document.getElementById("gameCanvas");
let ctx = canvas.getContext("2d");
const lobby = document.getElementById("lobby");
const gameContainer = document.getElementById("game-container");
const announcement = document.getElementById("announcement");
const roomErrorDiv = document.getElementById("room-error");
const chatContainer = document.getElementById("chat-container");
const chatHint = document.getElementById("chat-hint");
const chatInputWrapper = document.getElementById("chat-input-wrapper");
const chatInput = document.getElementById("chatInput");
if (chatHint) {
  chatHint.addEventListener("click", () => {
    if (lobby && !lobby.classList.contains("hidden")) return;
    if (!isTyping && chatInputWrapper && chatContainer && chatInput) {
      chatInputWrapper.style.display = "block";
      chatContainer.classList.add("chat-active");
      if (chatMessagesDiv) chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
      chatInput.focus();
      isTyping = true;
      keys = {};
      markInputDirty();
    }
  });
}
const chatMessagesDiv = document.getElementById("chat-messages");
const emoteMenu = document.getElementById("emote-menu");
let emoteMenuOpen = false;
const _blockGameContextMenu = (e) => {
  const tag = e.target && e.target.tagName || "";
  if ((tag === "INPUT" && e.target.type !== "range") || tag === "TEXTAREA") return;
  e.preventDefault();
  e.stopPropagation();
  return false;
};
document.addEventListener("contextmenu", _blockGameContextMenu, true);
window.addEventListener("contextmenu", _blockGameContextMenu, true);
if (canvas) {
  canvas.oncontextmenu = (e) => {
    e.preventDefault();
    return false;
  };
  canvas.addEventListener("auxclick", (e) => {
    if (e.button === 2) e.preventDefault();
  }, true);
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Tab" && lobby && lobby.classList.contains("hidden") && !isTyping) {
    _tabScoreboardOpen = true;
    e.preventDefault();
    return;
  }
  const inLobby = lobby && !lobby.classList.contains("hidden");
  const tag = e.target && e.target.tagName || "";
  if (inLobby || tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.ctrlKey || e.metaKey) {
    const code = e.code || "";
    if (code === "KeyW" || code === "KeyS" || code === "KeyD" || code === "KeyP" || code === "KeyA") {
      e.preventDefault();
    }
  }
}, true);
window.addEventListener("beforeunload", (e) => {
  const inLobby = lobby && !lobby.classList.contains("hidden");
  if (!inLobby) {
    e.preventDefault();
    e.returnValue = "Maçtan çıkmak istiyor musunuz?";
    return e.returnValue;
  }
});
function _getTauriInvoke() {
  return (typeof window !== "undefined" && window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === "function")
    ? window.__TAURI__.core.invoke
    : null;
}
if (_getTauriInvoke()) {
  document.documentElement.classList.add("tauri-app");
  _getTauriInvoke()("set_cursor_confined", { confined: true }).catch(() => {});
  window._tauriCursorConfined = true;
  let _lastRpcKey = "";
  const _syncDiscordRpc = () => {
    const inv = _getTauriInvoke();
    if (!inv) return;
    let details = "In Main Menu";
    let status = "Idle";
    let imageKey = "logo";
    const inLobby = lobby && !lobby.classList.contains("hidden");
    const rlo = document.getElementById("room-lobby-overlay");
    const inRoomLobby = rlo && !rlo.classList.contains("hidden");
    const gcHidden = !gameContainer || gameContainer.classList.contains("hidden") || gameContainer.style.display === "none";
    if (inLobby) {
      details = "In Main Menu";
      status = "Customizing";
      imageKey = "logo";
    } else if (inRoomLobby) {
      const m = gameState.mode && gameState.mode.type ? gameState.mode.type.toUpperCase() : "TEAM";
      details = `${m} Lobby`;
      status = "Waiting for players";
      imageKey = m === "TEAM" ? "mode_team" : "logo";
    } else if (!gcHidden) {
      const modeType = gameState.mode && gameState.mode.type;
      const aliveCount = gameState.fighters ? gameState.fighters.filter((f) => f && f.id !== "warmup_dummy").length : 0;
      const maxP = window._roomMaxPlayers || 8;
      if (modeType === "training") {
        details = "Training Sandbox";
        status = "Practicing";
        imageKey = "mode_training";
      } else if (gameState.stageId === "warmup_arena" || (gameState.mode && gameState.mode.type === "training")) {
        details = "Warmup Arena";
        status = `${aliveCount}/${maxP} Players`;
        imageKey = "mode_warmup";
      } else if (modeType === "team") {
        const srEl = document.getElementById("score-red");
        const sbEl = document.getElementById("score-blue");
        const sr = srEl ? (parseInt(srEl.textContent, 10) || 0) : 0;
        const sb = sbEl ? (parseInt(sbEl.textContent, 10) || 0) : 0;
        details = "Team Match";
        status = `Red ${sr} - ${sb} Blue`;
        imageKey = "mode_team";
      } else {
        const stName = (gameState.stageId || "Arena").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        details = "FFA Match";
        status = `${stName} (${aliveCount}P)`;
        imageKey = "mode_ffa";
      }
    }
    const key = `${details}|${status}|${imageKey}`;
    if (key === _lastRpcKey) return;
    _lastRpcKey = key;
    inv("set_discord_presence", { details, status, imageKey }).catch(() => {});
  };
  setInterval(_syncDiscordRpc, 4000);
}
function enterGameMode(forceFullscreen = false) {
  const el = document.documentElement;
  document.body.classList.add("in-game");
  if (_getTauriInvoke()) return;
  if (!forceFullscreen) return;
  if (el.requestFullscreen) {
    el.requestFullscreen().catch(() => {});
  } else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
}
function exitGameMode() {
  document.body.classList.remove("in-game");
  if (_getTauriInvoke()) return;
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
}
let myId = null;
const DEFAULT_KEYBINDS = {
  left: ["a", "arrowleft"],
  right: ["d", "arrowright"],
  jump: ["w", " "],
  crouch: ["s", "control"],
  dash: ["shift", ""],
  attack: ["mouse0", ""],
  throw: ["mouse2", "q"],
  emote: ["e", ""],
  fullscreen: ["f", ""]
};
function _cloneDefaultKeybinds() {
  const out = {};
  for (const k of Object.keys(DEFAULT_KEYBINDS)) out[k] = [...DEFAULT_KEYBINDS[k]];
  return out;
}
let _keybinds = _cloneDefaultKeybinds();
try {
  const _savedV2 = JSON.parse(localStorage.getItem("stickstrike_keybinds_v2") || "null");
  if (_savedV2 && typeof _savedV2 === "object") {
    for (const k of Object.keys(DEFAULT_KEYBINDS)) {
      if (Array.isArray(_savedV2[k])) {
        const s0 = typeof _savedV2[k][0] === "string" ? _savedV2[k][0].toLowerCase() : "";
        const s1 = typeof _savedV2[k][1] === "string" ? _savedV2[k][1].toLowerCase() : "";
        if (s0 || s1) _keybinds[k] = [s0 || s1, s0 ? (s1 === s0 ? "" : s1) : ""];
      }
    }
  } else {
    const _savedV1 = JSON.parse(localStorage.getItem("stickstrike_keybinds_v1") || "null");
    if (_savedV1 && typeof _savedV1 === "object") {
      for (const k of Object.keys(DEFAULT_KEYBINDS)) {
        if (typeof _savedV1[k] === "string" && _savedV1[k]) {
          const s0 = _savedV1[k].toLowerCase();
          const def1 = DEFAULT_KEYBINDS[k][1];
          _keybinds[k] = [s0, def1 === s0 ? "" : def1];
        }
      }
    }
  }
} catch {}
function getBindKeys(action) {
  return _keybinds[action] || DEFAULT_KEYBINDS[action] || ["", ""];
}
function getBindKey(action) {
  return getBindKeys(action)[0] || "";
}
function matchesActionKey(action, keyLower) {
  if (!keyLower) return false;
  const pair = getBindKeys(action);
  return pair[0] === keyLower || pair[1] === keyLower;
}
function isActionDown(action) {
  const pair = getBindKeys(action);
  return (pair[0] && !!keys[pair[0]]) || (pair[1] && !!keys[pair[1]]);
}
function formatBindLabel(k) {
  if (!k) return "—";
  const map = {
    mouse0: "L CLICK",
    mouse1: "M CLICK",
    mouse2: "R CLICK",
    " ": "SPACE",
    shift: "SHIFT",
    control: "CTRL",
    alt: "ALT",
    arrowleft: "LEFT",
    arrowright: "RIGHT",
    arrowup: "UP",
    arrowdown: "DOWN"
  };
  return map[k] || String(k || "").toUpperCase();
}
function formatHudAction(action) {
  return formatBindLabel(getBindKey(action));
}
function syncKeybindUI() {
  document.querySelectorAll("#rebindGrid .key-slot[data-bind]").forEach((btn) => {
    const act = btn.dataset.bind;
    const slot = Number(btn.dataset.slot) === 1 ? 1 : 0;
    const val = getBindKeys(act)[slot] || "";
    btn.textContent = formatBindLabel(val);
    btn.classList.toggle("empty", !val);
  });
  const setHud = (id, txt) => {
    const el = document.querySelector(`#hud-controls-card [data-hud-bind="${id}"]`);
    if (el) el.textContent = txt;
  };
  setHud("move", `${formatBindLabel(getBindKey("left"))} / ${formatBindLabel(getBindKey("right"))}`);
  setHud("jump", formatHudAction("jump"));
  setHud("crouch", formatHudAction("crouch"));
  setHud("dash", formatHudAction("dash"));
  setHud("attack", formatHudAction("attack"));
  setHud("throw", formatHudAction("throw"));
  setHud("emote", formatHudAction("emote"));
  setHud("fullscreen", formatHudAction("fullscreen"));
}
window.resetKeybinds = () => {
  _keybinds = _cloneDefaultKeybinds();
  try {
    localStorage.removeItem("stickstrike_keybinds_v2");
    localStorage.removeItem("stickstrike_keybinds_v1");
  } catch {}
  syncKeybindUI();
};
(function initKeybindRebinder() {
  let activeAction = null;
  let activeSlot = 0;
  let activeBtn = null;
  const finish = () => {
    if (activeBtn) activeBtn.classList.remove("listening");
    activeAction = null;
    activeSlot = 0;
    activeBtn = null;
    window._isRebindingKey = false;
    syncKeybindUI();
  };
  const saveKb = () => {
    try { localStorage.setItem("stickstrike_keybinds_v2", JSON.stringify(_keybinds)); } catch {}
  };
  const assign = (keyStr) => {
    if (!activeAction) return;
    const k = keyStr.toLowerCase();
    const pair = [...getBindKeys(activeAction)];
    const other = activeSlot === 0 ? 1 : 0;
    if (pair[other] === k) pair[other] = "";
    pair[activeSlot] = k;
    if (!pair[0] && pair[1]) { pair[0] = pair[1]; pair[1] = ""; }
    _keybinds[activeAction] = pair;
    saveKb();
    finish();
  };
  const clearSlot = () => {
    if (!activeAction) return;
    const pair = [...getBindKeys(activeAction)];
    const other = activeSlot === 0 ? 1 : 0;
    if (pair[other]) {
      pair[activeSlot] = "";
      if (!pair[0] && pair[1]) { pair[0] = pair[1]; pair[1] = ""; }
      _keybinds[activeAction] = pair;
      saveKb();
    }
    finish();
  };
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("#rebindGrid .key-slot[data-bind]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (activeBtn) activeBtn.classList.remove("listening");
    activeAction = btn.dataset.bind;
    activeSlot = Number(btn.dataset.slot) === 1 ? 1 : 0;
    activeBtn = btn;
    window._isRebindingKey = true;
    btn.classList.add("listening");
    btn.classList.remove("empty");
    btn.textContent = "...";
  }, true);
  window.addEventListener("keydown", (e) => {
    if (!activeAction) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") { finish(); return; }
    if (e.key === "Backspace" || e.key === "Delete") { clearSlot(); return; }
    if (e.key === "Tab") return;
    assign(e.key === " " ? " " : e.key.toLowerCase());
  }, true);
  window.addEventListener("mousedown", (e) => {
    if (!activeAction) return;
    if (e.target && e.target.closest("#rebindGrid .key-slot[data-bind]") === activeBtn) return;
    e.preventDefault();
    e.stopPropagation();
    assign("mouse" + e.button);
  }, true);
  window.addEventListener("contextmenu", (e) => {
    if (activeAction) e.preventDefault();
  }, true);
  setTimeout(syncKeybindUI, 0);
})();
let gameState = { fighters: [], projectiles: [], pickups: [], boxes: [], stageId: "forest", stageTheme: "nature", stageHazard: null, platforms: [], hazards: null, countdown: 0 };
let mousePos = { x: 0, y: 0 };
let WORLD_W = 1600;
let WORLD_H = 800;
let camX = VIEW_W / 2;
let camY = VIEW_H / 2;
let mouseScreenX = 0;
let mouseScreenY = 0;
let dpr = 1;
(function initQualityManager() {
  const saved = localStorage.getItem("ss_quality");
  const initial = saved === "low" || saved === "medium" || saved === "high" ? saved : "high";
  try {
    const proto = CanvasRenderingContext2D.prototype;
    const sbDesc = Object.getOwnPropertyDescriptor(proto, "shadowBlur");
    const flDesc = Object.getOwnPropertyDescriptor(proto, "filter");
    if (sbDesc && sbDesc.set && sbDesc.get) {
      Object.defineProperty(ctx, "shadowBlur", {
        configurable: true,
        get() {
          return 0;
        },
        set() {
          sbDesc.set.call(this, 0);
        }
      });
    }
    if (flDesc && flDesc.set && flDesc.get) {
      Object.defineProperty(ctx, "filter", {
        configurable: true,
        get() {
          return "none";
        },
        set() {
          flDesc.set.call(this, "none");
        }
      });
    }
  } catch {
  }
  const _syncParticleScale = () => {
    const fx = window.SS_EFFECTS || "full";
    window.SS_PARTICLE_SCALE = fx === "clean" ? 0 : fx === "reduced" ? 0.35 : 1;
  };
  window.setGameQuality = function(level, isAuto = false, isInit = false) {
    if (level !== "low" && level !== "medium" && level !== "high") return;
    window.SS_QUALITY = level;
    _syncParticleScale();
    window.SS_RENDER_SCALE = level === "low" ? 0.7 : level === "medium" ? 0.85 : 1;
    const nativeDpr = window.devicePixelRatio || 1;
    dpr = level === "low" ? 1 : level === "medium" ? Math.min(nativeDpr, 1.25) : Math.min(nativeDpr, 1.5);
    if (!isAuto && !isInit) {
      try {
        localStorage.setItem("ss_quality", level);
        localStorage.setItem("ss_render_scale", String(window.SS_RENDER_SCALE));
      } catch {
      }
    }
    const sel = document.getElementById("qualitySelect");
    if (sel && sel.value !== level) sel.value = level;
    document.querySelectorAll(".q-seg-btn[data-q]").forEach((b) => {
      b.classList.toggle("active", b.dataset.q === level);
    });
    if (typeof resize === "function") {
      try {
        resize();
      } catch {
      }
    }
    if (isAuto && !window._isMenuDemo) {
      const toast = document.createElement("div");
      toast.textContent = `Low FPS \u2014 quality lowered to ${level === "low" ? "Low" : "Medium"}`;
      toast.style.cssText = "position:fixed;top:14px;right:14px;z-index:99999;background:rgba(15,17,26,0.92);color:#ffd166;border:1px solid rgba(255,209,102,0.4);padding:8px 14px;border-radius:8px;font:600 12px Inter,sans-serif;pointer-events:none;";
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 3500);
    }
  };
  window.setFpsLimit = function(limit) {
    const val = limit === 60 || limit === 120 ? limit : 0;
    window.SS_FPS_LIMIT = val;
    try {
      localStorage.setItem("ss_fps_limit", String(val));
    } catch {
    }
    document.querySelectorAll(".fps-seg-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.fps) === val);
    });
  };
  window.setEffectsLevel = function(lvl) {
    const val = lvl === "reduced" || lvl === "clean" ? lvl : "full";
    window.SS_EFFECTS = val;
    _syncParticleScale();
    try {
      localStorage.setItem("ss_effects", val);
    } catch {
    }
    document.querySelectorAll(".fx-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.fx === val);
    });
    if (val === "clean") {
      try { particles.length = 0; } catch {}
      try { shells.length = 0; } catch {}
      try { prevParticles.length = 0; } catch {}
    }
  };
  window.setParallaxBg = function(enabled) {
    const on = !!enabled;
    window.SS_PARALLAX_BG = on;
    window._bgCacheKey = "";
    try { localStorage.setItem("ss_parallax_bg", on ? "1" : "0"); } catch {}
    document.querySelectorAll(".pbg-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.pbg === (on ? "on" : "off"));
    });
  };
  window.setShowAuras = function(enabled) {
    const on = !!enabled;
    window.SS_SHOW_AURAS = on;
    try { localStorage.setItem("ss_show_auras", on ? "1" : "0"); } catch {}
    document.querySelectorAll(".aura-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.showAura === (on ? "on" : "off"));
    });
  };
  window.setShowDebris = function(enabled) {
    const on = !!enabled;
    window.SS_SHOW_DEBRIS = on;
    try { localStorage.setItem("ss_show_debris", on ? "1" : "0"); } catch {}
    if (!on) { try { debris.length = 0; } catch {} }
    document.querySelectorAll(".debris-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.debris === (on ? "on" : "off"));
    });
  };
  window.setGlowFx = function(enabled) {
    const on = !!enabled;
    window.SS_GLOW_FX = on;
    try { localStorage.setItem("ss_glow_fx", on ? "1" : "0"); } catch {}
    document.querySelectorAll(".glow-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.glow === (on ? "on" : "off"));
    });
  };
  window.setSpatialAudio = function(enabled) {
    const on = !!enabled;
    window.SS_SPATIAL_AUDIO = on;
    try { localStorage.setItem("ss_spatial_audio", on ? "1" : "0"); } catch {}
    document.querySelectorAll(".spatial-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.spatial === (on ? "on" : "off"));
    });
  };
  const savedFps = Number(localStorage.getItem("ss_fps_limit"));
  window.setFpsLimit(savedFps === 60 || savedFps === 120 ? savedFps : 0);
  const savedFx = localStorage.getItem("ss_effects");
  window.setEffectsLevel(savedFx === "reduced" || savedFx === "clean" ? savedFx : "full");
  window.setParallaxBg(localStorage.getItem("ss_parallax_bg") !== "0");
  window.setShowAuras(localStorage.getItem("ss_show_auras") !== "0");
  window.setShowDebris(localStorage.getItem("ss_show_debris") !== "0");
  window.setGlowFx(localStorage.getItem("ss_glow_fx") !== "0");
  window.setSpatialAudio(localStorage.getItem("ss_spatial_audio") !== "0");
  window.setGameQuality(initial, false, !saved);
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".q-seg-btn[data-q]").forEach((b) => {
      b.classList.toggle("active", b.dataset.q === window.SS_QUALITY);
    });
    document.querySelectorAll(".fps-seg-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.fps) === (window.SS_FPS_LIMIT || 0));
    });
    document.querySelectorAll(".pbg-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.pbg === (window.SS_PARALLAX_BG !== false ? "on" : "off"));
    });
    document.querySelectorAll(".aura-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.showAura === (window.SS_SHOW_AURAS !== false ? "on" : "off"));
    });
    document.querySelectorAll(".debris-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.debris === (window.SS_SHOW_DEBRIS !== false ? "on" : "off"));
    });
    document.querySelectorAll(".glow-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.glow === (window.SS_GLOW_FX !== false ? "on" : "off"));
    });
    document.querySelectorAll(".spatial-seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.spatial === (window.SS_SPATIAL_AUDIO !== false ? "on" : "off"));
    });
    const sel = document.getElementById("qualitySelect");
    if (sel) {
      sel.value = window.SS_QUALITY;
      sel.addEventListener("change", () => {
        window.setGameQuality(sel.value, false);
        sel.blur();
        if (typeof canvas !== "undefined" && canvas) canvas.focus();
      });
      sel.addEventListener("keydown", (e) => {
        e.preventDefault();
        sel.blur();
      });
    }
  });
})();
let selectedColor = PLAYER_BODY_COLOR;
let selectedAura = localStorage.getItem("stickfight_aura") || "none";
let selectedHat = localStorage.getItem("stickfight_hat") || "none";
let selectedPerk = localStorage.getItem("stickfight_perk") || "none";
let selectedMode = "ffa";
let particles = [];
let debris = [];
let shells = [];
let shake = 0;
let isTyping = false;
let ghostTrails = [];
let keys = {};
let explosions = [];
let flyingPickups = [];
let prevParticles = [];
let afkInterval = null;
const trainingPanel = document.getElementById("training-panel");
const trainingWeapon = document.getElementById("trainingWeapon");
const trainingPerk = document.getElementById("trainingPerk");
const trainingBuff = document.getElementById("trainingBuff");
const trainingMap = document.getElementById("trainingMap");
const trainingDummy = document.getElementById("trainingDummy");
const trainingDespawnDummy = document.getElementById("trainingDespawnDummy");
const trainingJuggernaut = document.getElementById("trainingJuggernaut");
const trainingSuddenDeath = document.getElementById("trainingSuddenDeath");
const trainingHeal = document.getElementById("trainingHeal");
const trainingInfAmmo = document.getElementById("trainingInfAmmo");
const trainingCollapseBtn = document.getElementById("trainingCollapseBtn");
const loadingOverlay = document.getElementById("loading-overlay");
const loadingText = document.getElementById("loading-text");
const loadingSubtext = document.getElementById("loading-subtext");
const manualEnterBtn = document.getElementById("manual-enter-btn");
let connectionTimer = setTimeout(() => {
  if (loadingOverlay && !loadingOverlay.classList.contains("hidden")) {
    if (manualEnterBtn) manualEnterBtn.style.display = "block";
    if (loadingSubtext) loadingSubtext.textContent = "Server response is slow. You can try to enter manually.";
  }
}, 5e3);
if (manualEnterBtn) {
  manualEnterBtn.addEventListener("click", () => {
    if (loadingOverlay) {
      loadingOverlay.classList.add("hidden");
      loadingOverlay.style.opacity = "0";
      loadingOverlay.style.pointerEvents = "none";
    }
  });
}
socket.on("connect", () => {
  console.log("Sunucuya ba\u015Far\u0131yla ba\u011Flan\u0131ld\u0131! ID:", socket.id);
  clearTimeout(connectionTimer);
  if (loadingOverlay) {
    loadingOverlay.classList.add("hidden");
    loadingOverlay.style.opacity = "0";
    loadingOverlay.style.pointerEvents = "none";
  }
});
socket.on("connect_error", (error) => {
  console.error("Sunucu ba\u011Flant\u0131 hatas\u0131:", error);
  if (loadingOverlay) {
    loadingOverlay.classList.remove("hidden");
    loadingOverlay.style.opacity = "1";
    loadingOverlay.style.pointerEvents = "all";
    if (loadingText) loadingText.textContent = "CONNECTION ERROR";
    if (loadingSubtext) loadingSubtext.textContent = "Error: " + error.message;
    if (manualEnterBtn) manualEnterBtn.style.display = "block";
  }
});
socket.on("disconnect", (reason) => {
  console.log("Sunucudan kopuldu! Sebep:", reason);
  exitGameMode();
  const loadingOverlay2 = document.getElementById("loading-overlay");
  if (loadingOverlay2) {
    loadingOverlay2.classList.remove("hidden");
    loadingOverlay2.style.opacity = "1";
    loadingOverlay2.style.pointerEvents = "all";
    if (loadingText) loadingText.textContent = "CONNECTION LOST";
    if (loadingSubtext) loadingSubtext.textContent = "Reconnecting to server...";
  }
});
let leaveBtn;
function toggleLeaveButton(visible) {
  const btn = document.getElementById("leave-btn");
  if (btn) btn.style.display = visible ? "block" : "none";
}
let _wasPointerLocked = false;
let _intentionalPointerUnlock = false;
let _vCrosshairEl = null;
function _ensureVirtualCrosshairEl() {
  if (_vCrosshairEl) return _vCrosshairEl;
  const img = document.createElement("img");
  img.id = "virtual-crosshair";
  img.alt = "";
  img.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;z-index:999999;display:none;will-change:transform;";
  document.body.appendChild(img);
  _vCrosshairEl = img;
  return img;
}
let _lastVHoverBtn = null;
let _vSelectEl = null;
let _vSelectTarget = null;
let _vDragRange = null;
function _applyVirtualRangePos(rangeEl) {
  if (!rangeEl) return;
  const r = rangeEl.getBoundingClientRect();
  const min = parseFloat(rangeEl.min || "0");
  const max = parseFloat(rangeEl.max || "1");
  const step = parseFloat(rangeEl.step || "0.01");
  const t = Math.max(0, Math.min(1, (mouseScreenX - r.left) / Math.max(1, r.width)));
  const val = Math.round((min + t * (max - min)) / step) * step;
  rangeEl.value = String(Math.max(min, Math.min(max, val)));
  rangeEl.dispatchEvent(new Event("input", { bubbles: true }));
}
window.addEventListener("mouseup", () => {
  if (_vDragRange) {
    _vDragRange.dispatchEvent(new Event("change", { bubbles: true }));
    _vDragRange = null;
    _updateVirtualHover();
  }
});
function closeVirtualSelectMenu() {
  if (_vSelectEl) _vSelectEl.style.display = "none";
  _vSelectTarget = null;
}
function openVirtualSelectMenu(selectEl) {
  if (!selectEl) return;
  if (_vSelectTarget === selectEl && _vSelectEl && _vSelectEl.style.display === "flex") {
    closeVirtualSelectMenu();
    return;
  }
  if (!_vSelectEl) {
    const div = document.createElement("div");
    div.id = "v-select-menu";
    div.className = "custom-scroll";
    document.body.appendChild(div);
    _vSelectEl = div;
  }
  _vSelectTarget = selectEl;
  _vSelectEl.innerHTML = "";
  const opts = Array.from(selectEl.options || []);
  for (let i = 0; i < opts.length; i++) {
    const o = opts[i];
    const b = document.createElement("button");
    b.type = "button";
    b.className = "v-select-opt" + (o.value === selectEl.value ? " active" : "");
    b.textContent = o.textContent || o.value;
    b.dataset.val = o.value;
    b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      selectEl.value = o.value;
      selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      closeVirtualSelectMenu();
      const sw = document.getElementById("settings-wrapper");
      if (sw) {
        sw.classList.remove("pinned");
        sw.classList.remove("v-hover");
      }
    });
    _vSelectEl.appendChild(b);
  }
  const r = selectEl.getBoundingClientRect();
  _vSelectEl.style.minWidth = Math.max(140, Math.round(r.width)) + "px";
  _vSelectEl.style.display = "flex";
  const mh = Math.min(260, _vSelectEl.scrollHeight + 10);
  const mw = Math.max(140, Math.round(r.width));
  let left = Math.round(r.left);
  let top = Math.round(r.bottom + 4);
  if (top + mh > window.innerHeight - 10) top = Math.max(10, Math.round(r.top - mh - 4));
  if (left + mw > window.innerWidth - 10) left = Math.max(10, window.innerWidth - mw - 10);
  _vSelectEl.style.left = left + "px";
  _vSelectEl.style.top = top + "px";
  _vSelectEl.scrollTop = 0;
}
function _clearVirtualHover() {
  const ql = document.getElementById("quick-leave-btn");
  if (ql) ql.classList.remove("v-hover");
  const sw = document.getElementById("settings-wrapper");
  if (sw) {
    sw.classList.remove("v-hover");
    sw.classList.remove("pinned");
  }
  closeVirtualSelectMenu();
  _vDragRange = null;
  if (_lastVHoverBtn) {
    _lastVHoverBtn.classList.remove("v-hover");
    _lastVHoverBtn = null;
  }
}
let _lastVHoverAt = 0;
function _updateVirtualHover() {
  if (document.pointerLockElement !== canvas) {
    _clearVirtualHover();
    return;
  }
  const nowMs = performance.now();
  if (nowMs - _lastVHoverAt < 80) return;
  _lastVHoverAt = nowMs;
  const inCornerHud = mouseScreenY < 95 || mouseScreenY > (window.innerHeight - 95);
  const hasOverlay = !!(_vSelectEl && _vSelectEl.style.display === "flex") || !!_vDragRange;
  if (!inCornerHud && !hasOverlay) {
    if (_lastVHoverBtn) _clearVirtualHover();
    return;
  }
  const hitEl = document.elementFromPoint(mouseScreenX, mouseScreenY);
  const ql = document.getElementById("quick-leave-btn");
  if (ql) ql.classList.toggle("v-hover", !!(hitEl && hitEl.closest && hitEl.closest("#quick-leave-btn")));
  const sw = document.getElementById("settings-wrapper");
  if (sw) sw.classList.toggle("v-hover", !!(hitEl && hitEl.closest && hitEl.closest("#settings-wrapper")));
  const btn = hitEl && hitEl.closest ? hitEl.closest("button, .ch-shape-btn, .ch-color-btn") : null;
  if (_lastVHoverBtn && _lastVHoverBtn !== btn) _lastVHoverBtn.classList.remove("v-hover");
  if (btn && btn !== ql) {
    btn.classList.add("v-hover");
    _lastVHoverBtn = btn;
  } else {
    _lastVHoverBtn = null;
  }
}
function _updateVirtualCrosshairPos() {
  const el = _vCrosshairEl;
  if (!el) return;
  if (document.pointerLockElement === canvas) {
    const sz = window._virtualCrosshairSize || 28;
    if (window._virtualCrosshairSrc && el.src !== window._virtualCrosshairSrc) el.src = window._virtualCrosshairSrc;
    const szPx = sz + "px";
    if (el.style.width !== szPx) { el.style.width = szPx; el.style.height = szPx; }
    if (el.style.display !== "block") el.style.display = "block";
    el.style.transform = `translate3d(${Math.round(mouseScreenX - sz * 0.5)}px, ${Math.round(mouseScreenY - sz * 0.5)}px, 0)`;
    _updateVirtualHover();
  } else {
    if (el.style.display !== "none") el.style.display = "none";
    if (_lastVHoverBtn) _clearVirtualHover();
  }
}
function isCursorOverGameUI() {
  const el = document.elementFromPoint(mouseScreenX, mouseScreenY);
  if (!el || el === canvas || el.id === "bgCanvas" || el === gameContainer || el === document.body) return false;
  return true;
}
function isInActiveGameplay() {
  if (!gameContainer || gameContainer.classList.contains("hidden") || gameContainer.style.display === "none") return false;
  if (lobby && !lobby.classList.contains("hidden")) return false;
  const rlo = document.getElementById("room-lobby-overlay");
  if (rlo && !rlo.classList.contains("hidden")) return false;
  const lcm = document.getElementById("leave-confirm-modal");
  if (lcm && !lcm.classList.contains("hidden")) return false;
  const chp = document.getElementById("crosshair-panel-overlay");
  if (chp && chp.classList.contains("active")) return false;
  const igs = document.getElementById("ingame-settings-overlay");
  if (igs && igs.classList.contains("open")) return false;
  if (isTyping || emoteMenuOpen) return false;
  return true;
}
window.openInGameSettings = function() {
  const ov = document.getElementById("ingame-settings-overlay");
  const slot = document.getElementById("ingame-settings-slot");
  const panel = document.getElementById("drawer-settings");
  if (!ov || !slot || !panel) return;
  if (panel.parentElement !== slot) {
    slot.appendChild(panel);
  }
  panel.classList.add("open");
  ov.classList.add("open");
  if (document.pointerLockElement) {
    _intentionalPointerUnlock = true;
    try { document.exitPointerLock(); } catch {}
  }
  keys = {};
  markInputDirty();
  _updateVirtualCrosshairPos();
};
window.closeInGameSettings = function() {
  const ov = document.getElementById("ingame-settings-overlay");
  const lobbyDrawer = document.getElementById("lobby-drawer");
  const panel = document.getElementById("drawer-settings");
  if (ov) ov.classList.remove("open");
  if (panel && lobbyDrawer && panel.parentElement !== lobbyDrawer) {
    panel.classList.remove("open");
    lobbyDrawer.appendChild(panel);
  }
  _updateVirtualCrosshairPos();
};
window.toggleInGameSettings = function() {
  const ov = document.getElementById("ingame-settings-overlay");
  if (ov && ov.classList.contains("open")) window.closeInGameSettings();
  else window.openInGameSettings();
};
function isCursorLockEnabled() {
  try {
    const saved = localStorage.getItem("stickstrike_cursor_lock");
    if (saved === "1" || saved === "true") return true;
    if (saved === "0" || saved === "false") return false;
  } catch {}
  return !!_getTauriInvoke(); // Default ON in Tauri desktop, OFF in Web browser
}
function syncCursorLockUI() {
  const on = isCursorLockEnabled();
  document.querySelectorAll(".cl-seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.cl === (on ? "on" : "off"));
  });
}
window.setCursorLock = function(enabled) {
  const on = !!enabled;
  try { localStorage.setItem("stickstrike_cursor_lock", on ? "1" : "0"); } catch {}
  syncCursorLockUI();
  if (!on) {
    const tInv = _getTauriInvoke();
    if (tInv && window._tauriCursorConfined) {
      window._tauriCursorConfined = false;
      tInv("set_cursor_confined", { confined: false }).catch(() => {});
    }
    if (document.pointerLockElement) {
      _intentionalPointerUnlock = true;
      try { document.exitPointerLock(); } catch {}
    }
  }
};
setTimeout(syncCursorLockUI, 0);
function requestGamePointerLock() {
  if (!isCursorLockEnabled()) return;
  const tInv = _getTauriInvoke();
  if (tInv) {
    if (!window._tauriCursorConfined && document.hasFocus()) {
      window._tauriCursorConfined = true;
      tInv("set_cursor_confined", { confined: true }).catch(() => { window._tauriCursorConfined = false; });
    }
    return;
  }
  if (!canvas || !canvas.requestPointerLock || !isInActiveGameplay()) return;
  if (document.pointerLockElement === canvas) return;
  try {
    const p = canvas.requestPointerLock();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch {}
}
function releaseGamePointerLock() {
  if (_getTauriInvoke()) return;
  if (document.pointerLockElement) {
    _intentionalPointerUnlock = true;
    try { document.exitPointerLock(); } catch {}
  }
}
document.addEventListener("pointerlockchange", () => {
  if (document.pointerLockElement === canvas) {
    _wasPointerLocked = true;
    _intentionalPointerUnlock = false;
    _ensureVirtualCrosshairEl();
    _updateVirtualCrosshairPos();
  } else if (_wasPointerLocked) {
    _wasPointerLocked = false;
    _updateVirtualCrosshairPos();
    _intentionalPointerUnlock = false;
  }
});
window.showLeaveModal = () => {
  const modal = document.getElementById("leave-confirm-modal");
  if (modal) modal.classList.remove("hidden");
};
window.hideLeaveModal = () => {
  const modal = document.getElementById("leave-confirm-modal");
  if (modal) modal.classList.add("hidden");
};
function initLeaveButton() {
  const lb = document.getElementById("leave-btn");
  const lobbyLb = document.getElementById("lobby-leave-btn");
  const leaveModal = document.getElementById("leave-confirm-modal");
  const confirmBtns = document.querySelectorAll("#leave-confirm, .btn-confirm-leave");
  const cancelBtns = document.querySelectorAll("#leave-cancel, .btn-cancel-leave");
  if (!leaveModal) {
    console.warn("Leave modal not found in DOM.");
    return;
  }
  const showConfirm2 = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    leaveModal.classList.remove("hidden");
  };
  if (lb && !lb._hasL) {
    lb.addEventListener("click", showConfirm2);
    lb._hasL = true;
    ["mousedown", "mouseup", "click"].forEach((evt) => lb.addEventListener(evt, (e) => e.stopPropagation()));
  }
  if (lobbyLb && !lobbyLb._hasL) {
    lobbyLb.addEventListener("click", showConfirm2);
    lobbyLb._hasL = true;
  }
  window.leaveRoomInstantly = () => {
    const returnToEditor = !!window._isEditorTest;
    window._isEditorTest = false;
    const edBackBtn = document.getElementById("editorTestBackBtn");
    if (edBackBtn) edBackBtn.classList.add("hidden");
    window._joiningRoom = false;
    if (typeof window.closeInGameSettings === "function") window.closeInGameSettings();
    releaseGamePointerLock();
    window.hideLeaveModal();
    try {
      if (socket && typeof socket.leaveSession === "function") socket.leaveSession();
    } catch {
    }
    window.__ssRoomCode = null;
    WORLD_W = 1600;
    WORLD_H = 800;
    camX = 800;
    camY = 400;
    if (typeof snapBuffer !== "undefined") {
      snapBuffer.length = 0;
      snapClockOffset = null;
      snapInterpActive = false;
    }
    if (typeof gameState !== "undefined") {
      gameState.fighters.length = 0;
      gameState.projectiles.length = 0;
      gameState.pickups.length = 0;
      gameState.boxes.length = 0;
      gameState.countdown = -1;
      gameState.mode = null;
    }
    if (trainingPanel) trainingPanel.style.display = "none";
    ["game-container", "hud-room-code", "room-lobby-overlay", "matchOverModal", "team-scoreboard", "dm-respawn-center", "dm-action-bar", "dm-weapon-modal", "dm-results-modal", "hud-weapon-tip"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add("hidden");
        if (id === "game-container") el.style.display = "none";
      }
    });
    if (lobby) lobby.classList.remove("hidden");
    if (typeof exitGameMode === "function") {
      try {
        exitGameMode();
      } catch {
      }
    }
    toggleLeaveButton(false);
    if (returnToEditor && typeof window.openMapEditor === "function") {
      window.openMapEditor(null, true);
    }
  };
  confirmBtns.forEach((btn) => {
    btn.onclick = () => {
      window.leaveRoomInstantly();
    };
  });
  cancelBtns.forEach((btn) => {
    btn.onclick = () => {
      window.hideLeaveModal();
    };
  });
}
document.addEventListener("DOMContentLoaded", initLeaveButton);
setTimeout(initLeaveButton, 1e3);
let errorTimeout = null;
socket.on("kicked", (reason) => {
  window._joiningRoom = false;
  _resetClientMatchState();
  if (typeof window.__ssResetJoinBtn === "function") window.__ssResetJoinBtn();
  if (lobby && lobby.classList.contains("hidden") && typeof window.leaveRoomInstantly === "function") {
    window.leaveRoomInstantly();
  } else if (typeof window._scheduleMenuDemo === "function") {
    window._scheduleMenuDemo(80);
  }
  if (roomErrorDiv) {
    roomErrorDiv.textContent = reason.toUpperCase();
    roomErrorDiv.classList.remove("hidden", "error-fade");
    roomErrorDiv.style.animation = "none";
    roomErrorDiv.offsetHeight;
    roomErrorDiv.style.animation = "";
    if (errorTimeout) clearTimeout(errorTimeout);
    errorTimeout = setTimeout(() => {
      roomErrorDiv.classList.add("error-fade");
      setTimeout(() => {
        roomErrorDiv.classList.add("hidden");
      }, 800);
    }, 3e3);
  }
});
const previewCanvas = document.getElementById("previewCanvas");
const pctx = previewCanvas.getContext("2d");
const darkCanvas = document.createElement("canvas");
const dctx = darkCanvas.getContext("2d");
let _heroXFrac = 0.62;
let _previewMouseX = null;
let _previewMouseY = null;
let _heroFacingLeft = false;
let _heroFaceLerp = 1;
window.addEventListener("mousemove", (e) => {
  _previewMouseX = e.clientX;
  _previewMouseY = e.clientY;
});
let _lastPreviewNow = performance.now();
let _prevFpsNextAt = 0;
let _previewRunning = false;
function startPreviewLoop() {
  if (_previewRunning) return;
  _previewRunning = true;
  requestAnimationFrame(drawPreview);
}
if (lobby && typeof MutationObserver !== "undefined") {
  let _wasLobbyHidden = lobby.classList.contains("hidden");
  new MutationObserver(() => {
    const isHidden = lobby.classList.contains("hidden");
    const becameVisible = _wasLobbyHidden && !isHidden;
    _wasLobbyHidden = isHidden;
    if (becameVisible) {
      startPreviewLoop();
      if (!window._joiningRoom && typeof window._scheduleMenuDemo === "function") window._scheduleMenuDemo(0);
    }
  }).observe(lobby, { attributes: true, attributeFilter: ["class"] });
}
function drawPreview() {
  if (lobby && lobby.classList.contains("hidden")) {
    stopMainMenuAudio();
    _prevFpsNextAt = 0;
    _previewRunning = false;
    return;
  }
  const now = performance.now();
  if (window.SS_FPS_LIMIT > 0) {
    const step = 1000 / window.SS_FPS_LIMIT;
    if (_prevFpsNextAt && now < _prevFpsNextAt - 1) {
      requestAnimationFrame(drawPreview);
      return;
    }
    _prevFpsNextAt = _prevFpsNextAt ? Math.max(now - step, _prevFpsNextAt + step) : now + step;
  } else {
    _prevFpsNextAt = 0;
  }
  const qDpr = window.SS_QUALITY === "low" ? 1 : window.SS_QUALITY === "medium" ? 1.25 : 1.5;
  const pdpr = Math.min(window.devicePixelRatio || 1, qDpr) * (window.SS_RENDER_SCALE || 1);
  const tw = Math.round(1600 * pdpr);
  const th = Math.round(900 * pdpr);
  if (previewCanvas.width !== tw || previewCanvas.height !== th) {
    previewCanvas.width = tw;
    previewCanvas.height = th;
  }
  const prevDt = Math.min(0.05, Math.max(0.001, (now - _lastPreviewNow) / 1000));
  _lastPreviewNow = now;
  const targetFrac = window._lobbyDrawerOpen ? 0.41 : 0.62;
  _heroXFrac += (targetFrac - _heroXFrac) * 0.12;
  const wantHero = !!(window._lobbyDrawerOpen && (window._lobbyDrawerPanel === "fighters" || window._lobbyDrawerPanel === "customize" || window._lobbyDrawerPanel === "play" || window._lobbyDrawerPanel === "join"));
  if (typeof window._heroReveal !== "number") window._heroReveal = wantHero ? 1 : 0;
  window._heroReveal += ((wantHero ? 1 : 0) - window._heroReveal) * (1 - Math.exp(-13 * prevDt));
  if (window._heroReveal < 0.008 && !wantHero) window._heroReveal = 0;
  if (window._heroReveal > 0.995 && wantHero) window._heroReveal = 1;
  const heroEase = 1 - Math.pow(1 - window._heroReveal, 3);

  pctx.clearRect(0, 0, tw, th);
  window.__ssPreviewPainted = true;
  if (heroEase <= 0.01) {
    requestAnimationFrame(drawPreview);
    return;
  }

  const heroScale = 4.25 * pdpr * (0.94 + 0.06 * heroEase);
  const heroX = tw * _heroXFrac;
  const heroY = th * 0.678 - 29 * heroScale + (1 - heroEase) * 20 * pdpr;
  pctx.save();
  const spotG = pctx.createRadialGradient(heroX, heroY - 12 * heroScale, 10 * pdpr, heroX, heroY - 12 * heroScale, 175 * pdpr);
  spotG.addColorStop(0, `rgba(56, 189, 248, ${(0.16 * heroEase).toFixed(3)})`);
  spotG.addColorStop(1, "rgba(0, 0, 0, 0)");
  pctx.fillStyle = spotG;
  pctx.beginPath();
  pctx.arc(heroX, heroY - 12 * heroScale, 175 * pdpr, 0, Math.PI * 2);
  pctx.fill();
  pctx.restore();
  pctx.save();
  pctx.globalAlpha = heroEase;

  const cd = typeof CHARACTER_DATA !== "undefined" ? (CHARACTER_DATA[selectedPerk] || CHARACTER_DATA.none) : null;
  if (cd) {
    const labelY = heroY - 56 * heroScale;
    pctx.save();
    pctx.textAlign = "center";
    pctx.font = `900 ${Math.round(24 * pdpr)}px Orbitron, sans-serif`;
    pctx.fillStyle = "rgba(0,0,0,0.72)";
    pctx.fillText(cd.name, heroX + 2 * pdpr, labelY + 2 * pdpr);
    pctx.fillStyle = "#f8fafc";
    pctx.fillText(cd.name, heroX, labelY);
    pctx.font = `600 ${Math.round(13 * pdpr)}px Inter, sans-serif`;
    pctx.fillStyle = "#7dd3fc";
    pctx.fillText(cd.perk, heroX, labelY + 22 * pdpr);
    pctx.restore();
  }

  pctx.save();
  pctx.translate(heroX, heroY);
  pctx.scale(heroScale, heroScale);
  pctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  pctx.beginPath();
  pctx.ellipse(0, 29, 17, 3.8, 0, 0, Math.PI * 2);
  pctx.fill();
  if (typeof Cosmetics !== "undefined" && window.SS_SHOW_AURAS !== false) {
    if (Cosmetics.drawAuraBack) Cosmetics.drawAuraBack(pctx, selectedAura, now);
    Cosmetics.spawnAuraParticles(0, 0, selectedAura, prevParticles, now);
    for (let i = prevParticles.length - 1; i >= 0; i--) {
      let p = prevParticles[i];
      if (!Cosmetics.updateAndDrawParticle(pctx, p)) {
        prevParticles.splice(i, 1);
      }
    }
  }
  if (selectedAura === "glitch" && Math.floor(now / 70) % 5 === 0) {
    pctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 1.5);
  }
  let previewAngle = 0;
  if (_previewMouseX !== null && _previewMouseY !== null) {
    const rect = previewCanvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const mx = (_previewMouseX - rect.left) / rect.width * tw;
      const my = (_previewMouseY - rect.top) / rect.height * th;
      const dxM = mx - heroX;
      const dyM = my - (heroY - 18 * heroScale);
      if (dxM < -18 * pdpr) _heroFacingLeft = true;
      else if (dxM > 18 * pdpr) _heroFacingLeft = false;
      previewAngle = Math.atan2(dyM, dxM);
    }
  }
  const targetFaceLerp = _heroFacingLeft ? -1 : 1;
  _heroFaceLerp += (targetFaceLerp - _heroFaceLerp) * (1 - Math.exp(-22 * prevDt));
  if (Math.abs(targetFaceLerp - _heroFaceLerp) < 0.01) _heroFaceLerp = targetFaceLerp;
  const absFace = Math.abs(_heroFaceLerp);
  const baseScaleX = _heroFaceLerp >= 0 ? 1 : -1;
  const shoulderTurn = 0.88 + 0.12 * absFace;
  const mockF = {
    color: selectedColor,
    perk: selectedPerk,
    hat: selectedHat,
    anim: "idle",
    grounded: true,
    dx: 0,
    dy: 0,
    _hideWeapon: true,
    _allowHeadTrack: true,
    _lobbyPreview: true,
    _faceShift: -(1 - absFace) * 4.2,
    emote: null,
    angle: previewAngle,
    phantom: 0,
    jg: false,
    id: "preview",
    aura: selectedAura
  };
  pctx.save();
  pctx.scale(baseScaleX * shoulderTurn, 1);
  drawPremiumCharacterBody(pctx, mockF, now, 0, 0, selectedColor);
  pctx.restore();
  if (typeof Cosmetics !== "undefined" && Cosmetics.drawAuraFront) {
    Cosmetics.drawAuraFront(pctx, selectedAura, now);
  }
  pctx.restore();
  pctx.restore();
  window.__ssPreviewPainted = true;
  requestAnimationFrame(drawPreview);
}
startPreviewLoop();
let _menuDemoTimer = null;
let _demoCamSwitchAt = 0;
let _lastDemoKillCamAt = 0;
function _resetClientMatchState() {
  gameState = { fighters: [], projectiles: [], pickups: [], boxes: [], stageId: "", stageTheme: "urban", stageHazard: null, platforms: [], hazards: null, countdown: 0, mode: null, dm: null, decors: [] };
  try { particles.length = 0; } catch {}
  try { debris.length = 0; } catch {}
  try { shells.length = 0; } catch {}
  try { ghostTrails.length = 0; } catch {}
  try { explosions.length = 0; } catch {}
  try { flyingPickups.length = 0; } catch {}
  try { if (typeof killFeed !== "undefined") killFeed.length = 0; } catch {}
  try { if (typeof lbCache !== "undefined") lbCache.length = 0; } catch {}
  try { if (typeof snapBuffer !== "undefined") snapBuffer.length = 0; } catch {}
  try { if (typeof hitPopups !== "undefined") hitPopups.length = 0; } catch {}
  try { if (typeof chatBubbles !== "undefined") chatBubbles.clear(); } catch {}
  try { if (typeof _lightningBolts !== "undefined") _lightningBolts.length = 0; } catch {}
  _finalKillCam = null;
  _localDeathCam = null;
  _specTargetId = null;
  try { if (_multiKillToast && typeof _multiKillToast === "object") _multiKillToast.life = 0; } catch {}
  try { if (_mutatorToast && typeof _mutatorToast === "object") _mutatorToast.life = 0; } catch {}
  shake = 0;
  _sdVisualAlpha = 0;
  _sdVisualInset = 0;
  window._bgCacheKey = "";
  window._lastHudKey = "";
  ["announcement", "ffa-warmup-hud", "team-scoreboard", "dm-action-bar", "dm-respawn-center", "dm-weapon-modal", "dm-results-modal", "hostStartUI"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  });
  if (emoteMenu) emoteMenu.style.display = "none";
  emoteMenuOpen = false;
  if (chatMessagesDiv) chatMessagesDiv.innerHTML = "";
  if (ctx && canvas) {
    try { ctx.clearRect(0, 0, canvas.width, canvas.height); } catch {}
  }
}
window._stopMenuDemo = function (killSession = false) {
  if (_menuDemoTimer) { clearTimeout(_menuDemoTimer); _menuDemoTimer = null; }
  const wasDemo = !!window._isMenuDemo;
  window._isMenuDemo = false;
  document.body.classList.remove("menu-demo-active");
  _resetClientMatchState();
  if (typeof window._stopAnnouncerNow === "function") window._stopAnnouncerNow();
  if (killSession && wasDemo) {
    try {
      if (socket && typeof socket.leaveSession === "function") socket.leaveSession();
    } catch {}
    if (gameContainer) {
      gameContainer.classList.add("hidden");
      gameContainer.style.display = "none";
    }
  }
};
window._scheduleMenuDemo = function (delayMs) {
  if (typeof window === "undefined") return;
  if (_menuDemoTimer) clearTimeout(_menuDemoTimer);
  const wait = typeof delayMs === "number" ? delayMs : 150;
  const launch = () => {
    _menuDemoTimer = null;
    if (!lobby || lobby.classList.contains("hidden") || window._isMenuDemo || window._joiningRoom) return;
    const maps = ["forest_clearing", "snow_fort", "grenade_pit", "laser_lab", "saw_corridor", "desert_canyon", "sword_dojo", "shuriken_rooftops"];
    const mapId = maps[Math.floor(Math.random() * maps.length)];
    window._isMenuDemo = true;
    document.body.classList.add("menu-demo-active");
    socket.emit("joinRoom", {
      roomId: "MENUDEMO",
      asHost: true,
      playerName: "Spectator",
      mode: "ffa",
      mapId,
      isMenuDemo: true
    });
  };
  if (wait <= 0) launch();
  else _menuDemoTimer = setTimeout(launch, wait);
};
window._scheduleMenuDemo(150);
let ping = 0;
let lastPingTime = 0;
let displayPing = 0;
let lastPingUIDraw = 0;
let fps = 0;
let frameCount = 0;
let lastFpsUpdate = performance.now();
const GRAVITY_VAL = 0.7;
let lbCache = [];
let lastLbUpdate = 0;
let _tabScoreboardOpen = false;
let _inputDirty = false;
let _lastInputTime = performance.now();
function markInputDirty() {
  _inputDirty = true;
}
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function isGameAudioMutedByFocus() {
  return typeof document !== "undefined" && (document.hidden || !document.hasFocus());
}
function syncAudioFocusState() {
  if (!audioCtx) return;
  if (isGameAudioMutedByFocus()) {
    if (audioCtx.state === "running") {
      try { audioCtx.suspend(); } catch {}
    }
  } else {
    if (audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch {}
    }
  }
}
if (typeof window !== "undefined") {
  window.addEventListener("blur", syncAudioFocusState);
  window.addEventListener("focus", syncAudioFocusState);
  document.addEventListener("visibilitychange", syncAudioFocusState);
}
const soundBuffers = {};
const BASE_SND = "assets/sounds/";
let _masterRaw = 1;
try {
  const _savedMaster = localStorage.getItem("stickstrike_master_vol");
  if (_savedMaster !== null && !isNaN(parseFloat(_savedMaster))) {
    _masterRaw = Math.max(0, Math.min(1, parseFloat(_savedMaster)));
  }
} catch {}
let masterVolume = _masterRaw;
let globalVolume = 0.09;
let ambientVolume = 0.01;
let _annRaw = 0.05;
try {
  const _savedAnn = localStorage.getItem("stickstrike_announcer_vol");
  if (_savedAnn !== null && !isNaN(parseFloat(_savedAnn))) {
    _annRaw = Math.max(0, Math.min(1, parseFloat(_savedAnn)));
  }
} catch {}
let announcerVolume = _annRaw === 0 ? 0 : Math.pow(_annRaw, 2);
let _sfxRaw = 0.3;
try {
  const _savedSfx = localStorage.getItem("stickstrike_sfx_vol");
  if (_savedSfx !== null && !isNaN(parseFloat(_savedSfx))) {
    _sfxRaw = Math.max(0, Math.min(1, parseFloat(_savedSfx)));
    globalVolume = _sfxRaw === 0 ? 0 : Math.pow(_sfxRaw, 2);
  }
} catch {}
let _ambRaw = 0.1;
try {
  const _savedAmb = localStorage.getItem("stickstrike_amb_vol");
  if (_savedAmb !== null && !isNaN(parseFloat(_savedAmb))) {
    _ambRaw = Math.max(0, Math.min(1, parseFloat(_savedAmb)));
    ambientVolume = _ambRaw === 0 ? 0 : Math.pow(_ambRaw, 2);
  }
} catch {}
const masterSlider = document.getElementById("lobbyMasterSlider");
const masterPct = document.getElementById("lobbyMasterPct");
const volSlider = document.getElementById("lobbySfxSlider");
const ambSlider = document.getElementById("lobbyAmbSlider");
const annSlider = document.getElementById("lobbyAnnouncerSlider");
const sfxPct = document.getElementById("lobbySfxPct");
const ambPct = document.getElementById("lobbyAmbPct");
const annPct = document.getElementById("lobbyAnnouncerPct");
if (masterSlider) {
  masterSlider.value = String(_masterRaw);
  if (masterPct) masterPct.textContent = Math.round(_masterRaw * 100) + "%";
  masterSlider.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    masterVolume = Math.max(0, Math.min(1, isNaN(val) ? 1 : val));
    if (masterPct) masterPct.textContent = Math.round(masterVolume * 100) + "%";
    try { localStorage.setItem("stickstrike_master_vol", String(masterVolume)); } catch {}
    if (typeof activeLoops !== "undefined") {
      Object.values(activeLoops).forEach((lp) => {
        if (lp && lp.gain) lp.gain.gain.value = ambientVolume * 0.45 * masterVolume;
      });
    }
  });
  ["mousedown", "mouseup", "click"].forEach((evt) => masterSlider.addEventListener(evt, (e) => e.stopPropagation()));
}
if (volSlider) {
  volSlider.value = String(_sfxRaw);
  if (sfxPct) sfxPct.textContent = Math.round(_sfxRaw * 100) + "%";
  volSlider.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    globalVolume = val === 0 ? 0 : Math.pow(val, 2);
    if (sfxPct) sfxPct.textContent = Math.round(val * 100) + "%";
    try { localStorage.setItem("stickstrike_sfx_vol", String(val)); } catch {}
  });
  ["mousedown", "mouseup", "click"].forEach((evt) => volSlider.addEventListener(evt, (e) => e.stopPropagation()));
}
if (ambSlider) {
  ambSlider.value = String(_ambRaw);
  if (ambPct) ambPct.textContent = Math.round(_ambRaw * 100) + "%";
  ambSlider.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    ambientVolume = val === 0 ? 0 : Math.pow(val, 2);
    if (ambPct) ambPct.textContent = Math.round(val * 100) + "%";
    try { localStorage.setItem("stickstrike_amb_vol", String(val)); } catch {}
    if (window.ambientSource) window.ambientSource.gain.gain.value = ambientVolume * masterVolume;
    ["toxic_run", "thunder_loop", "wind_loop", "conveyor_loop", "blackhole"].forEach((k) => {
      if (activeLoops[k] && activeLoops[k].gain) activeLoops[k].gain.gain.value = ambientVolume * 0.45 * masterVolume;
    });
  });
  ["mousedown", "mouseup", "click"].forEach((evt) => ambSlider.addEventListener(evt, (e) => e.stopPropagation()));
}
if (annSlider) {
  annSlider.value = String(_annRaw);
  if (annPct) annPct.textContent = Math.round(_annRaw * 100) + "%";
  annSlider.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    announcerVolume = val === 0 ? 0 : Math.pow(val, 2);
    if (annPct) annPct.textContent = Math.round(val * 100) + "%";
    if (announcerVolume <= 0.001) _announcerQueue.length = 0;
    try { localStorage.setItem("stickstrike_announcer_vol", String(val)); } catch {}
  });
  ["mousedown", "mouseup", "click"].forEach((evt) => annSlider.addEventListener(evt, (e) => e.stopPropagation()));
}
const SOUND_PATHS = {
  // Special / legacy weapons
  awp: BASE_SND + "weapons/firearms/awp/fire_1.ogg",
  revolver: BASE_SND + "weapons/firearms/revolver/fire_1.ogg",
  rocket: BASE_SND + "weapons/special/rocket_fire.ogg",
  laser: BASE_SND + "weapons/special/laser.ogg",
  // New firearm single-shot & foley (CC0)
  silenced: BASE_SND + "weapons/firearms/silenced/fire_1.ogg",
  shotgun_pump: BASE_SND + "weapons/firearms/shotgun/pump.ogg",
  awp_bolt: BASE_SND + "weapons/firearms/awp/bolt.ogg",
  revolver_reload: BASE_SND + "weapons/firearms/revolver/reload.ogg",
  revolver_dry: BASE_SND + "weapons/firearms/revolver/dry.ogg",
  smg_m45_load: BASE_SND + "weapons/firearms/smg_m45/load.ogg",
  smg_ppsh_bolt: BASE_SND + "weapons/firearms/smg_ppsh/bolt.ogg",
  lever_cycle: BASE_SND + "weapons/firearms/lever/cycle.ogg",
  // UI & items
  drop: BASE_SND + "ui/gift_drop.ogg",
  pickup: BASE_SND + "ui/gift_pickup.mp3",
  // Per-weapon pickup / equip foley
  pickup_pistol: BASE_SND + "weapons/pickup/pickup_pistol.ogg",
  pickup_ak47: BASE_SND + "weapons/pickup/pickup_ak47.ogg",
  pickup_m4: BASE_SND + "weapons/pickup/pickup_m4.ogg",
  pickup_shotgun: BASE_SND + "weapons/firearms/shotgun/pump.ogg",
  pickup_awp: BASE_SND + "weapons/firearms/awp/bolt.ogg",
  pickup_revolver: BASE_SND + "weapons/pickup/pickup_revolver.ogg",
  pickup_smg_m45: BASE_SND + "weapons/pickup/pickup_smg_m45.ogg",
  pickup_smg_ppsh: BASE_SND + "weapons/pickup/pickup_smg_ppsh.ogg",
  pickup_lever: BASE_SND + "weapons/firearms/lever/cycle.ogg",
  pickup_silenced: BASE_SND + "weapons/pickup/pickup_silenced.ogg",
  pickup_sks: BASE_SND + "weapons/pickup/pickup_sks.ogg",
  pickup_rocket: BASE_SND + "weapons/pickup/pickup_rocket.ogg",
  pickup_laser: BASE_SND + "weapons/pickup/pickup_laser.ogg",
  pickup_grenade: BASE_SND + "weapons/pickup/pickup_grenade.ogg",
  pickup_freeze: BASE_SND + "weapons/pickup/pickup_grenade.ogg",
  pickup_sword: BASE_SND + "weapons/pickup/pickup_sword.ogg",
  pickup_javelin: BASE_SND + "weapons/pickup/pickup_javelin.ogg",
  pickup_bow: BASE_SND + "weapons/pickup/pickup_bow.ogg",
  pickup_ninjaStar: BASE_SND + "weapons/pickup/pickup_ninjaStar.ogg",
  pickup_harpoon: BASE_SND + "weapons/pickup/pickup_harpoon.ogg",
  pickup_hammer: BASE_SND + "weapons/pickup/pickup_hammer.ogg",
  pickup_lightning_staff: BASE_SND + "weapons/pickup/pickup_lightning_staff.ogg",
  pickup_blood_staff: BASE_SND + "weapons/pickup/pickup_blood_staff.ogg",
  pickup_ice_staff: BASE_SND + "weapons/pickup/pickup_ice_staff.ogg",
  pickup_portal_blue: BASE_SND + "weapons/pickup/pickup_portal_blue.ogg",
  pickup_portal_orange: BASE_SND + "weapons/pickup/pickup_portal_orange.ogg",
  round_end: BASE_SND + "ui/round_end.mp3",
  crown_pickup: BASE_SND + "ui/crown_pickup.mp3",
  menu_ui: BASE_SND + "ui/menu_ui.mp3",
  // Melee & throwables
  knife_stab: BASE_SND + "weapons/melee/knife_stab.ogg",
  knife_hitwall: BASE_SND + "weapons/melee/knife_hitwall.ogg",
  grenade_throw: BASE_SND + "weapons/throwables/grenade_throw.mp3",
  grenade_hit: BASE_SND + "weapons/throwables/grenade_hit.ogg",
  freezer_throw: BASE_SND + "weapons/throwables/freezer_throw.ogg",
  freezer_explode: BASE_SND + "weapons/throwables/freezer_explode.ogg",
  weapon_throw: BASE_SND + "weapons/special/weapon_throw.ogg",
  bow_release: BASE_SND + "weapons/melee/bow_release.ogg",
  bow_cast: BASE_SND + "weapons/melee/bow_cast.ogg",
  bow_hit: BASE_SND + "weapons/melee/bow_hit.ogg",
  sword_slash: BASE_SND + "weapons/melee/sword_slash.ogg",
  javelin_throw: BASE_SND + "weapons/melee/javelin_throw.ogg",
  ninjastar_throw: BASE_SND + "weapons/melee/ninjastar_throw.ogg",
  ninjastar_wall: BASE_SND + "weapons/melee/ninjastar_wall.mp3",
  box_break: BASE_SND + "weapons/foley/box_break.ogg",
  parry: BASE_SND + "weapons/melee/parry.ogg",
  harpoon_fire: BASE_SND + "weapons/melee/harpoon_fire.ogg",
  harpoon_pull: BASE_SND + "weapons/melee/harpoon_pull.ogg",
  harpoon_snap: BASE_SND + "weapons/melee/harpoon_snap.ogg",
  hammer_swing: BASE_SND + "weapons/melee/hammer_swing.ogg",
  hammer_heavy: BASE_SND + "weapons/throwables/explode_1.ogg",
  hammer_hit: BASE_SND + "weapons/melee/hammer_hit.ogg",
  hammer_full: BASE_SND + "weapons/melee/hammer_full.ogg",
  blood_cast: BASE_SND + "weapons/special/blood_cast.ogg",
  ice_cast: BASE_SND + "weapons/special/ice_cast.ogg",
  // Player
  dash: BASE_SND + "player/dash.ogg",
  jump: BASE_SND + "player/jump.ogg",
  jump_air: BASE_SND + "player/jump_air.ogg",
  // World & environment
  lava: BASE_SND + "world/lava.mp3",
  thorns: BASE_SND + "world/thorns.mp3",
  toxic_splash: BASE_SND + "world/water_splash.mp3",
  toxic_run: BASE_SND + "world/water_run.mp3",
  wind_gust: BASE_SND + "world/wind_gust.ogg",
  thunder_loop: BASE_SND + "world/thunder.mp3",
  wind_loop: BASE_SND + "world/tunnel_wind_loop.mp3",
  conveyor_loop: BASE_SND + "world/conveyor_loop.mp3",
  // Effects, buffs & debuffs
  buff_adrenaline: BASE_SND + "effects/buff_adrenaline.ogg",
  buff_aegis: BASE_SND + "effects/buff_aegis.ogg",
  buff_medkit: BASE_SND + "effects/buff_medkit.ogg",
  buff_overdrive: BASE_SND + "effects/buff_overdrive.ogg",
  buff_phantom: BASE_SND + "effects/buff_phantom.ogg",
  debuff_confusion: BASE_SND + "effects/debuff_confusion.ogg",
  debuff_disarm: BASE_SND + "effects/debuff_disarm.ogg",
  debuff_jackinthebox: BASE_SND + "effects/debuff_jackinthebox.ogg",
  debuff_poison: BASE_SND + "effects/debuff_poison.ogg",
  aegis_break: BASE_SND + "effects/aegis_break.ogg",
  blackhole: BASE_SND + "effects/blackhole.mp3",
  cloud_fade: BASE_SND + "effects/cloud_fade.ogg",
  disarm: BASE_SND + "effects/disarm.mp3",
  midair_intercept: BASE_SND + "effects/midair_intercept.ogg",
  glitch_swap: BASE_SND + "effects/glitch_swap.ogg",
  hot_potato_pass: BASE_SND + "effects/hot_potato_pass.ogg",
  hot_potato_tick: BASE_SND + "effects/hot_potato_tick.mp3",
  // Special weapon effects & portals
  blood_orb: BASE_SND + "weapons/special/blood_orb.mp3",
  lightning_warn: BASE_SND + "weapons/special/lightning_warn.ogg",
  lightning_strike: BASE_SND + "weapons/special/lightning_strike.ogg",
  portal_invalid: BASE_SND + "weapons/special/portal_invalid.ogg",
  portal_shoot: BASE_SND + "weapons/special/portal_shoot.ogg",
  portal_warp: BASE_SND + "weapons/special/portal_warp.mp3",
  teleport: BASE_SND + "weapons/special/teleport.ogg",
  empty: BASE_SND + "weapons/special/portal_invalid.ogg",
  // Emotes
  emote_bow: BASE_SND + "emotes/emote_bow.ogg",
  emote_dance: BASE_SND + "emotes/emote_dance.ogg",
  emote_flip: BASE_SND + "emotes/emote_flip.ogg",
  emote_sit: BASE_SND + "emotes/emote_sit.ogg",
  emote_taunt: BASE_SND + "emotes/emote_taunt.ogg",
  emote_wave: BASE_SND + "emotes/emote_wave.ogg",
  emote_flex: BASE_SND + "emotes/emote_flex.ogg",
  emote_laugh: BASE_SND + "emotes/emote_laugh.ogg",
  emote_salute: BASE_SND + "emotes/emote_salute.ogg",
  emote_spin: BASE_SND + "emotes/emote_spin.ogg",
  // Unreal Tournament Announcer voices
  ut_firstblood: BASE_SND + "ultrasounds/firstblood.mp3",
  ut_headshot: BASE_SND + "ultrasounds/headshot.mp3",
  ut_humiliation: BASE_SND + "ultrasounds/humiliation.mp3",
  ut_doublekill: BASE_SND + "ultrasounds/doublekill.mp3",
  ut_triplekill: BASE_SND + "ultrasounds/triplekill.mp3",
  ut_multikill: BASE_SND + "ultrasounds/multikill.mp3",
  ut_megakill: BASE_SND + "ultrasounds/megakill.mp3",
  ut_ultrakill: BASE_SND + "ultrasounds/ultrakill.mp3",
  ut_monsterkill: BASE_SND + "ultrasounds/monsterkill.mp3",
  ut_killingspree: BASE_SND + "ultrasounds/killingspree.mp3",
  ut_rampage: BASE_SND + "ultrasounds/rampage.mp3",
  ut_dominating: BASE_SND + "ultrasounds/dominating.mp3",
  ut_unstoppable: BASE_SND + "ultrasounds/unstoppable.mp3",
  ut_godlike: BASE_SND + "ultrasounds/godlike.mp3",
  ut_wickedsick: BASE_SND + "ultrasounds/wickedsick.mp3",
  ut_holyshit: BASE_SND + "ultrasounds/holyshit.mp3",
  ut_ludacrisskill: BASE_SND + "ultrasounds/ludacrisskill.mp3"
};
const MULTI_SOUNDS = {
  // CC0 sliced firearms (single-shot variations)
  pistol: [BASE_SND + "weapons/firearms/pistol/fire_1.ogg", BASE_SND + "weapons/firearms/pistol/fire_2.ogg", BASE_SND + "weapons/firearms/pistol/fire_3.ogg"],
  ak47: [BASE_SND + "weapons/firearms/ak47/fire_1.ogg", BASE_SND + "weapons/firearms/ak47/fire_2.ogg", BASE_SND + "weapons/firearms/ak47/fire_3.ogg"],
  m4: [BASE_SND + "weapons/firearms/m4/fire_1.ogg", BASE_SND + "weapons/firearms/m4/fire_2.ogg"],
  shotgun: [BASE_SND + "weapons/firearms/shotgun/fire_1.ogg", BASE_SND + "weapons/firearms/shotgun/fire_2.ogg"],
  smg_m45: [BASE_SND + "weapons/firearms/smg_m45/fire_1.ogg", BASE_SND + "weapons/firearms/smg_m45/fire_2.ogg"],
  smg_ppsh: [BASE_SND + "weapons/firearms/smg_ppsh/fire_1.ogg", BASE_SND + "weapons/firearms/smg_ppsh/fire_2.ogg", BASE_SND + "weapons/firearms/smg_ppsh/fire_3.ogg"],
  lever: [BASE_SND + "weapons/firearms/lever/fire_1.ogg", BASE_SND + "weapons/firearms/lever/fire_2.ogg"],
  sks: [BASE_SND + "weapons/firearms/sks/fire_1.ogg", BASE_SND + "weapons/firearms/sks/fire_2.ogg"],
  explode: [BASE_SND + "weapons/throwables/explode_1.ogg", BASE_SND + "weapons/throwables/explode_2.ogg"],
  // Melee & combat
  punch: [BASE_SND + "weapons/melee/punch_1.ogg", BASE_SND + "weapons/melee/punch_2.ogg"],
  weapon_drop: [BASE_SND + "weapons/special/weapon_drop_1.ogg", BASE_SND + "weapons/special/weapon_drop_2.ogg", BASE_SND + "weapons/special/weapon_drop_3.ogg"],
  martial_punch: [BASE_SND + "weapons/melee/punch1.mp3", BASE_SND + "weapons/melee/punch2.mp3"],
  knife_slash: [BASE_SND + "weapons/melee/knife_slash_1.ogg", BASE_SND + "weapons/melee/knife_slash_2.ogg"],
  frost_effect: [BASE_SND + "effects/frost_1.ogg", BASE_SND + "effects/frost_2.ogg", BASE_SND + "effects/frost_3.ogg", BASE_SND + "effects/frost_4.ogg"],
  freeze: [BASE_SND + "effects/frost_1.ogg", BASE_SND + "effects/frost_2.ogg", BASE_SND + "effects/frost_3.ogg", BASE_SND + "effects/frost_4.ogg"],
  // Player
  bodysplat: [BASE_SND + "player/bodysplat_1.ogg", BASE_SND + "player/bodysplat_2.ogg", BASE_SND + "player/bodysplat_3.ogg", BASE_SND + "player/bodysplat_4.ogg", BASE_SND + "player/bodysplat_5.ogg"],
  damage: [BASE_SND + "player/damage_1.ogg", BASE_SND + "player/damage_2.ogg", BASE_SND + "player/damage_3.ogg"],
  death: [BASE_SND + "player/death_1.ogg", BASE_SND + "player/death_2.ogg", BASE_SND + "player/death_3.ogg"],
  step: [BASE_SND + "player/footsteps/tile_1.ogg", BASE_SND + "player/footsteps/tile_2.ogg", BASE_SND + "player/footsteps/tile_3.ogg", BASE_SND + "player/footsteps/tile_4.ogg"],
  headshot: [BASE_SND + "player/headshot_1.ogg", BASE_SND + "player/headshot_2.ogg", BASE_SND + "player/headshot_3.ogg"],
  // Foley & world
  box_move: [BASE_SND + "weapons/foley/box_move_1.ogg", BASE_SND + "weapons/foley/box_move_2.ogg"],
  bounce: [BASE_SND + "world/bounce_1.ogg", BASE_SND + "world/bounce_2.ogg", BASE_SND + "world/bounce_3.ogg"],
  ice_shatter: [BASE_SND + "weapons/foley/glass_impact_bullet1.mp3", BASE_SND + "weapons/foley/glass_impact_bullet2.mp3", BASE_SND + "weapons/foley/glass_impact_bullet3.mp3"],
  ut_prepare: [BASE_SND + "ultrasounds/prepare.mp3", BASE_SND + "ultrasounds/prepare2.mp3", BASE_SND + "ultrasounds/prepare3.mp3"]
};
const synthSounds = {
  pistol: () => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(400, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(10, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(globalVolume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  },
  parry: () => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1500, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(globalVolume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  },
  teleport: () => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(260, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1180, audioCtx.currentTime + 0.16);
    gain.gain.setValueAtTime(globalVolume * 0.65, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.18);
  },
  empty: () => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(180, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, audioCtx.currentTime + 0.07);
    gain.gain.setValueAtTime(globalVolume * 0.45, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.08);
  }
};
const soundLoadPromises = {};
let activeSoundCount = 0;
const MAX_CONCURRENT_SOUNDS = 12;
const lastSoundPlayAt = {};
const SOUND_COOLDOWN_MS = 35;
async function loadSnd(name, url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error();
    const arrayBuffer = await response.arrayBuffer();
    const decodedData = await audioCtx.decodeAudioData(arrayBuffer);
    if (!soundBuffers[name]) soundBuffers[name] = [];
    soundBuffers[name].push(decodedData);
  } catch (e) {
  }
}
function ensureSoundLoaded(type) {
  if (soundBuffers[type] && soundBuffers[type].length > 0) return null;
  if (soundLoadPromises[type]) return soundLoadPromises[type];
  let urls = null;
  if (SOUND_PATHS[type]) urls = [SOUND_PATHS[type]];
  else if (MULTI_SOUNDS[type]) urls = MULTI_SOUNDS[type];
  if (!urls) return null;
  soundLoadPromises[type] = Promise.all(urls.map((u) => loadSnd(type, u)));
  return soundLoadPromises[type];
}
let activeLoops = {};
let activeEmoteSfx = false;
const SOUND_GAIN = {
  step: 0.1,
  ice_shatter: 0.25,
  pickup: 0.5,
  pickup_pistol: 0.38,
  pickup_ak47: 0.33,
  pickup_m4: 0.62,
  pickup_shotgun: 0.6,
  pickup_awp: 0.5,
  pickup_revolver: 0.5,
  pickup_smg_m45: 0.34,
  pickup_smg_ppsh: 0.31,
  pickup_lever: 0.35,
  pickup_silenced: 0.38,
  pickup_sks: 0.6,
  pickup_rocket: 0.3,
  pickup_laser: 0.28,
  pickup_grenade: 0.42,
  pickup_freeze: 0.42,
  pickup_sword: 0.25,
  pickup_javelin: 0.46,
  pickup_bow: 0.47,
  pickup_ninjaStar: 0.55,
  pickup_harpoon: 0.38,
  pickup_hammer: 0.25,
  pickup_lightning_staff: 0.24,
  pickup_blood_staff: 0.27,
  pickup_ice_staff: 0.28,
  pickup_portal_blue: 0.44,
  pickup_portal_orange: 0.34,
  emote_wave: 0.72,
  emote_taunt: 0.72,
  emote_sit: 0.72,
  emote_bow: 0.72,
  emote_dance: 0.72,
  emote_flip: 0.72,
  emote_flex: 0.72,
  emote_laugh: 0.72,
  emote_salute: 0.72,
  emote_spin: 0.72,
  weapon_throw: 0.15,
  revolver: 0.7,
  silenced: 0.75,
  jump: 0.1,
  jump_air: 0.05,
  bounce: 0.2,
  knife_hitwall: 0.35,
  menu_ui: 0.4,
  lever_cycle: 0.35,
  lever: 1.25,
  shotgun_pump: 0.6,
  rocket: 0.6,
  explode: 0.75,
  awp_bolt: 0.5,
  freezer_throw: 0.6,
  grenade_throw: 0.6,
  hammer_heavy: 0.6,
  dash: 0.05,
  crown_pickup: 0.75,
  knife_slash: 0.6,
  lightning_warn: 0.35,
  wind_gust: 0.15,
  debuff_poison: 0.4,
  debuff_confusion: 0.3,
  parry: 0.95,
  debuff_jackinthebox: 0.95,
  debuff_disarm: 0.95,
  buff_medkit: 0.95,
  buff_phantom: 0.9,
  buff_overdrive: 0.75,
  buff_aegis: 0.75,
  pistol: 1.05,
  smg_m45: 0.95,
  smg_ppsh: 0.9,
  ak47: 1.05,
  m4: 0.95,
  sks: 0.95,
  bodysplat: 0.95,
  death: 0.95,
  shotgun: 1.05,
  box_break: 0.7,
  laser: 0.95,
  awp: 0.85,
  freezer_explode: 0.95,
  ninjastar_throw: 0.35,
  ninjastar_wall: 0.75,
  harpoon_fire: 0.65,
  harpoon_pull: 0.4,
  lightning_strike: 0.95,
  blood_cast: 0.5,
  damage: 0.25,
  ice_cast: 0.55,
  portal_shoot: 0.6,
  box_move: 0.25,
  hammer_swing: 0.5,
  hammer_hit: 0.55,
  harpoon_snap: 0.15,
  javelin_throw: 0.25,
  martial_punch: 0.35,
  bow_hit: 0.75,
  bow_release: 0.75,
  bow_cast: 0.9,
  blood_orb: 0.2
};
const _activeSfxSources = [];
let _lastAudioSlowState = false;
function playSound(type, loop = false, sx, sy, opts) {
  if (typeof window !== "undefined" && window._isMenuDemo && !window._demoAudioEnabled && type !== "menu_ui") return;
  if (audioCtx.state === "suspended") audioCtx.resume();
  if (globalVolume <= 0.01) return;
  const isEmoteSfx = typeof type === "string" && type.startsWith("emote_");
  if (isEmoteSfx && activeEmoteSfx) return;
  const nowMs = performance.now();
  if (isGameAudioMutedByFocus()) return;
  if (typeof type === "string" && type.startsWith("ut_") && typeof gameState !== "undefined" && gameState.mode && gameState.mode.type === "deathmatch") {
    return;
  }
  if (!loop) {
    if (activeSoundCount >= MAX_CONCURRENT_SOUNDS) return;
    if (lastSoundPlayAt[type] && nowMs - lastSoundPlayAt[type] < (type === "bounce" ? 120 : SOUND_COOLDOWN_MS)) return;
    lastSoundPlayAt[type] = nowMs;
  }
  const buffers = soundBuffers[type];
  if (buffers && buffers.length > 0) {
    if (loop && activeLoops[type]) return;
    const buffer = buffers[Math.floor(Math.random() * buffers.length)];
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    const gain = audioCtx.createGain();
    const isAmbientLoop = type === "toxic_run" || type === "thunder_loop" || type === "wind_loop" || type === "conveyor_loop" || type === "blackhole" && loop;
    if (typeof window !== "undefined" && window._isSlowMoActive && !isAmbientLoop) {
      source.playbackRate.value = isEmoteSfx ? 0.68 : 0.58;
    }
    const isQuietSfx = type === "step" || type === "lava" || type === "thorns";
    let baseVol = isAmbientLoop ? ambientVolume * 0.45 : globalVolume * (type === "headshot" || type === "knife_stab" ? 1 : type === "bow_cast" ? 0.15 : type === "ninjastar_throw" ? 0.3 : isQuietSfx ? 0.3 : type === "menu_ui" ? 0.45 : 0.6);
    let panVal = 0;
    let lowpassFreq = 0;
    const spatialOn = typeof window === "undefined" || window.SS_SPATIAL_AUDIO !== false;
    const isMonoSfx = type === "menu_ui" || type === "round_end" || type === "portal_invalid" || (typeof type === "string" && type.startsWith("ut_"));
    if (!loop && !isMonoSfx && typeof sx === "number" && typeof camX === "number") {
      const modeType = (typeof gameState !== "undefined" && gameState.mode && gameState.mode.type) || "classic";
      const halfVis = (typeof VIEW_W === "number" && VIEW_W > 0) ? VIEW_W * 0.5 : 600;
      const dx = sx - camX;
      if (modeType === "deathmatch") {
        // Distance-based spatial attenuation, stereo panning, and far low-pass across the 3400px DM arena
        const dy = typeof sy === "number" && typeof camY === "number" ? (sy - camY) : 0;
        const dist = Math.hypot(dx, dy);
        if (dist > 1450) return;
        const falloff = dist <= 180 ? 1 : Math.max(0.06, Math.pow(1 - (dist - 180) / 1270, 1.75));
        baseVol *= falloff;
        if (spatialOn) {
          if (Math.abs(dx) <= halfVis) {
            panVal = (dx / halfVis) * 0.78;
          } else {
            panVal = Math.sign(dx) * Math.min(0.92, 0.78 + ((Math.abs(dx) - halfVis) / 500) * 0.14);
          }
          if (dist > 550) {
            const lpT = Math.min(1, (dist - 550) / 850);
            lowpassFreq = 7000 - lpT * 5600;
          }
        }
      } else if (modeType === "team") {
        if (Math.abs(dx) <= halfVis) {
          if (spatialOn) panVal = (dx / halfVis) * 0.75;
        } else {
          const over = Math.abs(dx) - halfVis;
          baseVol *= Math.max(0.16, 1 - over / 1600);
          if (spatialOn) {
            panVal = Math.sign(dx) * Math.min(0.92, 0.75 + (over / 550) * 0.17);
            if (over > 120) {
              const lpT = Math.min(1, (over - 120) / 1100);
              lowpassFreq = 6500 - lpT * 5000;
            }
          }
        }
      } else if (spatialOn) {
        // Full-screen fixed-camera modes (Classic / 1v1 / FFA): pure on-screen stereo panning, no distance filter
        panVal = Math.max(-0.78, Math.min(0.78, (dx / halfVis) * 0.78));
      }
    }
    const sfxMult = typeof SOUND_GAIN[type] === "number" ? SOUND_GAIN[type] : 1;
    gain.gain.value = baseVol * sfxMult * masterVolume;
    let lastNode = source;
    if (lowpassFreq > 0 && typeof audioCtx.createBiquadFilter === "function") {
      const lp = audioCtx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = lowpassFreq;
      lp.Q.value = 0.7;
      lastNode.connect(lp);
      lastNode = lp;
    }
    lastNode.connect(gain);
    lastNode = gain;
    const trackProj = spatialOn && !loop && !isMonoSfx && typeof sx === "number" && (
      type === "ak47" || type === "m4" || type === "awp" || type === "rocket" || type === "laser" ||
      type === "shotgun" || type === "pistol" || type === "revolver" || type === "smg_m45" ||
      type === "smg_ppsh" || type === "lever" || type === "silenced" || type === "sks" ||
      type === "bow_release" || type === "arrow" || type === "javelin" || type === "javelin_throw" || type === "ninjastar_throw" ||
      type === "grenade_throw" || type === "freezer_throw" || type === "harpoon_fire" || type === "portal_shoot"
    );
    let pannerNode = null;
    if ((Math.abs(panVal) > 0.01 || trackProj) && typeof audioCtx.createStereoPanner === "function") {
      pannerNode = audioCtx.createStereoPanner();
      pannerNode.pan.value = panVal;
      lastNode.connect(pannerNode);
      lastNode = pannerNode;
    }
    lastNode.connect(audioCtx.destination);
    if (!loop) {
      activeSoundCount++;
      if (isEmoteSfx) activeEmoteSfx = true;
      const entry = !isAmbientLoop ? {
        source,
        isEmoteSfx,
        panner: pannerNode,
        trackProj: !!(trackProj && pannerNode),
        startX: sx,
        startY: sy,
        lastX: sx,
        lastY: sy,
        startedAt: nowMs,
        projId: 0
      } : null;
      if (entry) _activeSfxSources.push(entry);
      source.onended = () => {
        activeSoundCount = Math.max(0, activeSoundCount - 1);
        if (isEmoteSfx) activeEmoteSfx = false;
        if (entry) {
          const idx = _activeSfxSources.indexOf(entry);
          if (idx !== -1) _activeSfxSources.splice(idx, 1);
        }
      };
    }
    source.start(0);
    if (loop) {
      activeLoops[type] = { source, gain };
    }
    const skipCycle = !!(opts && opts.lastShot);
    if (!skipCycle) {
      const ownerId = opts && opts.ownerId;
      const playTrackedCycle = (cycleType) => {
        let cx = sx, cy = sy;
        if (ownerId && typeof gameState !== "undefined" && Array.isArray(gameState.fighters)) {
          const owner = gameState.fighters.find((ft) => ft && ft.id === ownerId);
          if (owner) {
            cx = owner.x + (owner.jg ? 24 : 16);
            cy = owner.y + (owner.jg ? 42 : 25);
          }
        }
        playSound(cycleType, false, cx, cy);
      };
      if (type === "awp") {
        setTimeout(() => playTrackedCycle("awp_bolt"), 650);
      }
      if (type === "shotgun") {
        setTimeout(() => playTrackedCycle("shotgun_pump"), 450);
      }
      if (type === "lever") {
        setTimeout(() => playTrackedCycle("lever_cycle"), 240);
      }
    }
  } else {
    const loading = ensureSoundLoaded(type);
    if (loading) {
      const reqAt = performance.now();
      loading.then(() => {
        if (soundBuffers[type] && soundBuffers[type].length > 0) {
          if (loop || performance.now() - reqAt < 300) {
            lastSoundPlayAt[type] = 0;
            playSound(type, loop, sx, sy, opts);
          }
        }
      });
    }
    if (synthSounds[type]) {
      synthSounds[type]();
    }
  }
}
(function preloadAllSounds() {
  const keys2 = [...Object.keys(SOUND_PATHS), ...Object.keys(MULTI_SOUNDS)];
  let idx = 0;
  function nextBatch() {
    const slice = keys2.slice(idx, idx + 6);
    idx += 6;
    if (!slice.length) return;
    Promise.all(slice.map((k) => ensureSoundLoaded(k))).finally(() => {
      if (idx < keys2.length) setTimeout(nextBatch, 60);
    });
  }
  setTimeout(nextBatch, 250);
})();
function stopMainMenuAudio() {}
function stopLoop(type) {
  if (activeLoops[type]) {
    try {
      activeLoops[type].source.stop();
    } catch (e) {
    }
    delete activeLoops[type];
  }
}
const _announcerQueue = [];
let _announcerPlaying = false;
function _pumpAnnouncer() {
  if (_announcerPlaying || _announcerQueue.length === 0) return;
  if (announcerVolume <= 0.001) {
    _announcerQueue.length = 0;
    return;
  }
  if (typeof window !== "undefined" && window._isMenuDemo && !window._demoAudioEnabled) {
    _announcerQueue.length = 0;
    return;
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  const type = _announcerQueue.shift();
  const playBuf = () => {
    if (typeof window !== "undefined" && window._isMenuDemo && !window._demoAudioEnabled) {
      _announcerPlaying = false;
      _announcerQueue.length = 0;
      return;
    }
    const list = soundBuffers[type];
    if (!list || list.length === 0) {
      _announcerPlaying = false;
      _pumpAnnouncer();
      return;
    }
    _announcerPlaying = true;
    const buf = list[Math.floor(Math.random() * list.length)];
    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    src.buffer = buf;
    gain.gain.value = Math.min(1, announcerVolume * 1.15 * masterVolume);
    src.connect(gain);
    gain.connect(audioCtx.destination);
    window._activeAnnouncerSrc = src;
    src.onended = () => {
      if (window._activeAnnouncerSrc === src) window._activeAnnouncerSrc = null;
      _announcerPlaying = false;
      setTimeout(_pumpAnnouncer, 120);
    };
    src.start(0);
  };
  if (soundBuffers[type] && soundBuffers[type].length > 0) {
    playBuf();
  } else {
    const p = ensureSoundLoaded(type);
    if (p) p.then(playBuf).catch(() => {
      _announcerPlaying = false;
      _pumpAnnouncer();
    });
    else {
      _announcerPlaying = false;
      _pumpAnnouncer();
    }
  }
}
window._stopAnnouncerNow = function () {
  _announcerQueue.length = 0;
  if (window._activeAnnouncerSrc) {
    try { window._activeAnnouncerSrc.stop(); } catch (_) {}
    window._activeAnnouncerSrc = null;
  }
  _announcerPlaying = false;
};
function playAnnouncer(type) {
  if (isGameAudioMutedByFocus()) return;
  if (typeof window !== "undefined" && window._isMenuDemo && !window._demoAudioEnabled) return;
  if (!type || announcerVolume <= 0.001) return;
  if (_announcerQueue.length >= 2) _announcerQueue.shift();
  _announcerQueue.push(type);
  _pumpAnnouncer();
}
const CLIENT_FIRE_RATES = {
  pistol: 340,
  ak47: 150,
  m4: 110,
  shotgun: 1200,
  rocket: 1800,
  awp: 2e3,
  revolver: 480,
  smg_m45: 102,
  smg_ppsh: 62,
  lever: 760,
  silenced: 260,
  sks: 400,
  blood_staff: 440,
  ninjaStar: 260,
  grenade: 800,
  freeze: 800,
  portal_blue: 300,
  portal_orange: 300
};
let _predFire = null;
const CLIENT_PICKUP_DELAYS = {
  awp: 700,
  shotgun: 640,
  lever: 620,
  rocket: 620,
  ak47: 600,
  m4: 600,
  hammer: 600,
  sks: 580,
  bow: 580,
  harpoon: 580,
  pistol: 560,
  revolver: 560,
  smg_m45: 560,
  smg_ppsh: 560,
  silenced: 540
};
window._applyFireFeel = function(f) {
  if (!f || !f.weapon) return;
  const wt = f.weapon.type;
  const fireShakeMap = {
    awp: 11, rocket: 9, shotgun: 8.5, lever: 6, revolver: 5,
    sks: 3.6, ak47: 2.8, m4: 2.2, pistol: 1.8, smg_m45: 1.6, smg_ppsh: 1.4, silenced: 1.0
  };
  const fShake = fireShakeMap[wt] || 0;
  if (fShake > 0) {
    shake = Math.max(shake, fShake);
    const kick = Math.min(7.5, fShake * 0.62);
    const ang = f.angle || 0;
    window._camKickX = (window._camKickX || 0) - Math.cos(ang) * kick;
    window._camKickY = (window._camKickY || 0) - Math.sin(ang) * kick;
  }
};
function tryPredictGuestFire(myPlayer, now) {
  const isLocalHost = window.__ssSocket && window.__ssSocket._role === "host";
  if (isLocalHost || !myPlayer || myPlayer.isDead || myPlayer.spec || myPlayer.ice || myPlayer.disarm > 0 || gameState.countdown > 0 || isTyping) return;
  if (!isActionDown("attack") || !myPlayer.weapon) return;
  if (myPlayer._pickupLockUntil && now < myPlayer._pickupLockUntil) return;
  const wt = myPlayer.weapon.type;
  const rate = CLIENT_FIRE_RATES[wt];
  if (!rate || (myPlayer.weapon.ammo || 0) <= 0) return;
  if (myPlayer._predLastFire && now - myPlayer._predLastFire < rate) return;
  myPlayer._predLastFire = now;
  myPlayer.lastFireTime = Date.now();
  if (typeof spawnWeaponFireVfx === "function") spawnWeaponFireVfx(myPlayer);
  if (typeof window._applyFireFeel === "function") window._applyFireFeel(myPlayer);
  const sfxKey = wt === "grenade" ? "grenade_throw" : wt === "freeze" ? "freezer_throw" : wt === "ninjaStar" ? "ninjastar_throw" : wt;
  const selfSx = myPlayer.x + (myPlayer.jg ? 24 : 16);
  const selfSy = myPlayer.y + (myPlayer.jg ? 42 : 25);
  playSound(sfxKey, false, selfSx, selfSy, { lastShot: (myPlayer.weapon.ammo || 0) <= 1, ownerId: myId });
  _predFire = { sfx: sfxKey, at: now, vfxUsed: false };
}
socket.on("sfx", (data) => {
  if (document.hidden) return;
  if (!data || !data.type) return;
  if (_predFire && _predFire.sfx === data.type && performance.now() - _predFire.at < 240) {
    _predFire.sfx = null;
    return;
  }
  if (data.type.startsWith("ut_")) {
    if (typeof gameState !== "undefined" && gameState.mode && gameState.mode.type === "deathmatch") return;
    playAnnouncer(data.type);
  } else {
    const sfxKey = data.type.startsWith("pickup_") && !SOUND_PATHS[data.type] ? "pickup" : data.type;
    const sfxOpts = (data.lastShot || data.ownerId) ? { lastShot: !!data.lastShot, ownerId: data.ownerId } : null;
    playSound(sfxKey, false, data.x, data.y, sfxOpts);
  }
});
socket.on("vfx", (data) => {
  if (document.hidden) return;
  if (data.type === "pickup_fly") {
    const GRIP_OFFSETS = {
      awp: { x: 27.5, y: 3.5 },
      ak47: { x: 12.5, y: 7 },
      m4: { x: 15, y: 6 },
      rocket: { x: 17.5, y: 0 },
      shotgun: { x: 10, y: 1.5 },
      pistol: { x: 5, y: 5 },
      revolver: { x: 8, y: 5 },
      smg_m45: { x: 10, y: 5 },
      smg_ppsh: { x: 12, y: 5 },
      lever: { x: 14, y: 2 },
      silenced: { x: 8, y: 5 },
      sks: { x: 14, y: 2 },
      sword: { x: 17.5, y: -1 },
      javelin: { x: 14, y: 0 },
      bow: { x: 0, y: 0 },
      grenade: { x: -2, y: -2 },
      freeze: { x: -2, y: -2 },
      ninjaStar: { x: 0, y: 0 },
      laser: { x: 13, y: 0 }
    };
    const go = GRIP_OFFSETS[data.wType] || { x: 0, y: 0 };
    if (data.targetId && data.targetId === myId && gameState.fighters) {
      const me = gameState.fighters.find((f) => f.id === myId);
      if (me) me._pickupLockUntil = performance.now() + (CLIENT_PICKUP_DELAYS[data.wType] || 460);
    }
    if (flyingPickups.length < 16) flyingPickups.push({
      startX: data.x - go.x,
      startY: data.y - go.y,
      x: data.x - go.x,
      y: data.y - go.y,
      wType: data.wType,
      targetId: data.targetId,
      angle: data.angle || 0,
      life: 15,
      maxLife: 15
    });
    return;
  }
  if (data.type === "hit") {
    let spawnX = data.x;
    let spawnY = data.y;
    if (data.targetId && gameState.fighters) {
      let target = gameState.fighters.find((f) => f.id === data.targetId);
      if (target && target.targetX !== void 0) {
        spawnX = target.x + (data.x - target.targetX);
        spawnY = target.y + (data.y - target.targetY);
      }
    }
    if (data.pType === "beam" || data.col === "#5ff" || data.col === "#00ffff") {
      if (explosions.length < 24) explosions.push({ x: spawnX, y: spawnY, life: 10, maxLife: 10, type: "laser_hit", rot: (Math.random() * 360 - 180) * Math.PI / 180 });
      if (typeof spawnSparks === "function") spawnSparks(spawnX, spawnY, "#38bdf8", 8, 1.0);
    } else if (data.col === "wall") {
      if (typeof spawnSparks === "function") {
        const isHookOrThrow = data.pType === "harpoon" || data.pType === "melee_javelin_throw" || data.pType === "melee_ninja_star";
        spawnSparks(spawnX, spawnY, isHookOrThrow ? "#ffe0a3" : "#ffb74d", isHookOrThrow ? 12 : 8, isHookOrThrow ? 1.2 : 0.95);
      }
    } else {
      spawnParticles(spawnX, spawnY, data.col || "#8a0303", 10, "hit");
    }
    if (data.targetId === myId || data.id === myId) {
      shake = Math.max(shake, data.hs ? 36 : 8);
      if (data.hs) {
        window._impactFlash = Math.max(window._impactFlash || 0, 0.22);
      }
    }
  }
  if (data.type === "explosion") {
    if (explosions.length < 24) explosions.push({ x: data.x, y: data.y, life: 64, maxLife: 64, type: "explosion", rot: Math.floor(Math.random() * 4) * (Math.PI * 0.5), flipX: Math.random() < 0.5 ? -1 : 1, sclMul: 0.92 + Math.random() * 0.2 });
    if (typeof window.spawnSurfaceDecal === "function") window.spawnSurfaceDecal(data.x, data.y, "scorch", 1.15);
    const myPlayer = gameState.fighters.find((f) => f.id === myId);
    if (myPlayer) {
      const dist = Math.hypot(data.x - myPlayer.x, data.y - myPlayer.y);
      if (dist < 500) {
        shake = Math.max(shake, 25 * (1 - dist / 500));
        if (dist < 260) window._impactFlash = Math.max(window._impactFlash || 0, 0.16 * (1 - dist / 260));
      }
    }
  }
  if (data.type === "grenade_explosion") {
    if (explosions.length < 24) explosions.push({ x: data.x, y: data.y, life: 64, maxLife: 64, type: "grenade", rot: Math.floor(Math.random() * 4) * (Math.PI * 0.5), flipX: Math.random() < 0.5 ? -1 : 1, sclMul: 0.92 + Math.random() * 0.2 });
    if (typeof window.spawnSurfaceDecal === "function") window.spawnSurfaceDecal(data.x, data.y, "scorch", 0.9);
    const myPlayer = gameState.fighters.find((f) => f.id === myId);
    if (myPlayer) {
      const dist = Math.hypot(data.x - myPlayer.x, data.y - myPlayer.y);
      if (dist < 400) shake = Math.max(shake, 20 * (1 - dist / 400));
    }
  }
  if (data.type === "freeze_explosion") {
    spawnParticles(data.x, data.y, "#38bdf8", 28, "frost");
    if (explosions.length < 24) explosions.push({ x: data.x, y: data.y, life: 64, maxLife: 64, type: "freeze", rot: Math.floor(Math.random() * 4) * (Math.PI * 0.5), flipX: Math.random() < 0.5 ? -1 : 1, sclMul: 0.92 + Math.random() * 0.18 });
    if (typeof window.spawnSurfaceDecal === "function") window.spawnSurfaceDecal(data.x, data.y, "freeze", 1.05);
  }
  if (data.type === "parry") {
    spawnParticles(data.x, data.y, "#00ffff", 15, "sparkle");
    if (typeof spawnSparks === "function") spawnSparks(data.x, data.y, "#67e8f9", 14, 1.3);
    shake = Math.max(shake, 15);
    window._impactFlash = Math.max(window._impactFlash || 0, 0.18);
  }
  if (data.type === "box_fragments") {
    if (typeof spawnBoxShatter === "function") {
      spawnBoxShatter(data.x, data.y, !!data.tnt);
    } else {
      spawnParticles(data.x, data.y, "#c8843f", 12, "box_fragments");
    }
  }
  if (data.type === "ice_carve") {
    if (window._carveClientIce) window._carveClientIce(data.x, data.y, data.r || 24, data.s || 1);
    if (typeof spawnGlassShatter === "function") {
      spawnGlassShatter(data.x, data.y, (data.r || 24) * 1.5, (data.r || 24) * 1.5, false);
    }
  }
  if (data.type === "glass_shatter" || data.type === "ice_break") {
    if (typeof spawnGlassShatter === "function") {
      spawnGlassShatter(data.x, data.y, data.w || 70, data.h || 20, false);
    }
  }
  if (data.type === "glass_crack") {
    if (typeof spawnGlassShatter === "function") {
      spawnGlassShatter(data.x, data.y, 20, 10, true);
    }
  }
  if (data.type === "mutator_toast" && data.text) {
    if (window._isMenuDemo) return;
    _mutatorToast = { text: data.text, col: data.col || "#fbbf24", life: 220, maxLife: 220 };
  }
  if (data.type === "portal_shot") {
    if (!window._portalShots) window._portalShots = [];
    window._portalShots.push({ x1: data.x1, y1: data.y1, x2: data.x2, y2: data.y2, col: data.col || "#38bdf8", life: 18, maxLife: 18 });
    shake = Math.max(shake, 5);
  }
  if (data.type === "lightning_warn" && Array.isArray(data.xs)) {
    const lf = data.life || 84;
    _lightningBolts.push({ xs: data.xs, ys: data.ys || null, warn: true, life: lf, maxLife: lf });
  }
  if (data.type === "lightning_strike" && Array.isArray(data.xs)) {
    _lightningBolts.push({ xs: data.xs, warn: false, life: 26, maxLife: 26 });
    shake = Math.max(shake, 22);
    window._lightningFlash = 0.42;
    window._lightningLiftUntil = Date.now() + 450;
  }
  if (data.type === "hammer_swing" || data.type === "hammer_impact" || data.type === "lightning_cast" || data.type === "blood_cost" || data.type === "blood_return" || data.type === "ice_cast" || data.type === "harpoon_snap" || data.type === "portal_warp_vfx") {
    if (!window._specialVfx) window._specialVfx = [];
    if (data.type === "portal_warp_vfx" && window._specialVfx.length >= 24) return;
    const durMs = data.type === "hammer_impact" ? 460 : data.type === "blood_return" ? 650 : data.type === "ice_cast" || data.type === "harpoon_snap" || data.type === "lightning_cast" ? 420 : data.type === "portal_warp_vfx" ? (data.small ? 180 : 260) : data.type === "hammer_swing" ? 280 : 320;
    window._specialVfx.push(Object.assign({}, data, { startMs: performance.now(), durMs }));
    if (data.type === "hammer_impact") {
      const hk = data.k || 0;
      if (data.wall) {
        shake = Math.max(shake, 3 + hk * 5);
        if (typeof spawnSparks === "function") spawnSparks(data.x || 0, data.y || 0, "#fbbf24", 6 + Math.round(hk * 6), 0.95);
      } else {
        shake = Math.max(shake, 8 + hk * 14);
        if (typeof spawnSparks === "function") spawnSparks(data.x || 0, data.y || 0, "#fb923c", 10 + Math.round(hk * 8), 1.15);
        if (hk >= 0.4) {
          window._impactFlash = Math.max(window._impactFlash || 0, 0.14);
        }
      }
    }
    if (data.type === "harpoon_snap" && typeof spawnSparks === "function") {
      spawnSparks(data.x || 0, data.y || 0, "#ffe0a3", 10, 1.1);
    }
    if (data.type === "ice_cast" && typeof window._addClientIceRect === "function") {
      window._addClientIceRect(data.bx, data.by, data.bw, data.bh);
    }
    if (data.type === "blood_return" && data.heal > 0) {
      const tgt = gameState.fighters && gameState.fighters.find((q) => q.id === data.targetId);
      if (tgt && damageNumbers.length < 28) {
        tgt._lastBloodHealAt = Date.now();
        damageNumbers.push({
          x: tgt.x + (tgt.jg ? 24 : 16) + (Math.random() - 0.5) * 18,
          y: tgt.y - 62,
          vy: -1,
          life: 44,
          text: `+${data.heal}`,
          col: "#4ade80",
          crit: false
        });
      }
    }
  }
  if (data.type === "glitch_pulse") {
    window._glitchFlash = 24;
    shake = Math.max(shake, 10);
  }
  if (data.type === "kb" && data.targetId === myId && _localPhys.active) {
    _localPhys.dx += data.dx || 0;
    _localPhys.dy += data.dy || 0;
    if ((data.dy || 0) < -1.5) _localPhys.grounded = false;
    if (Math.abs(data.dx || 0) >= 5.5) _localPhys.bumperLaunchT = Math.max(_localPhys.bumperLaunchT || 0, 10);
    return;
  }
  if (data.type === "bumper_hit") {
    if (!window._bumperFlashes) window._bumperFlashes = [];
    window._bumperFlashes.push({ x: data.x, y: data.y, r: data.r || 34, col: data.col || "#f43f5e", life: 16, maxLife: 16 });
    shake = Math.max(shake, 6);
  }
  if (data.type === "dash") {
    if (typeof spawnDashGhost !== "undefined") {
      spawnDashGhost(data.x, data.y, data.w, data.h, data.col, data.dir);
    }
  }
  const _canVfxP = window.SS_EFFECTS !== "clean" && particles.length < 380;
  if (data.type === "buff_collect") {
    if (_canVfxP) particles.push({ type: "impact_ring", x: data.x, y: data.y, size: 16, life: 18, maxLife: 18 });
    if (data.targetId === myId && data.buffId) {
      const buffToasts = {
        medkit: ["MEDKIT  •  +50 HP", "#2ecc71"],
        adrenaline: ["ADRENALINE  •  SPEED BOOST", "#facc15"],
        phantom: ["PHANTOM  •  INVISIBLE", "#c084fc"],
        overdrive: ["OVERDRIVE  •  3 FREE DASHES", "#2dd4bf"],
        aegis: ["AEGIS  •  BLOCKS NEXT HIT", "#38bdf8"],
        poison: ["POISON  •  TAKING DAMAGE", "#4ade80"],
        confusion: ["CONFUSION  •  CONTROLS REVERSED", "#f43f5e"],
        frostbite: ["FROSTBITE  •  FROZEN", "#67e8f9"],
        disarm: ["DISARMED  •  NO WEAPONS", "#fb923c"],
        jackinthebox: ["JACK-IN-THE-BOX  •  CURSED BOMB!", "#ef4444"]
      };
      const bt = buffToasts[data.buffId];
      if (bt) {
        _mutatorToast = { text: bt[0], col: bt[1], life: 150, maxLife: 150 };
      }
    }
    if (_canVfxP) {
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * Math.PI * 2;
        particles.push({
          type: "spark",
          x: data.x,
          y: data.y,
          dx: Math.cos(a) * (2.5 + Math.random() * 2.5),
          dy: Math.sin(a) * (2.5 + Math.random() * 2.5),
          size: 3.5,
          col: "#38bdf8",
          life: 22,
          maxLife: 22
        });
      }
    }
  }
  if (data.type === "aegis_break") {
    if (_canVfxP) {
      particles.push({ type: "impact_ring", x: data.x, y: data.y, size: 28, life: 20, maxLife: 20 });
      for (let k = 0; k < 14; k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 2 + Math.random() * 4.5;
        particles.push({
          type: "spark",
          x: data.x,
          y: data.y,
          dx: Math.cos(a) * sp,
          dy: Math.sin(a) * sp - 1.5,
          size: 4,
          col: "#60a5fa",
          life: 24,
          maxLife: 24
        });
      }
    }
    shake = Math.max(shake, 8);
  }
  if (data.type === "poison" && _canVfxP) {
    for (let k = 0; k < 6; k++) {
      particles.push({
        type: "spark",
        x: data.x + (Math.random() - 0.5) * 20,
        y: data.y + (Math.random() - 0.5) * 16,
        dx: (Math.random() - 0.5) * 1.4,
        dy: -1.5 - Math.random() * 1.8,
        size: 4,
        col: "#4ade80",
        life: 20,
        maxLife: 20
      });
    }
  }
  if (data.type === "puff" && _canVfxP) {
    particles.push({ type: "impact_ring", x: data.x, y: data.y, size: 10, life: 16, maxLife: 16 });
    for (let k = 0; k < 7; k++) {
      const side = (k - 3) * 0.9;
      particles.push({
        type: "jump_puff",
        x: data.x + (Math.random() - 0.5) * 14,
        y: data.y + (Math.random() - 0.5) * 4,
        dx: side + (Math.random() - 0.5) * 1.2,
        dy: 0.4 + Math.random() * 1,
        size: 6 + Math.random() * 4,
        life: 20 + Math.floor(Math.random() * 8),
        maxLife: 28
      });
    }
  }
});
function resize() {
  const curDpr = (dpr || 1) * (window.SS_RENDER_SCALE || 1);
  const maxDpr1080 = Math.min(1920 / Math.max(1, window.innerWidth), 1080 / Math.max(1, window.innerHeight));
  const eff = Math.min(curDpr, maxDpr1080);
  const targetW = Math.max(1, Math.round(window.innerWidth * eff));
  const targetH = Math.max(1, Math.round(window.innerHeight * eff));
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;
  canvas.style.width = window.innerWidth + "px";
  canvas.style.height = window.innerHeight + "px";
  if (previewCanvas && lobby && !lobby.classList.contains("hidden")) {
    const pdpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const pw = Math.round(1600 * pdpr);
    const ph = Math.round(900 * pdpr);
    if (previewCanvas.width !== pw) previewCanvas.width = pw;
    if (previewCanvas.height !== ph) previewCanvas.height = ph;
  }
}
window.addEventListener("resize", resize);
resize();
const COSMETIC_EMOJI = {
  hats: { none: "NONE", cap: "CAP", cowboy: "COWBOY", halo: "HALO", rgb: "HEADSET", afro: "AFRO", crown: "CROWN", wizard: "WIZARD", tophat: "TOP HAT", kabuto: "KABUTO", cat: "CAT EARS", duck: "DUCK", propeller: "PROPELLER", knight: "CRUSADER" },
  auras: { none: "NONE", smoke: "SMOKE", fire: "FIRE", frost: "FROST", nature: "NATURE", sparkle: "SPARKLE", hearts: "HEARTS", money: "MONEY", shadow: "SHADOW", void: "VOID", glitch: "GLITCH", matrix: "MATRIX", rainbow: "RAINBOW", electric: "ELECTRIC" },
  perks: { none: "NONE", vampire: "VAMPIRE", scavenger: "SCAVENGER", tank: "TANK", ninja: "NINJA", assassin: "ASSASSIN", acrobat: "ACROBAT", sprinter: "SPRINTER", martial_artist: "MARTIAL ARTIST", demolition: "DEMOLITION" }
};
let _csSelectedChar = selectedPerk || "none";
function renderCosmeticThumb(type, id) {
  const out = document.createElement("canvas");
  out.width = 128;
  out.height = 128;
  const octx = out.getContext("2d");
  if (id === "none") {
    octx.strokeStyle = "#64748b";
    octx.lineWidth = 5;
    octx.beginPath();
    octx.arc(64, 64, 26, 0, Math.PI * 2);
    octx.moveTo(46, 46);
    octx.lineTo(82, 82);
    octx.stroke();
    return out.toDataURL();
  }
  const sc = document.createElement("canvas");
  sc.width = 240;
  sc.height = 240;
  const g = sc.getContext("2d");
  if (type === "hats" && typeof Cosmetics !== "undefined" && Cosmetics.drawHat) {
    const isTall = (id === "halo" || id === "afro" || id === "wizard" || id === "crown" || id === "kabuto");
    const hatY = isTall ? 196 : 168;
    const hatS = isTall ? 3.0 : 3.4;
    g.save();
    g.translate(120, hatY);
    g.scale(hatS, hatS);
    Cosmetics.drawHat(g, id, "#ed4245", false, 1200);
    g.restore();
  } else if (type === "auras" && typeof Cosmetics !== "undefined") {
    g.save();
    g.translate(120, 120);
    g.scale(2.4, 2.4);
    const tmpP = [];
    for (let step = 0; step < 26; step++) {
      const simT = 1000 + step * 55;
      if (Cosmetics.spawnAuraParticles) Cosmetics.spawnAuraParticles(0, 0, id, tmpP, simT);
      for (let pi = tmpP.length - 1; pi >= 0; pi--) {
        const p = tmpP[pi];
        p.x += p.dx || 0;
        p.y += p.dy || 0;
        if (p.l !== void 0) p.l--;
        if (p.l !== void 0 && p.l <= 0) tmpP.splice(pi, 1);
      }
    }
    if (Cosmetics.drawAuraBack) Cosmetics.drawAuraBack(g, id, 2400);
    for (let pi = 0; pi < tmpP.length; pi++) {
      if (Cosmetics.updateAndDrawParticle) Cosmetics.updateAndDrawParticle(g, tmpP[pi]);
    }
    if (Cosmetics.drawAuraFront) Cosmetics.drawAuraFront(g, id, 2400);
    g.restore();
  }
  const imgData = g.getImageData(0, 0, 240, 240).data;
  let minX = 240, minY = 240, maxX = -1, maxY = -1;
  for (let y = 0; y < 240; y++) {
    for (let x = 0; x < 240; x++) {
      if (imgData[(y * 240 + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX >= minX && maxY >= minY) {
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const fit = Math.min(110 / bw, 110 / bh);
    const dw = bw * fit;
    const dh = bh * fit;
    octx.drawImage(sc, minX, minY, bw, bh, (128 - dw) / 2, (128 - dh) / 2, dw, dh);
  }
  return out.toDataURL();
}
function selectCSChar(id) {
  _csSelectedChar = id || "none";
  selectedPerk = _csSelectedChar;
  localStorage.setItem("stickfight_perk", selectedPerk);
  if (window.Profile) window.Profile.saveCosmetics({ perk: selectedPerk });
  document.querySelectorAll("[data-perk]").forEach((b) => b.classList.toggle("active", b.dataset.perk === selectedPerk));
  updateCSDetail(selectedPerk);
}
function updateCSDetail(id) {
  const d = CHARACTER_DATA[id] || CHARACTER_DATA.none;
  const hp = document.getElementById("cs-hp");
  const spd = document.getElementById("cs-spd");
  const agi = document.getElementById("cs-agi");
  if (hp) hp.style.width = d.hp + "%";
  if (spd) spd.style.width = d.spd + "%";
  if (agi) agi.style.width = d.agi + "%";
  const bioName = document.getElementById("cs-bio-name");
  const bioDesc = document.getElementById("cs-bio-desc");
  const bioPerk = document.getElementById("cs-bio-perk");
  if (bioName) bioName.textContent = d.name;
  if (bioDesc) bioDesc.textContent = d.bio;
  if (bioPerk) bioPerk.textContent = "\u26A1 " + d.perk;
  const navPill = document.getElementById("nav-fighter-pill");
  const heroCls = document.getElementById("hero-badge-cls");
  const heroPerk = document.getElementById("hero-badge-perk");
  if (navPill) navPill.textContent = d.name;
  if (heroCls) heroCls.textContent = d.name;
  if (heroPerk) heroPerk.textContent = "\u26A1 " + d.perk;
  document.querySelectorAll(".quick-fighter-name").forEach((el) => { el.textContent = d.name; });
  document.querySelectorAll(".quick-fighter-perk").forEach((el) => { el.textContent = "\u26A1 " + d.perk; });
}
window.cycleLobbyFighter = (dir) => {
  const keysList = Object.keys(CHARACTER_DATA);
  if (!keysList.length) return;
  const curIdx = Math.max(0, keysList.indexOf(selectedPerk || "none"));
  const nextId = keysList[(curIdx + (dir || 1) + keysList.length) % keysList.length];
  selectCSChar(nextId);
};
function populateArmoryLists() {
  const makeButtons = (containerId, type, current) => {
    const container = document.getElementById(containerId);
    if (!container) return;
    const items = COSMETIC_EMOJI[type] || {};
    const attr = type === "hats" ? "hat" : type === "auras" ? "aura" : "perk";
    container.innerHTML = Object.keys(items).map((id) => {
      const desc = type === "perks" ? PERK_DESC[id] || "" : "";
      const thumb = (type === "hats" || type === "auras") ? `<img class="cos-thumb" src="${renderCosmeticThumb(type, id)}" alt="">` : "";
      return `
                <div class="item-row ${id === current ? "active" : ""}">
                    <button class="item-btn" data-${attr}="${id}" title="${desc}">
                        ${thumb}
                        <span class="item-name">${items[id]}</span>
                    </button>
                </div>
            `;
    }).join("");
  };
  makeButtons("hat-list", "hats", selectedHat);
  makeButtons("aura-list", "auras", selectedAura);
  makeButtons("perk-list", "perks", selectedPerk);
}
function applyUnlockedCosmetics() {
  populateArmoryLists();
  document.querySelectorAll(".item-row.locked").forEach((row) => row.classList.remove("locked"));
}
function bindArmoryPickers() {
  document.addEventListener("click", (e) => {
    const hat = e.target.closest("[data-hat]");
    const aura = e.target.closest("[data-aura]");
    const perk = e.target.closest("[data-perk]");
    if (hat) {
      const id = hat.dataset.hat;
      document.querySelectorAll("[data-hat]").forEach((b) => {
        b.classList.remove("active");
        b.closest(".item-row")?.classList.remove("active");
      });
      hat.classList.add("active");
      hat.closest(".item-row")?.classList.add("active");
      selectedHat = id;
      localStorage.setItem("stickfight_hat", selectedHat);
      if (window.Profile) window.Profile.saveCosmetics({ hat: selectedHat });
    }
    if (aura) {
      const id = aura.dataset.aura;
      document.querySelectorAll("[data-aura]").forEach((b) => {
        b.classList.remove("active");
        b.closest(".item-row")?.classList.remove("active");
      });
      aura.classList.add("active");
      aura.closest(".item-row")?.classList.add("active");
      selectedAura = id;
      localStorage.setItem("stickfight_aura", selectedAura);
      if (window.Profile) window.Profile.saveCosmetics({ aura: selectedAura });
    }
    if (perk) {
      if (perk.disabled) return;
      document.querySelectorAll("[data-perk]").forEach((b) => b.classList.remove("active"));
      perk.classList.add("active");
      selectedPerk = perk.dataset.perk;
      localStorage.setItem("stickfight_perk", selectedPerk);
      if (window.Profile) window.Profile.saveCosmetics({ perk: selectedPerk });
    }
  });
}
function showLobbyScreen(user) {
  const saved = window.Profile ? window.Profile.getCosmetics() : {};
  authUser = user || { username: window.Profile ? window.Profile.getName() : "Stickman" };
  if (lobby) lobby.classList.remove("hidden");
  selectedColor = PLAYER_BODY_COLOR;
  selectedHat = localStorage.getItem("stickfight_hat") || saved.hat || "none";
  if (selectedHat === "viking") {
    selectedHat = "none";
    localStorage.setItem("stickfight_hat", "none");
  }
  selectedAura = localStorage.getItem("stickfight_aura") || saved.aura || "none";
  if (selectedAura === "ghost") {
    selectedAura = "none";
    localStorage.setItem("stickfight_aura", "none");
  }
  selectedPerk = localStorage.getItem("stickfight_perk") || saved.perk || "none";
  applyUnlockedCosmetics();
  updateCSDetail(selectedPerk);
  if (typeof resize === "function") {
    resize();
    requestAnimationFrame(() => resize());
  }
  document.querySelectorAll("[data-hat]").forEach((btn) => btn.classList.toggle("active", btn.dataset.hat === selectedHat));
  document.querySelectorAll("[data-aura]").forEach((btn) => btn.classList.toggle("active", btn.dataset.aura === selectedAura));
  document.querySelectorAll("[data-perk]").forEach((btn) => btn.classList.toggle("active", btn.dataset.perk === selectedPerk));
  const nameInput = document.getElementById("playerNameInput");
  if (nameInput && !nameInput.value) {
    nameInput.value = window.Profile ? window.Profile.getName() : "Stickman";
  }
  if (typeof window.scaleLobby === "function") window.scaleLobby();
}
function emitTrainingSelection(changedId) {
  const payload = {};
  if (changedId === "trainingWeapon" && trainingWeapon) payload.weapon = trainingWeapon.value;
  if (changedId === "trainingPerk" && trainingPerk) payload.perk = trainingPerk.value;
  if (changedId === "trainingBuff" && trainingBuff) payload.buff = trainingBuff.value;
  if (changedId === "trainingMap" && trainingMap) payload.mapId = trainingMap.value;
  if (changedId === "dummy") payload.spawnDummy = true;
  if (changedId === "addBot") payload.addBot = true;
  if (changedId === "removeBot") payload.removeBot = true;
  if (changedId === "botDiff") payload.botDiff = window._roomBotDiff || "normal";
  if (changedId === "despawnDummy") payload.despawnDummy = true;
  if (changedId === "toggleJuggernaut") payload.toggleJuggernaut = true;
  if (changedId === "toggleSuddenDeath") payload.toggleSuddenDeath = true;
  if (changedId === "healRefill") payload.healRefill = true;
  if (changedId === "toggleInfAmmo") payload.toggleInfAmmo = true;
  socket.emit("input", { training: payload });
  markInputDirty();
}
[trainingWeapon, trainingPerk, trainingBuff, trainingMap].forEach((el) => {
  if (el) {
    el.addEventListener("change", () => {
      if (!el.value) return;
      const opt = el.options[el.selectedIndex];
      const lbl = opt ? opt.textContent : "";
      emitTrainingSelection(el.id);
      if (el.options[0] && el.options[0].value === "") {
        if (el !== trainingBuff && lbl) el.options[0].textContent = lbl;
        el.selectedIndex = 0;
      }
      el.blur();
      if (canvas) canvas.focus();
    });
    el.addEventListener("keydown", (e) => {
      e.preventDefault();
      el.blur();
    });
  }
});
const trainingAddBot = document.getElementById("trainingAddBot");
const trainingRemBot = document.getElementById("trainingRemBot");
const trainingBotDiff = document.getElementById("trainingBotDiff");
function _syncBotDiffUI(diff) {
  const d = diff === "easy" || diff === "hard" ? diff : "normal";
  window._roomBotDiff = d;
  const lbl = `AI: ${d.toUpperCase()}`;
  const b1 = document.getElementById("bot-diff-btn");
  const b2 = document.getElementById("ffa-bot-diff-btn");
  const b3 = document.getElementById("trainingBotDiff");
  if (b1) b1.textContent = lbl;
  if (b2) b2.textContent = lbl;
  if (b3) b3.textContent = lbl;
}
function _nextBotDiff() {
  const cur = window._roomBotDiff || "normal";
  return cur === "easy" ? "normal" : cur === "normal" ? "hard" : "easy";
}
if (trainingBotDiff) trainingBotDiff.addEventListener("click", () => {
  const next = _nextBotDiff();
  _syncBotDiffUI(next);
  emitTrainingSelection("botDiff");
  trainingBotDiff.blur();
  if (canvas) canvas.focus();
});
if (trainingAddBot) trainingAddBot.addEventListener("click", () => {
  emitTrainingSelection("addBot");
  trainingAddBot.blur();
  if (canvas) canvas.focus();
});
if (trainingRemBot) trainingRemBot.addEventListener("click", () => {
  emitTrainingSelection("removeBot");
  trainingRemBot.blur();
  if (canvas) canvas.focus();
});
if (trainingDummy) trainingDummy.addEventListener("click", () => {
  emitTrainingSelection("dummy");
  trainingDummy.blur();
  if (canvas) canvas.focus();
});
if (trainingDespawnDummy) trainingDespawnDummy.addEventListener("click", () => {
  emitTrainingSelection("despawnDummy");
  trainingDespawnDummy.blur();
  if (canvas) canvas.focus();
});
if (trainingJuggernaut) trainingJuggernaut.addEventListener("click", () => {
  emitTrainingSelection("toggleJuggernaut");
  trainingJuggernaut.blur();
  if (canvas) canvas.focus();
});
if (trainingSuddenDeath) trainingSuddenDeath.addEventListener("click", () => {
  emitTrainingSelection("toggleSuddenDeath");
  trainingSuddenDeath.blur();
  if (canvas) canvas.focus();
});
if (trainingHeal) trainingHeal.addEventListener("click", () => {
  emitTrainingSelection("healRefill");
  trainingHeal.blur();
  if (canvas) canvas.focus();
});
if (trainingInfAmmo) trainingInfAmmo.addEventListener("click", () => {
  window._trainingInfAmmo = !window._trainingInfAmmo;
  trainingInfAmmo.classList.toggle("on", !!window._trainingInfAmmo);
  trainingInfAmmo.textContent = window._trainingInfAmmo ? "\u221E AMMO: ON" : "\u221E AMMO";
  emitTrainingSelection("toggleInfAmmo");
  trainingInfAmmo.blur();
  if (canvas) canvas.focus();
});
if (trainingCollapseBtn && trainingPanel) trainingCollapseBtn.addEventListener("click", () => {
  const collapsed = trainingPanel.classList.toggle("collapsed");
  trainingCollapseBtn.textContent = collapsed ? "SHOW \u25B4" : "HIDE \u25BE";
  trainingCollapseBtn.blur();
  if (canvas) canvas.focus();
});
bindArmoryPickers();
populateArmoryLists();
showLobbyScreen({ username: window.Profile ? window.Profile.getName() : "Stickman" });
document.addEventListener("DOMContentLoaded", () => {
  const nameInput = document.getElementById("playerNameInput");
  if (nameInput) {
    nameInput.value = window.Profile ? window.Profile.getName() : "Stickman";
    nameInput.addEventListener("input", () => {
      if (window.Profile) window.Profile.setName(nameInput.value);
    });
  }
  const hostCreateBtn = document.getElementById("hostCreateBtn");
  if (hostCreateBtn) {
    hostCreateBtn.addEventListener("click", () => {
      const mapSel = document.getElementById("hostMapSelect");
      const maxSel = document.getElementById("hostMaxPlayers");
      const timeSel = document.getElementById("hostTimeLimit");
      const dmMapSel = document.getElementById("hostDmMapSelect");
      const dmKillSel = document.getElementById("hostDmKillLimit");
      const dmTimeSel = document.getElementById("hostDmTimeLimit");
      const mapId = selectedMode === "team" && mapSel && mapSel.value
        ? mapSel.value
        : selectedMode === "deathmatch" && dmMapSel && dmMapSel.value
          ? dmMapSel.value
          : null;
      const opts = selectedMode === "team" ? {
        maxPlayers: maxSel ? parseInt(maxSel.value, 10) : 10,
        timeLimit: timeSel ? parseInt(timeSel.value, 10) : 180
      } : selectedMode === "deathmatch" ? {
        maxPlayers: 10,
        dmKillLimit: dmKillSel ? parseInt(dmKillSel.value, 10) : 25,
        timeLimit: dmTimeSel ? parseInt(dmTimeSel.value, 10) : 300
      } : { maxPlayers: 4, timeLimit: null };
      doJoinRoom(null, "", selectedMode || "ffa", mapId, true, opts);
    });
  }
  const joinCodeInput = document.getElementById("joinCodeInput");
  const joinByCodeBtn = document.getElementById("joinByCodeBtn");
  window.__ssResetJoinBtn = () => {
    if (!joinByCodeBtn) return;
    joinByCodeBtn.disabled = false;
    joinByCodeBtn.textContent = "JOIN ROOM";
    joinByCodeBtn.style.opacity = "";
    joinByCodeBtn.style.cursor = "";
    if (joinByCodeBtn._resetT) {
      clearTimeout(joinByCodeBtn._resetT);
      joinByCodeBtn._resetT = null;
    }
  };
  const doJoinByCode = () => {
    if (joinByCodeBtn && joinByCodeBtn.disabled) return;
    const code = (joinCodeInput ? joinCodeInput.value : "").trim().toUpperCase();
    if (!code) {
      showRoomError("Enter a 6-character room code first.");
      return;
    }
    if (joinByCodeBtn) {
      joinByCodeBtn.disabled = true;
      joinByCodeBtn.textContent = "CONNECTING...";
      joinByCodeBtn.style.opacity = "0.7";
      joinByCodeBtn.style.cursor = "wait";
      joinByCodeBtn._resetT = setTimeout(() => window.__ssResetJoinBtn && window.__ssResetJoinBtn(), 22e3);
    }
    doJoinRoom(code, "", "ffa", null, false);
  };
  if (joinByCodeBtn) joinByCodeBtn.addEventListener("click", doJoinByCode);
  if (joinCodeInput) {
    joinCodeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doJoinByCode();
    });
    const inviteCode = new URLSearchParams(window.location.search).get("room");
    if (inviteCode) {
      if (typeof window.setPlayTab === "function") window.setPlayTab("join");
      joinCodeInput.value = inviteCode.trim().toUpperCase();
      if (joinByCodeBtn) joinByCodeBtn.focus();
    }
  }
  const rematchBtn = document.getElementById("matchRematchBtn");
  if (rematchBtn) {
    rematchBtn.addEventListener("click", () => {
      if (data && data.mode === "deathmatch") {
    ["dm-respawn-center", "dm-action-bar", "dm-weapon-modal"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    });
    const resModal = document.getElementById("dm-results-modal");
    const resTitle = document.getElementById("dmResTitle");
    const resSub = document.getElementById("dmResSub");
    const resBody = document.getElementById("dmResBody");
    const resFoot = document.getElementById("dmResFoot");
    if (resModal && resBody) {
      const rows = Array.isArray(data.dmLeaderboard) ? data.dmLeaderboard : [];
      if (resTitle) resTitle.textContent = rows[0] ? `\uD83C\uDFC6 ${String(rows[0].name || "WINNER").toUpperCase()} WINS!` : "DEATHMATCH COMPLETE";
      if (resSub) resSub.textContent = rows[0] ? `${rows[0].kills} KILLS · FINAL STANDINGS` : "FINAL STANDINGS";
      resBody.innerHTML = rows.map((r, idx) => {
        const kd = r.deaths > 0 ? (r.kills / r.deaths).toFixed(2) : String(r.kills);
        const cls = `${r.id === myId ? "is-me " : ""}${idx === 0 ? "rank-1" : ""}`.trim();
        const medal = idx === 0 ? "\uD83E\uDD47" : idx === 1 ? "\uD83E\uDD48" : idx === 2 ? "\uD83E\uDD49" : `#${idx + 1}`;
        return `<tr class="${cls}"><td>${medal}</td><td>${String(r.name || "Player").replace(/</g, "&lt;")}</td><td class="num">${r.kills}</td><td class="num">${r.deaths}</td><td class="num">${kd}</td></tr>`;
      }).join("");
      resModal.classList.remove("hidden");
      let rem = Math.max(1, data.dmReturnSec || 10);
      if (resFoot) resFoot.textContent = `RETURNING TO WARMUP IN ${rem}s...`;
      if (window._dmResTimer) clearInterval(window._dmResTimer);
      window._dmResTimer = setInterval(() => {
        rem--;
        if (rem <= 0) {
          clearInterval(window._dmResTimer);
          window._dmResTimer = null;
          if (resFoot) resFoot.textContent = "LOADING WARMUP ARENA...";
        } else if (resFoot) {
          resFoot.textContent = `RETURNING TO WARMUP IN ${rem}s...`;
        }
      }, 1000);
    }
    return;
  }
  const modal = document.getElementById("matchOverModal");
      if (modal) modal.classList.add("hidden");
      socket.emit("rematch");
    });
  }
});
function setGameMode(mode) {
  selectedMode = mode;
  document.querySelectorAll(".mode-btn, .b-mode-card").forEach((btn) => {
    const btnMode = btn.id.replace("mode-", "");
    btn.classList.toggle("active", btnMode === mode);
  });
  const summaryEl = document.getElementById("hostModeSummary");
  if (summaryEl) {
    const desc = {
      ffa: "FFA (Up to 4 players) \u2014 49 curated chaos maps, random weapons & events.",
      team: "TEAM (5v5 \u00B7 Red vs Blue) \u2014 6 giant tactical arenas with crate drops & team scoring.",
      deathmatch: "DEATHMATCH (Up to 10 players) \u2014 Timed respawn chaos, loadouts & streak upgrades.",
      training: "Solo sandbox with all 49 maps, weapons, classes, buffs & dummies."
    };
    summaryEl.textContent = desc[mode] || desc.ffa;
  }
  const teamOpts = document.getElementById("hostTeamOptions");
  if (teamOpts) {
    teamOpts.classList.toggle("open", mode === "team");
  }
  const dmOpts = document.getElementById("hostDmOptions");
  if (dmOpts) {
    dmOpts.classList.toggle("open", mode === "deathmatch");
  }
  const maxSel = document.getElementById("hostMaxPlayers");
  if (maxSel) {
    const opts = mode === "team" ? [[4, "2v2 (4 Players)"], [6, "3v3 (6 Players)"], [8, "4v4 (8 Players)"], [10, "5v5 (10 Players)"]] : [[2, "2 Players"], [3, "3 Players"], [4, "4 Players (FFA Max)"]];
    const prevVal = parseInt(maxSel.value, 10);
    maxSel.innerHTML = opts.map(([v, label]) => `<option value="${v}">${label}</option>`).join("");
    maxSel.value = opts.some(([v]) => v === prevVal) ? String(prevVal) : String(opts[opts.length - 1][0]);
  }
}
window.setGameMode = setGameMode;
window.startDirectTraining = () => {
  if (typeof window.closeLobbyDrawer === "function") window.closeLobbyDrawer();
  doJoinRoom(null, "", "training", null, true);
};
function getPlayerName() {
  const inp = document.getElementById("playerNameInput");
  if (inp && inp.value.trim()) {
    const clean = inp.value.trim().slice(0, 16);
    if (window.Profile) window.Profile.setName(clean);
    return clean;
  }
  return window.Profile && window.Profile.getName() || "Stickman";
}
function showRoomError(msg) {
  if (typeof window.__ssResetJoinBtn === "function") window.__ssResetJoinBtn();
  if (!roomErrorDiv) return;
  roomErrorDiv.textContent = msg;
  roomErrorDiv.classList.remove("hidden", "error-fade");
  roomErrorDiv.style.animation = "none";
  roomErrorDiv.offsetHeight;
  roomErrorDiv.style.animation = "";
  setTimeout(() => roomErrorDiv.classList.add("error-fade"), 2200);
  setTimeout(() => roomErrorDiv.classList.add("hidden"), 3e3);
}
function doJoinRoom(roomId, password, mode, mapId, asHost, opts) {
  window._joiningRoom = true;
  if (typeof window._stopMenuDemo === "function") window._stopMenuDemo();
  const playerName = getPlayerName();
  socket.emit("joinRoom", {
    roomId,
    asHost,
    playerName,
    charType: selectedColor,
    charAura: selectedAura || "none",
    charHat: selectedHat || "none",
    charPerk: selectedPerk || "none",
    password: password || "",
    mode: mode || "ffa",
    mapId: mapId || null,
    maxPlayers: opts && opts.maxPlayers || null,
    timeLimit: opts && opts.timeLimit || null,
    dmKillLimit: opts && opts.dmKillLimit || null,
    customStage: opts && opts.customStage || null,
    isEditorTest: !!(opts && opts.isEditorTest)
  });
}
window.playCustomMap = (mapData, opts = {}) => {
  if (!window.CustomMaps) return;
  const stage = window.CustomMaps.toEngineStage(mapData);
  if (!stage) return;
  if (typeof window.closeLobbyDrawer === "function") window.closeLobbyDrawer();
  const mode = opts.mode || (mapData.mode === "team" ? "team" : mapData.mode === "deathmatch" ? "deathmatch" : "training");
  doJoinRoom(null, "", mode, stage.id, true, {
    customStage: stage,
    isEditorTest: !!opts.isEditorTest,
    maxPlayers: opts.maxPlayers || (mode === "team" || mode === "deathmatch" ? 10 : 4),
    timeLimit: opts.timeLimit || (mode === "deathmatch" ? 300 : null),
    dmKillLimit: opts.dmKillLimit || (mode === "deathmatch" ? 25 : null)
  });
};
socket.on("joined", (data) => {
  if (data && data.isMenuDemo) {
    window._isMenuDemo = true;
    myId = data.playerId;
    document.body.classList.add("menu-demo-active");
    if (lobby) lobby.classList.remove("hidden");
    if (gameContainer) {
      gameContainer.classList.remove("hidden");
      gameContainer.style.display = "block";
    }
    resize();
    return;
  }
  window._joiningRoom = false;
  _resetClientMatchState();
  gameState.mode = { type: data.mode || "ffa" };
  if (typeof window.__ssResetJoinBtn === "function") window.__ssResetJoinBtn();
  if (typeof window.closeLobbyDrawer === "function") window.closeLobbyDrawer();
  window._isEditorTest = !!(data && data.isEditorTest);
  const edBackBtn = document.getElementById("editorTestBackBtn");
  if (edBackBtn) edBackBtn.classList.toggle("hidden", !window._isEditorTest);
  myId = data.playerId;
  const roomCode = (data.roomCode || data.roomId || "").toUpperCase();
  window.__ssRoomCode = roomCode;
  const hudCodeWrap = document.getElementById("hud-room-code");
  const hudCodeVal = document.getElementById("hud-room-code-val");
  if (hudCodeVal && roomCode) hudCodeVal.textContent = roomCode;
  if (hudCodeWrap) {
    hudCodeWrap.classList.add("hidden");
  }
  if (data.mode === "deathmatch" && window._dmSelectedWeapon && socket) {
    socket.emit("setDmLoadout", window._dmSelectedWeapon);
  }
  const roomOverlay = document.getElementById("room-lobby-overlay");
  if (roomOverlay) {
    if (data.mode === "ffa" || data.mode === "deathmatch" || data.mode === "training" || window._isEditorTest) {
      roomOverlay.classList.add("hidden");
    } else {
      roomOverlay.classList.remove("hidden");
      const lid = document.getElementById("room-lobby-id");
      if (lid) lid.textContent = "ROOM: #" + roomCode;
      const lmode = document.getElementById("room-lobby-mode");
      if (lmode) lmode.textContent = data.mode.toUpperCase();
    }
  }
  if (data.mode !== "team") {
    if (lobby) lobby.classList.add("hidden");
    gameContainer.classList.remove("hidden");
    gameContainer.style.display = "block";
    resize();
    enterGameMode();
  } else {
    gameContainer.style.display = "none";
    if (lobby) lobby.classList.add("hidden");
  }
  toggleLeaveButton(true);
  if (data.mode === "ffa" || data.mode === "training") {
    if (roomOverlay) roomOverlay.classList.add("hidden");
    if (lobby) lobby.classList.add("hidden");
    gameContainer.classList.remove("hidden");
    gameContainer.style.display = "block";
    resize();
    enterGameMode();
  }
});
socket.on("roomInfo", (info) => {
  if (window._isEditorTest || window._isMenuDemo) return;
  if (trainingPanel) trainingPanel.style.display = info.mode === "training" ? "block" : "none";
  if (info.mode === "training") {
    const lobbyCard = document.getElementById("lobby-overlay");
    const roomOverlay = document.getElementById("room-lobby-overlay");
    if (lobbyCard) lobbyCard.classList.add("hidden");
    if (roomOverlay) roomOverlay.classList.add("hidden");
    const tsbHide = document.getElementById("team-scoreboard");
    if (tsbHide) tsbHide.classList.add("hidden");
    return;
  }
  window._roomMaxPlayers = info.maxPlayers || ((info.mode === "team" || info.mode === "deathmatch") ? 10 : 8);
  window._roomMapList = Array.isArray(info.mapList) ? info.mapList : [];
  window._roomPlayers = Array.isArray(info.players) ? info.players : [];
  window._isRoomHost = info.ownerId === myId || (socket && info.ownerId === socket.id) || !!(window.__ssSocket && window.__ssSocket._role === "host");
  window._roomBotCount = info.botCount || 0;
  const lobRemBtn = document.getElementById("remove-bot-btn");
  if (lobRemBtn) lobRemBtn.style.opacity = window._roomBotCount > 0 ? "1" : "0.45";
  const isHost = info.ownerId === myId || socket && info.ownerId === socket.id || !!(window.__ssSocket && window.__ssSocket._role === "host");
  const isHostRow = isHost;
  const hostControls = document.getElementById("host-controls");
  const waitingHostEl = document.getElementById("lobby-waiting-host");
  const isTeamMode = info.mode === "team";
  if (hostControls) hostControls.style.display = !isHost ? "none" : "grid";
  const redPlayers = document.getElementById("lobby-red-players");
  const bluePlayers = document.getElementById("lobby-blue-players");
  const perkLabel = (id) => {
    switch (id || "none") {
      case "tank": return "Tank";
      case "assassin": return "Assassin";
      case "acrobat": return "Acrobat";
      case "scavenger": return "Scavenger";
      case "sprinter": return "Sprinter";
      case "vampire": return "Vampire";
      case "martial_artist": return "Martial Artist";
      case "demolition": return "Demolition";
      case "ninja": return "Ninja";
      default: return "Survivor";
    }
  };
  const escapeHtml = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const playersAll = Array.isArray(info.players) ? info.players : [];
  const isSelf = (p) => p && (p.id === myId || (socket && p.id === socket.id));
  const redList = [], blueList = [], specList = [];
  playersAll.forEach((p) => {
    if (p.team === "red") redList.push(p);
    else if (p.team === "blue") blueList.push(p);
    else specList.push(p);
  });
  const pinSelfTop = (arr) => arr.sort((a, b) => (isSelf(a) ? -1 : isSelf(b) ? 1 : 0));
  pinSelfTop(redList);
  pinSelfTop(blueList);
  const redC = redList.length;
  const blueC = blueList.length;
  const specC = specList.length;
  const teamCapSlot = Math.max(1, Math.floor((info.maxPlayers || 10) / 2));
  const buildTeamList = (cont, list, team, showEmptySlots) => {
    if (!cont) return;
    const existingById = new Map();
    cont.querySelectorAll(".lobby-player-row[data-pid]").forEach((el) => {
      existingById.set(el.getAttribute("data-pid"), el);
    });
    const wantedIds = new Set(list.map((p) => p.id));
    existingById.forEach((el, pid) => {
      if (!wantedIds.has(pid)) el.remove();
    });
    // Remove empty slots temporarily before ordering player rows
    cont.querySelectorAll(".lobby-empty-slot").forEach((el) => el.remove());
    let prevNode = null;
    list.forEach((p) => {
      const meRow = isSelf(p);
      const bDiff = p.botDiff === "easy" || p.botDiff === "hard" ? p.botDiff : "normal";
      const diffCol = bDiff === "easy" ? "#4ade80" : bDiff === "hard" ? "#f87171" : "#fbbf24";
      const diffLbl = bDiff === "normal" ? "Med" : bDiff === "easy" ? "Easy" : "Hard";
      const pPerk = meRow && window._lobbyLocalPerk ? window._lobbyLocalPerk : (p.perk || "none");
      const pPerkLbl = perkLabel(pPerk);
      let row = existingById.get(p.id);
      if (!row) {
        row = document.createElement("div");
        row.className = "lobby-player-row" + (meRow ? " is-me" : "");
        row.setAttribute("data-pid", p.id);
        row.setAttribute("data-team", team || "");
        row.innerHTML = `<div class="p-char-box"><canvas class="p-char-preview" width="78" height="88"></canvas></div>
                         <div class="p-info">
                           <div class="p-name-line">
                             <span class="p-name" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</span>
                           </div>
                           <div class="p-class-sub">${escapeHtml(pPerkLbl)}</div>
                         </div>
                         <div class="p-right">
                           ${p.isBot ? `<button type="button" class="p-bot-badge p-bot-diff-pill" data-bot-id="${p.id}" data-bot-diff="${bDiff}" title="${isHostRow ? "Click to change bot difficulty" : ""}" style="color:${diffCol};border-color:${diffCol}55;cursor:${isHostRow ? "pointer" : "default"};">${diffLbl}</button>${isHostRow ? `<button type="button" class="p-bot-x" data-bot-id="${p.id}" title="Remove bot">&times;</button>` : ""}` : ""}
                           ${p.id === info.ownerId ? '<div class="p-crown" title="Host">\u{1F451}</div>' : ""}
                         </div>`;
        if (p.isBot && isHostRow) {
          const pill = row.querySelector(".p-bot-diff-pill");
          if (pill) {
            pill.addEventListener("click", (e) => {
              e.stopPropagation();
              const cur = pill.getAttribute("data-bot-diff") || "normal";
              const next = cur === "easy" ? "normal" : cur === "normal" ? "hard" : "easy";
              socket.emit("setBotDifficulty", { botId: p.id, diff: next });
            });
          }
          const xBtn = row.querySelector(".p-bot-x");
          if (xBtn) {
            xBtn.addEventListener("click", (e) => {
              e.stopPropagation();
              socket.emit("removeBot", { botId: p.id });
            });
          }
        }
      } else {
        row.classList.toggle("is-me", meRow);
        if (row.getAttribute("data-team") !== (team || "")) row.setAttribute("data-team", team || "");
        const nameEl = row.querySelector(".p-name");
        if (nameEl && nameEl.textContent !== String(p.name || "")) {
          nameEl.textContent = p.name || "";
          nameEl.title = p.name || "";
        }
        const subEl = row.querySelector(".p-class-sub");
        if (subEl && subEl.textContent !== pPerkLbl) subEl.textContent = pPerkLbl;
        const pill = row.querySelector(".p-bot-diff-pill");
        if (pill && pill.getAttribute("data-bot-diff") !== bDiff) {
          pill.setAttribute("data-bot-diff", bDiff);
          pill.textContent = diffLbl;
          pill.style.color = diffCol;
          pill.style.borderColor = `${diffCol}55`;
        }
        const rightSlot = row.querySelector(".p-right");
        const crown = row.querySelector(".p-crown");
        if (p.id === info.ownerId && !crown && rightSlot) {
          const cEl = document.createElement("div");
          cEl.className = "p-crown";
          cEl.title = "Host";
          cEl.textContent = "\u{1F451}";
          rightSlot.appendChild(cEl);
        } else if (p.id !== info.ownerId && crown) {
          crown.remove();
        }
      }
      // Keep order without detaching already-correctly-placed nodes
      const expectedNext = prevNode ? prevNode.nextSibling : cont.firstChild;
      if (row !== expectedNext) cont.insertBefore(row, expectedNext);
      prevNode = row;
    });
    if (showEmptySlots && list.length < teamCapSlot) {
      const empties = teamCapSlot - list.length;
      for (let i = 0; i < empties; i++) {
        if (isHostRow) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `lobby-empty-slot ${team}`;
          btn.textContent = "+ Add Bot";
          btn.addEventListener("click", () => socket.emit("addBot", { team }));
          cont.appendChild(btn);
        } else {
          const div = document.createElement("div");
          div.className = "lobby-empty-slot";
          div.textContent = "Empty";
          cont.appendChild(div);
        }
      }
    }
  };
  buildTeamList(redPlayers, redList, "red", true);
  buildTeamList(bluePlayers, blueList, "blue", true);
  // Store latest lobby snapshot for live character previews
  const meLobby = playersAll.find((p) => isSelf(p)) || null;
  const myTeam = meLobby ? (meLobby.team || null) : null;
  window._myLobbyTeam = myTeam;
  if (meLobby && window._lobbyLocalPerk && meLobby.perk === window._lobbyLocalPerk) {
    window._lobbyLocalPerk = null;
  }
  const activeMyPerk = window._lobbyLocalPerk || (meLobby && meLobby.perk) || (typeof localStorage !== "undefined" && localStorage.getItem("stickstrike_perk")) || "none";
  window._lobbyPreviewState = { info, redList, blueList, meLobby, myTeam, isTeamMode };
  // Center class select
  const selfClsSel = document.getElementById("lobby-self-class-select");
  if (selfClsSel) {
    if (selfClsSel.value !== activeMyPerk) selfClsSel.value = activeMyPerk;
    if (!selfClsSel._bound) {
      selfClsSel._bound = true;
      selfClsSel.addEventListener("change", () => {
        const val = selfClsSel.value;
        window._lobbyLocalPerk = val;
        try { localStorage.setItem("stickstrike_perk", val); } catch {}
        const myRowSub = document.querySelector("#room-lobby-overlay .lobby-player-row.is-me .p-class-sub");
        if (myRowSub) myRowSub.textContent = perkLabel(val);
        if (typeof socket !== "undefined" && socket) socket.emit("changePerk", val);
      });
    }
  }
  // Center big preview spectator / team border state
  const prevCard = document.getElementById("lobby-self-preview-card");
  if (prevCard) {
    prevCard.classList.toggle("is-spectator", isTeamMode && myTeam === null);
    prevCard.classList.toggle("team-red", myTeam === "red");
    prevCard.classList.toggle("team-blue", myTeam === "blue");
  }
  // Single-line spectators bar
  const specNamesEl = document.getElementById("lobby-spec-names");
  if (specNamesEl) {
    const names = specList.map((s) => s.name || "Player");
    specNamesEl.textContent = names.length ? `· ${names.join(", ")}` : "";
    specNamesEl.title = names.length ? names.join(", ") : "";
  }
  // Update FFA bottom class bar (kept intact for non-team modes)
  const ffaBar = document.getElementById("lobby-ffa-class-bar");
  if (ffaBar) {
    if (!isTeamMode) {
      ffaBar.style.display = "flex";
      const clsList = [["none","SURVIVOR"],["tank","TANK"],["assassin","ASSASSIN"],["acrobat","ACROBAT"],["scavenger","SCAVENGER"],["sprinter","SPRINTER"],["vampire","VAMPIRE"],["martial_artist","MARTIAL"],["demolition","DEMO"],["ninja","NINJA"]];
      ffaBar.innerHTML = "";
      clsList.forEach(([id, lb]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ffa-class-btn" + (activeMyPerk === id ? " active" : "");
        b.textContent = lb;
        b.addEventListener("click", () => {
          window._lobbyLocalPerk = id;
          try { localStorage.setItem("stickstrike_perk", id); } catch {}
          if (typeof socket !== "undefined" && socket) socket.emit("changePerk", id);
        });
        ffaBar.appendChild(b);
      });
    } else {
      ffaBar.style.display = "none";
    }
  }
  if (typeof window._ensureLobbyCharPreviewLoop === "function") {
    window._ensureLobbyCharPreviewLoop();
  }
  const redCntEl = document.getElementById("lobby-red-count");
  const blueCntEl = document.getElementById("lobby-blue-count");
  const specCntEl = document.getElementById("lobby-spec-count");
  const partCntEl = document.getElementById("lobby-participant-count");
  const teamCap = Math.max(1, Math.floor((window._roomMaxPlayers || 10) / 2));
  if (redCntEl) redCntEl.textContent = `${redC}/${teamCap}`;
  if (blueCntEl) blueCntEl.textContent = `${blueC}/${teamCap}`;
  if (specCntEl) specCntEl.textContent = `${specC}`;
  const lobbyMapSelect2 = document.getElementById("lobby-map-select");
  if (lobbyMapSelect2) {
    const teamGroup = lobbyMapSelect2.querySelector('optgroup[label="TEAM MATCH"]');
    const generalGroup = lobbyMapSelect2.querySelector('optgroup[label="GENERAL (FFA/TRAIN)"]');
    if (info.mode === "team") {
      if (teamGroup) teamGroup.style.display = "";
      if (generalGroup) generalGroup.style.display = "none";
    } else if (info.mode === "ffa" || info.mode === "training") {
      if (teamGroup) teamGroup.style.display = "none";
      if (generalGroup) generalGroup.style.display = "";
    }
  }
  if (!isHost && info.settings) {
    const mapSelect = document.getElementById("lobby-map-select");
    const timeSelect = document.getElementById("lobby-time-select");
    if (mapSelect) mapSelect.value = info.settings.mapId;
    if (timeSelect) timeSelect.value = info.settings.timeLimit;
  }
  const joinRedBtn = document.querySelector(".join-team-btn.red");
  const joinBlueBtn = document.querySelector(".join-team-btn.blue");
  const joinSpecBtn = document.getElementById("lobby-spectate-btn");
  if (joinRedBtn) joinRedBtn.disabled = myTeam === "red";
  if (joinBlueBtn) joinBlueBtn.disabled = myTeam === "blue";
  if (joinSpecBtn) joinSpecBtn.disabled = myTeam === null;
  const startBtn = document.getElementById("lobby-start-btn");
  if (waitingHostEl) waitingHostEl.style.display = isHost ? "none" : "flex";
  if (startBtn) {
    if (!isHost) {
      startBtn.style.display = "none";
    } else {
      startBtn.style.display = "inline-flex";
      const playerCount2 = info.players.length;
      if (info.mode === "team") {
        const redCount = info.players.filter((p) => p.team === "red").length;
        const blueCount = info.players.filter((p) => p.team === "blue").length;
        if (playerCount2 < 2) {
          startBtn.disabled = true;
          startBtn.textContent = "NEED 2+ PLAYERS";
        } else if (redCount < 1 || blueCount < 1) {
          startBtn.disabled = true;
          startBtn.textContent = "WAITING FOR TEAMS";
        } else {
          startBtn.disabled = false;
          startBtn.textContent = "START MATCH";
        }
      } else {
        startBtn.disabled = false;
        startBtn.textContent = "START MATCH";
      }
    }
  }
  if (info.botDifficulty) _syncBotDiffUI(info.botDifficulty);
  const isPlayingState = info.state === "PLAYING" || info.state === "COUNTDOWN";
  const playerCount = info.players ? info.players.length : 0;
  let teamsReady = true;
  if (info.mode === "team") {
    const redCount = info.players.filter((p) => p.team === "red").length;
    const blueCount = info.players.filter((p) => p.team === "blue").length;
    teamsReady = redCount >= 1 && blueCount >= 1;
  }
  const hasEnoughPlayers = playerCount >= 2;
  if (info.mode === "team" && (info.state === "PLAYING" || info.state === "COUNTDOWN") && info.ownerId === myId) {
    if (playerCount < 2 || !teamsReady) {
      socket.emit("returnToLobby");
    }
  }
  const isWarmupLike = info.mode === "ffa" || info.mode === "deathmatch";
  const shouldEnterGame = isWarmupLike || isPlayingState && hasEnoughPlayers && teamsReady;
  if (shouldEnterGame) {
    const roomOverlay = document.getElementById("room-lobby-overlay");
    if (roomOverlay) roomOverlay.classList.add("hidden");
    if (lobby) lobby.classList.add("hidden");
    toggleLeaveButton(true);
    if (gameContainer) {
      gameContainer.classList.remove("hidden");
      gameContainer.style.display = "block";
    }
    resize();
    enterGameMode();
  } else {
    const roomOverlay = document.getElementById("room-lobby-overlay");
    if (roomOverlay) {
      if (isWarmupLike) {
        roomOverlay.classList.add("hidden");
      } else {
        roomOverlay.classList.remove("hidden");
        const idEl = document.getElementById("room-lobby-id");
        const modeEl = document.getElementById("room-lobby-mode");
        if (idEl) {
          const displayCode = (window.__ssRoomCode || info.roomCode || info.id || info.roomId || "default").toUpperCase();
          idEl.textContent = "Room: #" + displayCode;
        }
        if (modeEl) modeEl.textContent = info.mode.toUpperCase();
      }
    }
    if (!isWarmupLike) {
      if (gameContainer) gameContainer.style.display = "none";
      if (lobby) lobby.classList.add("hidden");
      toggleLeaveButton(false);
    } else {
      if (lobby) lobby.classList.add("hidden");
      if (gameContainer) {
        gameContainer.classList.remove("hidden");
        gameContainer.style.display = "block";
      }
      resize();
      toggleLeaveButton(true);
    }
  }
  const scoreboard = document.getElementById("team-scoreboard");
  if (info.mode === "team" && (info.state === "PLAYING" || info.state === "COUNTDOWN" || info.state === "GAME_OVER")) {
    scoreboard.classList.remove("hidden");
    const scoreRed = document.getElementById("score-red");
    const scoreBlue = document.getElementById("score-blue");
    if (scoreRed) scoreRed.textContent = info.teamScores ? info.teamScores.red : 0;
    if (scoreBlue) scoreBlue.textContent = info.teamScores ? info.teamScores.blue : 0;
  } else if (scoreboard) {
    scoreboard.classList.add("hidden");
  }
});
socket.on("hostStartError", (msg) => {
  if (typeof showRoomError === "function") showRoomError(msg || "Cannot start yet");
  else alert(msg || "Cannot start yet");
});
const lobbyMapSelect = document.getElementById("lobby-map-select");
if (lobbyMapSelect && !lobbyMapSelect.querySelector('option[value="none"]')) {
  const placeholder = document.createElement("option");
  placeholder.value = "none";
  placeholder.textContent = "--- CHOOSE MAP ---";
  lobbyMapSelect.prepend(placeholder);
  lobbyMapSelect.value = "none";
}
window.joinTeam = function(team) {
  const target = team || null;
  if (window._myLobbyTeam === target) return;
  socket.emit("selectTeam", target);
};
document.getElementById("shuffle-teams-btn")?.addEventListener("click", () => socket.emit("shuffleTeams"));
document.getElementById("reset-teams-btn")?.addEventListener("click", () => socket.emit("resetTeams"));
document.getElementById("add-bot-btn")?.addEventListener("click", () => socket.emit("addBot"));
document.getElementById("remove-bot-btn")?.addEventListener("click", () => socket.emit("removeBot"));
document.getElementById("bot-diff-btn")?.addEventListener("click", () => {
  const next = _nextBotDiff();
  _syncBotDiffUI(next);
  socket.emit("setBotDifficulty", next);
});
document.getElementById("ffa-bot-diff-btn")?.addEventListener("click", () => {
  const next = _nextBotDiff();
  _syncBotDiffUI(next);
  socket.emit("setBotDifficulty", next);
  if (canvas) canvas.focus();
});
document.getElementById("ffa-add-bot-btn")?.addEventListener("click", () => {
  socket.emit("addBot");
  if (canvas) canvas.focus();
});
document.getElementById("ffa-remove-bot-btn")?.addEventListener("click", () => {
  socket.emit("removeBot");
  if (canvas) canvas.focus();
});
document.getElementById("lobby-start-btn")?.addEventListener("click", () => {
  socket.emit("startGame");
});
document.getElementById("lobby-map-select")?.addEventListener("change", (e) => {
  socket.emit("updateRoomSettings", { mapId: e.target.value });
});
document.getElementById("lobby-time-select")?.addEventListener("change", (e) => {
  socket.emit("updateRoomSettings", { timeLimit: e.target.value });
});
socket.on("r", (t) => {
  const now = performance.now();
  const currentDelta = now - t;
  ping = ping === 0 ? currentDelta : ping * 0.8 + currentDelta * 0.2;
});
setInterval(() => {
  socket.emit("p", performance.now(), Math.round(ping || 0));
}, 1500);
const _pillWCache = new Map();
let _lowFpsStreak = 0;
let _highFpsStreak = 0;
let _autoQCooldownUntil = 0;
let _lastTabResumeAt = 0;
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    _lastTabResumeAt = performance.now();
    try { explosions.length = 0; } catch {}
    try { particles.length = 0; } catch {}
    try { shells.length = 0; } catch {}
    try { ghostTrails.length = 0; } catch {}
    try { flyingPickups.length = 0; } catch {}
    try { if (typeof hitPopups !== "undefined") hitPopups.length = 0; } catch {}
    try { snapBuffer.length = 0; } catch {}
    shake = 0;
    lastDrawTime = performance.now();
  }
  _lowFpsStreak = 0;
  _highFpsStreak = 0;
});
window.addEventListener("focus", () => {
  _lastTabResumeAt = performance.now();
  _lowFpsStreak = 0;
  _highFpsStreak = 0;
});
const chatBubbles = new Map();
let _finalKillCam = null;
let _localDeathCam = null;
let _sdVisualAlpha = 0;
let _sdVisualInset = 0;
let _specTargetId = null;
let _specHitboxes = [];
function getSpectatableList() {
  const me = gameState.fighters.find((f) => f.id === myId);
  const alive = gameState.fighters.filter((f) => !f.isDead && !f.spec && f.id !== myId);
  if (gameState.mode && gameState.mode.type === "team" && me && me.team) {
    const mates = alive.filter((f) => f.team === me.team);
    if (mates.length > 0) return mates;
  }
  return alive;
}
function cycleSpecTarget(dir) {
  const list = getSpectatableList();
  if (!list.length) {
    _specTargetId = null;
    return;
  }
  const idx = list.findIndex((f) => f.id === _specTargetId);
  const nextIdx = idx < 0 ? 0 : (idx + dir + list.length) % list.length;
  _specTargetId = list[nextIdx].id;
}
socket.on("chatMessage", (data) => {
  if (window._isMenuDemo) return;
  const bubbleKey = data.id || data.name;
  if (bubbleKey && data.text) {
    const tNow = performance.now();
    chatBubbles.set(bubbleKey, { text: String(data.text).slice(0, 60), color: data.color || "#38bdf8", createdAt: tNow, until: tNow + 4800 });
  }
  const msgEl = document.createElement("div");
  msgEl.className = "chat-msg";
  const nameSpan = document.createElement("strong");
  nameSpan.style.color = data.color;
  nameSpan.textContent = data.name + ": ";
  const textNode = document.createTextNode(data.text);
  msgEl.appendChild(nameSpan);
  msgEl.appendChild(textNode);
  chatMessagesDiv.appendChild(msgEl);
  if (chatMessagesDiv.childElementCount > 20) chatMessagesDiv.removeChild(chatMessagesDiv.firstChild);
  chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
  setTimeout(() => msgEl.classList.add("faded"), 1e4);
});
socket.on("stageUpdate", (data) => {
  if (window._isMenuDemo) {
    window._demoFadeOutAt = 0;
    window._demoFadeInAt = performance.now();
  }
  if (typeof snapBuffer !== "undefined") {
    snapBuffer.length = 0;
    snapClockOffset = null;
    snapInterpActive = false;
  }
  if (typeof data.st === "number") window._curStageSeq = data.st;
  gameState.stageId = data.id;
  gameState.stageName = data.name || data.id || "";
  gameState.stageTheme = data.theme;
  gameState.stageHazard = data.hazard;
  gameState.stageMutator = data.mutator || null;
  gameState.stageDefaultWeapon = data.defaultWeapon || null;
  if (window.applyStageAtmosphere) window.applyStageAtmosphere(data.theme);
  WORLD_W = data.worldW || 1600;
  WORLD_H = data.worldH || 800;
  const dmResModal = document.getElementById("dm-results-modal");
  if (dmResModal) dmResModal.classList.add("hidden");
  if (window._dmResTimer) { clearInterval(window._dmResTimer); window._dmResTimer = null; }
  gameState.gravity = data.gravity || 0.7;
  gameState.windDir = 0;
  gameState.suddenDeath = 0;
  gameState.roundTimeLeft = null;
  _sdVisualAlpha = 0;
  _sdVisualInset = 0;
  _finalKillCam = null;
  _localDeathCam = null;
  gameState.blackHole = null;
  gameState.portals = null;
  gameState.hotPotato = null;
  gameState.hazards = {};
  if (window._initClientIce) window._initClientIce(WORLD_W, WORLD_H, data.platforms, data.iceCarves);
  if (typeof _lightningBolts !== "undefined") _lightningBolts.length = 0;
  if (window._specialVfx) window._specialVfx.length = 0;
  if (window._surfaceDecals) window._surfaceDecals.length = 0;
  if (window._dashGhosts) window._dashGhosts.length = 0;
  if (typeof _localPhys !== "undefined") {
    _localPhys.active = false;
    _localPhys.acc = 0;
  }
  if (typeof _mapBanner !== "undefined" && (data.name || data.id)) {
    _mapBanner.name = String(data.name || data.id).replace(/_/g, " ").toUpperCase();
    _mapBanner.life = 170;
  }
  gameState.platforms = data.platforms || [];
  gameState.spikes = data.spikes || [];
  gameState.decors = data.decors || [];
  if (data.mode) {
    gameState.mode = { type: data.mode };
  }
  const activeMode = data.mode || gameState.mode && gameState.mode.type || "ffa";
  if (trainingPanel) trainingPanel.style.display = activeMode === "training" ? "block" : "none";
  stopLoop("lava");
  stopLoop("thorns");
  if (data.hazard === "lava") playSound("lava", true);
  if (data.hazard === "saws") playSound("thorns", true);
  particles = [];
  debris = [];
  shells = [];
  ghostTrails = [];
  explosions = [];
  flyingPickups = [];
  damageNumbers.length = 0;
  chatBubbles.clear();
  if (window._bumperFlashes) window._bumperFlashes.length = 0;
  const myPlayer = gameState.fighters.find((f) => f.id === myId);
  if (myPlayer) {
    camX = myPlayer.x;
    camY = myPlayer.y;
  } else {
    camX = WORLD_W / 2;
    camY = WORLD_H / 2;
  }
  if (data.isJuggernaut) {
    announcement.textContent = "JUGGERNAUT EVENT!";
    announcement.style.color = "#ed4245";
    announcement.classList.remove("hidden");
    setTimeout(() => announcement.classList.add("hidden"), 3500);
  } else {
    announcement.style.color = "var(--primary)";
  }
});
const INTERP_DELAY_MS = 100;
const SNAP_BUF_MAX = 48;
const snapBuffer = [];
let snapClockOffset = null;
let snapInterpActive = false;
socket.on("platforms", (list) => {
  if (!Array.isArray(list)) return;
  const prev = gameState.platforms || [];
  for (let i = 0; i < list.length; i++) {
    const old = prev[i];
    if (old && (list[i].dx || list[i].dy || list[i].rotSpeed || list[i].type === "rotating")) {
      if (old.x !== void 0) list[i].x = old.x;
      if (old.y !== void 0) list[i].y = old.y;
      if (old.targetX !== void 0) list[i].targetX = old.targetX;
      if (old.targetY !== void 0) list[i].targetY = old.targetY;
      if (old._rotAngle !== void 0) list[i]._rotAngle = old._rotAngle;
      if (old.targetRotAngle !== void 0) list[i].targetRotAngle = old.targetRotAngle;
    }
  }
  gameState.platforms = list;
});
const damageNumbers = [];
const killFeed = [];
const _mapBanner = { name: "", life: 0 };
let _multiKillToast = { text: "", life: 0, maxLife: 90 };
let _mutatorToast = { text: "", col: "#fbbf24", life: 0, maxLife: 110 };
const _lightningBolts = [];
let _myKillStreak = 0;
let _myLastKillTs = 0;
const _localPhys = {
  active: false,
  x: 0,
  y: 0,
  prevX: 0,
  prevY: 0,
  dx: 0,
  dy: 0,
  w: 24,
  h: 56,
  grounded: false,
  jumping: true,
  isCrouching: false,
  onWall: false,
  wallDir: 0,
  upReleased: true,
  dashReleased: true,
  jumpCount: 0,
  facing: 1,
  dashTimer: 0,
  dashCooldown: 0,
  ackFps: -1,
  acc: 0
};
function stepLocalGuestPhysics(f, dt) {
  const isLocalHost = window.__ssSocket && window.__ssSocket._role === "host";
  if (isLocalHost || !f || f.isDead || f.spec || gameState.countdown > 0 || f.ice || f.isHarpoonPulled || f.pw || f.jackTimer > 0) {
    _localPhys.active = false;
    return;
  }
  const fpsSeq = f._forcePosSeq || 0;
  if (!_localPhys.active || _localPhys.ackFps !== fpsSeq) {
    _localPhys.active = true;
    _localPhys.ackFps = fpsSeq;
    _localPhys.x = f.targetX !== void 0 ? f.targetX : f.x;
    _localPhys.y = f.targetY !== void 0 ? f.targetY : f.y;
    _localPhys.prevX = _localPhys.x;
    _localPhys.prevY = _localPhys.y;
    _localPhys.dx = 0;
    _localPhys.dy = f.dy || 0;
    _localPhys.w = f.jg ? 36 : 24;
    _localPhys.h = f.jg ? f.isCrouching ? 56 : 84 : f.isCrouching ? 36 : 56;
    _localPhys.grounded = !!f.grounded;
    _localPhys.jumping = !_localPhys.grounded;
    _localPhys.isCrouching = !!f.isCrouching;
    _localPhys.onWall = false;
    _localPhys.wallDir = 0;
    _localPhys.upReleased = true;
    _localPhys.dashReleased = true;
    _localPhys.jumpCount = 0;
    _localPhys.dashTimer = 0;
    _localPhys.dashCooldown = f.dashCd || 0;
    _localPhys.acc = 0;
  }
  const grav = (gameState.gravity || 0.7) * (f.lowGrav ? 0.28 : 1);
  const perk = f.perk || "none";
  const PERK_SPD = { tank: 0.9, assassin: 1.26, acrobat: 1.16, scavenger: 1, sprinter: 1.38, vampire: 1.02, martial_artist: 1.04, demolition: 0.95, ninja: 1.3 };
  const PERK_JMP = { tank: 0.9, assassin: 1.08, acrobat: 1.15, scavenger: 0.97, sprinter: 1.1, vampire: 1.02, martial_artist: 1.05, demolition: 0.96, ninja: 1.15 };
  const PERK_DCD = { tank: 1.2, assassin: 0.78, acrobat: 0.8, scavenger: 1, sprinter: 0.85, vampire: 0.92, martial_artist: 0.85, demolition: 1.1, ninja: 0.75 };
  let speedMult = PERK_SPD[perk] || 1;
  let dashCdMult = PERK_DCD[perk] || 1;
  if (f.jg) {
    speedMult = 0.72;
    dashCdMult = 1.6;
  }
  if (f.adrenaline > 0) speedMult *= 1.4;
  if (gameState.hotPotato && gameState.hotPotato.id === myId) speedMult *= 1.25;
  const jumpMult = PERK_JMP[perk] || 1;
  const extraJumps = perk === "acrobat" ? 1 : 0;
  let wepSpdMult = 1;
  if (f.weapon && f.weapon.type === "hammer" && f.hammerCharge > 0) {
    wepSpdMult = 1 - 0.45 * Math.min(1, f.hammerCharge);
  } else if (f.weapon && f.weapon.type === "harpoon" && f.harpoonTether && f.harpoonTether.ph === "m" && f.harpoonTether.r > 0) {
    wepSpdMult = 0.7;
  }
  let inLeft = isActionDown("left");
  let inRight = isActionDown("right");
  let inUp = isActionDown("jump");
  let inDown = isActionDown("crouch");
  const inDash = isActionDown("dash");
  if (f.confusion) {
    const tl = inLeft, tu = inUp;
    inLeft = inRight;
    inRight = tl;
    inUp = inDown;
    inDown = tu;
  }
  if (perk === "scavenger" && !f.weapon && !f.jg && gameState.pickups && gameState.pickups.length > 0) {
    const moveDir = inRight ? 1 : inLeft ? -1 : 0;
    if (moveDir !== 0) {
      for (let i = 0; i < gameState.pickups.length; i++) {
        const p = gameState.pickups[i];
        if (!p || p.type === "__capsule__" || p.capsuleType || p.type === "blood_orb") continue;
        const ddx = p.x + 20 - (_localPhys.x + _localPhys.w / 2);
        const ddy = p.y + 12 - (_localPhys.y + _localPhys.h / 2);
        if (ddx * moveDir > 0 && ddx * ddx + ddy * ddy <= 480 * 480) {
          speedMult *= 1.15;
          break;
        }
      }
    }
  }
  const plats = gameState.platforms || [];
  const boxes = gameState.boxes || [];
  const curW = WORLD_W || 1600;
  if (_localPhys.grounded && _localPhys.restingPlat && !_localPhys.restingPlat._gone) {
    const rp = _localPhys.restingPlat;
    if (rp._physX !== void 0 && rp._physY !== void 0 && !rp._rotAngle) {
      const pdx = rp.x - rp._physX;
      const pdy = rp.y - rp._physY;
      if (Math.abs(pdx) < 40 && Math.abs(pdy) < 40) {
        _localPhys.x += pdx;
        _localPhys.y += pdy;
      }
    }
  }
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (p) {
      p._physX = p.x;
      p._physY = p.y;
    }
  }
  _localPhys.acc += Math.min(dt, 0.05);
  const FIXED_DT = 1 / 60;
  let steps = 0;
  while (_localPhys.acc >= FIXED_DT && steps < 4) {
    _localPhys.acc -= FIXED_DT;
    steps++;
    _localPhys.prevX = _localPhys.x;
    _localPhys.prevY = _localPhys.y;
    if (_localPhys.dashCooldown > 0) _localPhys.dashCooldown--;
    if (_localPhys.dashTimer <= 0) {
      let slopeMult = 1;
      if (_localPhys.rotSlope && Math.abs(_localPhys.rotSlope) > 0.08) {
        const cosS = Math.abs(Math.cos(_localPhys.rotSlope));
        const tanS = Math.tan(_localPhys.rotSlope);
        const uphill = inRight && tanS < -0.05 || inLeft && tanS > 0.05;
        slopeMult = Math.max(0.28, cosS) * (uphill ? 0.72 : 1);
      }
      const spd = 2.5 * speedMult * slopeMult * wepSpdMult;
      if (_localPhys.bumperLaunchT > 0) {
        if (inLeft) {
          _localPhys.dx -= spd * 0.22;
          _localPhys.facing = -1;
        }
        if (inRight) {
          _localPhys.dx += spd * 0.22;
          _localPhys.facing = 1;
        }
      } else {
        if (inLeft) {
          _localPhys.dx -= spd;
          _localPhys.facing = -1;
        }
        if (inRight) {
          _localPhys.dx += spd;
          _localPhys.facing = 1;
        }
        const maxSpd = 8 * speedMult * slopeMult * wepSpdMult;
        _localPhys.dx = Math.max(-maxSpd, Math.min(maxSpd, _localPhys.dx));
        if (gameState.windDir) {
          _localPhys.dx += gameState.windDir * (_localPhys.isCrouching ? 0.2 : _localPhys.grounded ? 1.35 : 1.1);
        }
      }
    }
    if (!inDash) _localPhys.dashReleased = true;
    if (f.dashCd === 0 && _localPhys.dashCooldown > 15) _localPhys.dashCooldown = 0;
    if (inDash && _localPhys.dashReleased && _localPhys.dashTimer <= 0 && !f.airDashLocked && _localPhys.dashCooldown <= 0 && !_localPhys.onWall && !_localPhys.isCrouching) {
      _localPhys.dashTimer = 8;
      _localPhys.dashReleased = false;
      _localPhys.dashCooldown = f.overdriveDashes > 1 ? 10 : Math.round(300 * dashCdMult);
    }
    if (!inUp) _localPhys.upReleased = true;
    if (inUp && _localPhys.upReleased && !_localPhys.isCrouching) {
      if (!_localPhys.jumping) {
        _localPhys.dy = -15.5 * jumpMult;
        _localPhys.jumping = true;
        _localPhys.upReleased = false;
        _localPhys.jumpCount = 1;
      } else if (_localPhys.onWall) {
        _localPhys.dy = -12;
        _localPhys.dx = -_localPhys.wallDir * 10;
        _localPhys.onWall = false;
        _localPhys.upReleased = false;
      } else if (!f.airDashLocked && _localPhys.jumpCount < (_localPhys.jumpCount === 0 ? 1 : 2 + extraJumps)) {
        _localPhys.dy = -15.5 * 0.8 * jumpMult;
        _localPhys.upReleased = false;
        _localPhys.jumpCount = _localPhys.jumpCount === 0 ? 2 : _localPhys.jumpCount + 1;
      }
    }
    if (_localPhys.dashTimer > 0) {
      _localPhys.dx = _localPhys.facing * 16;
      _localPhys.dy = 0;
      _localPhys.dashTimer--;
    } else {
      _localPhys.dy += grav;
      if (_localPhys.bumperLaunchT > 0) {
        _localPhys.bumperLaunchT--;
        _localPhys.dx *= 0.96;
      } else {
        const movingHoriz = !!(inLeft || inRight);
        _localPhys.dx *= _localPhys.onIce && !movingHoriz ? 0.88 : 0.6;
      }
      _localPhys.dy *= 0.99;
    }
    if (_localPhys.onWall && _localPhys.dy > 0 && _localPhys.dashTimer <= 0) {
      _localPhys.dy = Math.min(_localPhys.dy, 4.5);
    }
    const prevLocalX = _localPhys.x;
    _localPhys.x += _localPhys.dx;
    _localPhys.x = Math.max(-50, Math.min(curW - _localPhys.w + 50, _localPhys.x));
    const cIce = window._clientIce && window._clientIce.hasIce ? window._clientIce : null;
    let touchedWall = false;
    let wallSide = 0;
    if (cIce && cIce.overlapsRect(_localPhys.x + 2, _localPhys.y + 4, _localPhys.w - 4, _localPhys.h - 14)) {
      let stepped = false;
      for (let st = 2; st <= 16; st += 2) {
        if (!cIce.overlapsRect(_localPhys.x + 2, _localPhys.y - st + 4, _localPhys.w - 4, _localPhys.h - 8)) {
          _localPhys.y -= st;
          stepped = true;
          break;
        }
      }
      if (!stepped) {
        wallSide = _localPhys.dx >= 0 ? -1 : 1;
        _localPhys.x = prevLocalX;
        _localPhys.dx = 0;
        touchedWall = true;
      }
    }
    const checkSolidX = (ent, ew, eh) => {
      if (_localPhys.x < ent.x + ew && _localPhys.x + _localPhys.w > ent.x && _localPhys.y + 5 < ent.y + eh && _localPhys.y + _localPhys.h - 14 > ent.y) {
        const overlapLeft = _localPhys.x + _localPhys.w - ent.x;
        const overlapRight = ent.x + ew - _localPhys.x;
        if (prevLocalX < ent.x + ew - 2 && prevLocalX + _localPhys.w > ent.x + 2 && Math.min(overlapLeft, overlapRight) > 16) {
          return;
        }
        touchedWall = true;
        if (overlapLeft < overlapRight) {
          _localPhys.x = ent.x - _localPhys.w;
          wallSide = -1;
        } else {
          _localPhys.x = ent.x + ew;
          wallSide = 1;
        }
        _localPhys.dx = 0;
      }
    };
    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      if (!p || p._gone) continue;
      if (p.type === "bumper") {
        const bx = p.x + (p.w || (p.r || 30) * 2) / 2;
        const by = p.y + (p.h || (p.r || 30) * 2) / 2;
        const br = p.r || Math.min(p.w || 60, p.h || 60) / 2;
        const fcx = _localPhys.x + _localPhys.w / 2;
        const fcy = _localPhys.y + _localPhys.h / 2;
        const ddx = fcx - bx, ddy = fcy - by;
        const dist = Math.hypot(ddx, ddy);
        const minDist = br + Math.max(_localPhys.w, _localPhys.h) * 0.48;
        if (dist < minDist && dist > 0.01) {
          let nx = ddx / dist, ny = ddy / dist;
          if (p.pushDir) {
            nx = p.pushDir * Math.max(0.78, Math.abs(nx));
            ny = Math.min(-0.45, Math.max(-0.68, ny));
          }
          _localPhys.x = bx + nx * (minDist + 2) - _localPhys.w / 2;
          _localPhys.y = by + ny * (minDist + 2) - _localPhys.h / 2;
          const pwr = p.power || 19;
          _localPhys.dx = nx * pwr;
          _localPhys.dy = ny * pwr;
          _localPhys.bumperLaunchT = 18;
          _localPhys.grounded = false;
          _localPhys.jumping = true;
          _localPhys.jumpCount = 1;
          if (typeof playSound === "function") playSound("bounce", false, _localPhys.x + _localPhys.w * 0.5, _localPhys.y + _localPhys.h * 0.5);
        }
        continue;
      }
      if (p.type === "thin" || p.type === "cloud" || p.type === "bounce" || p.type === "rotating" || cIce && (p.type === "glass" || p.breakable)) continue;
      checkSolidX(p, p.w || 50, p.h || 50);
    }
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!b || b.broken) continue;
      if (_localPhys.x < b.x + 50 && _localPhys.x + _localPhys.w > b.x && _localPhys.y + 5 < b.y + 50 && _localPhys.y + _localPhys.h - 14 > b.y) {
        if ((b.dy || 0) > 1.2 && b.y + 25 < _localPhys.y + _localPhys.h * 0.5) continue;
        const ol = _localPhys.x + _localPhys.w - b.x;
        const or = b.x + 50 - _localPhys.x;
        const isDashing = _localPhys.dashTimer > 0 || Math.abs(_localPhys.dx) > 10;
        if (ol < or) {
          _localPhys.x = isDashing ? b.x - _localPhys.w : _localPhys.x - Math.min(10, ol);
          wallSide = -1;
        } else {
          _localPhys.x = isDashing ? b.x + 50 : _localPhys.x + Math.min(10, or);
          wallSide = 1;
        }
        if (_localPhys.dashTimer > 0) _localPhys.dashTimer = 0;
        _localPhys.dx *= isDashing ? 0.2 : 0.4;
        touchedWall = true;
      }
    }
    const prevY = _localPhys.y;
    _localPhys.y += _localPhys.dy;
    let grounded = false;
    let localResting = null;
    const checkY = (ent, ew, eh, isThin, isCloud, isBounce) => {
      if (_localPhys.x < ent.x + ew && _localPhys.x + _localPhys.w > ent.x && _localPhys.y < ent.y + eh && _localPhys.y + _localPhys.h > ent.y) {
        if (isThin || isCloud || isBounce) {
          const snapTol = isBounce ? 24 : ent.dy && ent.dy > 0 ? 24 : 16;
          if (_localPhys.dy >= 0 && prevY + _localPhys.h <= ent.y + snapTol && (!inDown || isCloud)) {
            _localPhys.y = ent.y - _localPhys.h;
            _localPhys.dy = 0;
            grounded = true;
            localResting = ent;
            if (isBounce) {
              _localPhys.dy = -15;
              grounded = false;
              _localPhys.jumping = true;
              _localPhys.jumpCount = 1;
              localResting = null;
              if (typeof playSound === "function") playSound("bounce", false, _localPhys.x + _localPhys.w * 0.5, _localPhys.y + _localPhys.h * 0.5);
            }
          }
        } else {
          if (_localPhys.dy >= 0 && prevY + _localPhys.h <= ent.y + 20) {
            _localPhys.y = ent.y - _localPhys.h;
            _localPhys.dy = 0;
            grounded = true;
            localResting = ent;
          } else if (_localPhys.dy < 0 && prevY >= ent.y + eh - 20) {
            _localPhys.y = ent.y + eh;
            _localPhys.dy = 0;
          }
        }
      }
    };
    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      if (!p || p._gone || p.type === "bumper" || cIce && (p.type === "glass" || p.breakable)) continue;
      if (p.type === "rotating") {
        const ew = p.w || 50, eh = p.h || 20;
        const cx = p.x + ew / 2, cy = p.y + eh / 2;
        const theta = p._rotAngle || 0;
        const c = Math.cos(theta), s = Math.sin(theta);
        const hw = ew * 0.5, hh = eh * 0.5;
        const fx = _localPhys.x + _localPhys.w / 2;
        if (Math.abs(c) > 0.28) {
          const pts = [
            [cx - hw * c + hh * s, cy - hw * s - hh * c],
            [cx + hw * c + hh * s, cy + hw * s - hh * c],
            [cx + hw * c - hh * s, cy + hw * s + hh * c],
            [cx - hw * c - hh * s, cy - hw * s + hh * c]
          ];
          let topY = Infinity;
          for (let e = 0; e < 4; e++) {
            const a = pts[e], b = pts[(e + 1) & 3];
            const minX = a[0] < b[0] ? a[0] : b[0];
            const maxX = a[0] > b[0] ? a[0] : b[0];
            if (fx >= minX && fx <= maxX && maxX - minX > 0.001) {
              const t = (fx - a[0]) / (b[0] - a[0]);
              const iy = a[1] + (b[1] - a[1]) * t;
              if (iy < topY) topY = iy;
            }
          }
          if (topY < Infinity && _localPhys.dy >= -2 && prevY + _localPhys.h <= topY + 18 && _localPhys.y + _localPhys.h >= topY - 4) {
            _localPhys.y = topY - _localPhys.h;
            _localPhys.dy = 0;
            grounded = true;
            localResting = p;
          }
        } else {
          const rx = fx - cx;
          const ry = _localPhys.y + _localPhys.h * 0.5 - cy;
          const lx = rx * c + ry * s;
          const ly = -rx * s + ry * c;
          const penY = hh + _localPhys.w * 0.48 - Math.abs(ly);
          if (Math.abs(lx) <= hw + _localPhys.h * 0.35 && penY > 0) {
            const sign = ly >= 0 ? 1 : -1;
            _localPhys.x += -s * sign * penY;
            _localPhys.y += c * sign * penY;
            _localPhys.dx = 0;
            wallSide = -s * sign < 0 ? -1 : 1;
            touchedWall = true;
          }
        }
        continue;
      }
      checkY(p, p.w || 50, p.h || 50, p.type === "thin", p.type === "cloud", p.type === "bounce");
    }
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!b || b.broken) continue;
      checkY(b, 50, 50, false, false, false);
    }
    if (localResting && localResting.type === "conveyor" && localResting.beltSpeed && (!gameState.countdown || gameState.countdown <= 0)) {
      _localPhys.x += localResting.beltSpeed * (_localPhys.isCrouching ? 0.45 : 1);
    }
    _localPhys.restingPlat = grounded ? localResting : null;
    if (gameState.blackHole) {
      const bh = gameState.blackHole;
      const ddx = bh.x - (_localPhys.x + _localPhys.w / 2);
      const ddy = bh.y - (_localPhys.y + _localPhys.h / 2);
      const dist = Math.hypot(ddx, ddy);
      const pullR = bh.pr || 480;
      if (dist < pullR && dist > 1) {
        const growthScale = 1 + Math.max(0, (bh.r || 30) - 30) / 115;
        const pull = (1 - dist / pullR) * 0.95 * growthScale * (_localPhys.isCrouching ? 0.42 : 1);
        _localPhys.dx += ddx / dist * pull;
        const upPull = ddy / dist * pull * (ddy < 0 ? 1.2 : 1);
        _localPhys.dy += upPull;
        if (upPull < -0.65) {
          grounded = false;
          _localPhys.jumping = true;
        }
      }
    }
    _localPhys.onIce = false;
    if (cIce) {
      if (_localPhys.dy >= 0) {
        if (cIce.overlapsRect(_localPhys.x + 4, _localPhys.y + _localPhys.h - 4, _localPhys.w - 8, 4)) {
          for (let lift = 1; lift <= 24; lift++) {
            if (!cIce.overlapsRect(_localPhys.x + 4, _localPhys.y - lift + _localPhys.h - 1, _localPhys.w - 8, 1)) {
              _localPhys.y -= lift;
              break;
            }
          }
          _localPhys.dy = 0;
          grounded = true;
          _localPhys.onIce = true;
        } else if (cIce.overlapsRect(_localPhys.x + 4, _localPhys.y + _localPhys.h, _localPhys.w - 8, 4)) {
          _localPhys.dy = 0;
          grounded = true;
          _localPhys.onIce = true;
        }
      } else if (_localPhys.dy < 0 && cIce.overlapsRect(_localPhys.x + 4, _localPhys.y, _localPhys.w - 8, 8)) {
        for (let drop = 1; drop <= 24; drop++) {
          if (!cIce.overlapsRect(_localPhys.x + 4, _localPhys.y + drop, _localPhys.w - 8, 4)) {
            _localPhys.y += drop;
            break;
          }
        }
        _localPhys.dy = 0;
      }
    }
    _localPhys.rotSlope = localResting && localResting.type === "rotating" ? localResting._rotAngle || 0 : 0;
    if (localResting && !localResting._iceJammed) {
      if (localResting.dx) _localPhys.x += localResting.dx;
      if (localResting.dy) _localPhys.y += localResting.dy;
      if (localResting.type === "rotating" && localResting.rotSpeed) {
        const cx = localResting.x + (localResting.w || 50) / 2;
        const cy = localResting.y + (localResting.h || 20) / 2;
        const rx = _localPhys.x + _localPhys.w / 2 - cx;
        const ry = _localPhys.y + _localPhys.h - cy;
        _localPhys.x -= ry * localResting.rotSpeed;
        _localPhys.y += rx * localResting.rotSpeed;
      }
    }
    _localPhys.grounded = grounded;
    if (grounded) {
      _localPhys.jumping = false;
      _localPhys.jumpCount = 0;
      _localPhys.onWall = false;
      _localPhys.wallDir = 0;
    } else {
      _localPhys.jumping = true;
      _localPhys.onWall = touchedWall;
      _localPhys.wallDir = wallSide;
    }
    if (_localPhys.crouchCd > 0) _localPhys.crouchCd--;
    if (inDown && grounded && _localPhys.dashTimer <= 0 && (_localPhys.isCrouching || !(_localPhys.crouchCd > 0))) {
      if (!_localPhys.isCrouching) {
        _localPhys.isCrouching = true;
        _localPhys.y += f.jg ? 28 : 20;
        _localPhys.h = f.jg ? 56 : 36;
      }
      _localPhys.dx *= 0.1;
    } else if (_localPhys.isCrouching) {
      _localPhys.isCrouching = false;
      _localPhys.y -= f.jg ? 28 : 20;
      _localPhys.h = f.jg ? 84 : 56;
      _localPhys.crouchCd = 14;
    }
  }
  const subAlpha = Math.max(0, Math.min(1, _localPhys.acc / FIXED_DT));
  f.x = _localPhys.prevX + (_localPhys.x - _localPhys.prevX) * subAlpha;
  f.y = _localPhys.prevY + (_localPhys.y - _localPhys.prevY) * subAlpha;
  f.dy = _localPhys.dy;
  f.grounded = _localPhys.grounded;
  f.isCrouching = _localPhys.isCrouching;
  f.isDashing = _localPhys.dashTimer > 0;
  const meleeActive = ["punch", "heavy_punch", "sword_swing", "javelin_thrust", "hammer_swing", "hammer_heavy"].includes(f.anim) && f.animT > 0;
  if (!meleeActive) {
    if (_localPhys.isCrouching) f.anim = "crouch";
    else if (Math.abs(_localPhys.dx) > 0.5 && _localPhys.dashTimer <= 0) f.anim = "walk";
    else f.anim = "idle";
  }
}
function applySnapshotInterpolation(now) {
  if (snapBuffer.length < 2 || snapClockOffset === null) {
    snapInterpActive = false;
    return;
  }
  const isLocalHost = window.__ssSocket && window.__ssSocket._role === "host";
  const inSlowMoInterp = !!(_finalKillCam && now - _finalKillCam.startMs < 1850);
  const localDeathAge = _localDeathCam ? (now - _localDeathCam.startMs) : -1;
  let localDeathSlowLag = 0;
  if (_localDeathCam && !_finalKillCam && localDeathAge >= 0 && localDeathAge < _localDeathCam.durMs) {
    const holdEnd = 950;
    const maxLag = 550;
    if (localDeathAge < holdEnd) {
      // Smooth entry into slowmo (~0.42x)
      localDeathSlowLag = (localDeathAge / holdEnd) * maxLag;
    } else {
      // Long, gradual cosine release back to live time (no sudden fast-forward jump)
      const k = (localDeathAge - holdEnd) / Math.max(1, _localDeathCam.durMs - holdEnd);
      const ease = 0.5 * (1 + Math.cos(Math.PI * k));
      localDeathSlowLag = maxLag * Math.max(0, ease);
    }
  }
  const dynamicDelay = (inSlowMoInterp ? 145 : (isLocalHost ? 36 : Math.max(55, Math.min(100, (displayPing || 20) * 0.5 + 45)))) + localDeathSlowLag;
  const renderTs = now - snapClockOffset - dynamicDelay;
  let snapA = snapBuffer[0];
  let snapB = snapBuffer[1];
  if (renderTs <= snapBuffer[0].ts) {
    snapA = snapBuffer[0];
    snapB = snapBuffer[0];
  } else if (renderTs >= snapBuffer[snapBuffer.length - 1].ts) {
    snapA = snapBuffer[snapBuffer.length - 1];
    snapB = snapA;
  } else {
    for (let i = snapBuffer.length - 2; i >= 0; i--) {
      if (snapBuffer[i].ts <= renderTs) {
        snapA = snapBuffer[i];
        snapB = snapBuffer[i + 1];
        break;
      }
    }
  }
  const span = snapB.ts - snapA.ts;
  const alpha = span > 0 ? Math.max(0, Math.min(1, (renderTs - snapA.ts) / span)) : 1;
  snapInterpActive = true;
  const selfRenderTs = now - snapClockOffset - (inSlowMoInterp ? 145 : 38);
  let selfA = snapBuffer[0], selfB = snapBuffer[1];
  if (selfRenderTs <= snapBuffer[0].ts) {
    selfA = snapBuffer[0];
    selfB = snapBuffer[0];
  } else if (selfRenderTs >= snapBuffer[snapBuffer.length - 1].ts) {
    selfA = snapBuffer[snapBuffer.length - 1];
    selfB = selfA;
  } else {
    for (let i = snapBuffer.length - 2; i >= 0; i--) {
      if (snapBuffer[i].ts <= selfRenderTs) {
        selfA = snapBuffer[i];
        selfB = snapBuffer[i + 1];
        break;
      }
    }
  }
  const selfSpan = selfB.ts - selfA.ts;
  const selfAlpha = selfSpan > 0 ? Math.max(0, Math.min(1, (selfRenderTs - selfA.ts) / selfSpan)) : 1;
  for (let i = 0; i < gameState.fighters.length; i++) {
    const f = gameState.fighters[i];
    if (!f || !f.id) continue;
    if (f.id === myId && !isLocalHost && _localPhys.active) continue;
    const useSelf = f.id === myId && !isLocalHost;
    const sA = useSelf ? selfA : snapA;
    const sB = useSelf ? selfB : snapB;
    const al = useSelf ? selfAlpha : alpha;
    const a = sA.fighters.get(f.id);
    const b = sB.fighters.get(f.id);
    if (a && b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (a.fps !== b.fps || dx * dx + dy * dy > 14400) {
        f.x = b.x;
        f.y = b.y;
        f.isCrouching = b.cr;
      } else if (a.cr !== b.cr) {
        f.x = a.x + dx * al;
        f.y = b.y;
        f.isCrouching = b.cr;
      } else {
        f.x = a.x + dx * al;
        f.y = a.y + dy * al;
        f.isCrouching = a.cr;
      }
      if (f.id !== myId) {
        let da = b.a - a.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        f.angle = Math.atan2(Math.sin(a.a + da * al), Math.cos(a.a + da * al));
        if (a.mx !== void 0 && b.mx !== void 0) {
          f.aimX = a.mx + (b.mx - a.mx) * al;
          f.aimY = a.my + (b.my - a.my) * al;
        } else if (b.mx !== void 0) {
          f.aimX = b.mx;
          f.aimY = b.my;
        }
      }
    } else if (b) {
      f.x = b.x;
      f.y = b.y;
      if (f.id !== myId && b.mx !== void 0) {
        f.aimX = b.mx;
        f.aimY = b.my;
      }
    }
  }
  if (gameState.platforms && snapB.dp.size > 0) {
    for (const [idx, b] of snapB.dp) {
      const p = gameState.platforms[idx];
      if (!p) continue;
      const a = snapA.dp.get(idx);
      if (a) {
        p.x = a.x + (b.x - a.x) * alpha;
        p.y = a.y + (b.y - a.y) * alpha;
        let da = b.a - a.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        p._rotAngle = Math.atan2(Math.sin(a.a + da * alpha), Math.cos(a.a + da * alpha));
      } else {
        p.x = b.x;
        p.y = b.y;
        p._rotAngle = b.a;
      }
    }
  }
  for (let i = 0; i < gameState.projectiles.length; i++) {
    const pr = gameState.projectiles[i];
    if (!pr || !pr.id) continue;
    const a = snapA.projectiles.get(pr.id);
    const b = snapB.projectiles.get(pr.id);
    if (a && b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx * dx + dy * dy > 9e4) {
        pr.x = b.x;
        pr.y = b.y;
        pr.angle = b.a;
      } else {
        pr.x = a.x + dx * alpha;
        pr.y = a.y + dy * alpha;
        let da = b.a - a.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > 0.42) {
          pr.angle = alpha < 0.5 ? a.a : b.a;
        } else {
          pr.angle = Math.atan2(Math.sin(a.a + da * alpha), Math.cos(a.a + da * alpha));
        }
      }
      pr._interpolated = true;
    } else if (b) {
      pr.x = b.x;
      pr.y = b.y;
      pr.angle = b.a;
      pr._interpolated = true;
    } else {
      pr._interpolated = false;
    }
  }
}
socket.on("s", (s) => {
  if (typeof s.st === "number" && window._curStageSeq && s.st !== window._curStageSeq) return;
  const recvTime = performance.now();
  if (s.hz) gameState.hazards = s.hz;
  if (s.pl) gameState.platforms = s.pl;
  gameState.windDir = s.wd || 0;
  gameState.suddenDeath = s.sd || 0;
  gameState.roundTimeLeft = typeof s.rt === "number" ? s.rt : null;
  if (trainingSuddenDeath) {
    const sdOn = gameState.suddenDeath > 0;
    trainingSuddenDeath.textContent = sdOn ? "LASER: ON" : "LASER: OFF";
    trainingSuddenDeath.classList.toggle("on", sdOn);
  }
  if (typeof s.gr === "number") gameState.gravity = s.gr;
  gameState.hotPotato = s.hp || null;
  gameState.blackHole = s.bh || null;
  gameState.portals = s.pt || null;
  let snapEntry = null;
  if (typeof s.ts === "number") {
    const diff = recvTime - s.ts;
    if (snapClockOffset === null) {
      snapClockOffset = diff;
    } else if (diff < snapClockOffset) {
      snapClockOffset += (diff - snapClockOffset) * 0.25;
    } else {
      snapClockOffset += (diff - snapClockOffset) * 0.02;
    }
    if (snapBuffer.length >= SNAP_BUF_MAX) {
      snapEntry = snapBuffer.shift();
      snapEntry.fighters.clear();
      snapEntry.projectiles.clear();
      snapEntry.dp.clear();
    } else {
      snapEntry = { ts: s.ts, fighters: /* @__PURE__ */ new Map(), projectiles: /* @__PURE__ */ new Map(), dp: /* @__PURE__ */ new Map() };
    }
    snapEntry.ts = s.ts;
    snapBuffer.push(snapEntry);
  }
  if (s.dp && gameState.platforms) {
    for (let i = 0; i < s.dp.length; i++) {
      const dp = s.dp[i];
      if (dp.i !== void 0 && gameState.platforms[dp.i]) {
        const p = gameState.platforms[dp.i];
        if (!(p.dx || p.dy || p.rotSpeed || p.type === "rotating" || p.type === "moving")) continue;
        if (dp.x !== void 0) {
          if (p.x === void 0) p.x = dp.x;
          p.targetX = dp.x;
        }
        if (dp.y !== void 0) {
          if (p.y === void 0) p.y = dp.y;
          p.targetY = dp.y;
        }
        if (dp.w !== void 0) p.w = dp.w;
        if (dp.h !== void 0) p.h = dp.h;
        if (dp.a !== void 0) {
          if (p._rotAngle === void 0) p._rotAngle = dp.a;
          p.targetRotAngle = dp.a;
        }
        p._iceJammed = !!dp.j;
        if (snapEntry) {
          snapEntry.dp.set(dp.i, { x: dp.x !== void 0 ? dp.x : p.x, y: dp.y !== void 0 ? dp.y : p.y, a: dp.a !== void 0 ? dp.a : p._rotAngle || 0 });
        }
      }
    }
  }
  const sf = s.f;
  let _newlyDead = null;
  let _newKiller = null;
  if (gameState.fighters.length !== sf.length) gameState.fighters.length = sf.length;
  for (let i = 0; i < sf.length; i++) {
    const src = sf[i];
    let t = gameState.fighters[i];
    if (!t) {
      t = gameState.fighters[i] = {};
      t.x = src.x;
      t.y = src.y;
      t.isDead = false;
    }
    const prevHp = typeof t.health === "number" ? t.health : src.h;
    const prevKills = t.kills || 0;
    t.id = src.id;
    if (src.n !== void 0) t.name = src.n;
    t.targetX = src.x;
    t.targetY = src.y;
    const nextFps = src.fps || 0;
    const nextCr = !!src.cr;
    if (nextFps !== (t._forcePosSeq || 0) || Math.abs(t.targetX - t.x) > 120 || Math.abs(t.targetY - t.y) > 120) {
      t.x = t.targetX;
      t.y = t.targetY;
    } else if (nextCr !== !!t.isCrouching) {
      t.y = t.targetY;
    }
    const hasAim = typeof src.mx === "number" && typeof src.my === "number";
    t.hasAimPos = hasAim;
    if (hasAim) {
      if (typeof t.aimX !== "number") t.aimX = src.mx;
      if (typeof t.aimY !== "number") t.aimY = src.my;
    }
    if (snapEntry) {
      const sfRec = { x: src.x, y: src.y, a: src.a || 0, fps: nextFps, cr: nextCr };
      if (hasAim) {
        sfRec.mx = src.mx;
        sfRec.my = src.my;
      }
      snapEntry.fighters.set(src.id, sfRec);
    }
    const wasDead = t.isDead;
    t.isDead = !!src.d;
    t.spec = !!(src.sp || src.spec);
    if (wasDead && !t.isDead && !t.spec && t.id === myId) {
      _localDeathCam = null;
      t.x = src.x;
      t.y = src.y;
      t.targetX = src.x;
      t.targetY = src.y;
      for (let bi = 0; bi < snapBuffer.length; bi++) {
        if (snapBuffer[bi] && snapBuffer[bi].fighters) {
          snapBuffer[bi].fighters.delete(myId);
        }
      }
      if (snapEntry) {
        snapEntry.fighters.set(src.id, { x: src.x, y: src.y, a: src.a || 0, fps: nextFps, cr: nextCr });
      }
    }
    if (!wasDead && !t.spec && prevHp - src.h >= 2) {
      t._lastHitAt = Date.now();
    }
    if (!wasDead && !t.spec && prevHp - src.h >= 2 && damageNumbers.length < 28) {
      const dmg = Math.round(prevHp - src.h);
      damageNumbers.push({
        x: (t.x || src.x) + 16 + (Math.random() - 0.5) * 18,
        y: (t.y || src.y) - 62,
        vy: -1,
        text: `-${dmg}`,
        crit: dmg >= 45,
        life: 75,
        maxLife: 75
      });
    } else if (!wasDead && !t.isDead && !t.spec && prevHp > 0 && src.h - prevHp >= 1 && damageNumbers.length < 28 && !(t._lastBloodHealAt && Date.now() - t._lastBloodHealAt < 250)) {
      const healAmt = Math.round(src.h - prevHp);
      damageNumbers.push({
        x: (t.x || src.x) + (t.jg ? 24 : 16) + (Math.random() - 0.5) * 18,
        y: (t.y || src.y) - 62,
        vy: -1,
        text: `+${healAmt}`,
        col: "#4ade80",
        crit: false,
        life: 54,
        maxLife: 54
      });
    }
    if (!wasDead && t.isDead && !t.spec) {
      _newlyDead = t;
      const deadCol = t.team === "red" ? "#ed4245" : t.team === "blue" ? "#5865F2" : (t.color || PLAYER_BODY_COLOR);
      const maxVisY = (typeof WORLD_H === "number" ? WORLD_H : 800) - 10;
      const rawDeathX = (t.id === myId && _localPhys && _localPhys.active) ? _localPhys.x : src.x;
      const rawDeathY = (t.id === myId && _localPhys && _localPhys.active) ? _localPhys.y : src.y;
      const deathYPos = Math.min(rawDeathY + 25, maxVisY);
      if (!document.hidden) spawnDebris(rawDeathX + 16, deathYPos, deadCol, src.pk || src.perk || t.perk || "none", src.ht || t.hat || "none");
      spawnParticles(rawDeathX + 16, deathYPos, "player", 44, "death");
      playSound("death", false, rawDeathX + 16, deathYPos);
      if (t.id === myId) {
        shake = 30;
        if (!_finalKillCam) {
          _localDeathCam = { x: rawDeathX + 16, y: deathYPos, startMs: performance.now(), durMs: 2200 };
        }
        if (gameState.mode && gameState.mode.type === "deathmatch" && document.pointerLockElement === canvas && document.exitPointerLock) {
          _intentionalPointerUnlock = true;
          try { document.exitPointerLock(); } catch (_) {}
        }
      }
      if (t.id !== myId) socket.emit("xpEvent", { type: "kill" });
    }
    if ((src.k || 0) > prevKills) {
      _newKiller = t;
      if (t.id === myId) {
        const nowMs = performance.now();
        window._impactFlash = Math.max(window._impactFlash || 0, 0.18);
        shake = Math.max(shake, 14);
        _myKillStreak = nowMs - _myLastKillTs < 5e3 ? _myKillStreak + 1 : 1;
        _myLastKillTs = nowMs;
        if (_myKillStreak >= 2) {
          const labels = { 2: "DOUBLE KILL!", 3: "TRIPLE KILL!", 4: "QUADRA KILL!" };
          _multiKillToast = { text: labels[_myKillStreak] || "UNSTOPPABLE!", life: 95, maxLife: 95 };
        }
      }
    }
    if (t.angle === void 0) t.angle = src.a;
    t.targetAngle = src.a;
    t.dy = src.dy || 0;
    t.health = src.h;
    if (src.c !== void 0) t.color = src.c;
    t.anim = src.an || null;
    t.animT = src.at || 0;
    t._swordCombo = src.sc ? 1 : 0;
    if (src.w) {
      if (!t.weapon) t.weapon = {};
      t.weapon.type = src.w.t;
      t.weapon.ammo = src.w.a;
    } else {
      t.weapon = null;
    }
    t.bowCharge = src.bc || 0;
    t.hammerCharge = src.hc || 0;
    t.lightningCharge = src.lc || 0;
    t.laserState = src.ls || null;
    t.harpoonTether = src.htp || null;
    t.isHarpoonPulled = !!src.hpul;
    t.pw = !!src.pw;
    t.lowGrav = !!src.lg;
    t.airDashLocked = !!src.adl;
    t.kills = src.k || 0;
    t.deaths = src.de || 0;
    const lastFireVal = src.lf || src.lastFire || 0;
    if (lastFireVal && t._lastSeenFire !== lastFireVal) {
      t._lastSeenFire = lastFireVal;
      const skipPredVfx = t.id === myId && _predFire && !_predFire.vfxUsed && performance.now() - _predFire.at < 240;
      if (skipPredVfx) {
        _predFire.vfxUsed = true;
      } else {
        t.lastFireTime = Date.now();
        if (typeof spawnWeaponFireVfx === "function") {
          spawnWeaponFireVfx(t);
        }
        if (t.id === myId && typeof window._applyFireFeel === "function") {
          window._applyFireFeel(t);
        }
      }
    }
    t.isDashing = !!(src.dash || src.isDashing);
    t.emote = src.em || src.emote || null;
    t.emoteT = src.emt || src.emoteT || 0;
    t.dashCd = src.dcd || src.dashCd || 0;
    if (src.mf) {
      t.aura = src.au || "none";
      t.hat = src.ht || "none";
      t.team = src.tm || src.team || null;
      t.perk = src.pk || src.perk || "none";
    } else {
      if (src.au !== void 0) t.aura = src.au;
      if (src.ht !== void 0) t.hat = src.ht;
      if (src.tm !== void 0) t.team = src.tm;
      if (src.pk !== void 0) t.perk = src.pk;
    }
    t.jg = !!src.jg;
    if (t.id === myId && trainingJuggernaut) {
      trainingJuggernaut.textContent = t.jg ? "JUGG: ON" : "JUGG: OFF";
      trainingJuggernaut.classList.toggle("on", !!t.jg);
    }
    t.maxHealth = src.mh || 100;
    t.ice = !!(src.ic || src.ice);
    t.iceTicks = typeof src.ic === "number" ? src.ic : 0;
    t.phantom = src.ph || src.phantom || 0;
    t.adrenaline = src.ad || src.adrenaline || 0;
    t.overdriveDashes = src.od || 0;
    t.disarm = src.da || 0;
    t.jackTimer = src.jk || 0;
    t.aegis = !!(src.ae || src.aegis);
    t.poison = src.po || src.poison || 0;
    t.confusion = src.cf || src.confusion || 0;
    t.isKing = !!src.kg;
    t.grounded = !!src.g;
    t.isCrouching = !!src.cr;
    t.spawnShield = !!src.ss;
    t.dmUpgradeType = typeof src.lr === "string" ? src.lr : (src.lr ? "laser" : null);
    t.killStreak = src.ks || 0;
    t.dmRespawnSec = typeof src.rt === "number" ? src.rt : 0;
    t._forcePosSeq = src.fps || 0;
    if (!t.isDead && !t.spec) {
      const isMoving = Math.abs(t.targetX - t.x) > 2 || Math.abs(t.targetY - t.y) > 2;
      if ((t.isDashing || t.adrenaline > 0 && isMoving && Math.random() > 0.6) && ghostTrails.length < 10 && !(t.phantom > 0 && t.id !== myId)) {
        ghostTrails.push({ x: t.x, y: t.y, color: t.color, life: 8, maxLife: 8 });
      }
    }
  }
  if (_newlyDead) {
    const victimName = (_newlyDead.name || "Player").slice(0, 12);
    let feedText = `${victimName} eliminated`;
    let isMine = false;
    if (_newKiller && _newKiller.id !== _newlyDead.id) {
      const killerName = (_newKiller.name || "Player").slice(0, 12);
      const wTag = _newKiller.weapon && _newKiller.weapon.type ? _newKiller.weapon.type.toUpperCase() : "FIST";
      feedText = `${killerName} [${wTag}] \u2192 ${victimName}`;
      isMine = _newKiller.id === myId;
    }
    killFeed.unshift({ text: feedText, isMine, life: 240, maxLife: 240 });
    if (killFeed.length > 4) killFeed.length = 4;
  }
  const sp = s.p || [];
  if (gameState.projectiles.length !== sp.length) gameState.projectiles.length = sp.length;
  for (let i = 0; i < sp.length; i++) {
    const src = sp[i];
    let t = gameState.projectiles[i];
    const isNewSlot = !t || t.id !== (src.id || 0);
    if (!t) t = gameState.projectiles[i] = {};
    if (isNewSlot) {
      t.x = src.x;
      t.y = src.y;
      t.angle = src.a || 0;
      t.spinAngle = 0;
      t._interpolated = false;
    }
    t.id = src.id || 0;
    t.targetX = src.x;
    t.targetY = src.y;
    t.type = src.t;
    t.targetAngle = src.a || 0;
    t.col = src.c;
    t.vx = src.vx || 0;
    t.vy = src.vy || 0;
    if (snapEntry && src.id) snapEntry.projectiles.set(src.id, { x: src.x, y: src.y, a: src.a || 0 });
  }
  if (s.u !== void 0) {
    const su = s.u || [];
    const prevMap = /* @__PURE__ */ new Map();
    for (let i = 0; i < gameState.pickups.length; i++) {
      const old = gameState.pickups[i];
      if (old && old.id !== void 0) prevMap.set(old.id, old);
    }
    const nextPickups = new Array(su.length);
    for (let i = 0; i < su.length; i++) {
      const src = su[i];
      let t = src.id !== void 0 ? prevMap.get(src.id) : null;
      if (!t) {
        t = { id: src.id, x: src.x, y: src.y, angle: src.a || 0 };
      }
      t.id = src.id;
      t.targetX = src.x;
      t.targetY = src.y;
      t.targetAngle = src.a || 0;
      if (Math.abs(t.targetX - t.x) > 140 || Math.abs(t.targetY - t.y) > 140) {
        t.x = t.targetX;
        t.y = t.targetY;
        t.angle = t.targetAngle;
      }
      t.type = src.t;
      t.capsuleType = src.ct || null;
      t.expiresAt = src.exp || 0;
      t.w = src.w || 40;
      t.h = src.h || 25;
      nextPickups[i] = t;
    }
    gameState.pickups = nextPickups;
  }
  if (s.b !== void 0) {
    const sb = s.b || [];
    const prevMap = /* @__PURE__ */ new Map();
    for (let i = 0; i < gameState.boxes.length; i++) {
      const old = gameState.boxes[i];
      if (old && old.id !== void 0) prevMap.set(old.id, old);
    }
    const nextBoxes = new Array(sb.length);
    for (let i = 0; i < sb.length; i++) {
      const src = sb[i];
      let t = src.id !== void 0 ? prevMap.get(src.id) : null;
      if (!t) {
        t = { id: src.id, x: src.x, y: src.y, angle: src.a || 0 };
      }
      t.id = src.id;
      t.targetX = src.x;
      t.targetY = src.y;
      t.targetAngle = src.a || 0;
      t.broken = src.br === 1;
      t.tnt = src.tnt === 1;
      if (Math.abs(t.targetX - t.x) > 140 || Math.abs(t.targetY - t.y) > 140) {
        t.x = t.targetX;
        t.y = t.targetY;
        t.angle = t.targetAngle;
      }
      nextBoxes[i] = t;
    }
    gameState.boxes = nextBoxes;
  }
  if (s.mode) gameState.mode = s.mode;
  gameState.dm = s.dm || null;
  gameState.paused = !!s.pa;
  const singlePlayerMode = gameState.mode && gameState.mode.type === "training";
  const minPlayersForStart = singlePlayerMode ? 1 : 2;
  if (gameState.fighters.length < minPlayersForStart) {
    gameState.countdown = -1;
  } else {
    gameState.countdown = s.cd;
  }
});
function closeEmotesAndTrigger(emoteName) {
  socket.emit("input", { emoteStr: emoteName });
  emoteMenu.style.display = "none";
  emoteMenuOpen = false;
  canvas.focus();
}
document.querySelectorAll(".emote-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    closeEmotesAndTrigger(e.target.getAttribute("data-emote"));
  });
});
let _cachedUiW = window.innerWidth;
let _cachedUiH = window.innerHeight;
window.addEventListener("resize", () => {
  _cachedUiW = window.innerWidth;
  _cachedUiH = window.innerHeight;
}, { passive: true });
let _mouseWorldDirty = false;
function _syncMouseWorldPos() {
  if (!_mouseWorldDirty) return;
  _mouseWorldDirty = false;
  const uiW = _cachedUiW || window.innerWidth;
  const uiH = _cachedUiH || window.innerHeight;
  const _dmZoom = (gameState.mode && gameState.mode.type === "deathmatch" && gameState.stageId !== "warmup_arena") ? 0.85 : 1;
  const effVW = VIEW_W / _dmZoom;
  const effVH = VIEW_H / _dmZoom;
  const scale = Math.min(uiW / effVW, uiH / effVH);
  const offsetX = (uiW - effVW * scale) / 2;
  const offsetY = (uiH - effVH * scale) / 2;
  mousePos.x = (mouseScreenX - offsetX) / scale + (camX - effVW / 2);
  mousePos.y = (mouseScreenY - offsetY) / scale + (camY - effVH / 2);
  markInputDirty();
}
window.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement === canvas) {
    mouseScreenX = Math.max(0, Math.min(_cachedUiW, mouseScreenX + (e.movementX || 0)));
    mouseScreenY = Math.max(0, Math.min(_cachedUiH, mouseScreenY + (e.movementY || 0)));
    if (_vDragRange) _applyVirtualRangePos(_vDragRange);
    _updateVirtualCrosshairPos();
  } else {
    mouseScreenX = e.clientX;
    mouseScreenY = e.clientY;
  }
  _mouseWorldDirty = true;
}, { passive: true });
let iceOrientOverride = null;
let _lastIceWheelMs = 0;
function toggleIceOrient() {
  const me = gameState && gameState.fighters ? gameState.fighters.find((f) => f.id === myId) : null;
  if (!me || me.isDead || me.spec || !me.weapon || me.weapon.type !== "ice_staff") return false;
  if (iceOrientOverride === null) {
    const fcx = me.x + (me.jg ? 24 : 16);
    const fh = me.jg ? 84 : 50;
    const autoIsStep = (mousePos.y >= me.y + fh - 4 || mousePos.y <= me.y + 4) && Math.abs(mousePos.x - fcx) <= 95;
    iceOrientOverride = autoIsStep ? "v" : "h";
  } else {
    iceOrientOverride = iceOrientOverride === "h" ? "v" : "h";
  }
  markInputDirty();
  return true;
}
window.addEventListener("wheel", (e) => {
  if (e.ctrlKey) {
    e.preventDefault();
    return;
  }
  if (_vSelectEl && _vSelectEl.style.display === "flex") {
    _vSelectEl.scrollTop += e.deltaY * 0.75;
    e.preventDefault();
    return;
  }
  if (!isTyping && !emoteMenuOpen && (!lobby || lobby.classList.contains("hidden"))) {
    const nowMs = performance.now();
    if (nowMs - _lastIceWheelMs >= 110 && toggleIceOrient()) {
      _lastIceWheelMs = nowMs;
      e.preventDefault();
    }
  }
}, { passive: false });
const _blockGameDragSelect = (e) => {
  const inLobby = lobby && !lobby.classList.contains("hidden");
  const tag = e.target && e.target.tagName || "";
  if (inLobby || tag === "INPUT" || tag === "TEXTAREA") return;
  e.preventDefault();
};
document.addEventListener("selectstart", _blockGameDragSelect, true);
document.addEventListener("dragstart", _blockGameDragSelect, true);
window.addEventListener("mousedown", (e) => {
  if (e.target !== canvas) return;
  e.preventDefault();
  if (window.getSelection) {
    try {
      window.getSelection().removeAllRanges();
    } catch (_) {
    }
  }
  if (e.button === 0) {
    if (document.pointerLockElement === canvas) {
      const hitEl = document.elementFromPoint(mouseScreenX, mouseScreenY);
      if (_vSelectEl && _vSelectEl.style.display === "flex" && (!hitEl || !hitEl.closest || !hitEl.closest("#v-select-menu"))) {
        const clickedSameSelect = hitEl && hitEl.closest && hitEl.closest("select") === _vSelectTarget;
        closeVirtualSelectMenu();
        if (clickedSameSelect) return;
      }
      if (hitEl && hitEl !== canvas && hitEl.id !== "bgCanvas" && hitEl !== gameContainer && hitEl !== document.body) {
        if (hitEl.id === "crosshair-panel-overlay") {
          hitEl.classList.remove("active");
          return;
        }
        if (hitEl.closest("#quick-leave-btn")) {
          keys = {};
          markInputDirty();
          window.showLeaveModal();
          return;
        }
        const rangeEl = hitEl.closest && hitEl.closest("input[type='range']");
        if (rangeEl) {
          _vDragRange = rangeEl;
          _applyVirtualRangePos(rangeEl);
          return;
        }
        const selEl = hitEl.closest && hitEl.closest("select");
        if (selEl) {
          openVirtualSelectMenu(selEl);
          return;
        }
        const btn = hitEl.closest && hitEl.closest("button, .ch-shape-btn, .ch-color-btn");
        if (btn) {
          btn.click();
          if (btn.id === "crosshair-open-btn") {
            const sw = document.getElementById("settings-wrapper");
            if (sw) { sw.classList.remove("v-hover"); sw.classList.remove("pinned"); }
          }
          return;
        }
        if (hitEl.closest && hitEl.closest("input, textarea")) {
          releaseGamePointerLock();
          return;
        }
        if (hitEl.closest && hitEl.closest("#settings-toggle")) {
          if (typeof window.toggleInGameSettings === "function") window.toggleInGameSettings();
          return;
        }
        return;
      }
    } else {
      requestGamePointerLock();
    }
    if (_specHitboxes.length > 0 && !isTyping) {
      const mx = mouseScreenX, my = mouseScreenY;
      for (let hi = 0; hi < _specHitboxes.length; hi++) {
        const hb = _specHitboxes[hi];
        if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
          hb.action();
          return;
        }
      }
    }
    keys["mouse0"] = true;
  } else {
    keys["mouse" + e.button] = true;
  }
  markInputDirty();
});
window.addEventListener("blur", () => {
  for (let b = 0; b <= 4; b++) keys["mouse" + b] = false;
  markInputDirty();
});
window.addEventListener("mouseup", (e) => {
  keys["mouse" + e.button] = false;
  markInputDirty();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Tab" && lobby && lobby.classList.contains("hidden") && !isTyping) {
    _tabScoreboardOpen = true;
    e.preventDefault();
    return;
  }
  const inLobby = lobby && !lobby.classList.contains("hidden");
  if (inLobby) return;
  const tag = document.activeElement && document.activeElement.tagName || "";
  if (!isTyping && (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT")) return;
  if (e.ctrlKey || e.metaKey) {
    const k = e.key.toLowerCase();
    if (["c", "v", "x", "a", "r", "f5"].indexOf(k) === -1) e.preventDefault();
  }
  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    if (isTyping && typeof window._chatAcMove === "function" && window._chatAcMove(e.key === "ArrowUp" ? -1 : 1)) {
      e.preventDefault();
      return;
    }
  }
  if (e.key === "Tab" && isTyping && typeof window._chatAcAccept === "function" && window._chatAcAccept(false)) {
    e.preventDefault();
    return;
  }
  if (e.key === "Enter") {
    if (!lobby.classList.contains("hidden")) return;
    if (isTyping) {
      if (typeof window._chatAcAccept === "function" && window._chatAcAccept(true)) {
        e.preventDefault();
        return;
      }
      const msg = chatInput.value.trim();
      if (msg) socket.emit("chatMessage", msg);
      chatInput.value = "";
      if (typeof window._chatAcClose === "function") window._chatAcClose();
      chatInputWrapper.style.display = "none";
      chatContainer.classList.remove("chat-active");
      isTyping = false;
      canvas.focus();
    } else {
      chatInputWrapper.style.display = "block";
      chatContainer.classList.add("chat-active");
      chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
      chatInput.focus();
      isTyping = true;
      keys = {};
      markInputDirty();
    }
    e.preventDefault();
    return;
  }
  if (e.key === "Escape") {
    if (window._isRebindingKey) return;
    const igsOv = document.getElementById("ingame-settings-overlay");
    if (igsOv && igsOv.classList.contains("open")) {
      window.closeInGameSettings();
      if (canvas) canvas.focus();
      e.preventDefault();
      return;
    }
    if (isTyping) {
      if (typeof window._chatAcIsOpen === "function" && window._chatAcIsOpen()) {
        window._chatAcClose();
        e.preventDefault();
        return;
      }
      chatInput.value = "";
      if (typeof window._chatAcClose === "function") window._chatAcClose();
      chatInputWrapper.style.display = "none";
      chatContainer.classList.remove("chat-active");
      isTyping = false;
      canvas.focus();
      return;
    }
    if (emoteMenuOpen) {
      emoteMenu.style.display = "none";
      emoteMenuOpen = false;
      canvas.focus();
      return;
    }
    const dmModal = document.getElementById("dm-weapon-modal");
    if (dmModal && !dmModal.classList.contains("hidden")) {
      dmModal.classList.add("hidden");
      canvas.focus();
      return;
    }
    const chp = document.getElementById("crosshair-panel-overlay");
    if (chp && chp.classList.contains("active")) {
      chp.classList.remove("active");
      return;
    }
    const lcm = document.getElementById("leave-confirm-modal");
    if (lcm && !lcm.classList.contains("hidden")) {
      window.hideLeaveModal();
      return;
    }
    return;
  }
  if (!isTyping && !emoteMenuOpen) {
    if (e.key !== "Escape" && e.key !== "Enter" && e.key !== "Tab" && isInActiveGameplay() && !isCursorOverGameUI()) {
      requestGamePointerLock();
    }
    const meSpec = gameState.fighters.find((ff) => ff.id === myId);
    const isSpectating = meSpec && (meSpec.isDead || meSpec.spec) && (!gameState.mode || gameState.mode.type !== "training");
    if (isSpectating && !e.repeat) {
      const kl = e.key.toLowerCase();
      if (kl === "a" || kl === "arrowleft") {
        cycleSpecTarget(-1);
        return;
      }
      if (kl === "d" || kl === "arrowright") {
        cycleSpecTarget(1);
        return;
      }
    }
  }
  if (e.key.toLowerCase() === "b" && !isTyping && lobby.classList.contains("hidden") && gameState.mode && gameState.mode.type === "deathmatch") {
    const meDm = gameState.fighters.find((ff) => ff.id === myId);
    if (meDm && !meDm.isDead && meDm.dmUpgradeType) {
      socket.emit("claimDmUpgrade");
      e.preventDefault();
      return;
    }
    if (typeof window.toggleDmWeaponModal === "function") {
      window.toggleDmWeaponModal();
      e.preventDefault();
      return;
    }
  }
  const _kLow = e.key === " " ? " " : e.key.toLowerCase();
  if (matchesActionKey("fullscreen", _kLow) && !isTyping && lobby.classList.contains("hidden")) {
    if (_getTauriInvoke()) return;
    if (!document.fullscreenElement) enterGameMode(true);
    else exitGameMode();
    e.preventDefault();
    return;
  }
  if (matchesActionKey("emote", _kLow) && !isTyping && lobby.classList.contains("hidden")) {
    emoteMenuOpen = !emoteMenuOpen;
    emoteMenu.style.display = emoteMenuOpen ? "block" : "none";
    if (!emoteMenuOpen) canvas.focus();
    else {
      keys = {};
      markInputDirty();
    }
    e.preventDefault();
    return;
  }
  if (emoteMenuOpen && !isTyping) {
    if (e.key === "1") {
      closeEmotesAndTrigger("flip");
      e.preventDefault();
    } else if (e.key === "2") {
      closeEmotesAndTrigger("dance");
      e.preventDefault();
    } else if (e.key === "3") {
      closeEmotesAndTrigger("wave");
      e.preventDefault();
    } else if (e.key === "4") {
      closeEmotesAndTrigger("sit");
      e.preventDefault();
    } else if (e.key === "5") {
      closeEmotesAndTrigger("taunt");
      e.preventDefault();
    } else if (e.key === "6") {
      closeEmotesAndTrigger("bow");
      e.preventDefault();
    } else if (e.key === "7") {
      closeEmotesAndTrigger("flex");
      e.preventDefault();
    } else if (e.key === "8") {
      closeEmotesAndTrigger("laugh");
      e.preventDefault();
    } else if (e.key === "9") {
      closeEmotesAndTrigger("salute");
      e.preventDefault();
    } else if (e.key === "0") {
      closeEmotesAndTrigger("spin");
      e.preventDefault();
    }
    return;
  }
  if (!isTyping && !emoteMenuOpen) {
    if (!e.repeat && (e.key === "r" || e.key === "R")) {
      if (toggleIceOrient()) {
        e.preventDefault();
        return;
      }
    }
    keys[e.key.toLowerCase()] = true;
    markInputDirty();
  }
});
window.addEventListener("keyup", (e) => {
  if (e.key === "Tab") {
    _tabScoreboardOpen = false;
    e.preventDefault();
    return;
  }
  if (!isTyping && !emoteMenuOpen) {
    keys[e.key.toLowerCase()] = false;
    markInputDirty();
  }
});
window.addEventListener("blur", () => {
  _tabScoreboardOpen = false;
  keys = {};
  markInputDirty();
  window._tauriCursorConfined = false;
});
window.addEventListener("focus", () => {
  const tInv = _getTauriInvoke();
  if (tInv) {
    window._tauriCursorConfined = true;
    tInv("set_cursor_confined", { confined: true }).catch(() => { window._tauriCursorConfined = false; });
  }
});
let lastDrawTime = performance.now();
let _drawFpsNextAt = 0;
function draw() {
  if (gameContainer && (gameContainer.classList.contains("hidden") || gameContainer.style.display === "none")) {
    if (document.pointerLockElement === canvas || window._tauriCursorConfined) releaseGamePointerLock();
    lastDrawTime = performance.now();
    _drawFpsNextAt = 0;
    requestAnimationFrame(draw);
    return;
  }
  const now = performance.now();
  if (window.SS_FPS_LIMIT > 0) {
    const step = 1000 / window.SS_FPS_LIMIT;
    if (_drawFpsNextAt && now < _drawFpsNextAt - 1) {
      requestAnimationFrame(draw);
      return;
    }
    _drawFpsNextAt = _drawFpsNextAt ? Math.max(now - step, _drawFpsNextAt + step) : now + step;
  } else {
    _drawFpsNextAt = 0;
  }
  let dt = (now - lastDrawTime) / 1e3;
  lastDrawTime = now;
  dt = Math.min(dt, 0.1);
  const _profOn = !!window.SS_PERF_LOG;
  const _p0 = _profOn ? performance.now() : 0;
  applySnapshotInterpolation(now);
  if (!window._fpsSamples) {
    window._fpsSamples = [];
    window._fpsWindowStart = now;
  }
  if (gameContainer && !gameContainer.classList.contains("hidden") && !document.hidden && document.hasFocus() && window.SS_FPS_LIMIT !== 30 && dt > 0 && dt < 0.5) {
    window._fpsSamples.push(1 / dt);
    if (now - window._fpsWindowStart >= 5e3) {
      let sum = 0;
      for (let i = 0; i < window._fpsSamples.length; i++) sum += window._fpsSamples[i];
      const avgFps = window._fpsSamples.length ? sum / window._fpsSamples.length : 60;
      window._fpsSamples.length = 0;
      window._fpsWindowStart = now;
      if (avgFps < 45 && typeof window.setGameQuality === "function") {
        if (!window._isMenuDemo && window.SS_QUALITY === "high") window.setGameQuality("medium", true);
        else if (!window._isMenuDemo && window.SS_QUALITY === "medium") window.setGameQuality("low", true);
      }
    }
  }
  _syncMouseWorldPos();
  const _localMe = gameState.fighters.find((f) => f.id === myId);
  stepLocalGuestPhysics(_localMe, dt);
  const _localMoving = _localPhys.active && (Math.abs(_localPhys.dx) > 0.1 || Math.abs(_localPhys.dy) > 0.1 || _localPhys.dashTimer > 0);
  if (_inputDirty && now - _lastInputTime >= 16 || _localMoving && now - _lastInputTime >= 30 || now - _lastInputTime >= 100) {
    let isAttacking = isActionDown("attack");
    let isThrowing = isActionDown("throw");
    let bits = 0;
    if (gameState.countdown <= 0) {
      if (isActionDown("left")) bits |= 1;
      if (isActionDown("right")) bits |= 2;
      if (isActionDown("jump")) bits |= 4;
      if (isActionDown("crouch")) bits |= 8;
      if (isAttacking) bits |= 16;
      if (isThrowing) bits |= 32;
      if (isActionDown("dash")) bits |= 64;
      if (isActionDown("emote")) bits |= 128;
      if (keys["q"] && !isThrowing) bits |= 256;
      if (!_localMe || !_localMe.weapon || _localMe.weapon.type !== "ice_staff") {
        iceOrientOverride = null;
      } else if (iceOrientOverride !== null) {
        bits |= 1024;
        if (iceOrientOverride === "h") bits |= 2048;
      }
    }
    if (_localPhys.active) {
      const lf = (_localPhys.grounded ? 1 : 0) | (_localPhys.isCrouching ? 2 : 0) | (_localPhys.dashTimer > 0 ? 4 : 0) | (_localPhys.facing < 0 ? 8 : 0);
      socket.emit("input", [bits, mousePos.x | 0, mousePos.y | 0, Math.round(_localPhys.x), Math.round(_localPhys.y), +_localPhys.dy.toFixed(1), lf, _localPhys.ackFps]);
    } else {
      socket.emit("input", [bits, mousePos.x | 0, mousePos.y | 0]);
    }
    _inputDirty = false;
    _lastInputTime = now;
  }
  const uiW = window.innerWidth;
  const uiH = window.innerHeight;
  const maxDpr1080 = Math.min(1920 / Math.max(1, uiW), 1080 / Math.max(1, uiH));
  const effDpr = Math.min(dpr * (window.SS_RENDER_SCALE || 1), maxDpr1080);
  const targetCanvasW = Math.max(1, Math.round(uiW * effDpr));
  const targetCanvasH = Math.max(1, Math.round(uiH * effDpr));
  if (canvas.width !== targetCanvasW || canvas.height !== targetCanvasH) {
    canvas.width = targetCanvasW;
    canvas.height = targetCanvasH;
    canvas.style.width = uiW + "px";
    canvas.style.height = uiH + "px";
    if (darkCanvas) {
      darkCanvas.width = Math.max(1, Math.round(uiW * 0.25));
      darkCanvas.height = Math.max(1, Math.round(uiH * 0.25));
    }
  }
  ctx.save();
  ctx.scale(effDpr, effDpr);
  const isTeamMode = gameState.mode && gameState.mode.type === "team";
  const currentWorldW = WORLD_W || 1600;
  const currentWorldH = WORLD_H || 800;
  let myPlayerX = currentWorldW / 2, myPlayerY = currentWorldH / 2;
  const myPlayer = gameState.fighters.find((f) => f.id === myId);
  if (myPlayer) {
    tryPredictGuestFire(myPlayer, now);
    myPlayerX = myPlayer.x;
    myPlayerY = myPlayer.y;
    if (typeof window._lastMyVisHp === "number" && myPlayer.health < window._lastMyVisHp && !myPlayer.isDead) {
      const dmgTaken = window._lastMyVisHp - myPlayer.health;
      shake = Math.max(shake, Math.min(18, 6 + dmgTaken * 0.25));
    }
    window._lastMyVisHp = myPlayer.health;
  }
  const isTeamCam = !!(gameState.mode && (gameState.mode.type === "team" || (gameState.mode.type === "deathmatch" && gameState.stageId !== "warmup_arena")));
  let targetCamX = myPlayer ? myPlayerX + (myPlayer.jg ? 24 : 16) : myPlayerX;
  let targetCamY = myPlayerY;
  const isSpecMode = myPlayer && (myPlayer.isDead || myPlayer.spec) && (!gameState.mode || gameState.mode.type !== "training");
  let activeSpecFighter = null;
  if (isSpecMode) {
    const specList = getSpectatableList();
    if (window._isMenuDemo && specList.length > 0) {
      const curAlive = specList.find((ff) => ff.id === _specTargetId);
      if (!curAlive || now >= _demoCamSwitchAt) {
        let best = specList[0];
        let bestScore = -1e9;
        for (let si = 0; si < specList.length; si++) {
          const cand = specList[si];
          const recentFire = cand.lastFireTime && now - cand.lastFireTime < 1400 ? 300 : 0;
          let minD = 9999;
          for (let sj = 0; sj < specList.length; sj++) {
            if (si === sj) continue;
            const dd = Math.hypot((specList[sj].x || 0) - (cand.x || 0), (specList[sj].y || 0) - (cand.y || 0));
            if (dd < minD) minD = dd;
          }
          const score = recentFire - minD + (cand.id !== _specTargetId ? 90 : 0);
          if (score > bestScore) { bestScore = score; best = cand; }
        }
        activeSpecFighter = best;
        _demoCamSwitchAt = now + 7500;
      } else {
        activeSpecFighter = curAlive;
      }
    } else {
      activeSpecFighter = specList.find((ff) => ff.id === _specTargetId) || specList[0] || null;
    }
    if (activeSpecFighter) {
      _specTargetId = activeSpecFighter.id;
      targetCamX = activeSpecFighter.x + (activeSpecFighter.jg ? 24 : 16);
      targetCamY = activeSpecFighter.y + (activeSpecFighter.jg ? 42 : 25);
    }
  } else {
    _specTargetId = null;
  }
  const isDmActiveCam = !!(gameState.mode && gameState.mode.type === "deathmatch" && gameState.stageId !== "warmup_arena");
  let fkZoom = window._isMenuDemo ? 1.26 : (isDmActiveCam ? 0.85 : 1);
  let fkBarP = 0;
  let isSlowMoActive = false;
  if (_finalKillCam) {
    const fkAge = now - _finalKillCam.startMs;
    if (fkAge >= _finalKillCam.durMs) {
      _finalKillCam = null;
    } else {
      isSlowMoActive = fkAge < (_finalKillCam.isDemoKill ? 1050 : 1800);
      const u = fkAge / _finalKillCam.durMs;
      const bell = u < 0.22 ? Math.sin(u / 0.22 * Math.PI * 0.5) : u < 0.72 ? 1 : Math.cos((u - 0.72) / 0.28 * Math.PI * 0.5);
      fkZoom = _finalKillCam.isDemoKill ? (1.26 + 0.24 * bell) : (1 + 0.42 * bell);
      fkBarP = bell;
      targetCamX = _finalKillCam.x;
      targetCamY = _finalKillCam.y;
    }
  } else if (_localDeathCam) {
    const ldAge = now - _localDeathCam.startMs;
    if (ldAge >= _localDeathCam.durMs) {
      _localDeathCam = null;
    } else {
      isSlowMoActive = ldAge < 1150;
      const u = ldAge / _localDeathCam.durMs;
      const bell = u < 0.14 ? Math.sin(u / 0.14 * Math.PI * 0.5) : u < 0.50 ? 1 : Math.cos((u - 0.50) / 0.50 * Math.PI * 0.5);
      fkZoom = window._isMenuDemo ? (1.26 + 0.22 * bell) : isDmActiveCam ? (0.85 + 0.45 * bell) : (1 + 0.52 * bell);
      fkBarP = bell * 0.72;
      targetCamX = _localDeathCam.x;
      targetCamY = _localDeathCam.y;
    }
  }
  const effViewW = VIEW_W / fkZoom;
  const effViewH = VIEW_H / fkZoom;
  window._isSlowMoActive = isSlowMoActive;
  if (isSlowMoActive !== _lastAudioSlowState && typeof audioCtx !== "undefined" && audioCtx) {
    _lastAudioSlowState = isSlowMoActive;
    const tNow = audioCtx.currentTime;
    const tc = isSlowMoActive ? 0.08 : 0.18;
    for (let i = 0; i < _activeSfxSources.length; i++) {
      const e = _activeSfxSources[i];
      const rate = isSlowMoActive ? (e.isEmoteSfx ? 0.68 : 0.58) : 1.0;
      try { e.source.playbackRate.setTargetAtTime(rate, tNow, tc); } catch (_) {}
    }
  }
  if (_activeSfxSources.length > 0 && typeof audioCtx !== "undefined" && audioCtx && typeof camX === "number") {
    const projs = gameState.projectiles;
    const halfVisPan = (typeof VIEW_W === "number" && VIEW_W > 0) ? VIEW_W * 0.5 : 600;
    const tAud = audioCtx.currentTime;
    const pNow = performance.now();
    for (let i = 0; i < _activeSfxSources.length; i++) {
      const e = _activeSfxSources[i];
      if (!e || !e.trackProj || !e.panner) continue;
      if (projs && projs.length > 0) {
        if (!e.projId && (pNow - e.startedAt) < 160) {
          let bestId = 0;
          let bestD2 = 180 * 180;
          for (let j = 0; j < projs.length; j++) {
            const pr = projs[j];
            if (!pr || !pr.id) continue;
            const dx0 = pr.x - e.startX;
            const dy0 = pr.y - e.startY;
            const d2 = dx0 * dx0 + dy0 * dy0;
            if (d2 < bestD2) {
              bestD2 = d2;
              bestId = pr.id;
            }
          }
          if (bestId) e.projId = bestId;
        }
        if (e.projId) {
          for (let j = 0; j < projs.length; j++) {
            const pr = projs[j];
            if (pr && pr.id === e.projId) {
              e.lastX = pr.x;
              e.lastY = pr.y;
              break;
            }
          }
        }
      }
      const dxP = e.lastX - camX;
      const livePan = Math.abs(dxP) <= halfVisPan
        ? (dxP / halfVisPan) * 0.78
        : Math.sign(dxP) * Math.min(0.92, 0.78 + ((Math.abs(dxP) - halfVisPan) / 500) * 0.14);
      try { e.panner.pan.setTargetAtTime(livePan, tAud, 0.012); } catch (_) {}
    }
  }
  window._emoteAnimTime = (window._emoteAnimTime || 0) + dt * 1000 * (isSlowMoActive ? 0.32 : 1);
  const lookLerp = 1 - Math.exp(-5.2 * dt);
  let goalLookX = 0;
  let goalLookY = 0;
  if (isTeamCam && !isSpecMode && !_finalKillCam && myPlayer && !myPlayer.isDead && !myPlayer.spec) {
    const baseS = Math.min(uiW / VIEW_W, uiH / VIEW_H);
    const halfW = Math.max(1, VIEW_W * baseS * 0.5);
    const halfH = Math.max(1, uiH * 0.5);
    const nx = Math.max(-1, Math.min(1, (mouseScreenX - uiW * 0.5) / halfW));
    const ny = Math.max(-1, Math.min(1, (mouseScreenY - uiH * 0.5) / halfH));
    const dz = 0.18;
    const smoothDz = (v) => {
      const av = Math.abs(v);
      if (av <= dz) return 0;
      const u = (av - dz) / (1 - dz);
      return Math.sign(v) * (u * u * (3 - 2 * u));
    };
    goalLookX = smoothDz(nx) * 155;
    goalLookY = smoothDz(ny) * 52;
  }
  window._teamLookX = (window._teamLookX || 0) + (goalLookX - (window._teamLookX || 0)) * lookLerp;
  window._teamLookY = (window._teamLookY || 0) + (goalLookY - (window._teamLookY || 0)) * lookLerp;
  if (isTeamCam && !isSpecMode && !_finalKillCam) {
    targetCamX += window._teamLookX;
    targetCamY += window._teamLookY;
  }
  let minCamX = effViewW / 2;
  let maxCamX = Math.max(minCamX, currentWorldW - effViewW / 2);
  let minCamY = effViewH / 2;
  let maxCamY = Math.max(minCamY, currentWorldH - effViewH / 2);
  if (!isTeamCam) {
    if (currentWorldW < effViewW) targetCamX = currentWorldW / 2;
    else targetCamX = Math.max(minCamX, Math.min(maxCamX, targetCamX));
  }
  if (currentWorldH < effViewH) targetCamY = currentWorldH / 2;
  else targetCamY = Math.max(minCamY, Math.min(maxCamY, targetCamY));
  const camLerp = _finalKillCam ? (1 - Math.exp(-11 * dt)) : (1 - Math.exp(-6.5 * dt));
  camX += (targetCamX - camX) * camLerp;
  camY += (targetCamY - camY) * camLerp;
  const baseScale = Math.min(uiW / VIEW_W, uiH / VIEW_H);
  const scale = baseScale * fkZoom;
  const offsetX = (uiW - VIEW_W * scale) / 2;
  const offsetY = (uiH - VIEW_H * scale) / 2;
  const snapCamOffX = Math.round((offsetX + (VIEW_W / 2 - camX) * scale) * effDpr) / effDpr;
  const snapCamOffY = Math.round((offsetY + (VIEW_H / 2 - camY) * scale) * effDpr) / effDpr;
  mousePos.x = (mouseScreenX - snapCamOffX) / scale;
  mousePos.y = (mouseScreenY - snapCamOffY) / scale;
  ctx.clearRect(0, 0, uiW, uiH);
  const _pRef = myPlayer && !myPlayer.isDead ? myPlayer : null;
  const _tgtBgX = camX + (_pRef ? ((_pRef.x || 0) - VIEW_W * 0.5) * 0.45 : 0);
  const _tgtBgY = camY + (_pRef ? ((_pRef.y || 0) - VIEW_H * 0.5) * 0.30 : 0);
  if (typeof window._smoothBgX !== "number" || Math.abs(_tgtBgX - window._smoothBgX) > 400) {
    window._smoothBgX = _tgtBgX;
    window._smoothBgY = _tgtBgY;
  } else {
    const _bgA = 1 - Math.exp(-16 * dt);
    window._smoothBgX += (_tgtBgX - window._smoothBgX) * _bgA;
    window._smoothBgY += (_tgtBgY - window._smoothBgY) * _bgA;
  }
  const _bgX = window._smoothBgX;
  const _bgY = window._smoothBgY;
  const _pBg0 = _profOn ? performance.now() : 0;
  drawBackgroundFullScreen(ctx, gameState.stageTheme, uiW, uiH, _bgX, _bgY, gameState.stageId);
  const _pBg1 = _profOn ? performance.now() : 0;
  const fairViewW = VIEW_W * baseScale;
  const fairViewH = VIEW_H * baseScale;
  const fairViewX = (uiW - fairViewW) * 0.5;
  const fairViewY = (uiH - fairViewH) * 0.5;
  const hasWideClip = fairViewX > 2;
  const hasTallClip = fairViewY > 2;
  const hudLeft = hasWideClip ? Math.round(fairViewX) : 0;
  const hudRight = hasWideClip ? Math.round(fairViewX + fairViewW) : uiW;
  const hudTop = hasTallClip ? Math.round(fairViewY) : 0;
  const hudBottom = hasTallClip ? Math.round(fairViewY + fairViewH) : uiH;
  const hudBottomPad = Math.max(0, uiH - hudBottom);
  const hudScale = Math.max(0.72, Math.min(1.42, baseScale));
  const hudKey = `${hudLeft}_${hudTop}_${hudScale.toFixed(3)}`;
  if (window._lastHudKey !== hudKey) {
    window._lastHudKey = hudKey;
    const scStr = hudScale.toFixed(3);
    if (chatContainer) {
      chatContainer.style.left = `${hudLeft + Math.round(22 * hudScale)}px`;
      chatContainer.style.bottom = `${hudBottomPad + Math.round(22 * hudScale)}px`;
      chatContainer.style.transformOrigin = "bottom left";
      chatContainer.style.transform = `scale(${scStr})`;
    }
    const swEl = document.getElementById("settings-wrapper");
    if (swEl) {
      swEl.style.left = `${hudLeft + Math.round(20 * hudScale)}px`;
      swEl.style.top = `${hudTop + Math.round(20 * hudScale)}px`;
      swEl.style.transformOrigin = "top left";
      swEl.style.transform = `scale(${scStr})`;
    }
    const qlEl = document.getElementById("quick-leave-btn");
    if (qlEl) {
      qlEl.style.left = `${hudLeft + Math.round(70 * hudScale)}px`;
      qlEl.style.top = `${hudTop + Math.round(20 * hudScale)}px`;
      qlEl.style.transformOrigin = "top left";
      qlEl.style.transform = `scale(${scStr})`;
    }
    const tpEl = document.getElementById("training-panel");
    if (tpEl) {
      tpEl.style.left = "50%";
      tpEl.style.top = "";
      tpEl.style.bottom = `${hudBottomPad + Math.round(16 * hudScale)}px`;
      tpEl.style.transformOrigin = "bottom center";
      tpEl.style.transform = `translateX(-50%) scale(${scStr})`;
    }
    const dockEl = document.getElementById("hud-bottom-dock");
    if (dockEl) {
      dockEl.style.bottom = `${hudBottomPad + Math.round(16 * hudScale)}px`;
      dockEl.style.transformOrigin = "bottom center";
      dockEl.style.transform = `translateX(-50%) scale(${scStr})`;
    }
    const tsbEl = document.getElementById("team-scoreboard");
    if (tsbEl) {
      tsbEl.style.top = `${hudTop + Math.round(14 * hudScale)}px`;
      tsbEl.style.transformOrigin = "top center";
      tsbEl.style.transform = `translateX(-50%) scale(${scStr})`;
    }
    const annEl = document.getElementById("announcement");
    if (annEl) {
      annEl.style.transform = `translate(-50%,-50%) scale(${scStr})`;
    }
    const ctrlCardEl = document.getElementById("hud-controls-card");
    if (ctrlCardEl) {
      const rightEdgePad = Math.max(0, uiW - hudRight) + Math.round(14 * hudScale);
      ctrlCardEl.style.right = `${rightEdgePad}px`;
      ctrlCardEl.style.bottom = `${hudBottomPad + Math.round(14 * hudScale)}px`;
      ctrlCardEl.style.transformOrigin = "bottom right";
      ctrlCardEl.style.transform = `scale(${scStr})`;
    }
    const perfEl = document.getElementById("hud-perf-stats");
    if (perfEl) {
      const rightEdgePad = Math.max(0, uiW - hudRight) + Math.round(16 * hudScale);
      perfEl.style.right = `${rightEdgePad}px`;
      perfEl.style.top = `${hudTop + Math.round(12 * hudScale)}px`;
      perfEl.style.transformOrigin = "top right";
      perfEl.style.transform = `scale(${scStr})`;
    }
    const igsDrawer = document.getElementById("ingame-settings-drawer");
    if (igsDrawer) {
      const igScale = Math.min(uiW / 1600, uiH / 900);
      const rightEdgePad = Math.max(0, uiW - hudRight) + Math.round(28 * igScale);
      igsDrawer.style.right = `${rightEdgePad}px`;
      igsDrawer.style.setProperty("--ig-scale", igScale.toFixed(3));
    }
    const dmWepEl = document.getElementById("dm-weapon-modal");
    if (dmWepEl) {
      dmWepEl.style.transformOrigin = "center center";
      dmWepEl.style.transform = `translate(-50%,-50%) scale(${scStr})`;
    }
    const dmRespEl = document.getElementById("dm-respawn-center");
    if (dmRespEl) {
      dmRespEl.style.transformOrigin = "center center";
      dmRespEl.style.transform = `translate(-50%,-50%) scale(${scStr})`;
    }
    const dmActEl = document.getElementById("dm-action-bar");
    if (dmActEl) {
      dmActEl.style.bottom = `${hudBottomPad + Math.round(22 * hudScale)}px`;
      dmActEl.style.transformOrigin = "bottom center";
      dmActEl.style.transform = `translateX(-50%) scale(${scStr})`;
    }
    const hsuEl = document.getElementById("hostStartUI");
    if (hsuEl) {
      hsuEl.style.transform = `translate(-50%,-50%) scale(${scStr})`;
    }
    const emoEl = document.getElementById("emote-menu");
    if (emoEl) {
      emoEl.style.transform = `translate(-50%,-50%) scale(${scStr})`;
    }
  }
  ctx.save();
  if (hasWideClip || hasTallClip) {
    ctx.beginPath();
    ctx.rect(hasWideClip ? fairViewX : 0, hasTallClip ? fairViewY : 0, hasWideClip ? fairViewW : uiW, hasTallClip ? fairViewH : uiH);
    ctx.clip();
  }
  if (shake > 0 || window._camKickX || window._camKickY) {
    const fxShakeMult = window.SS_EFFECTS === "clean" ? 0 : window.SS_EFFECTS === "reduced" ? 0.45 : 1;
    const sAmp = shake * 1.45 * fxShakeMult;
    const kx = (window._camKickX || 0) * fxShakeMult;
    const ky = (window._camKickY || 0) * fxShakeMult;
    if (sAmp > 0.1 || Math.abs(kx) > 0.1 || Math.abs(ky) > 0.1) {
      const sx = Math.round(((Math.random() - 0.5) * sAmp + kx) * effDpr) / effDpr;
      const sy = Math.round(((Math.random() - 0.5) * sAmp + ky) * effDpr) / effDpr;
      ctx.translate(sx, sy);
    }
    shake *= 0.88;
    if (shake < 0.15) shake = 0;
    window._camKickX = (window._camKickX || 0) * 0.78;
    window._camKickY = (window._camKickY || 0) * 0.78;
    if (Math.abs(window._camKickX) < 0.08) window._camKickX = 0;
    if (Math.abs(window._camKickY) < 0.08) window._camKickY = 0;
  }
  // Snap camera translation to integer device pixels so Firefox DrawTargetWebgl PathCache/GlyphCache
  // stays at a constant sub-pixel phase while moving instead of missing cache and demoting to CPU!
  ctx.translate(snapCamOffX, snapCamOffY);
  ctx.scale(scale, scale);
  if (window.SSGlow && window.SSGlow.isEnabled()) window.SSGlow.beginBatch(ctx);
  const cullLeft = camX - VIEW_W * 0.65;
  const cullRight = camX + VIEW_W * 0.65;
  const cullTop = camY - VIEW_H * 0.68;
  const cullBottom = camY + VIEW_H * 0.68;
  const _cullBox = window._cullBox || (window._cullBox = { left: 0, right: 0, top: 0, bottom: 0 });
  _cullBox.left = cullLeft - 140;
  _cullBox.right = cullRight + 140;
  _cullBox.top = cullTop - 140;
  _cullBox.bottom = cullBottom + 140;
  // Per-theme live atmosphere particles (behind platforms/fighters, zero allocations, 144 FPS safe)
  if (!window.SS_ATMOS_OFF && window.SS_EFFECTS !== "clean" && window.SS_QUALITY !== "low") {
    const ath = (typeof resolveBgTheme === "function" ? resolveBgTheme(gameState.stageTheme || gameState.theme, gameState.stageId) : (gameState.stageTheme || gameState.theme || "default"));
    const atSec = now * 0.001;
    const aw = currentWorldW || 1600;
    const ah = currentWorldH || 800;
    const aGlow = !!(window.SSGlow && window.SSGlow.isEnabled());
    ctx.save();
    if (ath === "volcano") {
      for (let i = 0; i < 24; i++) {
        const sp = 0.09 + (i % 4) * 0.035;
        const p = (atSec * sp + i * 0.271) % 1;
        const x = ((i * 173.1 + Math.sin(atSec * 1.3 + i * 1.9) * 38) % aw + aw) % aw;
        const y = ah - p * (ah + 60) + 20;
        if (x < cullLeft || x > cullRight || y < cullTop || y > cullBottom) continue;
        const al = (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * 0.78;
        const isEmber = i % 3 !== 0;
        const sz = isEmber ? (2.2 + (i % 2) * 1.1) : 2.6;
        ctx.globalAlpha = al;
        ctx.fillStyle = isEmber ? (i % 2 === 0 ? "#fef08a" : "#fb923c") : "#475569";
        ctx.fillRect(x, y, sz, sz);
        if (aGlow && isEmber && i % 4 === 0) {
          window.SSGlow.drawRadial(ctx, "orange", x + sz * 0.5, y + sz * 0.5, 13, al * 0.42);
        }
      }
    } else if (ath === "ice") {
      for (let i = 0; i < 28; i++) {
        const far = i % 2 === 0;
        const sp = far ? 0.065 : 0.11;
        const p = (atSec * sp + i * 0.237) % 1;
        const x = ((i * 139.7 + atSec * (far ? 18 : 32) + Math.sin(atSec * 1.8 + i) * 18) % aw + aw) % aw;
        const y = -20 + p * (ah + 40);
        if (x < cullLeft || x > cullRight || y < cullTop || y > cullBottom) continue;
        ctx.globalAlpha = far ? 0.38 : 0.72;
        ctx.fillStyle = far ? "#bae6fd" : "#f0f9ff";
        const sz = far ? 2.2 : 3.4;
        ctx.fillRect(x, y, sz, sz);
      }
    } else if (ath === "neon" || ath === "night_town" || ath === "urban") {
      ctx.strokeStyle = ath === "neon" ? "rgba(56, 189, 248, 0.24)" : "rgba(186, 230, 253, 0.20)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 26; i++) {
        const sp = 0.58 + (i % 3) * 0.14;
        const p = (atSec * sp + i * 0.313) % 1;
        const x = ((i * 163.3 - p * 180) % aw + aw) % aw;
        const y = -30 + p * (ah + 60);
        if (x < cullLeft - 20 || x > cullRight + 20 || y < cullTop - 20 || y > cullBottom + 20) continue;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 6, y + 20);
      }
      ctx.stroke();
    } else if (ath === "nature" || ath === "haunted_forest") {
      const haunted = ath === "haunted_forest";
      for (let i = 0; i < 20; i++) {
        const x = ((i * 191.3 + Math.sin(atSec * (0.45 + (i % 3) * 0.15) + i * 2.1) * 55) % aw + aw) % aw;
        const y = 70 + ((i * 97.7 + Math.cos(atSec * (0.38 + (i % 4) * 0.12) + i * 1.4) * 36) % (ah - 140) + (ah - 140)) % (ah - 140);
        if (x < cullLeft || x > cullRight || y < cullTop || y > cullBottom) continue;
        const pulse = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(atSec * (2.2 + (i % 3) * 0.6) + i * 1.7));
        ctx.globalAlpha = pulse;
        ctx.fillStyle = haunted ? (i % 2 === 0 ? "#bef264" : "#67e8f9") : "#fef08a";
        ctx.fillRect(x, y, 2.8, 2.8);
        if (aGlow && i % 3 === 0) {
          window.SSGlow.drawRadial(ctx, haunted ? "green" : "gold", x + 1.4, y + 1.4, 15, pulse * 0.36);
        }
      }
    } else if (ath === "desert" || ath === "rocky_pass") {
      if (!gameState.windDir && gameState.stageId !== "wind_canyon") {
        ctx.fillStyle = "#fde68a";
        for (let i = 0; i < 22; i++) {
          const sp = 0.11 + (i % 3) * 0.045;
          const p = (atSec * sp + i * 0.289) % 1;
          const x = p * aw;
          const y = 60 + ((i * 83.1 + Math.sin(atSec * 1.4 + i) * 24) % (ah - 100) + (ah - 100)) % (ah - 100);
          if (x < cullLeft || x > cullRight || y < cullTop || y > cullBottom) continue;
          ctx.globalAlpha = 0.26 + (i % 3) * 0.10;
          ctx.fillRect(x, y, 3.5 + (i % 2) * 2, 1.8);
        }
      }
    } else if (ath === "space" || ath === "sky") {
      for (let i = 0; i < 24; i++) {
        const x = ((i * 157.9 + atSec * (ath === "sky" ? 14 : 6)) % aw + aw) % aw;
        const y = 40 + ((i * 91.3 + Math.sin(atSec * 0.9 + i) * 14) % (ah - 80) + (ah - 80)) % (ah - 80);
        if (x < cullLeft || x > cullRight || y < cullTop || y > cullBottom) continue;
        const tw = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(atSec * (1.8 + (i % 4) * 0.5) + i * 2.3));
        ctx.globalAlpha = tw;
        ctx.fillStyle = ath === "sky" ? "#fef3c7" : (i % 3 === 0 ? "#c4b5fd" : "#e0f2fe");
        const sz = i % 4 === 0 ? 2.8 : 2;
        ctx.fillRect(x, y, sz, sz);
      }
      // If black hole is active, spiral ambient star-dust inward into the singularity
      if (gameState.blackHole) {
        const bh = gameState.blackHole;
        const maxR = Math.min(340, (bh.pr || 460) * 0.72);
        const minR = (bh.r || 30) + 6;
        for (let i = 0; i < 16; i++) {
          const p = (atSec * (0.34 + (i % 3) * 0.08) + i * 0.317) % 1;
          const dist = maxR * (1 - p) + minR * p;
          const ang = i * 1.17 + atSec * 1.1 + p * 4.2;
          const sx = bh.x + Math.cos(ang) * dist;
          const sy = bh.y + Math.sin(ang) * dist;
          const al = Math.sin(p * Math.PI) * 0.72;
          ctx.globalAlpha = al;
          ctx.fillStyle = i % 2 === 0 ? "#e879f9" : "#a5f3fc";
          ctx.fillRect(sx - 1.3, sy - 1.3, 2.6, 2.6);
        }
      }
    } else {
      // industrial / dungeon / scifi_lab / default: subtle floating ambient dust motes
      ctx.fillStyle = ath === "scifi_lab" ? "#99f6e4" : "#cbd5e1";
      for (let i = 0; i < 18; i++) {
        const x = ((i * 181.7 + atSec * 10 + Math.sin(atSec * 0.7 + i) * 20) % aw + aw) % aw;
        const y = 60 + ((i * 107.3 + Math.cos(atSec * 0.6 + i * 1.3) * 22) % (ah - 120) + (ah - 120)) % (ah - 120);
        if (x < cullLeft || x > cullRight || y < cullTop || y > cullBottom) continue;
        ctx.globalAlpha = 0.18 + (i % 3) * 0.07;
        ctx.fillRect(x, y, 2.2, 2.2);
      }
    }
    ctx.restore();
  }
  const frameNow = Date.now();
  if (!window._platBmpCache) {
    window._platBmpCache = { key: "", map: new Map() };
  }
  const _platCacheKey = `${gameState.stageId || ""}_${gameState.stageTheme || ""}`;
  if (window._platBmpCache.key !== _platCacheKey) {
    window._platBmpCache.key = _platCacheKey;
    window._platBmpCache.map.clear();
  }
  if (gameState.platforms) {
    gameState.platforms.forEach((p) => {
      if (!snapInterpActive && p.targetX !== void 0) {
        const lerpFactor = 1 - Math.exp(-25 * dt);
        p.x += (p.targetX - p.x) * lerpFactor;
        p.y += (p.targetY - p.y) * lerpFactor;
      }
      if (!snapInterpActive && p.targetRotAngle !== void 0 && p._rotAngle !== void 0) {
        const lerpFactor = 1 - Math.exp(-25 * dt);
        let diff = p.targetRotAngle - p._rotAngle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        p._rotAngle += diff * lerpFactor;
        p._rotAngle = Math.atan2(Math.sin(p._rotAngle), Math.cos(p._rotAngle));
      }
      if (p._isRock) return;
      if (window._clientIce && window._clientIce.hasIce && (p.type === "glass" || p.breakable)) return;
      if (p.x + (p.w || 0) < cullLeft || p.x > cullRight) return;
      if (p.type === "bumper") {
        const bx = p.x + (p.w || (p.r || 30) * 2) / 2;
        const by = p.y + (p.h || (p.r || 30) * 2) / 2;
        const br = p.r || Math.min(p.w || 60, p.h || 60) / 2;
        const col = p.col || "#f43f5e";
        const pulse = 1 + Math.sin(frameNow * 8e-3 + bx * 0.01) * 0.04;
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(0, 0, br + 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#18142b";
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, br * 0.62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, br * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, br * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      const isThin = p.type === "thin";
      let fillCol = "#1e222b";
      let capCol = "#5865F2";
      let strokeCol = "#353b4a";
      if (p._isCrown) {
        fillCol = "#422006";
        capCol = "#fbbf24";
        strokeCol = "#f59e0b";
      } else if (p.type === "cloud") {
        fillCol = "rgba(241, 245, 249, 0.34)";
        capCol = "rgba(255, 255, 255, 0.85)";
        strokeCol = "rgba(255, 255, 255, 0.45)";
      } else if (p.type === "bounce") {
        fillCol = "#065f46";
        capCol = "#34d399";
        strokeCol = "#10b981";
      } else if (p.type === "glass") {
        fillCol = "rgba(147, 197, 253, 0.24)";
        capCol = "rgba(224, 242, 254, 0.8)";
        strokeCol = "rgba(147, 197, 253, 0.55)";
      } else {
        const th = gameState.stageTheme;
        if (th === "nature") {
          fillCol = "#252d2a";
          capCol = isThin ? "#34d399" : "#10b981";
          strokeCol = "#18201d";
        } else if (th === "ice") {
          fillCol = "#1e2f3d";
          capCol = isThin ? "#67e8f9" : "#38bdf8";
          strokeCol = "#0f202c";
        } else if (th === "desert") {
          fillCol = "#4a2c16";
          capCol = isThin ? "#fcd34d" : "#f59e0b";
          strokeCol = "#2e1a0c";
        } else if (th === "neon") {
          fillCol = "#141124";
          capCol = isThin ? "#22d3ee" : "#e879f9";
          strokeCol = "#3b2458";
        } else if (th === "volcano") {
          fillCol = "#291514";
          capCol = isThin ? "#fb7185" : "#ef4444";
          strokeCol = "#180a0a";
        } else if (th === "space") {
          fillCol = "#171f38";
          capCol = isThin ? "#38bdf8" : "#818cf8";
          strokeCol = "#27335c";
        } else if (th === "sky") {
          fillCol = "#233044";
          capCol = isThin ? "#fde047" : "#fbbf24";
          strokeCol = "#162030";
        } else if (th === "military") {
          fillCol = "#262b29";
          capCol = isThin ? "#a3e635" : "#84cc16";
          strokeCol = "#181c1a";
        } else if (th === "dungeon") {
          fillCol = "#1c191f";
          capCol = isThin ? "#c084fc" : "#f43f5e";
          strokeCol = "#110f14";
        } else if (th === "dark") {
          fillCol = "#161822";
          capCol = isThin ? "#818cf8" : "#6366f1";
          strokeCol = "#25293b";
        } else {
          fillCol = "#1e222b";
          capCol = isThin ? "#818cf8" : "#64748b";
          strokeCol = "#11141a";
        }
      }
      const drawBeveledDeck = (tctx, rx, ry, rw, rh) => {
        if (p.type === "glass" || p.breakable) {
          const jL = !!p._jaggedL;
          const jR = !!p._jaggedR;
          const jT = !!p._jaggedT;
          const jB = !!p._jaggedB;
          const buildGlassPath = () => {
            tctx.beginPath();
            tctx.moveTo(rx, ry);
            if (jT) {
              tctx.lineTo(rx + rw * 0.28, ry + 6);
              tctx.lineTo(rx + rw * 0.54, ry - 3);
              tctx.lineTo(rx + rw * 0.78, ry + 5);
              tctx.lineTo(rx + rw, ry);
            } else {
              tctx.lineTo(rx + rw, ry);
            }
            if (jR) {
              tctx.lineTo(rx + rw - 6, ry + rh * 0.28);
              tctx.lineTo(rx + rw + 3, ry + rh * 0.54);
              tctx.lineTo(rx + rw - 5, ry + rh * 0.78);
              tctx.lineTo(rx + rw, ry + rh);
            } else {
              tctx.lineTo(rx + rw, ry + rh);
            }
            if (jB) {
              tctx.lineTo(rx + rw * 0.74, ry + rh - 6);
              tctx.lineTo(rx + rw * 0.48, ry + rh + 3);
              tctx.lineTo(rx + rw * 0.24, ry + rh - 5);
              tctx.lineTo(rx, ry + rh);
            } else {
              tctx.lineTo(rx, ry + rh);
            }
            if (jL) {
              tctx.lineTo(rx + 6, ry + rh * 0.74);
              tctx.lineTo(rx - 3, ry + rh * 0.48);
              tctx.lineTo(rx + 5, ry + rh * 0.24);
            }
            tctx.closePath();
          };
          buildGlassPath();
          tctx.fillStyle = "rgba(147, 197, 253, 0.24)";
          tctx.fill();
          tctx.fillStyle = "rgba(224, 242, 254, 0.80)";
          tctx.fillRect(rx + 1, ry, Math.max(0, rw - 2), Math.min(4, rh * 0.25));
          tctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
          tctx.lineWidth = 1.5;
          tctx.beginPath();
          for (let sx = rx + 24; sx < rx + rw - 16; sx += 95) {
            tctx.moveTo(sx, ry + rh - 2);
            tctx.lineTo(sx + 14, ry + 3);
          }
          tctx.stroke();
          if (Array.isArray(p._cracks) && p._cracks.length > 0) {
            tctx.strokeStyle = "rgba(255, 255, 255, 0.90)";
            tctx.lineWidth = 1.3;
            const cy = ry + rh * 0.5;
            for (let ci = 0; ci < p._cracks.length; ci++) {
              const cx = p._cracks[ci];
              if (cx < rx || cx > rx + rw) continue;
              tctx.beginPath();
              tctx.moveTo(cx - 14, ry + 2);
              tctx.lineTo(cx - 3, cy + 1);
              tctx.lineTo(cx + 12, ry + rh - 2);
              tctx.moveTo(cx - 3, cy + 1);
              tctx.lineTo(cx + 13, ry + 3);
              tctx.moveTo(cx - 3, cy + 1);
              tctx.lineTo(cx - 11, ry + rh - 2);
              tctx.stroke();
            }
          }
          buildGlassPath();
          tctx.strokeStyle = "rgba(186, 230, 253, 0.65)";
          tctx.lineWidth = 1.8;
          tctx.stroke();
          return;
        }
        const rad = isThin ? Math.min(6, rh * 0.45) : 4;
        tctx.fillStyle = fillCol;
        tctx.beginPath();
        tctx.roundRect(rx, ry, rw, rh, rad);
        tctx.fill();
        const capH = isThin ? Math.min(4, rh * 0.35) : Math.min(6, rh * 0.25);
        tctx.fillStyle = capCol;
        tctx.beginPath();
        tctx.roundRect(rx, ry, rw, capH, [rad, rad, 1, 1]);
        tctx.fill();
        const rimMap = {
          volcano: "rgba(255, 165, 85, 0.55)",
          ice: "rgba(186, 230, 253, 0.62)",
          neon: "rgba(56, 189, 248, 0.62)",
          scifi_lab: "rgba(94, 234, 212, 0.52)",
          space: "rgba(125, 211, 252, 0.52)",
          nature: "rgba(163, 230, 53, 0.36)",
          haunted_forest: "rgba(163, 230, 53, 0.32)",
          dungeon: "rgba(196, 181, 253, 0.38)",
          dark: "rgba(148, 163, 184, 0.34)",
          sky: "rgba(255, 226, 168, 0.50)",
          desert: "rgba(253, 186, 116, 0.45)",
          military: "rgba(251, 191, 36, 0.38)",
          industrial: "rgba(251, 146, 60, 0.42)"
        };
        const rimCol = p.type === "bounce" ? "rgba(110, 231, 183, 0.72)" : (rimMap[gameState.stageTheme] || "rgba(255, 255, 255, 0.30)");
        tctx.fillStyle = rimCol;
        tctx.fillRect(rx + 2, ry + 1, Math.max(0, rw - 4), 2);
        if (!isThin && rh >= 18) {
          tctx.fillStyle = "rgba(0,0,0,0.42)";
          tctx.fillRect(rx + 1, ry + rh - Math.min(7, rh * 0.25), Math.max(0, rw - 2), Math.min(7, rh * 0.25));
          tctx.fillStyle = "rgba(0,0,0,0.22)";
          tctx.fillRect(rx + 3, ry + rh, Math.max(0, rw - 6), 4);
        }
        if (isThin && rw >= 60) {
          tctx.fillStyle = "rgba(255,255,255,0.12)";
          for (let tx = rx + 18; tx < rx + rw - 18; tx += 28) {
            tctx.fillRect(tx, ry + rh - 4, 10, 2);
          }
        }
        if (typeof drawPlatformSurface === "function") {
          drawPlatformSurface(tctx, p, rx, ry, rw, rh, gameState.stageTheme);
        }
        if (p.type === "bounce" && rw >= 30) {
          tctx.strokeStyle = "#a7f3d0";
          tctx.lineWidth = 2;
          const midX = rx + rw / 2;
          tctx.beginPath();
          tctx.moveTo(midX - 8, ry + rh * 0.68);
          tctx.lineTo(midX, ry + rh * 0.34);
          tctx.lineTo(midX + 8, ry + rh * 0.68);
          tctx.stroke();
        }
        tctx.strokeStyle = strokeCol;
        tctx.lineWidth = 2;
        tctx.beginPath();
        tctx.roundRect(rx, ry, rw, rh, rad);
        tctx.stroke();
        if (p._isCrown) {
          const hasKing = gameState.fighters.some((ff) => !ff.isDead && !ff.spec && ff.isKing);
          const cx = rx + rw / 2;
          if (!hasKing) {
            const bob = Math.sin(frameNow * 5e-3) * 5;
            tctx.fillStyle = "rgba(251, 191, 36, 0.14)";
            tctx.fillRect(rx + 12, ry - 110, Math.max(0, rw - 24), 110);
            tctx.save();
            tctx.translate(cx, ry - 38 + bob);
            tctx.fillStyle = "#fbbf24";
            tctx.strokeStyle = "#92400e";
            tctx.lineWidth = 2.5;
            tctx.beginPath();
            tctx.moveTo(-20, 12);
            tctx.lineTo(-24, -10);
            tctx.lineTo(-10, 0);
            tctx.lineTo(0, -16);
            tctx.lineTo(10, 0);
            tctx.lineTo(24, -10);
            tctx.lineTo(20, 12);
            tctx.closePath();
            tctx.fill();
            tctx.stroke();
            tctx.fillStyle = "#ef4444";
            tctx.beginPath();
            tctx.arc(0, 4, 3.5, 0, Math.PI * 2);
            tctx.fill();
            tctx.restore();
            tctx.font = "800 10px Orbitron";
            tctx.textAlign = "center";
            tctx.fillStyle = "#fde68a";
            tctx.fillText("KING'S THRONE", cx, ry - 64 + bob * 0.4);
          }
        }
      };
      if (p.type === "rotating" && p._rotAngle !== void 0) {
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        const hw = p.w / 2;
        const hh = p.h / 2;
        const rad = Math.min(7, p.h * 0.45);
        const capH = Math.min(3.5, p.h * 0.24);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(p._rotAngle);
        ctx.fillStyle = fillCol;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, p.w, p.h, rad);
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = capCol;
        ctx.fillRect(-hw, -hh, p.w, capH);
        ctx.fillRect(-hw, hh - capH, p.w, capH);
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.fillRect(-hw + 2, -hh + capH, Math.max(0, p.w - 4), 1);
        ctx.fillRect(-hw + 2, hh - capH - 1, Math.max(0, p.w - 4), 1);
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(-hw + 12, -0.75, Math.max(0, p.w - 24), 1.5);
        ctx.restore();
        ctx.strokeStyle = p._iceJammed ? "#7fe9ff" : strokeCol;
        ctx.lineWidth = p._iceJammed ? 2.6 : 2;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, p.w, p.h, rad);
        ctx.stroke();
        ctx.restore();
      } else {
        // Firefox DrawTargetWebgl has a strict shared texture atlas cap; skip per-platform ImageBitmap on Gecko so it never demotes to CPU
        const isGecko = typeof navigator !== "undefined" && /Firefox/i.test(navigator.userAgent);
        const isStaticPlat = !isGecko && !p._isCrown && !p.breakable && p.type !== "glass" && p.type !== "conveyor" && p.targetX === void 0 && !p.moving && !p.vx && !p.vy && !p.speed && p.w > 0 && p.h > 0 && p.w <= 2400 && p.h <= 600;
        if (isStaticPlat) {
          const pKey = `${p.type || "solid"}_${Math.round(p.w)}_${Math.round(p.h)}_${Math.round(p.x)}_${Math.round(p.y)}`;
          let entry = window._platBmpCache.map.get(pKey);
          if (!entry) {
            const padX = 4, padTop = 4, padBot = 24;
            const cw = Math.ceil(p.w + padX * 2);
            const ch = Math.ceil(p.h + padTop + padBot);
            const pc = document.createElement("canvas");
            pc.width = cw;
            pc.height = ch;
            const pctx = pc.getContext("2d");
            pctx.translate(padX - p.x, padTop - p.y);
            drawBeveledDeck(pctx, p.x, p.y, p.w, p.h);
            entry = { img: pc, padX, padTop, cw, ch };
            if (window._platBmpCache.map.size > 64) window._platBmpCache.map.clear();
            window._platBmpCache.map.set(pKey, entry);
            if (typeof createImageBitmap === "function") {
              createImageBitmap(pc).then((bmp) => { entry.img = bmp; }).catch(() => {});
            }
          }
          ctx.drawImage(entry.img, p.x - entry.padX, p.y - entry.padTop, entry.cw, entry.ch);
        } else {
          drawBeveledDeck(ctx, p.x, p.y, p.w, p.h);
        }
        if (p._iceJammed) {
          ctx.save();
          ctx.strokeStyle = "#7fe9ff";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, p.w, p.h, 4);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (p.type === "conveyor" && p.beltSpeed) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(p.x, p.y, p.w, p.h);
        ctx.clip();
        const spd = p.beltSpeed > 0 ? 1 : -1;
        const activeBelt = !gameState.countdown || gameState.countdown <= 0;
        const flow = activeBelt ? Date.now() * 0.06 * Math.abs(p.beltSpeed) % 28 * spd : 0;
        ctx.strokeStyle = activeBelt ? "#f59e0b" : "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let cx = p.x - 28; cx < p.x + p.w + 28; cx += 28) {
          const ax = cx + flow;
          ctx.moveTo(ax - spd * 6, p.y + 6);
          ctx.lineTo(ax + spd * 5, p.y + p.h * 0.5);
          ctx.lineTo(ax - spd * 6, p.y + p.h - 6);
        }
        ctx.stroke();
        ctx.restore();
      } else if (p.type === "moving") {
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = "rgba(255,255,255,0.15)";
        ctx.lineWidth = 2;
        const dir = p.dir || "right";
        const isVert = dir === "up" || dir === "down";
        const spd = dir === "left" || dir === "up" ? -1 : 1;
        const flow = Date.now() % 1e3 / 1e3 * 40 * spd;
        ctx.beginPath();
        if (isVert) {
          for (let li = -40; li < p.h + 20; li += 20) {
            ctx.moveTo(p.x, p.y + li + flow);
            ctx.lineTo(p.x + p.w, p.y + li - 10 + flow);
          }
        } else {
          for (let li = -40; li < p.w + 20; li += 20) {
            ctx.moveTo(p.x + li + flow, p.y);
            ctx.lineTo(p.x + li - 10 + flow, p.y + p.h);
          }
        }
        ctx.stroke();
        ctx.restore();
      }
    });
  }
  if (window._clientIce && window._clientIce.hasIce && window._clientIce.canvas) {
    const ic = window._clientIce;
    // Debounce ImageBitmap rebuild until carving settles (avoids GPU stalls during rapid fire/laser)
    if (typeof createImageBitmap === "function" && ic._bmpVer !== ic._ver && !ic._bmpPending && frameNow - (ic._lastCarveAt || 0) > 350) {
      ic._bmpPending = true;
      ic._lastBmpAt = frameNow;
      const reqVer = ic._ver;
      createImageBitmap(ic.canvas).then((bmp) => {
        ic._bmpPending = false;
        if (ic._bmp) {
          try { ic._bmp.close(); } catch {}
        }
        ic._bmp = bmp;
        ic._bmpVer = reqVer;
      }).catch(() => { ic._bmpPending = false; });
    }
    const srcIce = (ic._bmp && ic._bmpVer === ic._ver) ? ic._bmp : ic.canvas;
    const iw = srcIce.width || 0;
    const ih = srcIce.height || 0;
    const vx0 = Math.max(0, Math.floor(cullLeft - 32));
    const vx1 = Math.min(iw, Math.ceil(cullRight + 32));
    const halfViewH = (uiH / Math.max(0.25, scale)) * 0.5;
    const vy0 = Math.max(0, Math.floor(camY - halfViewH - 32));
    const vy1 = Math.min(ih, Math.ceil(camY + halfViewH + 32));
    if (vx1 > vx0 && vy1 > vy0) {
      const regions = ic.regions;
      if (regions && regions.length > 0) {
        for (let ri = 0; ri < regions.length; ri++) {
          const r = regions[ri];
          const rx0 = r.x > vx0 ? r.x : vx0;
          const ry0 = r.y > vy0 ? r.y : vy0;
          const rx1 = r.x2 < vx1 ? r.x2 : vx1;
          const ry1 = r.y2 < vy1 ? r.y2 : vy1;
          const rw = rx1 - rx0;
          const rh = ry1 - ry0;
          if (rw > 0 && rh > 0) {
            ctx.drawImage(srcIce, rx0, ry0, rw, rh, rx0, ry0, rw, rh);
          }
        }
      } else {
        ctx.drawImage(srcIce, vx0, vy0, vx1 - vx0, vy1 - vy0, vx0, vy0, vx1 - vx0, vy1 - vy0);
      }
    }
  }
  if (gameState.spikes) {
    const th = gameState.stageTheme;
    let spikeFill = "#ff4757";
    let spikeStroke = "#0b0d14";
    let spikeGlint = "#ffffff";
    if (th === "volcano") {
      spikeFill = "#e2e8f0";
      spikeStroke = "#0b0d14";
      spikeGlint = "#fef08a";
    } else if (th === "nature") {
      spikeFill = "#facc15";
      spikeStroke = "#0b0d14";
      spikeGlint = "#ffffff";
    } else if (th === "ice") {
      spikeFill = "#bae6fd";
      spikeStroke = "#0f172a";
      spikeGlint = "#ffffff";
    } else if (th === "sky") {
      spikeFill = "#334155";
      spikeStroke = "#0b0d14";
      spikeGlint = "#f8fafc";
    }
    gameState.spikes.forEach((s) => {
      const w = s.w || 40;
      const h = s.h || 20;
      const toothCount = Math.max(2, Math.round(w / 20));
      const toothW = w / toothCount;
      const startX = -w / 2;
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.dir) {
        ctx.rotate(s.dir * Math.PI / 180);
      }
      ctx.beginPath();
      for (let i = 0; i < toothCount; i++) {
        const tx0 = startX + i * toothW;
        const txMid = tx0 + toothW * 0.5;
        const tx1 = tx0 + toothW;
        if (i === 0) ctx.moveTo(tx0, 0);
        ctx.lineTo(txMid, -h);
        ctx.lineTo(tx1, 0);
      }
      ctx.closePath();
      ctx.fillStyle = spikeFill;
      ctx.fill();
      ctx.strokeStyle = spikeStroke;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.strokeStyle = spikeGlint;
      ctx.lineWidth = 1.4;
      const glintHalf = Math.min(3, toothW * 0.16);
      ctx.beginPath();
      for (let i = 0; i < toothCount; i++) {
        const txMid = startX + (i + 0.5) * toothW;
        ctx.moveTo(txMid - glintHalf, -h + 5);
        ctx.lineTo(txMid, -h + 1);
        ctx.lineTo(txMid + glintHalf, -h + 5);
      }
      ctx.stroke();
      ctx.restore();
    });
  }
  if (typeof drawBackDecors === "function") {
    drawBackDecors(ctx, gameState.decors, gameState.stageTheme || gameState.theme, cullLeft, cullRight, now, gameState.platforms, gameState.stageId);
  }
  // Surface scorch & frost decals on platforms (pre-baked ImageBitmap, 0 per-frame gradients)
  if (!window.spawnSurfaceDecal) {
    window._surfaceDecals = [];
    window.spawnSurfaceDecal = (x, y, kind = "scorch", scl = 1) => {
      if (window.SS_EFFECTS === "clean" || window.SS_QUALITY === "low") return;
      const plats = gameState && gameState.platforms;
      if (!plats || !plats.length) return;
      let bestP = null, bestDy = 115;
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        if (!p || p._gone || p.type === "bumper" || p.type === "rotating" || p.type === "cloud" || p.type === "bounce") continue;
        if (x < p.x - 24 || x > p.x + p.w + 24) continue;
        const dy = Math.abs(p.y - y);
        if (dy < bestDy) { bestDy = dy; bestP = p; }
      }
      if (!bestP) return;
      const rawW = Math.round(96 * (scl || 1));
      const left = Math.max(bestP.x + 2, x - rawW * 0.5);
      const right = Math.min(bestP.x + bestP.w - 2, x + rawW * 0.5);
      const w = right - left;
      if (w < 14) return;
      const h = Math.min(bestP.h || 20, Math.round(18 * (scl || 1)));
      if (window._surfaceDecals.length >= 24) window._surfaceDecals.shift();
      window._surfaceDecals.push({ x: left, y: bestP.y, w, h, kind, life: 6.5, maxLife: 6.5, plat: bestP });
    };
  }
  if (window._surfaceDecals && window._surfaceDecals.length > 0) {
    if (!window._decalSprites) {
      const makeDecal = (isFreeze) => {
        const c = document.createElement("canvas");
        c.width = 128; c.height = 28;
        const g = c.getContext("2d");
        const rg = g.createRadialGradient(64, 4, 4, 64, 6, 62);
        if (isFreeze) {
          rg.addColorStop(0, "rgba(224, 242, 254, 0.90)");
          rg.addColorStop(0.45, "rgba(56, 189, 248, 0.58)");
          rg.addColorStop(1, "rgba(14, 165, 233, 0)");
        } else {
          rg.addColorStop(0, "rgba(8, 6, 10, 0.92)");
          rg.addColorStop(0.55, "rgba(24, 16, 18, 0.65)");
          rg.addColorStop(1, "rgba(15, 10, 12, 0)");
        }
        g.fillStyle = rg;
        g.fillRect(0, 0, 128, 28);
        // Subtle top rim detail (ember glow for scorch, crystalline glint for freeze)
        g.fillStyle = isFreeze ? "rgba(255, 255, 255, 0.72)" : "rgba(234, 88, 12, 0.28)";
        g.fillRect(26, 1, 76, 2.5);
        return c;
      };
      const scC = makeDecal(false), frC = makeDecal(true);
      const entry = { scorch: scC, freeze: frC };
      window._decalSprites = entry;
      if (typeof createImageBitmap === "function") {
        createImageBitmap(scC).then((b) => { entry.scorch = b; }).catch(() => {});
        createImageBitmap(frC).then((b) => { entry.freeze = b; }).catch(() => {});
      }
    }
    const ds = window._decalSprites;
    ctx.save();
    for (let di = window._surfaceDecals.length - 1; di >= 0; di--) {
      const d = window._surfaceDecals[di];
      d.life -= dt;
      if (d.life <= 0 || (d.plat && d.plat._gone)) {
        window._surfaceDecals[di] = window._surfaceDecals[window._surfaceDecals.length - 1];
        window._surfaceDecals.pop();
        continue;
      }
      if (d.x + d.w < cullLeft || d.x > cullRight || d.y + d.h < cullTop || d.y > cullBottom) continue;
      ctx.globalAlpha = d.life < 2.0 ? (d.life / 2.0) * 0.9 : 0.9;
      ctx.drawImage(d.kind === "freeze" ? ds.freeze : ds.scorch, d.x, d.y, d.w, d.h);
    }
    ctx.restore();
  }
  if (gameState.blackHole) {
    const bh = gameState.blackHole;
    const r = bh.r || 30;
    ctx.save();
    ctx.translate(bh.x, bh.y);
    if (window.SSGlow && window.SSGlow.isEnabled()) {
      const bhPulse = 1 + Math.sin(now * 0.006) * 0.12;
      window.SSGlow.drawRadial(ctx, "purple", 0, 0, r * 3.1 * bhPulse, 0.85);
    }
    ctx.rotate(now * 3e-3);
    ctx.strokeStyle = "rgba(168, 85, 247, 0.42)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 1.6);
    ctx.stroke();
    ctx.strokeStyle = "rgba(232, 121, 249, 0.72)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0.5, Math.PI * 2.1);
    ctx.stroke();
    ctx.fillStyle = "#05030a";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f0abfc";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  if (gameState.portals) {
    const _drawPortalOval = (pt, col, glow, bright, darkFill, glowKind) => {
      if (!pt) return;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      if (pt.dir === "up" || pt.dir === "down") ctx.rotate(Math.PI * 0.5);
      const t = now * 4e-3;
      const pulse = 1 + Math.sin(t * 2.2) * 0.05;
      const rx = 20 * pulse, ry = 34 * pulse;
      if (window.SSGlow && window.SSGlow.isEnabled()) {
        window.SSGlow.drawEllipse(ctx, glowKind || "cyan", 0, 0, rx * 2.4, ry * 2.1, 0.85);
      } else {
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx + 8, ry + 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = darkFill;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineCap = "round";
      for (let ring = 0; ring < 3; ring++) {
        const aStart = t * (ring % 2 === 0 ? 1.5 : -1.2) + ring * 2.1;
        ctx.strokeStyle = ring === 0 ? bright : col;
        ctx.lineWidth = ring === 0 ? 2.2 : 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * (0.45 + ring * 0.18), ry * (0.45 + ring * 0.18), 0, aStart, aStart + 2.2);
        ctx.stroke();
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = bright;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx - 1, ry - 1, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = bright;
      for (let m = 0; m < 4; m++) {
        const ma = t * 1.8 + m * (Math.PI / 2);
        ctx.beginPath();
        ctx.arc(Math.cos(ma) * (rx + 4), Math.sin(ma) * (ry + 4), 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    _drawPortalOval(gameState.portals.blue, "#0ea5e9", "rgba(56, 189, 248, 0.28)", "#e0f2fe", "rgba(7, 25, 48, 0.90)", "cyan");
    _drawPortalOval(gameState.portals.orange, "#f97316", "rgba(251, 146, 60, 0.28)", "#ffedd5", "rgba(48, 18, 6, 0.90)", "fire");
    if (Array.isArray(gameState.portals.pairs)) {
      const pairPalettes = [
        [["#0ea5e9", "rgba(56, 189, 248, 0.28)", "#e0f2fe", "rgba(7, 25, 48, 0.90)", "cyan"], ["#f97316", "rgba(251, 146, 60, 0.28)", "#ffedd5", "rgba(48, 18, 6, 0.90)", "fire"]],
        [["#a855f7", "rgba(168, 85, 247, 0.28)", "#f3e8ff", "rgba(38, 10, 56, 0.90)", "purple"], ["#10b981", "rgba(16, 185, 129, 0.28)", "#d1fae5", "rgba(6, 42, 30, 0.90)", "green"]]
      ];
      for (let pi = 0; pi < gameState.portals.pairs.length; pi++) {
        const pr = gameState.portals.pairs[pi];
        if (!pr) continue;
        const pal = pairPalettes[pi % pairPalettes.length];
        _drawPortalOval(pr.a, pal[0][0], pal[0][1], pal[0][2], pal[0][3], pal[0][4]);
        _drawPortalOval(pr.b, pal[1][0], pal[1][1], pal[1][2], pal[1][3], pal[1][4]);
      }
    }
  }
  if (window._portalShots && window._portalShots.length > 0) {
    for (let i = window._portalShots.length - 1; i >= 0; i--) {
      const ps = window._portalShots[i];
      ps.life--;
      if (ps.life <= 0) {
        window._portalShots.splice(i, 1);
        continue;
      }
      const prog = 1 - ps.life / ps.maxLife;
      const al = 1 - prog;
      ctx.save();
      ctx.globalAlpha = al;
      ctx.lineCap = "round";
      if (window.SSGlow && window.SSGlow.isEnabled()) {
        const pKind = (ps.col && (ps.col.includes("f973") || ps.col.includes("fb92"))) ? "fire" : "cyan";
        window.SSGlow.drawRadial(ctx, pKind, ps.x2, ps.y2, 34 + prog * 48, al * 0.85);
      }
      ctx.strokeStyle = ps.col;
      ctx.lineWidth = 10 * al;
      ctx.beginPath();
      ctx.moveTo(ps.x1, ps.y1);
      ctx.lineTo(ps.x2, ps.y2);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.5 * al;
      ctx.beginPath();
      ctx.moveTo(ps.x1, ps.y1);
      ctx.lineTo(ps.x2, ps.y2);
      ctx.stroke();
      ctx.strokeStyle = ps.col;
      ctx.lineWidth = 3.5 * al;
      ctx.beginPath();
      ctx.ellipse(ps.x2, ps.y2, 12 + prog * 38, 18 + prog * 54, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (gameState.hotPotato && gameState.hotPotato.id) {
    const holder = gameState.fighters.find((ff) => ff.id === gameState.hotPotato.id && !ff.isDead && !ff.spec);
    if (holder) {
      const hx = holder.x + (holder.jg ? 24 : 16);
      const hy = holder.y - 82 + Math.sin(now * 0.02) * 3;
      const secs = Math.max(0, gameState.hotPotato.t || 0);
      const urg = secs <= 2;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.fillStyle = urg ? "#ef4444" : "#1f2937";
      ctx.strokeStyle = urg ? "#fef08a" : "#ef4444";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "900 16px Orbitron";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(String(secs), 0, 1);
      ctx.restore();
    }
  }
  // Sudden Death and Saws are rendered later (after pickups, fighters & weapons) so they always appear in front.
  // Pre-rendered 2x ImageBitmap cache for BOX A (wooden supply crate) & TNT A (red dynamite crate)
  if (!window._boxSprites) {
    const _buildBoxSprite = (isTnt) => {
      const c = document.createElement("canvas");
      c.width = 112;
      c.height = 112;
      const g = c.getContext("2d");
      g.save();
      g.scale(2, 2);
      g.translate(28, 28);
      g.lineCap = "round";
      g.lineJoin = "round";
      const ink = "#0d0f17";
      const frameT = 6.5;
      const inner = 25 - frameT; // 18.5

      // 1. Inner vertical wood slats
      const bgGrad = g.createLinearGradient(-inner, -inner, inner, inner);
      if (isTnt) {
        bgGrad.addColorStop(0, "#d4332a");
        bgGrad.addColorStop(1, "#981b1b");
      } else {
        bgGrad.addColorStop(0, "#c8843f");
        bgGrad.addColorStop(1, "#945622");
      }
      g.fillStyle = bgGrad;
      g.fillRect(-inner, -inner, inner * 2, inner * 2);

      // Vertical plank grooves & subtle wood grain lines
      const plankXs = [-9.2, 0, 9.2];
      for (const px of plankXs) {
        g.strokeStyle = isTnt ? "rgba(45,8,8,0.68)" : "rgba(42,20,6,0.68)";
        g.lineWidth = 1.35;
        g.beginPath(); g.moveTo(px, -inner); g.lineTo(px, inner); g.stroke();
        g.strokeStyle = isTnt ? "rgba(255,150,140,0.22)" : "rgba(255,214,153,0.24)";
        g.lineWidth = 0.85;
        g.beginPath(); g.moveTo(px + 1.1, -inner); g.lineTo(px + 1.1, inner); g.stroke();
      }
      g.strokeStyle = isTnt ? "rgba(69,10,10,0.24)" : "rgba(66,32,6,0.22)";
      g.lineWidth = 0.75;
      for (const [gx, y1, y2] of [[-14, -15, 6], [-4.5, -10, 14], [4.5, -16, 10], [14, -6, 16]]) {
        g.beginPath(); g.moveTo(gx, y1); g.lineTo(gx + 0.6, y2); g.stroke();
      }

      // Inner recess drop shadow from outer frame
      g.strokeStyle = "rgba(13,15,23,0.34)";
      g.lineWidth = 2.6;
      g.strokeRect(-inner + 1, -inner + 1, inner * 2 - 2, inner * 2 - 2);

      // 2. Diagonal cross-brace plank (bottom-left to top-right, clipped inside inner recess)
      g.save();
      g.beginPath();
      g.rect(-inner, -inner, inner * 2, inner * 2);
      g.clip();
      g.rotate(-Math.PI / 4);
      // Drop shadow under diagonal plank
      g.fillStyle = "rgba(13,15,23,0.34)";
      g.fillRect(-30, -3.2, 60, 9.2);
      // Diagonal plank body
      const diagGrad = g.createLinearGradient(0, -4.5, 0, 4.5);
      if (isTnt) {
        diagGrad.addColorStop(0, "#e54037");
        diagGrad.addColorStop(1, "#a81e1a");
      } else {
        diagGrad.addColorStop(0, "#da984e");
        diagGrad.addColorStop(1, "#a66427");
      }
      g.fillStyle = diagGrad;
      g.fillRect(-30, -4.3, 60, 8.6);
      // Top bevel highlight
      g.fillStyle = isTnt ? "rgba(255,175,165,0.35)" : "rgba(255,226,173,0.38)";
      g.fillRect(-30, -3.6, 60, 1.4);
      // Dark outline edges
      g.strokeStyle = ink;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-30, -4.3); g.lineTo(30, -4.3);
      g.moveTo(-30, 4.3); g.lineTo(30, 4.3);
      g.stroke();
      g.restore();

      // 3. Outer wooden frame planks (4 mitered/overlapping sides)
      const drawFrameSide = (pts, cTop, cBot) => {
        const fg = g.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
        fg.addColorStop(0, cTop);
        fg.addColorStop(1, cBot);
        g.fillStyle = fg;
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]);
        g.closePath();
        g.fill();
        g.strokeStyle = ink;
        g.lineWidth = 1.5;
        g.stroke();
      };
      const fLight = isTnt ? "#e53935" : "#d9954c";
      const fMid = isTnt ? "#c62828" : "#bd7835";
      const fDark = isTnt ? "#991b1b" : "#8f511e";
      if (isTnt) {
        // Horizontal top/bottom rails + full vertical side stiles (matches TNT A!)
        drawFrameSide([[-25, -25], [25, -25], [25, -inner], [-25, -inner]], fLight, fMid);
        drawFrameSide([[-25, inner], [25, inner], [25, 25], [-25, 25]], fMid, fDark);
        drawFrameSide([[-25, -25], [-inner, -25], [-inner, 25], [-25, 25]], fLight, fMid);
        drawFrameSide([[inner, -25], [25, -25], [25, 25], [inner, 25]], fMid, fDark);
      } else {
        // 45-degree mitered frame (matches BOX A!)
        drawFrameSide([[-25, -25], [25, -25], [inner, -inner], [-inner, -inner]], fLight, fMid);
        drawFrameSide([[-25, -25], [-inner, -inner], [-inner, inner], [-25, 25]], fLight, fMid);
        drawFrameSide([[25, -25], [25, 25], [inner, inner], [inner, -inner]], fMid, fDark);
        drawFrameSide([[-25, 25], [-inner, inner], [inner, inner], [25, 25]], fMid, fDark);
      }
      // Subtle top & left frame bevel shine
      g.strokeStyle = isTnt ? "rgba(255,180,170,0.34)" : "rgba(255,228,176,0.36)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(-23.2, 22); g.lineTo(-23.2, -23.2); g.lineTo(22, -23.2);
      g.stroke();

      // 4. Corner hardware
      if (!isTnt) {
        // BOX A: 4 dark iron triangular/chamfered corner brackets with rivets
        const corners = [
          [[-25, -25], [-13, -25], [-25, -13], [-21.5, -21.5], [-17, -22.2], [-22.2, -17]],
          [[25, -25], [13, -25], [25, -13], [21.5, -21.5], [17, -22.2], [22.2, -17]],
          [[-25, 25], [-13, 25], [-25, 13], [-21.5, 21.5], [-17, 22.2], [-22.2, 17]],
          [[25, 25], [13, 25], [25, 13], [21.5, 21.5], [17, 22.2], [22.2, 17]]
        ];
        for (const [p0, p1, p2, r0, r1, r2] of corners) {
          const mg = g.createLinearGradient(p0[0], p0[1], (p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5);
          mg.addColorStop(0, "#756a61");
          mg.addColorStop(1, "#3b3430");
          g.fillStyle = mg;
          g.strokeStyle = ink;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(p0[0], p0[1]);
          g.lineTo(p1[0], p1[1]);
          g.lineTo(p2[0], p2[1]);
          g.closePath();
          g.fill();
          g.stroke();
          for (const rv of [r0, r1, r2]) {
            g.fillStyle = "#1c1917";
            g.beginPath(); g.arc(rv[0], rv[1], 1.25, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#b5aba1";
            g.beginPath(); g.arc(rv[0] - 0.35, rv[1] - 0.35, 0.55, 0, Math.PI * 2); g.fill();
          }
        }
      } else {
        // TNT A: Corner steel nail rivets on outer frame stiles
        for (const [nx, ny] of [[-21.7, -21.7], [21.7, -21.7], [-21.7, 21.7], [21.7, 21.7]]) {
          g.fillStyle = "#1e293b";
          g.beginPath(); g.arc(nx, ny, 1.5, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#94a3b8";
          g.beginPath(); g.arc(nx - 0.4, ny - 0.4, 0.65, 0, Math.PI * 2); g.fill();
        }
      }

      // Outer crisp dark comic border around the crate
      g.strokeStyle = ink;
      g.lineWidth = 2.2;
      g.beginPath();
      g.roundRect(-25, -25, 50, 50, 2);
      g.stroke();

      // 5. TNT A: Iconic wrapped cream paper banner + bold chunky red "TNT" letters!
      if (isTnt) {
        // Drop shadow below paper band
        g.fillStyle = "rgba(13,15,23,0.42)";
        g.beginPath();
        g.moveTo(-26, -7); g.lineTo(26, -7); g.lineTo(26, 12); g.lineTo(-26, 12);
        g.closePath();
        g.fill();
        // Slightly organic paper strip wrapping edges
        const papGrad = g.createLinearGradient(-26, 0, 26, 0);
        papGrad.addColorStop(0, "#d6c39c");
        papGrad.addColorStop(0.14, "#fef3c7");
        papGrad.addColorStop(0.86, "#fef3c7");
        papGrad.addColorStop(1, "#d6c39c");
        g.fillStyle = papGrad;
        g.strokeStyle = ink;
        g.lineWidth = 1.7;
        g.beginPath();
        g.moveTo(-26, -9.2);
        g.lineTo(-8, -9.8);
        g.lineTo(10, -9.0);
        g.lineTo(26, -9.5);
        g.lineTo(25.6, 9.4);
        g.lineTo(6, 8.9);
        g.lineTo(-11, 9.7);
        g.lineTo(-25.8, 9.1);
        g.closePath();
        g.fill();
        g.stroke();
        // Subtle fold crease highlight at left/right wrap edges
        g.strokeStyle = "rgba(120,86,40,0.28)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(-22.5, -8.5); g.lineTo(-22.5, 8.5);
        g.moveTo(22.5, -8.5); g.lineTo(22.5, 8.5);
        g.stroke();
        // Vector-drawn chunky "TNT" block letters (zero font dependency, identical across all OS/browsers!)
        const drawTntLetters = (ox, oy, col) => {
          g.fillStyle = col;
          // Left 'T'
          g.fillRect(ox - 16.5, oy - 5.5, 9.6, 2.7);
          g.fillRect(ox - 13.3, oy - 5.5, 3.2, 11.2);
          // Middle 'N'
          g.fillRect(ox - 5.2, oy - 5.5, 2.9, 11.2);
          g.fillRect(ox + 2.3, oy - 5.5, 2.9, 11.2);
          g.beginPath();
          g.moveTo(ox - 5.2, oy - 5.5);
          g.lineTo(ox - 2.0, oy - 5.5);
          g.lineTo(ox + 5.2, oy + 5.7);
          g.lineTo(ox + 2.0, oy + 5.7);
          g.closePath();
          g.fill();
          // Right 'T'
          g.fillRect(ox + 6.9, oy - 5.5, 9.6, 2.7);
          g.fillRect(ox + 10.1, oy - 5.5, 3.2, 11.2);
        };
        drawTntLetters(0.7, 0.9, "#450a0a");
        drawTntLetters(0, 0.1, "#b91c1c");
      }

      g.restore();
      const entry = { img: c };
      if (typeof createImageBitmap === "function") {
        createImageBitmap(c).then((bmp) => { entry.img = bmp; }).catch(() => {});
      }
      return entry;
    };
    window._boxSprites = { normal: _buildBoxSprite(false), tnt: _buildBoxSprite(true) };
  }
  for (let i = 0; i < gameState.boxes.length; i++) {
    const b = gameState.boxes[i];
    if (b.broken) continue;
    if (b.targetX !== void 0) {
      const lerpFactor = 1 - Math.exp(-25 * dt);
      b.x += (b.targetX - b.x) * lerpFactor;
      b.y += (b.targetY - b.y) * lerpFactor;
      if (b.targetAngle !== void 0) b.angle += (b.targetAngle - b.angle) * lerpFactor;
    }
    if (b.x + 60 < cullLeft || b.x - 60 > cullRight || b.y + 60 < cullTop || b.y - 60 > cullBottom) continue;
    const spr = b.tnt ? window._boxSprites.tnt.img : window._boxSprites.normal.img;
    ctx.save();
    ctx.translate(b.x + 25, b.y + 25);
    ctx.rotate(b.angle || 0);
    ctx.drawImage(spr, -28, -28, 56, 56);
    ctx.restore();
  }
  const PICKUP_GRIP_OFFSETS = window._pickupGripOffsets || (window._pickupGripOffsets = {
    awp: { x: 27.5, y: 3.5 },
    ak47: { x: 12.5, y: 7 },
    m4: { x: 15, y: 6 },
    rocket: { x: 17.5, y: 0 },
    shotgun: { x: 10, y: 1.5 },
    pistol: { x: 5, y: 5 },
    sword: { x: 17.5, y: -1 },
    javelin: { x: 14, y: 0 },
    bow: { x: 0, y: 0 },
    grenade: { x: -2, y: -2 },
    freeze: { x: -2, y: -2 },
    ninjaStar: { x: 0, y: 0 },
    laser: { x: 13, y: 0 }
  });
  const CAPSULE_COLORS = window._capsuleColors || (window._capsuleColors = { medkit: "#2ecc71", adrenaline: "#f1c40f", phantom: "#9b59b6", overdrive: "#1abc9c", aegis: "#3498db", poison: "#2ecc71", confusion: "#1abc9c", frostbite: "#f1c40f", disarm: "#9b59b6", jackinthebox: "#3498db" });
  const CAPSULE_EMOJIS = window._capsuleEmojis || (window._capsuleEmojis = { medkit: "\u{1F48A}", adrenaline: "\u26A1", phantom: "\u{1F47B}", overdrive: "\u{1F680}", aegis: "\u{1F6E1}\uFE0F", poison: "\u2620", confusion: "\u{1F300}", frostbite: "\u{1F9CA}", disarm: "\u{1F6AB}", jackinthebox: "\u{1F4A5}" });
  if (!window._specEmojiSprites) window._specEmojiSprites = new Map();
  const getCachedEmoji = (em) => {
    let entry = window._specEmojiSprites.get(em);
    if (!entry) {
      const sp = document.createElement("canvas");
      sp.width = 48;
      sp.height = 48;
      const sc = sp.getContext("2d");
      sc.font = "30px sans-serif";
      sc.textAlign = "center";
      sc.textBaseline = "middle";
      sc.fillText(em, 24, 25);
      entry = { img: sp };
      window._specEmojiSprites.set(em, entry);
      if (typeof createImageBitmap === "function") {
        createImageBitmap(sp).then((bmp) => { entry.img = bmp; }).catch(() => {});
      }
    }
    return entry.img;
  };
  for (let i = 0; i < gameState.pickups.length; i++) {
    const p = gameState.pickups[i];
    if (p.targetX !== void 0) {
      const pdx = p.targetX - p.x;
      const pdy = p.targetY - p.y;
      if (pdx * pdx + pdy * pdy > 14400) {
        p.x = p.targetX;
        p.y = p.targetY;
      } else {
        const lerpFactor = 1 - Math.exp(-25 * dt);
        p.x += pdx * lerpFactor;
        p.y += pdy * lerpFactor;
      }
      if (p.targetAngle !== void 0) p.angle += (p.targetAngle - p.angle) * (1 - Math.exp(-25 * dt));
    }
    if (p.x + 80 < cullLeft || p.x - 80 > cullRight || p.y + 80 < cullTop || p.y - 80 > cullBottom) continue;
    if (p._bornAt === void 0) p._bornAt = frameNow;
    const popAge = frameNow - p._bornAt;
    const popU = (p.type !== "blood_orb" && popAge >= 0 && popAge < 280) ? popAge / 280 : 1;
    const popScale = popU < 1
      ? (popU < 0.62 ? 0.22 + (popU / 0.62) * 0.96 : 1.18 - ((popU - 0.62) / 0.38) * 0.18)
      : 1;
    ctx.save();
    ctx.translate(p.x + (p.w || 40) / 2, p.y + (p.h || 25) / 2);
    if (popU < 0.85 && typeof Cosmetics !== "undefined" && Cosmetics._drawStar4) {
      const spA = Math.sin((popU / 0.85) * Math.PI);
      ctx.save();
      ctx.fillStyle = "#fffef0";
      ctx.globalAlpha = spA * 0.92;
      Cosmetics._drawStar4(ctx, 0, 0, 12 * spA, 3.2 * spA, popU * 4.5);
      ctx.restore();
    }
    ctx.rotate(p.angle || 0);
    if (popScale !== 1) ctx.scale(popScale, popScale);
    const go = PICKUP_GRIP_OFFSETS[p.type] || { x: 0, y: 0 };
    ctx.translate(-go.x, -go.y);
    if (p.expiresAt) {
      const remaining = p.expiresAt - frameNow;
      if (remaining < 2e3 && Math.floor(frameNow / 120) % 2 === 0) ctx.globalAlpha = 0.35;
    }
    if (p.type === "blood_orb") {
      const pulse = 0.88 + Math.sin(frameNow * 0.01 + p.x) * 0.14;
      ctx.fillStyle = "rgba(220, 38, 38, 0.30)";
      ctx.beginPath();
      ctx.arc(0, 0, 12 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(0, 0, 7.5 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#fecaca";
      ctx.beginPath();
      ctx.arc(-2.5, -2.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "__capsule__" || p.capsuleType) {
      const ct = p.capsuleType || "medkit";
      const cc = CAPSULE_COLORS[ct] || "#fff";
      const pulse = 0.7 + Math.sin(frameNow * 6e-3) * 0.3;
      ctx.fillStyle = cc;
      ctx.globalAlpha = 0.22 * pulse;
      ctx.beginPath();
      ctx.roundRect(-18, -14, 36, 28, 9);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.roundRect(-14, -10, 28, 20, 6);
      ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(-12, -9, 14, 8, 4);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.drawImage(getCachedEmoji(CAPSULE_EMOJIS[ct] || "?"), -8, -8, 16, 16);
    } else {
      drawWeaponModel(p.type);
    }
    ctx.restore();
    if (myPlayer && !myPlayer.isDead && !myPlayer.spec) {
      const distSq = (myPlayer.x - p.x) * (myPlayer.x - p.x) + (myPlayer.y - p.y) * (myPlayer.y - p.y);
      if (distSq < 13500) {
        const _pickupNames = {
          lever: "WINCHESTER",
          hammer: "WARHAMMER",
          ninjaStar: "NINJA STAR",
          smg_m45: "M45 SMG",
          smg_ppsh: "PPSH-41",
          m4: "M4A1",
          portal_blue: "BLUE PORTAL",
          portal_orange: "ORANGE PORTAL",
          lightning_staff: "LIGHTNING STAFF",
          blood_staff: "BLOOD STAFF",
          ice_staff: "ICE STAFF",
          freeze: "FREEZE BOMB"
        };
        const isCap = p.type === "__capsule__" || !!p.capsuleType;
        const label = isCap
          ? (p.capsuleType || "BUFF").replace(/_/g, " ").toUpperCase()
          : (_pickupNames[p.type] || (p.type || "").replace(/_/g, " ").toUpperCase());
        if (label) {
          const lx = p.x + (p.w || 40) / 2;
          const ly = p.y - 14;
          ctx.font = "800 11px Orbitron";
          const tw = ctx.measureText(label).width + 14;
          ctx.fillStyle = "rgba(11, 13, 20, 0.88)";
          ctx.beginPath();
          ctx.roundRect(lx - tw / 2, ly - 12, tw, 18, 5);
          ctx.fill();
          ctx.fillStyle = "#f1f5f9";
          ctx.textAlign = "center";
          ctx.fillText(label, lx, ly + 1);
        }
      }
    }
  }
  for (let i = ghostTrails.length - 1; i >= 0; i--) {
    const g = ghostTrails[i];
    const a = g.life / (g.maxLife || 8) * 0.36;
    ctx.fillStyle = g.color || "#a5b4fc";
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.roundRect(g.x + 3, g.y + 4, 26, 42, 8);
    ctx.fill();
    g.life--;
    if (g.life <= 0) {
      ghostTrails[i] = ghostTrails[ghostTrails.length - 1];
      ghostTrails.pop();
    }
  }
  ctx.globalAlpha = 1;
  if (typeof Cosmetics !== "undefined" && window.SS_SHOW_AURAS !== false) {
    for (let i = 0; i < gameState.fighters.length; i++) {
      const f = gameState.fighters[i];
      if (!f.isDead && !f.spec && !(f.phantom > 0 && f.id !== myId) && f.x + 80 >= cullLeft && f.x - 80 <= cullRight && f.y + 80 >= cullTop && f.y - 80 <= cullBottom) {
        const auraX = f.jg ? f.x + 18 : f.x + 16;
        const auraY = f.jg ? f.y + 38 - (f.isCrouching ? 28 : 0) : f.y + 25 - (f.isCrouching ? 20 : 0);
        Cosmetics.spawnAuraParticles(auraX, auraY, f.aura, particles, now);
      }
    }
  }
  const _fpByTarget = new Map();
  for (let i = flyingPickups.length - 1; i >= 0; i--) {
    const fp = flyingPickups[i];
    fp._drawnInChar = false;
    let tX = fp.startX, tY = fp.startY - 40;
    let tP = null;
    if (fp.targetId) {
      tP = gameState.fighters.find((f) => f.id === fp.targetId);
    }
    if (tP) {
      let isJugg = tP.jg;
      let isCrouching = !!tP.isCrouching;
      let facingLeft = tP.angle !== void 0 && Math.abs(tP.angle) > Math.PI / 2;
      let cx = tP.x + (isJugg ? 24 : 12);
      let cy = tP.y + 25 - (isCrouching ? 20 : 0);
      let weaponY = isCrouching ? 8 : -2;
      let wX = 15;
      if (fp.wType === "sword" || fp.wType === "melee_sword") wX = 16;
      else if (fp.wType === "javelin" || fp.wType === "melee_javelin" || fp.wType === "melee_javelin_throw") wX = 11;
      let jgScale = isJugg ? 1.5 : 1;
      let pAngle = tP.angle || 0;
      let dx = wX;
      let dy = facingLeft ? -weaponY : weaponY;
      tX = cx + (Math.cos(pAngle) * dx - Math.sin(pAngle) * dy) * jgScale;
      tY = cy + (Math.sin(pAngle) * dx + Math.cos(pAngle) * dy) * jgScale;
    }
    const lerpFactor = 1 - Math.exp(-20 * dt);
    fp.x += (tX - fp.x) * lerpFactor;
    fp.y += (tY - fp.y) * lerpFactor;
    let targetAngle = 0;
    let isCharFacingLeft = false;
    if (tP && tP.angle !== void 0) {
      targetAngle = tP.angle;
      isCharFacingLeft = Math.abs(tP.angle) > Math.PI / 2;
    }
    let diff = targetAngle - fp.angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    fp.angle += diff * lerpFactor;
    fp.angle = Math.atan2(Math.sin(fp.angle), Math.cos(fp.angle));
    let flipT = (fp.maxLife - fp.life) / fp.maxLife;
    fp._renderFacingLeft = flipT > 0.8 ? isCharFacingLeft : Math.abs(fp.angle) > Math.PI / 2;
    fp.life -= dt * 60;
    if (fp.life <= 0) {
      flyingPickups.splice(i, 1);
    } else if (fp.targetId) {
      _fpByTarget.set(fp.targetId, fp);
    }
  }
  const _pChar0 = _profOn ? performance.now() : 0;
  for (let i = 0; i < gameState.fighters.length; i++) {
    const f = gameState.fighters[i];
    if (f.isDead || f.spec) continue;
    if (f.animT > 0) {
      f.animT -= dt * 60 * (isSlowMoActive ? 0.25 : 1);
      if (f.animT < 0) f.animT = 0;
    }
    if (!snapInterpActive && f.targetX !== void 0 && !(f.id === myId && _localPhys.active)) {
      const fdx = f.targetX - f.x;
      const fdy = f.targetY - f.y;
      if (fdx * fdx + fdy * fdy > 14400) {
        f.x = f.targetX;
        f.y = f.targetY;
      } else {
        const lerpFactor = 1 - Math.exp(-25 * dt);
        f.x += fdx * lerpFactor;
        f.y += fdy * lerpFactor;
      }
    }
    if (f.id === myId) {
      const scAim = f.jg ? 1.5 : 1;
      const isCrouchAim = !!f.isCrouching || f.anim === "crouch";
      const cX = f.jg ? f.x + 18 : f.x + 12;
      const cY = (f.jg ? f.y + 38 : f.y + 25) - (isCrouchAim ? (f.jg ? 28 : 20) : 0) + (f._weaponBobY || 0) * scAim;
      const rawAng = Math.atan2(mousePos.y - cY, mousePos.x - cX);
      const aimLeft = Math.abs(rawAng) > Math.PI / 2;
      const aimWY = (isCrouchAim ? 8 : -2) * scAim * (aimLeft ? -1 : 1);
      const adjX = cX - Math.sin(rawAng) * aimWY;
      const adjY = cY + Math.cos(rawAng) * aimWY;
      f.angle = Math.atan2(mousePos.y - adjY, mousePos.x - adjX);
    } else if (!snapInterpActive && f.targetAngle !== void 0 && f.angle !== void 0) {
      const lerpFactor = 1 - Math.exp(-25 * dt);
      let diff = f.targetAngle - f.angle;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      f.angle += diff * lerpFactor;
      f.angle = Math.atan2(Math.sin(f.angle), Math.cos(f.angle));
    }
    const _fp = _fpByTarget.get(f.id) || null;
    f._hideWeapon = !!_fp;
    f._isCatchingPickup = !!_fp;
    f._flyingPickup = _fp;
    if ((f.isDead && !f.spec) || f.pw) continue;
    if (f.x + 140 < cullLeft || f.x - 140 > cullRight || f.y + 140 < cullTop || f.y - 140 > cullBottom) continue;
    // Dash & high-speed bumper launch afterimage ghost trail (lightweight stylized silhouette, capped pool)
    if (window.SS_EFFECTS !== "clean" && window.SS_QUALITY !== "low") {
      const fvx = (f._prevGhostX !== void 0 && dt > 0.001) ? (f.x - f._prevGhostX) / (dt * 60) : (f.dx || 0);
      const fvy = (f._prevGhostY !== void 0 && dt > 0.001) ? (f.y - f._prevGhostY) / (dt * 60) : (f.dy || 0);
      f._prevGhostX = f.x;
      f._prevGhostY = f.y;
      const spdSq = fvx * fvx + fvy * fvy;
      const wantGhost = !!(f.isDashing || (spdSq > 175 && spdSq < 2500));
      if (wantGhost && (!f._lastGhostAt || now - f._lastGhostAt >= 26)) {
        f._lastGhostAt = now;
        if (!window._dashGhosts) window._dashGhosts = [];
        if (window._dashGhosts.length < 28) {
          const gCol = f.team === "red" ? "#f87171" : f.team === "blue" ? "#60a5fa" : (f.isDashing ? "#38bdf8" : (f.color || "#93c5fd"));
          window._dashGhosts.push({
            x: f.x, y: f.y, jg: !!f.jg, c: !!(f.isCrouching || f.anim === "crouch"),
            col: gCol, lean: Math.max(-0.28, Math.min(0.28, fvx * 0.018)), life: 1
          });
        }
      }
    }
    drawCharacter(f.x, f.y, f, frameNow);
  }
  if (window._dashGhosts && window._dashGhosts.length > 0) {
    ctx.save();
    for (let gi = window._dashGhosts.length - 1; gi >= 0; gi--) {
      const g = window._dashGhosts[gi];
      g.life -= dt * 5.2;
      if (g.life <= 0) {
        window._dashGhosts[gi] = window._dashGhosts[window._dashGhosts.length - 1];
        window._dashGhosts.pop();
        continue;
      }
      const sc = g.jg ? 1.5 : 1;
      const cx = g.x + (g.jg ? 18 : 12);
      const cy = g.y + (g.c ? 18 : 26) * sc;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(g.lean);
      ctx.globalAlpha = g.life * 0.36;
      ctx.fillStyle = g.col;
      // Head silhouette
      ctx.beginPath();
      ctx.arc(0, (g.c ? -18 : -22) * sc, 8.5 * sc, 0, Math.PI * 2);
      ctx.fill();
      // Torso capsule
      ctx.beginPath();
      ctx.roundRect(-6.5 * sc, (g.c ? -9 : -13) * sc, 13 * sc, (g.c ? 17 : 24) * sc, 5 * sc);
      ctx.fill();
      // Swept legs
      ctx.beginPath();
      ctx.roundRect(-5.5 * sc, (g.c ? 6 : 9) * sc, 4.5 * sc, (g.c ? 10 : 17) * sc, 2 * sc);
      ctx.roundRect(1.5 * sc, (g.c ? 6 : 9) * sc, 4.5 * sc, (g.c ? 10 : 17) * sc, 2 * sc);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  if (typeof renderMeleeSlashes === "function") renderMeleeSlashes(ctx, frameNow);
  const _pPart0 = _profOn ? performance.now() : 0;
  renderParticles(ctx, particles, _cullBox);
  const _pPart1 = _profOn ? performance.now() : 0;
  if (typeof renderExplosions !== "undefined") renderExplosions(ctx, explosions);
  for (let i = 0; i < flyingPickups.length; i++) {
    const fp = flyingPickups[i];
    if (fp._drawnInChar) continue;
    ctx.save();
    ctx.translate(fp.x, fp.y);
    if (fp._renderFacingLeft) {
      ctx.scale(-1, 1);
      ctx.rotate(Math.PI - fp.angle);
    } else {
      ctx.rotate(fp.angle);
    }
    if (typeof drawWeaponModel !== "undefined") drawWeaponModel(fp.wType);
    ctx.restore();
  }
  renderDebris(ctx, debris, gameState.platforms, typeof currentWorldH !== "undefined" ? currentWorldH : 800, isSlowMoActive ? dt * 0.28 : dt, _cullBox);
  renderProjectiles(ctx, gameState.projectiles, dt);
  if (damageNumbers.length > 0) {
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    for (let i = damageNumbers.length - 1; i >= 0; i--) {
      const dn = damageNumbers[i];
      dn.y += dn.vy;
      dn.vy *= 0.94;
      dn.life--;
      if (dn.life <= 0) {
        damageNumbers[i] = damageNumbers[damageNumbers.length - 1];
        damageNumbers.pop();
        continue;
      }
      if (dn.x < _cullBox.left || dn.x > _cullBox.right || dn.y < _cullBox.top || dn.y > _cullBox.bottom) continue;
      const al = Math.min(1, dn.life / 16);
      ctx.globalAlpha = al;
      ctx.font = dn.crit ? "900 22px Orbitron" : "800 18px Orbitron";
      ctx.strokeStyle = "#0b0d14";
      ctx.lineWidth = dn.crit ? 4.5 : 3.5;
      ctx.strokeText(dn.text, dn.x, dn.y);
      ctx.fillStyle = dn.col || (dn.crit ? "#fbbf24" : "#ffffff");
      ctx.fillText(dn.text, dn.x, dn.y);
    }
    ctx.globalAlpha = 1;
  }
  ctx.font = "bold 12px Orbitron";
  ctx.textAlign = "center";
  const hudLerp = 1 - Math.exp(-16 * dt);
  for (let i = 0; i < gameState.fighters.length; i++) {
    const f = gameState.fighters[i];
    if (f.isDead || f.spec || f.phantom > 0 && f.id !== myId) continue;
    if (f.x < _cullBox.left || f.x > _cullBox.right || f.y < _cullBox.top || f.y > _cullBox.bottom) continue;
    const isCrouch = !!(f.isCrouching || f.anim === "crouch");
    const targetHudY = f.y - (f.jg ? (isCrouch ? 16 : 0) : (isCrouch ? 12 : 0));
    if (f._hudY === void 0 || Math.abs(targetHudY - f._hudY) > 120) f._hudY = targetHudY;
    else f._hudY += (targetHudY - f._hudY) * hudLerp;
    const isMeHud = f.id === myId;
    const centerX = f.jg ? f.x + 18 : f.x + 16;
    const isTeamHudF = !!(gameState.mode && gameState.mode.type === "team");
    const nameY = f.jg ? f._hudY - 85 : f._hudY - 55;
    if (isMeHud) {
      ctx.save();
      ctx.font = "900 12.5px Orbitron";
      ctx.textAlign = "center";
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = "rgba(8, 11, 18, 0.9)";
      ctx.strokeText(f.name, centerX, nameY);
      ctx.fillStyle = "#fde047";
      ctx.fillText(f.name, centerX, nameY);
      const arrowBob = Math.sin(now * 0.0085) * 2.5;
      const arrowTipY = nameY - 13 + arrowBob;
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#0b0f1a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX, arrowTipY);
      ctx.lineTo(centerX - 6.5, arrowTipY - 8.5);
      ctx.lineTo(centerX + 6.5, arrowTipY - 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = f.isKing ? "#fbbf24" : isTeamHudF && f.team ? (f.team === "red" ? "#fca5a5" : "#93c5fd") : "#dcddde";
      ctx.fillText(f.name, centerX, nameY);
    }
    if (f.isKing) {
      const bob = Math.sin(now * 8e-3) * 3;
      ctx.save();
      ctx.translate(centerX, (isMeHud ? nameY - 34 : nameY - 22) + bob);
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, 8);
      ctx.lineTo(-16, -6);
      ctx.lineTo(-6, 1);
      ctx.lineTo(0, -10);
      ctx.lineTo(6, 1);
      ctx.lineTo(16, -6);
      ctx.lineTo(13, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    let stackTopY = f.isKing ? (isMeHud ? nameY - 50 : nameY - 38) : (isMeHud ? nameY - 26 : nameY - 14);
    const fStatuses = [];
    if (f.isKing) fStatuses.push({ text: "REGEN", col: "#4ade80" });
    if (f.aegis) fStatuses.push({ text: "AEGIS", col: "#38bdf8" });
    if (f.overdriveDashes > 0) fStatuses.push({ text: `DASH x${f.overdriveDashes}`, col: "#2dd4bf" });
    if (f.adrenaline > 0) fStatuses.push({ text: `SPD ${(f.adrenaline / 60).toFixed(1)}s`, col: "#facc15" });
    if (f.phantom > 0 && f.id === myId) fStatuses.push({ text: `INVIS ${(f.phantom / 60).toFixed(1)}s`, col: "#c084fc" });
    if (f.poison) fStatuses.push({ text: typeof f.poison === "number" && f.poison > 1 ? `POISON ${(f.poison / 60).toFixed(1)}s` : "POISON", col: "#4ade80" });
    if (f.confusion) fStatuses.push({ text: typeof f.confusion === "number" && f.confusion > 1 ? `CONFUSE ${(f.confusion / 60).toFixed(1)}s` : "CONFUSE", col: "#f43f5e" });
    if (f.disarm > 0) fStatuses.push({ text: `DISARM ${(f.disarm / 60).toFixed(1)}s`, col: "#fb923c" });
    if (f.jackTimer > 0) fStatuses.push({ text: `BOMB ${(f.jackTimer / 60).toFixed(1)}s`, col: "#ef4444" });
    if (f.iceTicks > 1) fStatuses.push({ text: `FROZEN ${(f.iceTicks / 60).toFixed(1)}s`, col: "#67e8f9" });
    if (fStatuses.length > 0) {
      ctx.save();
      ctx.font = "800 8.5px Orbitron";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const pillH = 15;
      const gapX = 4;
      const gapY = 3;
      const rows = [];
      let curRow = [];
      let curRowW = 0;
      for (let si = 0; si < fStatuses.length; si++) {
        const sItem = fStatuses[si];
        let pw = _pillWCache.get(sItem.text);
        if (pw === void 0) {
          pw = Math.ceil(ctx.measureText(sItem.text).width) + 12;
          if (_pillWCache.size > 240) _pillWCache.clear();
          _pillWCache.set(sItem.text, pw);
        }
        if (curRow.length > 0 && curRowW + gapX + pw > 155) {
          rows.push({ items: curRow, totalW: curRowW });
          curRow = [];
          curRowW = 0;
        }
        curRow.push({ ...sItem, w: pw });
        curRowW += (curRow.length > 1 ? gapX : 0) + pw;
      }
      if (curRow.length > 0) rows.push({ items: curRow, totalW: curRowW });
      for (let ri = rows.length - 1; ri >= 0; ri--) {
        const row = rows[ri];
        let rx = centerX - row.totalW / 2;
        const ry = stackTopY - pillH;
        for (let ci = 0; ci < row.items.length; ci++) {
          const it = row.items[ci];
          ctx.fillStyle = "rgba(10, 14, 24, 0.86)";
          ctx.beginPath();
          ctx.roundRect(rx, ry, it.w, pillH, 4);
          ctx.fill();
          ctx.strokeStyle = it.col;
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = it.col;
          ctx.fillText(it.text, rx + it.w / 2, ry + pillH / 2 + 0.5);
          rx += it.w + gapX;
        }
        stackTopY = ry - gapY;
      }
      ctx.restore();
    }
    const bubble = chatBubbles.get(f.id) || chatBubbles.get(f.name);
    if (bubble) {
      if (now >= bubble.until) {
        chatBubbles.delete(f.id);
        chatBubbles.delete(f.name);
      } else {
        const age = now - bubble.createdAt;
        const rem = bubble.until - now;
        const popScale = age < 140 ? 0.55 + 0.45 * Math.sin(age / 140 * Math.PI * 0.5) : 1;
        const alpha = rem < 550 ? Math.max(0, rem / 550) : 1;
        ctx.save();
        ctx.font = "600 11px Inter, sans-serif";
        const lineH = 14;
        if (!bubble._layout) {
          const maxBubbleW = 176;
          const words = bubble.text.split(/\s+/);
          const lines = [];
          let line = "";
          for (let wi = 0; wi < words.length; wi++) {
            const word = words[wi];
            const test = line ? line + " " + word : word;
            if (ctx.measureText(test).width > maxBubbleW - 18 && line) {
              lines.push(line);
              line = word;
              if (lines.length === 1) {
                while (ctx.measureText(line + "...").width > maxBubbleW - 18 && line.length > 3) {
                  line = line.slice(0, -1);
                }
              }
            } else {
              line = test;
            }
          }
          if (line) {
            if (lines.length >= 2) {
              let last = lines[1];
              while (ctx.measureText(last + "...").width > maxBubbleW - 18 && last.length > 3) last = last.slice(0, -1);
              lines[1] = last + "...";
            } else {
              lines.push(line);
            }
          }
          let textW = 0;
          for (let li = 0; li < lines.length; li++) textW = Math.max(textW, ctx.measureText(lines[li]).width);
          bubble._layout = {
            lines,
            bw: Math.max(36, Math.min(maxBubbleW, Math.ceil(textW) + 18)),
            bh: lines.length * lineH + 11
          };
        }
        const { lines, bw, bh } = bubble._layout;
        const anchorY = stackTopY - 7;
        ctx.globalAlpha = alpha;
        ctx.translate(centerX, anchorY);
        ctx.scale(popScale, popScale);
        ctx.fillStyle = "rgba(13, 18, 30, 0.92)";
        ctx.strokeStyle = bubble.color || "#38bdf8";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh, bw, bh, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(13, 18, 30, 0.92)";
        ctx.beginPath();
        ctx.moveTo(-5, -1);
        ctx.lineTo(5, -1);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = bubble.color || "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(0, 6);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let li = 0; li < lines.length; li++) {
          ctx.fillText(lines[li], 0, -bh + 6 + lineH * (li + 0.5));
        }
        ctx.restore();
      }
    }
  }
  for (let i = 0; i < gameState.fighters.length; i++) {
    const f = gameState.fighters[i];
    if (f.isDead || f.spec || f.phantom > 0 && f.id !== myId) continue;
    if (f.x < _cullBox.left || f.x > _cullBox.right || f.y < _cullBox.top || f.y > _cullBox.bottom) continue;
    const isJugg = f.jg;
    const barW = isJugg ? 66 : 46;
    const barX = isJugg ? f.x - 9 : f.x - 7;
    const barBaseY = f._hudY !== void 0 ? f._hudY : f.y;
    const barY = isJugg ? barBaseY - 75 : barBaseY - 45;
    const dashY = isJugg ? barBaseY - 67 : barBaseY - 37;
    if (f.weapon && f.weapon.type === "bow" && f.bowCharge > 0) {
      const chargeY = barY - 6;
      ctx.fillStyle = "#202225";
      ctx.beginPath();
      ctx.roundRect(barX, chargeY, barW, 4, 2);
      ctx.fill();
      ctx.fillStyle = f.bowCharge >= 0.98 ? "#f1c40f" : "#8B4513";
      ctx.beginPath();
      ctx.roundRect(barX, chargeY, barW * Math.min(1, f.bowCharge), 4, 2);
      ctx.fill();
    } else if (f.weapon && f.weapon.type === "hammer" && f.hammerCharge > 0) {
      const chargeY = barY - 6;
      ctx.fillStyle = "#202225";
      ctx.beginPath();
      ctx.roundRect(barX, chargeY, barW, 4, 2);
      ctx.fill();
      ctx.fillStyle = f.hammerCharge >= 0.98 ? "#ffd34d" : "#ff8a1e";
      ctx.beginPath();
      ctx.roundRect(barX, chargeY, barW * Math.min(1, f.hammerCharge), 4, 2);
      ctx.fill();
    } else if (f.weapon && f.weapon.type === "lightning_staff" && f.lightningCharge > 0) {
      const chargeY = barY - 6;
      ctx.fillStyle = "#202225";
      ctx.beginPath();
      ctx.roundRect(barX, chargeY, barW, 4, 2);
      ctx.fill();
      ctx.fillStyle = f.lightningCharge >= 0.98 ? "#fef08a" : "#22d3ee";
      ctx.beginPath();
      ctx.roundRect(barX, chargeY, barW * Math.min(1, f.lightningCharge), 4, 2);
      ctx.fill();
    } else if (f.weapon && f.weapon.type === "harpoon" && f.harpoonTether && f.harpoonTether.r > 0) {
      const chargeY = barY - 6;
      ctx.fillStyle = "#202225";
      ctx.beginPath();
      ctx.roundRect(barX, chargeY, barW, 4, 2);
      ctx.fill();
      ctx.fillStyle = "#f28c28";
      ctx.beginPath();
      ctx.roundRect(barX, chargeY, barW * Math.min(1, f.harpoonTether.r), 4, 2);
      ctx.fill();
    }
    if (f.spawnShield) {
      const spPulse = 0.55 + 0.35 * Math.sin(now * 0.015);
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${spPulse.toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(f.x + 16, f.y + 24, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const isMeBar = f.id === myId;
    ctx.fillStyle = "#202225";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 6, 2);
    ctx.fill();
    ctx.strokeStyle = isMeBar ? "rgba(253, 224, 71, 0.85)" : "rgba(255,255,255,0.05)";
    ctx.lineWidth = isMeBar ? 1.5 : 1;
    ctx.stroke();
    const safeHealth = isNaN(f.health) ? 0 : f.health;
    const healthW = Math.max(0, barW * (safeHealth / (f.maxHealth || 100)));
    const isTeamBar = !!(gameState.mode && gameState.mode.type === "team");
    ctx.fillStyle = isTeamBar && f.team ? (f.team === "red" ? "#ef4444" : "#38bdf8") : "#3ba55d";
    ctx.beginPath();
    ctx.roundRect(barX, barY, healthW, 6, 2);
    ctx.fill();
    const dashH = 3;
    ctx.fillStyle = "#202225";
    ctx.beginPath();
    ctx.roundRect(barX, dashY, barW, dashH, 2);
    ctx.fill();
    const maxDashCd = 300;
    const dashReadyRatio = Math.max(0, 1 - (f.dashCd || 0) / maxDashCd);
    ctx.fillStyle = f.overdriveDashes > 0 ? "#2dd4bf" : dashReadyRatio === 1 ? "#3ba55d" : "#faa61a";
    const dashW = barW * dashReadyRatio;
    ctx.beginPath();
    ctx.roundRect(barX, dashY, dashW, dashH, 2);
    ctx.fill();
    if (f.weapon && f.weapon.ammo !== void 0 && f.weapon.type !== "sword" && f.weapon.type !== "hammer" && f.weapon.type !== "harpoon") {
      ctx.fillStyle = "#dcddde";
      ctx.font = "bold 10px Orbitron";
      ctx.textAlign = "left";
      const wpx = isJugg ? f.x + 60 : f.x + 42;
      const wpy = isJugg ? barBaseY - 69 : barBaseY - 39;
      ctx.fillText(f.weapon.ammo, wpx, wpy);
    }
  }
  if (window.SS_EFFECTS !== "clean") {
    renderEffects(ctx, shells, null, gameState.platforms, now, typeof currentWorldH !== "undefined" ? currentWorldH : 800);
  } else {
    renderEffects(ctx, [], null, gameState.platforms, now, typeof currentWorldH !== "undefined" ? currentWorldH : 800);
  }
  if (typeof drawFrontDecors === "function") {
    drawFrontDecors(ctx, gameState.decors, gameState.stageTheme || gameState.theme, cullLeft, cullRight, now, gameState.platforms, gameState.stageId);
  }
  if (window._bumperFlashes && window._bumperFlashes.length > 0) {
    for (let i = window._bumperFlashes.length - 1; i >= 0; i--) {
      const bf = window._bumperFlashes[i];
      bf.life--;
      if (bf.life <= 0) {
        window._bumperFlashes.splice(i, 1);
        continue;
      }
      const prog = 1 - bf.life / bf.maxLife;
      ctx.globalAlpha = 1 - prog;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5 * (1 - prog);
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.r + prog * 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  if (_lightningBolts.length > 0) {
    const _wh = WORLD_H || 800;
    const _glowOn = !!(window.SSGlow && window.SSGlow.isEnabled());
    // Deterministic fast hash for crisp fractal lightning vertices (no smooth sine waves!)
    const _lHash = (n) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };
    const _buildFractalBolt = (lx, yTop, yBot, seed) => {
      const segs = 8;
      const pts = new Array(segs + 1);
      pts[0] = [lx + (_lHash(seed) - 0.5) * 16, yTop];
      pts[segs] = [lx + (_lHash(seed + 1) - 0.5) * 10, yBot];
      // Midpoint displacement (3 levels = 8 crisp segments, fast & angular)
      const subdivide = (i0, i1, amp, s) => {
        if (i1 - i0 <= 1) return;
        const mid = (i0 + i1) >> 1;
        const p0 = pts[i0], p1 = pts[i1];
        const jit = (_lHash(s + mid * 13.7) - 0.5) * 2 * amp;
        pts[mid] = [(p0[0] + p1[0]) * 0.5 + jit, (p0[1] + p1[1]) * 0.5];
        subdivide(i0, mid, amp * 0.55, s + 31);
        subdivide(mid, i1, amp * 0.55, s + 73);
      };
      subdivide(0, segs, 44, seed + 5);
      // 2-3 forked side-branches shooting downward at sharp angles
      const branches = [];
      const bCount = 2 + (Math.floor(_lHash(seed + 99) * 2));
      for (let b = 0; b < bCount; b++) {
        const startIdx = 2 + Math.floor(_lHash(seed + b * 23 + 11) * (segs - 4));
        const origin = pts[startIdx];
        const dir = (_lHash(seed + b * 41 + 7) > 0.5 ? 1 : -1);
        const lenY = 70 + _lHash(seed + b * 19 + 3) * 120;
        const bPts = [origin];
        let bx = origin[0], by = origin[1];
        for (let st = 1; st <= 3; st++) {
          bx += dir * (18 + _lHash(seed + b * 53 + st * 7) * 28);
          by += (lenY / 3) * (0.75 + _lHash(seed + b * 67 + st * 11) * 0.5);
          bPts.push([bx, by]);
        }
        branches.push(bPts);
      }
      return { pts, branches };
    };
    const _findStrikeY = (lx) => {
      let bestY = _wh - 28;
      if (gameState.platforms) {
        for (let pi = 0; pi < gameState.platforms.length; pi++) {
          const pl = gameState.platforms[pi];
          if (!pl || pl._broken || pl._hidden || pl.type === "thin") continue;
          if (lx >= pl.x && lx <= pl.x + (pl.w || 0) && pl.y > 140 && pl.y < bestY) {
            bestY = pl.y;
          }
        }
      }
      return bestY;
    };

    ctx.save();
    ctx.lineJoin = "bevel";
    ctx.lineCap = "butt";
    for (let i = _lightningBolts.length - 1; i >= 0; i--) {
      const lb = _lightningBolts[i];
      lb.life--;
      if (lb.life <= 0) {
        _lightningBolts.splice(i, 1);
        continue;
      }
      const prog = 1 - lb.life / (lb.maxLife || 26);
      if (lb.warn) {
        const urgency = prog;
        const easeU = urgency * urgency;
        const pulse = 0.5 + 0.5 * Math.sin(now * (0.018 + urgency * 0.055));
        const halfW = 54 - easeU * 34; // Smoothly locks in from 54px -> 20px
        const colTop = -180;
        const colBot = _wh + 180;
        const isHot = urgency > 0.72;
        const tSec = now * 0.001;
        for (let li = 0; li < lb.xs.length; li++) {
          const lx = lb.xs[li];
          // 1. Full-column ionized atmosphere glow + hot tightening core
          if (_glowOn) {
            window.SSGlow.drawRect(ctx, "strip_lightning", lx - halfW * 1.5, colTop, halfW * 3.0, colBot - colTop, (0.16 + easeU * 0.34) * (0.72 + pulse * 0.28));
            if (urgency > 0.35) {
              window.SSGlow.drawRect(ctx, "strip_lightning", lx - 10, colTop, 20, colBot - colTop, (urgency - 0.35) * 0.55 * (0.65 + pulse * 0.35));
            }
            window.SSGlow.drawRadial(ctx, isHot ? "gold" : "cyan", lx, 28, 46 + urgency * 32, 0.35 + easeU * 0.45);
          } else {
            ctx.fillStyle = isHot
              ? `rgba(254, 240, 138, ${(0.10 + easeU * 0.20 * pulse).toFixed(3)})`
              : `rgba(56, 189, 248, ${(0.08 + easeU * 0.16 * pulse).toFixed(3)})`;
            ctx.fillRect(lx - halfW, colTop, halfW * 2, colBot - colTop);
          }

          // 2. Subtle luminous central lock-on beam (brightens sharply right before strike)
          ctx.fillStyle = isHot
            ? `rgba(254, 249, 195, ${(0.14 + easeU * 0.32 * pulse).toFixed(3)})`
            : `rgba(186, 230, 253, ${(0.06 + easeU * 0.16).toFixed(3)})`;
          ctx.fillRect(lx - Math.max(2, halfW * 0.12), colTop, Math.max(4, halfW * 0.24), colBot - colTop);

          // 3. Softly contracting outer energy rails (tapered alpha, clean high-tech feel)
          ctx.strokeStyle = isHot
            ? `rgba(254, 240, 138, ${(0.42 + pulse * 0.42).toFixed(2)})`
            : `rgba(125, 211, 252, ${(0.28 + urgency * 0.34).toFixed(2)})`;
          ctx.lineWidth = 1.4 + easeU * 1.4;
          ctx.beginPath();
          ctx.moveTo(lx - halfW, colTop); ctx.lineTo(lx - halfW, colBot);
          ctx.moveTo(lx + halfW, colTop); ctx.lineTo(lx + halfW, colBot);
          ctx.stroke();

          // 4. Flickering vertical ionized plasma filaments running top-to-bottom of the column
          const fSeed = Math.floor(now / 48) + li * 31;
          const strandCount = urgency > 0.55 ? 2 : 1;
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          for (let st = 0; st < strandCount; st++) {
            const sAlpha = (0.28 + easeU * 0.56) * (st === 0 ? 1 : 0.65);
            ctx.strokeStyle = isHot
              ? `rgba(254, 249, 195, ${sAlpha.toFixed(2)})`
              : `rgba(186, 230, 253, ${sAlpha.toFixed(2)})`;
            ctx.lineWidth = st === 0 ? (1.2 + easeU * 1.3) : 1.0;
            ctx.beginPath();
            const segStep = 58;
            let sy = -40;
            const spread = halfW * (0.72 - st * 0.25);
            ctx.moveTo(lx + (_lHash(fSeed + st * 97) - 0.5) * spread, sy);
            for (let k = 1; sy < _wh + 40; k++) {
              sy += segStep;
              const jx = (_lHash(fSeed + st * 97 + k * 13) - 0.5) * spread * 2;
              ctx.lineTo(lx + jx, sy);
            }
            ctx.stroke();
          }

          // 5. Rising pre-strike static charge sparks drifting upward along the full column
          for (let sp = 0; sp < 8; sp++) {
            const spP = (tSec * (0.7 + (sp % 3) * 0.25) + sp * 0.29 + li * 0.17) % 1;
            const sx = lx + Math.sin(tSec * 5 + sp * 2.3) * halfW * 0.85;
            const sy = _wh - spP * (_wh + 40);
            const sa = Math.sin(spP * Math.PI) * (0.45 + urgency * 0.5);
            ctx.fillStyle = isHot ? `rgba(254, 240, 138, ${sa.toFixed(2)})` : `rgba(224, 242, 254, ${sa.toFixed(2)})`;
            ctx.fillRect(sx - 1.2, sy - 4, 2.4, 8);
          }

          // 6. Animated downward chevron markers near top of column (clear visual telegraph without noisy text)
          const chevShift = (tSec * 70) % 24;
          ctx.strokeStyle = isHot ? "#fef08a" : "#7dd3fc";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let c = 0; c < 3; c++) {
            const cy = 28 + c * 22 + chevShift;
            const cw = 11 + (1 - urgency) * 6;
            ctx.moveTo(lx - cw, cy - 6);
            ctx.lineTo(lx, cy + 4);
            ctx.lineTo(lx + cw, cy - 6);
          }
          ctx.stroke();
        }
      } else {
        // Multi-stage strike envelope: blinding initial flash -> double re-strike flicker -> smooth plasma decay
        let flicker = 1;
        if (prog < 0.14) flicker = 1.0;
        else if (prog < 0.22) flicker = 0.48;
        else if (prog < 0.34) flicker = 0.96;
        else if (prog < 0.42) flicker = 0.55;
        else flicker = Math.max(0, Math.pow(1 - (prog - 0.42) / 0.58, 1.35));
        if (flicker <= 0.02) continue;

        const stepKey = Math.floor(lb.life / 4);
        if (!lb._cache || lb._cacheStep !== stepKey) {
          lb._cacheStep = stepKey;
          lb._cache = [];
          for (let k = 0; k < lb.xs.length; k++) {
            const gY = (lb.ys && lb.ys[k]) || _findStrikeY(lb.xs[k]);
            lb._cache.push({
              bolt: _buildFractalBolt(lb.xs[k], -180, _wh + 80, (i + 1) * 97 + k * 53 + stepKey * 19),
              groundY: gY
            });
          }
        }

        // 1. Batched ImageBitmap sky-to-ground electric bloom + ground impact flash
        const colW = 135 + (prog < 0.2 ? 80 : 0);
        for (let li = 0; li < lb.xs.length; li++) {
          const lx = lb.xs[li];
          const groundY = lb._cache[li].groundY;
          if (_glowOn) {
            window.SSGlow.drawRect(ctx, "strip_lightning", lx - colW, -180, colW * 2, _wh + 360, flicker * 0.88);
            window.SSGlow.drawRadial(ctx, prog < 0.2 ? "gold" : "cyan", lx, groundY, 70 + prog * 64, flicker * 0.95);
          } else {
            ctx.globalAlpha = flicker * 0.38;
            ctx.fillStyle = "#bae6fd";
            ctx.fillRect(lx - 42, -180, 84, _wh + 360);
          }
        }

        // 2. All forked side-branches in ONE batched stroke
        const branchAl = Math.max(0, flicker * (1 - prog * 0.65));
        if (branchAl > 0.05) {
          ctx.globalAlpha = branchAl * 0.88;
          ctx.strokeStyle = "#bae6fd";
          ctx.lineWidth = Math.max(1.2, 2.6 * (1 - prog * 0.4));
          ctx.beginPath();
          for (let li = 0; li < lb._cache.length; li++) {
            const branches = lb._cache[li].bolt.branches;
            for (let b = 0; b < branches.length; b++) {
              const bp = branches[b];
              ctx.moveTo(bp[0][0], bp[0][1]);
              for (let s = 1; s < bp.length; s++) ctx.lineTo(bp[s][0], bp[s][1]);
            }
          }
          ctx.stroke();
        }

        // 3. All main fractal trunks in ONE path (2 crisp strokes: electric cyan + blinding white core)
        ctx.beginPath();
        for (let li = 0; li < lb._cache.length; li++) {
          const pts = lb._cache[li].bolt.pts;
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s][0], pts[s][1]);
        }
        const trunkScale = prog < 0.16 ? 1.28 : (1 - prog * 0.45);
        ctx.globalAlpha = flicker * 0.88;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 9.5 * trunkScale;
        ctx.stroke();
        ctx.globalAlpha = flicker;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(1.6, 4.0 * trunkScale);
        ctx.stroke();

        // 4. All expanding ground shockwave rings in ONE stroke
        const ringR = 16 + prog * 88;
        ctx.globalAlpha = Math.max(0, (1 - prog) * 0.88);
        ctx.strokeStyle = prog < 0.25 ? "#ffffff" : "#67e8f9";
        ctx.lineWidth = Math.max(1.2, 3.6 * (1 - prog));
        ctx.beginPath();
        for (let li = 0; li < lb.xs.length; li++) {
          const lx = lb.xs[li], gY = lb._cache[li].groundY;
          ctx.moveTo(lx + ringR, gY);
          ctx.ellipse(lx, gY, ringR, ringR * 0.28, 0, 0, Math.PI * 2);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  for (let i = 0; i < gameState.fighters.length; i++) {
    const f = gameState.fighters[i];
    if (f.isDead || f.spec) continue;
    const fcx = f.x + (f.jg ? 24 : 16);
    const fcy = f.y + (f.jg ? 42 : 25) - (f.anim === "crouch" ? 20 : 0);
    if (f.weapon && f.weapon.type === "harpoon" && f.harpoonTether) {
      const ht = f.harpoonTether;
      const mx = fcx + Math.cos(f.angle || 0) * 34;
      const my = fcy + Math.sin(f.angle || 0) * 34;
      let ex = ht.x, ey = ht.y;
      if (ht.tid) {
        const tf = gameState.fighters.find((q) => q.id === ht.tid);
        if (tf) {
          ex = tf.x + (tf.jg ? 24 : 16);
          ey = tf.y + (tf.jg ? 42 : 25);
        }
        f._htX = ex;
        f._htY = ey;
        f._htLastT = now;
      } else {
        const dtH = f._htLastT ? Math.min(0.05, Math.max(0.001, (now - f._htLastT) * 0.001)) : 0.016;
        f._htLastT = now;
        if (f._htX === void 0 || Math.hypot(ex - f._htX, ey - f._htY) > 180) {
          f._htX = ex;
          f._htY = ey;
        } else {
          const alphaH = 1 - Math.exp(-26 * dtH);
          f._htX += (ex - f._htX) * alphaH;
          f._htY += (ey - f._htY) * alphaH;
        }
        ex = f._htX;
        ey = f._htY;
      }
      const len = Math.hypot(ex - mx, ey - my);
      if (len > 4) {
        const taut = ht.ph === "w" || ht.ph === "e" || ht.ph === "p";
        const straining = (ht.ph === "w" || ht.ph === "e") && ht.rem > 0 && ht.rem < 0.28;
        const sag = ht.ph === "m" ? 24 * (1 - (ht.r || 0)) : ht.ph === "f" ? 8 : 0;
        const wave = straining ? 3.8 : taut ? 1.5 : 5;
        const nx = -(ey - my) / len, ny = (ex - mx) / len;
        const segs = Math.min(28, Math.max(6, Math.ceil(len / 14)));
        const tSec = now * 0.001;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const p = s / segs;
          const env = Math.sin(p * Math.PI);
          const wv = Math.sin(p * len / (straining ? 11 : 18) - tSec * (straining ? 58 : 32)) * wave * env;
          const px = mx + (ex - mx) * p + nx * wv;
          const py = my + (ey - my) * p + ny * wv + env * sag;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = "#0d0f17";
        ctx.lineWidth = 5;
        ctx.stroke();
        const strainFlash = straining && Math.sin(now * 0.045) > 0;
        ctx.strokeStyle = strainFlash ? "#ff4d2e" : taut ? "#ffb347" : "#b98a55";
        ctx.lineWidth = straining ? 3.2 : 2.6;
        ctx.stroke();
        if (typeof drawHarpoonHook === "function" && ht.ph !== "f") {
          ctx.translate(ex, ey);
          ctx.rotate(Math.atan2(ey - my, ex - mx));
          drawHarpoonHook(-12, 0);
        }
        ctx.restore();
        if ((ht.ph === "w" || ht.ph === "e") && ht.rem > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(ex, ey - 28, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ht.rem);
          ctx.strokeStyle = strainFlash ? "#ff4d2e" : "#ffb347";
          ctx.lineWidth = straining ? 4 : 3.5;
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (f._htX !== void 0) {
      f._htX = void 0;
      f._htY = void 0;
      f._htLastT = 0;
    }
    if (f.weapon && f.weapon.type === "hammer" && f.hammerCharge > 0.1) {
      const hk = Math.min(1, f.hammerCharge);
      const tSec = now * 0.001;
      ctx.save();
      for (let j = 0; j < 8; j++) {
        const p = (tSec * 2 + (j * 0.173) % 1) % 1;
        const a = j * 0.785 + tSec * 1.4;
        const r = (1 - p) * 48 + 10;
        ctx.strokeStyle = `rgba(255,170,60,${(hk * p).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fcx + Math.cos(a) * r, fcy + Math.sin(a) * r);
        ctx.lineTo(fcx + Math.cos(a) * (r + 7), fcy + Math.sin(a) * (r + 7));
        ctx.stroke();
      }
      ctx.restore();
    }
    if (f.weapon && f.weapon.type === "lightning_staff" && f.lightningCharge > 0.05) {
      const lk = Math.min(1, f.lightningCharge);
      const tSec = now * 0.001;
      ctx.save();
      ctx.translate(fcx, f.y + (f.jg ? 84 : 50));
      ctx.scale(1, 0.28);
      ctx.globalAlpha = lk;
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.stroke();
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4 + tSec * 2.6;
        ctx.strokeStyle = "#fef08a";
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
        ctx.lineTo(Math.cos(a + 0.2) * 44, Math.sin(a + 0.2) * 44);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (f.laserState && f.weapon && f.weapon.type === "laser") {
      const ls = f.laserState;
      const tSec = now * 0.001;
      const sc = f.jg ? 1.5 : 1;
      if (typeof f._dispLaserA !== "number" || Math.abs(ls.a - f._dispLaserA) > 2.2) {
        f._dispLaserA = ls.a;
      } else {
        let ad = Math.atan2(Math.sin(ls.a - f._dispLaserA), Math.cos(ls.a - f._dispLaserA));
        f._dispLaserA += ad * 0.32;
      }
      const dispA = f._dispLaserA;
      const lFacingLeft = Math.abs(dispA) > Math.PI / 2;
      const lCrouchT = typeof f._smoothCrouchT === "number" ? f._smoothCrouchT : (f.isCrouching ? 1 : 0);
      const lWeaponY = (-2 + lCrouchT * 10) * sc * (lFacingLeft ? -1 : 1);
      const lCos = Math.cos(dispA), lSin = Math.sin(dispA);
      const lBaseX = (f.jg ? f.x + 18 : f.x + 12) - lSin * lWeaponY;
      const lBaseY = ((f.jg ? f.y + 38 : f.y + 25) - (f.isCrouching ? (f.jg ? 28 : 20) : 0) + (f._weaponBobY || 0) * sc) + lCos * lWeaponY;
      const lx0 = lBaseX + lCos * (46 * sc);
      const ly0 = lBaseY + lSin * (46 * sc);
      ctx.save();
      ctx.translate(lx0, ly0);
      ctx.rotate(dispA);
      if (ls.p === 1) {
        // Charging (200ms): real laser sprite played in REVERSE (energy sucked into barrel!) + tight converging pulse
        const ck = 1 - Math.max(0, Math.min(1, ls.k));
        const r = (5 + ck * 14) * sc;
        const lFrames = typeof muzzleSprites !== "undefined" && Array.isArray(muzzleSprites.laser) ? muzzleSprites.laser : null;
        if (lFrames && lFrames.length > 0) {
          const fi = Math.max(0, Math.min(lFrames.length - 1, Math.floor((1 - ck) * (lFrames.length - 1))));
          const img = lFrames[fi];
          if (img && img.complete && img.naturalWidth > 0) {
            const sz = (52 + ck * 56) * sc;
            ctx.save();
            ctx.globalAlpha = 0.55 + ck * 0.45;
            ctx.drawImage(img, -sz * 0.45, -sz * 0.5, sz, sz);
            ctx.restore();
          }
        }
        // Converging energy streaks rushing inward
        ctx.strokeStyle = `rgba(186,230,253,${0.4 + ck * 0.55})`;
        ctx.lineWidth = 1.6;
        for (let j = 0; j < 8; j++) {
          const sa = j * (Math.PI / 4) + tSec * 7;
          const dOut = (34 - ck * 18) * sc;
          const dIn = Math.max(3, (12 - ck * 8) * sc);
          ctx.beginPath();
          ctx.moveTo(Math.cos(sa) * dOut, Math.sin(sa) * dOut);
          ctx.lineTo(Math.cos(sa) * dIn, Math.sin(sa) * dIn);
          ctx.stroke();
        }
        if (window.SSGlow && window.SSGlow.isEnabled()) {
          window.SSGlow.drawRadial(ctx, "cyan", 0, 0, r * 3.1, 0.5 + ck * 0.45);
        } else {
          ctx.fillStyle = "rgba(34,211,238,0.45)";
          ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(0, 0, r * (0.45 + ck * 0.25), 0, Math.PI * 2); ctx.fill();
      } else if (ls.p === 2) {
        // Epic Kamehameha beam: fast forward wave launch, rushing energy rings, crackling lightning arcs, dramatic whip taper!
        const rem = Math.max(0, Math.min(1, ls.k));
        const elapsed = 1 - rem;
        const launch = Math.min(1, elapsed / 0.11); // shoots out 0 -> 2000px rapidly
        const beamLen = 2000 * (1 - Math.pow(1 - launch, 3));
        // Stays ferocious for first 65%, then whips razor-thin at end
        const taper = rem > 0.35 ? 1 : Math.max(0.08, Math.pow(rem / 0.35, 1.45));
        const pulse = 1 + Math.sin(tSec * 62) * 0.14;
        const baseW = 44 * taper * pulse;
        const alphaScale = 0.35 + 0.65 * Math.min(1, rem * 2.2);
        const useGlowFx = !!(window.SSGlow && window.SSGlow.isEnabled());
        ctx.lineCap = "round";
        // 1. Wide deep-blue outer halo (pre-baked ImageBitmap additive glow when GLOW FX is ON, flat stroke when OFF)
        if (useGlowFx) {
          const haloHalfH = baseW * 2.15;
          window.SSGlow.drawRect(ctx, "strip_cyan", -baseW * 0.5, -haloHalfH, beamLen + baseW, haloHalfH * 2, 0.78 * alphaScale);
        } else {
          ctx.strokeStyle = `rgba(2,132,199,${0.28 * alphaScale})`;
          ctx.lineWidth = baseW * 2.2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(beamLen, 0); ctx.stroke();
        }
        // 2. Electric cyan body
        ctx.strokeStyle = `rgba(34,211,238,${0.86 * alphaScale})`;
        ctx.lineWidth = baseW * 1.25;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(beamLen, 0); ctx.stroke();
        // 3. Bright sky-blue mid ribbon
        ctx.strokeStyle = `rgba(186,230,253,${0.95 * alphaScale})`;
        ctx.lineWidth = baseW * 0.78;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(beamLen, 0); ctx.stroke();
        // 4. Blinding white core
        ctx.strokeStyle = `rgba(255,255,255,${alphaScale})`;
        ctx.lineWidth = Math.max(2, baseW * 0.42);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(beamLen, 0); ctx.stroke();
        // 5. Rushing energy rings traveling outward (fast 3 rings, normal blend)
        ctx.strokeStyle = `rgba(224,242,254,${0.7 * alphaScale})`;
        ctx.lineWidth = Math.max(1.5, 3 * taper);
        for (let i = 0; i < 3; i++) {
          const rx = ((tSec * 1900 + i * 620) % Math.max(80, beamLen));
          const rr = baseW * 0.8;
          ctx.beginPath();
          ctx.ellipse(rx, 0, rr * 0.25, rr, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        // 6. Crackling electric arcs (fast 7 segments)
        ctx.strokeStyle = `rgba(255,255,255,${0.8 * alphaScale})`;
        ctx.lineWidth = Math.max(1.2, 2.0 * taper);
        const segs = 7;
        const stepX = beamLen / segs;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          for (let i = 1; i <= segs; i++) {
            const jx = i * stepX;
            const wave = Math.sin(i * 1.6 - tSec * 32 + side) * baseW * 0.72 * side;
            ctx.lineTo(jx, wave);
          }
          ctx.stroke();
        }
        // 7. Massive Kamehameha muzzle sphere + real animated laser sprite overlay
        const mR = baseW * 0.92;
        if (useGlowFx) {
          window.SSGlow.drawRadial(ctx, "cyan", mR * 0.15, 0, mR * 2.85, 0.92 * alphaScale);
        } else {
          ctx.fillStyle = `rgba(14,165,233,${0.48 * alphaScale})`;
          ctx.beginPath(); ctx.arc(mR * 0.15, 0, mR * 1.55, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = `rgba(125,211,252,${0.85 * alphaScale})`;
        ctx.beginPath(); ctx.arc(mR * 0.15, 0, mR * 1.05, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${alphaScale})`;
        ctx.beginPath(); ctx.arc(mR * 0.15, 0, mR * 0.68, 0, Math.PI * 2); ctx.fill();
        const lFrames2 = typeof muzzleSprites !== "undefined" && Array.isArray(muzzleSprites.laser) ? muzzleSprites.laser : null;
        if (lFrames2 && lFrames2.length > 0) {
          const img2 = lFrames2[Math.floor(now / 18) % lFrames2.length];
          if (img2 && img2.complete && img2.naturalWidth > 0) {
            const sz2 = Math.max(48, baseW * 2.8);
            ctx.save();
            ctx.globalAlpha = 0.8 * alphaScale;
            ctx.drawImage(img2, -sz2 * 0.35, -sz2 * 0.5, sz2, sz2);
            ctx.restore();
          }
        }
        // Leading rounded wave head when shooting out
        if (launch < 0.98) {
          if (useGlowFx) {
            window.SSGlow.drawRadial(ctx, "cyan", beamLen, 0, baseW * 2.2, 0.85 * alphaScale);
          }
          ctx.fillStyle = "#e0f2fe";
          ctx.beginPath(); ctx.arc(beamLen, 0, baseW * 0.95, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(beamLen, 0, baseW * 0.55, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
  }
  const _ptHitsPlat = (px, py, p) => {
    const pw = p.w || 50, ph = p.h || 10;
    if (p.type === "rotating" && p._rotAngle) {
      const pcx = p.x + pw * 0.5, pcy = p.y + ph * 0.5;
      const rx = px - pcx, ry = py - pcy;
      const rc = Math.cos(-p._rotAngle), rs = Math.sin(-p._rotAngle);
      const lx = rx * rc - ry * rs;
      const ly = rx * rs + ry * rc;
      return Math.abs(lx) <= pw * 0.5 && Math.abs(ly) <= ph * 0.5;
    }
    return px >= p.x && px <= p.x + pw && py >= p.y && py <= p.y + ph;
  };
  for (let ai = 0; ai < gameState.fighters.length; ai++) {
    const awpF = gameState.fighters[ai];
    if (!awpF || awpF.isDead || awpF.spec || !awpF.weapon || awpF.weapon.type !== "awp") continue;
    if (awpF._hideWeapon || awpF.emote) continue;
    if (awpF.phantom > 0 && awpF.id !== myId) continue;
    const isSelfAwp = awpF.id === myId;
    const isJugg = !!awpF.jg;
    const isCrouch = !!awpF.isCrouching || awpF.anim === "crouch";
    const sc = isJugg ? 1.5 : 1;
    const fcx = awpF.x + (isJugg ? 24 : 12);
    const fcy = awpF.y + (isJugg ? 38 - (isCrouch ? 28 : 0) : 25 - (isCrouch ? 20 : 0)) + (awpF._weaponBobY || 0) * sc;
    const baseAng = awpF.angle || 0;
    const bCos = Math.cos(baseAng), bSin = Math.sin(baseAng);
    const facingLeft = Math.abs(baseAng) > Math.PI / 2;
    const flipY = facingLeft ? -1 : 1;
    const pivLocalX = (15 + (awpF._awpLaserOffX || 0)) * sc;
    const awpCrouchT = typeof awpF._smoothCrouchT === "number" ? awpF._smoothCrouchT : (isCrouch ? 1 : 0);
    const pivLocalY = ((-2 + awpCrouchT * 10) + (awpF._awpLaserOffY || 0)) * sc * flipY;
    const ox = fcx + bCos * pivLocalX - bSin * pivLocalY;
    const oy = fcy + bSin * pivLocalX + bCos * pivLocalY;
    const ang = baseAng + (awpF._awpLaserRot || 0);
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const muzzleD = 64 * sc;
    const maxR = 1200;
    let hitDist = maxR;
    let hitEnemy = false;
    let hitEnemyId = null;
    const cIce = window._clientIce && window._clientIce.hasIce ? window._clientIce : null;
    const plats = gameState.platforms || [];
    for (let d = 14; d <= maxR; d += 3) {
      const px = ox + cos * d;
      const py = oy + sin * d;
      if (cIce && cIce.isSolid && cIce.isSolid(px, py)) {
        hitDist = d;
        break;
      }
      let blocked = false;
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        if (!p || p._broken || p._hidden) continue;
        if (cIce && (p.type === "glass" || p.breakable)) continue;
        if (_ptHitsPlat(px, py, p)) {
          blocked = true;
          break;
        }
      }
      if (!blocked && gameState.boxes) {
        for (let i = 0; i < gameState.boxes.length; i++) {
          const b = gameState.boxes[i];
          if (!b || b.broken) continue;
          if (px >= b.x && px <= b.x + (b.w || 40) && py >= b.y && py <= b.y + (b.h || 40)) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) {
        hitDist = d;
        break;
      }
      for (let i = 0; i < gameState.fighters.length; i++) {
        const f = gameState.fighters[i];
        if (!f || f.id === awpF.id || f.isDead || f.spec) continue;
        const hb = typeof getFighterHurtbox === "function" ? getFighterHurtbox(f) : { x: f.x, y: f.y, w: f.jg ? 36 : 24, h: f.jg ? 84 : 56 };
        if (px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h) {
          hitDist = d;
          hitEnemy = true;
          hitEnemyId = f.id;
          blocked = true;
          break;
        }
      }
      if (blocked) break;
    }
    if (hitDist > muzzleD - 16) {
      const startD = Math.min(muzzleD, hitDist);
      const sx = ox + cos * startD, sy = oy + sin * startD;
      const ex = ox + cos * hitDist, ey = oy + sin * hitDist;
      ctx.save();
      if (isSelfAwp || hitEnemyId === myId) {
        ctx.strokeStyle = hitEnemy ? "rgba(255, 45, 45, 0.55)" : "rgba(255, 0, 0, 0.34)";
        ctx.lineWidth = hitEnemy ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.fillStyle = hitEnemy ? "#ff2a2a" : "rgba(255, 60, 60, 0.85)";
      ctx.beginPath();
      ctx.arc(ex, ey, hitEnemy ? 4.2 : 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (myPlayer && !myPlayer.isDead && !myPlayer.spec && myPlayer.weapon && myPlayer.weapon.type === "harpoon" && myPlayer.weapon.ammo > 0 && !myPlayer.harpoonTether) {
    const isJugg = !!myPlayer.jg;
    const isCrouch = !!myPlayer.isCrouching || myPlayer.anim === "crouch";
    const sc = isJugg ? 1.5 : 1;
    const fcx = myPlayer.x + (isJugg ? 24 : 12);
    const fcy = myPlayer.y + (isJugg ? 38 - (isCrouch ? 28 : 0) : 25 - (isCrouch ? 20 : 0)) + (myPlayer._weaponBobY || 0) * sc;
    const ang = myPlayer.angle || 0;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const facingLeft = Math.abs(ang) > Math.PI / 2;
    const weaponY = (isCrouch ? 8 : -2) * sc * (facingLeft ? -1 : 1);
    const ox = fcx - sin * weaponY;
    const oy = fcy + cos * weaponY;
    const muzzleD = 54 * sc;
    const maxR = muzzleD + 450;
    let hitDist = maxR;
    let inRangeTarget = false;
    const cIce = window._clientIce && window._clientIce.hasIce ? window._clientIce : null;
    const plats = gameState.platforms || [];
    for (let d = 14; d <= maxR; d += 3) {
      const px = ox + cos * d;
      const py = oy + sin * d;
      if (cIce && cIce.isSolid && cIce.isSolid(px, py)) {
        hitDist = d;
        inRangeTarget = true;
        break;
      }
      let hitP = false;
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        if (!p || p._broken || p._hidden) continue;
        if (cIce && (p.type === "glass" || p.breakable)) continue;
        if (_ptHitsPlat(px, py, p)) {
          hitP = true;
          break;
        }
      }
      if (!hitP && gameState.boxes) {
        for (let i = 0; i < gameState.boxes.length; i++) {
          const b = gameState.boxes[i];
          if (!b || b.broken) continue;
          if (px >= b.x && px <= b.x + (b.w || 40) && py >= b.y && py <= b.y + (b.h || 40)) {
            hitP = true;
            break;
          }
        }
      }
      if (hitP) {
        hitDist = d;
        inRangeTarget = true;
        break;
      }
      let hitF = false;
      for (let i = 0; i < gameState.fighters.length; i++) {
        const f = gameState.fighters[i];
        if (!f || f.id === myId || f.isDead || f.spec) continue;
        const hb = typeof getFighterHurtbox === "function" ? getFighterHurtbox(f) : { x: f.x, y: f.y, w: f.jg ? 36 : 24, h: f.jg ? 84 : 56 };
        if (px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h) {
          hitF = true;
          break;
        }
      }
      if (hitF) {
        hitDist = d;
        inRangeTarget = true;
        break;
      }
    }
    if (hitDist > muzzleD - 16) {
      const startD = Math.min(muzzleD, hitDist);
      const sx = ox + cos * startD;
      const sy = oy + sin * startD;
      const ex = ox + cos * hitDist;
      const ey = oy + sin * hitDist;
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = inRangeTarget ? "rgba(255, 179, 71, 0.55)" : "rgba(226, 232, 240, 0.28)";
      ctx.lineWidth = inRangeTarget ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = inRangeTarget ? "#ffb347" : "rgba(226, 232, 240, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey, inRangeTarget ? 6 : 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (myPlayer && !myPlayer.isDead && !myPlayer.spec && myPlayer.weapon && myPlayer.weapon.type === "ice_staff") {
    const fcx = myPlayer.x + (myPlayer.jg ? 24 : 16);
    const fcy = myPlayer.y + (myPlayer.jg ? 42 : 25);
    let tx = mousePos.x;
    let ty = mousePos.y;
    const dx = tx - fcx, dy = ty - fcy, dist = Math.hypot(dx, dy);
    if (dist > 400 && dist > 0.001) {
      tx = fcx + dx / dist * 400;
      ty = fcy + dy / dist * 400;
    }
    const fh = myPlayer.jg ? 84 : 50;
    const isStep = iceOrientOverride === "h" ? true : iceOrientOverride === "v" ? false : (ty >= myPlayer.y + fh - 4 || ty <= myPlayer.y + 4) && Math.abs(tx - fcx) <= 95;
    const bw = isStep ? 90 : 24;
    const bh = isStep ? 24 : 90;
    const bx = Math.round(tx - bw * 0.5);
    const by = Math.round(ty - bh * 0.5);
    let valid = bx >= 8 && by >= 8 && bx + bw <= (WORLD_W || 1600) - 8 && by + bh <= (WORLD_H || 800) - 8;
    if (valid) {
      for (let i = 0; i < gameState.fighters.length; i++) {
        const f = gameState.fighters[i];
        if (!f || f.isDead || f.spec) continue;
        const fw = f.jg ? 48 : 32, fhh = f.jg ? 84 : 50;
        if (bx < f.x + fw && bx + bw > f.x && by < f.y + fhh && by + bh > f.y) {
          valid = false;
          break;
        }
      }
    }
    if (valid && gameState.platforms) {
      const cIce = window._clientIce && window._clientIce.hasIce ? window._clientIce : null;
      if (cIce && cIce.overlapsRect(bx, by, bw, bh)) valid = false;
      if (valid) {
        for (let i = 0; i < gameState.platforms.length; i++) {
          const p = gameState.platforms[i];
          if (!p || p._broken || p._hidden) continue;
          if (cIce && (p.type === "glass" || p.breakable)) continue;
          const pw = p.w || 50, ph = p.h || 10;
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
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(now * 0.01);
    ctx.fillStyle = valid ? "rgba(127, 233, 255, 0.25)" : "rgba(239, 68, 68, 0.28)";
    ctx.fillRect(bx, by, bw, bh);
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = valid ? "#bdf3ff" : "#f87171";
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);
    ctx.restore();
  }
  if (window._specialVfx && window._specialVfx.length > 0) {
    for (let i = window._specialVfx.length - 1; i >= 0; i--) {
      const v = window._specialVfx[i];
      const p = (now - (v.startMs || now)) / (v.durMs || 350);
      if (p >= 1) {
        window._specialVfx.splice(i, 1);
        continue;
      }
      if (p < 0) continue;
      ctx.save();
      if (v.type === "hammer_swing") {
        // Replaced by hammerhead-locked 3-layer smear ribbon in renderer/character.js (keep entry for blackout light)
      } else if (v.type === "hammer_impact") {
        const fade = 1 - p;
        const isWall = !!v.wall;
        if (window.SSGlow && window.SSGlow.isEnabled()) {
          const hRad = (isWall ? 34 : 52) + (v.k || 0) * (isWall ? 38 : 68) + p * 32;
          window.SSGlow.drawRadial(ctx, (v.k || 0) >= 0.7 ? "fire" : "gold", v.x, v.y, hRad, fade * 0.82);
        }
        if (p < 0.15) {
          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.fillStyle = "#fff3c0";
          ctx.strokeStyle = "#0d0f17";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          const sr = isWall ? (12 + (v.k || 0) * 10) : (20 + (v.k || 0) * 18);
          for (let j = 0; j < 10; j++) {
            const a = j * Math.PI * 2 / 10;
            const r = j % 2 ? sr * 0.36 : sr;
            if (j === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = `rgba(255,211,77,${fade.toFixed(2)})`;
        const spCount = isWall ? 7 : 10;
        for (let j = 0; j < spCount; j++) {
          const a = j * (Math.PI * 2 / spCount) + 0.2;
          const r = (isWall ? 6 : 12) + p * ((isWall ? 22 : 38) + (v.k || 0) * (isWall ? 16 : 28));
          ctx.beginPath();
          ctx.arc(v.x + Math.cos(a) * r, v.y + Math.sin(a) * r + p * p * 14, (isWall ? 2.4 : 3.2) * fade, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (v.type === "lightning_cast") {
        const fade = 1 - p;
        const skyY = Math.max(-40, v.y - 260 * Math.min(1, p * 2.4));
        const flashA = p < 0.22 ? 1 : Math.max(0, 1 - (p - 0.22) / 0.78);
        if (window.SSGlow && window.SSGlow.isEnabled()) {
          window.SSGlow.drawRadial(ctx, "cyan", v.x, v.y, 44 * (1 - p * 0.3), flashA * 0.85);
        } else {
          ctx.fillStyle = `rgba(186,248,255,${(flashA * 0.65).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(v.x, v.y, 14 * (1 - p * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = `rgba(103,232,249,${(fade * 0.9).toFixed(2)})`;
        ctx.lineWidth = 3.2 * fade + 0.8;
        ctx.beginPath();
        ctx.arc(v.x, v.y, 8 + p * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${(fade * 0.7).toFixed(2)})`;
        ctx.lineWidth = 1.6 * fade + 0.4;
        ctx.beginPath();
        ctx.arc(v.x, v.y, 4 + p * 28, 0, Math.PI * 2);
        ctx.stroke();
        if (typeof wpZap === "function") {
          const seedL = i * 19 + Math.floor(p * 18);
          wpZap(v.x, v.y, v.x, skyY, seedL, 16, `rgba(56,189,248,${(fade * 0.85).toFixed(2)})`, 5 * fade + 1);
          wpZap(v.x, v.y, v.x, skyY, seedL + 3, 9, `rgba(255,255,255,${fade.toFixed(2)})`, 2.2 * fade + 0.6);
          wpZap(v.x, v.y, v.x - 28 * p, v.y - 80 * p, seedL + 7, 10, `rgba(165,243,252,${(fade * 0.75).toFixed(2)})`, 1.6);
          wpZap(v.x, v.y, v.x + 28 * p, v.y - 80 * p, seedL + 11, 10, `rgba(165,243,252,${(fade * 0.75).toFixed(2)})`, 1.6);
        }
        for (let j = 0; j < 10; j++) {
          const ang = (j / 10) * Math.PI * 2 + p * 1.4;
          const dist = 10 + (26 + (j % 3) * 14) * p;
          ctx.fillStyle = j % 2 ? `rgba(255,255,255,${fade.toFixed(2)})` : `rgba(103,232,249,${fade.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(v.x + Math.cos(ang) * dist, v.y + Math.sin(ang) * dist, 2.4 * fade + 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (v.type === "blood_cost") {
        const fade = 1 - p;
        for (let j = 0; j < 6; j++) {
          const q = Math.min(1, p * 1.25 - j * 0.04);
          if (q <= 0 || q >= 1) continue;
          const bx = v.x + (v.tx - v.x) * q + Math.sin(j * 2.1) * 14 * (1 - q);
          const by = v.y + (v.ty - v.y) * q + Math.cos(j * 2.7) * 14 * (1 - q);
          ctx.fillStyle = `rgba(255,43,69,${fade.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(bx, by, 2.8 * (1 - q * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (v.type === "blood_return") {
        const tgt = gameState.fighters.find((q) => q.id === v.targetId);
        if (tgt) {
          const tx = tgt.x + (tgt.jg ? 24 : 16);
          const ty = tgt.y + (tgt.jg ? 42 : 25);
          for (let j = 0; j < 6; j++) {
            const raw = (p - j * 0.055) / 0.65;
            if (raw <= 0 || raw >= 1) continue;
            const e = raw * raw * (3 - 2 * raw);
            const arcH = 34 + j * 10;
            const side = (j % 2 === 0 ? 1 : -1) * (6 + j * 2.5);
            const rx = v.x1 + (tx - v.x1) * e;
            const ry = v.y1 + (ty - v.y1) * e - Math.sin(e * Math.PI) * arcH + Math.sin(e * Math.PI) * side;
            const al = Math.min(1, Math.sin(raw * Math.PI) * 1.4);
            for (let tStep = 3; tStep >= 1; tStep--) {
              const pe = Math.max(0, e - tStep * 0.045);
              const px = v.x1 + (tx - v.x1) * pe;
              const py = v.y1 + (ty - v.y1) * pe - Math.sin(pe * Math.PI) * arcH + Math.sin(pe * Math.PI) * side;
              ctx.fillStyle = `rgba(255,43,69,${(al * (0.45 - tStep * 0.11)).toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(px, py, 5 - tStep * 0.9, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = `rgba(255,77,99,${(al * 0.45).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(rx, ry, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255,30,60,${al.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(rx, ry, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255,228,230,${al.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(rx - 1.4, ry - 1.4, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (v.type === "portal_warp_vfx") {
        const isIn = v.kind === "in";
        const isHoriz = v.dir === "up" || v.dir === "down";
        const sm = v.small ? 0.68 : 1;
        const col = v.col || "#38bdf8";
        const glowKind = col.includes("fb92") || col.includes("f973") ? "fire" : "cyan";
        const fade = 1 - p;
        const rX = (isIn ? (28 * (1 - p) + 4) : (6 + 34 * p)) * sm;
        const rY = (isIn ? (40 * (1 - p) + 6) : (8 + 46 * p)) * sm;
        if (window.SSGlow && window.SSGlow.isEnabled()) {
          window.SSGlow.drawRadial(ctx, glowKind, v.x, v.y, (isIn ? (42 * (1 - p) + 12) : (18 + 46 * p)) * sm, fade * (v.small ? 0.55 : 0.85));
        }
        ctx.save();
        ctx.translate(v.x, v.y);
        if (isHoriz) ctx.rotate(Math.PI * 0.5);
        ctx.globalAlpha = fade * 0.92;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.2, (v.small ? 3.2 : 4.5) * fade);
        ctx.beginPath();
        ctx.ellipse(0, 0, rX, rY, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(0.9, (v.small ? 1.4 : 2) * fade);
        ctx.beginPath();
        ctx.ellipse(0, 0, rX * 0.65, rY * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
        const sparkN = v.small ? 4 : 6;
        ctx.fillStyle = "#ffffff";
        for (let s = 0; s < sparkN; s++) {
          const ang = s * (Math.PI * 2 / sparkN) + p * (isIn ? 3.2 : -2.6);
          const dist = (isIn ? (36 * (1 - p)) : (8 + 38 * p)) * sm;
          ctx.fillRect(Math.cos(ang) * dist - 1.5, Math.sin(ang) * dist * 1.25 - 1.5, 3, 3);
        }
        ctx.restore();
      } else if (v.type === "ice_cast") {
        const cx = v.bx + v.bw * 0.5;
        const cy = v.by + v.bh * 0.5;
        const fade = 1 - p;
        for (let j = 0; j < 14; j++) {
          const q = j / 14;
          const ix = v.x1 + (cx - v.x1) * q;
          const iy = v.y1 + (cy - v.y1) * q + Math.sin(q * 12 + now * 0.02) * 6;
          ctx.fillStyle = j % 2 ? `rgba(143,232,255,${fade.toFixed(2)})` : `rgba(255,255,255,${fade.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(ix, iy, 2.6 * fade + 1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = `rgba(190,245,255,${fade.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, v.by + v.bh, v.bw * 0.5 + 42 * p, 10 * p, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.type === "harpoon_snap") {
        const fade = 1 - p;
        const dx = v.x2 - v.x1, dy = v.y2 - v.y1;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len, ny = dx / len;
        const midX = v.x1 + dx * 0.5, midY = v.y1 + dy * 0.5;
        const shrink = Math.max(0.05, 1 - p * 0.85);
        const drawHalf = (ax, ay, bx, by, dirS) => {
          ctx.beginPath();
          for (let s = 0; s <= 10; s++) {
            const q = s / 10;
            const env = q;
            const whip = Math.sin(q * 7 + p * 18) * 14 * env * fade * dirS;
            const px = ax + (bx - ax) * q * shrink + nx * whip;
            const py = ay + (by - ay) * q * shrink + ny * whip + p * p * 26 * q;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = `rgba(13,15,23,${(fade * 0.9).toFixed(2)})`;
          ctx.lineWidth = 4.6;
          ctx.lineCap = "round";
          ctx.stroke();
          ctx.strokeStyle = `rgba(255,154,54,${fade.toFixed(2)})`;
          ctx.lineWidth = 2.4;
          ctx.stroke();
        };
        drawHalf(v.x1, v.y1, midX, midY, 1);
        drawHalf(v.x2, v.y2, midX, midY, -1);
        for (let j = 0; j < 8; j++) {
          const ang = (j / 8) * Math.PI * 2 + 0.35;
          const dist = (10 + (j % 3) * 14) * p;
          const sx = midX + Math.cos(ang) * dist;
          const sy = midY + Math.sin(ang) * dist + p * p * 18;
          ctx.fillStyle = j % 2 ? `rgba(255,230,150,${fade.toFixed(2)})` : `rgba(255,115,40,${fade.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8 * fade + 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        if (typeof drawHarpoonHook === "function") {
          const hx = v.x2 - (dx / len) * 28 * p;
          const hy = v.y2 - 22 * p + 75 * p * p;
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.translate(hx, hy);
          ctx.rotate(Math.atan2(dy, dx) + p * 4.8);
          drawHarpoonHook(-12, 0);
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }
  const showSpecAim = !!(isSpecMode && !window._isMenuDemo && activeSpecFighter && !fkBarP && (!gameState.mode || gameState.mode.type === "ffa" || gameState.mode.type === "team"));
  if (showSpecAim) {
    const sfW = activeSpecFighter.jg ? 48 : 32;
    const sfH = activeSpecFighter.jg ? 84 : 50;
    const ax = activeSpecFighter.hasAimPos && typeof activeSpecFighter.aimX === "number"
      ? activeSpecFighter.aimX
      : activeSpecFighter.x + sfW * 0.5 + Math.cos(activeSpecFighter.angle || 0) * 200;
    const ay = activeSpecFighter.hasAimPos && typeof activeSpecFighter.aimY === "number"
      ? activeSpecFighter.aimY
      : activeSpecFighter.y + sfH * 0.45 + Math.sin(activeSpecFighter.angle || 0) * 200;
    const chCol = activeSpecFighter.team === "red"
      ? "#ff6b6b"
      : activeSpecFighter.team === "blue"
        ? "#60a5fa"
        : (activeSpecFighter.color || "#38bdf8");
    ctx.save();
    ctx.translate(ax, ay);
    ctx.globalAlpha = 0.94;
    const chS = Math.max(1, 1 / Math.max(0.45, scale));
    const gap = 7 * chS;
    const arm = 21 * chS;
    const ringR = 14 * chS;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
    ctx.lineWidth = 4.2 * chS;
    ctx.stroke();
    ctx.strokeStyle = chCol;
    ctx.lineWidth = 2 * chS;
    ctx.stroke();
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.82)";
    ctx.lineWidth = 6 * chS;
    ctx.beginPath();
    ctx.moveTo(-arm, 0); ctx.lineTo(-gap, 0);
    ctx.moveTo(gap, 0); ctx.lineTo(arm, 0);
    ctx.moveTo(0, -arm); ctx.lineTo(0, -gap);
    ctx.moveTo(0, gap); ctx.lineTo(0, arm);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.8 * chS;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 3.2 * chS, 0, Math.PI * 2);
    ctx.fillStyle = chCol;
    ctx.fill();
    ctx.lineWidth = 1.4 * chS;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
    ctx.stroke();
    ctx.restore();
  }
  if (gameState.dm && gameState.dm.cr) {
    const cr = gameState.dm.cr;
    const bob = Math.sin(now * 0.006) * 5;
    const cx = cr.x, cy = cr.y + bob;
    ctx.save();
    if (window.SSGlow && window.SSGlow.isEnabled()) {
      window.SSGlow.drawRadial(ctx, "gold", cx, cy, 46 + Math.sin(now * 0.008) * 6, 0.72);
    } else {
      ctx.fillStyle = "rgba(250, 204, 21, 0.16)";
      ctx.beginPath();
      ctx.arc(cx, cy, 28 + Math.sin(now * 0.008) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
    // Draw golden crown icon
    ctx.translate(cx, cy);
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-13, 8);
    ctx.lineTo(-15, -6);
    ctx.lineTo(-6, 1);
    ctx.lineTo(0, -10);
    ctx.lineTo(6, 1);
    ctx.lineTo(15, -6);
    ctx.lineTo(13, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (gameState.suddenDeath > 0) {
    _sdVisualAlpha = Math.min(1, _sdVisualAlpha + dt * 1.25);
    if (_sdVisualInset <= 0.1) _sdVisualInset = gameState.suddenDeath;
    else _sdVisualInset += (gameState.suddenDeath - _sdVisualInset) * (1 - Math.exp(-14 * dt));
  } else {
    _sdVisualAlpha = Math.max(0, _sdVisualAlpha - dt * 2.6);
    if (_sdVisualAlpha <= 0) _sdVisualInset = 0;
  }
  if (_sdVisualAlpha > 0.01 && _sdVisualInset > 0) {
    const sd = _sdVisualInset;
    const dw = currentWorldW || 1600;
    const dh = currentWorldH || 800;
    const pulse = 0.65 + 0.35 * Math.sin(now * 0.012);
    ctx.save();
    ctx.globalAlpha = _sdVisualAlpha;
    const drawZone = (zx, zw, edgeX) => {
      if (zw <= 0) return;
      const g = ctx.createLinearGradient(edgeX, 0, edgeX < dw * 0.5 ? edgeX - 240 : edgeX + 240, 0);
      g.addColorStop(0, "rgba(239, 68, 68, 0.44)");
      g.addColorStop(1, "rgba(127, 29, 29, 0.78)");
      ctx.fillStyle = g;
      ctx.fillRect(zx, -400, zw, dh + 800);
      ctx.strokeStyle = `rgba(254, 202, 202, ${(0.14 * pulse).toFixed(2)})`;
      ctx.lineWidth = 2;
      const shift = (now * 0.05) % 28;
      for (let sy = -400 + shift; sy < dh + 400; sy += 28) {
        ctx.beginPath();
        ctx.moveTo(zx, sy);
        ctx.lineTo(zx + zw, sy + 18);
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(edgeX, -400);
      ctx.lineTo(edgeX, dh + 400);
      ctx.stroke();
      ctx.strokeStyle = "#fff1f2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(edgeX, -400);
      ctx.lineTo(edgeX, dh + 400);
      ctx.stroke();
    };
    drawZone(-1200, sd + 1200, sd);
    drawZone(dw - sd, sd + 1200, dw - sd);
    ctx.restore();
  }
  if (gameState.stageHazard === "saws" && gameState.hazards) {
    const rawWl = gameState.hazards.wallL;
    const rawWr = gameState.hazards.wallR;
    if (typeof window._dispSawL !== "number" || Math.abs(rawWl - window._dispSawL) > 120) window._dispSawL = rawWl;
    else window._dispSawL += (rawWl - window._dispSawL) * (1 - Math.exp(-16 * dt));
    if (typeof window._dispSawR !== "number" || Math.abs(rawWr - window._dispSawR) > 120) window._dispSawR = rawWr;
    else window._dispSawR += (rawWr - window._dispSawR) * (1 - Math.exp(-16 * dt));
    const wl = window._dispSawL;
    const wr = window._dispSawR;
    const dw = WORLD_W || 1600;
    const dh = WORLD_H || 800;

    // Pre-baked 128x128 spinning circular saw blade & 28x128 industrial hazard rail (ImageBitmap, 0 per-frame gradients)
    if (!window._sawSprites) {
      const bladeC = document.createElement("canvas");
      bladeC.width = 128;
      bladeC.height = 128;
      const bg = bladeC.getContext("2d");
      bg.translate(64, 64);
      const teeth = 14;
      const rOut = 59, rIn = 44;
      bg.beginPath();
      for (let t = 0; t < teeth; t++) {
        const a0 = (t / teeth) * Math.PI * 2;
        const aTip = a0 + (Math.PI * 2 / teeth) * 0.22;
        const aBack = a0 + (Math.PI * 2 / teeth) * 0.76;
        const x0 = Math.cos(a0) * rIn, y0 = Math.sin(a0) * rIn;
        const xt = Math.cos(aTip) * rOut, yt = Math.sin(aTip) * rOut;
        const xb = Math.cos(aBack) * (rIn + 2), yb = Math.sin(aBack) * (rIn + 2);
        if (t === 0) bg.moveTo(x0, y0);
        else bg.lineTo(x0, y0);
        bg.lineTo(xt, yt);
        bg.lineTo(xb, yb);
      }
      bg.closePath();
      const steelG = bg.createRadialGradient(-10, -10, 6, 0, 0, rOut);
      steelG.addColorStop(0, "#f1f5f9");
      steelG.addColorStop(0.45, "#94a3b8");
      steelG.addColorStop(0.82, "#475569");
      steelG.addColorStop(1, "#cbd5e1");
      bg.fillStyle = steelG;
      bg.fill();
      bg.strokeStyle = "#0f172a";
      bg.lineWidth = 2.5;
      bg.stroke();
      // Subtle crimson heat/danger sheen on outer teeth rim
      bg.strokeStyle = "rgba(239, 68, 68, 0.55)";
      bg.lineWidth = 3;
      bg.beginPath();
      bg.arc(0, 0, rIn + 6, 0, Math.PI * 2);
      bg.stroke();
      // Machined cooling slots
      bg.strokeStyle = "#1e293b";
      bg.lineWidth = 2.2;
      bg.beginPath();
      bg.arc(0, 0, 32, 0, Math.PI * 2);
      bg.stroke();
      for (let s = 0; s < 4; s++) {
        const sa = s * Math.PI * 0.5;
        bg.fillStyle = "#1e293b";
        bg.beginPath();
        bg.arc(Math.cos(sa) * 26, Math.sin(sa) * 26, 4, 0, Math.PI * 2);
        bg.fill();
      }
      // Heavy center hub & warning core
      bg.fillStyle = "#1e2433";
      bg.beginPath();
      bg.arc(0, 0, 16, 0, Math.PI * 2);
      bg.fill();
      bg.strokeStyle = "#64748b";
      bg.lineWidth = 2;
      bg.stroke();
      bg.fillStyle = "#ef4444";
      bg.beginPath();
      bg.arc(0, 0, 7.5, 0, Math.PI * 2);
      bg.fill();
      bg.fillStyle = "#fecaca";
      bg.beginPath();
      bg.arc(-2, -2, 2.5, 0, Math.PI * 2);
      bg.fill();

      const railC = document.createElement("canvas");
      railC.width = 28;
      railC.height = 128;
      const rg = railC.getContext("2d");
      rg.fillStyle = "#181c24";
      rg.fillRect(0, 0, 28, 128);
      // Yellow/black industrial hazard stripe band down the center
      rg.save();
      rg.beginPath();
      rg.rect(5, 0, 14, 128);
      rg.clip();
      rg.fillStyle = "#eab308";
      rg.fillRect(5, 0, 14, 128);
      rg.fillStyle = "#111318";
      for (let sy = -32; sy < 160; sy += 24) {
        rg.beginPath();
        rg.moveTo(5, sy);
        rg.lineTo(19, sy + 12);
        rg.lineTo(19, sy + 24);
        rg.lineTo(5, sy + 12);
        rg.closePath();
        rg.fill();
      }
      rg.restore();
      // Steel edge rails & rivets
      rg.fillStyle = "#334155";
      rg.fillRect(0, 0, 5, 128);
      rg.fillRect(19, 0, 6, 128);
      rg.fillStyle = "#ef4444";
      rg.fillRect(25, 0, 3, 128);
      rg.fillStyle = "#94a3b8";
      for (let ry = 16; ry < 128; ry += 32) {
        rg.fillRect(21, ry, 2, 4);
      }

      const entry = { blade: bladeC, rail: railC };
      window._sawSprites = entry;
      if (typeof createImageBitmap === "function") {
        createImageBitmap(bladeC).then((b) => { entry.blade = b; }).catch(() => {});
        createImageBitmap(railC).then((b) => { entry.rail = b; }).catch(() => {});
      }
    }

    const sawSpr = window._sawSprites;
    const bladeSize = 96;
    const bladeStep = 86;
    const spinAng = now * 0.011;
    const sawGlowOn = !!(window.SSGlow && window.SSGlow.isEnabled());

    const drawSawWall = (edgeX, isLeft) => {
      // 1. Semi-transparent dark crimson-charcoal danger veil behind the steel rail
      ctx.fillStyle = "rgba(12, 10, 18, 0.72)";
      if (isLeft) ctx.fillRect(-1e3, -200, edgeX + 1e3, dh + 400);
      else ctx.fillRect(edgeX, -200, dw - edgeX + 1e3, dh + 400);

      // Subtle red hazard tint along the inner edge
      ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
      if (isLeft) ctx.fillRect(edgeX - 48, -200, 48, dh + 400);
      else ctx.fillRect(edgeX, -200, 48, dh + 400);

      // 2. Spinning circular saw blades mounted inside the steel rail so teeth tips land exactly on the kill line (edgeX ± 26)
      const dir = isLeft ? 1 : -1;
      for (let by = 40; by <= dh - 20; by += bladeStep) {
        const bx = edgeX - dir * 18;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(isLeft ? spinAng + by * 0.02 : -spinAng - by * 0.02);
        ctx.drawImage(sawSpr.blade, -bladeSize * 0.5, -bladeSize * 0.5, bladeSize, bladeSize);
        ctx.restore();
        if (sawGlowOn) {
          window.SSGlow.drawRadial(ctx, "red", edgeX + dir * 10, by, 30, 0.38);
        }
      }

      // 3. Industrial hazard-stripe steel beam rail (tiled vertically)
      ctx.save();
      if (isLeft) {
        ctx.translate(edgeX - 28, 0);
      } else {
        ctx.translate(edgeX + 28, 0);
        ctx.scale(-1, 1);
      }
      for (let ry = -128; ry < dh + 256; ry += 128) {
        ctx.drawImage(sawSpr.rail, 0, ry, 28, 128);
      }
      ctx.restore();

      if (window.SS_HITBOX_DEBUG) {
        const killX = edgeX + dir * 26;
        ctx.save();
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(killX, -40);
        ctx.lineTo(killX, dh + 40);
        ctx.stroke();
        ctx.restore();
      }
    };

    if (wl > -180) drawSawWall(wl, true);
    if (wr < dw + 180) drawSawWall(wr, false);
  } else {
    window._dispSawL = void 0;
    window._dispSawR = void 0;
  }
  const isLavaHz = gameState.stageHazard === "lava" && gameState.hazards;
  const isAcidHz = gameState.stageHazard === "poison_rise" && gameState.hazards && gameState.hazards.poisonY !== void 0;
  if (!isLavaHz) window._dispLavaY = void 0;
  if (!isAcidHz) window._dispPoisonY = void 0;
  if (isLavaHz || isAcidHz) {
    const rawY = isLavaHz ? gameState.hazards.lavaY : gameState.hazards.poisonY;
    const dispKey = isLavaHz ? "_dispLavaY" : "_dispPoisonY";
    if (typeof window[dispKey] !== "number" || Math.abs(rawY - window[dispKey]) > 120) {
      window[dispKey] = rawY;
    } else {
      window[dispKey] += (rawY - window[dispKey]) * (1 - Math.exp(-16 * dt));
    }
    const surfY = window[dispKey];
    const dw = WORLD_W || 1600;
    const dh = WORLD_H || 800;
    if (surfY < dh + 220) {
      const isToxicCage = !isLavaHz && gameState.stageId === "toxic_cage";
      const pal = isLavaHz ? {
        strip: "strip_fire", glowKind: "orange", fallbackAura: "rgba(251, 146, 60, 0.22)",
        bandA: "rgba(220, 48, 22, 0.90)", bandB: "rgba(148, 20, 22, 0.92)", bandC: "rgba(58, 10, 14, 0.95)",
        rimB: "rgba(251, 146, 60, 0.48)", rimC: "rgba(220, 38, 38, 0.36)",
        crestOuter: "#f97316", crestCore: "#fef08a",
        bubFill: "#ea580c", bubStroke: "#fde047", bubSpec: "#fef9c3", dropCol: "#fb923c",
        emberA: "#fef08a", emberB: "#fb923c", debugCol: "#ef4444",
        boundL: -400, boundR: dw + 400, maxBottom: dh + 140
      } : {
        strip: "strip_green", glowKind: "green", fallbackAura: "rgba(74, 222, 128, 0.20)",
        bandA: "rgba(34, 197, 94, 0.76)", bandB: "rgba(21, 128, 61, 0.84)", bandC: "rgba(6, 52, 26, 0.90)",
        rimB: "rgba(134, 239, 172, 0.48)", rimC: "rgba(34, 197, 94, 0.34)",
        crestOuter: "#4ade80", crestCore: "#ecfccb",
        bubFill: "#22c55e", bubStroke: "#bef264", bubSpec: "#f7fee7", dropCol: "#86efac",
        emberA: "#d9f99d", emberB: "#4ade80", debugCol: "#22c55e",
        boundL: isToxicCage ? 136 : -400,
        boundR: isToxicCage ? dw - 136 : dw + 400,
        maxBottom: isToxicCage ? 650 : dh + 140
      };
      const glowOn = !!(window.SSGlow && window.SSGlow.isEnabled());
      const visL = Math.max(pal.boundL, (cullLeft || 0) - 120);
      const visR = Math.min(pal.boundR, (cullRight || dw) + 120);
      const visBottom = pal.maxBottom;
      const tSec = now * 0.001;

      if (visR > visL && surfY < visBottom + 12) {
        // 1. Rising aura above the surface (batched single-pass SSGlow)
        if (glowOn) {
          const pulse = 0.68 + Math.sin(tSec * 4.5) * 0.14;
          window.SSGlow.drawRect(ctx, pal.strip, visL, surfY - 100, visR - visL, 104, pulse);
        } else {
          ctx.fillStyle = pal.fallbackAura;
          ctx.fillRect(visL, surfY - 18, visR - visL, 18);
        }

        // 2. Three non-overlapping undulating liquid bands (ZERO ctx.clip(), 1x fill-rate!)
        const waveY = (wx) => surfY + Math.sin(wx * 0.022 + tSec * 3.1) * 3.0 + Math.sin(wx * 0.053 - tSec * 2.2) * 1.4;
        const wave2Y = (wx) => surfY + 24 + Math.sin(wx * 0.016 - tSec * 2.1) * 5.5 + Math.sin(wx * 0.039 + tSec * 1.5) * 2.4;
        const wave3Y = (wx) => surfY + 68 + Math.sin(wx * 0.011 + tSec * 1.3) * 7.5 + Math.cos(wx * 0.027 - tSec * 1.0) * 3.2;
        const step = 48;
        const x0 = Math.max(pal.boundL, Math.floor(visL / step) * step);
        const x1 = Math.min(pal.boundR, Math.ceil(visR / step) * step);

        if (!window._lavaWaveBuf) window._lavaWaveBuf = { x: [], y1: [], y2: [], y3: [] };
        const wb = window._lavaWaveBuf;
        let wn = 0;
        for (let wx = x0; wx < x1; wx += step) {
          wb.x[wn] = wx;
          wb.y1[wn] = Math.min(visBottom, waveY(wx));
          wb.y2[wn] = Math.min(visBottom, wave2Y(wx));
          wb.y3[wn] = Math.min(visBottom, wave3Y(wx));
          wn++;
        }
        wb.x[wn] = x1;
        wb.y1[wn] = Math.min(visBottom, waveY(x1));
        wb.y2[wn] = Math.min(visBottom, wave2Y(x1));
        wb.y3[wn] = Math.min(visBottom, wave3Y(x1));
        wn++;

        ctx.save();
        // Band A: Upper hot/bright ribbon (wave1 -> wave2)
        ctx.beginPath();
        ctx.moveTo(wb.x[0], wb.y1[0]);
        for (let i = 1; i < wn; i++) ctx.lineTo(wb.x[i], wb.y1[i]);
        for (let i = wn - 1; i >= 0; i--) ctx.lineTo(wb.x[i], Math.min(visBottom, wb.y2[i] + 3));
        ctx.closePath();
        ctx.fillStyle = pal.bandA;
        ctx.fill();

        // Band B: Churning mid-current ribbon (wave2 -> wave3)
        ctx.beginPath();
        ctx.moveTo(wb.x[0], wb.y2[0]);
        for (let i = 1; i < wn; i++) ctx.lineTo(wb.x[i], wb.y2[i]);
        for (let i = wn - 1; i >= 0; i--) ctx.lineTo(wb.x[i], Math.min(visBottom, wb.y3[i] + 3));
        ctx.closePath();
        ctx.fillStyle = pal.bandB;
        ctx.fill();

        // Band C: Deep core (wave3 -> bottom of viewport)
        ctx.beginPath();
        ctx.moveTo(wb.x[0], wb.y3[0]);
        for (let i = 1; i < wn; i++) ctx.lineTo(wb.x[i], wb.y3[i]);
        ctx.lineTo(wb.x[wn - 1], visBottom);
        ctx.lineTo(wb.x[0], visBottom);
        ctx.closePath();
        ctx.fillStyle = pal.bandC;
        ctx.fill();

        // Subtle glowing current crests on Band B & Band C
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(wb.x[0], wb.y2[0]);
        for (let i = 1; i < wn; i++) ctx.lineTo(wb.x[i], wb.y2[i]);
        ctx.strokeStyle = pal.rimB;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(wb.x[0], wb.y3[0]);
        for (let i = 1; i < wn; i++) ctx.lineTo(wb.x[i], wb.y3[i]);
        ctx.strokeStyle = pal.rimC;
        ctx.lineWidth = 4;
        ctx.stroke();

        // 3. Bright surface crest
        ctx.beginPath();
        ctx.moveTo(wb.x[0], wb.y1[0]);
        for (let i = 1; i < wn; i++) ctx.lineTo(wb.x[i], wb.y1[i]);
        ctx.strokeStyle = pal.crestOuter;
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = pal.crestCore;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Subtle drifting subsurface glow pockets (batched SSGlow)
        const spanMin = Math.max(80, pal.boundL + 20);
        const spanW = Math.max(400, Math.min(dw - 80, pal.boundR - 20) - spanMin);
        if (glowOn) {
          for (let i = 0; i < 6; i++) {
            const gx = spanMin + ((i * 290 + tSec * (18 + (i % 3) * 7)) % spanW);
            if (gx < visL - 60 || gx > visR + 60) continue;
            const gy = surfY + 48 + (i % 3) * 44 + Math.sin(tSec * 1.4 + i * 2.1) * 10;
            if (gy < visBottom) {
              window.SSGlow.drawRadial(ctx, pal.glowKind, gx, gy, 54 + (i % 2) * 18, 0.24);
            }
          }
        }

        // 4. Deterministic surface bubbles (0 allocations)
        const bubbleCount = 10;
        for (let i = 0; i < bubbleCount; i++) {
          const spd = 0.42 + (i % 3) * 0.11;
          const phase = (tSec * spd + i * 0.371) % 1;
          const bx = spanMin + ((i * 197.3 + Math.floor(tSec * spd + i * 0.371) * 131) % spanW);
          if (bx < visL || bx > visR) continue;
          const by = waveY(bx) + 2;
          if (phase < 0.72) {
            const grow = phase / 0.72;
            const br = 2.5 + Math.sin(grow * Math.PI * 0.5) * (6.5 + (i % 3) * 2);
            ctx.fillStyle = pal.bubFill;
            ctx.beginPath();
            ctx.arc(bx, by - br * 0.35, br, Math.PI, 0);
            ctx.fill();
            ctx.strokeStyle = pal.bubStroke;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.fillStyle = pal.bubSpec;
            ctx.beginPath();
            ctx.arc(bx - br * 0.32, by - br * 0.65, Math.max(1.2, br * 0.22), 0, Math.PI * 2);
            ctx.fill();
          } else if (phase < 0.92) {
            const pop = (phase - 0.72) / 0.20;
            const pr = 7 + pop * 12;
            ctx.globalAlpha = 1 - pop;
            ctx.strokeStyle = pal.bubStroke;
            ctx.lineWidth = 1.8 * (1 - pop * 0.6);
            ctx.beginPath();
            ctx.arc(bx, by - 3, pr, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
            const dyDrop = -6 - pop * 18 + pop * pop * 22;
            ctx.fillStyle = pal.dropCol;
            ctx.fillRect(bx - 5 - pop * 9, by + dyDrop, 3, 3);
            ctx.fillRect(bx + 4 + pop * 9, by + dyDrop * 0.85, 2.5, 2.5);
            ctx.globalAlpha = 1;
          }
        }

        // 5. Rising embers / toxic droplets (0 allocations)
        const emberCount = 14;
        for (let i = 0; i < emberCount; i++) {
          const ep = (tSec * (0.32 + (i % 4) * 0.08) + i * 0.293) % 1;
          const ex = spanMin + ((i * 149.7 + Math.sin(tSec * 2.1 + i * 1.7) * 26) % spanW);
          if (ex < visL || ex > visR) continue;
          const ey = surfY - 6 - ep * (75 + (i % 3) * 28);
          const alpha = ep < 0.15 ? ep / 0.15 : 1 - (ep - 0.15) / 0.85;
          const sz = (1 - ep * 0.55) * (2.2 + (i % 2) * 1.2);
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillStyle = i % 2 === 0 ? pal.emberA : pal.emberB;
          ctx.fillRect(ex - sz * 0.5, ey - sz * 0.5, sz, sz);
          if (glowOn && i % 3 === 0) {
            window.SSGlow.drawRadial(ctx, pal.glowKind, ex, ey, 14, alpha * 0.45);
          }
        }
        ctx.restore();

        if (window.SS_HITBOX_DEBUG) {
          ctx.save();
          ctx.strokeStyle = pal.debugCol;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(x0, surfY);
          ctx.lineTo(x1, surfY);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }
  if (window.SSGlow && window.SSGlow.flush) window.SSGlow.flush(ctx);
  if (window.SS_HITBOX_DEBUG && gameState.fighters) {
    ctx.save();
    for (let i = 0; i < gameState.fighters.length; i++) {
      const f = gameState.fighters[i];
      if (!f || f.isDead || f.spec) continue;
      const isC = !!(f.isCrouching || f.anim === "crouch");
      const isJg = !!f.jg;
      const physW = isJg ? 36 : 24;
      const physH = isJg ? (isC ? 56 : 84) : (isC ? 36 : 56);
      const hb = typeof getFighterHurtbox === "function" ? getFighterHurtbox(f) : { x: f.x, y: f.y, w: physW, h: physH, headH: 20, legRatio: 0.72 };
      // Physics box (dashed green)
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "rgba(74, 222, 128, 0.75)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(f.x, f.y, physW, physH);
      ctx.setLineDash([]);
      // Headshot zone (yellow)
      ctx.fillStyle = "rgba(250, 204, 21, 0.20)";
      ctx.fillRect(hb.x, hb.y, hb.w, hb.headH);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hb.x, hb.y, hb.w, hb.headH);
      // Body zone (cyan)
      const legStart = isC ? hb.h : Math.round(hb.h * hb.legRatio);
      const bodyH = Math.max(0, legStart - hb.headH);
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fillRect(hb.x, hb.y + hb.headH, hb.w, bodyH);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hb.x, hb.y + hb.headH, hb.w, bodyH);
      // Legshot zone (orange, standing only)
      if (!isC && hb.h > legStart) {
        ctx.fillStyle = "rgba(251, 146, 60, 0.16)";
        ctx.fillRect(hb.x, hb.y + legStart, hb.w, hb.h - legStart);
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(hb.x, hb.y + legStart, hb.w, hb.h - legStart);
      }
    }
    ctx.restore();
  }
  ctx.restore();
  const _pHud0 = _profOn ? performance.now() : 0;
  if (hasWideClip || hasTallClip) {
    ctx.save();
    ctx.fillStyle = "rgba(6, 9, 16, 0.62)";
    if (hasWideClip) {
      ctx.fillRect(0, 0, fairViewX, uiH);
      ctx.fillRect(fairViewX + fairViewW, 0, uiW - (fairViewX + fairViewW), uiH);
    }
    if (hasTallClip) {
      ctx.fillRect(0, 0, uiW, fairViewY);
      ctx.fillRect(0, fairViewY + fairViewH, uiW, uiH - (fairViewY + fairViewH));
    }
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (hasWideClip) {
      ctx.moveTo(fairViewX + 0.5, 0);
      ctx.lineTo(fairViewX + 0.5, uiH);
      ctx.moveTo(fairViewX + fairViewW - 0.5, 0);
      ctx.lineTo(fairViewX + fairViewW - 0.5, uiH);
    }
    if (hasTallClip) {
      ctx.moveTo(0, fairViewY + 0.5);
      ctx.lineTo(uiW, fairViewY + 0.5);
      ctx.moveTo(0, fairViewY + fairViewH - 0.5);
      ctx.lineTo(uiW, fairViewY + fairViewH - 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }
  const inGameInd = !lobby || lobby.classList.contains("hidden");
  const isDmInd = !!(gameState.mode && gameState.mode.type === "deathmatch" && gameState.stageId !== "warmup_arena");
  const isFfaInd = !gameState.mode || gameState.mode.type === "ffa" || gameState.mode.type === "training";
  if (inGameInd && isDmInd && !fkBarP && gameState.fighters && gameState.fighters.length > 0) {
    // Deathmatch: arrow-only offscreen indicators for the closest 4 off-screen enemies (no head portrait / HP / text)
    const vpLeft = hasWideClip ? fairViewX : 0;
    const vpRight = hasWideClip ? fairViewX + fairViewW : uiW;
    const vpTop = hasTallClip ? fairViewY : 0;
    const vpBottom = hasTallClip ? fairViewY + fairViewH : uiH;
    const indScale = hudScale * 1.45;
    const padX = Math.round(24 * indScale);
    const padY = Math.round(24 * indScale);
    const minIx = vpLeft + padX;
    const maxIx = Math.max(minIx, vpRight - padX);
    const minIy = vpTop + padY;
    const maxIy = Math.max(minIy, vpBottom - padY);
    const refX = myPlayer && !myPlayer.isDead && !myPlayer.spec ? myPlayer.x + 16 : camX;
    const refY = myPlayer && !myPlayer.isDead && !myPlayer.spec ? myPlayer.y + 25 : camY;
    const dmOff = [];
    for (let i = 0; i < gameState.fighters.length; i++) {
      const f = gameState.fighters[i];
      if (!f || f.isDead || f.spec || f.id === myId || f.phantom > 0) continue;
      const fx = f.x + 16;
      const fy = f.y + 25;
      const sx = offsetX + (fx - camX + VIEW_W / 2) * scale;
      const sy = offsetY + (fy - camY + VIEW_H / 2) * scale;
      if (sx >= vpLeft && sx <= vpRight && sy >= vpTop && sy <= vpBottom) continue;
      dmOff.push({ f, sx, sy, dist: Math.hypot(fx - refX, fy - refY) });
    }
    dmOff.sort((a, b) => a.dist - b.dist);
    const topOff = dmOff.slice(0, 4);
    for (let i = 0; i < topOff.length; i++) {
      const { f, sx, sy, dist } = topOff[i];
      const ix = Math.max(minIx, Math.min(maxIx, sx));
      const iy = Math.max(minIy, Math.min(maxIy, sy));
      const ang = Math.atan2(sy - iy, sx - ix);
      const bob = Math.sin(now * 0.009 + i * 1.4) * 2.5 * indScale;
      const sz = (dist < 700 ? 11 : 8.5) * indScale;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.fillStyle = f.kg ? "#fbbf24" : (f.color || "#ef4444");
      ctx.strokeStyle = "rgba(8, 11, 18, 0.92)";
      ctx.lineWidth = 2 * indScale;
      ctx.beginPath();
      ctx.moveTo(sz + bob, 0);
      ctx.lineTo(-sz * 0.65 + bob, -sz * 0.68);
      ctx.lineTo(-sz * 0.3 + bob, 0);
      ctx.lineTo(-sz * 0.65 + bob, sz * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  if (inGameInd && isFfaInd && !fkBarP && gameState.fighters && gameState.fighters.length > 0) {
    const vpLeft = hasWideClip ? fairViewX : 0;
    const vpRight = hasWideClip ? fairViewX + fairViewW : uiW;
    const vpTop = hasTallClip ? fairViewY : 0;
    const vpBottom = hasTallClip ? fairViewY + fairViewH : uiH;
    const indScale = hudScale * 2;
    const padX = Math.round(30 * indScale);
    const padY = Math.round(32 * indScale);
    const minIx = vpLeft + padX;
    const maxIx = Math.max(minIx, vpRight - padX);
    const minIy = vpTop + padY;
    const maxIy = Math.max(minIy, vpBottom - padY);
    const refX = myPlayer && !myPlayer.isDead && !myPlayer.spec
      ? myPlayer.x + (myPlayer.jg ? 24 : 16)
      : activeSpecFighter
        ? activeSpecFighter.x + (activeSpecFighter.jg ? 24 : 16)
        : camX;
    const refY = myPlayer && !myPlayer.isDead && !myPlayer.spec
      ? myPlayer.y + (myPlayer.jg ? 42 : 25)
      : activeSpecFighter
        ? activeSpecFighter.y + (activeSpecFighter.jg ? 42 : 25)
        : camY;
    const _offIndSeen = window._offIndSeen || (window._offIndSeen = {});
    const _offIndActive = new Set();
    for (let i = 0; i < gameState.fighters.length; i++) {
      const f = gameState.fighters[i];
      if (!f || f.isDead || f.spec) continue;
      const isMeOff = f.id === myId;
      if (!isMeOff && f.phantom > 0) continue;
      const fwHalf = f.jg ? 24 : 16;
      const fhHalf = f.jg ? 42 : 25;
      const fx = f.x + fwHalf;
      const fy = f.y + fhHalf;
      const sx = offsetX + (fx - camX + VIEW_W / 2) * scale;
      const sy = offsetY + (fy - camY + VIEW_H / 2) * scale;
      const headOffY = fhHalf * 0.55 * scale;
      const isOffLeft = sx < vpLeft;
      const isOffRight = sx > vpRight;
      const isOffTop = sy - headOffY < vpTop;
      const isOffBottom = sy > vpBottom;
      if (isOffBottom || (!isOffLeft && !isOffRight && !isOffTop)) continue;
      _offIndActive.add(f.id);
      if (!_offIndSeen[f.id]) _offIndSeen[f.id] = now;
      const seenAge = Math.max(0, now - _offIndSeen[f.id]);
      const popT = Math.min(1, seenAge / 240);
      const popScale = popT < 1 ? 0.45 + 0.55 * (1 - Math.pow(1 - popT, 3)) + Math.sin(popT * Math.PI) * 0.14 : 1;
      const ix = Math.max(minIx, Math.min(maxIx, sx));
      const iy = Math.max(minIy, Math.min(maxIy, sy));
      const ang = Math.atan2(sy - iy, sx - ix);
      const indCol = isMeOff ? "#fde047" : "#ef4444";
      const r = 18 * indScale;
      const hpRatio = Math.max(0, Math.min(1, (isNaN(f.health) ? 0 : f.health) / (f.maxHealth || 100)));
      const distM = isMeOff ? 0 : Math.max(1, Math.round(Math.hypot(fx - refX, fy - refY) / 40));
      const pulsePeriod = !isMeOff && distM <= 12 ? 850 : 1400;
      const rippleP = (now % pulsePeriod) / pulsePeriod;
      const arrowBob = Math.sin(now * 0.0085 + i * 1.3) * 3.2 * indScale;
      const breathScale = 1 + Math.sin(now * 0.005 + i) * 0.03;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.scale(popScale * breathScale, popScale * breathScale);
      // Expanding radar pulse ring
      ctx.save();
      ctx.strokeStyle = indCol;
      ctx.globalAlpha = (1 - rippleP) * 0.48;
      ctx.lineWidth = (2.4 - rippleP * 1.4) * indScale;
      ctx.beginPath();
      ctx.arc(0, 0, r + rippleP * 13 * indScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // Directional pointer arrow pointing directly toward the off-screen player (bobbing)
      ctx.save();
      ctx.rotate(ang);
      const tipDist = r + 12 * indScale + arrowBob;
      const baseDist = r + 2 * indScale + arrowBob * 0.65;
      const halfSpan = 7 * indScale;
      ctx.fillStyle = indCol;
      ctx.strokeStyle = "rgba(8, 11, 18, 0.94)";
      ctx.lineWidth = 2.2 * indScale;
      ctx.beginPath();
      ctx.moveTo(tipDist, 0);
      ctx.lineTo(baseDist, -halfSpan);
      ctx.lineTo(baseDist, halfSpan);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Badge circle background
      ctx.fillStyle = "rgba(11, 15, 26, 0.92)";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      // Character head portrait inside the circle
      if (typeof drawCharacterHeadPortrait === "function") {
        drawCharacterHeadPortrait(ctx, f, now, r - 2 * indScale);
      }
      // Subtle ring track + colored HP arc
      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 2.6 * indScale;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = indCol;
      ctx.lineWidth = 3 * indScale;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
      ctx.stroke();
      // Name + distance label positioned cleanly inward/below so it never clips off-screen
      const nearBottom = iy > vpBottom - padY - 28 * indScale;
      const nearLeft = !isOffTop && !isOffBottom && ix < vpLeft + padX + 26 * indScale;
      const nearRight = !isOffTop && !isOffBottom && ix > vpRight - padX - 26 * indScale;
      const shortName = isMeOff ? "SEN" : String(f.name || "Player").trim().slice(0, 10);
      const nameFont = `800 ${Math.round(9.5 * indScale)}px Orbitron`;
      const distFont = `700 ${Math.round(8.5 * indScale)}px Orbitron`;
      let lx = 0;
      let ly = r + 12 * indScale;
      let align = "center";
      if (nearLeft) {
        lx = r + 8 * indScale;
        ly = isMeOff ? 0 : -5 * indScale;
        align = "left";
      } else if (nearRight) {
        lx = -r - 8 * indScale;
        ly = isMeOff ? 0 : -5 * indScale;
        align = "right";
      } else if (nearBottom) {
        ly = isMeOff ? -r - 12 * indScale : -r - 22 * indScale;
      }
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.font = nameFont;
      ctx.lineWidth = 2.8 * indScale;
      ctx.strokeStyle = "rgba(8, 11, 18, 0.94)";
      ctx.strokeText(shortName, lx, ly);
      ctx.fillStyle = isMeOff ? "#fde047" : "#f8fafc";
      ctx.fillText(shortName, lx, ly);
      if (!isMeOff) {
        const dyDist = 11 * indScale;
        ctx.font = distFont;
        ctx.lineWidth = 2.6 * indScale;
        ctx.strokeStyle = "rgba(8, 11, 18, 0.94)";
        ctx.strokeText(`${distM}m`, lx, ly + dyDist);
        ctx.fillStyle = "#fca5a5";
        ctx.fillText(`${distM}m`, lx, ly + dyDist);
      }
      ctx.restore();
    }
    for (const seenId in _offIndSeen) {
      if (!_offIndActive.has(seenId)) delete _offIndSeen[seenId];
    }
  }
  if (window._isMenuDemo) {
    let demoFadeAlpha = 0;
    if (window._demoFadeOutAt && now >= window._demoFadeOutAt) {
      const k = Math.min(1, (now - window._demoFadeOutAt) / 550);
      demoFadeAlpha = 0.5 * (1 - Math.cos(Math.PI * k));
    } else if (window._demoFadeInAt) {
      const k = (now - window._demoFadeInAt) / 650;
      if (k >= 1) {
        window._demoFadeInAt = 0;
      } else {
        demoFadeAlpha = 0.5 * (1 + Math.cos(Math.PI * Math.max(0, k)));
      }
    }
    if (demoFadeAlpha > 0.005) {
      ctx.fillStyle = `rgba(5, 7, 14, ${demoFadeAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, uiW, uiH);
    }
    ctx.restore();
    requestAnimationFrame(draw);
    return;
  }
  const isTeamHud = !!(gameState.mode && gameState.mode.type === "team");
  const timerPillY = isTeamHud ? 82 : 54;
  if (gameState.suddenDeath > 0 && !fkBarP) {
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    const sdPulse = 0.72 + 0.28 * Math.sin(now * 0.01);
    const pillW = 166, pillH = 26;
    const px = -pillW / 2, py = timerPillY;
    ctx.fillStyle = "rgba(24, 8, 12, 0.86)";
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 13);
    ctx.fill();
    ctx.strokeStyle = `rgba(239, 68, 68, ${sdPulse.toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = "900 10.5px Orbitron";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fca5a5";
    ctx.fillText("SUDDEN DEATH", 0, py + pillH / 2 + 0.5);
    ctx.restore();
  } else if (gameState.mode && gameState.mode.type === "deathmatch" && gameState.dm && !fkBarP) {
    const dm = gameState.dm;
    const mins = Math.floor((dm.tl || 0) / 60);
    const secs = (dm.tl || 0) % 60;
    const tLabel = `${mins}:${secs < 10 ? "0" : ""}${secs}`;
    const sortedDm = [...(gameState.fighters || [])].filter((f) => f && !f.spec).sort((a, b) => (b.kills || 0) - (a.kills || 0));
    const lead = sortedDm[0];
    const leadTxt = lead ? `${String(lead.name || "PLAYER").slice(0, 10).toUpperCase()} · ${lead.kills || 0} KILLS` : `0 KILLS`;
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    const pillW = 290, pillH = 30;
    ctx.fillStyle = "rgba(10, 14, 26, 0.86)";
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, 16, pillW, pillH, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.font = "800 11px Orbitron";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = dm.tl <= 30 ? "#fbbf24" : "#7dd3fc";
    ctx.fillText(tLabel, -pillW / 2 + 14, 31.5);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(`#1 ${leadTxt}`, pillW / 2 - 14, 31.5);
    if (dm.ev && dm.evT > 0) {
      const evLabel = `${String(dm.ev).replace(/_/g, " ")} (${dm.evT}s)`;
      if (window._dmEvKey !== evLabel) {
        window._dmEvKey = evLabel;
        window._dmEvW = ctx.measureText(evLabel).width + 26;
      }
      const ew = window._dmEvW || 180;
      ctx.fillStyle = "rgba(30, 16, 48, 0.88)";
      ctx.beginPath();
      ctx.roundRect(-ew / 2, 52, ew, 24, 8);
      ctx.fill();
      ctx.strokeStyle = "rgba(192, 132, 252, 0.7)";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#e9d5ff";
      ctx.fillText(evLabel, 0, 64.5);
    }
    ctx.restore();
  } else if (typeof gameState.roundTimeLeft === "number" && gameState.roundTimeLeft > 0 && !fkBarP) {
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    const mins = Math.floor(gameState.roundTimeLeft / 60);
    const secs = gameState.roundTimeLeft % 60;
    const label = `${mins}:${secs < 10 ? "0" : ""}${secs}`;
    const isUrg = gameState.roundTimeLeft <= 10;
    const pillW = 86, pillH = 24;
    const px = -pillW / 2, py = timerPillY;
    ctx.fillStyle = "rgba(11, 15, 26, 0.82)";
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 12);
    ctx.fill();
    ctx.strokeStyle = isUrg ? "rgba(245, 158, 11, 0.85)" : "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.font = "800 11px Orbitron";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isUrg ? "#fbbf24" : "#e2e8f0";
    ctx.fillText(label, 0, py + pillH / 2 + 0.5);
    ctx.restore();
  }
  _specHitboxes = [];
  if (isSpecMode && activeSpecFighter && !fkBarP) {
    ctx.save();
    ctx.translate(uiW / 2, uiH);
    ctx.scale(hudScale, hudScale);
    const barW = 242, barH = 44;
    const bx = -barW / 2;
    const rcEl = window._hudRoomCodeEl || (window._hudRoomCodeEl = document.getElementById("hud-room-code"));
    const rcVis = rcEl && !rcEl.classList.contains("hidden");
    const by = -barH - (rcVis ? 78 : 22);
    ctx.fillStyle = "rgba(11, 15, 26, 0.88)";
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const addSpecHit = (lx, ly, lw, lh, action) => {
      _specHitboxes.push({
        x: uiW / 2 + lx * hudScale,
        y: uiH + ly * hudScale,
        w: lw * hudScale,
        h: lh * hudScale,
        action
      });
    };
    const prevBtn = { x: bx + 10, y: by + 9, w: 26, h: 26 };
    const nextBtn = { x: bx + 206, y: by + 9, w: 26, h: 26 };
    addSpecHit(prevBtn.x, prevBtn.y, prevBtn.w, prevBtn.h, () => cycleSpecTarget(-1));
    addSpecHit(nextBtn.x, nextBtn.y, nextBtn.w, nextBtn.h, () => cycleSpecTarget(1));
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(prevBtn.x, prevBtn.y, prevBtn.w, prevBtn.h, 6);
    ctx.roundRect(nextBtn.x, nextBtn.y, nextBtn.w, nextBtn.h, 6);
    ctx.fill();
    ctx.font = "800 11px Orbitron";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("\u25C0", prevBtn.x + 13, prevBtn.y + 13.5);
    ctx.fillText("\u25B6", nextBtn.x + 13, nextBtn.y + 13.5);
    ctx.font = "700 8.5px Orbitron";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("SPECTATING  [A/D]", bx + 121, by + 13);
    ctx.font = "800 12px Orbitron";
    ctx.fillStyle = activeSpecFighter.color || "#f8fafc";
    ctx.fillText(String(activeSpecFighter.name || "PLAYER").slice(0, 13), bx + 121, by + 29);
    ctx.restore();
  }
  const nextSpecAim = !!showSpecAim;
  if (window._specAimActive !== nextSpecAim) {
    window._specAimActive = nextSpecAim;
    _updateVirtualCrosshairPos();
  }
  let wantCanvasCursor = "";
  if (showSpecAim) {
    let overSpecBtn = false;
    for (let hi = 0; hi < _specHitboxes.length; hi++) {
      const hb = _specHitboxes[hi];
      if (mouseScreenX >= hb.x && mouseScreenX <= hb.x + hb.w && mouseScreenY >= hb.y && mouseScreenY <= hb.y + hb.h) {
        overSpecBtn = true;
        break;
      }
    }
    wantCanvasCursor = overSpecBtn ? "pointer" : "default";
  }
  if (window._lastCanvasCursor !== wantCanvasCursor) {
    window._lastCanvasCursor = wantCanvasCursor;
    canvas.style.cursor = wantCanvasCursor;
  }
  const ctrlHud = document.getElementById("hud-controls-card");
  if (ctrlHud) {
    const showCtrlHud = !!(lobby && lobby.classList.contains("hidden")) && !window._isMenuDemo;
    if (window._lastCtrlHudShown !== showCtrlHud) {
      window._lastCtrlHudShown = showCtrlHud;
      ctrlHud.classList.toggle("hidden", !showCtrlHud);
    }
  }
  const dmBar = document.getElementById("dm-action-bar");
  const dmCenter = document.getElementById("dm-respawn-center");
  const inDmLive = !!(lobby && lobby.classList.contains("hidden") && gameState.mode && gameState.mode.type === "deathmatch" && gameState.stageId !== "warmup_arena" && myPlayer && !myPlayer.spec);
  if (dmBar) {
    if (inDmLive && !myPlayer.isDead && myPlayer.dmUpgradeType) {
      const upg = myPlayer.dmUpgradeType;
      if (window._lastDmBarKey !== upg) {
        window._lastDmBarKey = upg;
        dmBar.className = "upgrade-ready";
        const upgLabel = upg === "juggernaut"
          ? "8 KILL STREAK! JUGGERNAUT READY"
          : upg === "rocket"
            ? "5 KILL STREAK! ROCKET UPGRADE READY"
            : "5 KILL STREAK! LASER UPGRADE READY";
        const btnLabel = upg === "juggernaut"
          ? "JUGGERNAUT + HAMMER [B]"
          : upg === "rocket"
            ? "EQUIP ROCKET [B]"
            : "EQUIP LASER [B]";
        dmBar.innerHTML = `<span>\u26A1 ${upgLabel}</span><button type="button" class="dm-act-btn gold" onclick="window.__ssSocket && window.__ssSocket.emit('claimDmUpgrade')">${btnLabel}</button>`;
      }
    } else if (window._lastDmBarKey !== "hidden") {
      window._lastDmBarKey = "hidden";
      dmBar.className = "hidden";
    }
  }
  if (dmCenter) {
    if (inDmLive && myPlayer.isDead) {
      const secVal = Math.max(0, myPlayer.dmRespawnSec || 0);
      const secStr = secVal.toFixed(1);
      if (window._lastDmCenterKey !== secStr) {
        window._lastDmCenterKey = secStr;
        dmCenter.classList.remove("hidden");
        const numEl = document.getElementById("dmRingNum");
        const fgEl = document.getElementById("dmRingFg");
        if (numEl) numEl.textContent = secStr;
        if (fgEl) {
          const ratio = Math.max(0, Math.min(1, secVal / 5.0));
          fgEl.style.strokeDashoffset = String((264 * (1 - ratio)).toFixed(1));
        }
      }
    } else if (window._lastDmCenterKey !== "hidden") {
      window._lastDmCenterKey = "hidden";
      dmCenter.classList.add("hidden");
    }
  }
  if (window._impactFlash && window._impactFlash > 0.01 && window.SS_EFFECTS !== "clean") {
    ctx.save();
    ctx.fillStyle = `rgba(255, 240, 200, ${window._impactFlash.toFixed(3)})`;
    ctx.fillRect(0, 0, uiW, uiH);
    ctx.restore();
    window._impactFlash *= 0.72;
    if (window._impactFlash < 0.01) window._impactFlash = 0;
  }
  if (gameState.stageTheme === "dark" || gameState.stageHazard === "lights_out") {
    renderLightingOverlay(ctx, dctx, darkCanvas, scale, offsetX, offsetY, effDpr, myPlayer, gameState.projectiles, explosions, gameState.fighters, frameNow, particles);
  }
  if (myPlayer && !myPlayer.isDead && !myPlayer.spec && myPlayer.health > 0) {
    const maxHp = myPlayer.maxHealth || 100;
    const hpRatio = myPlayer.health / maxHp;
    if (typeof window._prevMyHp === "number" && myPlayer.health < window._prevMyHp - 1) {
      const lostRatio = Math.min(1, (window._prevMyHp - myPlayer.health) / maxHp);
      window._dmgVigAlpha = Math.min(0.65, (window._dmgVigAlpha || 0) + 0.22 + lostRatio * 0.45);
    }
    window._prevMyHp = myPlayer.health;
    if (window._dmgVigAlpha > 0.005) {
      window._dmgVigAlpha *= Math.exp(-9 * dt);
    } else {
      window._dmgVigAlpha = 0;
    }
    let lowHpAlpha = 0;
    if (hpRatio <= 0.30) {
      const sev = Math.max(0, Math.min(1, (0.30 - hpRatio) / 0.30));
      // Smooth heartbeat double-pulse (subtle at 30%, stronger near 5%)
      const beatPhase = (now * 0.00145) % 1;
      const beat = beatPhase < 0.14 ? Math.sin(beatPhase / 0.14 * Math.PI) : (beatPhase > 0.22 && beatPhase < 0.36 ? Math.sin((beatPhase - 0.22) / 0.14 * Math.PI) * 0.65 : 0);
      lowHpAlpha = (0.22 + sev * 0.38) + beat * (0.14 + sev * 0.20);
    }
    const isHotPotatoMe = !!(gameState.hotPotato && gameState.hotPotato.id === myId);
    let hotPotatoAlpha = 0;
    if (isHotPotatoMe) {
      const secs = Math.max(0, gameState.hotPotato.t || 0);
      const speed = secs <= 2 ? 0.022 : secs <= 4 ? 0.014 : 0.008;
      const base = secs <= 2 ? 0.42 : secs <= 4 ? 0.28 : 0.16;
      hotPotatoAlpha = base + (0.5 + 0.5 * Math.sin(now * speed)) * (secs <= 2 ? 0.34 : 0.20);
    }
    const hudSpanW = hudRight - hudLeft;
    const hudSpanH = hudBottom - hudTop;

    // Edge-only 1D fade strips (only touches ~12% of screen pixels instead of 100% full-screen fill-rate!)
    if (!window._edgeStrips) {
      const makeStripSet = (r, g, b) => {
        const mk = (horiz) => {
          const c = document.createElement("canvas");
          c.width = horiz ? 1 : 64;
          c.height = horiz ? 64 : 1;
          const sg = c.getContext("2d");
          const lg = horiz ? sg.createLinearGradient(0, 0, 0, 64) : sg.createLinearGradient(0, 0, 64, 0);
          lg.addColorStop(0, `rgba(${r},${g},${b},0.82)`);
          lg.addColorStop(0.35, `rgba(${r},${g},${b},0.34)`);
          lg.addColorStop(1, `rgba(${r},${g},${b},0)`);
          sg.fillStyle = lg;
          sg.fillRect(0, 0, c.width, c.height);
          return c;
        };
        const hC = mk(true), vC = mk(false);
        const s = { h: hC, v: vC };
        if (typeof createImageBitmap === "function") {
          createImageBitmap(hC).then((bmp) => { s.h = bmp; }).catch(() => {});
          createImageBitmap(vC).then((bmp) => { s.v = bmp; }).catch(() => {});
        }
        return s;
      };
      window._edgeStrips = {
        red: makeStripSet(200, 28, 34),
        purple: makeStripSet(147, 51, 234),
        ice: makeStripSet(56, 189, 248)
      };
    }
    const drawEdgeGlow = (stripSet, alpha, depthPx) => {
      if (!stripSet || alpha <= 0.01) return;
      const d = Math.round(depthPx * hudScale);
      ctx.save();
      ctx.globalAlpha = alpha;
      // Top edge
      ctx.drawImage(stripSet.h, hudLeft, hudTop, hudSpanW, d);
      // Bottom edge (flipped Y)
      ctx.save();
      ctx.translate(hudLeft, hudBottom);
      ctx.scale(1, -1);
      ctx.drawImage(stripSet.h, 0, 0, hudSpanW, d);
      ctx.restore();
      // Left edge
      ctx.drawImage(stripSet.v, hudLeft, hudTop, d, hudSpanH);
      // Right edge (flipped X)
      ctx.save();
      ctx.translate(hudRight, hudTop);
      ctx.scale(-1, 1);
      ctx.drawImage(stripSet.v, 0, 0, d, hudSpanH);
      ctx.restore();
      ctx.restore();
    };

    const vigAlpha = Math.min(0.85, Math.max(lowHpAlpha, window._dmgVigAlpha || 0, hotPotatoAlpha));
    if (vigAlpha > 0.01) {
      drawEdgeGlow(window._edgeStrips.red, vigAlpha, 58);
    }

    // Crisp pixel-art frost corners + edge glow when frozen (zero full-screen overdraw, zero blur!)
    const isFrozen = !!myPlayer.ice;
    window._frostVigAlpha = isFrozen
      ? (window._frostVigAlpha || 0) + (1 - (window._frostVigAlpha || 0)) * (1 - Math.exp(-14 * dt))
      : (window._frostVigAlpha || 0) * Math.exp(-6 * dt);
    if (window._frostVigAlpha > 0.01) {
      if (!window._frostCornerBmp) {
        // Crisp 48x48 pixel-art ice crystal & icicle corner tile (rendered at 3x with imageSmoothingEnabled=false)
        const fc = document.createElement("canvas");
        fc.width = 48;
        fc.height = 48;
        const fg = fc.getContext("2d");
        const px = (x, y, w, h, c) => { fg.fillStyle = c; fg.fillRect(x, y, w, h); };
        // Outer frosty ice rim along top & left
        px(0, 0, 48, 3, "#e0f2fe");
        px(0, 3, 40, 3, "#7dd3fc");
        px(0, 6, 26, 3, "#38bdf8");
        px(0, 0, 3, 48, "#e0f2fe");
        px(3, 0, 3, 40, "#7dd3fc");
        px(6, 0, 3, 26, "#38bdf8");
        // Stepped diagonal pixel crystal cluster in the corner
        px(6, 6, 10, 10, "rgba(186, 230, 253, 0.85)");
        px(9, 9, 9, 9, "rgba(56, 189, 248, 0.65)");
        px(15, 12, 6, 6, "rgba(186, 230, 253, 0.55)");
        px(12, 15, 6, 6, "rgba(125, 211, 252, 0.50)");
        px(18, 18, 4, 4, "rgba(224, 242, 254, 0.45)");
        // Hanging pixel icicles along top edge
        const icicles = [[10, 14], [17, 10], [24, 15], [32, 9], [39, 11]];
        for (const [ix, ilen] of icicles) {
          px(ix, 3, 3, Math.floor(ilen * 0.55), "#bae6fd");
          px(ix + 1, 3, 1, ilen, "#f0f9ff");
          px(ix, 3 + Math.floor(ilen * 0.55), 2, Math.ceil(ilen * 0.3), "#38bdf8");
        }
        // Horizontal crystal spikes along left edge
        const spikes = [[10, 14], [18, 10], [26, 15], [34, 9], [40, 11]];
        for (const [iy, slen] of spikes) {
          px(3, iy, Math.floor(slen * 0.55), 3, "#bae6fd");
          px(3, iy + 1, slen, 1, "#f0f9ff");
          px(3 + Math.floor(slen * 0.55), iy, Math.ceil(slen * 0.3), 2, "#38bdf8");
        }
        // Crisp white specular pixel glints
        px(2, 2, 4, 4, "#ffffff");
        px(8, 7, 2, 2, "#ffffff");
        px(14, 13, 2, 2, "#ffffff");
        const entry = { img: fc };
        window._frostCornerBmp = entry;
        if (typeof createImageBitmap === "function") {
          createImageBitmap(fc).then((b) => { entry.img = b; }).catch(() => {});
        }
      }
      const fa = Math.min(0.92, window._frostVigAlpha);
      drawEdgeGlow(window._edgeStrips.ice, fa * 0.55, 44);
      const cSz = Math.round(144 * hudScale);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = fa;
      const fImg = window._frostCornerBmp.img;
      // Top-left
      ctx.drawImage(fImg, hudLeft, hudTop, cSz, cSz);
      // Top-right
      ctx.save(); ctx.translate(hudRight, hudTop); ctx.scale(-1, 1); ctx.drawImage(fImg, 0, 0, cSz, cSz); ctx.restore();
      // Bottom-left
      ctx.save(); ctx.translate(hudLeft, hudBottom); ctx.scale(1, -1); ctx.drawImage(fImg, 0, 0, cSz, cSz); ctx.restore();
      // Bottom-right
      ctx.save(); ctx.translate(hudRight, hudBottom); ctx.scale(-1, -1); ctx.drawImage(fImg, 0, 0, cSz, cSz); ctx.restore();
      ctx.restore();
    }

    // Confusion (inverted controls) edge-only purple pulse (8x less GPU fill-rate!)
    const isConfused = !!myPlayer.confusion;
    window._confVigAlpha = isConfused
      ? (window._confVigAlpha || 0) + (1 - (window._confVigAlpha || 0)) * (1 - Math.exp(-10 * dt))
      : (window._confVigAlpha || 0) * Math.exp(-7 * dt);
    if (window._confVigAlpha > 0.01) {
      drawEdgeGlow(window._edgeStrips.purple, Math.min(0.82, window._confVigAlpha * (0.55 + Math.sin(now * 0.011) * 0.22)), 50);
    }
  } else {
    window._prevMyHp = void 0;
    window._dmgVigAlpha = 0;
    window._frostVigAlpha = 0;
    window._confVigAlpha = 0;
  }
  if (_mapBanner.life > 0) {
    _mapBanner.life = 0;
  }
  if (gameState.windDir) {
    window._windLastDir = gameState.windDir;
    window._windVisAlpha = (window._windVisAlpha || 0) + (1 - (window._windVisAlpha || 0)) * (1 - Math.exp(-6 * dt));
  } else if (window._windVisAlpha > 0.005) {
    window._windVisAlpha *= Math.exp(-5 * dt);
  } else {
    window._windVisAlpha = 0;
  }
  if (window._windVisAlpha > 0.01) {
    const dir = gameState.windDir || window._windLastDir || 1;
    const wAlpha = window._windVisAlpha;
    const wSec = now * 0.001;
    const spanX = uiW + 420;
    ctx.save();

    // Layer 1: Crisp tapered directional gale streaks (sharp leading edge, needle tail — no squiggly threads!)
    ctx.fillStyle = "#e0f2fe";
    ctx.globalAlpha = wAlpha * 0.26;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const spd = 1250 + (i % 4) * 260;
      const wx = ((wSec * spd * dir + i * 269) % spanX + spanX) % spanX - 210;
      const wy = ((i * 73 + Math.floor(wSec * 0.3 + i) * 19) % uiH + uiH) % uiH;
      const len = (115 + (i % 4) * 48) * dir;
      const tilt = 4 + (i % 3) * 2;
      const halfH = i % 3 === 0 ? 2.1 : 1.3;
      // Tapered aerodynamic needle streak (thick head -> razor tail)
      ctx.moveTo(wx + len, wy + tilt);
      ctx.lineTo(wx + len * 0.84, wy + tilt * 0.84 - halfH);
      ctx.lineTo(wx, wy);
      ctx.lineTo(wx + len * 0.84, wy + tilt * 0.84 + halfH);
      ctx.closePath();
    }
    ctx.fill();

    // Layer 2: Fast near-field wind gusts (wider, slightly brighter tapered streaks)
    ctx.fillStyle = "#f0f9ff";
    ctx.globalAlpha = wAlpha * 0.38;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const spd = 1850 + (i % 3) * 320;
      const wx = ((wSec * spd * dir + i * 383) % spanX + spanX) % spanX - 210;
      const wy = ((i * 131 + 42) % uiH + uiH) % uiH;
      const len = (170 + (i % 3) * 55) * dir;
      const tilt = 6 + (i % 2) * 3;
      ctx.moveTo(wx + len, wy + tilt);
      ctx.lineTo(wx + len * 0.88, wy + tilt * 0.88 - 2.6);
      ctx.lineTo(wx, wy);
      ctx.lineTo(wx + len * 0.88, wy + tilt * 0.88 + 2.6);
      ctx.closePath();
    }
    ctx.fill();

    // Layer 3: Windblown dust & small tumbling canyon grit flecks
    ctx.fillStyle = "#cbd5e1";
    ctx.globalAlpha = wAlpha * 0.48;
    for (let i = 0; i < 20; i++) {
      const spd = 950 + (i % 5) * 210;
      const px = ((wSec * spd * dir + i * 197) % spanX + spanX) % spanX - 210;
      const py = ((i * 67 + Math.sin(wSec * 4.2 + i * 2.1) * 14) % uiH + uiH) % uiH;
      const sz = i % 3 === 0 ? 3.5 : 2.2;
      ctx.fillRect(px, py, sz * 1.8, sz * 0.85);
    }

    if (gameState.windDir) {
      ctx.globalAlpha = wAlpha;
      ctx.translate(uiW / 2, 0);
      ctx.scale(hudScale, hudScale);
      const wTxt = dir > 0 ? ">>> GALE FORCE WIND (CROUCH TO ANCHOR) >>>" : "<<< GALE FORCE WIND (CROUCH TO ANCHOR) <<<";
      ctx.font = "800 12px Orbitron";
      const wtw = ctx.measureText(wTxt).width + 26;
      ctx.fillStyle = "rgba(10, 16, 28, 0.78)";
      ctx.beginPath();
      ctx.roundRect(-wtw * 0.5, 92, wtw, 24, 12);
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.52)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText(wTxt, 0, 108);
    }
    ctx.restore();
  }
  if (window._lightningFlash > 0.01) {
    ctx.fillStyle = `rgba(224, 242, 254, ${window._lightningFlash.toFixed(3)})`;
    ctx.fillRect(0, 0, uiW, uiH);
    window._lightningFlash *= 0.82;
  }
  if (window._glitchFlash > 0) {
    window._glitchFlash--;
    ctx.fillStyle = "rgba(192, 132, 252, 0.16)";
    for (let gy = 0; gy < uiH; gy += 28) {
      if ((gy + window._glitchFlash * 13) % 56 < 12) {
        ctx.fillRect(0, gy, uiW, 8);
      }
    }
  }
  if (myPlayer && myPlayer.confusion && !myPlayer.isDead) {
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    ctx.font = "800 13px Orbitron";
    ctx.textAlign = "center";
    ctx.fillStyle = "#c084fc";
    ctx.fillText("<< CONTROLS INVERTED >>", 0, 128);
    ctx.restore();
  }
  if (gameState.hotPotato && gameState.hotPotato.id) {
    const isMeBomb = gameState.hotPotato.id === myId;
    const secs = Math.max(0, gameState.hotPotato.t || 0);
    const hpLabel = isMeBomb ? `BOMB! TOUCH SOMEONE TO PASS IT! (${secs}s)` : `HOT POTATO - RUN FROM THE BOMB CARRIER! (${secs}s)`;
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    ctx.font = "800 13px Orbitron";
    if (window._hpLblKey !== hpLabel) {
      window._hpLblKey = hpLabel;
      window._hpLblW = ctx.measureText(hpLabel).width + 28;
    }
    const tw = window._hpLblW || 340;
    ctx.fillStyle = isMeBomb ? "rgba(220, 38, 38, 0.88)" : "rgba(15, 17, 26, 0.85)";
    ctx.beginPath();
    ctx.roundRect(-tw / 2, 56, tw, 28, 8);
    ctx.fill();
    ctx.strokeStyle = isMeBomb ? "#fef08a" : "rgba(248, 113, 113, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = isMeBomb ? "#ffffff" : "#fca5a5";
    ctx.textAlign = "center";
    ctx.fillText(hpLabel, 0, 75);
    ctx.restore();
  }
  if (_mutatorToast.life > 0) {
    _mutatorToast.life--;
    const al = Math.min(1, _mutatorToast.life / 24);
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    ctx.globalAlpha = al;
    ctx.font = "900 26px Orbitron";
    ctx.textAlign = "center";
    ctx.fillStyle = "#0b0d14";
    ctx.fillText(_mutatorToast.text, 2, 156);
    ctx.fillStyle = _mutatorToast.col || "#fbbf24";
    ctx.fillText(_mutatorToast.text, 0, 154);
    ctx.restore();
  }
  if (_multiKillToast.life > 0) {
    _multiKillToast.life--;
    const al = Math.min(1, _multiKillToast.life / 22);
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    ctx.globalAlpha = al;
    ctx.font = "900 30px Orbitron";
    ctx.textAlign = "center";
    ctx.fillStyle = "#0b0d14";
    ctx.fillText(_multiKillToast.text, 2, 118);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(_multiKillToast.text, 0, 116);
    ctx.restore();
  }
  if (myPlayer && myPlayer.spec && !(gameState.mode && gameState.mode.type === "team" && !myPlayer.team)) {
    ctx.fillStyle = "rgba(54, 57, 63, 0.7)";
    ctx.fillRect(0, 0, uiW, uiH);
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    ctx.fillStyle = "#dcddde";
    ctx.font = "bold 36px Orbitron";
    ctx.textAlign = "center";
    ctx.fillText("MATCH IN PROGRESS", 0, 100);
    ctx.font = "16px Inter";
    ctx.fillText("You are spectating. You will spawn in the next round.", 0, 130);
    ctx.restore();
  } else if (gameState.stageId === "warmup_arena" || (gameState.mode && gameState.mode.type === "training")) {
  } else if (gameState.fighters.length < 2) {
    ctx.fillStyle = "rgba(54, 57, 63, 0.5)";
    ctx.fillRect(0, 0, uiW, uiH);
    ctx.save();
    ctx.translate(uiW / 2, 0);
    ctx.scale(hudScale, hudScale);
    ctx.fillStyle = "#dcddde";
    ctx.font = "bold 36px Orbitron";
    ctx.textAlign = "center";
    ctx.fillText("WAITING FOR PLAYERS...", 0, 100);
    ctx.font = "16px Inter";
    ctx.fillText("Need at least 2 players to start the match.", 0, 130);
    ctx.restore();
  } else if (gameState.paused) {
    ctx.fillStyle = "rgba(8, 12, 22, 0.58)";
    ctx.fillRect(0, 0, uiW, uiH);
    ctx.save();
    ctx.translate(uiW / 2, uiH / 2);
    ctx.scale(hudScale, hudScale);
    ctx.fillStyle = "#fde047";
    ctx.font = "900 44px Orbitron";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PAUSED", 0, -10);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 14px Inter";
    ctx.fillText("Waiting for host to /unpause", 0, 26);
    ctx.restore();
  } else if (gameState.countdown > 0) {
    ctx.fillStyle = "rgba(8, 12, 22, 0.68)";
    ctx.fillRect(0, 0, uiW, uiH);
    ctx.save();
    ctx.translate(uiW / 2, uiH / 2);
    ctx.scale(hudScale, hudScale);
    const stageLabel = String(gameState.stageName || gameState.stageId || "ARENA").replace(/_/g, " ").toUpperCase();
    let ruleHint = "Last fighter standing wins — grab weapons & survive!";
    if (gameState.mode && gameState.mode.type === "deathmatch") {
      ruleHint = "Timed respawn chaos — press [B] to pick your weapon!";
    } else if (gameState.mode && gameState.mode.type === "team") {
      ruleHint = "Eliminate the enemy team to score a round!";
    } else if (gameState.stageMutator === "one_hp") {
      ruleHint = "1 HP Sudden Death — every single hit is fatal!";
    } else if (gameState.stageMutator === "spleef") {
      ruleHint = "Break the floor under enemies to drop them!";
    } else if (gameState.stageMutator === "dont_jump") {
      ruleHint = "Jumping damages you — stay on the ground!";
    } else if (gameState.stageMutator === "hot_potato") {
      ruleHint = "Touch another player to pass the bomb before it explodes!";
    } else if (gameState.stageMutator === "black_hole") {
      ruleHint = "A black hole pulls everyone toward the center!";
    } else if (gameState.stageMutator === "gravity_pulse") {
      ruleHint = "Gravity shifts periodically — watch your jumps!";
    } else if (gameState.stageMutator === "wind") {
      ruleHint = "Strong wind — hold S to anchor yourself!";
    } else if (gameState.stageMutator === "crate_rain") {
      ruleHint = "Crates rain from above — loot fast & watch your head!";
    } else if (gameState.stageMutator === "weapon_roulette") {
      ruleHint = "Everyone's weapon randomly swaps during the round!";
    } else if (gameState.stageMutator === "kings_crown") {
      ruleHint = "Claim the King's Crown to regenerate health!";
    } else if (gameState.stageHazard === "lava") {
      ruleHint = "Lava rises from below — climb to survive!";
    } else if (gameState.stageHazard === "poison_rise") {
      ruleHint = "Toxic acid is rising — stay on high ground!";
    } else if (gameState.stageHazard === "saws") {
      ruleHint = "Saw walls are closing in — avoid the edges!";
    } else if (gameState.stageHazard === "lights_out" || gameState.stageTheme === "dark") {
      ruleHint = "Low visibility arena — watch muzzle flashes & footsteps!";
    } else if (gameState.stageDefaultWeapon && gameState.stageDefaultWeapon !== "none") {
      ruleHint = `Everyone starts with: ${String(gameState.stageDefaultWeapon).replace(/_/g, " ").toUpperCase()}`;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Boxless, sleek glowing arcade typography
    ctx.shadowColor = "rgba(250, 204, 21, 0.5)";
    ctx.shadowBlur = 18;
    ctx.font = "900 30px Orbitron";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(6, 10, 20, 0.92)";
    ctx.strokeText(stageLabel, 0, -142);
    ctx.fillStyle = "#fde047";
    ctx.fillText(stageLabel, 0, -142);

    // Subtle glowing horizontal accent line
    ctx.shadowColor = "rgba(56, 189, 248, 0.7)";
    ctx.shadowBlur = 10;
    const lineGrad = ctx.createLinearGradient(-150, 0, 150, 0);
    lineGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
    lineGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.85)");
    lineGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = lineGrad;
    ctx.fillRect(-150, -120, 300, 2);

    ctx.shadowColor = "rgba(0, 0, 0, 0.95)";
    ctx.shadowBlur = 8;
    ctx.font = "600 15px Inter";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgba(6, 10, 20, 0.95)";
    ctx.strokeText(ruleHint, 0, -96);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(ruleHint, 0, -96);

    ctx.shadowColor = "rgba(56, 189, 248, 0.45)";
    ctx.shadowBlur = 24;
    ctx.font = "900 124px Orbitron";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(6, 10, 20, 0.92)";
    ctx.strokeText(gameState.countdown, 0, 26);
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(gameState.countdown, 0, 26);
    ctx.restore();
  }
  const warmupHud = document.getElementById("ffa-warmup-hud");
  if (warmupHud) {
    const isWarmupNow = !!(gameContainer && !gameContainer.classList.contains("hidden") && gameState.stageId === "warmup_arena");
    const realCount = isWarmupNow ? gameState.fighters.filter((f) => f && f.id !== "warmup_dummy").length : 0;
    const maxP = window._roomMaxPlayers || 8;
    const isHostNow = !!(window.__ssSocket && window.__ssSocket._role === "host");
    const botCnt = window._roomBotCount || 0;
    const wKey = isWarmupNow ? `1_${realCount}_${maxP}_${isHostNow ? 1 : 0}_${botCnt}` : "0";
    if (wKey !== window._lastWarmupHudKey) {
      window._lastWarmupHudKey = wKey;
      warmupHud.classList.toggle("hidden", !isWarmupNow);
      const rcEl = window._hudRoomCodeEl || (window._hudRoomCodeEl = document.getElementById("hud-room-code"));
      if (rcEl) rcEl.classList.toggle("hidden", !(isWarmupNow && !!window.__ssRoomCode));
      if (isWarmupNow) {
        const stEl = document.getElementById("ffa-warmup-status");
        const btnEl = document.getElementById("ffa-warmup-start-btn");
        const dotEl = warmupHud.querySelector(".warmup-live-dot");
        if (dotEl) dotEl.classList.toggle("ready", realCount >= 2);
        if (stEl) {
          stEl.textContent = isHostNow
            ? `${realCount}/${maxP} PLAYERS \u00B7 ${realCount >= 2 ? "READY TO START" : "ADD BOTS OR INVITE"}`
            : `${realCount}/${maxP} PLAYERS \u00B7 WAITING FOR HOST`;
        }
        if (btnEl) {
          btnEl.style.display = isHostNow ? "inline-block" : "none";
          btnEl.disabled = realCount < 2;
          btnEl.textContent = "START MATCH";
          if (!btnEl._boundStart) {
            btnEl._boundStart = true;
            btnEl.onclick = () => socket.emit("startGame");
          }
        }
      }
    }
  }
  const botCtrlEl = document.getElementById("ffa-bot-controls");
  const botSepEl = document.getElementById("ffa-bot-sep");
  if (botCtrlEl) {
    const isWarmupHostFfa = !!(gameContainer && !gameContainer.classList.contains("hidden") && gameState.stageId === "warmup_arena" && window.__ssSocket && window.__ssSocket._role === "host");
    const curBots = window._roomBotCount || 0;
    const dockBotKey = `${isWarmupHostFfa ? 1 : 0}_${curBots}`;
    if (dockBotKey !== window._lastDockBotKey) {
      window._lastDockBotKey = dockBotKey;
      botCtrlEl.classList.toggle("hidden", !isWarmupHostFfa);
      if (botSepEl) botSepEl.classList.toggle("hidden", !isWarmupHostFfa);
      const cntEl = document.getElementById("ffa-bot-count");
      if (cntEl) cntEl.textContent = String(curBots);
      const remEl = document.getElementById("ffa-remove-bot-btn");
      if (remEl) remEl.style.opacity = curBots > 0 ? "1" : "0.45";
    }
  }
  if (performance.now() - lastLbUpdate > 1e3) {
    lbCache = [];
    for (let i = 0; i < gameState.fighters.length; i++) lbCache.push(gameState.fighters[i]);
    lbCache.sort((a, b) => b.kills - a.kills);
    lastLbUpdate = performance.now();
  }
  const isTeamLb = !!(gameState.mode && gameState.mode.type === "team");
  const lbPadding = 14;
  const lbRowH = 26;
  const redList = isTeamLb ? lbCache.filter((f) => f && f.team === "red").slice(0, 5) : [];
  const blueList = isTeamLb ? lbCache.filter((f) => f && f.team === "blue").slice(0, 5) : [];
  const maxItems = Math.min(lbCache.length, 10);
  ctx.save();
  ctx.translate(hudRight, hudTop);
  ctx.scale(hudScale, hudScale);
  const lbY = lbPadding;
  if (killFeed.length > 0) {
    ctx.font = "700 13px Inter";
    ctx.textAlign = "right";
    const kfStartY = lbY + 46;
    for (let i = killFeed.length - 1; i >= 0; i--) {
      const kf = killFeed[i];
      kf.life--;
      if (kf.life <= 0) {
        killFeed.splice(i, 1);
        continue;
      }
      const al = Math.min(1, kf.life / 35);
      const fy = kfStartY + i * 30;
      const tw = ctx.measureText(kf.text).width + 22;
      const fx = -lbPadding - tw;
      ctx.globalAlpha = al;
      ctx.fillStyle = kf.isMine ? "rgba(88, 101, 242, 0.42)" : "rgba(15, 17, 26, 0.84)";
      ctx.beginPath();
      ctx.roundRect(fx, fy, tw, 25, 6);
      ctx.fill();
      ctx.strokeStyle = kf.isMine ? "rgba(129, 140, 248, 0.55)" : "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = kf.isMine ? "#e0e7ff" : "#f1f5f9";
      ctx.fillText(kf.text, -lbPadding - 11, fy + 17);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (_tabScoreboardOpen && lobby && lobby.classList.contains("hidden")) {
    ctx.save();
    ctx.translate(uiW / 2, uiH / 2);
    ctx.scale(hudScale, hudScale);
    if (isTeamLb) {
      const colW = 290;
      const gap = 18;
      const panelW = colW * 2 + gap + 36;
      const rowCnt = Math.max(1, redList.length, blueList.length);
      const headerH = 48;
      const secH = 30;
      const rowH = 30;
      const panelH = headerH + secH + rowCnt * rowH + 22;
      const px = -panelW / 2;
      const py = -panelH / 2;
      ctx.fillStyle = "#0b0f1a";
      ctx.beginPath();
      ctx.roundRect(px, py, panelW, panelH, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 13px Orbitron";
      ctx.textAlign = "center";
      ctx.fillText("SCOREBOARD", 0, py + 28);
      const drawCol = (cx, label, list, accent, tint) => {
        const sy = py + headerH;
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.roundRect(cx, sy, colW, secH - 4, 6);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.fillRect(cx, sy + 4, 3, secH - 12);
        ctx.font = "800 11px Orbitron";
        ctx.textAlign = "left";
        ctx.fillText(label, cx + 12, sy + 17);
        ctx.font = "700 10px Orbitron";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
        ctx.fillText("K", cx + colW - 56, sy + 17);
        ctx.fillText("D", cx + colW - 22, sy + 17);
        for (let i = 0; i < list.length; i++) {
          const f = list[i];
          const ry = sy + secH + i * rowH;
          const isMe = f.id === myId;
          if (isMe) {
            ctx.fillStyle = f.team === "red" ? "rgba(239, 68, 68, 0.22)" : "rgba(59, 130, 246, 0.24)";
            ctx.beginPath();
            ctx.roundRect(cx, ry, colW, rowH - 4, 6);
            ctx.fill();
          } else {
            ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
            ctx.beginPath();
            ctx.roundRect(cx, ry, colW, rowH - 4, 6);
            ctx.fill();
          }
          ctx.globalAlpha = f.isDead || f.spec ? 0.52 : 1;
          ctx.textAlign = "left";
          ctx.font = isMe ? "700 13px Inter" : "500 13px Inter";
          ctx.fillStyle = isMe ? "#ffffff" : "rgba(226, 232, 240, 0.94)";
          let suffix = "";
          if (f.spec) suffix = " (S)";
          else if (f.isDead) suffix = " \u2715";
          else if (f.jg) suffix = " [B]";
          ctx.fillText(String(f.name || "Player").slice(0, 16) + suffix, cx + 10, ry + 17);
          ctx.textAlign = "center";
          ctx.font = "700 12.5px Orbitron";
          ctx.fillStyle = "#f1f5f9";
          ctx.fillText(String(f.kills || 0), cx + colW - 56, ry + 17);
          ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
          ctx.fillText(String(f.deaths || 0), cx + colW - 22, ry + 17);
          ctx.globalAlpha = 1;
        }
      };
      drawCol(px + 18, "RED TEAM", redList, "#f87171", "rgba(239, 68, 68, 0.16)");
      drawCol(px + 18 + colW + gap, "BLUE TEAM", blueList, "#60a5fa", "rgba(59, 130, 246, 0.16)");
    } else {
      const panelW = 360;
      const rowCnt = Math.max(1, maxItems);
      const headerH = 48;
      const secH = 26;
      const rowH = 28;
      const panelH = headerH + secH + rowCnt * rowH + 20;
      const px = -panelW / 2;
      const py = -panelH / 2;
      ctx.fillStyle = "#0b0f1a";
      ctx.beginPath();
      ctx.roundRect(px, py, panelW, panelH, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 13px Orbitron";
      ctx.textAlign = "center";
      ctx.fillText("SCOREBOARD", 0, py + 28);
      const sy = py + headerH;
      ctx.font = "800 10px Orbitron";
      ctx.fillStyle = "rgba(148, 163, 184, 0.9)";
      ctx.textAlign = "left";
      ctx.fillText("PLAYER", px + 22, sy + 14);
      ctx.textAlign = "center";
      ctx.fillText("K", px + panelW - 76, sy + 14);
      ctx.fillText("D", px + panelW - 36, sy + 14);
      for (let i = 0; i < maxItems; i++) {
        const f = lbCache[i];
        if (!f) continue;
        const ry = sy + secH + i * rowH;
        const isMe = f.id === myId;
        ctx.fillStyle = isMe ? "rgba(88, 101, 242, 0.25)" : "rgba(255, 255, 255, 0.03)";
        ctx.beginPath();
        ctx.roundRect(px + 14, ry, panelW - 28, rowH - 4, 6);
        ctx.fill();
        ctx.globalAlpha = f.isDead || f.spec ? 0.52 : 1;
        ctx.textAlign = "left";
        ctx.font = isMe ? "700 13px Inter" : "500 13px Inter";
        ctx.fillStyle = isMe ? "#ffffff" : "rgba(226, 232, 240, 0.94)";
        let suffix = "";
        if (f.spec) suffix = " (S)";
        else if (f.isDead) suffix = " \u2715";
        else if (f.jg) suffix = " [B]";
        ctx.fillText(String(f.name || "Player").slice(0, 18) + suffix, px + 24, ry + 16);
        ctx.textAlign = "center";
        ctx.font = "700 12.5px Orbitron";
        ctx.fillStyle = "#f1f5f9";
        ctx.fillText(String(f.kills || 0), px + panelW - 76, ry + 16);
        ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
        ctx.fillText(String(f.deaths || 0), px + panelW - 36, ry + 16);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }
  if (performance.now() - lastPingUIDraw > 500) {
    displayPing = Math.round(ping);
    lastPingUIDraw = performance.now();
  }
  if (_profOn && window.SSPerf) {
    window.SSPerf.recordFrame(_p0, _pBg0, _pBg1, _pChar0, _pPart0, _pPart1, _pHud0, performance.now());
  }
  frameCount++;
  const _fpsElapsed = performance.now() - lastFpsUpdate;
  if (_fpsElapsed >= 1e3) {
    fps = Math.round(frameCount * 1e3 / _fpsElapsed);
    if (window.SSPerf && lobby && lobby.classList.contains("hidden") && !window._isMenuDemo) {
      window.SSPerf.flushSecond(
        fps,
        gameState.stageId,
        gameState.fighters ? gameState.fighters.length : 0,
        particles.length,
        gameState.projectiles ? gameState.projectiles.length : 0
      );
    }
    frameCount = 0;
    lastFpsUpdate = performance.now();
    const inGameNow = lobby && lobby.classList.contains("hidden");
    const hasManualQ = !!localStorage.getItem("ss_quality");
    const nowPerf = performance.now();
    const isTabActive = !document.hidden && document.hasFocus() && nowPerf - _lastTabResumeAt > 3e3;
    if (inGameNow && isTabActive && !hasManualQ && window.SS_FPS_LIMIT !== 30 && fps > 4 && nowPerf >= _autoQCooldownUntil) {
      if (fps < 42) {
        _lowFpsStreak++;
        _highFpsStreak = 0;
        if (_lowFpsStreak >= 4) {
          if (window.SS_QUALITY === "high" && typeof window.setGameQuality === "function") {
            window.setGameQuality("medium", true);
            _lowFpsStreak = 0;
            _autoQCooldownUntil = nowPerf + 12e3;
            _mutatorToast = { text: "AUTO QUALITY  \u2022  MEDIUM", col: "#38bdf8", life: 150, maxLife: 150 };
          } else if (window.SS_QUALITY === "medium" && fps < 32 && typeof window.setGameQuality === "function") {
            window.setGameQuality("low", true);
            _lowFpsStreak = 0;
            _autoQCooldownUntil = nowPerf + 12e3;
            _mutatorToast = { text: "AUTO QUALITY  \u2022  LOW", col: "#38bdf8", life: 150, maxLife: 150 };
          }
        }
      } else if (fps >= 56 && window.SS_QUALITY !== "high") {
        _highFpsStreak++;
        _lowFpsStreak = 0;
        if (_highFpsStreak >= 8 && typeof window.setGameQuality === "function") {
          const nextQ = window.SS_QUALITY === "low" ? "medium" : "high";
          window.setGameQuality(nextQ, true);
          _highFpsStreak = 0;
          _autoQCooldownUntil = nowPerf + 15e3;
          _mutatorToast = { text: `AUTO QUALITY  \u2022  ${nextQ.toUpperCase()}`, col: "#4ade80", life: 150, maxLife: 150 };
        }
      } else {
        _lowFpsStreak = 0;
        _highFpsStreak = 0;
      }
    } else {
      _lowFpsStreak = 0;
      _highFpsStreak = 0;
    }
  }
  const perfHud = document.getElementById("hud-perf-stats");
  if (perfHud) {
    const showPerf = !!(lobby && lobby.classList.contains("hidden")) && !window._isMenuDemo;
    if (window._lastPerfHudShown !== showPerf) {
      window._lastPerfHudShown = showPerf;
      perfHud.classList.toggle("hidden", !showPerf);
    }
    if (showPerf) {
      const pingKey = `${displayPing}_${displayPing > 100 ? 1 : 0}`;
      if (window._lastPingDomKey !== pingKey) {
        window._lastPingDomKey = pingKey;
        const pEl = document.getElementById("hud-ping-val");
        if (pEl) {
          pEl.textContent = `PING: ${displayPing} ms`;
          pEl.style.color = displayPing > 100 ? "#ed4245" : "#3ba55d";
        }
      }
      const fpsKey = `${fps}_${fps < 50 ? 1 : 0}`;
      if (window._lastFpsDomKey !== fpsKey) {
        window._lastFpsDomKey = fpsKey;
        const fEl = document.getElementById("hud-fps-val");
        if (fEl) {
          fEl.textContent = `FPS: ${fps}`;
          fEl.style.color = fps < 50 ? "#ed4245" : "#3ba55d";
        }
      }
    }
  }
  const inActiveGame = !!(gameContainer && !gameContainer.classList.contains("hidden"));
  const curPoisonY = gameState.hazards ? gameState.hazards.poisonY : void 0;
  const toxicActive = inActiveGame && (gameState.stageHazard === "poison_rise" || gameState.stageId === "toxic_cage") && gameState.countdown <= 0 && curPoisonY !== void 0 && curPoisonY < 718 && curPoisonY > 156;
  const thunderActive = inActiveGame && gameState.stageId === "thunder_dome";
  const windActive = inActiveGame && gameState.stageId === "wind_canyon";
  const conveyorActive = inActiveGame && gameState.stageId === "conveyor_factory" && gameState.countdown <= 0;
  const blackHoleActive = inActiveGame && gameState.stageId === "black_hole";
  if (toxicActive) {
    if (!activeLoops["toxic_run"]) playSound("toxic_run", true);
  } else if (activeLoops["toxic_run"]) stopLoop("toxic_run");
  if (thunderActive) {
    if (!activeLoops["thunder_loop"]) playSound("thunder_loop", true);
  } else if (activeLoops["thunder_loop"]) stopLoop("thunder_loop");
  if (windActive) {
    if (!activeLoops["wind_loop"]) playSound("wind_loop", true);
  } else if (activeLoops["wind_loop"]) stopLoop("wind_loop");
  if (conveyorActive) {
    if (!activeLoops["conveyor_loop"]) playSound("conveyor_loop", true);
  } else if (activeLoops["conveyor_loop"]) stopLoop("conveyor_loop");
  if (blackHoleActive) {
    if (!activeLoops["blackhole"]) playSound("blackhole", true);
  } else if (activeLoops["blackhole"]) stopLoop("blackhole");
  ctx.restore();
  requestAnimationFrame(draw);
}
ensureSoundLoaded("menu_ui");
document.addEventListener("pointerdown", (e) => {
  if (e.target && e.target.closest && e.target.closest("button, select, .mode-btn, .tab-btn, .cosmetic-item, .color-swatch")) {
    playSound("menu_ui");
  }
}, true);
draw();
socket.on("demoKillCam", (pos) => {
  if (!window._isMenuDemo || !pos || _finalKillCam) return;
  _finalKillCam = { x: pos.x, y: pos.y, startMs: performance.now(), durMs: 1350, isDemoKill: true };
});
socket.on("gameOver", (data) => {
  if (window._isMenuDemo) {
    const nowOver = performance.now();
    window._demoFadeOutAt = nowOver + 1250;
    if (data && data.fk) {
      _finalKillCam = { x: data.fk.x, y: data.fk.y, startMs: nowOver, durMs: 2150 };
    }
    return;
  }
  playSound("round_end");
  if (data && data.fk) {
    _finalKillCam = { x: data.fk.x, y: data.fk.y, startMs: performance.now(), durMs: 2150 };
  }
  if (data && data.mode === "deathmatch") {
    ["dm-respawn-center", "dm-action-bar", "dm-weapon-modal"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    });
    const resModal = document.getElementById("dm-results-modal");
    const resTitle = document.getElementById("dmResTitle");
    const resSub = document.getElementById("dmResSub");
    const resBody = document.getElementById("dmResBody");
    const resFoot = document.getElementById("dmResFoot");
    if (resModal && resBody) {
      const rows = Array.isArray(data.dmLeaderboard) ? data.dmLeaderboard : [];
      if (resTitle) resTitle.textContent = rows[0] ? `\uD83C\uDFC6 ${String(rows[0].name || "WINNER").toUpperCase()} WINS!` : "DEATHMATCH COMPLETE";
      if (resSub) resSub.textContent = rows[0] ? `${rows[0].kills} KILLS · FINAL STANDINGS` : "FINAL STANDINGS";
      resBody.innerHTML = rows.map((r, idx) => {
        const kd = r.deaths > 0 ? (r.kills / r.deaths).toFixed(2) : String(r.kills);
        const cls = `${r.id === myId ? "is-me " : ""}${idx === 0 ? "rank-1" : ""}`.trim();
        const medal = idx === 0 ? "\uD83E\uDD47" : idx === 1 ? "\uD83E\uDD48" : idx === 2 ? "\uD83E\uDD49" : `#${idx + 1}`;
        return `<tr class="${cls}"><td>${medal}</td><td>${String(r.name || "Player").replace(/</g, "&lt;")}</td><td class="num">${r.kills}</td><td class="num">${r.deaths}</td><td class="num">${kd}</td></tr>`;
      }).join("");
      resModal.classList.remove("hidden");
      let rem = Math.max(1, data.dmReturnSec || 10);
      if (resFoot) resFoot.textContent = `RETURNING TO WARMUP IN ${rem}s...`;
      if (window._dmResTimer) clearInterval(window._dmResTimer);
      window._dmResTimer = setInterval(() => {
        rem--;
        if (rem <= 0) {
          clearInterval(window._dmResTimer);
          window._dmResTimer = null;
          if (resFoot) resFoot.textContent = "LOADING WARMUP ARENA...";
        } else if (resFoot) {
          resFoot.textContent = `RETURNING TO WARMUP IN ${rem}s...`;
        }
      }, 1000);
    }
    return;
  }
  const modal = document.getElementById("matchOverModal");
  const title = document.getElementById("matchWinnerTitle");
  const sub = document.getElementById("matchWinnerSub");
  const scoreContainer = document.querySelector(".match-final-scores");
  if (data.mode === "juggernaut" && (data.winner === "PEOPLE WIN" || data.winner === "JUGGERNAUT WINS")) {
    announcement.textContent = data.winner;
  } else {
    announcement.textContent = data.winner === "NOBODY" ? "DRAW" : `${data.winner} WINS!`;
  }
  if (data.mode === "team") {
    const wStr = String(data.winner || data.matchWinner || "").toUpperCase();
    announcement.style.color = wStr.includes("RED") ? "#ef4444" : wStr.includes("BLUE") ? "#3b82f6" : "var(--primary)";
  } else {
    announcement.style.color = "var(--primary)";
  }
  announcement.classList.remove("hidden");
  setTimeout(() => announcement.classList.add("hidden"), 3e3);
  if (scoreContainer) {
    scoreContainer.style.display = data.mode === "team" ? "flex" : "none";
  }
  if (data.matchWinner && data.mode === "team") {
    if (modal) {
      const mw = String(data.matchWinner).toLowerCase();
      const mwColor = mw === "red" ? "#ef4444" : mw === "blue" ? "#3b82f6" : "";
      if (title) { title.textContent = "TEAM VICTORY"; if (mwColor) title.style.color = mwColor; }
      if (sub) { sub.textContent = `${data.matchWinner.toUpperCase()} TEAM WINS THE MATCH!`; if (mwColor) sub.style.color = mwColor; }
      const rematchBtn = document.getElementById("matchRematchBtn");
      if (rematchBtn) {
        const isHostNow = window.__ssSocket && window.__ssSocket._role === "host";
        rematchBtn.classList.toggle("hidden", !isHostNow);
      }
      if (scoreContainer) {
        if (data.mode === "team") {
          scoreContainer.style.display = "flex";
          const redS = document.getElementById("finalRedScore");
          const blueS = document.getElementById("finalBlueScore");
          if (redS) redS.textContent = data.teamScores ? data.teamScores.red : 0;
          if (blueS) blueS.textContent = data.teamScores ? data.teamScores.blue : 0;
        } else {
          scoreContainer.style.display = "none";
        }
      }
      window._lastMatchOverData = data;
      modal.classList.remove("hidden");
    }
  }
});
document.getElementById("matchContinueBtn")?.addEventListener("click", () => {
  const data = window._lastMatchOverData || null;
  if (data && data.mode === "deathmatch") {
    ["dm-respawn-center", "dm-action-bar", "dm-weapon-modal"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    });
    const resModal = document.getElementById("dm-results-modal");
    const resTitle = document.getElementById("dmResTitle");
    const resSub = document.getElementById("dmResSub");
    const resBody = document.getElementById("dmResBody");
    const resFoot = document.getElementById("dmResFoot");
    if (resModal && resBody) {
      const rows = Array.isArray(data.dmLeaderboard) ? data.dmLeaderboard : [];
      if (resTitle) resTitle.textContent = rows[0] ? `\uD83C\uDFC6 ${String(rows[0].name || "WINNER").toUpperCase()} WINS!` : "DEATHMATCH COMPLETE";
      if (resSub) resSub.textContent = rows[0] ? `${rows[0].kills} KILLS · FINAL STANDINGS` : "FINAL STANDINGS";
      resBody.innerHTML = rows.map((r, idx) => {
        const kd = r.deaths > 0 ? (r.kills / r.deaths).toFixed(2) : String(r.kills);
        const cls = `${r.id === myId ? "is-me " : ""}${idx === 0 ? "rank-1" : ""}`.trim();
        const medal = idx === 0 ? "\uD83E\uDD47" : idx === 1 ? "\uD83E\uDD48" : idx === 2 ? "\uD83E\uDD49" : `#${idx + 1}`;
        return `<tr class="${cls}"><td>${medal}</td><td>${String(r.name || "Player").replace(/</g, "&lt;")}</td><td class="num">${r.kills}</td><td class="num">${r.deaths}</td><td class="num">${kd}</td></tr>`;
      }).join("");
      resModal.classList.remove("hidden");
      let rem = Math.max(1, data.dmReturnSec || 10);
      if (resFoot) resFoot.textContent = `RETURNING TO WARMUP IN ${rem}s...`;
      if (window._dmResTimer) clearInterval(window._dmResTimer);
      window._dmResTimer = setInterval(() => {
        rem--;
        if (rem <= 0) {
          clearInterval(window._dmResTimer);
          window._dmResTimer = null;
          if (resFoot) resFoot.textContent = "LOADING WARMUP ARENA...";
        } else if (resFoot) {
          resFoot.textContent = `RETURNING TO WARMUP IN ${rem}s...`;
        }
      }, 1000);
    }
    return;
  }
  const modal = document.getElementById("matchOverModal");
  if (modal) modal.classList.add("hidden");
  if (typeof socket !== "undefined" && socket.connected) {
    socket.emit("returnToLobby");
  } else {
    location.reload();
  }
});
function showConfirm(title, text, onOk) {
  console.log("showConfirm called:", { title, text });
  const modal = document.getElementById("confirmModal");
  const titleEl = document.getElementById("confirmTitle");
  const textEl = document.getElementById("confirmText");
  const okBtn = document.getElementById("confirmOk");
  const cancelBtn = document.getElementById("confirmCancel");
  if (!modal || !okBtn || !cancelBtn) {
    console.error("Confirm modal elements not found!");
    return;
  }
  titleEl.textContent = title;
  textEl.textContent = text;
  modal.classList.remove("hidden");
  const handleOk = (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Confirm OK clicked");
    onOk();
    close();
  };
  const handleCancel = (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Confirm Cancel clicked");
    close();
  };
  const close = () => {
    modal.classList.add("hidden");
    okBtn.removeEventListener("click", handleOk);
    cancelBtn.removeEventListener("removeEventListener", handleCancel);
  };
  const newOk = okBtn.cloneNode(true);
  const newCancel = cancelBtn.cloneNode(true);
  okBtn.parentNode.replaceChild(newOk, okBtn);
  cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);
  newOk.addEventListener("click", handleOk);
  newCancel.addEventListener("click", handleCancel);
}
(function() {
  "use strict";
  const _wrapBW = (innerBlack, innerWhite, innerColor) => `${innerBlack}${innerWhite}${innerColor}`;
  const CROSSHAIR_SHAPES = {
    classic: {
      name: "Classic",
      svg: (color) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${_wrapBW(
        `<g stroke="#000000" stroke-width="11" stroke-linecap="round"><line x1="50" y1="10" x2="50" y2="38"/><line x1="50" y1="62" x2="50" y2="90"/><line x1="10" y1="50" x2="38" y2="50"/><line x1="62" y1="50" x2="90" y2="50"/></g>`,
        `<g stroke="#ffffff" stroke-width="7" stroke-linecap="round"><line x1="50" y1="10" x2="50" y2="38"/><line x1="50" y1="62" x2="50" y2="90"/><line x1="10" y1="50" x2="38" y2="50"/><line x1="62" y1="50" x2="90" y2="50"/></g>`,
        `<g stroke="${color}" stroke-width="4" stroke-linecap="round"><line x1="50" y1="10" x2="50" y2="38"/><line x1="50" y1="62" x2="50" y2="90"/><line x1="10" y1="50" x2="38" y2="50"/><line x1="62" y1="50" x2="90" y2="50"/></g>`
      )}</svg>`,
      cursorSvg: (color, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${_wrapBW(
        `<g stroke="#000000" stroke-width="11" stroke-linecap="round"><line x1="50" y1="10" x2="50" y2="38"/><line x1="50" y1="62" x2="50" y2="90"/><line x1="10" y1="50" x2="38" y2="50"/><line x1="62" y1="50" x2="90" y2="50"/></g>`,
        `<g stroke="#ffffff" stroke-width="7" stroke-linecap="round"><line x1="50" y1="10" x2="50" y2="38"/><line x1="50" y1="62" x2="50" y2="90"/><line x1="10" y1="50" x2="38" y2="50"/><line x1="62" y1="50" x2="90" y2="50"/></g>`,
        `<g stroke="${color}" stroke-width="4" stroke-linecap="round"><line x1="50" y1="10" x2="50" y2="38"/><line x1="50" y1="62" x2="50" y2="90"/><line x1="10" y1="50" x2="38" y2="50"/><line x1="62" y1="50" x2="90" y2="50"/></g>`
      )}</svg>`
    },
    dot: {
      name: "Dot",
      svg: (color) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="14" fill="#000000"/>
                <circle cx="50" cy="50" r="11" fill="#ffffff"/>
                <circle cx="50" cy="50" r="7.5" fill="${color}"/>
            </svg>`,
      cursorSvg: (color, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="14" fill="#000000"/>
                <circle cx="50" cy="50" r="11" fill="#ffffff"/>
                <circle cx="50" cy="50" r="7.5" fill="${color}"/>
            </svg>`
    },
    circle: {
      name: "Circle",
      svg: (color) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="22" fill="none" stroke="#000000" stroke-width="9"/>
                <circle cx="50" cy="50" r="22" fill="none" stroke="#ffffff" stroke-width="5.5"/>
                <circle cx="50" cy="50" r="22" fill="none" stroke="${color}" stroke-width="3"/>
                <circle cx="50" cy="50" r="6" fill="#000000"/>
                <circle cx="50" cy="50" r="3.5" fill="${color}"/>
            </svg>`,
      cursorSvg: (color, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="22" fill="none" stroke="#000000" stroke-width="9"/>
                <circle cx="50" cy="50" r="22" fill="none" stroke="#ffffff" stroke-width="5.5"/>
                <circle cx="50" cy="50" r="22" fill="none" stroke="${color}" stroke-width="3"/>
                <circle cx="50" cy="50" r="6" fill="#000000"/>
                <circle cx="50" cy="50" r="3.5" fill="${color}"/>
            </svg>`
    },
    crossDot: {
      name: "Cross+Dot",
      svg: (color) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${_wrapBW(
        `<g stroke="#000000" stroke-width="10" stroke-linecap="round"><line x1="50" y1="14" x2="50" y2="37"/><line x1="50" y1="63" x2="50" y2="86"/><line x1="14" y1="50" x2="37" y2="50"/><line x1="63" y1="50" x2="86" y2="50"/></g><circle cx="50" cy="50" r="7" fill="#000000"/>`,
        `<g stroke="#ffffff" stroke-width="6.5" stroke-linecap="round"><line x1="50" y1="14" x2="50" y2="37"/><line x1="50" y1="63" x2="50" y2="86"/><line x1="14" y1="50" x2="37" y2="50"/><line x1="63" y1="50" x2="86" y2="50"/></g><circle cx="50" cy="50" r="5" fill="#ffffff"/>`,
        `<g stroke="${color}" stroke-width="3.5" stroke-linecap="round"><line x1="50" y1="14" x2="50" y2="37"/><line x1="50" y1="63" x2="50" y2="86"/><line x1="14" y1="50" x2="37" y2="50"/><line x1="63" y1="50" x2="86" y2="50"/></g><circle cx="50" cy="50" r="3.2" fill="${color}"/>`
      )}</svg>`,
      cursorSvg: (color, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${_wrapBW(
        `<g stroke="#000000" stroke-width="10" stroke-linecap="round"><line x1="50" y1="14" x2="50" y2="37"/><line x1="50" y1="63" x2="50" y2="86"/><line x1="14" y1="50" x2="37" y2="50"/><line x1="63" y1="50" x2="86" y2="50"/></g><circle cx="50" cy="50" r="7" fill="#000000"/>`,
        `<g stroke="#ffffff" stroke-width="6.5" stroke-linecap="round"><line x1="50" y1="14" x2="50" y2="37"/><line x1="50" y1="63" x2="50" y2="86"/><line x1="14" y1="50" x2="37" y2="50"/><line x1="63" y1="50" x2="86" y2="50"/></g><circle cx="50" cy="50" r="5" fill="#ffffff"/>`,
        `<g stroke="${color}" stroke-width="3.5" stroke-linecap="round"><line x1="50" y1="14" x2="50" y2="37"/><line x1="50" y1="63" x2="50" y2="86"/><line x1="14" y1="50" x2="37" y2="50"/><line x1="63" y1="50" x2="86" y2="50"/></g><circle cx="50" cy="50" r="3.2" fill="${color}"/>`
      )}</svg>`
    },
    sniper: {
      name: "Sniper",
      svg: (color) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${_wrapBW(
        `<g fill="none" stroke="#000000" stroke-width="8" stroke-linecap="round"><circle cx="50" cy="50" r="28"/><line x1="50" y1="5" x2="50" y2="22"/><line x1="50" y1="78" x2="50" y2="95"/><line x1="5" y1="50" x2="22" y2="50"/><line x1="78" y1="50" x2="95" y2="50"/></g><circle cx="50" cy="50" r="5.5" fill="#000000"/>`,
        `<g fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"><circle cx="50" cy="50" r="28"/><line x1="50" y1="5" x2="50" y2="22"/><line x1="50" y1="78" x2="50" y2="95"/><line x1="5" y1="50" x2="22" y2="50"/><line x1="78" y1="50" x2="95" y2="50"/></g><circle cx="50" cy="50" r="3.5" fill="#ffffff"/>`,
        `<g fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"><circle cx="50" cy="50" r="28"/><line x1="50" y1="5" x2="50" y2="22"/><line x1="50" y1="78" x2="50" y2="95"/><line x1="5" y1="50" x2="22" y2="50"/><line x1="78" y1="50" x2="95" y2="50"/></g><circle cx="50" cy="50" r="2.2" fill="${color}"/>`
      )}</svg>`,
      cursorSvg: (color, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${_wrapBW(
        `<g fill="none" stroke="#000000" stroke-width="8" stroke-linecap="round"><circle cx="50" cy="50" r="28"/><line x1="50" y1="5" x2="50" y2="22"/><line x1="50" y1="78" x2="50" y2="95"/><line x1="5" y1="50" x2="22" y2="50"/><line x1="78" y1="50" x2="95" y2="50"/></g><circle cx="50" cy="50" r="5.5" fill="#000000"/>`,
        `<g fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"><circle cx="50" cy="50" r="28"/><line x1="50" y1="5" x2="50" y2="22"/><line x1="50" y1="78" x2="50" y2="95"/><line x1="5" y1="50" x2="22" y2="50"/><line x1="78" y1="50" x2="95" y2="50"/></g><circle cx="50" cy="50" r="3.5" fill="#ffffff"/>`,
        `<g fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"><circle cx="50" cy="50" r="28"/><line x1="50" y1="5" x2="50" y2="22"/><line x1="50" y1="78" x2="50" y2="95"/><line x1="5" y1="50" x2="22" y2="50"/><line x1="78" y1="50" x2="95" y2="50"/></g><circle cx="50" cy="50" r="2.2" fill="${color}"/>`
      )}</svg>`
    }
  };
  const CROSSHAIR_COLORS = [
    { name: "White", hex: "#ffffff" },
    { name: "Yellow", hex: "#ffff00" },
    { name: "Green", hex: "#00ff00" },
    { name: "Cyan", hex: "#00ffff" },
    { name: "Blue", hex: "#5865F2" },
    { name: "Purple", hex: "#aa00ff" },
    { name: "Red", hex: "#ff4444" },
    { name: "Pink", hex: "#ff69b4" },
    { name: "Orange", hex: "#ffa500" }
  ];
  let chShape = localStorage.getItem("ch_shape") || "classic";
  let chColor = localStorage.getItem("ch_color") || "#00ff00";
  let chSize = parseInt(localStorage.getItem("ch_size") || "28", 10);
  let chAngle = parseInt(localStorage.getItem("ch_angle") || "0", 10);
  function $(id) {
    return document.getElementById(id);
  }
  function buildShapeButtons() {
    const container = $("ch-shapes");
    if (!container) return;
    container.innerHTML = "";
    const keys2 = Object.keys(CROSSHAIR_SHAPES);
    keys2.forEach((key) => {
      const shape = CROSSHAIR_SHAPES[key];
      const btn = document.createElement("div");
      btn.className = "ch-shape-btn" + (key === chShape ? " active" : "");
      btn.title = shape.name;
      btn.innerHTML = shape.svg("#dcddde");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        chShape = key;
        localStorage.setItem("ch_shape", key);
        container.querySelectorAll(".ch-shape-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        updateCrosshairPreview();
        applyCrosshairCursor();
        saveCrosshairToProfile();
      });
      container.appendChild(btn);
    });
  }
  function buildColorButtons() {
    const container = $("ch-colors");
    if (!container) return;
    container.innerHTML = "";
    CROSSHAIR_COLORS.forEach((c) => {
      const btn = document.createElement("div");
      btn.className = "ch-color-btn" + (c.hex === chColor ? " active" : "");
      btn.style.backgroundColor = c.hex;
      btn.style.color = c.hex;
      btn.title = c.name;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        chColor = c.hex;
        localStorage.setItem("ch_color", c.hex);
        container.querySelectorAll(".ch-color-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        updateCrosshairPreview();
        applyCrosshairCursor();
        saveCrosshairToProfile();
      });
      container.appendChild(btn);
    });
  }
  function saveCrosshairToProfile() {}
  function syncCrosshairFromProfile(user) {
    if (!user) return;
    let changed = false;
    if (user.crosshairShape && user.crosshairShape !== chShape && CROSSHAIR_SHAPES[user.crosshairShape]) {
      chShape = user.crosshairShape;
      changed = true;
      localStorage.setItem("ch_shape", chShape);
    }
    if (user.crosshairColor && user.crosshairColor !== chColor) {
      chColor = user.crosshairColor;
      changed = true;
      localStorage.setItem("ch_color", chColor);
    }
    if (user.crosshairSize !== void 0 && user.crosshairSize !== chSize) {
      chSize = user.crosshairSize;
      changed = true;
      localStorage.setItem("ch_size", chSize);
    }
    if (user.crosshairAngle !== void 0 && user.crosshairAngle !== chAngle) {
      chAngle = user.crosshairAngle;
      changed = true;
      localStorage.setItem("ch_angle", chAngle);
    }
    if (changed) {
      buildShapeButtons();
      buildColorButtons();
      const sSlider = $("ch-size-slider");
      if (sSlider) {
        sSlider.value = chSize;
        $("ch-size-val").textContent = chSize + " px";
      }
      const rSlider = $("ch-rotation-slider");
      if (rSlider) {
        rSlider.value = chAngle;
        $("ch-rotation-val").textContent = chAngle + "\xB0";
      }
      updateCrosshairPreview();
      applyCrosshairCursor();
    }
  }
  window.syncCrosshairFromProfile = syncCrosshairFromProfile;
  function updateCrosshairPreview() {
    const preview = $("ch-preview-svg");
    if (!preview) return;
    const shape = CROSSHAIR_SHAPES[chShape];
    if (!shape) return;
    const svgStr = shape.svg(chColor);
    preview.innerHTML = svgStr;
    const svgEl = preview.querySelector("svg");
    if (svgEl) {
      svgEl.style.width = chSize + "px";
      svgEl.style.height = chSize + "px";
      svgEl.style.transform = `rotate(${chAngle}deg)`;
    }
  }
  function applyCrosshairCursor() {
    const gc = $("game-container");
    if (!gc) return;
    const shape = CROSSHAIR_SHAPES[chShape];
    if (!shape) return;
    const innerSvg = shape.cursorSvg(chColor, chSize);
    const wrappedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${chSize}" height="${chSize}" viewBox="0 0 ${chSize} ${chSize}">
            <g transform="rotate(${chAngle} ${chSize / 2} ${chSize / 2})">
                <svg width="${chSize}" height="${chSize}">${innerSvg}</svg>
            </g>
        </svg>`;
    const finalSvg = shape.cursorSvg(chColor, chSize);
    const rotatedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${chSize}" height="${chSize}" viewBox="0 0 100 100"><g transform="rotate(${chAngle} 50 50)">${shape.svg(chColor).replace(/<svg[^>]*>/, "").replace("</svg>", "")}</g></svg>`;
    try {
      const encoded = btoa(unescape(encodeURIComponent(rotatedSvg)));
      const svgUrl = `data:image/svg+xml;base64,${encoded}`;
      window._virtualCrosshairSrc = svgUrl;
      window._virtualCrosshairSize = chSize;
      _ensureVirtualCrosshairEl().src = svgUrl;
      _updateVirtualCrosshairPos();
      // Rasterize to PNG for zero-latency OS hardware cursor (never falls back to Windows '+' crosshair at edges)
      const cSz = Math.max(16, Math.min(64, chSize));
      const hotspot = Math.floor(cSz / 2);
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = cSz;
          c.height = cSz;
          const cx = c.getContext("2d");
          cx.drawImage(img, 0, 0, cSz, cSz);
          const pngUrl = c.toDataURL("image/png");
          gc.style.cursor = `url('${pngUrl}') ${hotspot} ${hotspot}, default`;
        } catch {
          gc.style.cursor = `url('${svgUrl}') ${hotspot} ${hotspot}, default`;
        }
      };
      img.src = svgUrl;
    } catch (e) {
      gc.style.cursor = "default";
    }
  }
  function wireSliders() {
    const sizeSlider = $("ch-size-slider");
    const sizeVal = $("ch-size-val");
    const rotSlider = $("ch-rotation-slider");
    const rotVal = $("ch-rotation-val");
    if (sizeSlider) {
      sizeSlider.value = chSize;
      if (sizeVal) sizeVal.textContent = chSize + " px";
      sizeSlider.addEventListener("input", (e) => {
        e.stopPropagation();
        chSize = parseInt(e.target.value, 10);
        localStorage.setItem("ch_size", chSize);
        if (sizeVal) sizeVal.textContent = chSize + " px";
        updateCrosshairPreview();
        applyCrosshairCursor();
      });
      sizeSlider.addEventListener("change", (e) => saveCrosshairToProfile());
      ["mousedown", "mouseup", "click"].forEach((evt) => sizeSlider.addEventListener(evt, (e) => e.stopPropagation()));
    }
    if (rotSlider) {
      rotSlider.value = chAngle;
      if (rotVal) rotVal.textContent = chAngle + "\xB0";
      rotSlider.addEventListener("input", (e) => {
        e.stopPropagation();
        chAngle = parseInt(e.target.value, 10);
        localStorage.setItem("ch_angle", chAngle);
        if (rotVal) rotVal.textContent = chAngle + "\xB0";
        updateCrosshairPreview();
        applyCrosshairCursor();
      });
      rotSlider.addEventListener("change", (e) => saveCrosshairToProfile());
      ["mousedown", "mouseup", "click"].forEach((evt) => rotSlider.addEventListener(evt, (e) => e.stopPropagation()));
    }
  }
  function wirePanel() {
    const overlay = $("crosshair-panel-overlay");
    const closeBtn = $("ch-close-btn");
    window.openCrosshairModal = () => {
      if (!overlay) return;
      overlay.classList.add("active");
      updateCrosshairPreview();
    };
    if (closeBtn && overlay) {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        overlay.classList.remove("active");
      });
    }
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          overlay.classList.remove("active");
        }
      });
    }
  }
  function wireSettingsWrapper() {
    const wrapper = $("settings-wrapper");
    if (wrapper) {
      ["mousedown", "mouseup", "click"].forEach((evt) => {
        wrapper.addEventListener(evt, (e) => e.stopPropagation());
      });
    }
    const igDrawer = $("ingame-settings-drawer");
    if (igDrawer) {
      ["mousedown", "mouseup", "click"].forEach((evt) => {
        igDrawer.addEventListener(evt, (e) => e.stopPropagation());
      });
    }
    const overlay = $("crosshair-panel-overlay");
    if (overlay) {
      ["mousedown", "mouseup", "click"].forEach((evt) => {
        overlay.addEventListener(evt, (e) => e.stopPropagation());
      });
    }
  }
  function initCrosshair() {
    buildShapeButtons();
    buildColorButtons();
    wireSliders();
    wirePanel();
    wireSettingsWrapper();
    updateCrosshairPreview();
    applyCrosshairCursor();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCrosshair);
  } else {
    initCrosshair();
  }
  const origJoined = socket._callbacks && socket._callbacks["$joined"];
  socket.on("joined", () => {
    setTimeout(applyCrosshairCursor, 100);
  });
  window.applyCrosshairCursor = applyCrosshairCursor;
})();
(function() {
  "use strict";
  const THEME_GRADES = {
    volcano: { bright: 1, sat: 1.24, vig: 0.52, tint: "rgba(255, 95, 35, 0.08)" },
    neon: { bright: 1.02, sat: 1.22, vig: 0.48, tint: "rgba(25, 227, 177, 0.06)" },
    ice: { bright: 1.05, sat: 1.08, vig: 0.3, tint: "rgba(125, 211, 252, 0.07)" },
    desert: { bright: 1.06, sat: 1.12, vig: 0.34, tint: "rgba(255, 195, 110, 0.08)" },
    dark: { bright: 0.96, sat: 1.08, vig: 0.62, tint: "rgba(15, 23, 42, 0.10)" },
    space: { bright: 1, sat: 1.18, vig: 0.54, tint: "rgba(99, 102, 241, 0.07)" },
    dungeon: { bright: 0.96, sat: 1.14, vig: 0.56, tint: "rgba(147, 51, 234, 0.07)" },
    urban: { bright: 1, sat: 1.06, vig: 0.42, tint: "rgba(77, 155, 214, 0.06)" },
    military: { bright: 0.99, sat: 0.96, vig: 0.4, tint: "rgba(132, 204, 22, 0.04)" },
    nature: { bright: 1.03, sat: 1.1, vig: 0.28, tint: "rgba(52, 211, 153, 0.05)" },
    sky: { bright: 1.05, sat: 1.06, vig: 0.24, tint: "rgba(253, 224, 71, 0.05)" }
  };
  window.applyStageAtmosphere = function(theme) {
    const g = THEME_GRADES[theme] || { bright: 1, sat: 1, vig: 0.28, tint: "rgba(0,0,0,0)" };
    const ov = document.getElementById("visual-fx-overlay");
    if (ov) {
      const va = Math.max(0, Math.min(0.75, g.vig * 0.72));
      ov.style.background = `radial-gradient(ellipse at center, ${g.tint} 46%, rgba(0,0,0,${va.toFixed(2)}) 100%)`;
    }
    const c = document.getElementById("gameCanvas");
    if (c) {
      const parts = [];
      if (Math.abs(g.bright - 1) > 0.01) parts.push(`brightness(${g.bright.toFixed(2)})`);
      if (Math.abs(g.sat - 1) > 0.01) parts.push(`saturate(${g.sat.toFixed(2)})`);
      c.style.filter = parts.length ? parts.join(" ") : "none";
    }
  };
  const savedRS = parseFloat(localStorage.getItem("ss_render_scale") || "1");
  window.SS_RENDER_SCALE = savedRS >= 0.5 && savedRS <= 1 ? savedRS : 1;
  function initRenderScaleSlider() {
    const sl = document.getElementById("renderScaleSlider");
    const pct = document.getElementById("renderScalePct");
    if (sl) {
      sl.value = window.SS_RENDER_SCALE;
      if (pct) pct.textContent = Math.round(window.SS_RENDER_SCALE * 100) + "%";
      sl.addEventListener("input", () => {
        window.SS_RENDER_SCALE = parseFloat(sl.value) || 1;
        if (pct) pct.textContent = Math.round(window.SS_RENDER_SCALE * 100) + "%";
        try {
          localStorage.setItem("ss_render_scale", String(window.SS_RENDER_SCALE));
        } catch (_) {
        }
      });
    }
    const clsSel = document.getElementById("inGameClassSelect");
    if (clsSel) {
      clsSel.value = localStorage.getItem("stickfight_perk") || "none";
      clsSel.addEventListener("keydown", (e) => {
        e.preventDefault();
        clsSel.blur();
      });
      clsSel.addEventListener("change", () => {
        clsSel.blur();
        if (typeof canvas !== "undefined" && canvas) canvas.focus();
        const val = clsSel.value || "none";
        selectedPerk = val;
        localStorage.setItem("stickfight_perk", val);
        if (window.Profile) window.Profile.saveCosmetics({ perk: val });
        if (typeof socket !== "undefined" && socket) socket.emit("changePerk", val);
      });
      if (typeof socket !== "undefined" && socket) {
        socket.on("joined", () => {
          clsSel.value = localStorage.getItem("stickfight_perk") || selectedPerk || "none";
        });
      }
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initRenderScaleSlider);
  else initRenderScaleSlider();
})();
(function() {
  "use strict";
  const CELL = 4;
  function jaggedRadius(r, ang, seed) {
    const s = seed || 1;
    const n = Math.sin(ang * 5 + s * 1.7) * 0.11 + Math.cos(ang * 9 - s * 2.3) * 0.07 + Math.sin(ang * 13 + s * 0.9) * 0.04;
    return r * (0.94 + n);
  }
  function traceJaggedCrater(ictx, cx, cy, r, seed) {
    const steps = 36;
    ictx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const ang = i / steps * Math.PI * 2;
      const rad = jaggedRadius(r, ang, seed);
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ictx.moveTo(px, py);
      else ictx.lineTo(px, py);
    }
    ictx.closePath();
  }
  const iceState = {
    hasIce: false,
    _ver: 0,
    _bmp: null,
    _bmpVer: -1,
    _bmpPending: false,
    gw: 0,
    gh: 0,
    mask: null,
    canvas: null,
    ctx: null,
    isSolid(x, y) {
      if (!this.hasIce || !this.mask) return false;
      const gx = Math.floor(x / CELL);
      const gy = Math.floor(y / CELL);
      if (gx < 0 || gy < 0 || gx >= this.gw || gy >= this.gh) return false;
      return !!this.mask[gy * this.gw + gx];
    },
    overlapsRect(x, y, w, h) {
      if (!this.hasIce || !this.mask) return false;
      const x0 = Math.max(0, Math.floor(x / CELL));
      const y0 = Math.max(0, Math.floor(y / CELL));
      const x1 = Math.min(this.gw - 1, Math.floor((x + w - 1) / CELL));
      const y1 = Math.min(this.gh - 1, Math.floor((y + h - 1) / CELL));
      for (let gy = y0; gy <= y1; gy++) {
        const row = gy * this.gw;
        for (let gx = x0; gx <= x1; gx++) {
          if (this.mask[row + gx]) return true;
        }
      }
      return false;
    }
  };
  window._clientIce = iceState;
  window._carveClientIce = function(cx, cy, r, seed) {
    if (!iceState.hasIce || !iceState.mask || !iceState.ctx) return;
    const maxR = r * 1.2;
    const x0 = Math.max(0, Math.floor((cx - maxR) / CELL));
    const y0 = Math.max(0, Math.floor((cy - maxR) / CELL));
    const x1 = Math.min(iceState.gw - 1, Math.ceil((cx + maxR) / CELL));
    const y1 = Math.min(iceState.gh - 1, Math.ceil((cy + maxR) / CELL));
    for (let gy = y0; gy <= y1; gy++) {
      const wy = gy * CELL + CELL * 0.5;
      const dy = wy - cy;
      const row = gy * iceState.gw;
      for (let gx = x0; gx <= x1; gx++) {
        if (!iceState.mask[row + gx]) continue;
        const wx = gx * CELL + CELL * 0.5;
        const dx = wx - cx;
        const dist = Math.hypot(dx, dy);
        if (dist <= maxR && dist <= jaggedRadius(r, Math.atan2(dy, dx), seed)) {
          iceState.mask[row + gx] = 0;
        }
      }
    }
    const ictx = iceState.ctx;
    ictx.save();
    ictx.globalCompositeOperation = "source-atop";
    traceJaggedCrater(ictx, cx, cy, r, seed);
    ictx.strokeStyle = "rgba(224, 242, 254, 0.92)";
    ictx.lineWidth = 7;
    ictx.stroke();
    ictx.globalCompositeOperation = "destination-out";
    traceJaggedCrater(ictx, cx, cy, r, seed);
    ictx.fillStyle = "#000";
    ictx.fill();
    ictx.restore();
    iceState._ver++;
    iceState._lastCarveAt = Date.now();
    const gw = iceState.gw;
    const gh = iceState.gh;
    const mask = iceState.mask;
    const px0 = Math.max(1, x0 - 5);
    const py0 = Math.max(1, y0 - 5);
    const px1 = Math.min(gw - 2, x1 + 5);
    const py1 = Math.min(gh - 2, y1 + 5);
    for (let pass = 0; pass < 5; pass++) {
      let removed = false;
      for (let gy = py0; gy <= py1; gy++) {
        const row = gy * gw;
        for (let gx = px0; gx <= px1; gx++) {
          if (!mask[row + gx]) continue;
          const l = mask[row + gx - 1];
          const rt = mask[row + gx + 1];
          const u = mask[row - gw + gx];
          const d = mask[row + gw + gx];
          const n = l + rt + u + d;
          if (n <= 1 || !l && !rt || !u && !d) {
            mask[row + gx] = 0;
            ictx.clearRect(gx * CELL - 1, gy * CELL - 1, CELL + 2, CELL + 2);
            removed = true;
          }
        }
      }
      if (!removed) break;
    }
    // Remove tiny disconnected floating ice shards (< MIN_ISLAND_CELLS) touching the carved area
    const MIN_ISLAND_CELLS = 28;
    const sx0 = Math.max(0, x0 - 6);
    const sy0 = Math.max(0, y0 - 6);
    const sx1 = Math.min(gw - 1, x1 + 6);
    const sy1 = Math.min(gh - 1, y1 + 6);
    // state: 0 = unvisited, 1 = in current BFS, 2 = confirmed big component (reused buffer to avoid GC)
    const needLen = gw * gh;
    if (!iceState._bfsBuf || iceState._bfsBuf.length !== needLen) iceState._bfsBuf = new Uint8Array(needLen);
    else iceState._bfsBuf.fill(0);
    const state = iceState._bfsBuf;
    const queue = iceState._bfsQueue || (iceState._bfsQueue = []);
    for (let gy = sy0; gy <= sy1; gy++) {
      const row = gy * gw;
      for (let gx = sx0; gx <= sx1; gx++) {
        const startIdx = row + gx;
        if (!mask[startIdx] || state[startIdx] !== 0) continue;
        queue.length = 0;
        queue.push(startIdx);
        state[startIdx] = 1;
        let head = 0;
        let big = false;
        while (head < queue.length) {
          const idx = queue[head++];
          if (queue.length >= MIN_ISLAND_CELLS) {
            big = true;
            break;
          }
          const cx2 = idx % gw;
          const cy2 = (idx - cx2) / gw;
          if (cx2 > 0) {
            const ni = idx - 1;
            if (mask[ni]) {
              if (state[ni] === 2) { big = true; break; }
              if (state[ni] === 0) { state[ni] = 1; queue.push(ni); }
            }
          }
          if (cx2 + 1 < gw) {
            const ni = idx + 1;
            if (mask[ni]) {
              if (state[ni] === 2) { big = true; break; }
              if (state[ni] === 0) { state[ni] = 1; queue.push(ni); }
            }
          }
          if (cy2 > 0) {
            const ni = idx - gw;
            if (mask[ni]) {
              if (state[ni] === 2) { big = true; break; }
              if (state[ni] === 0) { state[ni] = 1; queue.push(ni); }
            }
          }
          if (cy2 + 1 < gh) {
            const ni = idx + gw;
            if (mask[ni]) {
              if (state[ni] === 2) { big = true; break; }
              if (state[ni] === 0) { state[ni] = 1; queue.push(ni); }
            }
          }
        }
        if (big) {
          for (let k = 0; k < queue.length; k++) {
            state[queue[k]] = 2;
          }
        } else {
          for (let k = 0; k < queue.length; k++) {
            const ci = queue[k];
            mask[ci] = 0;
            const cx3 = ci % gw;
            const cy3 = (ci - cx3) / gw;
            ictx.clearRect(cx3 * CELL - 2, cy3 * CELL - 2, CELL + 4, CELL + 4);
          }
        }
      }
    }
    // Wipe any leftover visual-only white crater border specks where physics mask is already empty
    for (let gy = sy0; gy <= sy1; gy++) {
      const row = gy * gw;
      for (let gx = sx0; gx <= sx1; gx++) {
        if (mask[row + gx]) continue;
        const l = gx > 0 ? mask[row + gx - 1] : 0;
        const rt = gx + 1 < gw ? mask[row + gx + 1] : 0;
        const u = gy > 0 ? mask[row - gw + gx] : 0;
        const d = gy + 1 < gh ? mask[row + gw + gx] : 0;
        if (l + rt + u + d === 0) {
          ictx.clearRect(gx * CELL - 1, gy * CELL - 1, CELL + 2, CELL + 2);
        }
      }
    }
  };
  const _addIceRegion = (regions, x, y, pw, ph, maxW, maxH) => {
    let rx0 = Math.max(0, Math.floor(x - 8));
    let ry0 = Math.max(0, Math.floor(y - 8));
    let rx1 = Math.min(maxW, Math.ceil(x + pw + 8));
    let ry1 = Math.min(maxH, Math.ceil(y + ph + 8));
    if (rx1 <= rx0 || ry1 <= ry0) return;
    let merged = true;
    while (merged) {
      merged = false;
      for (let i = regions.length - 1; i >= 0; i--) {
        const b = regions[i];
        if (rx0 <= b.x2 && rx1 >= b.x && ry0 <= b.y2 && ry1 >= b.y) {
          if (b.x < rx0) rx0 = b.x;
          if (b.y < ry0) ry0 = b.y;
          if (b.x2 > rx1) rx1 = b.x2;
          if (b.y2 > ry1) ry1 = b.y2;
          regions.splice(i, 1);
          merged = true;
        }
      }
    }
    regions.push({ x: rx0, y: ry0, x2: rx1, y2: ry1 });
  };
  window._initClientIce = function(worldW, worldH, platforms, iceCarves) {
    const icePlats = Array.isArray(platforms) ? platforms.filter((p) => p && (p.type === "glass" || p.breakable) && !p._broken) : [];
    if (icePlats.length === 0) {
      iceState.hasIce = false;
      iceState.regions = [];
      return;
    }
    const w = worldW || 1600;
    const h = worldH || 800;
    iceState.gw = Math.ceil(w / CELL);
    iceState.gh = Math.ceil(h / CELL);
    iceState.mask = new Uint8Array(iceState.gw * iceState.gh);
    iceState.regions = [];
    if (!iceState.canvas) iceState.canvas = document.createElement("canvas");
    if (iceState.canvas.width !== w || iceState.canvas.height !== h) {
      iceState.canvas.width = w;
      iceState.canvas.height = h;
    }
    iceState.ctx = iceState.canvas.getContext("2d");
    const ictx = iceState.ctx;
    ictx.clearRect(0, 0, w, h);
    iceState.hasIce = true;
    iceState._ver++;
    iceState._lastCarveAt = 0;
    if (iceState._bmp) {
      try { iceState._bmp.close(); } catch {}
      iceState._bmp = null;
      iceState._bmpVer = -1;
    }
    for (const p of icePlats) {
      const pw = p.w || 60, ph = p.h || 20;
      _addIceRegion(iceState.regions, p.x, p.y, pw, ph, w, h);
      const x0 = Math.max(0, Math.floor(p.x / CELL));
      const y0 = Math.max(0, Math.floor(p.y / CELL));
      const x1 = Math.min(iceState.gw - 1, Math.floor((p.x + pw - 1) / CELL));
      const y1 = Math.min(iceState.gh - 1, Math.floor((p.y + ph - 1) / CELL));
      for (let gy = y0; gy <= y1; gy++) {
        const row = gy * iceState.gw;
        for (let gx = x0; gx <= x1; gx++) iceState.mask[row + gx] = 1;
      }
      ictx.save();
      ictx.beginPath();
      ictx.rect(p.x, p.y, pw, ph);
      ictx.clip();
      const grad = ictx.createLinearGradient(p.x, p.y, p.x, p.y + ph);
      grad.addColorStop(0, "#bae6fd");
      grad.addColorStop(0.18, "#38bdf8");
      grad.addColorStop(0.65, "#0284c7");
      grad.addColorStop(1, "#075985");
      ictx.fillStyle = grad;
      ictx.fillRect(p.x, p.y, pw, ph);
      ictx.fillStyle = "rgba(224, 242, 254, 0.14)";
      for (let fx = p.x - ph; fx < p.x + pw + ph; fx += 110) {
        ictx.beginPath();
        ictx.moveTo(fx, p.y + ph);
        ictx.lineTo(fx + ph * 0.45, p.y);
        ictx.lineTo(fx + ph * 0.45 + 34, p.y);
        ictx.lineTo(fx + 34, p.y + ph);
        ictx.closePath();
        ictx.fill();
      }
      ictx.strokeStyle = "rgba(240, 249, 255, 0.28)";
      ictx.lineWidth = 1.5;
      ictx.beginPath();
      for (let cx = p.x + 45; cx < p.x + pw - 30; cx += 135) {
        for (let cy = p.y + 18; cy < p.y + ph - 10; cy += 85) {
          ictx.moveTo(cx - 22, cy - 8);
          ictx.lineTo(cx, cy + 4);
          ictx.lineTo(cx + 26, cy - 6);
          ictx.moveTo(cx, cy + 4);
          ictx.lineTo(cx + 9, cy + 20);
        }
      }
      ictx.stroke();
      ictx.fillStyle = "rgba(240, 249, 255, 0.90)";
      ictx.fillRect(p.x, p.y, pw, Math.min(5, ph * 0.28));
      ictx.strokeStyle = "rgba(186, 230, 253, 0.75)";
      ictx.lineWidth = 2;
      ictx.strokeRect(p.x + 1, p.y + 1, pw - 2, ph - 2);
      ictx.restore();
    }
    if (Array.isArray(iceCarves)) {
      for (const c of iceCarves) {
        window._carveClientIce(c.x, c.y, c.r, c.s || 1);
      }
    }
    iceState._lastCarveAt = 0;
  };
  window._addClientIceRect = function(x, y, pw, ph) {
    const w = WORLD_W || 1600;
    const h = WORLD_H || 800;
    if (!iceState.hasIce || !iceState.mask || !iceState.canvas || iceState.canvas.width !== w || iceState.canvas.height !== h) {
      iceState.gw = Math.ceil(w / CELL);
      iceState.gh = Math.ceil(h / CELL);
      iceState.mask = new Uint8Array(iceState.gw * iceState.gh);
      iceState.regions = [];
      if (!iceState.canvas) iceState.canvas = document.createElement("canvas");
      iceState.canvas.width = w;
      iceState.canvas.height = h;
      iceState.ctx = iceState.canvas.getContext("2d");
      iceState.ctx.clearRect(0, 0, w, h);
      iceState.hasIce = true;
    }
    if (!iceState.regions) iceState.regions = [];
    _addIceRegion(iceState.regions, x, y, pw, ph, w, h);
    const ictx = iceState.ctx;
    const x0 = Math.max(0, Math.floor(x / CELL));
    const y0 = Math.max(0, Math.floor(y / CELL));
    const x1 = Math.min(iceState.gw - 1, Math.floor((x + pw - 1) / CELL));
    const y1 = Math.min(iceState.gh - 1, Math.floor((y + ph - 1) / CELL));
    for (let gy = y0; gy <= y1; gy++) {
      const row = gy * iceState.gw;
      for (let gx = x0; gx <= x1; gx++) iceState.mask[row + gx] = 1;
    }
    ictx.save();
    ictx.beginPath();
    ictx.rect(x, y, pw, ph);
    ictx.clip();
    const grad = ictx.createLinearGradient(x, y, x, y + ph);
    grad.addColorStop(0, "#bae6fd");
    grad.addColorStop(0.18, "#38bdf8");
    grad.addColorStop(0.65, "#0284c7");
    grad.addColorStop(1, "#075985");
    ictx.fillStyle = grad;
    ictx.fillRect(x, y, pw, ph);
    ictx.fillStyle = "rgba(224, 242, 254, 0.14)";
    for (let fx = x - ph; fx < x + pw + ph; fx += 110) {
      ictx.beginPath();
      ictx.moveTo(fx, y + ph);
      ictx.lineTo(fx + ph * 0.45, y);
      ictx.lineTo(fx + ph * 0.45 + 34, y);
      ictx.lineTo(fx + 34, y + ph);
      ictx.closePath();
      ictx.fill();
    }
    ictx.strokeStyle = "rgba(240, 249, 255, 0.28)";
    ictx.lineWidth = 1.5;
    ictx.beginPath();
    const cx = x + pw * 0.5, cy = y + ph * 0.5;
    ictx.moveTo(cx - pw * 0.22, cy - ph * 0.14);
    ictx.lineTo(cx, cy + ph * 0.08);
    ictx.lineTo(cx + pw * 0.26, cy - ph * 0.1);
    ictx.stroke();
    ictx.fillStyle = "rgba(240, 249, 255, 0.90)";
    ictx.fillRect(x, y, pw, Math.min(5, ph * 0.28));
    ictx.strokeStyle = "rgba(186, 230, 253, 0.75)";
    ictx.lineWidth = 2;
    ictx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
    ictx.restore();
    iceState._ver++;
    iceState._lastCarveAt = 0;
    iceState._lastBmpAt = 0;
    if (iceState._bmp) {
      try { iceState._bmp.close(); } catch {}
      iceState._bmp = null;
      iceState._bmpVer = -1;
    }
  };
})();
(function initLobbyCharPreviews() {
  let rafId = null;
  const perkLabel = (id) => {
    switch (id || "none") {
      case "tank": return "Tank";
      case "assassin": return "Assassin";
      case "acrobat": return "Acrobat";
      case "scavenger": return "Scavenger";
      case "sprinter": return "Sprinter";
      case "vampire": return "Vampire";
      case "martial_artist": return "Martial Artist";
      case "demolition": return "Demolition";
      case "ninja": return "Ninja";
      default: return "Survivor";
    }
  };
  const makeFakeFighter = (p, facingRight, overridePerk, idPrefix = "lobby_prev_") => ({
    id: idPrefix + (p.id || "x"),
    name: p.name || "Player",
    color: p.color || (facingRight ? "#ed4245" : "#5865F2"),
    team: p.team || (facingRight ? "red" : "blue"),
    charType: p.charType || "classic",
    hat: p.charHat || p.hat || "none",
    aura: p.charAura || p.aura || "none",
    perk: overridePerk || p.perk || "none",
    angle: facingRight ? 0 : Math.PI,
    facing: facingRight ? 1 : -1,
    grounded: true,
    dx: 0,
    dy: 0,
    w: 32,
    h: 50,
    health: 100,
    maxHealth: 100,
    weapon: null,
    _hideWeapon: true,
    _lobbyPreview: true,
    isDead: false,
    isCrouching: false,
    anim: "",
    animT: 0,
    jg: false,
    phantom: 0,
    buffAegis: 0,
    buffOverdrive: 0,
    buffAdrenaline: 0,
    debuffPoison: 0,
    debuffConfusion: 0
  });
  const drawMini = (cvs, p, facingRight, nowMs, overridePerk) => {
    if (!cvs || typeof drawCharacter !== "function") return;
    const w = 78, h = 88;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
      cvs.width = Math.round(w * dpr);
      cvs.height = Math.round(h * dpr);
    }
    const c = cvs.getContext("2d");
    const prevCtx = ctx;
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    c.translate(w * 0.5, h * 0.54);
    c.scale(1.42, 1.42);
    ctx = c;
    try {
      drawCharacter(-12, -25, makeFakeFighter(p, facingRight, overridePerk, "lobby_big_"), nowMs);
    } catch {}
    ctx = prevCtx;
    c.restore();
  };
  const drawBigSelf = (cvs, p, myTeam, nowMs, overridePerk) => {
    if (!cvs || !p || typeof drawCharacter !== "function") return;
    const rect = cvs.getBoundingClientRect();
    const cssW = Math.max(160, Math.round(rect.width || 240));
    const cssH = Math.max(180, Math.round(rect.height || 260));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(cssW * dpr), th = Math.round(cssH * dpr);
    if (cvs.width !== tw || cvs.height !== th) {
      cvs.width = tw;
      cvs.height = th;
    }
    const c = cvs.getContext("2d");
    const prevCtx = ctx;
    const facingRight = myTeam !== "blue";
    const scale = Math.min(4.2, Math.max(2.8, cssH / 62));
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, cssW, cssH);
    const cx = cssW * 0.5;
    const cy = cssH * 0.55;
    // Soft platform shadow
    c.fillStyle = myTeam === "red" ? "rgba(239,68,68,0.18)" : myTeam === "blue" ? "rgba(59,130,246,0.18)" : "rgba(148,163,184,0.16)";
    c.beginPath();
    c.ellipse(cx, cy + 27 * scale, 26 * scale, 5.5 * scale, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(0,0,0,0.4)";
    c.beginPath();
    c.ellipse(cx, cy + 27 * scale, 18 * scale, 3.8 * scale, 0, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.translate(cx, cy);
    c.scale(scale, scale);
    ctx = c;
    try {
      drawCharacter(-12, -25, makeFakeFighter(p, facingRight, overridePerk, "lobby_big_"), nowMs);
    } catch {}
    ctx = prevCtx;
    c.restore();
    c.restore();
  };
  let lastLobbyTick = 0;
  const tick = (nowMs) => {
    const ov = document.getElementById("room-lobby-overlay");
    const st = window._lobbyPreviewState;
    if (!ov || ov.classList.contains("hidden") || !st) {
      rafId = null;
      return;
    }
    if (nowMs - lastLobbyTick < 33) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    lastLobbyTick = nowMs;
    const playerById = new Map();
    (st.info.players || []).forEach((p) => playerById.set(p.id, p));
    ov.querySelectorAll(".lobby-player-row[data-pid]").forEach((row) => {
      const pid = row.getAttribute("data-pid");
      const p = playerById.get(pid);
      const cvs = row.querySelector("canvas.p-char-preview");
      if (!p || !cvs) return;
      const team = row.getAttribute("data-team");
      const facingRight = team !== "blue";
      const overridePerk = row.classList.contains("is-me") ? window._lobbyLocalPerk : null;
      drawMini(cvs, p, facingRight, nowMs, overridePerk);
    });
    if (!(st.isTeamMode && st.myTeam === null) && st.meLobby) {
      drawBigSelf(document.getElementById("lobby-self-canvas"), st.meLobby, st.myTeam, nowMs, window._lobbyLocalPerk);
    }
    rafId = requestAnimationFrame(tick);
  };
  window._ensureLobbyCharPreviewLoop = () => {
    if (!rafId) rafId = requestAnimationFrame(tick);
  };
})();
(function initChatAutocomplete() {
  const input = document.getElementById("chatInput");
  const box = document.getElementById("chat-autocomplete");
  if (!input || !box) return;
  const COMMANDS = [
    { cmd: "/pause", desc: "Freeze match & timer", needsArg: false },
    { cmd: "/unpause", desc: "Resume match", needsArg: false },
    { cmd: "/restart", desc: "Restart current round", needsArg: false },
    { cmd: "/reset", desc: "Reset scores & restart", needsArg: false },
    { cmd: "/end", desc: "End match & return to lobby", needsArg: false },
    { cmd: "/map", desc: "Change map (/map <id>)", needsArg: true },
    { cmd: "/score", desc: "Set team score (/score <r> <b>)", needsArg: true },
    { cmd: "/swap", desc: "Swap red & blue teams", needsArg: false },
    { cmd: "/move", desc: "Move player (/move <name> <team>)", needsArg: true },
    { cmd: "/kick", desc: "Kick player or bot (/kick <name>)", needsArg: true },
    { cmd: "/say", desc: "Broadcast referee message", needsArg: true },
    { cmd: "/help", desc: "List admin commands", needsArg: false }
  ];
  let items = [];
  let activeIdx = 0;
  const close = () => {
    items = [];
    activeIdx = 0;
    box.style.display = "none";
    box.innerHTML = "";
  };
  const getMatches = (val) => {
    if (!val.startsWith("/")) return [];
    const endsSpace = /\s$/.test(val);
    const parts = val.trim().split(/\s+/);
    const cmdLow = (parts[0] || "").toLowerCase();
    // Argument suggestions
    if (parts.length >= 2 || (parts.length === 1 && endsSpace)) {
      if (cmdLow === "/map") {
        const q = (endsSpace && parts.length === 1 ? "" : parts.slice(1).join(" ")).toLowerCase();
        const maps = Array.isArray(window._roomMapList) ? window._roomMapList : [];
        return maps
          .filter((m) => !q || String(m.id).toLowerCase().includes(q) || String(m.name || "").toLowerCase().includes(q))
          .slice(0, 12)
          .map((m) => ({ label: m.id, desc: m.name || m.id, insert: `/map ${m.id}`, complete: true }));
      }
      if (cmdLow === "/move" && (parts.length === 2 && endsSpace || parts.length === 3)) {
        const q = (endsSpace && parts.length === 2 ? "" : parts[2] || "").toLowerCase();
        return [
          { label: "red", desc: "Red team", insert: `/move ${parts[1]} red`, complete: true },
          { label: "blue", desc: "Blue team", insert: `/move ${parts[1]} blue`, complete: true },
          { label: "spec", desc: "Spectator", insert: `/move ${parts[1]} spec`, complete: true }
        ].filter((t) => !q || t.label.startsWith(q));
      }
      if (cmdLow === "/move" || cmdLow === "/kick") {
        const q = (endsSpace && parts.length === 1 ? "" : parts[1] || "").toLowerCase();
        const players = Array.isArray(window._roomPlayers) ? window._roomPlayers : [];
        return players
          .filter((p) => !q || String(p.name || "").toLowerCase().includes(q))
          .slice(0, 10)
          .map((p) => {
            const safeName = String(p.name || "").replace(/\s+/g, "");
            return {
              label: p.name,
              desc: p.isBot ? "Bot" : (p.team ? p.team.toUpperCase() : "SPEC"),
              insert: cmdLow === "/move" ? `/move ${safeName} ` : `/kick ${safeName}`,
              complete: cmdLow === "/kick"
            };
          });
      }
      return [];
    }
    // Command suggestions
    return COMMANDS
      .filter((c) => c.cmd.startsWith(cmdLow))
      .map((c) => ({
        label: c.cmd,
        desc: c.desc,
        insert: c.needsArg ? c.cmd + " " : c.cmd,
        complete: !c.needsArg
      }));
  };
  const render = () => {
    if (!items.length) {
      close();
      return;
    }
    if (activeIdx >= items.length) activeIdx = 0;
    if (activeIdx < 0) activeIdx = items.length - 1;
    box.innerHTML = "";
    items.forEach((it, idx) => {
      const div = document.createElement("div");
      div.className = "chat-ac-item" + (idx === activeIdx ? " active" : "");
      div.innerHTML = `<span class="chat-ac-cmd"></span><span class="chat-ac-desc"></span>`;
      div.querySelector(".chat-ac-cmd").textContent = it.label;
      div.querySelector(".chat-ac-desc").textContent = it.desc;
      div.addEventListener("mousedown", (e) => {
        e.preventDefault();
        activeIdx = idx;
        applySelection(false);
      });
      box.appendChild(div);
    });
    box.style.display = "block";
    const activeEl = box.children[activeIdx];
    if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
  };
  const applySelection = (fromEnter) => {
    const it = items[activeIdx];
    if (!it) return false;
    if (fromEnter && input.value.trim() === it.insert.trim() && it.complete) {
      close();
      return false; // Let Enter send immediately
    }
    input.value = it.insert;
    if (it.complete && fromEnter) {
      close();
      return false; // Fill and send immediately on Enter
    }
    items = getMatches(input.value);
    activeIdx = 0;
    render();
    return true;
  };
  input.addEventListener("input", () => {
    items = getMatches(input.value);
    activeIdx = 0;
    render();
  });
  window._chatAcIsOpen = () => items.length > 0 && box.style.display !== "none";
  window._chatAcClose = close;
  window._chatAcMove = (delta) => {
    if (!window._chatAcIsOpen()) return false;
    activeIdx += delta;
    render();
    return true;
  };
  window._chatAcAccept = (fromEnter) => {
    if (!window._chatAcIsOpen()) return false;
    return applySelection(fromEnter);
  };
})();

(function initDmWeaponPicker() {
  const DM_WEAPONS = [
    ["ak47", "AK-47"], ["m4", "M4A1"], ["shotgun", "SHOTGUN"], ["awp", "AWP"],
    ["sks", "SKS"], ["lever", "WINCHESTER"], ["smg_m45", "M45 SMG"], ["smg_ppsh", "PPSH-41"]
  ];
  const savedWep = localStorage.getItem("ss_dm_weapon_v1") || "ak47";
  window._dmSelectedWeapon = DM_WEAPONS.some(([w]) => w === savedWep) ? savedWep : "ak47";
  let built = false;

  function buildGrid() {
    const grid = document.getElementById("dmWeaponGrid");
    if (!grid || built) return;
    built = true;
    grid.innerHTML = "";
    for (const [wt, label] of DM_WEAPONS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dm-wep-card" + (window._dmSelectedWeapon === wt ? " active" : "");
      btn.dataset.wep = wt;
      const cv = document.createElement("canvas");
      cv.width = 144;
      cv.height = 64;
      const mctx = cv.getContext("2d");
      if (mctx && typeof drawWeaponModel === "function") {
        const prevCtx = ctx;
        try {
          ctx = mctx;
          mctx.save();
          mctx.translate(72, 34);
          mctx.scale(1.55, 1.55);
          drawWeaponModel(wt, { ammo: 10 });
          mctx.restore();
        } catch (_) {} finally {
          ctx = prevCtx;
        }
      }
      const sp = document.createElement("span");
      sp.textContent = label;
      btn.appendChild(cv);
      btn.appendChild(sp);
      btn.onclick = () => {
        window._dmSelectedWeapon = wt;
        try { localStorage.setItem("ss_dm_weapon_v1", wt); } catch (_) {}
        if (socket) socket.emit("setDmLoadout", wt);
        grid.querySelectorAll(".dm-wep-card").forEach((c) => c.classList.toggle("active", c.dataset.wep === wt));
        const modal = document.getElementById("dm-weapon-modal");
        if (modal) modal.classList.add("hidden");
        _mutatorToast = { text: `LOADOUT: ${label}`, col: "#38bdf8", life: 70 };
        if (canvas) canvas.focus();
      };
      grid.appendChild(btn);
    }
  }

  window.toggleDmWeaponModal = (forceOpen) => {
    const modal = document.getElementById("dm-weapon-modal");
    if (!modal) return;
    buildGrid();
    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : modal.classList.contains("hidden");
    modal.classList.toggle("hidden", !shouldOpen);
    if (shouldOpen) {
      if (document.pointerLockElement === canvas && document.exitPointerLock) {
        _intentionalPointerUnlock = true;
        try { document.exitPointerLock(); } catch (_) {}
      }
      modal.querySelectorAll(".dm-wep-card").forEach((c) => c.classList.toggle("active", c.dataset.wep === window._dmSelectedWeapon));
    } else if (canvas) {
      canvas.focus();
    }
  };
})();
