function spawnWeaponFireVfx(f) {
  if (!f || !f.weapon) return;
  if (typeof window !== "undefined" && window.SS_EFFECTS === "clean") return;
  const firearmTypes = ["ak47", "m4", "pistol", "shotgun", "awp", "rocket", "revolver", "smg_m45", "smg_ppsh", "lever", "silenced", "sks"];
  if (!firearmTypes.includes(f.weapon.type)) return;
  const centerX = f.jg ? f.x + 24 : f.x + 12;
  const centerY = (f.jg ? f.y + 38 : f.y + 25) - (f.isCrouching ? (f.jg ? 28 : 20) : 0);
  const ang = f.angle || 0;
  const side = Math.abs(ang) > Math.PI / 2 ? -1 : 1;
  const scale = f.jg ? 1.5 : 1;
  const weaponY = (f.isCrouching ? 8 : -2) * scale * side;
  const adjustedCenterX = centerX - Math.sin(ang) * weaponY;
  const adjustedCenterY = centerY + Math.cos(ang) * weaponY;
  if (f.weapon.type === "rocket") {
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const fx = adjustedCenterX + cos * 50 * scale;
    const fy = adjustedCenterY + sin * 50 * scale;
    const bx = adjustedCenterX - cos * 24 * scale;
    const by = adjustedCenterY - sin * 24 * scale;
    for (let i = 0; i < 6; i++) {
      const fa = ang + (Math.random() - 0.5) * 0.7;
      const spd = 2.5 + Math.random() * 4.5;
      particles.push({
        x: fx,
        y: fy,
        dx: Math.cos(fa) * spd,
        dy: Math.sin(fa) * spd,
        life: 16 + Math.floor(Math.random() * 10),
        maxLife: 26,
        size: 3.5 + Math.random() * 3.5,
        color: i < 3 ? "#ff9f1c" : "#cbd5e1",
        type: i < 3 ? "fire" : "smoke"
      });
    }
    for (let i = 0; i < 9; i++) {
      const ba = ang + Math.PI + (Math.random() - 0.5) * 0.85;
      const spd = 3 + Math.random() * 6;
      particles.push({
        x: bx,
        y: by,
        dx: Math.cos(ba) * spd,
        dy: Math.sin(ba) * spd,
        life: 18 + Math.floor(Math.random() * 14),
        maxLife: 32,
        size: 4 + Math.random() * 5,
        color: i < 4 ? "#ff5400" : "#94a3b8",
        type: i < 4 ? "fire" : "smoke"
      });
    }
    return;
  }
  const shellCount = f.weapon.type === "shotgun" ? 2 : 1;
  if (shells.length < 44) {
    for (let i = 0; i < shellCount; i++) {
      shells.push({
        x: adjustedCenterX - Math.sin(f.angle || 0) * 5,
        y: adjustedCenterY - 6 + Math.cos(f.angle || 0) * 3,
        dx: -side * (2.2 + Math.random() * 2.8),
        dy: -(2.4 + Math.random() * 2.5),
        angle: Math.random() * Math.PI,
        da: (Math.random() - 0.5) * 0.45,
        t: f.weapon.type,
        life: 110
      });
    }
  }
}
function renderEffects(ctx, shellsArray, playerFlashesObj, platforms, now, worldH) {
  for (let i = shellsArray.length - 1; i >= 0; i--) {
    const s = shellsArray[i];
    s.x += s.dx;
    s.y += s.dy;
    s.dy += 0.3;
    s.angle += s.da;
    if (platforms) {
      for (let p = 0; p < platforms.length; p++) {
        const plat = platforms[p];
        if (s.x > plat.x && s.x < plat.x + plat.w && s.y > plat.y && s.y < plat.y + 15 && s.dy > 0) {
          s.y = plat.y;
          s.dy *= -0.5;
          s.dx *= 0.6;
          s.da *= 0.5;
          break;
        }
      }
    }
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    if (s.t === "shotgun") {
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(-3, -2, 6, 4);
      ctx.fillStyle = "#f1c40f";
      ctx.fillRect(-3, -2, 2, 4);
    } else {
      ctx.fillStyle = "#f39c12";
      ctx.fillRect(-2, -1, 5, 2);
      ctx.fillStyle = "#222";
      ctx.fillRect(-2, -1, 1, 2);
    }
    ctx.restore();
    s.life = (s.life || 110) - 1;
    if (s.life <= 0 || s.y > (worldH || 800) + 50 || Math.abs(s.dx) < 0.1 && Math.abs(s.dy) < 0.1) {
      shellsArray[i] = shellsArray[shellsArray.length - 1];
      shellsArray.pop();
    }
  }
}
