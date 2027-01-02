const boomSprite = new Image();
let boomBlueCanvas = null;
let boomBlueBitmap = null;
function getBlueBoomSprite() {
  if (boomBlueBitmap) return boomBlueBitmap;
  if (boomBlueCanvas) return boomBlueCanvas;
  if (!boomSprite.complete || boomSprite.naturalWidth === 0) return null;
  try {
    const c = document.createElement("canvas");
    c.width = boomSprite.naturalWidth;
    c.height = boomSprite.naturalHeight;
    const bctx = c.getContext("2d");
    bctx.filter = "hue-rotate(180deg) saturate(2) brightness(1.2)";
    bctx.drawImage(boomSprite, 0, 0);
    bctx.filter = "none";
    boomBlueCanvas = c;
    // Promote 2048x2048 offscreen canvas to GPU-resident ImageBitmap so Firefox doesn't re-upload 16MB per frame!
    if (typeof createImageBitmap === "function") {
      createImageBitmap(c).then((bmp) => {
        boomBlueBitmap = bmp;
        boomBlueCanvas = null;
      }).catch(() => {});
    }
  } catch {
    return boomSprite;
  }
  return boomBlueBitmap || boomBlueCanvas;
}
boomSprite.onload = () => {
  setTimeout(() => {
    try { getBlueBoomSprite(); } catch {}
  }, 250);
};
boomSprite.onerror = () => {
  if (!boomSprite._fallback) {
    boomSprite._fallback = true;
    boomSprite.src = "https://jjwallace.github.io/assets/examples/images/boom.png";
  }
};
boomSprite.src = "assets/effects/boom.png";
const laserHitSprite = new Image();
laserHitSprite.src = "assets/effects/laser_hit.png";
function renderExplosions(ctx, explosions) {
  const useGlow = typeof window !== "undefined" && window.SSGlow && window.SSGlow.isEnabled();
  for (let i = explosions.length - 1; i >= 0; i--) {
    const ex = explosions[i];
    ctx.save();
    ctx.translate(ex.x, ex.y);
    ctx.rotate(ex.rot || 0);
    if (ex.type === "laser_hit") {
      if (useGlow) {
        const t = Math.max(0, Math.min(1, ex.life / (ex.maxLife || 10)));
        window.SSGlow.drawRadial(ctx, "cyan", 0, 0, 26 + (1 - t) * 18, t * 0.72);
      }
      if (laserHitSprite.complete && laserHitSprite.naturalWidth !== 0) {
        const frame = Math.floor((10 - ex.life) / 2);
        if (frame < 5) {
          ctx.drawImage(laserHitSprite, frame * 32, 0, 32, 32, -16, -16, 32, 32);
        }
      }
      ctx.restore();
      ex.life--;
      if (ex.life <= 0) explosions.splice(i, 1);
      continue;
    }
    let scl = 1;
    if (ex.type === "explosion") scl = 1.8;
    else if (ex.type === "freeze") scl = 1.5;
    else if (ex.type === "grenade") scl = 1.3;
    const finalScl = scl * (ex.sclMul || 1);
    ctx.scale((ex.flipX || 1) * finalScl, finalScl);
    const spriteSrc = ex.type === "freeze" ? getBlueBoomSprite() || boomSprite : boomSprite;
    if (spriteSrc && (spriteSrc instanceof HTMLCanvasElement || (typeof ImageBitmap !== "undefined" && spriteSrc instanceof ImageBitmap) || spriteSrc.complete && spriteSrc.naturalWidth !== 0)) {
      const frame = Math.max(0, Math.min(63, 64 - ex.life));
      const col = frame % 8;
      const row = Math.floor(frame / 8);
      ctx.drawImage(spriteSrc, col * 256, row * 256, 256, 256, -128, -128, 256, 256);
    }
    if (useGlow) {
      const maxL = ex.maxLife || 64;
      const rem = Math.max(0, Math.min(1, ex.life / maxL));
      const glowAlpha = rem > 0.7 ? 0.82 : Math.pow(rem / 0.7, 1.35) * 0.82;
      const glowRad = 96 + (1 - rem) * 58;
      window.SSGlow.drawRadial(ctx, ex.type === "freeze" ? "cyan" : "fire", 0, 0, glowRad, glowAlpha);
    }
    // Crisp fast-expanding shockwave pressure ring in the first 14 frames (1 stroke, 0 gradients)
    {
      const maxL = ex.maxLife || 64;
      const age = maxL - ex.life;
      if (age >= 0 && age < 14) {
        const t = age / 14;
        const ease = 1 - (1 - t) * (1 - t);
        const ringR = 18 + ease * 112;
        const ringAlpha = (1 - t) * 0.72;
        ctx.strokeStyle = ex.type === "freeze"
          ? `rgba(186, 230, 253, ${ringAlpha.toFixed(3)})`
          : `rgba(255, 237, 213, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, (1 - t) * 5.5);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
    ex.life--;
    if (ex.life <= 0) explosions.splice(i, 1);
  }
}
function spawnSparks(x, y, color = "#ffd98a", count = 8, speedMult = 1) {
  if (typeof window !== "undefined" && (window.SS_EFFECTS === "clean" || window.SS_QUALITY === "low")) return;
  if (particles.length > 260) return;
  const n = Math.min(count, 20);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (3.2 + Math.random() * 7.5) * speedMult;
    particles.push({
      x,
      y,
      dx: Math.cos(a) * spd,
      dy: Math.sin(a) * spd - 1.4,
      life: 10 + Math.floor(Math.random() * 10),
      maxLife: 20,
      size: 1.6 + Math.random() * 1.4,
      color: i % 3 === 0 ? "#ffffff" : color,
      type: "spark_streak"
    });
  }
}
function spawnParticles(x, y, color, count = 5, type = "hit") {
  if (typeof window !== "undefined" && window.SS_EFFECTS === "clean") return;
  const qScale = typeof window !== "undefined" && typeof window.SS_PARTICLE_SCALE === "number" ? window.SS_PARTICLE_SCALE : 1;
  const maxParticles = Math.max(40, Math.round(500 * qScale));
  if (typeof particles === "undefined" || particles.length > maxParticles) return;
  count = Math.max(1, Math.round(count * qScale));
  if (type === "hit") {
    if (color === "wall") {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 3.8 + Math.random() * 7.2;
        particles.push({
          x,
          y,
          color: i < 2 ? "#fffbeb" : (i < 4 ? "#fde047" : "#fb923c"),
          dx: Math.cos(a) * spd,
          dy: Math.sin(a) * spd - 1.2,
          life: 8 + Math.floor(Math.random() * 8),
          maxLife: 16,
          size: 1.5 + Math.random() * 1.1,
          type: "spark_streak"
        });
      }
      for (let i = 0; i < 2; i++) {
        particles.push({
          x,
          y,
          color: "rgba(203, 213, 225, 0.55)",
          dx: (Math.random() - 0.5) * 2.4,
          dy: -(0.8 + Math.random() * 1.6),
          life: 12 + Math.floor(Math.random() * 6),
          maxLife: 18,
          size: 3.2 + Math.random() * 2.4,
          type: "smoke"
        });
      }
    } else {
      particles.push({
        x,
        y,
        color: "#ff0000",
        life: 15,
        maxLife: 15,
        size: 4 + Math.random() * 4,
        type: "blood_core",
        rotation: Math.random() * Math.PI * 2
      });
      for (let i = 0; i < 5; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 6;
        particles.push({
          x,
          y,
          color: "#ff0000",
          dx: Math.cos(angle) * speed,
          dy: Math.sin(angle) * speed,
          life: 15 + Math.random() * 15,
          maxLife: 30,
          size: 2 + Math.random() * 2,
          type: "blood_blob"
        });
      }
      for (let i = 0; i < 15; i++) {
        particles.push({
          x,
          y,
          color: "#ff0000",
          dx: (Math.random() - 0.5) * 12,
          dy: (Math.random() - 0.5) * 12 - 2,
          life: 20 + Math.random() * 15,
          maxLife: 35,
          size: Math.random() * 2 + 1,
          type: "blood_drop"
        });
      }
    }
  } else if (type === "death") {
    for (let i = 0; i < 15; i++) {
      particles.push({
        x,
        y,
        color: "#b91c1c",
        // Solid bright green / deep red
        dx: (Math.random() - 0.5) * 14,
        dy: (Math.random() - 0.5) * 14,
        life: 15 + Math.random() * 10,
        maxLife: 25,
        size: 8 + Math.random() * 8,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.4,
        type: "goo_splatter"
      });
    }
    for (let i = 0; i < 5; i++) {
      particles.push({
        x,
        y,
        color: "#ffffff",
        dx: (Math.random() - 0.5) * 4,
        dy: (Math.random() - 0.5) * 4,
        life: 5,
        maxLife: 5,
        size: 20,
        type: "goo_splatter"
      });
    }
    for (let i = 0; i < 12; i++) {
      particles.push({
        x,
        y,
        color: "#8a0303",
        dx: (Math.random() - 0.5) * 15,
        dy: (Math.random() - 0.5) * 15 - 5,
        life: 40 + Math.random() * 20,
        size: Math.random() * 6 + 3,
        type: "debris"
      });
    }
  } else if (type === "dust") {
    particles.push({
      x,
      y,
      color: "rgba(255, 255, 255, 0.9)",
      life: 15,
      maxLife: 15,
      size: 10,
      type: "impact_ring"
    });
    for (let i = 0; i < 4; i++) {
      particles.push({
        x,
        y,
        dx: (Math.random() - 0.5) * 12,
        dy: (Math.random() - 0.5) * 4 - 1,
        life: 10 + Math.random() * 5,
        maxLife: 15,
        size: 4 + Math.random() * 4,
        type: "impact_puff"
      });
    }
  } else if (type === "landing_dust") {
    for (let i = 0; i < 15; i++) {
      const dir = Math.random() > 0.5 ? 1 : -1;
      const power = Math.random();
      particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() * 2 - 1),
        dx: dir * (4 + power * 6),
        // Fast horizontal streak
        dy: -(0.5 + Math.random() * 1.5),
        // Slow upward drift
        color: "rgba(210, 210, 210, 0.65)",
        life: 10 + Math.random() * 15,
        maxLife: 25,
        size: 2 + Math.random() * 2,
        // Very small base radius (2-4)
        type: "impact_smoke_heavy"
      });
    }
  }
}
function spawnDashGhost(x, y, w, h, color, direction) {
  if (typeof ghostTrails === "undefined") return;
  ghostTrails.push({
    x,
    y,
    w,
    h,
    color,
    direction,
    life: 15,
    maxLife: 15
  });
  if (typeof particles !== "undefined") {
    for (let i = 0; i < 3; i++) {
      particles.push({
        x: x + Math.random() * w,
        y: y + Math.random() * h,
        color: color || "#fff",
        dx: direction > 0 ? -10 : 10,
        dy: 0,
        life: 10,
        size: Math.random() * 15 + 10,
        type: "dash_line"
      });
    }
  }
}
function spawnBoxShatter(x, y, isTnt = false) {
  if (typeof window !== "undefined" && window.SS_EFFECTS === "clean") return;
  const qScale = typeof window !== "undefined" && typeof window.SS_PARTICLE_SCALE === "number" ? window.SS_PARTICLE_SCALE : 1;
  if (qScale <= 0) return;
  const maxP = Math.max(40, Math.round(350 * qScale));
  if (typeof particles === "undefined" || particles.length > maxP) return;
  const shardCount = Math.max(3, Math.round(12 * qScale));
  const woodCols = isTnt
    ? ["#dc2626", "#b91c1c", "#ef4444", "#fef3c7"]
    : ["#c8843f", "#a36025", "#d9954c", "#5c524a"];
  for (let i = 0; i < shardCount; i++) {
    const sx = x + (Math.random() - 0.5) * 34;
    const sy = y + (Math.random() - 0.5) * 34;
    const vx = (sx - x) * 0.14 + (Math.random() - 0.5) * 5.2;
    const vy = -2.2 - Math.random() * 4.4;
    const isIron = !isTnt && i < 2;
    particles.push({
      x: sx,
      y: sy,
      dx: vx,
      dy: vy,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.34,
      s1: isIron ? (5 + Math.random() * 3) : (8 + Math.random() * 7),
      s2: isIron ? (4 + Math.random() * 2) : (3 + Math.random() * 2.5),
      color: isIron ? "#5c524a" : woodCols[i % woodCols.length],
      life: 28 + Math.floor(Math.random() * 18),
      maxLife: 46,
      type: "wood_shard"
    });
  }
}
function spawnGlassShatter(x, y, w = 70, h = 20, crackOnly = false) {
  if (typeof window !== "undefined" && window.SS_EFFECTS === "clean") return;
  const qScale = typeof window !== "undefined" && typeof window.SS_PARTICLE_SCALE === "number" ? window.SS_PARTICLE_SCALE : 1;
  if (qScale <= 0) return;
  const maxP = Math.max(40, Math.round(350 * qScale));
  if (typeof particles === "undefined" || particles.length > maxP) return;
  if (crackOnly) {
    const cCnt = Math.max(1, Math.round(6 * qScale));
    for (let i = 0; i < cCnt; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.5;
      particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 6,
        dx: Math.cos(ang) * spd,
        dy: Math.sin(ang) * spd - 1,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.3,
        s1: 3 + Math.random() * 4,
        s2: 2 + Math.random() * 3,
        life: 24 + Math.floor(Math.random() * 14),
        maxLife: 38,
        type: "glass_shard"
      });
    }
    return;
  }
  const shardCount = Math.max(2, Math.round(12 * qScale));
  for (let i = 0; i < shardCount; i++) {
    const sx = x + (Math.random() - 0.5) * Math.min(w, 90);
    const sy = y + (Math.random() - 0.5) * Math.min(h, 24);
    const vx = (sx - x) * 0.08 + (Math.random() - 0.5) * 4.5;
    const vy = -1.5 - Math.random() * 3.8;
    particles.push({
      x: sx,
      y: sy,
      dx: vx,
      dy: vy,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.28,
      s1: 6 + Math.random() * 9,
      s2: 4 + Math.random() * 6,
      life: 45 + Math.floor(Math.random() * 25),
      maxLife: 70,
      type: "glass_shard"
    });
  }
  const sparkCount = Math.max(1, Math.round(8 * qScale));
  for (let i = 0; i < sparkCount; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * Math.min(w, 80),
      y: y + (Math.random() - 0.5) * 16,
      dx: (Math.random() - 0.5) * 5,
      dy: -1 - Math.random() * 3,
      color: i % 2 === 0 ? "#e0f2fe" : "#ffffff",
      size: 2 + Math.random() * 2,
      life: 25 + Math.floor(Math.random() * 15),
      maxLife: 40,
      type: "spark"
    });
  }
}
function renderParticles(ctx, particlesArray, cull) {
  for (let i = particlesArray.length - 1; i >= 0; i--) {
    const p = particlesArray[i];
    if (p.t && typeof Cosmetics !== "undefined" && Cosmetics.updateAndDrawParticle) {
      if (!Cosmetics.updateAndDrawParticle(ctx, p)) {
        particlesArray[i] = particlesArray[particlesArray.length - 1];
        particlesArray.pop();
      }
      continue;
    }
    const vis = !cull || (p.x >= cull.left && p.x <= cull.right && p.y >= cull.top && p.y <= cull.bottom);
    if (p.type === "blood_core") {
      if (vis) {
        const progress = 1 - p.life / p.maxLife;
        const scale = 1 + progress * 1.5;
        const alpha = Math.max(0, 1 - Math.pow(progress, 1.5));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(scale, scale);
        ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`;
        ctx.beginPath();
        for (let j = 0; j < 7; j++) {
          const angle = j / 7 * Math.PI * 2;
          const r = p.size * (j % 2 === 0 ? 1 : 0.3);
          ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      p.life--;
    } else if (p.type === "blood_blob") {
      if (vis) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`;
        const speed = Math.hypot(p.dx, p.dy);
        const angle = Math.atan2(p.dy, p.dx);
        const stretch = Math.max(1, speed * 0.3);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * stretch, p.size * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.82;
      p.dy *= 0.82;
      p.dy += 0.6;
      p.size -= 0.15;
      if (p.size <= 0) p.life = 0;
      p.life--;
    } else if (p.type === "blood_drop") {
      if (vis) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.9;
      p.dy *= 0.9;
      p.dy += 0.8;
      p.size -= 0.08;
      if (p.size <= 0) p.life = 0;
      p.life--;
    } else if (p.type === "goo_splatter") {
      if (vis) {
        const progress = p.life / p.maxLife;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation || 0);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        const s = p.size * progress;
        ctx.ellipse(0, 0, s, s * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        if (p.color !== "#ffffff" && s > 2) {
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.beginPath();
          ctx.ellipse(-s * 0.2, 0, s * 0.3, s * 0.15, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dy += 0.8;
      if (p.rotation !== void 0) p.rotation += p.spin;
      p.dx *= 0.9;
      p.dy *= 0.9;
    } else if (p.type === "debris") {
      if (vis) {
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 0.2);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dy += 0.5;
    } else if (p.type === "impact_ring" || p.type === "impact_puff") {
      if (vis) {
        const progress = 1 - p.life / p.maxLife;
        const alpha = p.life / p.maxLife;
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.type === "impact_ring") {
          const currentWidth = p.size + progress * 40;
          const currentHeight = currentWidth * 0.3;
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.lineWidth = 4 * alpha;
          ctx.beginPath();
          ctx.ellipse(0, 0, currentWidth, currentHeight, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const size = p.size + progress * 8;
          ctx.fillStyle = `rgba(230, 240, 245, ${alpha * 0.7})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, size, size * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (p.type !== "impact_ring") {
        p.x += p.dx;
        p.y += p.dy;
        p.dx *= 0.8;
        p.dy *= 0.8;
      }
    } else if (p.type === "impact_smoke_heavy") {
      if (vis) {
        const progress = 1 - p.life / p.maxLife;
        const alpha = p.life / p.maxLife;
        const w = p.size + progress * 6;
        const h = p.size + progress * 4;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color.replace(/[\d.]+\)$/g, `${alpha * 0.7})`);
        ctx.beginPath();
        ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.82;
      p.dy *= 0.95;
    } else if (p.type === "jump_puff") {
      if (vis) {
        const progress = 1 - p.life / (p.maxLife || 22);
        const alpha = Math.max(0, 1 - progress);
        const r = (p.size || 8) + progress * 10;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = `rgba(245, 250, 255, ${alpha * 0.78})`;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.arc(-r * 0.65, r * 0.12, r * 0.7, 0, Math.PI * 2);
        ctx.arc(r * 0.65, r * 0.12, r * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.88;
      p.dy *= 0.88;
    } else if (p.type === "wood_shard") {
      if (vis) {
        const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.45)));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.globalAlpha = alpha;
        const s1 = p.s1 || 10;
        const s2 = p.s2 || 4;
        ctx.fillStyle = p.color || "#c8843f";
        ctx.strokeStyle = "#0d0f17";
        ctx.lineWidth = 1.25;
        ctx.fillRect(-s1 * 0.5, -s2 * 0.5, s1, s2);
        ctx.strokeRect(-s1 * 0.5, -s2 * 0.5, s1, s2);
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.98;
      p.dy += 0.28;
      p.rot = (p.rot || 0) + (p.vrot || 0.14);
    } else if (p.type === "glass_shard") {
      if (vis) {
        const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.55)));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.globalAlpha = alpha;
        const s1 = p.s1 || 8;
        const s2 = p.s2 || 5;
        ctx.fillStyle = "rgba(186, 230, 253, 0.55)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -s1 * 0.65);
        ctx.lineTo(s1 * 0.6, s2 * 0.65);
        ctx.lineTo(-s1 * 0.55, s2 * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.985;
      p.dy += 0.24;
      p.rot = (p.rot || 0) + (p.vrot || 0.1);
    } else if (p.type === "dash_line") {
      if (vis) {
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 10;
        ctx.fillRect(p.x, p.y, p.size, 2);
        ctx.restore();
      }
      p.x += p.dx;
    } else if (p.type === "spark_streak") {
      if (vis) {
        const a = Math.max(0, Math.min(1, p.life / (p.maxLife || 16)));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color || "#ffd98a";
        ctx.lineWidth = Math.max(1, (p.size || 2) * a);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.dx * 2.1, p.y - p.dy * 2.1);
        ctx.stroke();
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.92;
      p.dy = p.dy * 0.92 + 0.32;
    } else if (p.type === "fire" || p.type === "smoke") {
      if (vis) {
        const a = Math.max(0, Math.min(1, p.life / (p.maxLife || 24)));
        ctx.save();
        ctx.globalAlpha = p.type === "smoke" ? a * 0.55 : a * 0.85;
        ctx.fillStyle = p.color || (p.type === "smoke" ? "#cbd5e1" : "#ff9f1c");
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, (p.size || 4) * (p.type === "smoke" ? 1.2 - a * 0.4 : a)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.92;
      p.dy *= 0.92;
    } else {
      if (vis) {
        ctx.fillStyle = p.color || "#ffffff";
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      p.x += p.dx;
      p.y += p.dy;
    }
    p.life--;
    if (p.life <= 0) {
      particlesArray[i] = particlesArray[particlesArray.length - 1];
      particlesArray.pop();
    }
  }
}
