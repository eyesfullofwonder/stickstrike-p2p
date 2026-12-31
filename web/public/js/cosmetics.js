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
  _ANIMATED_HATS: new Set(["rgb", "wizard", "crown", "demon"]),
  drawHat: function(ctx, hatType, color, facingLeft, time) {
    if (!hatType || hatType === "none") return;
    // Use crisp raw vector when magnified (Customize preview / thumbnails) and 2x sprite cache in-game for 144 FPS
    const tr = ctx.getTransform ? ctx.getTransform() : null;
    const drawScale = tr ? Math.hypot(tr.a, tr.b) : 1;
    if (drawScale <= 2.2 && !this._ANIMATED_HATS.has(hatType) && typeof document !== "undefined") {
      const key = `${hatType}|${color || "#ed4245"}|${facingLeft ? 1 : 0}`;
      let spr = this._hatSpriteCache.get(key);
      if (!spr) {
        spr = document.createElement("canvas");
        spr.width = 160;
        spr.height = 160;
        const sctx = spr.getContext("2d");
        sctx.save();
        sctx.scale(2, 2);
        sctx.translate(40, 64);
        this._drawHatRaw(sctx, hatType, color, facingLeft, 0);
        sctx.restore();
        if (this._hatSpriteCache.size > 160) this._hatSpriteCache.clear();
        this._hatSpriteCache.set(key, spr);
      }
      ctx.drawImage(spr, -40, -64, 80, 80);
      return;
    }
    this._drawHatRaw(ctx, hatType, color, facingLeft, time);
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
      const darkC = typeof shadeColor === "function" ? shadeColor(accent, -0.35) : "#7f1d1d";
      const lightC = typeof shadeColor === "function" ? shadeColor(accent, 0.25) : "#f87171";
      const capGrad = ctx.createLinearGradient(-12, -34, 12, -21);
      capGrad.addColorStop(0, darkC);
      capGrad.addColorStop(0.55, accent);
      capGrad.addColorStop(1, lightC);
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.arc(0, -22, 11.8, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(-5, -28, -5.5, -22);
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(5, -28, 5.5, -22);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.26)";
      ctx.beginPath();
      ctx.ellipse(2.5, -30.2, 4.8, 1.8, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, -22, 11.8, Math.PI, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = darkC;
      ctx.beginPath();
      ctx.arc(0, -33.8, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const brimGrad = ctx.createLinearGradient(-22, -24.5, -6, -20.5);
      brimGrad.addColorStop(0, "#1e1b26");
      brimGrad.addColorStop(0.5, darkC);
      brimGrad.addColorStop(1, accent);
      ctx.fillStyle = brimGrad;
      ctx.beginPath();
      ctx.moveTo(-22.5, -22.5);
      ctx.quadraticCurveTo(-15, -25.8, -6.5, -24.5);
      ctx.lineTo(-6.5, -21);
      ctx.quadraticCurveTo(-15, -20.2, -22.5, -22.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      this._roundRect(ctx, 1.2, -29.2, 5.6, 4.8, 1.6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(2.3, -28.2, 3.4, 1.4);
    } else if (hatType === "cowboy") {
      const brimGrad = ctx.createLinearGradient(-22, -29, 22, -21);
      brimGrad.addColorStop(0, "#451a03");
      brimGrad.addColorStop(0.5, "#78350f");
      brimGrad.addColorStop(1, "#451a03");
      ctx.fillStyle = brimGrad;
      ctx.beginPath();
      ctx.moveTo(-22, -30);
      ctx.quadraticCurveTo(-12, -22.5, 0, -23.8);
      ctx.quadraticCurveTo(12, -22.5, 22, -30);
      ctx.quadraticCurveTo(15.5, -19.8, 0, -20.8);
      ctx.quadraticCurveTo(-15.5, -19.8, -22, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const crownGrad = ctx.createLinearGradient(-11, -40, 11, -24);
      crownGrad.addColorStop(0, "#6b3410");
      crownGrad.addColorStop(0.55, "#9a5020");
      crownGrad.addColorStop(1, "#b45d24");
      ctx.fillStyle = crownGrad;
      ctx.beginPath();
      ctx.moveTo(-11.2, -24.2);
      ctx.lineTo(-9.4, -38.8);
      ctx.quadraticCurveTo(-5, -42.5, 0, -37.8);
      ctx.quadraticCurveTo(5, -42.5, 9.4, -38.8);
      ctx.lineTo(11.2, -24.2);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(-12, -43, 9, 20);
      ctx.fillStyle = "rgba(255,224,180,0.25)";
      ctx.beginPath();
      ctx.ellipse(4.5, -34, 2.8, 6.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-11.2, -24.2);
      ctx.lineTo(-9.4, -38.8);
      ctx.quadraticCurveTo(-5, -42.5, 0, -37.8);
      ctx.quadraticCurveTo(5, -42.5, 9.4, -38.8);
      ctx.lineTo(11.2, -24.2);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "#291408";
      this._roundRect(ctx, -11, -29.2, 22, 4.6, 1.5);
      ctx.fill();
      ctx.stroke();
      const bGrad = ctx.createLinearGradient(1.5, -29.8, 7, -24.2);
      bGrad.addColorStop(0, "#fef08a");
      bGrad.addColorStop(0.5, "#f59e0b");
      bGrad.addColorStop(1, "#92400e");
      ctx.fillStyle = bGrad;
      this._roundRect(ctx, 1.5, -29.8, 5.8, 5.6, 1.4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#291408";
      ctx.fillRect(3.2, -28.2, 2.4, 2.4);
    } else if (hatType === "halo") {
      const floatY = -41.5;
      ctx.save();
      ctx.strokeStyle = "rgba(253, 224, 71, 0.28)";
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.ellipse(0, floatY, 14, 4.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.ellipse(0, floatY, 14, 4.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      const hGrad = ctx.createLinearGradient(-14, floatY - 4, 14, floatY + 4);
      hGrad.addColorStop(0, "#f59e0b");
      hGrad.addColorStop(0.5, "#fef08a");
      hGrad.addColorStop(1, "#eab308");
      ctx.strokeStyle = hGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, floatY, 14, 4.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, floatY - 0.6, 12.5, 3.2, 0, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      this._drawStar4(ctx, 11.5, floatY - 2.6, 3.6, 1.1, 0.4);
      ctx.fillStyle = "#fef08a";
      this._drawStar4(ctx, -11.5, floatY + 2.4, 2.5, 0.8, -0.4);
      ctx.restore();
    } else if (hatType === "mohawk") {
      const darkC = typeof shadeColor === "function" ? shadeColor(accent, -0.4) : "#7f1d1d";
      const lightC = typeof shadeColor === "function" ? shadeColor(accent, 0.42) : "#fca5a5";
      const mGrad = ctx.createLinearGradient(0, -55, 0, -20);
      mGrad.addColorStop(0, lightC);
      mGrad.addColorStop(0.45, accent);
      mGrad.addColorStop(1, darkC);
      const traceMohawk = () => {
        ctx.beginPath();
        ctx.moveTo(-11, -18);
        ctx.lineTo(-22.5, -23.5);
        ctx.lineTo(-11, -25.5);
        ctx.lineTo(-24.5, -36);
        ctx.lineTo(-9, -32.5);
        ctx.lineTo(-16.5, -49.5);
        ctx.lineTo(-3, -36.5);
        ctx.lineTo(-1.5, -55.5);
        ctx.lineTo(5.5, -36.5);
        ctx.lineTo(14, -49);
        ctx.lineTo(10, -33.5);
        ctx.lineTo(20.5, -37.5);
        ctx.lineTo(11, -26);
        ctx.lineTo(7, -23);
        ctx.lineTo(-9, -23);
        ctx.closePath();
      };
      ctx.fillStyle = mGrad;
      traceMohawk();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(-26, -27.5, 50, 11);
      ctx.fillStyle = "rgba(255,255,255,0.32)";
      ctx.beginPath();
      ctx.moveTo(-2.5, -36.5);
      ctx.lineTo(-1.5, -53.5);
      ctx.lineTo(1.8, -36.5);
      ctx.moveTo(6, -36.5);
      ctx.lineTo(13, -47);
      ctx.lineTo(8.5, -33.5);
      ctx.moveTo(-9, -32.5);
      ctx.lineTo(-15.5, -47.5);
      ctx.lineTo(-5.5, -34.5);
      ctx.fill();
      ctx.restore();
      traceMohawk();
      ctx.stroke();
    } else if (hatType === "afro") {
      const drawAfroPath = () => {
        ctx.beginPath();
        ctx.moveTo(-14, -22);
        ctx.bezierCurveTo(-24.5, -23, -26.5, -37.5, -18, -42.5);
        ctx.bezierCurveTo(-20.5, -52.5, -7, -57.5, 0, -54.5);
        ctx.bezierCurveTo(7, -57.5, 20.5, -52.5, 18, -42.5);
        ctx.bezierCurveTo(26.5, -37.5, 24.5, -23, 14, -22);
        ctx.quadraticCurveTo(0, -25, -14, -22);
        ctx.closePath();
      };
      const aGrad = ctx.createRadialGradient(5, -44, 3, -2, -37, 25);
      aGrad.addColorStop(0, "#7c4f2e");
      aGrad.addColorStop(0.55, "#4a2c18");
      aGrad.addColorStop(1, "#26140a");
      ctx.fillStyle = aGrad;
      drawAfroPath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(255,220,185,0.18)";
      ctx.beginPath();
      ctx.ellipse(6, -47, 10, 5.2, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,215,180,0.22)";
      ctx.lineWidth = 1.4;
      const curls = [[-9, -42, 4], [4, -44, 4.5], [12, -34, 3.8], [-12, -31, 3.6], [1, -33, 4]];
      for (let ci = 0; ci < curls.length; ci++) {
        ctx.beginPath();
        ctx.arc(curls[ci][0], curls[ci][1], curls[ci][2], 3.1, 5.8);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      drawAfroPath();
      ctx.stroke();
      ctx.save();
      ctx.translate(-16, -45);
      ctx.rotate(-0.55);
      ctx.fillStyle = "#f59e0b";
      this._roundRect(ctx, -2.5, -9, 5, 8, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (hatType === "crown") {
      const vGrad = ctx.createLinearGradient(0, -40, 0, -26);
      vGrad.addColorStop(0, "#ef4444");
      vGrad.addColorStop(1, "#7f1d1d");
      ctx.fillStyle = vGrad;
      ctx.beginPath();
      ctx.ellipse(0, -31.5, 10.5, 7.5, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      const traceCrown = () => {
        ctx.beginPath();
        ctx.moveTo(-12.8, -24.5);
        ctx.lineTo(-15.8, -40.8);
        ctx.lineTo(-7.5, -33.5);
        ctx.lineTo(0, -45);
        ctx.lineTo(7.5, -33.5);
        ctx.lineTo(15.8, -40.8);
        ctx.lineTo(12.8, -24.5);
        ctx.closePath();
      };
      const cGrad = ctx.createLinearGradient(-14, -45, 14, -24);
      cGrad.addColorStop(0, "#fef08a");
      cGrad.addColorStop(0.5, "#facc15");
      cGrad.addColorStop(1, "#b45309");
      ctx.fillStyle = cGrad;
      traceCrown();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(120, 53, 15, 0.35)";
      ctx.fillRect(-16, -29.2, 32, 5.5);
      ctx.fillStyle = "rgba(255,255,255,0.38)";
      ctx.beginPath();
      ctx.moveTo(0, -45);
      ctx.lineTo(4.2, -29.5);
      ctx.lineTo(0, -29.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      traceCrown();
      ctx.stroke();
      ctx.fillStyle = "#fef9c3";
      const tips = [[0, -45.5, 2.3], [-15.8, -41, 1.8], [15.8, -41, 1.8]];
      for (let ti = 0; ti < tips.length; ti++) {
        ctx.beginPath();
        ctx.arc(tips[ti][0], tips[ti][1], tips[ti][2], 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const dGrad = ctx.createLinearGradient(-3, -36, 3, -29);
      dGrad.addColorStop(0, "#cffafe");
      dGrad.addColorStop(0.5, "#22d3ee");
      dGrad.addColorStop(1, "#0284c7");
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.moveTo(0, -36.8);
      ctx.lineTo(3.4, -32.8);
      ctx.lineTo(0, -29);
      ctx.lineTo(-3.4, -32.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(-8.5, -31.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8.5, -31.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (hatType === "wizard") {
      const sway = Math.sin(t * 3.8) * 4.2;
      const bGrad = ctx.createLinearGradient(-19, -25, 19, -24);
      bGrad.addColorStop(0, "#0f172a");
      bGrad.addColorStop(0.5, "#1e3a8a");
      bGrad.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.ellipse(0, -24.5, 19, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const traceWiz = () => {
        ctx.beginPath();
        ctx.moveTo(-12.8, -25);
        ctx.quadraticCurveTo(-9, -43.5, -4 + sway * 0.4, -50.5);
        ctx.quadraticCurveTo(3 + sway * 0.8, -58.5, 12.5 + sway, -53);
        ctx.quadraticCurveTo(8 + sway * 0.4, -44, 12.8, -25);
        ctx.closePath();
      };
      const wGrad = ctx.createLinearGradient(-12, -55, 12, -25);
      wGrad.addColorStop(0, "#4f46e5");
      wGrad.addColorStop(0.5, "#2563eb");
      wGrad.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = wGrad;
      traceWiz();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
      ctx.fillRect(-15, -59, 13, 36);
      ctx.fillStyle = "rgba(147, 197, 253, 0.2)";
      ctx.beginPath();
      ctx.ellipse(4, -39, 3, 10, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      traceWiz();
      ctx.stroke();
      const bandGrad = ctx.createLinearGradient(-12, -29.5, 12, -25);
      bandGrad.addColorStop(0, "#b45309");
      bandGrad.addColorStop(0.5, "#facc15");
      bandGrad.addColorStop(1, "#b45309");
      ctx.fillStyle = bandGrad;
      this._roundRect(ctx, -12.4, -29.8, 24.8, 4.4, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      this._drawStar4(ctx, -3.5, -38.5, 3.5, 1.1, t * 0.6);
      this._drawStar4(ctx, 4.5 + sway * 0.3, -46.5, 2.7, 0.9, -t * 0.8);
      ctx.beginPath();
      ctx.arc(4.2, -35.5, 2.6, 0.4, Math.PI * 1.65);
      ctx.arc(5.4, -35.5, 2, Math.PI * 1.55, 0.5, true);
      ctx.closePath();
      ctx.fill();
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
      const rgbCol = `hsl(${hue}, 95%, 56%)`;
      const rgbCol2 = `hsl(${(hue + 60) % 360}, 95%, 60%)`;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6.8;
      ctx.beginPath();
      ctx.arc(0, -20, 14.6, Math.PI * 1.05, -0.05);
      ctx.stroke();
      ctx.strokeStyle = "#1e2433";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.arc(0, -20, 14.6, Math.PI * 1.05, -0.05);
      ctx.stroke();
      ctx.strokeStyle = rgbCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -20, 15.6, Math.PI * 1.22, Math.PI * 1.78);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      const drawCup = (cx, col) => {
        const cGrad = ctx.createLinearGradient(cx, -22.5, cx + 6.5, -9.5);
        cGrad.addColorStop(0, "#334155");
        cGrad.addColorStop(1, "#0f172a");
        ctx.fillStyle = cGrad;
        this._roundRect(ctx, cx, -22.5, 6.6, 13, 2.8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = col;
        this._roundRect(ctx, cx + 1.7, -20, 3.2, 8, 1.4);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(cx + 2.3, -19.2, 1.1, 6.4);
      };
      drawCup(-17.8, rgbCol);
      drawCup(11.2, rgbCol2);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(13, -10.5);
      ctx.quadraticCurveTo(15.5, -6.5, 10, -6);
      ctx.stroke();
      ctx.fillStyle = rgbCol2;
      ctx.beginPath();
      ctx.arc(9.5, -6, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (hatType === "tophat") {
      const brimGrad = ctx.createLinearGradient(-18, -28, 18, -23);
      brimGrad.addColorStop(0, "#0b0d14");
      brimGrad.addColorStop(0.5, "#262d42");
      brimGrad.addColorStop(1, "#0b0d14");
      ctx.fillStyle = brimGrad;
      this._roundRect(ctx, -17.5, -27.5, 35, 4.6, 2.3);
      ctx.fill();
      ctx.stroke();
      const traceTop = () => {
        ctx.beginPath();
        ctx.moveTo(-10.2, -27.5);
        ctx.lineTo(-11.8, -50);
        ctx.quadraticCurveTo(0, -52.2, 11.8, -50);
        ctx.lineTo(10.2, -27.5);
        ctx.closePath();
      };
      const tGrad = ctx.createLinearGradient(-12, -50, 12, -28);
      tGrad.addColorStop(0, "#0b0e17");
      tGrad.addColorStop(0.55, "#23293d");
      tGrad.addColorStop(0.78, "#38415e");
      tGrad.addColorStop(1, "#111522");
      ctx.fillStyle = tGrad;
      traceTop();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fillRect(3.2, -52, 3.6, 26);
      ctx.restore();
      traceTop();
      ctx.stroke();
      const ribGrad = ctx.createLinearGradient(-10, -32.5, 10, -27.5);
      ribGrad.addColorStop(0, "#991b1b");
      ribGrad.addColorStop(0.5, "#ef4444");
      ribGrad.addColorStop(1, "#991b1b");
      ctx.fillStyle = ribGrad;
      ctx.fillRect(-10.3, -32.4, 20.6, 4.8);
      ctx.strokeRect(-10.3, -32.4, 20.6, 4.8);
      ctx.fillStyle = "#facc15";
      this._roundRect(ctx, 1.5, -32.8, 4.6, 5.5, 1.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(2.8, -31.4, 2, 2.7);
      ctx.save();
      ctx.translate(-5.8, -34.5);
      ctx.rotate(-0.22);
      ctx.fillStyle = "#f8fafc";
      this._roundRect(ctx, -2.8, -5.5, 5.6, 6.8, 0.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(0, -3.6);
      ctx.lineTo(1.5, -2);
      ctx.lineTo(0, -0.4);
      ctx.lineTo(-1.5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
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
      const darkC = typeof shadeColor === "function" ? shadeColor(accent, -0.3) : "#334155";
      const drawEar = (dir, hasRing) => {
        const eGrad = ctx.createLinearGradient(dir * 4, -24, dir * 14, -40);
        eGrad.addColorStop(0, darkC);
        eGrad.addColorStop(1, accent);
        ctx.fillStyle = eGrad;
        ctx.beginPath();
        ctx.moveTo(dir * 3.2, -24.2);
        ctx.quadraticCurveTo(dir * 10.5, -40.5, dir * 14, -40.2);
        ctx.quadraticCurveTo(dir * 14.5, -29, dir * 11.8, -24.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const inGrad = ctx.createLinearGradient(dir * 6, -25, dir * 12, -36);
        inGrad.addColorStop(0, "#fb7185");
        inGrad.addColorStop(1, "#fecdd3");
        ctx.fillStyle = inGrad;
        ctx.beginPath();
        ctx.moveTo(dir * 5.4, -25.4);
        ctx.quadraticCurveTo(dir * 9.5, -35.5, dir * 11.8, -36.2);
        ctx.quadraticCurveTo(dir * 12, -29.5, dir * 10.3, -25.4);
        ctx.closePath();
        ctx.fill();
        if (hasRing) {
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(dir * 12.6, -30.5, 2.1, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.8;
        }
      };
      drawEar(-1, false);
      drawEar(1, true);
    } else if (hatType === "kabuto") {
      const nGrad = ctx.createLinearGradient(0, -27, 0, -18);
      nGrad.addColorStop(0, "#1e293b");
      nGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = nGrad;
      ctx.beginPath();
      ctx.moveTo(-16.2, -19.2);
      ctx.lineTo(-12.5, -27);
      ctx.lineTo(12.5, -27);
      ctx.lineTo(16.2, -19.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-14.6, -22.2);
      ctx.lineTo(14.6, -22.2);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      const dGrad = ctx.createRadialGradient(3, -33, 2, 0, -25, 15);
      dGrad.addColorStop(0, "#475569");
      dGrad.addColorStop(0.55, "#1e293b");
      dGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.arc(0, -24.5, 13.8, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, -38);
      ctx.lineTo(-7, -24);
      ctx.moveTo(6, -38);
      ctx.lineTo(7, -24);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.ellipse(3.5, -33.2, 6, 2.8, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, -24.5, 13.8, Math.PI, 0);
      ctx.closePath();
      ctx.stroke();
      const kBand = ctx.createLinearGradient(-14, -26.5, 14, -22);
      kBand.addColorStop(0, "#991b1b");
      kBand.addColorStop(0.5, "#ef4444");
      kBand.addColorStop(1, "#991b1b");
      ctx.fillStyle = kBand;
      this._roundRect(ctx, -14.4, -26.8, 28.8, 4.4, 1.5);
      ctx.fill();
      ctx.stroke();
      const gGrad = ctx.createLinearGradient(0, -47, 0, -27);
      gGrad.addColorStop(0, "#fef08a");
      gGrad.addColorStop(0.5, "#facc15");
      gGrad.addColorStop(1, "#b45309");
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(-11.5, -46.8);
      ctx.lineTo(-3, -36.5);
      ctx.lineTo(0, -41.5);
      ctx.lineTo(3, -36.5);
      ctx.lineTo(11.5, -46.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(0, -30.8, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(0, -30.8, 1, 0, Math.PI * 2);
      ctx.fill();
    } else if (hatType === "astronaut") {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11.5, -21);
      ctx.lineTo(-15.2, -36);
      ctx.stroke();
      const blink = Math.sin(t * 7) > 0;
      ctx.fillStyle = blink ? "#ff4757" : "#991b1b";
      ctx.beginPath();
      ctx.arc(-15.2, -36.8, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.lineWidth = 1.9;
      const aGrad = ctx.createRadialGradient(-4, -23, 2, 0, -17, 15);
      aGrad.addColorStop(0, "#ffffff");
      aGrad.addColorStop(0.65, "#e2e8f0");
      aGrad.addColorStop(1, "#94a3b8");
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.arc(0, -17, 13.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const vGrad = ctx.createLinearGradient(-4, -24, 12, -10);
      vGrad.addColorStop(0, "#38bdf8");
      vGrad.addColorStop(0.45, "#0284c7");
      vGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = vGrad;
      this._roundRect(ctx, -3.8, -24.2, 15.6, 13.4, 6.2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.beginPath();
      ctx.ellipse(2.2, -20.8, 4.8, 2, -0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(186,230,253,0.45)";
      ctx.beginPath();
      ctx.arc(8.2, -15.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      const colGrad = ctx.createLinearGradient(-10, -7, 10, -3);
      colGrad.addColorStop(0, "#334155");
      colGrad.addColorStop(0.5, "#64748b");
      colGrad.addColorStop(1, "#1e293b");
      ctx.fillStyle = colGrad;
      this._roundRect(ctx, -10.5, -6.8, 21, 3.8, 1.4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(-5.5, -6, 3, 2.2);
      ctx.fillRect(2.5, -6, 3, 2.2);
    } else if (hatType === "duck") {
      const bob = Math.sin(t * 5) * 1.2;
      ctx.save();
      ctx.translate(0, bob);
      const dGrad = ctx.createRadialGradient(2, -34, 2, 0, -29, 13);
      dGrad.addColorStop(0, "#fef08a");
      dGrad.addColorStop(0.6, "#facc15");
      dGrad.addColorStop(1, "#ca8a04");
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.ellipse(-1, -27.8, 10.4, 6.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(4, -40.5);
      ctx.quadraticCurveTo(2, -44.2, 6, -42.5);
      ctx.quadraticCurveTo(8, -44.5, 8.5, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.2, -35, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.ellipse(-2.2, -27.5, 5.2, 3.2, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#a16207";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      const billGrad = ctx.createLinearGradient(9, -36, 16, -32);
      billGrad.addColorStop(0, "#fb923c");
      billGrad.addColorStop(1, "#ea580c");
      ctx.fillStyle = billGrad;
      ctx.beginPath();
      ctx.ellipse(12.2, -34.4, 3.9, 2.2, 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(7.2, -36.4, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(7.7, -37, 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (hatType === "propeller") {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(0, -22, 11.8, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#3b82f6";
      ctx.beginPath();
      ctx.moveTo(0, -33.8);
      ctx.arc(0, -22, 11.8, -Math.PI * 0.66, -Math.PI * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(0, -33.8);
      ctx.arc(0, -22, 11.8, -Math.PI * 0.34, 0);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.fillRect(-13, -35, 9, 15);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.ellipse(3, -30, 4.2, 1.6, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, -22, 11.8, Math.PI, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      this._roundRect(ctx, -12.4, -24.2, 24.8, 3.2, 1.5);
      ctx.fill();
      ctx.stroke();
      const bladeW = 14.5;
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -33.8);
      ctx.lineTo(0, -39.5);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;
      ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
      ctx.beginPath();
      ctx.ellipse(0, -39.8, 14.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.ellipse(0, -39.8, bladeW, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(0, -39.8, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (hatType === "pumpkin") {
      ctx.fillStyle = "#166534";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2.5, -28.5);
      ctx.quadraticCurveTo(-1.5, -35.5, 4.5, -36.5);
      ctx.quadraticCurveTo(3.5, -32.5, 2, -28.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, -31.5);
      ctx.bezierCurveTo(6.5, -34, 9.5, -31.5, 7, -28.5);
      ctx.stroke();
      const pGrad = ctx.createRadialGradient(-3.5, -21, 2, 0, -17, 15);
      pGrad.addColorStop(0, "#fb923c");
      pGrad.addColorStop(0.55, "#ea580c");
      pGrad.addColorStop(1, "#9a3412");
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-6.2, -17, 7.6, 11.2, -0.06, 0, Math.PI * 2);
      ctx.ellipse(6.2, -17, 7.6, 11.2, 0.06, 0, Math.PI * 2);
      ctx.ellipse(0, -17, 8.2, 12.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -17, 13.8, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(124, 45, 18, 0.65)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(-5.5, -17, 11.2, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.5, -17, 11.2, Math.PI * 0.58, Math.PI * 1.42);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 237, 213, 0.22)";
      ctx.beginPath();
      ctx.ellipse(-5, -23.5, 4.2, 2.2, -0.35, 0, Math.PI * 2);
      ctx.fill();
      const flicker = 0.5 + 0.5 * Math.sin(t * 11);
      const glow = flicker > 0.35 ? "#fef08a" : "#fde047";
      const glowRim = "#f59e0b";
      const drawCarved = (pathFn) => {
        ctx.fillStyle = "#451a03";
        ctx.beginPath();
        pathFn(0, 0.8);
        ctx.fill();
        ctx.fillStyle = glowRim;
        ctx.beginPath();
        pathFn(0, 0);
        ctx.fill();
        ctx.save();
        ctx.fillStyle = glow;
        ctx.beginPath();
        pathFn(0.2, -0.2);
        ctx.fill();
        ctx.restore();
      };
      drawCarved((ox, oy) => {
        ctx.moveTo(0.2 + ox, -21.2 + oy);
        ctx.lineTo(4.6 + ox, -18.8 + oy);
        ctx.lineTo(0.6 + ox, -17.5 + oy);
        ctx.closePath();
      });
      drawCarved((ox, oy) => {
        ctx.moveTo(10.8 + ox, -21.2 + oy);
        ctx.lineTo(6.6 + ox, -18.8 + oy);
        ctx.lineTo(10.4 + ox, -17.5 + oy);
        ctx.closePath();
      });
      drawCarved((ox, oy) => {
        ctx.moveTo(5.6 + ox, -17.4 + oy);
        ctx.lineTo(4.4 + ox, -15.3 + oy);
        ctx.lineTo(6.8 + ox, -15.3 + oy);
        ctx.closePath();
      });
      drawCarved((ox, oy) => {
        ctx.moveTo(-0.5 + ox, -13.6 + oy);
        ctx.lineTo(1.8 + ox, -11.6 + oy);
        ctx.lineTo(3.3 + ox, -13 + oy);
        ctx.lineTo(4.8 + ox, -11.5 + oy);
        ctx.lineTo(6.5 + ox, -13 + oy);
        ctx.lineTo(8 + ox, -11.5 + oy);
        ctx.lineTo(10.8 + ox, -13.6 + oy);
        ctx.lineTo(9.2 + ox, -9.8 + oy);
        ctx.lineTo(7.4 + ox, -10.8 + oy);
        ctx.lineTo(5.6 + ox, -9.3 + oy);
        ctx.lineTo(3.8 + ox, -10.8 + oy);
        ctx.lineTo(1.5 + ox, -9.8 + oy);
        ctx.closePath();
      });
    } else if (hatType === "knight") {
      const w = Math.sin(t * 6.5) * 2.4;
      ctx.fillStyle = "#991b1b";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1, -30);
      ctx.bezierCurveTo(-4, -42, -13 + w * 0.5, -45, -18 + w, -35);
      ctx.bezierCurveTo(-13 + w * 0.4, -36, -8, -33, -4, -29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(1, -30.5);
      ctx.bezierCurveTo(-3, -39, -11 + w * 0.5, -42, -15.5 + w * 0.9, -35.5);
      ctx.bezierCurveTo(-10 + w * 0.4, -37, -5, -34, -2, -30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      this._roundRect(ctx, -3.5, -31.5, 7, 3.2, 1.5);
      ctx.fill();
      ctx.stroke();
      const sGrad = ctx.createLinearGradient(-12, -29, 12, -6);
      sGrad.addColorStop(0, "#e2e8f0");
      sGrad.addColorStop(0.45, "#94a3b8");
      sGrad.addColorStop(1, "#475569");
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.moveTo(-11.5, -24.5);
      ctx.quadraticCurveTo(-11.5, -29.5, -5, -29.5);
      ctx.lineTo(5.5, -29.5);
      ctx.quadraticCurveTo(11.8, -29.5, 11.8, -24.5);
      ctx.lineTo(11, -8.5);
      ctx.quadraticCurveTo(10.8, -5.8, 7, -5.8);
      ctx.lineTo(-7.5, -5.8);
      ctx.quadraticCurveTo(-11.2, -5.8, -11.4, -8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      this._roundRect(ctx, -9.5, -27.5, 4.5, 19.5, 2);
      ctx.fill();
      ctx.fillStyle = "rgba(15,23,42,0.22)";
      ctx.fillRect(-10.5, -9, 21, 2.6);
      const gGrad = ctx.createLinearGradient(0, -29, 0, -6);
      gGrad.addColorStop(0, "#fef08a");
      gGrad.addColorStop(0.5, "#eab308");
      gGrad.addColorStop(1, "#a16207");
      ctx.fillStyle = gGrad;
      ctx.fillRect(-10.8, -20.2, 21.8, 4.2);
      ctx.fillRect(2, -28.8, 4.2, 22.2);
      ctx.strokeStyle = "rgba(120, 53, 15, 0.7)";
      ctx.lineWidth = 0.9;
      ctx.strokeRect(-10.8, -20.2, 21.8, 4.2);
      ctx.strokeRect(2, -28.8, 4.2, 22.2);
      ctx.fillStyle = "#0b0d14";
      ctx.beginPath();
      this._roundRect(ctx, -1.2, -19.2, 12.2, 2.3, 1);
      ctx.fill();
      ctx.beginPath();
      this._roundRect(ctx, 3.1, -18.6, 2.1, 10.6, 1);
      ctx.fill();
      ctx.fillStyle = "#1e293b";
      for (let vi = 0; vi < 3; vi++) {
        ctx.beginPath();
        ctx.arc(-5.5 + vi * 2.2, -11.5, 0.85, 0, Math.PI * 2);
        ctx.arc(7.2 + vi * 1.4, -11.5, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(-8.5, -24.8, 0.9, 0, Math.PI * 2);
      ctx.arc(8.8, -24.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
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
