function spawnDebris(x, y, color, perk = "none", hat = "none") {
  if (typeof window !== "undefined" && window.SS_EFFECTS === "clean") return;
  const qScale = typeof window !== "undefined" && window.SS_PARTICLE_SCALE ? window.SS_PARTICLE_SCALE : 1;
  const baseMax = typeof isMobile !== "undefined" && isMobile ? 32 : 90;
  const maxDebris = Math.max(12, Math.round(baseMax * qScale));
  if (typeof debris === "undefined" || debris.length > maxDebris) return;
  const palette = getCharacterPalette(perk);
  const isClassic = perk === "none";
  const accent = isClassic ? (color || palette.accent || "#38bdf8") : (palette.accent || color || "#38bdf8");
  const shirt = palette.shirt || color || PLAYER_BODY_COLOR;
  const piecePlan = [
    { type: "head", ox: 0, oy: -16, r: 8.5, bounce: 0.56, vx: (Math.random() - 0.5) * 8, vy: -(9 + Math.random() * 4), color: palette.skin, accent },
    { type: "torso", ox: 0, oy: 0, r: 8, bounce: 0.44, vx: (Math.random() - 0.5) * 7, vy: -(6.5 + Math.random() * 3.5), color: shirt, accent },
    { type: "arm", ox: -8, oy: -2, r: 4.5, bounce: 0.52, vx: -(4 + Math.random() * 6), vy: -(6 + Math.random() * 4), color: shirt, glove: palette.glove || "#1a1f2d" },
    { type: "arm", ox: 8, oy: -2, r: 4.5, bounce: 0.52, vx: 4 + Math.random() * 6, vy: -(6 + Math.random() * 4), color: shirt, glove: palette.glove || "#1a1f2d" },
    { type: "boot", ox: -6, oy: 14, r: 4, bounce: 0.48, vx: -(3 + Math.random() * 5), vy: -(4.5 + Math.random() * 3.5), color: palette.boot || "#202535", sole: palette.bootSole || accent },
    { type: "boot", ox: 6, oy: 14, r: 4, bounce: 0.48, vx: 3 + Math.random() * 5, vy: -(4.5 + Math.random() * 3.5), color: palette.boot || "#202535", sole: palette.bootSole || accent }
  ];
  if (hat && hat !== "none") {
    piecePlan.push({ type: "hat", ox: 0, oy: -24, r: 7, bounce: 0.6, vx: (Math.random() - 0.5) * 9, vy: -(11 + Math.random() * 4), color: accent });
  } else {
    piecePlan.push({ type: "pack", ox: -7, oy: 0, r: 6, bounce: 0.46, vx: -(3 + Math.random() * 5), vy: -(7 + Math.random() * 3), color: accent });
  }
  const isDmDebris = typeof gameState !== "undefined" && gameState && gameState.mode && gameState.mode.type === "deathmatch";
  const bodyLife = isDmDebris ? 60 : 320;
  const fleckBaseLife = isDmDebris ? 36 : 110;
  const fleckRandLife = isDmDebris ? 24 : 60;
  const finalCount = typeof isMobile !== "undefined" && isMobile ? 5 : piecePlan.length;
  for (let i = 0; i < finalCount; i++) {
    const piece = piecePlan[i];
    debris.push({
      x: x + piece.ox,
      y: y + piece.oy,
      color: piece.color,
      accent: piece.accent || null,
      glove: piece.glove || null,
      sole: piece.sole || null,
      perk,
      hat,
      dx: piece.vx,
      dy: piece.vy,
      r: piece.r,
      bounce: piece.bounce,
      angle: (Math.random() - 0.5) * 0.6,
      da: (piece.vx >= 0 ? 1 : -1) * (0.14 + Math.random() * 0.16),
      type: piece.type,
      life: bodyLife,
      maxLife: bodyLife,
      settled: false
    });
  }
  const fleckCount = typeof isMobile !== "undefined" && isMobile ? 4 : 8;
  for (let i = 0; i < fleckCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 3.5 + Math.random() * 7.5;
    debris.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 14,
      color: i % 2 === 0 ? accent : shirt,
      dx: Math.cos(ang) * spd,
      dy: Math.sin(ang) * spd - 3.5,
      r: 2.5,
      bounce: 0.55,
      angle: Math.random() * Math.PI * 2,
      da: (Math.random() - 0.5) * 0.4,
      type: "fleck",
      life: fleckBaseLife + Math.random() * fleckRandLife,
      maxLife: fleckBaseLife + fleckRandLife,
      settled: false
    });
  }
}
function drawCharacterDebrisPiece(ctx, d) {
  const outlineC = "#0d0f17";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (d.type === "fleck") {
    ctx.fillStyle = d.color || "#38bdf8";
    ctx.fillRect(-3, -1.8, 6, 3.6);
    return;
  }
  if (d.type === "head") {
    const palette = getCharacterPalette(d.perk);
    if (typeof _renderCharacterHead === "function") {
      const skinColor = palette.skin || "#f3c9a8";
      const skinShade = palette.skinShade || (typeof darkenColor === "function" ? darkenColor(skinColor, 0.88) : "#dfb197");
      const accentCol = d.accent || palette.accent || "#38bdf8";
      ctx.save();
      ctx.scale(0.86, 0.86);
      _renderCharacterHead(ctx, { hat: "none" }, Date.now(), {
        headW: 21,
        headH: 19,
        perk: d.perk || "none",
        outlineC,
        skinColor,
        skinShade,
        accent: accentCol,
        drawColor: accentCol,
        blink: false,
        faceShift: 0,
        dead: true
      });
      ctx.restore();
    } else {
      ctx.fillStyle = palette.skin || "#f3c9a8";
      ctx.strokeStyle = outlineC;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-9, -8.5, 18, 17, 6.5);
      ctx.fill();
      ctx.stroke();
    }
  } else if (d.type === "torso") {
    const isHeavy = d.perk === "tank" || d.perk === "demolition";
    const tw = isHeavy ? 15.5 : 13.5;
    ctx.fillStyle = d.color || "#334155";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.5, -8, tw, 16, 4);
    ctx.fill();
    ctx.stroke();
    if (d.perk === "tank" || d.perk === "demolition") {
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(-tw * 0.5 + 2, -6, tw - 4, 4.5);
    }
    ctx.fillStyle = d.accent || "#38bdf8";
    if (d.perk === "ninja" || d.perk === "assassin") {
      ctx.beginPath();
      ctx.moveTo(-tw * 0.5 + 1.5, -5.5);
      ctx.lineTo(tw * 0.5 - 1.5, 2.5);
      ctx.lineTo(tw * 0.5 - 1.5, 5);
      ctx.lineTo(-tw * 0.5 + 1.5, -3);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-tw * 0.5 + 1.5, -4, tw - 3, 3);
    }
    ctx.fillStyle = "#141722";
    ctx.fillRect(-tw * 0.5 + 1, 3.5, tw - 2, 2.8);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(-1.8, 3.7, 3.6, 2.4);
  } else if (d.type === "boot") {
    const isHeavy = d.perk === "tank" || d.perk === "demolition";
    const bw = isHeavy ? 11.2 : 10;
    const sole = 2.9;
    const toe = -3.8 + bw;
    ctx.save();
    ctx.translate(-1.5, 0.3);
    ctx.fillStyle = d.color || "#202535";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, -3.6);
    ctx.lineTo(2.4, -3.6);
    ctx.quadraticCurveTo(2.8, -1.4, 4.2, -1);
    ctx.quadraticCurveTo(toe, -0.4, toe, 1.4);
    ctx.quadraticCurveTo(toe, sole, toe - 1.6, sole);
    ctx.lineTo(-2.4, sole);
    ctx.quadraticCurveTo(-3.9, sole, -3.9, 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.sole || "#38bdf8";
    ctx.fillRect(-3, sole - 1.6, bw - 1.8, 1.4);
    ctx.restore();
  } else if (d.type === "arm") {
    ctx.fillStyle = d.color || "#334155";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-6, -3, 9, 6, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.glove || "#1a1f2d";
    ctx.beginPath();
    ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (d.type === "hat" && d.hat && d.hat !== "none" && typeof Cosmetics !== "undefined" && Cosmetics.drawHat) {
    ctx.save();
    ctx.scale(0.85, 0.85);
    ctx.translate(0, 26);
    Cosmetics.drawHat(ctx, d.hat, d.color || "#ed4245", false, Date.now());
    ctx.restore();
  } else {
    ctx.fillStyle = "#2b3242";
    ctx.strokeStyle = outlineC;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-5.5, -6, 11, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.color || "#38bdf8";
    ctx.fillRect(-3.5, -3.5, 7, 3);
  }
}
function renderDebris(ctx, debrisArray, platforms, worldH, dt, cull) {
  const step = Math.min(2.2, (dt || 1 / 60) * 60);
  const grav = 0.56 * step;
  const airDrag = Math.pow(0.992, step);
  const floorDrag = Math.pow(0.84, step);
  for (let i = debrisArray.length - 1; i >= 0; i--) {
    const d = debrisArray[i];
    const r = d.r || 6;
    if (!d.settled) {
      const prevX = d.x;
      const prevY = d.y;
      d.dy += grav;
      d.dx *= airDrag;
      d.x += d.dx * step;
      d.y += d.dy * step;
      d.angle += d.da * step;
      let grounded = false;
      if (platforms) {
        for (let j = 0; j < platforms.length; j++) {
          const p = platforms[j];
          if (p.rotAngle) continue;
          if (d.x + r > p.x && d.x - r < p.x + p.w) {
            if (d.dy >= 0 && prevY + r <= p.y + 12 && d.y + r >= p.y) {
              d.y = p.y - r;
              if (Math.abs(d.dy) > 2.2) {
                d.dy = -d.dy * (d.bounce || 0.48);
                d.dx *= 0.8;
                d.da = d.dx * 0.065;
              } else {
                d.dy = 0;
                d.dx *= floorDrag;
                d.da = d.dx * 0.055;
                grounded = true;
              }
              break;
            }
          }
          if (p.h > 24 && d.y + r > p.y + 4 && d.y - r < p.y + p.h - 4) {
            if (prevX + r <= p.x + 2 && d.x + r > p.x) {
              d.x = p.x - r;
              d.dx = -Math.abs(d.dx) * 0.55;
              d.da = -d.da * 0.7;
            } else if (prevX - r >= p.x + p.w - 2 && d.x - r < p.x + p.w) {
              d.x = p.x + p.w + r;
              d.dx = Math.abs(d.dx) * 0.55;
              d.da = -d.da * 0.7;
            }
          }
        }
      }
      if (grounded && Math.abs(d.dx) < 0.08 && Math.abs(d.dy) < 0.08) {
        d.dx = 0;
        d.dy = 0;
        d.da = 0;
        d.settled = true;
      }
    }
    if (!cull || (d.x >= cull.left && d.x <= cull.right && d.y >= cull.top && d.y <= cull.bottom)) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      if (d.life < 60) {
        ctx.globalAlpha = Math.max(0, d.life / 60);
      }
      drawCharacterDebrisPiece(ctx, d);
      ctx.restore();
    }
    if (d.y > (worldH || 800) + 120) {
      debrisArray[i] = debrisArray[debrisArray.length - 1];
      debrisArray.pop();
      continue;
    }
    d.life -= step;
    if (d.life <= 0) {
      debrisArray[i] = debrisArray[debrisArray.length - 1];
      debrisArray.pop();
    }
  }
}
