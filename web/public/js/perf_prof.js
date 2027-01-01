// Toggleable live FPS / Frame Profiler (press F9 or set window.SS_PERF_LOG = true)
(function () {
  window.SS_PERF_LOG = false;
  window._charProf = { aura: 0, body: 0, head: 0, hat: 0, wep: 0, hatRaw: 0, miss: 0 };
  const frameProf = { n: 0, js: 0, maxJs: 0, pre: 0, bg: 0, world: 0, chars: 0, part: 0, rest: 0, hud: 0 };
  let overlayEl = null;

  function ensureOverlay() {
    if (overlayEl || typeof document === "undefined" || !document.body) return overlayEl;
    overlayEl = document.createElement("div");
    overlayEl.id = "ss-perf-overlay";
    overlayEl.style.cssText =
      "position:fixed;top:10px;left:10px;z-index:99998;pointer-events:none;" +
      "background:rgba(10,13,22,0.86);color:#e2e8f0;border:1px solid rgba(250,204,21,0.38);" +
      "border-radius:8px;padding:7px 10px;font:600 11px/1.45 Consolas,monospace;" +
      "white-space:pre;display:none;box-shadow:0 6px 20px rgba(0,0,0,0.45);";
    document.body.appendChild(overlayEl);
    return overlayEl;
  }

  function resetCounters() {
    frameProf.n = frameProf.js = frameProf.maxJs = frameProf.pre = frameProf.bg =
      frameProf.world = frameProf.chars = frameProf.part = frameProf.rest = frameProf.hud = 0;
    const cp = window._charProf;
    cp.aura = cp.body = cp.head = cp.hat = cp.wep = cp.hatRaw = cp.miss = 0;
  }

  window.SSPerf = {
    toggle: function (force) {
      window.SS_PERF_LOG = typeof force === "boolean" ? force : !window.SS_PERF_LOG;
      resetCounters();
      const el = ensureOverlay();
      if (el) el.style.display = window.SS_PERF_LOG ? "block" : "none";
      if (window.SS_PERF_LOG && el) el.textContent = "FPS-PROF: bekleniyor... (F9 kapat)";
      console.log(`[FPS-PROF] ${window.SS_PERF_LOG ? "ON (F9 ile kapat)" : "OFF"}`);
    },
    recordFrame: function (p0, pBg0, pBg1, pChar0, pPart0, pPart1, pHud0, pEnd) {
      const jsMs = pEnd - p0;
      frameProf.n++;
      frameProf.js += jsMs;
      if (jsMs > frameProf.maxJs) frameProf.maxJs = jsMs;
      frameProf.pre += (pBg0 - p0);
      frameProf.bg += (pBg1 - pBg0);
      frameProf.world += (pChar0 - pBg1);
      frameProf.chars += (pPart0 - pChar0);
      frameProf.part += (pPart1 - pPart0);
      frameProf.rest += (pHud0 - pPart1);
      frameProf.hud += (pEnd - pHud0);
    },
    flushSecond: function (fps, mapId, fightersCount, particlesCount, projCount) {
      if (!window.SS_PERF_LOG || frameProf.n <= 0) {
        if (overlayEl && overlayEl.style.display !== "none" && !window.SS_PERF_LOG) {
          overlayEl.style.display = "none";
        }
        return;
      }
      const k = 1 / frameProf.n;
      const cp = window._charProf;
      const bodyOnly = Math.max(0, cp.body - cp.head) * k;
      const headOnly = Math.max(0, cp.head - cp.hat) * k;
      const line =
        `[FPS-PROF] fps=${fps} | JS=${(frameProf.js * k).toFixed(2)}/${frameProf.maxJs.toFixed(1)}ms | ` +
        `pre=${(frameProf.pre * k).toFixed(2)} bg=${(frameProf.bg * k).toFixed(2)} world=${(frameProf.world * k).toFixed(2)} ` +
        `chars=${(frameProf.chars * k).toFixed(2)} [au=${(cp.aura * k).toFixed(2)} bd=${bodyOnly.toFixed(2)} hd=${headOnly.toFixed(2)} ht=${(cp.hat * k).toFixed(2)}(r=${(cp.hatRaw * k).toFixed(1)}) wp=${(cp.wep * k).toFixed(2)}] ` +
        `part=${(frameProf.part * k).toFixed(2)} rest=${(frameProf.rest * k).toFixed(2)} hud=${(frameProf.hud * k).toFixed(2)} | ` +
        `map=${mapId || "?"} f=${fightersCount} p=${particlesCount} proj=${projCount} miss=${cp.miss}/s`;
      console.log(line);
      const el = ensureOverlay();
      if (el) {
        el.style.display = "block";
        el.textContent =
          `FPS: ${fps}  |  JS: ${(frameProf.js * k).toFixed(2)} / ${frameProf.maxJs.toFixed(1)} ms  (F9)\n` +
          `pre:${(frameProf.pre * k).toFixed(2)}  bg:${(frameProf.bg * k).toFixed(2)}  wld:${(frameProf.world * k).toFixed(2)}  part:${(frameProf.part * k).toFixed(2)}  rest:${(frameProf.rest * k).toFixed(2)}  hud:${(frameProf.hud * k).toFixed(2)}\n` +
          `chr:${(frameProf.chars * k).toFixed(2)} [au:${(cp.aura * k).toFixed(2)} bd:${bodyOnly.toFixed(2)} hd:${headOnly.toFixed(2)} ht:${(cp.hat * k).toFixed(2)} wp:${(cp.wep * k).toFixed(2)}]\n` +
          `map:${mapId || "?"}  f:${fightersCount}  p:${particlesCount}  proj:${projCount}  miss:${cp.miss}/s`;
      }
      resetCounters();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("keydown", function (e) {
      if (e.key === "F9" && !e.repeat) {
        e.preventDefault();
        window.SSPerf.toggle();
      }
    });
  }
})();
