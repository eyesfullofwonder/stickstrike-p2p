// Pure ballistic trajectory and angle helpers for Bot AI.
import { getLineOfSightKind } from "./geometry.js";

// Matches melee.js bow physics: chargeTime=90, minSpeed=8, maxSpeed=24, grav=0.65-0.35*t.
function getBowBallistics(charge) {
  const t = Math.max(0, Math.min(1, (charge || 0) / 90));
  return {
    t,
    speed: 8 + 16 * t,
    grav: 0.65 - 0.35 * t,
    dmg: Math.round(10 + 50 * t)
  };
}

function getBowDrawTarget(enemyDist, urgentShot = false) {
  if (urgentShot) {
    if (enemyDist <= 180) return 28;
    if (enemyDist <= 300) return 52;
    return 72;
  }
  return 90; // Not rushed: full cast gives max speed (24), flattest arc (0.30), and 60 dmg.
}

// Solves the low-arc ballistic launch angle in screen coordinates (+y down).
// Returns { angle, reachable, flightTicks }.
function solveBowAim(dx, dy, speed, grav) {
  const absX = Math.max(1, Math.abs(dx));
  const dir = dx >= 0 ? 1 : -1;
  const v2 = speed * speed;
  const yUp = -dy;
  const disc = v2 * v2 - grav * (grav * absX * absX + 2 * yUp * v2);
  if (disc < 0) {
    return { angle: Math.atan2(-1, dir), reachable: false, flightTicks: Math.min(70, absX / Math.max(8, speed * 0.707)) };
  }
  const tanPhi = (v2 - Math.sqrt(disc)) / (grav * absX);
  const angle = Math.atan2(-tanPhi, dir);
  const cosPhi = 1 / Math.sqrt(1 + tanPhi * tanPhi);
  const flightTicks = Math.min(70, absX / Math.max(6, speed * cosPhi));
  return { angle, reachable: true, flightTicks };
}

function isArcClear(ax, ay, angle, speed, grav, flightTicks, plats, boxes, stage) {
  const vx = Math.cos(angle) * speed;
  const vy = Math.sin(angle) * speed;
  const totalT = Math.max(4, Math.min(72, flightTicks || 24));
  const segs = 12;
  let px = ax;
  let py = ay;
  for (let i = 1; i <= segs; i++) {
    const t = (totalT * i) / segs;
    const nx = ax + vx * t;
    const ny = ay + vy * t + 0.5 * grav * t * t;
    const kind = getLineOfSightKind(px, py, nx, ny, plats, boxes, stage);
    if (kind !== "clear") return false;
    px = nx;
    py = ny;
  }
  return true;
}

function lerpAngle(cur, target, alpha) {
  let diff = target - cur;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.atan2(Math.sin(cur + diff * alpha), Math.cos(cur + diff * alpha));
}

export { getBowBallistics, getBowDrawTarget, solveBowAim, isArcClear, lerpAngle };
