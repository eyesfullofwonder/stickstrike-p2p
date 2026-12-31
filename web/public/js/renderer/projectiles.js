if (typeof window !== "undefined" && typeof window.laserSprite === "undefined") {
  window.laserSprite = new Image();
  window.laserSprite.src = "assets/effects/laser.png";
}
function renderProjectiles(ctx, projectiles, dt) {
  const safeDt = Math.min(dt || 0.016, 0.05);
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    if (p.type === "melee_ninja_star") {
      p.spinAngle = (p.spinAngle || 0) + 18 * safeDt;
    } else if (p.type === "grenade") {
      const dir = (p.vx || 0) >= 0 ? 1 : -1;
      p.spinAngle = (p.spinAngle || 0) + dir * 10 * safeDt;
    } else if (p.type === "freeze") {
      p.spinAngle = (p.spinAngle || 0) + 6 * safeDt;
    } else if (p.type === "shrapnel") {
      p.spinAngle = (p.spinAngle || 0) + 14 * safeDt;
    }
    if (!p._interpolated && p.targetX !== void 0) {
      if (p.vx || p.vy) {
        p.x += (p.vx || 0) * safeDt * 60;
        p.y += (p.vy || 0) * safeDt * 60;
      } else {
        const lerpFactor = 1 - Math.exp(-25 * safeDt);
        p.x += (p.targetX - p.x) * lerpFactor;
        p.y += (p.targetY - p.y) * lerpFactor;
      }
      if (p.targetAngle !== void 0) {
        let da = p.targetAngle - (p.angle || 0);
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > 0.42) {
          p.angle = p.targetAngle;
        } else {
          const aLerp = 1 - Math.exp(-30 * safeDt);
          p.angle = Math.atan2(Math.sin((p.angle || 0) + da * aLerp), Math.cos((p.angle || 0) + da * aLerp));
        }
      }
    }
    ctx.save();
    if (p.type === "beam") {
      // Zero-shadowBlur layered beam glow for sharper look and much faster Canvas2D rendering.
      ctx.globalCompositeOperation = "screen";
      ctx.translate(p.x + 4, p.y + 4);
      ctx.rotate(p.angle + Math.PI);
      ctx.fillStyle = p.col || "rgba(0, 255, 255, 0.32)";
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.roundRect(-2, -9, 54, 18, 9);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (window.laserSprite && window.laserSprite.complete && window.laserSprite.naturalWidth !== 0) {
        const frame = Math.floor(Date.now() / 60 % 6);
        ctx.drawImage(window.laserSprite, frame * 32, 0, 32, 32, 0, -7, 48, 12);
      } else {
        const lg = ctx.createLinearGradient(0, 0, 48, 0);
        lg.addColorStop(0, "#ffffff");
        lg.addColorStop(0.5, p.col || "#38bdf8");
        lg.addColorStop(1, "rgba(56,189,248,0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.roundRect(0, -3.5, 48, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.roundRect(0, -1.5, 34, 3, 1.5);
        ctx.fill();
      }
    } else if (p.type === "pellet") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle || 0);
      const pg = ctx.createLinearGradient(-12, 0, 2, 0);
      pg.addColorStop(0, "rgba(249, 115, 22, 0)");
      pg.addColorStop(0.55, "rgba(251, 146, 60, 0.72)");
      pg.addColorStop(1, "#fef08a");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(2.5, 0);
      ctx.lineTo(-12, -2.0);
      ctx.lineTo(-12, 2.0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0b0d14";
      ctx.beginPath();
      ctx.arc(0, 0, 3.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fb923c";
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fffbeb";
      ctx.beginPath();
      ctx.arc(0.7, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "bullet" || p.type === "bolt") {
      const isBolt = p.type === "bolt";
      ctx.translate(p.x + (isBolt ? 4 : 5), p.y + (isBolt ? 1.5 : 2));
      ctx.rotate(p.angle);
      const traceLength = isBolt ? 56 : 28;
      const bg = ctx.createLinearGradient(-traceLength, 0, 3, 0);
      bg.addColorStop(0, isBolt ? "rgba(56, 189, 248, 0)" : "rgba(249, 115, 22, 0)");
      bg.addColorStop(0.5, isBolt ? "rgba(56, 189, 248, 0.65)" : "rgba(250, 204, 21, 0.55)");
      bg.addColorStop(1, "#ffffff");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(-traceLength, isBolt ? -2.2 : -1.7);
      ctx.lineTo(-traceLength, isBolt ? 2.2 : 1.7);
      ctx.closePath();
      ctx.fill();
      // Compact tapered tracer slug (no chunky pill!)
      const noseX = isBolt ? 6.5 : 4.8;
      const tailX = isBolt ? -5.5 : -4.2;
      const halfH = isBolt ? 2.1 : 2.3;
      ctx.fillStyle = "#0b0d14";
      ctx.beginPath();
      ctx.moveTo(noseX + 1.4, 0);
      ctx.quadraticCurveTo(noseX * 0.3, -halfH - 1.0, tailX, -halfH * 0.65 - 0.6);
      ctx.lineTo(tailX - 0.8, 0);
      ctx.lineTo(tailX, halfH * 0.65 + 0.6);
      ctx.quadraticCurveTo(noseX * 0.3, halfH + 1.0, noseX + 1.4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isBolt ? "#38bdf8" : "#facc15";
      ctx.beginPath();
      ctx.moveTo(noseX, 0);
      ctx.quadraticCurveTo(noseX * 0.25, -halfH, tailX + 0.4, -halfH * 0.55);
      ctx.lineTo(tailX, 0);
      ctx.lineTo(tailX + 0.4, halfH * 0.55);
      ctx.quadraticCurveTo(noseX * 0.25, halfH, noseX, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(noseX * 0.35, 0, isBolt ? 3.2 : 2.3, isBolt ? 0.95 : 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "missile") {
      ctx.translate(p.x + 15, p.y + 7.5);
      ctx.rotate(p.angle);
      const flick = Math.sin(Date.now() * 0.065 + (p.x || 0)) * 5;
      const jetLen = 28 + flick + Math.random() * 6;
      const glow = ctx.createRadialGradient(-16, 0, 2, -16, 0, 22);
      glow.addColorStop(0, "rgba(255, 190, 60, 0.55)");
      glow.addColorStop(0.55, "rgba(255, 75, 15, 0.22)");
      glow.addColorStop(1, "rgba(255, 40, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-16, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      const fg = ctx.createLinearGradient(-13, 0, -13 - jetLen, 0);
      fg.addColorStop(0, "#fff7d6");
      fg.addColorStop(0.22, "#ffb703");
      fg.addColorStop(0.6, "#fb5607");
      fg.addColorStop(1, "rgba(220, 38, 38, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-13, -5);
      ctx.quadraticCurveTo(-16 - jetLen * 0.45, -3.5, -13 - jetLen, 0);
      ctx.quadraticCurveTo(-16 - jetLen * 0.45, 3.5, -13, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-13, -2.4);
      ctx.lineTo(-13 - jetLen * 0.42, 0);
      ctx.lineTo(-13, 2.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#0d0f17";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-13, -4);
      ctx.lineTo(-18, -10.5);
      ctx.lineTo(-9, -10.5);
      ctx.lineTo(-5, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-13, 4);
      ctx.lineTo(-18, 10.5);
      ctx.lineTo(-9, 10.5);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const mg = ctx.createLinearGradient(0, -6.5, 0, 6.5);
      mg.addColorStop(0, "#64748b");
      mg.addColorStop(0.35, "#475569");
      mg.addColorStop(0.75, "#1e293b");
      mg.addColorStop(1, "#0f172a");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.roundRect(-14, -5.5, 22, 11, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.fillRect(1, -4.7, 3.5, 9.4);
      ctx.fillStyle = "#0d0f17";
      ctx.fillRect(-14.5, -4.2, 3, 8.4);
      const ng = ctx.createLinearGradient(7, -5.5, 7, 5.5);
      ng.addColorStop(0, "#ff5c4d");
      ng.addColorStop(0.5, "#dc2626");
      ng.addColorStop(1, "#7f1d1d");
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.moveTo(7, -5.5);
      ctx.quadraticCurveTo(16, -4.5, 21, 0);
      ctx.quadraticCurveTo(16, 4.5, 7, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.beginPath();
      ctx.roundRect(-10, -4, 14, 2, 1);
      ctx.fill();
    } else if (p.type === "freeze") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      const ig = ctx.createRadialGradient(0, 0, 0, 0, 0, 9);
      ig.addColorStop(0, "#ffffff");
      ig.addColorStop(0.4, "#aaffff");
      ig.addColorStop(0.8, "#00aaff");
      ig.addColorStop(1, "rgba(0, 170, 255, 0)");
      ctx.fillStyle = "rgba(0, 229, 255, 0.28)";
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      for (let j = 0; j < 4; j++) {
        const a = j * Math.PI / 2 + (p.spinAngle || 0);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.stroke();
      }
    } else if (p.type === "grenade") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spinAngle || p.x * 0.1);
      const gg = ctx.createRadialGradient(-3, -3, 0, 0, 0, 8);
      gg.addColorStop(0, "#2ecc71");
      gg.addColorStop(0.6, "#27ae60");
      gg.addColorStop(1, "#145a32");
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(8, 0);
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 8);
      ctx.stroke();
      ctx.fillStyle = "#222";
      ctx.fillRect(-3, -10, 6, 4);
    } else if (p.type === "shrapnel") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spinAngle || p.angle);
      ctx.fillStyle = "rgba(255, 107, 53, 0.35)";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffb347";
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(6, 4);
      ctx.lineTo(-4, 6);
      ctx.lineTo(-6, -2);
      ctx.closePath();
      ctx.fill();
    } else if (p.type === "melee_ninja_star") {
      ctx.translate(p.x, p.y);
      ctx.rotate((p.spinAngle || 0) + Math.PI / 4);
      const metal = ctx.createLinearGradient(-8, -8, 8, 8);
      metal.addColorStop(0, "#ffffff");
      metal.addColorStop(0.5, "#aaaaaa");
      metal.addColorStop(1, "#555555");
      ctx.fillStyle = metal;
      for (let n = 0; n < 4; n++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(4, 0);
        ctx.lineTo(0, 4);
        ctx.lineTo(-4, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#222";
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "melee_javelin_throw" || p.type === "melee_bow_arrow") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      drawWeaponModel(p.type);
    } else if (p.type === "harpoon_hook") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (typeof drawHarpoonHook === "function") drawHarpoonHook(0, 0);
    } else if (p.type === "blood_bolt") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      for (let i = 6; i >= 0; i--) {
        ctx.fillStyle = `rgba(235,30,60,${1 - i / 8})`;
        ctx.beginPath();
        ctx.arc(-i * 7, 0, Math.max(1.5, 6.5 - i * 0.75), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffe4e6";
      ctx.beginPath();
      ctx.arc(2, -1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (p.type === "missile" && Math.random() > 0.35) {
      const mx = p.x + 15 - Math.cos(p.angle) * 16;
      const my = p.y + 7.5 - Math.sin(p.angle) * 16;
      if (typeof spawnParticles !== "undefined") {
        spawnParticles(mx, my, "#ff5400", 1, "fire");
        if (Math.random() > 0.45) spawnParticles(mx, my, "#64748b", 1, "smoke");
      }
    } else if ((p.type === "freeze" || p.type === "grenade") && Math.random() > 0.4) {
      if (typeof spawnParticles !== "undefined") spawnParticles(p.x, p.y, p.type === "freeze" ? "#00ffff" : "#27ae60", 1, p.type === "freeze" ? "frost" : "smoke");
    }
    if (p.type === "shrapnel" && Math.random() > 0.6) {
      if (typeof spawnParticles !== "undefined") spawnParticles(p.x, p.y, "#ff6b35", 1, "fire");
    }
  }
}
