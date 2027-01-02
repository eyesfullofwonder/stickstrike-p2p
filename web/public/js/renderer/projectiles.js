if (typeof window !== "undefined" && typeof window.laserSprite === "undefined") {
  window.laserSprite = new Image();
  window.laserSprite.src = "assets/effects/laser.png";
}

// Pre-baked 2x GPU-resident ImageBitmap cache for all procedural projectiles
// (eliminates per-frame createLinearGradient and multi-path tessellation during heavy combat)
const _projSprites = {};
const _PROJ_SCALE = 2;

function _makeProjSprite(w, h, ox, oy, drawFn) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * _PROJ_SCALE);
  c.height = Math.ceil(h * _PROJ_SCALE);
  const g = c.getContext("2d");
  g.scale(_PROJ_SCALE, _PROJ_SCALE);
  g.translate(ox, oy);
  drawFn(g);
  const entry = { img: c, w, h, ox, oy };
  if (typeof createImageBitmap === "function") {
    createImageBitmap(c).then((bmp) => { entry.img = bmp; }).catch(() => {});
  }
  return entry;
}

function _getProjSprite(kind) {
  if (_projSprites[kind]) return _projSprites[kind];
  let s = null;
  if (kind === "pellet") {
    s = _makeProjSprite(24, 12, 18, 6, (g) => {
      const pg = g.createLinearGradient(-12, 0, 2, 0);
      pg.addColorStop(0, "rgba(249, 115, 22, 0)");
      pg.addColorStop(0.55, "rgba(251, 146, 60, 0.72)");
      pg.addColorStop(1, "#fef08a");
      g.fillStyle = pg;
      g.beginPath();
      g.moveTo(2.5, 0); g.lineTo(-12, -2.0); g.lineTo(-12, 2.0); g.closePath();
      g.fill();
      g.fillStyle = "#0b0d14"; g.beginPath(); g.arc(0, 0, 3.9, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fb923c"; g.beginPath(); g.arc(0, 0, 2.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fffbeb"; g.beginPath(); g.arc(0.7, 0, 1.5, 0, Math.PI * 2); g.fill();
    });
  } else if (kind === "bullet" || kind === "bolt") {
    const isBolt = kind === "bolt";
    const traceLength = isBolt ? 68 : 34;
    const w = traceLength + 18;
    const ox = traceLength + 5;
    s = _makeProjSprite(w, 12, ox, 6, (g) => {
      const bg = g.createLinearGradient(-traceLength, 0, 4, 0);
      bg.addColorStop(0, isBolt ? "rgba(56, 189, 248, 0)" : "rgba(249, 115, 22, 0)");
      bg.addColorStop(0.45, isBolt ? "rgba(56, 189, 248, 0.55)" : "rgba(250, 204, 21, 0.48)");
      bg.addColorStop(0.88, isBolt ? "rgba(186, 230, 253, 0.90)" : "rgba(254, 240, 138, 0.88)");
      bg.addColorStop(1, "#ffffff");
      g.fillStyle = bg;
      g.beginPath();
      g.moveTo(4, 0);
      g.lineTo(-traceLength, isBolt ? -2.3 : -1.8);
      g.lineTo(-traceLength, isBolt ? 2.3 : 1.8);
      g.closePath();
      g.fill();
      // Crisp white-hot inner tracer core
      const cg = g.createLinearGradient(-traceLength * 0.65, 0, 3, 0);
      cg.addColorStop(0, "rgba(255, 255, 255, 0)");
      cg.addColorStop(1, "rgba(255, 255, 255, 0.92)");
      g.fillStyle = cg;
      g.beginPath();
      g.moveTo(3, 0);
      g.lineTo(-traceLength * 0.65, -0.75);
      g.lineTo(-traceLength * 0.65, 0.75);
      g.closePath();
      g.fill();
      const noseX = isBolt ? 6.5 : 4.8;
      const tailX = isBolt ? -5.5 : -4.2;
      const halfH = isBolt ? 2.1 : 2.3;
      g.fillStyle = "#0b0d14";
      g.beginPath();
      g.moveTo(noseX + 1.4, 0);
      g.quadraticCurveTo(noseX * 0.3, -halfH - 1.0, tailX, -halfH * 0.65 - 0.6);
      g.lineTo(tailX - 0.8, 0);
      g.lineTo(tailX, halfH * 0.65 + 0.6);
      g.quadraticCurveTo(noseX * 0.3, halfH + 1.0, noseX + 1.4, 0);
      g.closePath();
      g.fill();
      g.fillStyle = isBolt ? "#38bdf8" : "#facc15";
      g.beginPath();
      g.moveTo(noseX, 0);
      g.quadraticCurveTo(noseX * 0.25, -halfH, tailX + 0.4, -halfH * 0.55);
      g.lineTo(tailX, 0);
      g.lineTo(tailX + 0.4, halfH * 0.55);
      g.quadraticCurveTo(noseX * 0.25, halfH, noseX, 0);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.ellipse(noseX * 0.35, 0, isBolt ? 3.2 : 2.3, isBolt ? 0.95 : 1.05, 0, 0, Math.PI * 2);
      g.fill();
    });
  } else if (kind === "missile_body") {
    s = _makeProjSprite(48, 28, 22, 14, (g) => {
      g.fillStyle = "#334155";
      g.strokeStyle = "#0d0f17";
      g.lineWidth = 1.7;
      g.beginPath();
      g.moveTo(-13, -4); g.lineTo(-18, -10.5); g.lineTo(-9, -10.5); g.lineTo(-5, -4); g.closePath();
      g.fill(); g.stroke();
      g.beginPath();
      g.moveTo(-13, 4); g.lineTo(-18, 10.5); g.lineTo(-9, 10.5); g.lineTo(-5, 4); g.closePath();
      g.fill(); g.stroke();
      const mg = g.createLinearGradient(0, -6.5, 0, 6.5);
      mg.addColorStop(0, "#64748b");
      mg.addColorStop(0.35, "#475569");
      mg.addColorStop(0.75, "#1e293b");
      mg.addColorStop(1, "#0f172a");
      g.fillStyle = mg;
      g.beginPath(); g.roundRect(-14, -5.5, 22, 11, 2.5); g.fill(); g.stroke();
      g.fillStyle = "#facc15"; g.fillRect(1, -4.7, 3.5, 9.4);
      g.fillStyle = "#0d0f17"; g.fillRect(-14.5, -4.2, 3, 8.4);
      const ng = g.createLinearGradient(7, -5.5, 7, 5.5);
      ng.addColorStop(0, "#ff5c4d");
      ng.addColorStop(0.5, "#dc2626");
      ng.addColorStop(1, "#7f1d1d");
      g.fillStyle = ng;
      g.beginPath();
      g.moveTo(7, -5.5);
      g.quadraticCurveTo(16, -4.5, 21, 0);
      g.quadraticCurveTo(16, 4.5, 7, 5.5);
      g.closePath();
      g.fill(); g.stroke();
      g.fillStyle = "rgba(255, 255, 255, 0.35)";
      g.beginPath(); g.roundRect(-10, -4, 14, 2, 1); g.fill();
    });
  } else if (kind === "missile_jet") {
    s = _makeProjSprite(44, 14, 42, 7, (g) => {
      const jetLen = 40;
      const fg = g.createLinearGradient(0, 0, -jetLen, 0);
      fg.addColorStop(0, "#fff7d6");
      fg.addColorStop(0.22, "#ffb703");
      fg.addColorStop(0.6, "#fb5607");
      fg.addColorStop(1, "rgba(220, 38, 38, 0)");
      g.fillStyle = fg;
      g.beginPath();
      g.moveTo(0, -5);
      g.quadraticCurveTo(-jetLen * 0.45 - 3, -3.5, -jetLen, 0);
      g.quadraticCurveTo(-jetLen * 0.45 - 3, 3.5, 0, 5);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.moveTo(0, -2.4); g.lineTo(-jetLen * 0.42, 0); g.lineTo(0, 2.4); g.closePath();
      g.fill();
    });
  } else if (kind === "freeze") {
    s = _makeProjSprite(28, 28, 14, 14, (g) => {
      g.fillStyle = "#00aaff"; g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#aaffff"; g.beginPath(); g.arc(0, 0, 5.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(0, 0, 2.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 1;
      for (let j = 0; j < 4; j++) {
        const a = j * Math.PI / 2;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); g.stroke();
      }
    });
  } else if (kind === "grenade") {
    s = _makeProjSprite(22, 26, 11, 15, (g) => {
      g.fillStyle = "#1d8348"; g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#2ecc71"; g.beginPath(); g.arc(-1.8, -1.8, 4.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(0,0,0,0.4)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.moveTo(0, -8); g.lineTo(0, 8); g.stroke();
      g.fillStyle = "#222"; g.fillRect(-3, -10, 6, 4);
    });
  } else if (kind === "shrapnel") {
    s = _makeProjSprite(20, 20, 10, 10, (g) => {
      g.fillStyle = "rgba(255, 107, 53, 0.35)"; g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffb347";
      g.beginPath(); g.moveTo(0, -5); g.lineTo(6, 4); g.lineTo(-4, 6); g.lineTo(-6, -2); g.closePath(); g.fill();
    });
  } else if (kind === "melee_ninja_star") {
    s = _makeProjSprite(24, 24, 12, 12, (g) => {
      const metal = g.createLinearGradient(-8, -8, 8, 8);
      metal.addColorStop(0, "#ffffff");
      metal.addColorStop(0.5, "#aaaaaa");
      metal.addColorStop(1, "#555555");
      g.fillStyle = metal;
      for (let n = 0; n < 4; n++) {
        g.rotate(Math.PI / 2);
        g.beginPath(); g.moveTo(0, -10); g.lineTo(4, 0); g.lineTo(0, 4); g.lineTo(-4, 0); g.closePath(); g.fill();
      }
      g.fillStyle = "#222"; g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill();
    });
  } else if (kind === "blood_bolt") {
    s = _makeProjSprite(60, 18, 50, 9, (g) => {
      for (let i = 6; i >= 0; i--) {
        g.fillStyle = `rgba(235,30,60,${1 - i / 8})`;
        g.beginPath(); g.arc(-i * 7, 0, Math.max(1.5, 6.5 - i * 0.75), 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = "#ffe4e6"; g.beginPath(); g.arc(2, -1, 2.2, 0, Math.PI * 2); g.fill();
    });
  }
  if (s) _projSprites[kind] = s;
  return s;
}

if (typeof document !== "undefined") {
  setTimeout(() => {
    try {
      const kinds = ["pellet", "bullet", "bolt", "missile_body", "missile_jet", "freeze", "grenade", "shrapnel", "melee_ninja_star", "blood_bolt"];
      for (let i = 0; i < kinds.length; i++) _getProjSprite(kinds[i]);
    } catch {}
  }, 180);
}

function renderProjectiles(ctx, projectiles, dt) {
  const safeDt = Math.min(dt || 0.016, 0.05);
  const useGlow = typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled();
  const nowMs = Date.now();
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
      ctx.translate(p.x + 4, p.y + 4);
      ctx.rotate(p.angle + Math.PI);
      if (useGlow) {
        window.SSGlow.drawEllipse(ctx, "cyan", 24, 0, 38, 16, 0.68);
      } else {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = p.col || "rgba(0, 255, 255, 0.32)";
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.roundRect(-2, -9, 54, 18, 9);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      const lSpr = window._laserSpriteBmp || window.laserSprite;
      if (lSpr && ((typeof ImageBitmap !== "undefined" && lSpr instanceof ImageBitmap) || (lSpr.complete && lSpr.naturalWidth !== 0))) {
        const frame = Math.floor(nowMs / 60 % 6);
        ctx.drawImage(lSpr, frame * 32, 0, 32, 32, 0, -7, 48, 12);
      } else {
        ctx.fillStyle = p.col || "#38bdf8";
        ctx.beginPath(); ctx.roundRect(0, -3.5, 48, 7, 3.5); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.roundRect(0, -1.5, 34, 3, 1.5); ctx.fill();
      }
    } else if (p.type === "pellet") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle || 0);
      const sp = _getProjSprite("pellet");
      ctx.drawImage(sp.img, -sp.ox, -sp.oy, sp.w, sp.h);
    } else if (p.type === "bullet" || p.type === "bolt") {
      const isBolt = p.type === "bolt";
      ctx.translate(p.x + (isBolt ? 4 : 5), p.y + (isBolt ? 1.5 : 2));
      ctx.rotate(p.angle);
      const sp = _getProjSprite(p.type);
      ctx.drawImage(sp.img, -sp.ox, -sp.oy, sp.w, sp.h);
    } else if (p.type === "missile") {
      ctx.translate(p.x + 15, p.y + 7.5);
      ctx.rotate(p.angle);
      const flick = Math.sin(nowMs * 0.065 + (p.x || 0)) * 5;
      const jetLen = 28 + flick + Math.random() * 6;
      if (useGlow) {
        window.SSGlow.drawRadial(ctx, "fire", -18, 0, 34 + flick * 0.6, 0.82);
      } else {
        ctx.fillStyle = "rgba(255, 75, 15, 0.22)";
        ctx.beginPath(); ctx.arc(-16, 0, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255, 190, 60, 0.45)";
        ctx.beginPath(); ctx.arc(-16, 0, 11, 0, Math.PI * 2); ctx.fill();
      }
      const jetSp = _getProjSprite("missile_jet");
      const jetScale = jetLen / 40;
      ctx.drawImage(jetSp.img, -13 - jetSp.ox * jetScale, -jetSp.oy, jetSp.w * jetScale, jetSp.h);
      const bodySp = _getProjSprite("missile_body");
      ctx.drawImage(bodySp.img, -bodySp.ox, -bodySp.oy, bodySp.w, bodySp.h);
    } else if (p.type === "freeze") {
      ctx.translate(p.x, p.y);
      ctx.rotate((p.angle || 0) + (p.spinAngle || 0));
      if (useGlow) {
        window.SSGlow.drawRadial(ctx, "cyan", 0, 0, 26, 0.78);
      } else {
        ctx.fillStyle = "rgba(0, 229, 255, 0.28)";
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      }
      const sp = _getProjSprite("freeze");
      ctx.drawImage(sp.img, -sp.ox, -sp.oy, sp.w, sp.h);
    } else if (p.type === "grenade") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spinAngle || p.x * 0.1);
      const sp = _getProjSprite("grenade");
      ctx.drawImage(sp.img, -sp.ox, -sp.oy, sp.w, sp.h);
    } else if (p.type === "shrapnel") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spinAngle || p.angle);
      const sp = _getProjSprite("shrapnel");
      ctx.drawImage(sp.img, -sp.ox, -sp.oy, sp.w, sp.h);
    } else if (p.type === "melee_ninja_star") {
      ctx.translate(p.x, p.y);
      ctx.rotate((p.spinAngle || 0) + Math.PI / 4);
      const sp = _getProjSprite("melee_ninja_star");
      ctx.drawImage(sp.img, -sp.ox, -sp.oy, sp.w, sp.h);
    } else if (p.type === "melee_javelin_throw") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      drawWeaponModel(p.type);
    } else if (p.type === "melee_bow_arrow") {
      ctx.translate(p.x + 5, p.y + 5);
      ctx.rotate(p.angle);
      drawWeaponModel(p.type);
    } else if (p.type === "harpoon_hook") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (typeof drawHarpoonHook === "function") drawHarpoonHook(0, 0);
    } else if (p.type === "blood_bolt") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (useGlow) {
        window.SSGlow.drawRadial(ctx, "red", -4, 0, 22, 0.74);
      }
      const sp = _getProjSprite("blood_bolt");
      ctx.drawImage(sp.img, -sp.ox, -sp.oy, sp.w, sp.h);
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
