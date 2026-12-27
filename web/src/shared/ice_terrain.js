const CELL = 4;
class IceTerrain {
  constructor(worldW, worldH) {
    this.worldW = worldW || 1600;
    this.worldH = worldH || 800;
    this.gw = Math.ceil(this.worldW / CELL);
    this.gh = Math.ceil(this.worldH / CELL);
    this.mask = new Uint8Array(this.gw * this.gh);
    this.hasIce = false;
    this.carves = [];
  }
  addRect(x, y, w, h) {
    const x0 = Math.max(0, Math.floor(x / CELL));
    const y0 = Math.max(0, Math.floor(y / CELL));
    const x1 = Math.min(this.gw - 1, Math.floor((x + w - 1) / CELL));
    const y1 = Math.min(this.gh - 1, Math.floor((y + h - 1) / CELL));
    for (let gy = y0; gy <= y1; gy++) {
      const row = gy * this.gw;
      for (let gx = x0; gx <= x1; gx++) {
        this.mask[row + gx] = 1;
      }
    }
    this.hasIce = true;
  }
  // Deterministic organic jagged radius at angle `ang`
  static jaggedRadius(r, ang, seed) {
    const s = seed || 1;
    const n = Math.sin(ang * 5 + s * 1.7) * 0.11 + Math.cos(ang * 9 - s * 2.3) * 0.07 + Math.sin(ang * 13 + s * 0.9) * 0.04;
    return r * (0.94 + n);
  }
  carveCircle(cx, cy, r, seed = 1, record = true) {
    if (!this.hasIce) return false;
    const maxR = r * 1.2;
    const x0 = Math.max(0, Math.floor((cx - maxR) / CELL));
    const y0 = Math.max(0, Math.floor((cy - maxR) / CELL));
    const x1 = Math.min(this.gw - 1, Math.ceil((cx + maxR) / CELL));
    const y1 = Math.min(this.gh - 1, Math.ceil((cy + maxR) / CELL));
    let carvedAny = false;
    for (let gy = y0; gy <= y1; gy++) {
      const wy = gy * CELL + CELL * 0.5;
      const dy = wy - cy;
      const row = gy * this.gw;
      for (let gx = x0; gx <= x1; gx++) {
        if (!this.mask[row + gx]) continue;
        const wx = gx * CELL + CELL * 0.5;
        const dx = wx - cx;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) continue;
        const ang = Math.atan2(dy, dx);
        if (dist <= IceTerrain.jaggedRadius(r, ang, seed)) {
          this.mask[row + gx] = 0;
          carvedAny = true;
        }
      }
    }
    if (carvedAny) {
      const gw = this.gw;
      const gh = this.gh;
      const mask = this.mask;
      const px0 = Math.max(1, x0 - 5);
      const py0 = Math.max(1, y0 - 5);
      const px1 = Math.min(gw - 2, x1 + 5);
      const py1 = Math.min(gh - 2, y1 + 5);
      for (let pass = 0; pass < 5; pass++) {
        let removed = false;
        for (let gy = py0; gy <= py1; gy++) {
          const row = gy * gw;
          for (let gx = px0; gx <= px1; gx++) {
            if (!mask[row + gx]) continue;
            const l = mask[row + gx - 1];
            const rt = mask[row + gx + 1];
            const u = mask[row - gw + gx];
            const d = mask[row + gw + gx];
            const n = l + rt + u + d;
            if (n <= 1 || !l && !rt || !u && !d) {
              mask[row + gx] = 0;
              removed = true;
            }
          }
        }
        if (!removed) break;
      }
      // Remove tiny disconnected floating ice shards (< MIN_ISLAND_CELLS) touching the carved area
      const MIN_ISLAND_CELLS = 28;
      const sx0 = Math.max(0, x0 - 6);
      const sy0 = Math.max(0, y0 - 6);
      const sx1 = Math.min(gw - 1, x1 + 6);
      const sy1 = Math.min(gh - 1, y1 + 6);
      // state: 0 = unvisited, 1 = in current BFS, 2 = confirmed big component
      const state = new Uint8Array(gw * gh);
      const queue = [];
      for (let gy = sy0; gy <= sy1; gy++) {
        const row = gy * gw;
        for (let gx = sx0; gx <= sx1; gx++) {
          const startIdx = row + gx;
          if (!mask[startIdx] || state[startIdx] !== 0) continue;
          queue.length = 0;
          queue.push(startIdx);
          state[startIdx] = 1;
          let head = 0;
          let big = false;
          while (head < queue.length) {
            const idx = queue[head++];
            if (queue.length >= MIN_ISLAND_CELLS) {
              big = true;
              break;
            }
            const cx2 = idx % gw;
            const cy2 = (idx - cx2) / gw;
            if (cx2 > 0) {
              const ni = idx - 1;
              if (mask[ni]) {
                if (state[ni] === 2) { big = true; break; }
                if (state[ni] === 0) { state[ni] = 1; queue.push(ni); }
              }
            }
            if (cx2 + 1 < gw) {
              const ni = idx + 1;
              if (mask[ni]) {
                if (state[ni] === 2) { big = true; break; }
                if (state[ni] === 0) { state[ni] = 1; queue.push(ni); }
              }
            }
            if (cy2 > 0) {
              const ni = idx - gw;
              if (mask[ni]) {
                if (state[ni] === 2) { big = true; break; }
                if (state[ni] === 0) { state[ni] = 1; queue.push(ni); }
              }
            }
            if (cy2 + 1 < gh) {
              const ni = idx + gw;
              if (mask[ni]) {
                if (state[ni] === 2) { big = true; break; }
                if (state[ni] === 0) { state[ni] = 1; queue.push(ni); }
              }
            }
          }
          if (big) {
            for (let k = 0; k < queue.length; k++) {
              state[queue[k]] = 2;
            }
          } else {
            for (let k = 0; k < queue.length; k++) {
              mask[queue[k]] = 0;
            }
          }
        }
      }
    }
    if (record) this.carves.push({ x: Math.round(cx), y: Math.round(cy), r: Math.round(r), s: seed });
    return carvedAny;
  }
  isSolid(wx, wy) {
    if (!this.hasIce) return false;
    const gx = Math.floor(wx / CELL);
    const gy = Math.floor(wy / CELL);
    if (gx < 0 || gx >= this.gw || gy < 0 || gy >= this.gh) return false;
    return this.mask[gy * this.gw + gx] === 1;
  }
  // Check if any solid ice cell overlaps the world-space AABB [x, y, x+w, y+h)
  overlapsRect(x, y, w, h) {
    if (!this.hasIce) return false;
    const x0 = Math.max(0, Math.floor(x / CELL));
    const y0 = Math.max(0, Math.floor(y / CELL));
    const x1 = Math.min(this.gw - 1, Math.floor((x + w - 1) / CELL));
    const y1 = Math.min(this.gh - 1, Math.floor((y + h - 1) / CELL));
    for (let gy = y0; gy <= y1; gy++) {
      const row = gy * this.gw;
      for (let gx = x0; gx <= x1; gx++) {
        if (this.mask[row + gx]) return true;
      }
    }
    return false;
  }
  // Build terrain from stage's glass/breakable platforms + optional pre-carved caves
  static fromStage(stage) {
    if (!stage || !Array.isArray(stage.platforms)) return null;
    const icePlats = stage.platforms.filter((p) => p && (p.type === "glass" || p.breakable) && !p._broken);
    if (icePlats.length === 0) return null;
    const t = new IceTerrain(stage.width || 1600, stage.height || 800);
    for (const p of icePlats) {
      t.addRect(p.x, p.y, p.w || 60, p.h || 20);
    }
    if (Array.isArray(stage.iceCarves)) {
      for (const c of stage.iceCarves) {
        t.carveCircle(c.x, c.y, c.r, c.s || 1, false);
      }
    }
    return t;
  }
}
export { IceTerrain, CELL as ICE_CELL };
