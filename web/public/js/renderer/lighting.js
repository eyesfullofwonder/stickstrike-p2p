function renderLightingOverlay(ctx, dctx, darkCanvas, scale, offsetX, offsetY, dpr, myPlayer, projectiles, explosions) {
  if (window.SS_QUALITY === "low") return;
  const targetDw = Math.max(1, ctx.canvas.width >> 1);
  const targetDh = Math.max(1, ctx.canvas.height >> 1);
  if (darkCanvas.width !== targetDw) darkCanvas.width = targetDw;
  if (darkCanvas.height !== targetDh) darkCanvas.height = targetDh;
  const dw = darkCanvas.width;
  const dh = darkCanvas.height;
  if (!dw || !dh) return;
  const lx = dw / (ctx.canvas.width / dpr);
  const ly = dh / (ctx.canvas.height / dpr);
  dctx.globalCompositeOperation = "source-over";
  dctx.clearRect(0, 0, dw, dh);
  dctx.fillStyle = "rgba(0, 0, 0, 0.96)";
  dctx.fillRect(0, 0, dw, dh);
  dctx.globalCompositeOperation = "destination-out";
  const drawLight = (worldX, worldY, radius, intensity) => {
    const px = (worldX * scale + offsetX) * lx;
    const py = (worldY * scale + offsetY) * ly;
    const rad = Math.max(4, radius * scale * lx);
    if (px + rad < 0 || px - rad > dw || py + rad < 0 || py - rad > dh) return;
    const grad = dctx.createRadialGradient(px, py, rad * 0.1, px, py, rad);
    grad.addColorStop(0, `rgba(255, 255, 255, ${intensity})`);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    dctx.fillStyle = grad;
    dctx.beginPath();
    dctx.arc(px, py, rad, 0, Math.PI * 2);
    dctx.fill();
  };
  const drawConeLight = (worldX, worldY, radius, angle, coneWidth, intensity) => {
    const px = (worldX * scale + offsetX) * lx;
    const py = (worldY * scale + offsetY) * ly;
    const rad = Math.max(4, radius * scale * lx);
    if (px + rad < 0 || px - rad > dw || py + rad < 0 || py - rad > dh) return;
    const grad = dctx.createRadialGradient(px, py, rad * 0.08, px, py, rad);
    grad.addColorStop(0, `rgba(255, 255, 255, ${intensity})`);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    dctx.save();
    dctx.beginPath();
    dctx.moveTo(px, py);
    dctx.arc(px, py, rad, angle - coneWidth / 2, angle + coneWidth / 2);
    dctx.closePath();
    dctx.fillStyle = grad;
    dctx.fill();
    dctx.restore();
  };
  if (myPlayer && !myPlayer.isDead && !myPlayer.spec) {
    drawConeLight(myPlayer.x + 16, myPlayer.y + 25, 360, myPlayer.angle || 0, Math.PI * 0.72, 1);
    drawLight(myPlayer.x + 16, myPlayer.y + 25, 75, 0.55);
  }
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    drawLight(p.x, p.y, p.type === "missile" || p.type === "freeze" || p.type === "grenade" ? 200 : 80, 0.8);
  }
  for (let i = 0; i < explosions.length; i++) {
    const ex = explosions[i];
    drawLight(ex.x, ex.y, 400, 1);
  }
  dctx.globalCompositeOperation = "source-over";
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(darkCanvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}
