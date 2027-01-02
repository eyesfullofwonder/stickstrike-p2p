// Pre-baked GPU-resident ImageBitmap glow sprites for additive ("lighter") Canvas2D bloom
// (laser, lightning, explosions, projectiles, portals, weapons, hazards, map decors).
// Never creates gradients on the main canvas.
const _glowSprites = {};
function _bakeGlowCanvas(kind) {
  const c = document.createElement("canvas");
  if (kind === "strip_cyan") {
    c.width = 16;
    c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, "rgba(2, 132, 199, 0)");
    grad.addColorStop(0.18, "rgba(14, 165, 233, 0.22)");
    grad.addColorStop(0.36, "rgba(34, 211, 238, 0.58)");
    grad.addColorStop(0.5, "rgba(224, 242, 254, 0.92)");
    grad.addColorStop(0.64, "rgba(34, 211, 238, 0.58)");
    grad.addColorStop(0.82, "rgba(14, 165, 233, 0.22)");
    grad.addColorStop(1.0, "rgba(2, 132, 199, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 16, 128);
  } else if (kind === "strip_lightning") {
    c.width = 128;
    c.height = 16;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0.0, "rgba(56, 189, 248, 0)");
    grad.addColorStop(0.2, "rgba(56, 189, 248, 0.24)");
    grad.addColorStop(0.38, "rgba(125, 211, 252, 0.62)");
    grad.addColorStop(0.5, "rgba(240, 249, 255, 0.95)");
    grad.addColorStop(0.62, "rgba(125, 211, 252, 0.62)");
    grad.addColorStop(0.8, "rgba(56, 189, 248, 0.24)");
    grad.addColorStop(1.0, "rgba(56, 189, 248, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 16);
  } else if (kind === "strip_fire" || kind === "strip_green") {
    // Bottom-up horizon glow strip for rising lava / toxic acid
    c.width = 16;
    c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 128);
    if (kind === "strip_fire") {
      grad.addColorStop(0.0, "rgba(220, 38, 38, 0)");
      grad.addColorStop(0.35, "rgba(255, 84, 0, 0.16)");
      grad.addColorStop(0.72, "rgba(255, 145, 25, 0.48)");
      grad.addColorStop(1.0, "rgba(255, 220, 110, 0.85)");
    } else {
      grad.addColorStop(0.0, "rgba(22, 163, 74, 0)");
      grad.addColorStop(0.35, "rgba(34, 197, 94, 0.16)");
      grad.addColorStop(0.72, "rgba(132, 204, 22, 0.46)");
      grad.addColorStop(1.0, "rgba(187, 247, 208, 0.82)");
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 16, 128);
  } else {
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    if (kind === "fire") {
      grad.addColorStop(0.0, "rgba(255, 250, 220, 0.95)");
      grad.addColorStop(0.22, "rgba(255, 190, 70, 0.72)");
      grad.addColorStop(0.52, "rgba(255, 95, 20, 0.34)");
      grad.addColorStop(0.8, "rgba(220, 38, 38, 0.10)");
      grad.addColorStop(1.0, "rgba(220, 38, 38, 0)");
    } else if (kind === "red") {
      grad.addColorStop(0.0, "rgba(255, 228, 230, 0.92)");
      grad.addColorStop(0.24, "rgba(255, 55, 85, 0.70)");
      grad.addColorStop(0.56, "rgba(220, 20, 50, 0.30)");
      grad.addColorStop(0.84, "rgba(153, 27, 27, 0.08)");
      grad.addColorStop(1.0, "rgba(153, 27, 27, 0)");
    } else if (kind === "purple") {
      grad.addColorStop(0.0, "rgba(250, 232, 255, 0.92)");
      grad.addColorStop(0.24, "rgba(217, 70, 239, 0.68)");
      grad.addColorStop(0.56, "rgba(147, 51, 234, 0.30)");
      grad.addColorStop(0.84, "rgba(88, 28, 135, 0.08)");
      grad.addColorStop(1.0, "rgba(88, 28, 135, 0)");
    } else if (kind === "green") {
      grad.addColorStop(0.0, "rgba(236, 253, 245, 0.92)");
      grad.addColorStop(0.24, "rgba(52, 211, 153, 0.68)");
      grad.addColorStop(0.56, "rgba(16, 185, 129, 0.30)");
      grad.addColorStop(0.84, "rgba(6, 95, 70, 0.08)");
      grad.addColorStop(1.0, "rgba(6, 95, 70, 0)");
    } else if (kind === "gold") {
      grad.addColorStop(0.0, "rgba(255, 253, 232, 0.92)");
      grad.addColorStop(0.25, "rgba(253, 224, 71, 0.66)");
      grad.addColorStop(0.56, "rgba(245, 158, 11, 0.28)");
      grad.addColorStop(0.84, "rgba(180, 83, 9, 0.08)");
      grad.addColorStop(1.0, "rgba(180, 83, 9, 0)");
    } else {
      // "cyan" (laser, freeze explosion, lightning cast, blue portal, ice)
      grad.addColorStop(0.0, "rgba(236, 254, 255, 0.95)");
      grad.addColorStop(0.24, "rgba(56, 225, 248, 0.72)");
      grad.addColorStop(0.54, "rgba(14, 165, 233, 0.32)");
      grad.addColorStop(0.82, "rgba(2, 132, 199, 0.10)");
      grad.addColorStop(1.0, "rgba(2, 132, 199, 0)");
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  return c;
}

function getGlowSprite(kind) {
  let entry = _glowSprites[kind];
  if (entry) return entry.bmp || entry.canvas;
  const canvas = _bakeGlowCanvas(kind);
  entry = { canvas, bmp: null };
  _glowSprites[kind] = entry;
  if (typeof createImageBitmap === "function") {
    createImageBitmap(canvas).then((bmp) => {
      entry.bmp = bmp;
      entry.canvas = null;
    }).catch(() => {});
  }
  return entry.canvas;
}

function isGlowFxEnabled() {
  return typeof window !== "undefined" && window.SS_GLOW_FX !== false && window.SS_EFFECTS !== "clean";
}

// Single-pass batched glow queue: avoids breaking GPU draw batches by switching
// globalCompositeOperation to "lighter" at most ONCE per frame instead of 20-40x.
const _glowQueue = [];
let _glowBatching = false;
let _glowBatchCtx = null;

function _enqueueOrDraw(ctx, kind, x, y, w, h, alpha) {
  if (alpha <= 0.01 || w <= 0 || h <= 0) return;
  const spr = getGlowSprite(kind);
  if (!spr) return;
  const effAlpha = Math.min(1, ctx.globalAlpha * alpha);
  if (effAlpha <= 0.01) return;
  if (_glowBatching && ctx === _glowBatchCtx && typeof ctx.getTransform === "function") {
    const m = ctx.getTransform();
    _glowQueue.push(spr, x, y, w, h, effAlpha, m.a, m.b, m.c, m.d, m.e, m.f);
    return;
  }
  const prevComp = ctx.globalCompositeOperation;
  const prevAlpha = ctx.globalAlpha;
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = effAlpha;
  ctx.drawImage(spr, x, y, w, h);
  ctx.globalAlpha = prevAlpha;
  ctx.globalCompositeOperation = prevComp;
}

function drawGlowRadial(ctx, kind, x, y, radius, alpha) {
  if (radius <= 0.5) return;
  _enqueueOrDraw(ctx, kind, x - radius, y - radius, radius * 2, radius * 2, alpha);
}

function drawGlowEllipse(ctx, kind, x, y, rx, ry, alpha) {
  if (rx <= 0.5 || ry <= 0.5) return;
  _enqueueOrDraw(ctx, kind, x - rx, y - ry, rx * 2, ry * 2, alpha);
}

function drawGlowRect(ctx, kind, x, y, w, h, alpha) {
  _enqueueOrDraw(ctx, kind, x, y, w, h, alpha);
}

function beginGlowBatch(ctx) {
  _glowQueue.length = 0;
  _glowBatching = true;
  _glowBatchCtx = ctx;
}

function flushGlowBatch(ctx) {
  _glowBatching = false;
  _glowBatchCtx = null;
  const len = _glowQueue.length;
  if (len === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < len; i += 12) {
    ctx.setTransform(
      _glowQueue[i + 6], _glowQueue[i + 7],
      _glowQueue[i + 8], _glowQueue[i + 9],
      _glowQueue[i + 10], _glowQueue[i + 11]
    );
    ctx.globalAlpha = _glowQueue[i + 5];
    ctx.drawImage(_glowQueue[i], _glowQueue[i + 1], _glowQueue[i + 2], _glowQueue[i + 3], _glowQueue[i + 4]);
  }
  ctx.restore();
  _glowQueue.length = 0;
}

if (typeof window !== "undefined") {
  window.SSGlow = {
    isEnabled: isGlowFxEnabled,
    getSprite: getGlowSprite,
    drawRadial: drawGlowRadial,
    drawEllipse: drawGlowEllipse,
    drawRect: drawGlowRect,
    beginBatch: beginGlowBatch,
    flush: flushGlowBatch,
    warmup: function () {
      const kinds = ["fire", "cyan", "red", "purple", "green", "gold", "strip_cyan", "strip_lightning", "strip_fire", "strip_green"];
      for (let i = 0; i < kinds.length; i++) getGlowSprite(kinds[i]);
    }
  };
  if (typeof document !== "undefined") {
    setTimeout(() => { try { window.SSGlow.warmup(); } catch {} }, 150);
  }
}

let _lightStamp = null;
function _getLightStamp() {
  if (_lightStamp) return _lightStamp;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const gctx = c.getContext("2d");
  const grad = gctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.38, "rgba(255, 255, 255, 0.92)");
  grad.addColorStop(0.68, "rgba(255, 255, 255, 0.42)");
  grad.addColorStop(0.88, "rgba(255, 255, 255, 0.10)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 128, 128);
  _lightStamp = c;
  if (typeof createImageBitmap === "function") {
    createImageBitmap(c).then((bmp) => { _lightStamp = bmp; }).catch(() => {});
  }
  return _lightStamp;
}

// Static inverted darkness tile for the common single-light (player-only) fast path — zero offscreen canvas blit!
let _playerHoleCanvas = null;
let _playerHoleBmp = null;
let _playerHolePending = false;
function _getPlayerHoleSprite() {
  if (_playerHoleBmp) return _playerHoleBmp;
  if (!_playerHoleCanvas) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(0, 0, 0, 0.96)";
    g.fillRect(0, 0, 128, 128);
    g.globalCompositeOperation = "destination-out";
    const stamp = _getLightStamp();
    // 6px solid black margin around the cutout prevents bilinear edge-bleed seams
    g.globalAlpha = 0.88;
    g.drawImage(stamp, 6, 6, 116, 116);
    g.globalAlpha = 0.55;
    const inner = 116 * (72 / 135);
    const off = (128 - inner) * 0.5;
    g.drawImage(stamp, off, off, inner, inner);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    _playerHoleCanvas = c;
    if (typeof createImageBitmap === "function" && !_playerHolePending) {
      _playerHolePending = true;
      createImageBitmap(c).then((bmp) => {
        _playerHoleBmp = bmp;
        _playerHolePending = false;
      }).catch(() => { _playerHolePending = false; });
    }
  }
  return _playerHoleCanvas;
}

// Only firearms & energy staffs emit a directional muzzle flash (never melee, knife, fists, bow, or silenced)
const _MUZZLE_FLASH_WEAPONS = new Set([
  "pistol", "ak47", "m4", "shotgun", "rocket", "laser", "awp",
  "revolver", "smg_m45", "smg_ppsh", "lever", "sks",
  "lightning_staff", "blood_staff", "ice_staff"
]);

// Staffs whose crystal glows softly even while held (visible on enemies too!)
const _GLOWING_STAFFS = new Set(["lightning_staff", "blood_staff", "ice_staff"]);

// Only luminous projectiles emit light in flight (never melee_sword, punch, knife, bow arrow, javelin, etc.)
const _LIT_PROJECTILES = new Set([
  "bullet", "pellet", "bolt", "beam", "missile", "shrapnel", "freeze", "grenade", "blood_bolt"
]);

// Reusable scratch array to avoid per-frame allocations
const _lightsBuf = [];

function _fillDarkOuterStrips(ctx, cw, ch, x0, y0, x1, y1, darkFill) {
  ctx.fillStyle = darkFill;
  if (y0 > 0) ctx.fillRect(0, 0, cw, y0);
  if (y1 < ch) ctx.fillRect(0, y1, cw, ch - y1);
  if (x0 > 0 && y1 > y0) ctx.fillRect(0, y0, x0, y1 - y0);
  if (x1 < cw && y1 > y0) ctx.fillRect(x1, y0, cw - x1, y1 - y0);
}

function renderLightingOverlay(ctx, dctx, darkCanvas, scale, offsetX, offsetY, dpr, myPlayer, projectiles, explosions, fighters, frameNow, particles) {
  if (window.SS_QUALITY === "low") return;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  if (!cw || !ch) return;

  // Lightning strike temporarily lifts the entire map darkness, then smoothly fades back in
  let darkAlpha = 0.96;
  const liftRem = (window._lightningLiftUntil || 0) - (frameNow || Date.now());
  if (liftRem > 310) {
    return; // Full map illuminated during peak lightning bolt (~140ms)
  } else if (liftRem > 0) {
    darkAlpha = 0.96 * (1 - liftRem / 310);
    if (darkAlpha < 0.02) return;
  }
  const darkFill = darkAlpha >= 0.955 ? "rgba(0, 0, 0, 0.96)" : `rgba(0, 0, 0, ${darkAlpha.toFixed(3)})`;

  // Collect all active lights in physical canvas pixels
  _lightsBuf.length = 0;
  let hasExtraLights = false;
  const addLight = (worldX, worldY, radius, intensity, isExtra) => {
    const px = (worldX * scale + offsetX) * dpr;
    const py = (worldY * scale + offsetY) * dpr;
    const rad = Math.max(4, radius * scale * dpr);
    if (px + rad < 0 || px - rad > cw || py + rad < 0 || py - rad > ch) return;
    _lightsBuf.push(px, py, rad, intensity);
    if (isExtra) hasExtraLights = true;
  };

  // Player personal glow (smooth crouch Y transition, zero lag when jumping/falling)
  const hasPlayer = !!(myPlayer && !myPlayer.isDead && !myPlayer.spec);
  let playerLightY = 0;
  if (hasPlayer) {
    const targetCrouchOff = myPlayer.isCrouching ? 14 : 0;
    if (typeof myPlayer._lightCrouchOff !== "number") myPlayer._lightCrouchOff = targetCrouchOff;
    else myPlayer._lightCrouchOff += (targetCrouchOff - myPlayer._lightCrouchOff) * 0.22;
    const baseStandY = myPlayer.isCrouching ? myPlayer.y - 20 : myPlayer.y;
    playerLightY = baseStandY + 25 + myPlayer._lightCrouchOff;
    addLight(myPlayer.x + 16, playerLightY, 135, 0.88, false);
  }

  // Fighters: glowing held staff crystals, charged warhammer, + directional firearm muzzle flashes
  if (fighters && frameNow) {
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (!f || f.isDead || f.spec) continue;
      const wType = f.weapon ? (typeof f.weapon === "string" ? f.weapon : f.weapon.type) : "";
      if (!wType) continue;
      const ang = f.angle || 0;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const cx = f.x + 16;
      const cy = f.y + 25;

      // Held staff crystal pinpoint glow right at the tip crystal (x≈69 along aim, tight 36px radius)
      if (_GLOWING_STAFFS.has(wType) && !f.phantom) {
        const sc = f.jg ? 1.5 : 1;
        const sFacingLeft = Math.abs(ang) > Math.PI / 2;
        const sCrouchT = typeof f._smoothCrouchT === "number" ? f._smoothCrouchT : (f.isCrouching ? 1 : 0);
        const sWeaponY = (-2 + sCrouchT * 10) * sc * (sFacingLeft ? -1 : 1);
        const sBaseX = (f.jg ? f.x + 24 : f.x + 12) - sinA * sWeaponY;
        const sBaseY = ((f.jg ? f.y + 38 : f.y + 25) - (f.isCrouching ? (f.jg ? 28 : 20) : 0)) + cosA * sWeaponY;
        addLight(sBaseX + cosA * (69 * sc), sBaseY + sinA * (69 * sc), 36 * sc, 0.68, true);
      }

      // Active laser charging & firing beam illumination along its entire on-screen path
      if (wType === "laser" && f.laserState) {
        const ls = f.laserState;
        const lAng = typeof f._dispLaserA === "number" ? f._dispLaserA : (ls.a !== undefined ? ls.a : ang);
        const lCos = Math.cos(lAng);
        const lSin = Math.sin(lAng);
        const lFacingLeft = Math.abs(lAng) > Math.PI / 2;
        const sc = f.jg ? 1.5 : 1;
        const lCrouchT = typeof f._smoothCrouchT === "number" ? f._smoothCrouchT : (f.isCrouching ? 1 : 0);
        const lWeaponY = (-2 + lCrouchT * 10) * sc * (lFacingLeft ? -1 : 1);
        const lBaseX = (f.jg ? f.x + 24 : f.x + 12) - lSin * lWeaponY;
        const lBaseY = ((f.jg ? f.y + 38 : f.y + 25) - (f.isCrouching ? (f.jg ? 28 : 20) : 0)) + lCos * lWeaponY;
        const lx0 = lBaseX + lCos * (46 * sc);
        const ly0 = lBaseY + lSin * (46 * sc);
        if (ls.p === 1) {
          const ck = 1 - Math.max(0, Math.min(1, ls.k));
          addLight(lx0, ly0, 65 + ck * 60, 0.55 + ck * 0.4, true);
        } else if (ls.p === 2) {
          const rem = Math.max(0, Math.min(1, ls.k));
          const elapsed = 1 - rem;
          const launch = Math.min(1, elapsed / 0.11);
          const beamLen = 2000 * (1 - Math.pow(1 - launch, 3));
          const alphaScale = 0.35 + 0.65 * Math.min(1, rem * 2.2);
          const rad = 145 * alphaScale;
          const inten = 0.92 * alphaScale;
          for (let d = 0; d <= beamLen; d += 115) {
            const bx = lx0 + lCos * d;
            const by = ly0 + lSin * d;
            const spx = (bx * scale + offsetX) * dpr;
            const spy = (by * scale + offsetY) * dpr;
            const srad = rad * scale * dpr;
            if (d > 240 && (spx + srad < 0 || spx - srad > cw || spy + srad < 0 || spy - srad > ch)) break;
            addLight(bx, by, rad, inten, true);
          }
        }
      }

      // Directional muzzle-flash illumination for firearms/staffs only
      if (f.lastFireTime && _MUZZLE_FLASH_WEAPONS.has(wType)) {
        const elapsed = frameNow - f.lastFireTime;
        if (elapsed >= 0 && elapsed < 95) {
          const t = 1 - elapsed / 95;
          addLight(cx + cosA * 40, cy + sinA * 40, 75 + t * 25, 0.95 * t, true);
          addLight(cx + cosA * 105, cy + sinA * 105, 95 + t * 35, 0.72 * t, true);
        }
      }
    }
  }

  // Luminous projectiles only (skip melee_sword, punch, knife, bow arrow, etc.)
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    if (!p || p.isPunch || !_LIT_PROJECTILES.has(p.type)) continue;
    const isHeavyProj = p.type === "missile" || p.type === "freeze" || p.type === "grenade";
    addLight(p.x, p.y, isHeavyProj ? 115 : 46, isHeavyProj ? 0.72 : 0.58, true);
  }

  // Wall-hit / metal sparks only (spark_streak — never jump puffs or player melee hits)
  if (particles && particles.length > 0) {
    let sparkLights = 0;
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      if (!pt || pt.life <= 0 || pt.type !== "spark_streak") continue;
      if (sparkLights >= 18) break;
      sparkLights++;
      const ratio = pt.maxLife ? Math.min(1, pt.life / pt.maxLife) : Math.min(1, pt.life / 16);
      addLight(pt.x, pt.y, 72, 0.52 * ratio, true);
    }
  }

  // Explosions
  for (let i = 0; i < explosions.length; i++) {
    const ex = explosions[i];
    addLight(ex.x, ex.y, 420, 1, true);
  }

  // Warhammer slam flash: full charge illuminates like an explosion (420px) whether hitting enemy, wall, or air!
  const spVfx = window._specialVfx;
  if (spVfx && spVfx.length > 0) {
    const perfNow = performance.now();
    for (let i = 0; i < spVfx.length; i++) {
      const v = spVfx[i];
      if (!v || (v.type !== "hammer_impact" && v.type !== "hammer_swing")) continue;
      const hk = Math.min(1, v.k || 0);
      if (v.type === "hammer_swing" && hk < 0.75) continue;
      if (v.type === "hammer_impact" && hk < 0.25) continue;
      const age = perfNow - (v.startMs || 0);
      const dur = v.type === "hammer_swing" ? 420 : (v.durMs || 460);
      if (age < 0 || age >= dur) continue;
      const fade = 1 - age / dur;
      const rad = hk >= 0.75 ? 420 : (140 + hk * 200);
      addLight(v.x || 0, v.y || 0, rad, Math.min(1, fade * 1.25), true);
    }
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Fast Path 1: No lights at all (dead/spectating, quiet map) -> 1 fillRect (~0.1ms)
  if (_lightsBuf.length === 0) {
    ctx.fillStyle = darkFill;
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();
    return;
  }

  // Fast Path 2: Player-only light at full darkness -> static GPU ImageBitmap hole + 4 fillRect strips (~0.2ms, zero seam!)
  if (!hasExtraLights && _lightsBuf.length === 4 && darkAlpha >= 0.955) {
    const px = Math.round(_lightsBuf[0]);
    const py = Math.round(_lightsBuf[1]);
    const rad = Math.ceil(_lightsBuf[2]);
    const bx0 = Math.max(0, px - rad);
    const by0 = Math.max(0, py - rad);
    const bx1 = Math.min(cw, px + rad);
    const by1 = Math.min(ch, py + rad);
    _fillDarkOuterStrips(ctx, cw, ch, bx0, by0, bx1, by1, darkFill);
    const hole = _getPlayerHoleSprite();
    // Draw oversized so the 6px solid black border of the tile covers the clip boundary seamlessly
    const drawRad = Math.ceil(rad * (128 / 116)) + 2;
    ctx.beginPath();
    ctx.rect(bx0, by0, bx1 - bx0, by1 - by0);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(hole, px - drawRad, py - drawRad, drawRad * 2, drawRad * 2);
    ctx.restore();
    return;
  }

  // Multi-light path: add player inner core, compute tight union rect, composite only that rect at 1/6 res!
  if (hasPlayer) {
    addLight(myPlayer.x + 16, playerLightY, 72, 0.55, false);
  }
  let bx0 = cw, by0 = ch, bx1 = 0, by1 = 0;
  for (let i = 0; i < _lightsBuf.length; i += 4) {
    const px = _lightsBuf[i], py = _lightsBuf[i + 1], rad = _lightsBuf[i + 2];
    if (px - rad < bx0) bx0 = px - rad;
    if (py - rad < by0) by0 = py - rad;
    if (px + rad > bx1) bx1 = px + rad;
    if (py + rad > by1) by1 = py + rad;
  }
  bx0 = Math.max(0, Math.floor(bx0) - 2);
  by0 = Math.max(0, Math.floor(by0) - 2);
  bx1 = Math.min(cw, Math.ceil(bx1) + 2);
  by1 = Math.min(ch, Math.ceil(by1) + 2);
  const bw = bx1 - bx0;
  const bh = by1 - by0;

  _fillDarkOuterStrips(ctx, cw, ch, bx0, by0, bx1, by1, darkFill);
  if (bw <= 0 || bh <= 0) {
    ctx.restore();
    return;
  }

  // 1/6 res offscreen canvas (max ~288px wide) for silky-smooth soft lights with minimal pixel blit
  const down = cw > 1728 ? cw / 288 : 6;
  const targetDw = Math.max(1, Math.round(cw / down));
  const targetDh = Math.max(1, Math.round(ch / down));
  if (darkCanvas.width !== targetDw) darkCanvas.width = targetDw;
  if (darkCanvas.height !== targetDh) darkCanvas.height = targetDh;
  const dw = darkCanvas.width;
  const dh = darkCanvas.height;
  const sx = dw / cw;
  const sy = dh / ch;

  // 2px padding in darkCanvas space guarantees bilinear sampling never bleeds transparent pixels at the seam
  const dx0 = Math.max(0, Math.floor(bx0 * sx) - 2);
  const dy0 = Math.max(0, Math.floor(by0 * sy) - 2);
  const dx1 = Math.min(dw, Math.ceil(bx1 * sx) + 2);
  const dy1 = Math.min(dh, Math.ceil(by1 * sy) + 2);
  const dsw = dx1 - dx0;
  const dsh = dy1 - dy0;
  if (dsw > 0 && dsh > 0) {
    const stamp = _getLightStamp();
    dctx.globalCompositeOperation = "source-over";
    dctx.globalAlpha = 1;
    dctx.clearRect(dx0, dy0, dsw, dsh);
    dctx.fillStyle = darkFill;
    dctx.fillRect(dx0, dy0, dsw, dsh);

    dctx.globalCompositeOperation = "destination-out";
    for (let i = 0; i < _lightsBuf.length; i += 4) {
      const px = _lightsBuf[i] * sx;
      const py = _lightsBuf[i + 1] * sy;
      const rad = _lightsBuf[i + 2] * sx;
      const inten = _lightsBuf[i + 3];
      dctx.globalAlpha = inten > 1 ? 1 : (inten < 0 ? 0 : inten);
      dctx.drawImage(stamp, px - rad, py - rad, rad * 2, rad * 2);
    }
    dctx.globalAlpha = 1;
    dctx.globalCompositeOperation = "source-over";

    // Blit ONLY the lit sub-rectangle (aligned to exact source-to-dest mapping)
    const dstX = dx0 / sx;
    const dstY = dy0 / sy;
    const dstW = dsw / sx;
    const dstH = dsh / sy;
    ctx.beginPath();
    ctx.rect(bx0, by0, bw, bh);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(darkCanvas, dx0, dy0, dsw, dsh, dstX, dstY, dstW, dstH);
  }
  ctx.restore();
}
