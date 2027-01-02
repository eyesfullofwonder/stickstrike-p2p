// Toggleable live FPS / Frame Profiler (press F9 or set window.SS_PERF_LOG = true)
(function () {
  window.SS_PERF_LOG = false;
  window._charProf = { aura: 0, body: 0, head: 0, hat: 0, wep: 0, hatRaw: 0, miss: 0 };
  const frameProf = { n: 0, js: 0, maxJs: 0, pre: 0, bg: 0, world: 0, chars: 0, part: 0, rest: 0, hud: 0 };
  const frameDeltas = [];
  let lastFrameStart = 0;
  let benchActive = false;
  const benchJs = [];
  const benchFrame = [];
  let overlayEl = null;

  function percentile(sorted, p) {
    if (!sorted.length) return 0;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
    return sorted[idx];
  }

  function summarizeDeltas(deltas) {
    if (!deltas.length) return { p50: 0, p95: 0, p99: 0, missed: 0, missedPct: 0, thresh: 0 };
    const sorted = deltas.slice().sort((a, b) => a - b);
    const p50 = percentile(sorted, 50);
    const p95 = percentile(sorted, 95);
    const p99 = percentile(sorted, 99);
    const thresh = Math.max(4, p50 * 1.5);
    let missed = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i] > thresh) missed++;
    }
    return { p50, p95, p99, missed, missedPct: (missed * 100) / sorted.length, thresh };
  }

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
    frameDeltas.length = 0;
    const cp = window._charProf;
    cp.aura = cp.body = cp.head = cp.hat = cp.wep = cp.hatRaw = cp.miss = 0;
  }

  window.SSPerf = {
    toggle: function (force) {
      window.SS_PERF_LOG = typeof force === "boolean" ? force : !window.SS_PERF_LOG;
      lastFrameStart = 0;
      resetCounters();
      const el = ensureOverlay();
      if (el) el.style.display = window.SS_PERF_LOG ? "block" : "none";
      if (window.SS_PERF_LOG && el) el.textContent = "FPS-PROF: bekleniyor... (F9 kapat)";
      console.log(`[FPS-PROF] ${window.SS_PERF_LOG ? "ON (F9 ile kapat)" : "OFF"}`);
    },
    startBench: function () {
      window.SS_PERF_LOG = true;
      benchActive = true;
      benchJs.length = 0;
      benchFrame.length = 0;
      lastFrameStart = 0;
      resetCounters();
    },
    stopBench: function () {
      benchActive = false;
      const n = benchJs.length;
      let jsSum = 0, jsMax = 0;
      for (let i = 0; i < n; i++) {
        jsSum += benchJs[i];
        if (benchJs[i] > jsMax) jsMax = benchJs[i];
      }
      const jsSorted = benchJs.slice().sort((a, b) => a - b);
      const fd = summarizeDeltas(benchFrame);
      return {
        frames: n,
        jsAvg: n ? jsSum / n : 0,
        jsP95: percentile(jsSorted, 95),
        jsMax: jsMax,
        frameP50: fd.p50,
        frameP95: fd.p95,
        frameP99: fd.p99,
        missedFrames: fd.missed,
        missedPct: fd.missedPct,
        missedThresholdMs: fd.thresh
      };
    },
    recordFrame: function (p0, pBg0, pBg1, pChar0, pPart0, pPart1, pHud0, pEnd) {
      const jsMs = pEnd - p0;
      if (lastFrameStart > 0) {
        const dtMs = p0 - lastFrameStart;
        if (dtMs > 0 && dtMs < 500) {
          frameDeltas.push(dtMs);
          if (benchActive) benchFrame.push(dtMs);
        }
      }
      lastFrameStart = p0;
      if (benchActive) benchJs.push(jsMs);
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
      const fd = summarizeDeltas(frameDeltas);
      const line =
        `[FPS-PROF] fps=${fps} | JS=${(frameProf.js * k).toFixed(2)}/${frameProf.maxJs.toFixed(1)}ms | ` +
        `dt p50=${fd.p50.toFixed(2)} p95=${fd.p95.toFixed(2)} p99=${fd.p99.toFixed(2)}ms missF=${fd.missedPct.toFixed(1)}% | ` +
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
          `dt p50:${fd.p50.toFixed(2)}  p95:${fd.p95.toFixed(2)}  p99:${fd.p99.toFixed(2)} ms  miss:${fd.missedPct.toFixed(1)}%\n` +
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
      } else if (e.key === "F8" && !e.repeat) {
        e.preventDefault();
        window.SS_HITBOX_DEBUG = !window.SS_HITBOX_DEBUG;
        console.log(`[HITBOX] ${window.SS_HITBOX_DEBUG ? "ON (F8 ile kapat)" : "OFF"}`);
      }
    });
  }
})();
