const Cosmetics = {
  _ink: "#0d0f17",
  _roundRect: function(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  },
  _drawStar4: function(ctx, x, y, outerR, innerR, rot) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = i * Math.PI / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  _drawStar5: function(ctx, x, y, outerR, innerR, rot) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  _drawHeartShape: function(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s * 0.9, y - s * 0.2, x - s * 0.85, y - s * 1.05, x, y - s * 0.42);
    ctx.bezierCurveTo(x + s * 0.85, y - s * 1.05, x + s * 0.9, y - s * 0.2, x, y + s * 0.35);
    ctx.closePath();
  },
  // =====================================================================
  // HATS (13 total — anchored for Tactical Chibi head top at y = -26)
  // =====================================================================
  _hatSpriteCache: new Map(),
  _ANIMATED_HATS: new Set(["rgb"]),
  drawHat: function(ctx, hatType, color, facingLeft, time, forceSpriteCache) {
    if (!hatType || hatType === "none") return;
    // Use crisp raw vector when magnified (Customize preview / thumbnails) and 2x sprite cache in-game for 144 FPS
    const _hT0 = (typeof window !== "undefined" && window.SS_PERF_LOG) ? performance.now() : 0;
    let allowCache = !this._ANIMATED_HATS.has(hatType) && typeof document !== "undefined";
    if (allowCache && !forceSpriteCache) {
      const tr = ctx.getTransform ? ctx.getTransform() : null;
      if (tr && Math.hypot(tr.a, tr.b) > 2.2) allowCache = false;
    }
    if (allowCache) {
      const key = `${hatType}|${color || "#ed4245"}|${facingLeft ? 1 : 0}`;
      let entry = this._hatSpriteCache.get(key);
      if (!entry) {
        if (typeof window !== "undefined" && window._charProf) window._charProf.miss++;
        const spr = document.createElement("canvas");
        spr.width = 160;
        spr.height = 160;
        const sctx = spr.getContext("2d");
        sctx.save();
        sctx.scale(2, 2);
        sctx.translate(40, 64);
        this._drawHatRaw(sctx, hatType, color, facingLeft, 0);
        sctx.restore();
        entry = { canvas: spr, bmp: null };
        if (typeof createImageBitmap === "function") {
          createImageBitmap(spr).then((b) => { entry.bmp = b; }).catch(() => {});
        }
        if (this._hatSpriteCache.size > 300) {
          for (const v of this._hatSpriteCache.values()) {
            if (v && v.bmp && v.bmp.close) v.bmp.close();
          }
          this._hatSpriteCache.clear();
        }
        this._hatSpriteCache.set(key, entry);
      }
      ctx.drawImage(entry.bmp || entry.canvas, -40, -64, 80, 80);
      if (_hT0 && window._charProf) window._charProf.hat += performance.now() - _hT0;
      return;
    }
    this._drawHatRaw(ctx, hatType, color, facingLeft, time);
    if (_hT0 && window._charProf) {
      window._charProf.hat += performance.now() - _hT0;
      window._charProf.hatRaw++;
    }
  },
  _drawHatRaw: function(ctx, hatType, color, facingLeft, time) {
    if (!hatType || hatType === "none") return;
    const ink = this._ink;
    const accent = color || "#ed4245";
    const t = (time || 0) * 1e-3;
    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    if (hatType === "cap") {
      const darkC = typeof shadeColor === "function" ? shadeColor(accent, -0.35) : "#991b1b";
      const deepC = typeof shadeColor === "function" ? shadeColor(accent, -0.48) : "#7f1d1d";
      const lightC = typeof shadeColor === "function" ? shadeColor(accent, 0.28) : "#f87171";
      const domePath = () => {
        ctx.beginPath();
        ctx.moveTo(-11.8, -22.2);
        ctx.bezierCurveTo(-12.6, -34.2, -4.2, -37.2, 1.6, -36.5);
        ctx.bezierCurveTo(8.8, -35.6, 12.2, -29.8, 11.6, -22.5);
        ctx.quadraticCurveTo(0, -24.5, -11.8, -22.2);
        ctx.closePath();
      };
      const slateGrad = ctx.createLinearGradient(-4, -37, 11, -22);
      slateGrad.addColorStop(0, "#64748b");
      slateGrad.addColorStop(0.55, "#475569");
      slateGrad.addColorStop(1, "#273142");
      domePath();
      ctx.fillStyle = slateGrad;
      ctx.fill();
      ctx.save();
      domePath();
      ctx.clip();
      const redGrad = ctx.createLinearGradient(-13, -36, -3, -22);
      redGrad.addColorStop(0, lightC);
      redGrad.addColorStop(0.45, accent);
      redGrad.addColorStop(1, darkC);
      ctx.fillStyle = redGrad;
      ctx.beginPath();
      ctx.moveTo(-13, -21);
      ctx.lineTo(-13, -38);
      ctx.lineTo(-1.0, -38);
      ctx.quadraticCurveTo(-5.8, -30.5, -5.0, -21);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-1.0, -36.8);
      ctx.quadraticCurveTo(-5.8, -30.5, -5.0, -22);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(0.2, -36.5);
      ctx.quadraticCurveTo(-4.4, -30.2, -3.7, -22.5);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.24)";
      ctx.beginPath();
      ctx.ellipse(3.6, -32.0, 4.6, 1.7, 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(11,13,20,0.25)";
      ctx.fillRect(-12, -25.0, 25, 2.5);
      ctx.restore();
      domePath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(-1.2, -36.6, 2.3, 1.45, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.arc(-0.6, -37.0, 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = deepC;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.moveTo(-5.0, -23.4);
      ctx.quadraticCurveTo(6.8, -27.4, 18.8, -20.8);
      ctx.quadraticCurveTo(17.6, -18.2, 13.8, -19.2);
      ctx.quadraticCurveTo(5.4, -21.8, -3.4, -20.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const billGrad = ctx.createLinearGradient(-4, -26, 18, -20);
      billGrad.addColorStop(0, darkC);
      billGrad.addColorStop(0.55, accent);
      billGrad.addColorStop(1, darkC);
      ctx.fillStyle = billGrad;
      ctx.beginPath();
      ctx.moveTo(-5.0, -23.4);
      ctx.quadraticCurveTo(7.2, -27.5, 18.4, -21.2);
      ctx.quadraticCurveTo(8.5, -23.4, -3.8, -21.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-1.2, -23.4);
      ctx.quadraticCurveTo(7.5, -25.6, 15.2, -21.8);
      ctx.stroke();
    } else if (hatType === "cowboy") {
      // Wild West Stetson cowboy hat: rolled-up side wings, low front dip, tall pinched crown & brass buckle
      const brimG = ctx.createLinearGradient(-22, -32, 22, -18);
      brimG.addColorStop(0, "#7c2d12");
      brimG.addColorStop(0.28, "#b45309");
      brimG.addColorStop(0.55, "#d97706");
      brimG.addColorStop(0.82, "#b45309");
      brimG.addColorStop(1, "#7c2d12");
      ctx.fillStyle = brimG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.95;
      ctx.beginPath();
      ctx.moveTo(-21.6, -29.2);
      ctx.bezierCurveTo(-22.2, -23.0, -13.0, -19.5, 2.5, -18.6);
      ctx.bezierCurveTo(15.5, -18.2, 21.8, -22.2, 20.6, -27.8);
      ctx.bezierCurveTo(19.6, -31.2, 15.2, -30.5, 11.2, -27.8);
      ctx.quadraticCurveTo(0, -25.8, -11.5, -28.0);
      ctx.bezierCurveTo(-16.2, -30.6, -20.8, -32.2, -21.6, -29.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const valleyG = ctx.createLinearGradient(-19, -29, 19, -20);
      valleyG.addColorStop(0, "#b45309");
      valleyG.addColorStop(0.5, "#f59e0b");
      valleyG.addColorStop(1, "#d97706");
      ctx.fillStyle = valleyG;
      ctx.beginPath();
      ctx.moveTo(-19.5, -28.8);
      ctx.bezierCurveTo(-13.5, -23.8, 12.0, -23.0, 18.6, -27.6);
      ctx.bezierCurveTo(14.5, -20.6, -12.5, -20.8, -19.5, -28.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(69, 26, 3, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-15.5, -22.6); ctx.quadraticCurveTo(2.0, -19.4, 15.8, -22.2);
      ctx.stroke();
      const crownPath = () => {
        ctx.beginPath();
        ctx.moveTo(-11.4, -24.2);
        ctx.bezierCurveTo(-11.8, -32.5, -9.8, -40.8, -5.2, -41.6);
        ctx.quadraticCurveTo(-0.4, -37.6, 4.4, -40.4);
        ctx.bezierCurveTo(8.8, -39.6, 10.2, -32.0, 10.8, -24.2);
        ctx.quadraticCurveTo(0, -21.6, -11.4, -24.2);
        ctx.closePath();
      };
      const crownG = ctx.createLinearGradient(-12, -41, 11, -24);
      crownG.addColorStop(0, "#78350f");
      crownG.addColorStop(0.32, "#b45309");
      crownG.addColorStop(0.65, "#d97706");
      crownG.addColorStop(1, "#92400e");
      crownPath();
      ctx.fillStyle = crownG;
      ctx.fill();
      ctx.save();
      crownPath();
      ctx.clip();
      ctx.fillStyle = "rgba(69, 26, 3, 0.48)";
      ctx.beginPath(); ctx.ellipse(-0.4, -38.8, 4.4, 2.8, 0.08, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(69, 26, 3, 0.24)";
      ctx.beginPath(); ctx.ellipse(2.2, -34.2, 3.6, 3.2, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(254, 243, 199, 0.28)";
      ctx.beginPath(); ctx.ellipse(5.8, -33.2, 2.6, 4.6, -0.18, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      crownPath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.95;
      ctx.stroke();
      ctx.fillStyle = "#451a03";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-11.2, -27.4);
      ctx.quadraticCurveTo(0, -25.0, 10.6, -27.4);
      ctx.lineTo(10.8, -24.0);
      ctx.quadraticCurveTo(0, -21.6, -11.4, -24.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const buckG = ctx.createLinearGradient(1.8, -28, 7.8, -22);
      buckG.addColorStop(0, "#fef08a");
      buckG.addColorStop(0.55, "#f59e0b");
      buckG.addColorStop(1, "#b45309");
      ctx.fillStyle = buckG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      this._roundRect(ctx, 2.0, -27.8, 5.6, 4.6, 1.0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#451a03";
      this._roundRect(ctx, 3.3, -26.6, 3.0, 2.2, 0.4);
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(3.3, -25.5); ctx.lineTo(4.9, -25.5); ctx.stroke();
    } else if (hatType === "halo") {
      // Static radiant 3D golden torus halo + soft aura glow & 3 sparkles
      const auraG = ctx.createRadialGradient(0, -35.8, 2, 0, -35.8, 18.5);
      auraG.addColorStop(0, "rgba(254, 240, 138, 0.42)");
      auraG.addColorStop(0.55, "rgba(250, 204, 21, 0.16)");
      auraG.addColorStop(1, "rgba(250, 204, 21, 0.0)");
      ctx.fillStyle = auraG;
      ctx.beginPath(); ctx.ellipse(0, -35.8, 19.5, 8.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 6.2;
      ctx.beginPath(); ctx.ellipse(0, -35.8, 13.8, 4.0, 0, 0, Math.PI * 2); ctx.stroke();
      const ringG = ctx.createLinearGradient(-14, -40, 14, -31);
      ringG.addColorStop(0, "#f59e0b");
      ringG.addColorStop(0.32, "#fde047");
      ringG.addColorStop(0.55, "#fef9c3");
      ringG.addColorStop(0.82, "#f59e0b");
      ringG.addColorStop(1, "#d97706");
      ctx.strokeStyle = ringG;
      ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.ellipse(0, -35.8, 13.8, 4.0, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.ellipse(0, -36.4, 12.6, 3.3, 0, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -36.2, 13.0, 3.5, 0, Math.PI * 1.15, Math.PI * 1.78); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#fef9c3";
      this._drawStar4(ctx, 11.8, -42.4, 3.2, 0.9);
      this._drawStar4(ctx, 15.8, -39.6, 1.8, 0.55);
      this._drawStar4(ctx, -12.6, -30.6, 2.0, 0.6);
    } else if (hatType === "mohawk") {
      const darkC = typeof shadeColor === "function" ? shadeColor(accent, -0.4) : "#9f1239";
      const lightC = typeof shadeColor === "function" ? shadeColor(accent, 0.42) : "#fda4af";
      const traceOuter = () => {
        ctx.beginPath();
        ctx.moveTo(-12.5, -21.5);
        ctx.quadraticCurveTo(-18.2, -25.8, -17.5, -29.8);
        ctx.quadraticCurveTo(-13.8, -29.2, -12.0, -30.0);
        ctx.quadraticCurveTo(-17.2, -34.5, -15.2, -39.5);
        ctx.quadraticCurveTo(-10.2, -36.5, -8.2, -35.8);
        ctx.quadraticCurveTo(-10.8, -43.5, -5.8, -47.8);
        ctx.quadraticCurveTo(-2.2, -41.5, -0.5, -39.5);
        ctx.quadraticCurveTo(1.2, -47.2, 6.2, -49.2);
        ctx.quadraticCurveTo(7.4, -42.5, 6.8, -38.8);
        ctx.quadraticCurveTo(12.2, -44.2, 15.6, -42.8);
        ctx.quadraticCurveTo(13.2, -36.2, 10.6, -33.2);
        ctx.quadraticCurveTo(14.8, -33.2, 16.0, -30.2);
        ctx.quadraticCurveTo(11.8, -27.2, 9.5, -24.0);
        ctx.quadraticCurveTo(0.2, -28.8, -12.5, -21.5);
        ctx.closePath();
      };
      const mGrad = ctx.createLinearGradient(-12, -48, 12, -22);
      mGrad.addColorStop(0, lightC);
      mGrad.addColorStop(0.45, accent);
      mGrad.addColorStop(1, darkC);
      traceOuter();
      ctx.fillStyle = mGrad;
      ctx.fill();
      ctx.save();
      traceOuter();
      ctx.clip();
      ctx.fillStyle = "rgba(30, 5, 15, 0.38)";
      ctx.beginPath();
      ctx.ellipse(0, -21.5, 16, 8.5, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
      ctx.beginPath();
      ctx.moveTo(-6.2, -35.5); ctx.quadraticCurveTo(-8.5, -42.0, -5.4, -46.2); ctx.quadraticCurveTo(-3.2, -41.0, -2.5, -36.5); ctx.closePath();
      ctx.moveTo(1.2, -38.2); ctx.quadraticCurveTo(2.4, -44.8, 5.6, -47.2); ctx.quadraticCurveTo(5.8, -41.2, 4.2, -36.8); ctx.closePath();
      ctx.moveTo(8.0, -35.5); ctx.quadraticCurveTo(11.5, -40.5, 14.2, -41.2); ctx.quadraticCurveTo(11.5, -36.0, 9.2, -32.8); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(30, 5, 15, 0.45)";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-8.2, -35.8); ctx.quadraticCurveTo(-5.5, -32.2, -4.2, -28.0);
      ctx.moveTo(-0.5, -39.5); ctx.quadraticCurveTo(0.8, -34.2, 0.6, -28.8);
      ctx.moveTo(6.8, -38.8); ctx.quadraticCurveTo(6.4, -33.5, 5.2, -28.5);
      ctx.stroke();
      ctx.restore();
      traceOuter();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
    } else if (hatType === "afro") {
      const traceAfro = () => {
        ctx.beginPath();
        ctx.moveTo(-13.8, -22.2);
        ctx.bezierCurveTo(-21.2, -24.5, -22.2, -33.8, -16.8, -37.8);
        ctx.bezierCurveTo(-19.5, -44.5, -12.8, -50.8, -5.8, -48.5);
        ctx.bezierCurveTo(-2.5, -53.8, 7.2, -53.5, 10.6, -47.2);
        ctx.bezierCurveTo(18.5, -46.8, 22.5, -37.5, 17.8, -31.2);
        ctx.bezierCurveTo(20.5, -26.5, 17.2, -21.8, 12.6, -22.4);
        ctx.quadraticCurveTo(0, -25.8, -13.8, -22.2);
        ctx.closePath();
      };
      const aGrad = ctx.createRadialGradient(-3, -44, 3, 0, -36, 24);
      aGrad.addColorStop(0, "#4b5563");
      aGrad.addColorStop(0.45, "#27272a");
      aGrad.addColorStop(1, "#111116");
      traceAfro();
      ctx.fillStyle = aGrad;
      ctx.fill();
      ctx.save();
      traceAfro();
      ctx.clip();
      ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
      ctx.beginPath();
      ctx.ellipse(0, -23.5, 19, 9.5, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
      ctx.beginPath();
      ctx.arc(-5.5, -43.5, 6.2, 0, Math.PI * 2);
      ctx.arc(3.5, -45.5, 5.8, 0, Math.PI * 2);
      ctx.arc(-11.5, -35.5, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.25;
      const curls = [[-9, -40, 3.8], [1, -43, 4.2], [9.5, -36, 3.8], [-3, -33, 4.0], [-12, -30, 3.2]];
      for (let ci = 0; ci < curls.length; ci++) {
        ctx.beginPath();
        ctx.arc(curls[ci][0], curls[ci][1], curls[ci][2], 3.2, 5.6);
        ctx.stroke();
      }
      ctx.restore();
      traceAfro();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.save();
      ctx.translate(12.2, -42.2);
      ctx.rotate(0.58);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      for (let tx = -3.6; tx <= 3.6; tx += 1.8) {
        ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, 5.8); ctx.stroke();
      }
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1.0;
      for (let tx = -3.6; tx <= 3.6; tx += 1.8) {
        ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, 5.4); ctx.stroke();
      }
      const pickG = ctx.createLinearGradient(-5, -10, 5, 1);
      pickG.addColorStop(0, "#fef08a");
      pickG.addColorStop(0.55, "#f59e0b");
      pickG.addColorStop(1, "#b45309");
      ctx.fillStyle = pickG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      this._roundRect(ctx, -4.8, -2.6, 9.6, 3.2, 1.2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2.2, -2.6);
      ctx.lineTo(-2.8, -8.8);
      ctx.quadraticCurveTo(0, -10.8, 2.8, -8.8);
      ctx.lineTo(2.2, -2.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (hatType === "crown") {
      const vGrad = ctx.createRadialGradient(0, -34, 2, 0, -30, 12);
      vGrad.addColorStop(0, "#ef4444");
      vGrad.addColorStop(0.65, "#b91c1c");
      vGrad.addColorStop(1, "#6b0f1a");
      ctx.fillStyle = vGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.ellipse(0, -29.8, 10.8, 7.6, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      const traceCrown = () => {
        ctx.beginPath();
        ctx.moveTo(-12.2, -24.0);
        ctx.lineTo(-15.2, -37.8);
        ctx.lineTo(-8.2, -32.2);
        ctx.lineTo(0, -42.2);
        ctx.lineTo(8.2, -32.2);
        ctx.lineTo(15.2, -37.8);
        ctx.lineTo(12.2, -24.0);
        ctx.quadraticCurveTo(0, -21.6, -12.2, -24.0);
        ctx.closePath();
      };
      const cGrad = ctx.createLinearGradient(-15, -42, 15, -22);
      cGrad.addColorStop(0, "#d97706");
      cGrad.addColorStop(0.32, "#fde047");
      cGrad.addColorStop(0.55, "#fef9c3");
      cGrad.addColorStop(0.78, "#f59e0b");
      cGrad.addColorStop(1, "#92400e");
      traceCrown();
      ctx.fillStyle = cGrad;
      ctx.fill();
      ctx.save();
      traceCrown();
      ctx.clip();
      ctx.fillStyle = "rgba(120, 53, 15, 0.28)";
      ctx.fillRect(-16, -43, 6.2, 22);
      ctx.fillRect(9.8, -43, 6.2, 22);
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.beginPath();
      ctx.moveTo(0, -42.2); ctx.lineTo(3.2, -27.5); ctx.lineTo(-0.8, -27.5); ctx.closePath();
      ctx.fill();
      ctx.restore();
      traceCrown();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      const rimG = ctx.createLinearGradient(-12, -27, 12, -22);
      rimG.addColorStop(0, "#b45309");
      rimG.addColorStop(0.5, "#fde047");
      rimG.addColorStop(1, "#92400e");
      ctx.fillStyle = rimG;
      ctx.beginPath();
      ctx.moveTo(-12.2, -27.0);
      ctx.quadraticCurveTo(0, -24.8, 12.2, -27.0);
      ctx.lineTo(11.9, -23.6);
      ctx.quadraticCurveTo(0, -21.4, -11.9, -23.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.lineWidth = 1.45;
      const tips = [[-15.2, -38.4, 2.0], [0, -43.0, 2.5], [15.2, -38.4, 2.0]];
      for (let ti = 0; ti < tips.length; ti++) {
        const [px, py, pr] = tips[ti];
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(px - 0.5, py - 0.6, pr * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fef08a";
      }
      const rubyG = ctx.createLinearGradient(-3, -35, 3, -27);
      rubyG.addColorStop(0, "#fca5a5");
      rubyG.addColorStop(0.45, "#ef4444");
      rubyG.addColorStop(1, "#991b1b");
      ctx.fillStyle = rubyG;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -35.6); ctx.lineTo(3.2, -31.2); ctx.lineTo(0, -26.8); ctx.lineTo(-3.2, -31.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath(); ctx.moveTo(0, -34.2); ctx.lineTo(1.4, -31.4); ctx.lineTo(-1.0, -31.4); ctx.closePath(); ctx.fill();
      const sapG = ctx.createLinearGradient(-10, -33, -6, -27);
      sapG.addColorStop(0, "#bae6fd");
      sapG.addColorStop(0.5, "#38bdf8");
      sapG.addColorStop(1, "#0369a1");
      for (const gx of [-8.2, 8.2]) {
        ctx.fillStyle = sapG;
        ctx.beginPath();
        ctx.moveTo(gx, -32.6); ctx.lineTo(gx + 2.0, -29.8); ctx.lineTo(gx, -27.2); ctx.lineTo(gx - 2.0, -29.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (hatType === "wizard") {
      ctx.fillStyle = "#3b2c85";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-20.0, -21.0);
      ctx.bezierCurveTo(-17.5, -26.8, -5.0, -28.8, 7.5, -28.2);
      ctx.bezierCurveTo(16.2, -27.8, 21.0, -25.6, 19.8, -23.0);
      ctx.bezierCurveTo(15.5, -19.2, 1.5, -18.8, -9.5, -19.2);
      ctx.bezierCurveTo(-16.5, -19.5, -20.5, -20.0, -20.0, -21.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const brimTopG = ctx.createLinearGradient(-19, -27, 19, -20);
      brimTopG.addColorStop(0, "#5b46b8");
      brimTopG.addColorStop(0.55, "#8b74e8");
      brimTopG.addColorStop(1, "#5b46b8");
      ctx.fillStyle = brimTopG;
      ctx.beginPath();
      ctx.moveTo(-19.5, -21.6);
      ctx.bezierCurveTo(-14.5, -27.2, 2.0, -28.6, 19.2, -23.8);
      ctx.bezierCurveTo(12.2, -21.0, -5.5, -20.0, -19.5, -21.6);
      ctx.closePath();
      ctx.fill();
      const traceCone = () => {
        ctx.beginPath();
        ctx.moveTo(-11.4, -24.4);
        ctx.quadraticCurveTo(-11.2, -31.8, -9.8, -35.8);
        ctx.quadraticCurveTo(-13.8, -35.8, -16.2, -33.2);
        ctx.quadraticCurveTo(-14.2, -39.5, -7.2, -42.5);
        ctx.bezierCurveTo(-1.0, -45.0, 5.2, -41.2, 7.8, -34.5);
        ctx.quadraticCurveTo(10.0, -29.2, 11.0, -24.8);
        ctx.quadraticCurveTo(0, -27.6, -11.4, -24.4);
        ctx.closePath();
      };
      const coneG = ctx.createLinearGradient(-14, -44, 10, -24);
      coneG.addColorStop(0, "#9b87f5");
      coneG.addColorStop(0.5, "#6b55cc");
      coneG.addColorStop(1, "#3f2e8f");
      traceCone();
      ctx.fillStyle = coneG;
      ctx.fill();
      ctx.save();
      traceCone();
      ctx.clip();
      ctx.fillStyle = "rgba(30, 18, 74, 0.36)";
      ctx.beginPath();
      ctx.ellipse(-10.2, -35.2, 4.2, 2.2, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(30, 18, 74, 0.28)";
      ctx.fillRect(3.2, -45, 10, 24);
      ctx.restore();
      traceCone();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      const bandG = ctx.createLinearGradient(-11, -29, 11, -24);
      bandG.addColorStop(0, "#ca8a04");
      bandG.addColorStop(0.5, "#fde047");
      bandG.addColorStop(1, "#a16207");
      ctx.fillStyle = bandG;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-11.2, -27.8);
      ctx.quadraticCurveTo(0, -30.8, 10.6, -28.0);
      ctx.lineTo(11.0, -24.8);
      ctx.quadraticCurveTo(0, -27.6, -11.4, -24.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      this._drawStar5(ctx, -4.6, -34.2, 2.8, 1.15, -0.2);
      this._drawStar5(ctx, 2.4, -37.2, 2.0, 0.85, 0.15);
      this._drawStar5(ctx, 3.8, -31.0, 1.7, 0.72, -0.1);
    } else if (hatType === "ninja") {
      const wave = Math.sin(t * 7.5) * 4.2;
      const wave2 = Math.cos(t * 6.5) * 3.2;
      ctx.fillStyle = "#991b1b";
      ctx.beginPath();
      ctx.moveTo(-11, -21);
      ctx.quadraticCurveTo(-20, -21 + wave * 0.5, -29.5, -14.5 + wave);
      ctx.lineTo(-27.2, -10.5 + wave);
      ctx.quadraticCurveTo(-18, -16 + wave * 0.4, -11, -17.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const tailGrad = ctx.createLinearGradient(-27, -23, -11, -18);
      tailGrad.addColorStop(0, "#ef4444");
      tailGrad.addColorStop(1, "#b91c1c");
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(-11, -22.2);
      ctx.quadraticCurveTo(-19, -25.2 + wave2 * 0.5, -26.5, -23 + wave2);
      ctx.lineTo(-24.2, -19.2 + wave2);
      ctx.quadraticCurveTo(-17, -21 + wave2 * 0.4, -11, -18.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const hbGrad = ctx.createLinearGradient(0, -25, 0, -18);
      hbGrad.addColorStop(0, "#ef4444");
      hbGrad.addColorStop(1, "#991b1b");
      ctx.fillStyle = hbGrad;
      this._roundRect(ctx, -12.6, -24.8, 25.2, 6.4, 2.2);
      ctx.fill();
      ctx.stroke();
      const pGrad = ctx.createLinearGradient(-4.5, -24, 8, -19);
      pGrad.addColorStop(0, "#f8fafc");
      pGrad.addColorStop(0.5, "#cbd5e1");
      pGrad.addColorStop(1, "#64748b");
      ctx.fillStyle = pGrad;
      this._roundRect(ctx, -4.5, -24, 13, 5, 1.4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-1, -21.5);
      ctx.lineTo(5, -21.5);
      ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(-2.8, -22.6, 0.7, 0, Math.PI * 2);
      ctx.arc(-2.8, -20.4, 0.7, 0, Math.PI * 2);
      ctx.arc(6.8, -22.6, 0.7, 0, Math.PI * 2);
      ctx.arc(6.8, -20.4, 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (hatType === "rgb") {
      const hue = t * 110 % 360;
      const c1 = `hsl(${hue}, 98%, 58%)`;
      const c2 = `hsl(${(hue + 115) % 360}, 98%, 58%)`;
      const c3 = `hsl(${(hue + 230) % 360}, 98%, 60%)`;
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(11.4, -20.5);
      ctx.quadraticCurveTo(15.6, -19.8, 15.8, -14.6);
      ctx.quadraticCurveTo(15.6, -9.4, 11.4, -8.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = c2;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(12.8, -18.8);
      ctx.quadraticCurveTo(14.8, -14.6, 12.8, -10.4);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7.4;
      ctx.beginPath();
      ctx.arc(0, -18.8, 13.6, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      const archG = ctx.createLinearGradient(-14, -33, 14, -20);
      archG.addColorStop(0, "#475569");
      archG.addColorStop(0.5, "#64748b");
      archG.addColorStop(1, "#1e293b");
      ctx.strokeStyle = archG;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, -18.8, 13.6, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      ctx.strokeStyle = "rgba(241, 245, 249, 0.42)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -19.4, 14.2, Math.PI * 1.25, Math.PI * 1.75);
      ctx.stroke();
      ctx.save();
      ctx.translate(-11.2, -14.2);
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.ellipse(1.5, 0, 5.2, 7.4, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const shellG = ctx.createLinearGradient(-6, -7, 4, 7);
      shellG.addColorStop(0, "#64748b");
      shellG.addColorStop(0.55, "#334155");
      shellG.addColorStop(1, "#0f172a");
      ctx.fillStyle = shellG;
      ctx.beginPath();
      ctx.ellipse(-0.4, 0, 5.4, 7.2, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const ringG = ctx.createLinearGradient(-5, -6, 5, 6);
      ringG.addColorStop(0, c1);
      ringG.addColorStop(0.5, c2);
      ringG.addColorStop(1, c3);
      ctx.strokeStyle = ringG;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-0.6, 0, 3.6, 5.2, -0.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.ellipse(-0.6, 0, 2.2, 3.4, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-9.5, -8.8);
      ctx.quadraticCurveTo(-4.5, -4.6, 2.5, -5.2);
      ctx.stroke();
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-9.5, -8.8);
      ctx.quadraticCurveTo(-4.5, -4.6, 2.5, -5.2);
      ctx.stroke();
      ctx.fillStyle = c1;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(3.0, -5.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (hatType === "tophat") {
      const brimG = ctx.createLinearGradient(-18, -28, 18, -21);
      brimG.addColorStop(0, "#1e293b");
      brimG.addColorStop(0.45, "#475569");
      brimG.addColorStop(0.85, "#1e293b");
      brimG.addColorStop(1, "#0f172a");
      ctx.fillStyle = brimG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-17.8, -26.4);
      ctx.bezierCurveTo(-15.5, -21.2, -3.5, -19.8, 5.5, -20.8);
      ctx.bezierCurveTo(13.5, -21.6, 17.8, -24.2, 16.8, -27.0);
      ctx.bezierCurveTo(14.0, -29.2, 4.0, -29.6, -4.0, -29.2);
      ctx.bezierCurveTo(-12.5, -28.8, -17.5, -28.2, -17.8, -26.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(11, 13, 20, 0.55)";
      ctx.beginPath();
      ctx.ellipse(0, -25.2, 12.2, 3.0, -0.04, 0, Math.PI * 2);
      ctx.fill();
      const traceCrown = () => {
        ctx.beginPath();
        ctx.moveTo(-10.2, -25.2);
        ctx.bezierCurveTo(-11.0, -31.5, -12.0, -36.5, -12.4, -40.8);
        ctx.quadraticCurveTo(0, -43.0, 12.2, -40.8);
        ctx.bezierCurveTo(11.8, -36.5, 11.0, -31.5, 10.2, -25.2);
        ctx.quadraticCurveTo(0, -23.0, -10.2, -25.2);
        ctx.closePath();
      };
      const crownG = ctx.createLinearGradient(-12, -41, 12, -25);
      crownG.addColorStop(0, "#111827");
      crownG.addColorStop(0.45, "#273043");
      crownG.addColorStop(0.75, "#475569");
      crownG.addColorStop(1, "#1e293b");
      traceCrown();
      ctx.fillStyle = crownG;
      ctx.fill();
      ctx.save();
      traceCrown();
      ctx.clip();
      ctx.fillStyle = "rgba(226, 232, 240, 0.22)";
      ctx.beginPath();
      ctx.moveTo(3.0, -42); ctx.lineTo(7.4, -42); ctx.lineTo(6.2, -24); ctx.lineTo(2.4, -24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      traceCrown();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      const topG = ctx.createLinearGradient(-12, -42, 12, -39);
      topG.addColorStop(0, "#334155");
      topG.addColorStop(0.6, "#475569");
      topG.addColorStop(1, "#1e293b");
      ctx.fillStyle = topG;
      ctx.beginPath();
      ctx.ellipse(-0.1, -40.8, 12.2, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const ribG = ctx.createLinearGradient(-10, -29, 10, -24);
      ribG.addColorStop(0, "#991b1b");
      ribG.addColorStop(0.55, "#ef4444");
      ribG.addColorStop(1, "#b91c1c");
      ctx.fillStyle = ribG;
      ctx.beginPath();
      ctx.moveTo(-10.4, -29.2);
      ctx.quadraticCurveTo(0, -27.2, 10.4, -29.2);
      ctx.lineTo(10.2, -25.2);
      ctx.quadraticCurveTo(0, -23.0, -10.2, -25.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(226, 232, 240, 0.32)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-13.5, -23.2); ctx.quadraticCurveTo(1.5, -20.8, 13.8, -23.8);
      ctx.stroke();
    } else if (hatType === "demon") {
      const drawHorn = (dir) => {
        const traceHorn = () => {
          ctx.beginPath();
          ctx.moveTo(dir * 5.2, -24.2);
          ctx.bezierCurveTo(dir * 16.5, -26.5, dir * 18, -37.5, dir * 12.2, -45.5);
          ctx.bezierCurveTo(dir * 12.5, -37.5, dir * 10.2, -31.5, dir * 11, -24.2);
          ctx.closePath();
        };
        const hGrad = ctx.createLinearGradient(dir * 8, -24, dir * 13, -45);
        hGrad.addColorStop(0, "#450a0a");
        hGrad.addColorStop(0.55, "#b91c1c");
        hGrad.addColorStop(1, "#f97316");
        ctx.fillStyle = hGrad;
        traceHorn();
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 1.4;
        for (let ri = 0; ri < 3; ri++) {
          const ry = -28 - ri * 4.2;
          ctx.beginPath();
          ctx.moveTo(dir * 4, ry + 1);
          ctx.lineTo(dir * 18, ry - 2);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(254, 240, 138, 0.35)";
        ctx.beginPath();
        ctx.moveTo(dir * 12.2, -45.5);
        ctx.lineTo(dir * 10.6, -38);
        ctx.lineTo(dir * 13.5, -39);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        traceHorn();
        ctx.stroke();
        ctx.fillStyle = "#18181b";
        ctx.beginPath();
        ctx.ellipse(dir * 8.2, -24.2, 4, 2, dir * -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      drawHorn(-1);
      drawHorn(1);
    } else if (hatType === "cat") {
      const traceCat = () => {
        ctx.beginPath();
        ctx.moveTo(-12.2, -21.2);
        ctx.lineTo(-14.4, -23.5);
        ctx.lineTo(-12.4, -25.2);
        ctx.lineTo(-14.2, -27.8);
        ctx.lineTo(-12.0, -29.0);
        ctx.quadraticCurveTo(-13.2, -35.8, -11.4, -39.2);
        ctx.quadraticCurveTo(-7.2, -38.0, -4.0, -33.6);
        ctx.lineTo(-1.8, -35.2);
        ctx.lineTo(0.2, -33.8);
        ctx.lineTo(2.4, -35.2);
        ctx.lineTo(4.2, -33.6);
        ctx.quadraticCurveTo(7.4, -38.0, 11.6, -39.2);
        ctx.quadraticCurveTo(13.4, -35.8, 12.0, -29.0);
        ctx.lineTo(14.2, -27.8);
        ctx.lineTo(12.4, -25.2);
        ctx.lineTo(14.4, -23.5);
        ctx.lineTo(12.2, -21.2);
        ctx.quadraticCurveTo(0, -26.8, -12.2, -21.2);
        ctx.closePath();
      };
      const furG = ctx.createLinearGradient(0, -39, 0, -21);
      furG.addColorStop(0, "#52525b");
      furG.addColorStop(0.5, "#323540");
      furG.addColorStop(1, "#181a24");
      traceCat();
      ctx.fillStyle = furG;
      ctx.fill();
      ctx.save();
      traceCat();
      ctx.clip();
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.beginPath();
      ctx.ellipse(0, -32.2, 8.2, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      traceCat();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      const pinkG = ctx.createLinearGradient(0, -37, 0, -27);
      pinkG.addColorStop(0, "#fecdd3");
      pinkG.addColorStop(0.55, "#fb7185");
      pinkG.addColorStop(1, "#e11d48");
      for (const s of [-1, 1]) {
        ctx.fillStyle = pinkG;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(s * 10.6, -28.4);
        ctx.quadraticCurveTo(s * 11.4, -33.5, s * 10.2, -36.4);
        ctx.quadraticCurveTo(s * 7.6, -35.2, s * 5.6, -31.8);
        ctx.quadraticCurveTo(s * 8.2, -30.0, s * 10.6, -28.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (hatType === "kabuto") {
      // 3/4 right-angled samurai kabuto seated snugly onto brow
      const farFlapG = ctx.createLinearGradient(10.5, -21, 14.5, -10);
      farFlapG.addColorStop(0, "#1e293b");
      farFlapG.addColorStop(1, "#0f172a");
      ctx.fillStyle = farFlapG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10.4, -21.0);
      ctx.lineTo(14.6, -11.2);
      ctx.lineTo(11.4, -10.0);
      ctx.lineTo(9.4, -19.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 1.3;
      for (let ti = 0; ti < 3; ti++) {
        const y0 = -18.2 + ti * 2.7;
        ctx.beginPath(); ctx.moveTo(10.6 + ti * 0.7, y0); ctx.lineTo(12.6 + ti * 0.7, y0 - 0.4); ctx.stroke();
      }
      const nearFlapG = ctx.createLinearGradient(-16.5, -21, -5, -8);
      nearFlapG.addColorStop(0, "#1e293b");
      nearFlapG.addColorStop(0.55, "#334155");
      nearFlapG.addColorStop(1, "#0f172a");
      ctx.fillStyle = nearFlapG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(-11.8, -21.4);
      ctx.quadraticCurveTo(-14.6, -15.5, -16.4, -9.2);
      ctx.quadraticCurveTo(-11.2, -7.2, -5.6, -9.0);
      ctx.quadraticCurveTo(-5.8, -15.0, -6.2, -20.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 1.5;
      for (let ti = 0; ti < 3; ti++) {
        const y0 = -18.2 + ti * 3.0;
        const xL = -12.4 - ti * 1.3;
        const xR = -6.6 + ti * 0.25;
        ctx.beginPath(); ctx.moveTo(xL, y0 + 0.5); ctx.quadraticCurveTo((xL + xR) * 0.5, y0 + 1.4, xR, y0); ctx.stroke();
      }
      const domePath = () => {
        ctx.beginPath();
        ctx.moveTo(-12.8, -20.4);
        ctx.bezierCurveTo(-13.4, -32.8, -6.4, -35.8, -0.4, -35.8);
        ctx.bezierCurveTo(6.0, -35.8, 12.6, -32.8, 12.8, -20.8);
        ctx.quadraticCurveTo(3.6, -23.0, -12.8, -20.4);
        ctx.closePath();
      };
      const domeG = ctx.createLinearGradient(-12, -35, 12, -21);
      domeG.addColorStop(0, "#111827");
      domeG.addColorStop(0.45, "#334155");
      domeG.addColorStop(0.75, "#475569");
      domeG.addColorStop(1, "#1e293b");
      domePath();
      ctx.fillStyle = domeG;
      ctx.fill();
      ctx.save();
      domePath();
      ctx.clip();
      ctx.strokeStyle = "rgba(11,13,20,0.52)";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-0.6, -35.6); ctx.quadraticCurveTo(-7.0, -29.6, -8.8, -20.8);
      ctx.moveTo(-0.6, -35.6); ctx.quadraticCurveTo(-1.2, -28.6, -1.8, -21.6);
      ctx.moveTo(-0.6, -35.6); ctx.quadraticCurveTo(5.0, -29.4, 7.2, -21.4);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.24)";
      ctx.beginPath(); ctx.ellipse(4.2, -30.2, 4.3, 1.65, 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      domePath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.ellipse(-0.6, -35.6, 2.2, 1.2, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-12.6, -22.6);
      ctx.quadraticCurveTo(3.6, -25.4, 13.0, -22.4);
      ctx.lineTo(13.8, -19.8);
      ctx.quadraticCurveTo(3.8, -22.4, -13.0, -20.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const hornG = ctx.createLinearGradient(-10, -43, 17, -24);
      hornG.addColorStop(0, "#d97706");
      hornG.addColorStop(0.32, "#fde047");
      hornG.addColorStop(0.55, "#fef9c3");
      hornG.addColorStop(0.8, "#f59e0b");
      hornG.addColorStop(1, "#b45309");
      ctx.fillStyle = hornG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(4.2, -25.0);
      ctx.bezierCurveTo(-5.6, -25.8, -12.2, -32.4, -10.4, -43.0);
      ctx.quadraticCurveTo(-5.2, -39.4, -5.4, -34.4);
      ctx.quadraticCurveTo(-2.0, -30.0, 4.2, -29.2);
      ctx.quadraticCurveTo(9.2, -30.0, 12.0, -34.2);
      ctx.quadraticCurveTo(12.0, -38.7, 16.0, -41.8);
      ctx.bezierCurveTo(17.4, -32.4, 12.4, -25.6, 4.2, -25.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(4.2, -27.0, 2.3, 2.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (hatType === "astronaut") {
      const shellG = ctx.createRadialGradient(-4, -22, 2, 0, -15.5, 17);
      shellG.addColorStop(0, "#ffffff");
      shellG.addColorStop(0.55, "#e2e8f0");
      shellG.addColorStop(1, "#94a3b8");
      ctx.fillStyle = shellG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(0, -15.5, 15.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const visorG = ctx.createRadialGradient(6.2, -20.5, 1.5, 2.8, -15.5, 12.5);
      visorG.addColorStop(0, "rgba(186, 230, 253, 0.72)");
      visorG.addColorStop(0.45, "rgba(14, 165, 233, 0.48)");
      visorG.addColorStop(0.85, "rgba(12, 74, 110, 0.62)");
      visorG.addColorStop(1, "rgba(8, 47, 73, 0.75)");
      ctx.fillStyle = visorG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.75;
      ctx.beginPath(); ctx.ellipse(3.0, -15.5, 10.6, 11.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.arc(3.0, -15.5, 8.2, Math.PI * 1.12, Math.PI * 1.58); ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.beginPath(); ctx.arc(7.8, -21.8, 1.25, 0, Math.PI * 2); ctx.fill();
      const podG = ctx.createLinearGradient(-16, -20, -11, -11);
      podG.addColorStop(0, "#f8fafc");
      podG.addColorStop(1, "#64748b");
      ctx.fillStyle = podG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.65;
      ctx.beginPath(); ctx.ellipse(-13.8, -15.5, 3.4, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.ellipse(-13.8, -15.5, 1.5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      const ringG = ctx.createLinearGradient(-12, -3, 12, 1);
      ringG.addColorStop(0, "#64748b");
      ringG.addColorStop(0.5, "#f1f5f9");
      ringG.addColorStop(1, "#475569");
      ctx.fillStyle = ringG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.65;
      this._roundRect(ctx, -11.6, -3.4, 23.2, 4.0, 2.0);
      ctx.fill();
      ctx.stroke();
    } else if (hatType === "duck") {
      const bodyG = ctx.createRadialGradient(0, -30, 2, -1, -26, 14);
      bodyG.addColorStop(0, "#fef08a");
      bodyG.addColorStop(0.55, "#facc15");
      bodyG.addColorStop(1, "#ca8a04");
      ctx.fillStyle = bodyG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-12.2, -28.5);
      ctx.quadraticCurveTo(-13.5, -34.2, -9.2, -34.0);
      ctx.quadraticCurveTo(-6.2, -31.5, -2.5, -31.8);
      ctx.bezierCurveTo(4.5, -32.2, 11.2, -31.5, 11.4, -26.2);
      ctx.bezierCurveTo(11.6, -21.2, 5.2, -20.6, -1.8, -20.8);
      ctx.bezierCurveTo(-9.5, -21.0, -13.2, -24.5, -12.2, -28.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const wingG = ctx.createLinearGradient(-8, -30, 4, -24);
      wingG.addColorStop(0, "#fde047");
      wingG.addColorStop(1, "#ca8a04");
      ctx.fillStyle = wingG;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-7.2, -27.8);
      ctx.bezierCurveTo(-6.2, -31.2, 2.2, -30.5, 3.8, -26.8);
      ctx.bezierCurveTo(2.0, -23.8, -5.8, -24.2, -7.2, -27.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const headG = ctx.createRadialGradient(2.5, -39.5, 1.5, 4.5, -36.0, 8.5);
      headG.addColorStop(0, "#fef9c3");
      headG.addColorStop(0.45, "#facc15");
      headG.addColorStop(1, "#eab308");
      ctx.fillStyle = headG;
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(4.2, -36.5, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.beginPath(); ctx.ellipse(2.0, -40.8, 3.2, 1.5, -0.3, 0, Math.PI * 2); ctx.fill();
      const billG = ctx.createLinearGradient(8, -37, 16, -33);
      billG.addColorStop(0, "#fb923c");
      billG.addColorStop(0.6, "#f97316");
      billG.addColorStop(1, "#c2410c");
      ctx.fillStyle = billG;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8.8, -36.8);
      ctx.quadraticCurveTo(13.8, -37.2, 15.8, -35.2);
      ctx.quadraticCurveTo(15.5, -32.6, 10.6, -32.8);
      ctx.quadraticCurveTo(8.2, -33.2, 8.8, -36.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#9a3412";
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(9.8, -34.8); ctx.quadraticCurveTo(12.8, -34.4, 15.0, -35.0); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(6.8, -37.6, 1.75, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(6.3, -38.3, 0.68, 0, Math.PI * 2); ctx.fill();
    } else if (hatType === "propeller") {
      // Static 4-panel colorful propeller cap with green visor & angled green blades
      const domePath = () => {
        ctx.beginPath();
        ctx.moveTo(-12.6, -21.2);
        ctx.bezierCurveTo(-13.2, -32.2, -6.5, -34.4, -0.4, -34.4);
        ctx.bezierCurveTo(6.2, -34.4, 12.2, -31.8, 12.4, -21.6);
        ctx.quadraticCurveTo(0, -20.2, -12.6, -21.2);
        ctx.closePath();
      };
      domePath();
      ctx.fillStyle = "#ef4444";
      ctx.fill();
      ctx.save();
      domePath();
      ctx.clip();
      ctx.fillStyle = "#3b82f6";
      ctx.beginPath();
      ctx.moveTo(-0.4, -34.4);
      ctx.quadraticCurveTo(-8.4, -30.0, -8.8, -20.0);
      ctx.lineTo(-14.5, -20.0);
      ctx.lineTo(-14.5, -35.0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(-0.4, -34.4);
      ctx.quadraticCurveTo(-1.4, -27.5, -1.6, -20.0);
      ctx.lineTo(8.0, -20.0);
      ctx.quadraticCurveTo(7.4, -28.2, -0.4, -34.4);
      ctx.closePath();
      ctx.fill();
      const shadeG = ctx.createLinearGradient(-13, -28, 12, -28);
      shadeG.addColorStop(0, "rgba(11, 13, 20, 0.28)");
      shadeG.addColorStop(0.35, "rgba(11, 13, 20, 0.0)");
      shadeG.addColorStop(1, "rgba(11, 13, 20, 0.12)");
      ctx.fillStyle = shadeG;
      ctx.fillRect(-14, -36, 28, 18);
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.beginPath(); ctx.ellipse(2.8, -30.2, 4.2, 1.6, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-0.4, -34.4); ctx.quadraticCurveTo(-8.4, -30.0, -8.8, -20.8);
      ctx.moveTo(-0.4, -34.4); ctx.quadraticCurveTo(-1.4, -27.5, -1.6, -20.6);
      ctx.moveTo(-0.4, -34.4); ctx.quadraticCurveTo(7.4, -28.2, 8.0, -21.0);
      ctx.stroke();
      ctx.restore();
      domePath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = "#15803d";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(-4.2, -21.2);
      ctx.quadraticCurveTo(6.8, -23.6, 17.6, -20.4);
      ctx.quadraticCurveTo(17.8, -18.2, 14.8, -18.8);
      ctx.quadraticCurveTo(5.2, -20.8, -3.8, -19.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const billG = ctx.createLinearGradient(-3, -24, 17, -19);
      billG.addColorStop(0, "#4ade80");
      billG.addColorStop(0.55, "#22c55e");
      billG.addColorStop(1, "#16a34a");
      ctx.fillStyle = billG;
      ctx.beginPath();
      ctx.moveTo(-4.6, -21.4);
      ctx.quadraticCurveTo(6.5, -25.6, 17.6, -20.4);
      ctx.quadraticCurveTo(7.2, -21.6, -4.2, -20.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.45;
      this._roundRect(ctx, -1.7, -37.2, 2.6, 3.2, 0.8);
      ctx.fill();
      ctx.stroke();
      const bladeG = ctx.createLinearGradient(-13, -37, 13, -39);
      bladeG.addColorStop(0, "#16a34a");
      bladeG.addColorStop(0.5, "#4ade80");
      bladeG.addColorStop(1, "#16a34a");
      ctx.fillStyle = bladeG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-1.0, -37.2);
      ctx.bezierCurveTo(-5.8, -38.4, -12.6, -37.6, -13.2, -36.0);
      ctx.bezierCurveTo(-13.4, -34.6, -6.2, -34.8, -1.0, -36.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.2, -37.2);
      ctx.bezierCurveTo(5.2, -39.4, 12.2, -39.8, 12.8, -38.4);
      ctx.bezierCurveTo(13.0, -37.0, 5.8, -36.2, 0.2, -36.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const hubG = ctx.createRadialGradient(-1.0, -38.2, 0.4, -0.4, -37.4, 2.6);
      hubG.addColorStop(0, "#fca5a5");
      hubG.addColorStop(0.5, "#ef4444");
      hubG.addColorStop(1, "#b91c1c");
      ctx.fillStyle = hubG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.arc(-0.4, -37.4, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (hatType === "pumpkin") {
      const stemG = ctx.createLinearGradient(-2, -36, 4, -28);
      stemG.addColorStop(0, "#84cc16");
      stemG.addColorStop(0.55, "#4d7c0f");
      stemG.addColorStop(1, "#365314");
      ctx.fillStyle = stemG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(-2.4, -28.4);
      ctx.quadraticCurveTo(-2.8, -33.2, 1.4, -35.8);
      ctx.quadraticCurveTo(3.8, -35.6, 3.6, -33.8);
      ctx.quadraticCurveTo(1.2, -32.0, 2.2, -28.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const bodyPath = () => {
        ctx.beginPath();
        ctx.moveTo(0, -28.8);
        ctx.bezierCurveTo(-5.8, -30.6, -15.8, -28.6, -16.2, -16.8);
        ctx.bezierCurveTo(-16.6, -6.2, -7.8, -3.2, 0, -4.4);
        ctx.bezierCurveTo(7.8, -3.2, 16.6, -6.2, 16.2, -16.8);
        ctx.bezierCurveTo(15.8, -28.6, 5.8, -30.6, 0, -28.8);
        ctx.closePath();
      };
      const pumpG = ctx.createRadialGradient(2, -21, 3, 0, -16.6, 18);
      pumpG.addColorStop(0, "#fdba74");
      pumpG.addColorStop(0.45, "#f97316");
      pumpG.addColorStop(0.85, "#ea580c");
      pumpG.addColorStop(1, "#9a3412");
      bodyPath();
      ctx.fillStyle = pumpG;
      ctx.fill();
      ctx.save();
      bodyPath();
      ctx.clip();
      ctx.fillStyle = "rgba(124, 45, 18, 0.36)";
      ctx.beginPath(); ctx.ellipse(-13.8, -16.6, 5.0, 14.0, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(14.4, -16.6, 4.4, 14.0, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255, 237, 213, 0.30)";
      ctx.beginPath(); ctx.ellipse(-5.5, -24.2, 3.2, 4.8, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(3.0, -24.8, 3.0, 4.2, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(124, 45, 18, 0.65)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2.6, -29.2); ctx.bezierCurveTo(-11.4, -26.2, -12.0, -8.5, -3.2, -4.0);
      ctx.moveTo(2.6, -29.2); ctx.bezierCurveTo(11.4, -26.2, 12.0, -8.5, 3.2, -4.0);
      ctx.moveTo(-0.4, -28.8); ctx.bezierCurveTo(-5.8, -24.5, -6.0, -9.5, -0.6, -4.4);
      ctx.moveTo(1.2, -28.8); ctx.bezierCurveTo(6.6, -24.5, 6.8, -9.5, 1.4, -4.4);
      ctx.stroke();
      ctx.restore();
      bodyPath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      const glowG = ctx.createLinearGradient(0, -22, 0, -8);
      glowG.addColorStop(0, "#fef9c3");
      glowG.addColorStop(0.55, "#fde047");
      glowG.addColorStop(1, "#f59e0b");
      ctx.fillStyle = glowG;
      ctx.strokeStyle = "#7c2d12";
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-6.2, -21.0); ctx.lineTo(-0.2, -18.2); ctx.lineTo(-5.6, -15.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10.6, -21.0); ctx.lineTo(5.0, -18.2); ctx.lineTo(9.8, -15.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2.4, -17.2); ctx.lineTo(0.8, -14.2); ctx.lineTo(4.0, -14.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-7.8, -13.4);
      ctx.quadraticCurveTo(-4.0, -11.6, -1.6, -11.6);
      ctx.lineTo(-1.2, -13.0); ctx.lineTo(1.2, -12.8); ctx.lineTo(1.5, -11.4);
      ctx.lineTo(4.2, -11.4); ctx.lineTo(4.6, -13.0); ctx.lineTo(6.8, -12.8); ctx.lineTo(7.2, -11.6);
      ctx.quadraticCurveTo(9.6, -12.0, 11.4, -13.6);
      ctx.quadraticCurveTo(9.2, -7.8, 4.4, -7.6);
      ctx.lineTo(3.8, -9.4); ctx.lineTo(1.4, -9.4); ctx.lineTo(1.0, -7.6);
      ctx.quadraticCurveTo(-4.8, -7.8, -7.8, -13.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hatType === "knight") {
      const plumeBackG = ctx.createLinearGradient(-22, -32, -4, -16);
      plumeBackG.addColorStop(0, "#991b1b");
      plumeBackG.addColorStop(0.55, "#dc2626");
      plumeBackG.addColorStop(1, "#7f1d1d");
      ctx.fillStyle = plumeBackG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-1.5, -31.0);
      ctx.bezierCurveTo(-8.5, -37.2, -17.8, -34.2, -19.2, -26.5);
      ctx.quadraticCurveTo(-20.4, -22.0, -23.2, -20.4);
      ctx.quadraticCurveTo(-18.0, -17.2, -13.4, -20.2);
      ctx.quadraticCurveTo(-10.2, -22.4, -8.2, -26.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f87171";
      ctx.beginPath();
      ctx.moveTo(-2.8, -31.4);
      ctx.bezierCurveTo(-9.0, -35.2, -15.5, -32.2, -17.2, -26.4);
      ctx.quadraticCurveTo(-13.8, -29.2, -8.2, -29.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5.2, -29.6); ctx.quadraticCurveTo(-13.0, -30.5, -18.0, -22.5);
      ctx.stroke();
      const neckG = ctx.createLinearGradient(-13, -18, 6, -4);
      neckG.addColorStop(0, "#cbd5e1");
      neckG.addColorStop(0.5, "#64748b");
      neckG.addColorStop(1, "#334155");
      ctx.fillStyle = neckG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-12.2, -14.0);
      ctx.lineTo(-13.2, -5.8);
      ctx.quadraticCurveTo(-2.0, -2.6, 8.8, -5.2);
      ctx.lineTo(8.0, -13.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const helmPath = () => {
        ctx.beginPath();
        ctx.moveTo(-12.8, -14.2);
        ctx.bezierCurveTo(-14.0, -26.8, -6.2, -32.4, 1.0, -32.2);
        ctx.bezierCurveTo(8.2, -32.0, 12.8, -26.8, 12.4, -18.8);
        ctx.lineTo(-12.8, -14.2);
        ctx.closePath();
      };
      const helmG = ctx.createRadialGradient(2.0, -27.5, 2, -1.0, -22.0, 16);
      helmG.addColorStop(0, "#f8fafc");
      helmG.addColorStop(0.42, "#cbd5e1");
      helmG.addColorStop(0.78, "#64748b");
      helmG.addColorStop(1, "#334155");
      helmPath();
      ctx.fillStyle = helmG;
      ctx.fill();
      ctx.save();
      helmPath();
      ctx.clip();
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      ctx.beginPath(); ctx.ellipse(2.0, -28.0, 5.2, 2.0, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      helmPath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.95;
      ctx.stroke();
      const visorPath = () => {
        ctx.beginPath();
        ctx.moveTo(-4.8, -16.8);
        ctx.lineTo(8.4, -22.6);
        ctx.lineTo(14.8, -19.2);
        ctx.lineTo(15.6, -11.2);
        ctx.lineTo(9.4, -4.4);
        ctx.lineTo(-4.4, -8.4);
        ctx.closePath();
      };
      const visorG = ctx.createLinearGradient(-4, -22, 16, -6);
      visorG.addColorStop(0, "#e2e8f0");
      visorG.addColorStop(0.55, "#94a3b8");
      visorG.addColorStop(1, "#475569");
      visorPath();
      ctx.fillStyle = visorG;
      ctx.fill();
      ctx.save();
      visorPath();
      ctx.clip();
      ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
      ctx.beginPath();
      ctx.moveTo(8.4, -22.6); ctx.lineTo(17.0, -20.0); ctx.lineTo(17.0, -3.0); ctx.lineTo(9.4, -4.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      visorPath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = "#0b0d14";
      ctx.beginPath();
      ctx.moveTo(-0.2, -16.8);
      ctx.lineTo(8.6, -15.6);
      ctx.lineTo(14.6, -17.0);
      ctx.lineTo(14.4, -14.6);
      ctx.lineTo(8.6, -13.2);
      ctx.lineTo(-0.2, -14.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0b0d14";
      ctx.lineWidth = 1.65;
      for (const [vx, vy0, vy1] of [[1.4, -12.6, -8.8], [4.2, -12.0, -8.0], [7.0, -11.4, -7.2], [11.6, -12.2, -8.4]]) {
        ctx.beginPath(); ctx.moveTo(vx, vy0); ctx.lineTo(vx, vy1); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(8.4, -21.8); ctx.lineTo(8.6, -16.2); ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(-4.6, -14.8, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  },
  // =====================================================================
  // AURA BODY LAYERS (clean — no translucent ellipses)
  // Drawn at character center (0, 0), feet at y ≈ +28, head at y ≈ -26.
  // =====================================================================
  drawAuraBack: function(ctx, aura, time) {
    if (!aura || aura === "none") return;
    if (typeof window !== "undefined" && window.SS_EFFECTS === "clean") return;
    const t = (time || 0) * 1e-3;
    const isLowQ = typeof window !== "undefined" && (window.SS_QUALITY === "low" || window.SS_EFFECTS === "reduced");
    ctx.save();
    if (aura === "fire") {
      // lighter removed for Firefox/Zen Canvas2D performance
      ctx.lineCap = "round";
      const segs = isLowQ ? 12 : 20;
      for (let h = 0; h < 2; h++) {
        ctx.beginPath();
        for (let i = 0; i < segs; i++) {
          const u0 = i / segs, u1 = (i + 1) / segs;
          const a0 = u0 * Math.PI * 2.5 - t * 6.5 + h * Math.PI;
          const a1 = u1 * Math.PI * 2.5 - t * 6.5 + h * Math.PI;
          if (Math.sin((a0 + a1) * 0.5) >= 0) continue;
          const r0 = 20 * (1 - u0 * 0.42), r1 = 20 * (1 - u1 * 0.42);
          ctx.moveTo(Math.cos(a0) * r0, 26 - u0 * 54);
          ctx.lineTo(Math.cos(a1) * r1, 26 - u1 * 54);
        }
        ctx.strokeStyle = h === 0 ? "rgba(249, 115, 22, 0.34)" : "rgba(239, 68, 68, 0.28)";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = "rgba(253, 224, 71, 0.65)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    } else if (aura === "nature") {
      ctx.lineCap = "round";
      const segs = isLowQ ? 12 : 20;
      ctx.beginPath();
      for (let i = 0; i < segs; i++) {
        const u0 = i / segs, u1 = (i + 1) / segs;
        const a0 = u0 * Math.PI * 2.2 - t * 3.8;
        const a1 = u1 * Math.PI * 2.2 - t * 3.8;
        if (Math.sin((a0 + a1) * 0.5) >= 0) continue;
        ctx.moveTo(Math.cos(a0) * 22, 25 - u0 * 50);
        ctx.lineTo(Math.cos(a1) * 22, 25 - u1 * 50);
      }
      ctx.strokeStyle = "rgba(74, 222, 128, 0.22)";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (aura === "rainbow") {
      // lighter removed for Firefox/Zen Canvas2D performance
      const trMax = isLowQ ? 2 : 4;
      for (let i = 0; i < 5; i++) {
        const baseA = t * 2.8 + i * (Math.PI * 2 / 5);
        const hue = (i * 72 + t * 120) % 360;
        for (let tr = trMax; tr >= 0; tr--) {
          const a = baseA - tr * 0.14;
          if (Math.sin(a) >= 0) continue;
          const ox = Math.cos(a) * 22;
          const oy = Math.sin(a * 1.4) * 18;
          ctx.fillStyle = `hsla(${hue}, 100%, 66%, ${(5 - tr) / 5 * 0.85})`;
          ctx.beginPath();
          ctx.arc(ox, oy, (5 - tr) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  },
  drawAuraFront: function(ctx, aura, time) {
    if (!aura || aura === "none") return;
    if (typeof window !== "undefined" && window.SS_EFFECTS === "clean") return;
    const t = (time || 0) * 1e-3;
    const isLowQ = typeof window !== "undefined" && (window.SS_QUALITY === "low" || window.SS_EFFECTS === "reduced");
    ctx.save();
    if (aura === "electric") {
      const fNoise = (x, seed) => Math.sin(x * 1.7 + seed * 3.1) * 0.5 + Math.sin(x * 3.9 - seed * 5.7) * 0.28 + Math.sin(x * 8.3 + seed * 11.3) * 0.14 + Math.sin(x * 17.1 - seed * 19.7) * 0.08;
      // lighter removed for Firefox/Zen Canvas2D performance
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const anchors = [
        { x: Math.sin(t * 2.1) * 18, y: -26 + Math.cos(t * 1.7) * 6 },
        { x: -16 + Math.cos(t * 2.6) * 7, y: -6 + Math.sin(t * 2.3) * 12 },
        { x: 16 + Math.sin(t * 2.9 + 1) * 7, y: 4 + Math.cos(t * 2.1) * 12 },
        { x: Math.cos(t * 1.9 + 2) * 15, y: 23 + Math.sin(t * 2.4) * 5 }
      ];
      const segsPerSpan = 5;
      const mainPts = [];
      const noiseSpeed = t * 5.2;
      for (let a = 0; a < anchors.length - 1; a++) {
        const p0 = anchors[a], p1 = anchors[a + 1];
        const dx = p1.x - p0.x, dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        for (let s = 0; s < segsPerSpan; s++) {
          const u = s / segsPerSpan;
          const env = Math.sin(Math.PI * u);
          const n1 = fNoise(u * 4.5 + a * 3.1 - noiseSpeed, 1.3);
          const n2 = fNoise(u * 4.5 + a * 3.1 + noiseSpeed * 0.8, 4.7);
          const disp = (n1 - n2) * 6.5 * env;
          mainPts.push({ x: p0.x + dx * u + nx * disp, y: p0.y + dy * u + ny * disp });
        }
      }
      mainPts.push(anchors[anchors.length - 1]);
      const lum = 55 + Math.sin(t * 37) * 18;
      const strokePlasma = (pts, wOuter, wMid, wCore, aMult) => {
        const trace = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        };
        ctx.strokeStyle = `hsla(195, 100%, ${lum}%, ${0.22 * aMult})`;
        ctx.lineWidth = wOuter;
        trace();
        ctx.stroke();
        ctx.strokeStyle = `hsla(195, 100%, ${Math.min(92, lum + 15)}%, ${0.72 * aMult})`;
        ctx.lineWidth = wMid;
        trace();
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.92 * aMult})`;
        ctx.lineWidth = wCore;
        trace();
        ctx.stroke();
      };
      strokePlasma(mainPts, 7, 2.2, 0.85, 1);
      for (let c = 0; c < 2; c++) {
        const sIdx = c === 0 ? 2 : 7;
        const eIdx = Math.min(mainPts.length - 1, sIdx + 6);
        const p0 = mainPts[sIdx], p1 = mainPts[eIdx];
        const dx = p1.x - p0.x, dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const cPts = [];
        for (let s = 0; s <= 5; s++) {
          const u = s / 5;
          const env = Math.sin(Math.PI * u);
          const disp = fNoise(u * 5.2 + t * 7.5 + c * 9, 2.1 + c) * 9.5 * env;
          cPts.push({ x: p0.x + dx * u + nx * disp, y: p0.y + dy * u + ny * disp });
        }
        strokePlasma(cPts, 4.2, 1.3, 0.5, 0.78);
      }
      for (const cap of [anchors[0], anchors[anchors.length - 1]]) {
        const r = 4.2 + Math.sin(t * 29) * 1.3;
        ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
        ctx.beginPath();
        ctx.arc(cap.x, cap.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(cap.x, cap.y, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      if (Math.floor(t * 6) % 2 === 0) {
        const step = Math.floor(t * 12);
        const rand = (n) => {
          const s = Math.sin(step * 127.1 + n * 311.7) * 43758.5453;
          return s - Math.floor(s);
        };
        const sx = (rand(1) - 0.5) * 28;
        const sy = -26 + rand(2) * 34;
        const ang = rand(3) * Math.PI * 2;
        const len = 22 + rand(4) * 22;
        const ex = Math.max(-25, Math.min(25, sx + Math.cos(ang) * len));
        const ey = Math.max(-32, Math.min(26, sy + Math.sin(ang) * len));
        const dx = ex - sx, dy = ey - sy;
        const dist = Math.hypot(dx, dy) || 1;
        const px = -dy / dist, py = dx / dist;
        const pts = [{ x: sx, y: sy }];
        for (let s = 1; s < 4; s++) {
          const u = s / 4;
          const jag = (s % 2 === 0 ? 1 : -1) * (4 + rand(5 + s) * 5.5);
          pts.push({ x: sx + dx * u + px * jag, y: sy + dy * u + py * jag });
        }
        pts.push({ x: ex, y: ey });
        strokePlasma(pts, 5, 1.9, 0.8, 0.95);
      }
    } else if (aura === "fire") {
      // lighter removed for Firefox/Zen Canvas2D performance
      ctx.lineCap = "round";
      const segs = isLowQ ? 12 : 20;
      for (let h = 0; h < 2; h++) {
        ctx.beginPath();
        for (let i = 0; i < segs; i++) {
          const u0 = i / segs, u1 = (i + 1) / segs;
          const a0 = u0 * Math.PI * 2.5 - t * 6.5 + h * Math.PI;
          const a1 = u1 * Math.PI * 2.5 - t * 6.5 + h * Math.PI;
          if (Math.sin((a0 + a1) * 0.5) < 0) continue;
          const r0 = 20 * (1 - u0 * 0.42), r1 = 20 * (1 - u1 * 0.42);
          ctx.moveTo(Math.cos(a0) * r0, 26 - u0 * 54);
          ctx.lineTo(Math.cos(a1) * r1, 26 - u1 * 54);
        }
        ctx.strokeStyle = h === 0 ? "rgba(249, 115, 22, 0.52)" : "rgba(239, 68, 68, 0.44)";
        ctx.lineWidth = 4.8;
        ctx.stroke();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    } else if (aura === "frost") {
      const fCount = isLowQ ? 3 : 4;
      for (let i = 0; i < fCount; i++) {
        const a = t * 2.2 + i * (Math.PI * 2 / fCount);
        const ox = Math.cos(a) * 22;
        const oy = Math.sin(a) * 10 + Math.cos(a * 0.5) * 6;
        const sc = 0.7 + (Math.sin(a) + 1) * 0.25;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(t * 2 + i);
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 1.3;
        const r = 4.5 * sc;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const ka = k * (Math.PI / 3);
          ctx.moveTo(-Math.cos(ka) * r, -Math.sin(ka) * r);
          ctx.lineTo(Math.cos(ka) * r, Math.sin(ka) * r);
        }
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (aura === "nature") {
      ctx.lineCap = "round";
      const segs = isLowQ ? 12 : 20;
      ctx.beginPath();
      for (let i = 0; i < segs; i++) {
        const u0 = i / segs, u1 = (i + 1) / segs;
        const a0 = u0 * Math.PI * 2.2 - t * 3.8;
        const a1 = u1 * Math.PI * 2.2 - t * 3.8;
        if (Math.sin((a0 + a1) * 0.5) < 0) continue;
        ctx.moveTo(Math.cos(a0) * 22, 25 - u0 * 50);
        ctx.lineTo(Math.cos(a1) * 22, 25 - u1 * 50);
      }
      ctx.strokeStyle = "rgba(74, 222, 128, 0.42)";
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (aura === "sparkle") {
      // lighter removed for Firefox/Zen Canvas2D performance
      for (let i = 0; i < 5; i++) {
        const a = t * 2.4 + i * (Math.PI * 2 / 5);
        const ox = Math.cos(a) * 22;
        const oy = Math.sin(a * 1.5) * 19;
        const pulse = 0.6 + 0.4 * Math.sin(t * 7 + i * 2);
        ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#ffffff";
        this._drawStar4(ctx, ox, oy, 5 * pulse, 1.3 * pulse, t * 2 + i);
      }
    } else if (aura === "glitch") {
      const tick = Math.floor(t * 14);
      const r = (n) => {
        const s = Math.sin(tick * 73.1 + n * 191.3) * 43758.5;
        return s - Math.floor(s);
      };
      for (let i = 0; i < 4; i++) {
        const gy = -26 + r(i * 3 + 1) * 52;
        const gw = 14 + r(i * 3 + 2) * 18;
        const gx = (r(i * 3 + 3) - 0.5) * 18 - gw * 0.5;
        ctx.fillStyle = i % 2 === 0 ? "rgba(34, 211, 238, 0.72)" : "rgba(244, 63, 94, 0.72)";
        ctx.fillRect(gx, gy, gw, 2.2);
      }
    } else if (aura === "rainbow") {
      // lighter removed for Firefox/Zen Canvas2D performance
      const trMax = isLowQ ? 2 : 4;
      for (let i = 0; i < 5; i++) {
        const baseA = t * 2.8 + i * (Math.PI * 2 / 5);
        const hue = (i * 72 + t * 120) % 360;
        for (let tr = trMax; tr >= 0; tr--) {
          const a = baseA - tr * 0.14;
          if (Math.sin(a) < 0) continue;
          const ox = Math.cos(a) * 22;
          const oy = Math.sin(a * 1.4) * 18;
          ctx.fillStyle = `hsla(${hue}, 100%, 66%, ${(5 - tr) / 5})`;
          ctx.beginPath();
          ctx.arc(ox, oy, (5 - tr) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (aura === "void") {
      for (let i = 0; i < 2; i++) {
        const a = -t * 3.1 + i * Math.PI;
        const ox = Math.cos(a) * 20;
        const oy = -2 + Math.sin(a) * 14;
        ctx.fillStyle = "#c084fc";
        ctx.strokeStyle = "#3b0764";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox, oy - 3.5);
        ctx.lineTo(ox + 2.4, oy);
        ctx.lineTo(ox, oy + 3.5);
        ctx.lineTo(ox - 2.4, oy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  },
  // =====================================================================
  // AURA PARTICLES (all 13 auras — vector drawn, zero shadowBlur!)
  // (x, y) is fighter center; feet are at y + 28, head at y - 24.
  // =====================================================================
  spawnAuraParticles: function(x, y, aura, particlesArr, time) {
    if (!aura || aura === "none") return;
    if (typeof window !== "undefined") {
      if (window.SS_EFFECTS === "clean") return;
      if (window.SS_EFFECTS === "reduced" && Math.random() > 0.35) return;
    }
    if (particlesArr.length > 220) return;
    if (aura === "smoke" && Math.random() > 0.58) {
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 22,
        y: y + 24 + (Math.random() - 0.5) * 6,
        dx: (Math.random() - 0.5) * 0.7,
        dy: -(0.6 + Math.random() * 0.9),
        l: 32,
        maxL: 32,
        s: 4 + Math.random() * 3,
        t: "smoke",
        c: "#94a3b8"
      });
    } else if (aura === "fire" && Math.random() > 0.58) {
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + 24 + (Math.random() - 0.5) * 6,
        dx: (Math.random() - 0.5) * 0.5,
        dy: -(0.9 + Math.random() * 1.1),
        l: 30,
        maxL: 30,
        s: 2.2 + Math.random() * 1.8,
        t: "ember"
      });
    } else if (aura === "frost" && Math.random() > 0.68) {
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 36,
        y: y - 26 + Math.random() * 18,
        dx: (Math.random() - 0.5) * 0.35,
        dy: 0.4 + Math.random() * 0.4,
        l: 42,
        maxL: 42,
        s: 2.4 + Math.random() * 1.6,
        rot: Math.random() * Math.PI,
        drot: (Math.random() - 0.5) * 0.06,
        t: "frost"
      });
    } else if (aura === "nature" && Math.random() > 0.68) {
      const isPollen = Math.random() > 0.68;
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 38,
        y: y - 22 + Math.random() * 34,
        dx: (Math.random() - 0.5) * 0.45,
        dy: isPollen ? -(0.35 + Math.random() * 0.4) : 0.3 + Math.random() * 0.35,
        l: 50,
        maxL: 50,
        s: isPollen ? 2 : 4.2 + Math.random() * 2,
        rot: Math.random() * Math.PI * 2,
        drot: (Math.random() - 0.5) * 0.09,
        c: isPollen ? "#fde047" : Math.random() > 0.5 ? "#22c55e" : "#10b981",
        t: isPollen ? "pollen" : "nature"
      });
    } else if (aura === "sparkle" && Math.random() > 0.72) {
      const cols = ["#ffffff", "#fde047", "#bae6fd"];
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 36,
        y: y + (Math.random() - 0.5) * 48,
        dx: (Math.random() - 0.5) * 0.3,
        dy: -(0.25 + Math.random() * 0.3),
        l: 28,
        maxL: 28,
        s: 3.2 + Math.random() * 2.2,
        rot: Math.random() * Math.PI,
        c: cols[Math.floor(Math.random() * cols.length)],
        t: "sparkle"
      });
    } else if (aura === "hearts" && Math.random() > 0.72) {
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + 12 - Math.random() * 22,
        dx: (Math.random() - 0.5) * 0.2,
        dy: -(0.42 + Math.random() * 0.3),
        l: 52,
        maxL: 52,
        s: 4.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        c: Math.random() > 0.35 ? "#fb7185" : "#ef4444",
        t: "heart"
      });
    } else if (aura === "money" && Math.random() > 0.72) {
      const isCoin = Math.random() > 0.62;
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 38,
        y: y - 26 + Math.random() * 14,
        dx: (Math.random() - 0.5) * 0.65,
        dy: 0.45 + Math.random() * 0.5,
        l: 48,
        maxL: 48,
        s: isCoin ? 3.8 : 9.2,
        rot: Math.random() * Math.PI,
        drot: (Math.random() - 0.5) * 0.12,
        t: isCoin ? "coin" : "money"
      });
    } else if (aura === "shadow" && Math.random() > 0.45) {
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + 24 + (Math.random() - 0.5) * 6,
        dx: (Math.random() - 0.5) * 0.85,
        dy: -(0.85 + Math.random() * 1.2),
        l: 28,
        maxL: 28,
        s: 4.5 + Math.random() * 4,
        t: "shadow"
      });
    } else if (aura === "void" && Math.random() > 0.48) {
      const a = Math.random() * Math.PI * 2;
      const dist = 24 + Math.random() * 12;
      particlesArr.push({
        x: x + Math.cos(a) * dist,
        y: y + Math.sin(a) * dist,
        dx: -Math.cos(a) * 1.1,
        dy: -Math.sin(a) * 1.1,
        l: 22,
        maxL: 22,
        s: 2.5 + Math.random() * 2.2,
        c: Math.random() > 0.4 ? "#a855f7" : "#e879f9",
        t: "void"
      });
    } else if (aura === "glitch" && Math.random() > 0.65) {
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 48,
        dx: (Math.random() - 0.5) * 1.4,
        dy: (Math.random() - 0.5) * 0.3,
        l: 10 + Math.floor(Math.random() * 8),
        maxL: 18,
        s: 3 + Math.random() * 5,
        c: Math.random() > 0.5 ? "#22d3ee" : "#f43f5e",
        t: "glitch_px"
      });
    } else if (aura === "matrix" && Math.random() > 0.68) {
      const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$+-*/=<>:#%";
      const colX = Math.round((Math.random() - 0.5) * 38 / 8) * 8;
      particlesArr.push({
        x: x + colX,
        y: y - 30 + Math.random() * 12,
        dx: 0,
        dy: 0.55 + Math.random() * 0.45,
        l: 48,
        maxL: 48,
        s: 8.5,
        ch1: glyphs[Math.floor(Math.random() * glyphs.length)],
        ch2: glyphs[Math.floor(Math.random() * glyphs.length)],
        ch3: glyphs[Math.floor(Math.random() * glyphs.length)],
        t: "matrix"
      });
    } else if (aura === "rainbow" && Math.random() > 0.74) {
      const hue = ((time || 0) * 0.16 + Math.random() * 90) % 360;
      particlesArr.push({
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 48,
        dx: (Math.random() - 0.5) * 0.3,
        dy: -0.35,
        l: 28,
        maxL: 28,
        s: 3.2,
        c: `hsl(${hue}, 100%, 68%)`,
        rot: Math.random() * Math.PI,
        t: "sparkle"
      });
    } else if (aura === "electric" && Math.random() > 0.72) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.1 + Math.random() * 1.4;
      particlesArr.push({
        x: x + Math.cos(a) * 16,
        y: y + Math.sin(a) * 24,
        dx: Math.cos(a) * spd,
        dy: Math.sin(a) * spd,
        l: 16,
        maxL: 16,
        s: 2 + Math.random() * 1.2,
        c: Math.random() > 0.4 ? "#38bdf8" : "#ffffff",
        t: "elec_spark"
      });
    }
  },
  updateAndDrawParticle: function(ctx, p) {
    const ratio = Math.max(0, p.l / (p.maxL || 30));
    ctx.save();
    if (p.t === "smoke") {
      p.s += 0.18;
      ctx.globalAlpha = ratio * 0.38;
      ctx.fillStyle = p.c || "#94a3b8";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.t === "fire") {
      p.s *= 0.94;
      const waveX = Math.sin(p.l * 0.35 + (p.phase || 0)) * 0.5;
      p.x += waveX;
      ctx.globalAlpha = Math.min(1, ratio * 1.3);
      ctx.fillStyle = ratio > 0.55 ? "#f97316" : "#ef4444";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.s * 1.3);
      ctx.quadraticCurveTo(p.x + p.s, p.y, p.x, p.y + p.s * 0.7);
      ctx.quadraticCurveTo(p.x - p.s, p.y, p.x, p.y - p.s * 1.3);
      ctx.fill();
      if (ratio > 0.4) {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.s * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.t === "ember") {
      ctx.globalAlpha = ratio;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s * ratio, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.t === "frost") {
      ctx.globalAlpha = ratio * 0.9;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      p.rot = (p.rot || 0) + (p.drot || 0.04);
      ctx.strokeStyle = "#bae6fd";
      ctx.lineWidth = 1.2;
      const r = p.s;
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI / 3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * r, -Math.sin(a) * r);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 1.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.t === "nature") {
      ctx.globalAlpha = Math.min(1, ratio * 1.4);
      p.x += Math.sin(p.l * 0.14) * 0.55;
      p.rot = (p.rot || 0) + (p.drot || 0.06);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c || "#22c55e";
      ctx.strokeStyle = "#064e3b";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.s, p.s * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.moveTo(-p.s * 0.7, 0);
      ctx.lineTo(p.s * 0.7, 0);
      ctx.stroke();
    } else if (p.t === "pollen") {
      ctx.globalAlpha = ratio * 0.85;
      ctx.fillStyle = p.c || "#fde047";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.t === "sparkle") {
      const pulse = Math.sin(ratio * Math.PI);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = p.c || "#ffffff";
      this._drawStar4(ctx, p.x, p.y, p.s * pulse, p.s * 0.3 * pulse, (p.rot || 0) + ratio * 1.2);
    } else if (p.t === "heart") {
      p.x += Math.sin(p.l * 0.08 + (p.phase || 0)) * 0.28;
      const fadeIn = Math.min(1, (1 - ratio) * 5);
      const sc = Math.min(1, ratio * 2.2) * fadeIn;
      ctx.globalAlpha = sc;
      ctx.fillStyle = p.c || "#fb7185";
      ctx.strokeStyle = "#4c0519";
      ctx.lineWidth = 1;
      this._drawHeartShape(ctx, p.x, p.y, p.s * sc);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(p.x - p.s * 0.24 * sc, p.y - p.s * 0.32 * sc, p.s * 0.14 * sc, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.t === "money") {
      ctx.globalAlpha = Math.min(1, ratio * 1.5);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      p.rot = (p.rot || 0) + (p.drot || 0.12);
      ctx.fillStyle = "#22c55e";
      ctx.strokeStyle = "#052e16";
      ctx.lineWidth = 1.1;
      ctx.fillRect(-p.s * 0.5, -p.s * 0.28, p.s, p.s * 0.56);
      ctx.strokeRect(-p.s * 0.5, -p.s * 0.28, p.s, p.s * 0.56);
      ctx.fillStyle = "#dcfce7";
      ctx.font = "bold 6px monospace";
      ctx.textAlign = "center";
      ctx.fillText("$", 0, 2);
    } else if (p.t === "coin") {
      ctx.globalAlpha = Math.min(1, ratio * 1.5);
      const flip = Math.max(0.25, Math.abs(Math.cos(p.l * 0.25)));
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.s * flip, p.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.t === "shadow") {
      p.s *= 0.96;
      ctx.globalAlpha = ratio * 0.65;
      ctx.fillStyle = "#120f24";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(139, 92, 246, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (p.t === "void") {
      ctx.globalAlpha = ratio;
      ctx.fillStyle = p.c || "#a855f7";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.s);
      ctx.lineTo(p.x + p.s * 0.7, p.y);
      ctx.lineTo(p.x, p.y + p.s);
      ctx.lineTo(p.x - p.s * 0.7, p.y);
      ctx.closePath();
      ctx.fill();
    } else if (p.t === "glitch_px") {
      ctx.globalAlpha = ratio * 0.9;
      ctx.fillStyle = p.c || "#22d3ee";
      ctx.fillRect(p.x, p.y, p.s, 2.2);
    } else if (p.t === "matrix") {
      const fadeIn = Math.min(1, (1 - ratio) * 4);
      const baseA = ratio * fadeIn;
      ctx.font = `800 ${Math.round(p.s)}px Consolas, 'Courier New', monospace`;
      ctx.textAlign = "center";
      ctx.globalAlpha = baseA * 0.95;
      ctx.fillStyle = "#dcfce7";
      ctx.fillText(p.ch1 || p.char || "A", p.x, p.y);
      if (p.ch2) {
        ctx.globalAlpha = baseA * 0.6;
        ctx.fillStyle = "#22c55e";
        ctx.fillText(p.ch2, p.x, p.y - 8);
      }
      if (p.ch3) {
        ctx.globalAlpha = baseA * 0.28;
        ctx.fillStyle = "#15803d";
        ctx.fillText(p.ch3, p.x, p.y - 16);
      }
    } else if (p.t === "elec_spark") {
      p.dx *= 0.9;
      p.dy *= 0.9;
      ctx.globalAlpha = ratio;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = p.c || "#38bdf8";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x - p.dx * 2.5, p.y - p.dy * 2.5);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s * 0.55 * ratio, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    p.x += p.dx;
    p.y += p.dy;
    p.l--;
    return p.l > 0;
  }
};
