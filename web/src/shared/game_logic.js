import { STAGES, FLOOR_Y } from "./maps.js";
import { WEAPONS } from "./weapons.js";
import { applyPerk, getPerkWeaponAmmo } from "./perks.js";
import {
  fireSword,
  fireJavelin,
  fireBow,
  fireNinjaStar,
  checkParry,
  clearSpecialWeaponStates,
  clearHarpoonTether,
  raycastFirstSurface,
  computeIceBlockPlacement,
  inOverheadSwingArc
} from "./melee.js";
import { BUFFS } from "./buffs.js";
import { IceTerrain } from "./ice_terrain.js";
const WORLD_W = 1600;
const GRAVITY = 0.7;
const BOUNCE = 0.55;
function resolveElasticCollision(a, b) {
  const aCx = a.x + (a.w || 40) * 0.5, aCy = a.y + (a.h || 25) * 0.5;
  const bCx = b.x + (b.w || 40) * 0.5, bCy = b.y + (b.h || 25) * 0.5;
  const diffX = aCx - bCx;
  const diffY = aCy - bCy;
  const distSq = diffX * diffX + diffY * diffY;
  if (distSq === 0) return;
  const dist = Math.sqrt(distSq);
  const minDist = ((a.w || 40) + (b.w || 40)) * 0.5;
  if (dist >= minDist) return;
  const overlap = (minDist - dist) * 0.5;
  const nx = diffX / dist, ny = diffY / dist;
  a.x += nx * overlap;
  a.y += ny * overlap;
  b.x -= nx * overlap;
  b.y -= ny * overlap;
  const mA = a.mass || 1, mB = b.mass || 1;
  const totalMass = mA + mB;
  const relVx = (a.dx || 0) - (b.dx || 0);
  const relVy = (a.dy || 0) - (b.dy || 0);
  const relDotN = relVx * nx + relVy * ny;
  if (relDotN > 0) return;
  const impulse = -(1 + BOUNCE) * relDotN / totalMass;
  a.dx = (a.dx || 0) + impulse * mB * nx;
  a.dy = (a.dy || 0) + impulse * mB * ny;
  b.dx = (b.dx || 0) - impulse * mA * nx;
  b.dy = (b.dy || 0) - impulse * mA * ny;
}
function resolveCircleAABBCollision(circle, rect, isThin, prevY) {
  const cx = circle.x + (circle.w || 40) * 0.5;
  const cy = circle.y + (circle.h || 25) * 0.5;
  const r = ((circle.w || 40) + (circle.h || 25)) * 0.25;
  const rw = rect.w || 50;
  const rh = rect.h || 50;
  if (isThin) {
    const oldBottom = prevY + (circle.h || 25) * 0.5 + r;
    if (circle.dy >= 0 && oldBottom <= rect.y + 15) {
      if (cx > rect.x - r && cx < rect.x + rw + r) {
        if (cy + r > rect.y) {
          const overlap = cy + r - rect.y;
          circle.y -= overlap;
          if (circle.dy > 0) {
            circle.dy *= -BOUNCE;
            circle.dx *= 0.85;
            circle.da = (circle.da || 0) + circle.dx * 0.05;
            if (Math.abs(circle.dy) < 0.5) circle.dy = 0;
          }
          if (rect.dx) circle.x += rect.dx;
        }
      }
    }
    return;
  }
  let testX = cx;
  let testY = cy;
  if (cx < rect.x) testX = rect.x;
  else if (cx > rect.x + rw) testX = rect.x + rw;
  if (cy < rect.y) testY = rect.y;
  else if (cy > rect.y + rh) testY = rect.y + rh;
  const distX = cx - testX;
  const distY = cy - testY;
  const distanceSq = distX * distX + distY * distY;
  if (distanceSq < r * r) {
    const distance = Math.sqrt(distanceSq);
    let nx = 0, ny = -1;
    if (distance > 1e-3) {
      nx = distX / distance;
      ny = distY / distance;
    }
    const overlap = r - distance;
    circle.x += nx * overlap;
    circle.y += ny * overlap;
    const dot = (circle.dx || 0) * nx + (circle.dy || 0) * ny;
    if (dot < 0) {
      circle.dx -= (1 + BOUNCE) * dot * nx;
      circle.dy -= (1 + BOUNCE) * dot * ny;
      circle.dx *= 0.95;
      if (ny < -0.5) {
        circle.dx *= 0.85;
        circle.da = (circle.da || 0) + circle.dx * 0.05;
        if (Math.abs(circle.dy) < 0.5) circle.dy = 0;
        if (rect.dx) circle.x += rect.dx;
      }
    }
  }
}
function getFighterHurtbox(x, y, isCrouching, isJuggernaut) {
  if (isJuggernaut) {
    if (isCrouching) {
      return { x, y: y - 19, w: 36, h: 75, headH: 30, legRatio: 0.72 };
    }
    return { x, y: y - 8, w: 36, h: 92, headH: 30, legRatio: 0.72 };
  }
  if (isCrouching) {
    return { x, y: y - 14, w: 24, h: 50, headH: 20, legRatio: 0.72 };
  }
  return { x, y: y - 6, w: 24, h: 62, headH: 20, legRatio: 0.72 };
}
function getActivePlatforms(platforms) {
  if (!platforms) return [];
  const active = [];
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (p._broken || p._hidden) continue;
    if (p.children) active.push(...p.children);
    else active.push(p);
  }
  return active;
}
class Fighter {
  constructor(id, slotIndex, color = "#fff", isCPU = false, name = "PLAYER", aura = "none", hat = "none") {
    this.id = id;
    this.slot = slotIndex;
    this.color = color;
    this.isCPU = isCPU;
    this.name = name;
    this.aura = aura;
    this.hat = hat;
    this.x = 0;
    this.y = 0;
    this.w = 24;
    this.h = 56;
    this.dx = 0;
    this.dy = 0;
    this.facing = 1;
    this.angle = 0;
    this.health = 100;
    this.maxHealth = 100;
    this.isDead = false;
    this.jumping = false;
    this.frozen = false;
    this.isSpectator = false;
    this.isJuggernaut = false;
    this.isCrouching = false;
    this.kills = 0;
    this.deaths = 0;
    this.weapon = null;
    this.lastFireTime = 0;
    this.pickupDelay = 0;
    this.throwCooldown = 0;
    this.anim = "idle";
    this.animT = 0;
    this.input = {};
    this.onWall = false;
    this.wallDir = 0;
    this.upReleased = true;
    this.dashCooldown = 0;
    this.dashReleased = true;
    this.dashTimer = 0;
    this.currentEmote = null;
    this.emoteTimer = 0;
    this.iceTimer = 0;
    this.lastInputTime = Date.now();
    this.afkWarned = 0;
    this.perk = "none";
    this._speedMult = 1;
    this._dashCdMult = 1;
    this.extraJumps = 0;
    this._jumpCount = 0;
    this._punchDmg = 25;
    this._punchKb = 8;
    this._jumpMult = 1;
    this._baseSpeedMult = 1;
    this.buffAdrenaline = 0;
    this.buffPhantom = 0;
    this.buffOverdriveDashes = 0;
    this.buffAegis = false;
    this.trapPoison = 0;
    this.trapConfusion = 0;
    this.trapDisarm = 0;
    this.trapJackTimer = 0;
  }
  setInput(input) {
    this.input = { ...this.input, ...input };
    this.lastInputTime = Date.now();
    this.afkWarned = 0;
  }
  reset(spawnPos, defaultWeapon = null) {
    if (!spawnPos) spawnPos = { x: 400, y: 100 };
    this.x = spawnPos.x - this.w / 2;
    this.y = spawnPos.y - this.h / 2;
    this.dx = 0;
    this.dy = 0;
    this.health = 100;
    this.maxHealth = 100;
    this.isDead = false;
    this.isSpectator = false;
    this.isJuggernaut = false;
    this.isCrouching = false;
    this.w = 24;
    this.h = 56;
    this.weapon = defaultWeapon ? { type: defaultWeapon, ammo: WEAPONS[defaultWeapon].ammo } : null;
    this.frozen = false;
    this.throwCooldown = 0;
    this.upReleased = true;
    this.dashCooldown = 0;
    this.dashReleased = true;
    this.dashTimer = 0;
    this.currentEmote = null;
    this.emoteTimer = 0;
    this.iceTimer = 0;
    this._bowCharge = 0;
    clearSpecialWeaponStates(this);
    this._attackLockUntil = 0;
    this._attackLockNeedRelease = false;
    this._airDashLockUntil = 0;
    this._hammerLaunched = null;
    this._prevAttack = false;
    this._isHarpoonPulled = false;
    this._lowGravUntil = 0;
    this.buffAdrenaline = 0;
    this.buffPhantom = 0;
    this.buffOverdriveDashes = 0;
    this.buffAegis = false;
    this.trapPoison = 0;
    this.trapConfusion = 0;
    this.trapDisarm = 0;
    this.trapJackTimer = 0;
    this.input = {};
    this._jumpCount = 0;
    this._forcePosSeq = (this._forcePosSeq || 0) + 1;
    if (this._pendingPerk) {
      this.perk = this._pendingPerk;
      this._pendingPerk = null;
    }
    applyPerk(this, this.perk || "none");
    if (this.weapon && this.weapon.type && WEAPONS[this.weapon.type]) {
      this.weapon.ammo = getPerkWeaponAmmo(this.perk, this.weapon.type, WEAPONS[this.weapon.type].ammo);
    }
    this._prevHealth = this.health;
    this._lastDamageTime = 0;
    this._lastRegenTick = 0;
  }
  update(fighters, projectiles, currentStage, pickups, boxes, room, now, hazards, onEvent) {
    if (this.isDead || this.frozen || this.isSpectator) return;
    if (this._prevHealth !== void 0 && this.health < this._prevHealth) {
      this._lastDamageTime = now;
      if (this._harpoon && this._harpoon.phase === "missed") {
        this._harpoon.reelMs = 0;
      }
    }
    if ((this.perk === "none" || !this.perk) && !this.isJuggernaut && room && room.state === "PLAYING" && !(currentStage && currentStage.mutator === "one_hp") && this.health > 0 && this.health < this.maxHealth && this._lastDamageTime > 0 && now - this._lastDamageTime >= 4e3) {
      if (!this._lastRegenTick || now - this._lastRegenTick >= 250) {
        this._lastRegenTick = now;
        this.health = Math.min(this.maxHealth, this.health + 1);
      }
    }
    this._prevHealth = this.health;
    if (this.iceTimer > 0) {
      this.iceTimer--;
      this.dashTimer = 0;
    }
    this._scavBoost = 1;
    if (this.perk === "scavenger" && !this.weapon && pickups && pickups.length > 0 && this.input) {
      const moveDir = this.input.right ? 1 : this.input.left ? -1 : 0;
      if (moveDir !== 0) {
        for (let i = 0; i < pickups.length; i++) {
          const p = pickups[i];
          if (!p || p.isCapsule || p.type === "__capsule__" || p.type === "blood_orb") continue;
          const ddx = p.x + 20 - (this.x + this.w / 2);
          const ddy = p.y + 12 - (this.y + this.h / 2);
          if (ddx * moveDir > 0 && ddx * ddx + ddy * ddy <= 480 * 480) {
            this._scavBoost = 1.15;
            break;
          }
        }
      }
    }
    if (this._portalWarp) return;
    if (this.isCPU) this.updateCPU(fighters, projectiles, currentStage, now);
    else this.updateHuman(projectiles, room, now, onEvent);
    if (this.dashCooldown > 0) this.dashCooldown--;
    if (this.throwCooldown > 0) this.throwCooldown--;
    const cp = !this.isCPU && this.input && this.input.clientPos ? this.input.clientPos : null;
    if (cp && this.iceTimer <= 0 && !this._isHarpoonPulled && cp.ackFps === (this._forcePosSeq || 0)) {
      const currentWorldW2 = room && room.worldW ? room.worldW : currentStage && currentStage.width ? currentStage.width : WORLD_W;
      const currentWorldH = room && room.worldH ? room.worldH : currentStage && currentStage.height ? currentStage.height : 800;
      const prevX2 = this.x;
      this.x = Math.max(-50, Math.min(currentWorldW2 - this.w + 50, cp.x));
      this.y = Math.max(-250, Math.min(currentWorldH + 220, cp.y));
      this.dx = this.x - prevX2;
      this.dy = cp.dy || 0;
      this.grounded = !!cp.grounded;
      this.jumping = !this.grounded;
      this.isCrouching = !!cp.crouch;
      this.h = this.isJuggernaut ? this.isCrouching ? 56 : 84 : this.isCrouching ? 36 : 56;
      this.facing = cp.facing || this.facing || 1;
      if (cp.dash) {
        if (this.dashTimer <= 0) this.dashTimer = 2;
      } else if (this.dashTimer > 0) this.dashTimer--;
      const meleeAnimActive2 = ["punch", "heavy_punch", "sword_swing", "javelin_thrust", "hammer_swing", "hammer_heavy"].includes(this.anim) && this.animT > 0;
      if (meleeAnimActive2) this.animT--;
      else if (this.isCrouching) this.anim = "crouch";
      else if (Math.abs(this.dx) > 0.5 && !cp.dash) this.anim = "walk";
      else this.anim = "idle";
      if (this.throwCooldown <= 0) {
        for (let i = pickups.length - 1; i >= 0; i--) {
          const p = pickups[i];
          if (Math.hypot(this.x + this.w / 2 - (p.x + 20), this.y + this.h / 2 - (p.y + 12.5)) < 48) {
            if (p.type === "blood_orb") {
              if (this.perk === "vampire" && p.orbSourceId !== this.id && (!p.orbTeam || p.orbTeam !== this.team)) {
                this.health = Math.min(this.maxHealth || 100, this.health + 10);
                if (p._p2body && room && room.physicsWorld) room.physicsWorld.removeBody(p._p2body);
                pickups[i] = pickups[pickups.length - 1];
                pickups.pop();
                if (room) {
                  room.io.to(room.id).emit("sfx", { type: "blood_orb", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
                  room.io.to(room.id).emit("vfx", { type: "hit", x: this.x + 16, y: this.y + 20, col: "blood", targetId: this.id });
                }
                break;
              }
              continue;
            }
            if (p.type === "__capsule__" || p.capsuleType) {
              const buffId = p.capsuleType;
              if (buffId && BUFFS[buffId]) {
                BUFFS[buffId].apply(this, room);
                if (room) room.io.to(room.id).emit("vfx", { type: "buff_collect", x: p.x + 20, y: p.y + 12.5, buffId, targetId: this.id });
              }
              if (p._p2body && room && room.physicsWorld) room.physicsWorld.removeBody(p._p2body);
              pickups[i] = pickups[pickups.length - 1];
              pickups.pop();
              if (room) room.io.to(room.id).emit("sfx", { type: "pickup", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
              break;
            }
            if (!this.weapon && !this.isJuggernaut && !(this.trapDisarm > 0) && WEAPONS[p.type]) {
              let ammo = p.ammo !== void 0 && p.ammo !== null ? p.ammo : WEAPONS[p.type].ammo;
              if (!p._bonusApplied && !p.stuck) {
                if (this.perk === "scavenger" && WEAPONS[p.type] && !WEAPONS[p.type].noScavBonus) ammo = Math.ceil(ammo * 1.5);
                else if (this.perk === "demolition") {
                  if (p.type === "rocket") ammo = Math.max(ammo, 5);
                  else if (p.type === "grenade" || p.type === "freeze") ammo = Math.max(ammo, 2);
                } else if (this.perk === "ninja" && p.type === "ninjaStar") {
                  ammo = Math.max(ammo, 5);
                }
              }
const WEAPON_PICKUP_DELAY_MS = {
  awp: 700,
  shotgun: 640,
  lever: 620,
  rocket: 620,
  ak47: 600,
  m4: 600,
  hammer: 600,
  sks: 580,
  bow: 580,
  harpoon: 580,
  pistol: 560,
  revolver: 560,
  smg_m45: 560,
  smg_ppsh: 560,
  silenced: 540
};
function getWeaponPickupDelayMs(wType) {
  return wType && WEAPON_PICKUP_DELAY_MS[wType] || 460;
}
              this.weapon = { type: p.type, ammo };
              this.lastFireTime = 0;
              this.pickupDelay = (typeof now !== "undefined" ? now : Date.now()) + getWeaponPickupDelayMs(p.type);
              if (this.input && this.input.throw) this._throwReleased = false;
              if (onEvent) onEvent("collect", p.type);
              if (p._p2body && room && room.physicsWorld) room.physicsWorld.removeBody(p._p2body);
              pickups[i] = pickups[pickups.length - 1];
              pickups.pop();
              if (room) {
                room.io.to(room.id).emit("sfx", { type: "pickup_" + p.type, x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
                room.io.to(room.id).emit("vfx", { type: "pickup_fly", x: p.x + 20, y: p.y + 12.5, wType: p.type, targetId: this.id, angle: p.angle || 0 });
              }
              break;
            } else if (this.weapon && this.weapon.type === "ninjaStar" && p.type === "ninjaStar" && !this.isJuggernaut) {
              const addAmmo = p.ammo !== void 0 && p.ammo !== null ? p.ammo : 1;
              this.weapon.ammo += addAmmo;
              if (onEvent) onEvent("collect", p.type);
              if (p._p2body && room && room.physicsWorld) room.physicsWorld.removeBody(p._p2body);
              pickups[i] = pickups[pickups.length - 1];
              pickups.pop();
              if (room) {
                room.io.to(room.id).emit("sfx", { type: "pickup_" + p.type, x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
                room.io.to(room.id).emit("vfx", { type: "pickup_fly", x: p.x + 20, y: p.y + 12.5, wType: p.type, targetId: this.id, angle: p.angle || 0 });
              }
              break;
            }
          }
        }
      }
      if (boxes && boxes.length) {
        const pCx = this.x + this.w * 0.5;
        for (let bi = 0; bi < boxes.length; bi++) {
          const b = boxes[bi];
          if (!b || b.hp <= 0 || b.broken) continue;
          const bw = b.w || 50, bh = b.h || 50;
          if (this.x + this.w >= b.x - 4 && this.x <= b.x + bw + 4 && this.y + 5 < b.y + bh && this.y + this.h - 14 > b.y) {
            const bCx = b.x + bw * 0.5;
            const pushDir = pCx < bCx ? 1 : -1;
            const pushingToward = pushDir === 1 ? (this.input && this.input.right || this.dx > 0.5 || cp.dash && this.facing > 0) : (this.input && this.input.left || this.dx < -0.5 || cp.dash && this.facing < 0);
            if (pushingToward) {
              b.push(cp.dash ? pushDir * 14 : pushDir * 5.5, boxes);
              if (room && (!b._lastMoveSfx || now - b._lastMoveSfx > 550)) {
                b._lastMoveSfx = now;
                room.io.to(room.id).emit("sfx", { type: "box_move", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
              }
            }
          }
        }
      }
      this._updateHarpoon(fighters, currentStage, room, now);
      this._checkHammerIceCollision(fighters, currentStage, room, now);
      this.checkHazards(hazards, currentStage, room);
      return;
    }
    if (this.dashTimer > 0) {
      this.dx = this.facing * 16;
      this.dy = 0;
      this.dashTimer--;
    } else {
      const gravMult = this._lowGravUntil && now < this._lowGravUntil ? 0.28 : 1;
      this.dy += (currentStage && currentStage.gravity || GRAVITY) * gravMult;
    }
    if (this.dashTimer <= 0) {
      if (this._bumperLaunchT > 0) {
        this._bumperLaunchT--;
        this.dx *= 0.96;
      } else {
        const movingHoriz = !!(this.input && (this.input.left || this.input.right));
        this.dx *= this._onIce && !movingHoriz ? 0.88 : 0.6;
      }
      this.dy *= 0.99;
    }
    if (this.onWall && this.dy > 0 && this.dashTimer <= 0) {
      this.dy = Math.min(this.dy, 4.5);
    }
    if (!this.jumping && !this.isCrouching && Math.abs(this.dx) > 1 && now - (this.lastStepTime || 0) > 350) {
      this.lastStepTime = now;
      if (room) room.io.to(room.id).emit("sfx", { type: "step", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
    }
    const prevX = this.x;
    this.x += this.dx;
    const currentWorldW = room && room.worldW ? room.worldW : currentStage && currentStage.width ? currentStage.width : WORLD_W;
    this.x = Math.max(-50, Math.min(currentWorldW - this.w + 50, this.x));
    const ice = currentStage && currentStage._iceTerrain && currentStage._iceTerrain.hasIce ? currentStage._iceTerrain : null;
    let touchedWall = false;
    let wallSide = 0;
    const entities = [...getActivePlatforms(currentStage.platforms).filter((p) => !(ice && (p.type === "glass" || p.breakable))), ...boxes.filter((b) => b.hp > 0)];
    if (ice && ice.overlapsRect(this.x + 2, this.y + 4, this.w - 4, this.h - 14)) {
      let stepped = false;
      for (let st = 2; st <= 16; st += 2) {
        if (!ice.overlapsRect(this.x + 2, this.y - st + 4, this.w - 4, this.h - 8)) {
          this.y -= st;
          stepped = true;
          break;
        }
      }
      if (!stepped) {
        wallSide = this.dx >= 0 ? -1 : 1;
        this.x = prevX;
        this.dx = 0;
        touchedWall = true;
      }
    }
    for (const ent of entities) {
      if (ent.type === "bumper") {
        const bx = ent.x + (ent.w || (ent.r || 30) * 2) / 2;
        const by = ent.y + (ent.h || (ent.r || 30) * 2) / 2;
        const br = ent.r || Math.min(ent.w || 60, ent.h || 60) / 2;
        const fcx = this.x + this.w / 2;
        const fcy = this.y + this.h / 2;
        const ddx = fcx - bx;
        const ddy = fcy - by;
        const dist = Math.hypot(ddx, ddy);
        const minDist = br + Math.max(this.w, this.h) * 0.48;
        if (dist < minDist && dist > 0.01) {
          let nx = ddx / dist;
          let ny = ddy / dist;
          if (ent.pushDir) {
            nx = ent.pushDir * Math.max(0.78, Math.abs(nx));
            ny = Math.min(-0.45, Math.max(-0.68, ny));
          }
          this.x = bx + nx * (minDist + 2) - this.w / 2;
          this.y = by + ny * (minDist + 2) - this.h / 2;
          const launchSpd = ent.power || 19;
          this.dx = nx * launchSpd;
          this.dy = ny * launchSpd;
          this._bumperLaunchT = 18;
          this.grounded = false;
          this.jumping = true;
          this._jumpCount = 1;
          if (room && (!this._bumperSfxT || now - this._bumperSfxT > 80)) {
            this._bumperSfxT = now;
            room.io.to(room.id).emit("sfx", { type: "bounce", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            room.io.to(room.id).emit("vfx", { type: "bumper_hit", x: bx, y: by, r: br, col: ent.col || "#f43f5e" });
          }
        }
        continue;
      }
      const ew = ent.w || 50;
      const eh = ent.h || 50;
      const isThin = ent.type === "thin" || ent.type === "cloud" || ent.type === "bounce" || ent.type === "rotating";
      const isBox = ent.hp !== void 0 && typeof ent.push === "function";
      if (!isThin) {
        let stepTolerance = 14;
        if (ent.parentAngle !== void 0) {
          let deg = Math.abs(ent.parentAngle * 180 / Math.PI) % 180;
          if (deg > 90) deg = 180 - deg;
          if (deg >= 75) stepTolerance = 5;
        }
        if (this.x < ent.x + ew && this.x + this.w > ent.x && this.y + 5 < ent.y + eh && this.y + this.h - stepTolerance > ent.y) {
          if (isBox) {
            const boxCY = ent.y + eh * 0.5;
            const plyCY = this.y + this.h * 0.5;
            if (boxCY < plyCY && (ent.dy || 0) > 1.2) {
              const slideDir = ent.x + ew * 0.5 >= this.x + this.w * 0.5 ? 1 : -1;
              if (ent._p2body) {
                ent._p2body.velocity[0] = slideDir * 190;
                ent._p2body.velocity[1] = -130;
                ent._p2body.angularVelocity = slideDir * 4;
              } else {
                ent.dx = slideDir * 3.5;
                ent.dy = -2.2;
              }
              continue;
            }
            const overlapLeft2 = this.x + this.w - ent.x;
            const overlapRight2 = ent.x + ew - this.x;
            const isDashing = this.dashTimer > 0 || Math.abs(this.dx) > 10;
            const beforeBoxX = this.x;
            const pushLeft = overlapLeft2 < overlapRight2;
            const targetX = pushLeft ? ent.x - this.w : ent.x + ew;
            wallSide = pushLeft ? -1 : 1;
            let blockedByWall = !!(ice && ice.overlapsRect(targetX + 2, this.y + 4, this.w - 4, this.h - 14));
            if (!blockedByWall) {
              for (let ei = 0; ei < entities.length; ei++) {
                const o = entities[ei];
                if (!o || o === ent || (o.hp !== void 0 && typeof o.push === "function")) continue;
                if (o.type === "thin" || o.type === "cloud" || o.type === "bounce" || o.type === "rotating" || o.type === "bumper") continue;
                const ow = o.w || 50, oh = o.h || 50;
                if (targetX + 2 < o.x + ow && targetX + this.w - 2 > o.x && this.y + 5 < o.y + oh && this.y + this.h - 14 > o.y) {
                  blockedByWall = true;
                  break;
                }
              }
            }
            if (blockedByWall) {
              // Squeezed between a moving box and an ice/solid wall: pop cleanly onto top of the box instead of clipping!
              const popY = ent.y - this.h;
              if (!(ice && ice.overlapsRect(beforeBoxX + 2, popY + 4, this.w - 4, this.h - 10))) {
                this.x = beforeBoxX;
                this.y = popY;
                this.dy = Math.min(this.dy, -3.5);
              } else {
                this.x = beforeBoxX;
              }
              ent.push(pushLeft ? 4 : -4, boxes);
            } else {
              this.x = targetX;
              ent.push(this.dx || (pushLeft ? -1 : 1), boxes);
            }
            if (this.dashTimer > 0) this.dashTimer = 0;
            if (room && Math.abs(this.dx) > 0.8 && (!ent._lastMoveSfx || now - ent._lastMoveSfx > 550)) {
              ent._lastMoveSfx = now;
              room.io.to(room.id).emit("sfx", { type: "box_move", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            }
            this.dx *= isDashing ? 0.2 : 0.4;
            touchedWall = true;
            continue;
          }
          const overlapLeft = this.x + this.w - ent.x;
          const overlapRight = ent.x + ew - this.x;
          if (prevX < ent.x + ew - 2 && prevX + this.w > ent.x + 2 && Math.min(overlapLeft, overlapRight) > 16) {
            continue;
          }
          touchedWall = true;
          if (overlapLeft < overlapRight) {
            this.x = ent.x - this.w;
            wallSide = -1;
          } else {
            this.x = ent.x + ew;
            wallSide = 1;
          }
          this.dx = 0;
        }
      }
    }
    if (ice && ice.overlapsRect(this.x + 2, this.y + 4, this.w - 4, this.h - 14) && !ice.overlapsRect(prevX + 2, this.y + 4, this.w - 4, this.h - 14)) {
      this.x = prevX;
      this.dx = 0;
    }
    const prevY = this.y;
    this.y += this.dy;
    let grounded = false;
    let restingOn = null;
    for (const ent of entities) {
      if (ent.type === "bumper") continue;
      const ew = ent.w || 50;
      const eh = ent.h || 50;
      const isThin = ent.type === "thin";
      const isRotating = ent.type === "rotating" && ent._rotAngle;
      let hit = false;
      let localY = this.y, localPrevY = prevY, localX = this.x;
      let invCos = 1, invSin = 0;
      if (isRotating) {
        const cx = ent.x + ew / 2;
        const cy = ent.y + eh / 2;
        const theta = ent._rotAngle || 0;
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const hw = ew * 0.5;
        const hh = eh * 0.5;
        const fx = this.x + this.w / 2;
        if (Math.abs(c) > 0.28) {
          const pts = [
            [cx - hw * c + hh * s, cy - hw * s - hh * c],
            [cx + hw * c + hh * s, cy + hw * s - hh * c],
            [cx + hw * c - hh * s, cy + hw * s + hh * c],
            [cx - hw * c - hh * s, cy - hw * s + hh * c]
          ];
          let topY = Infinity;
          for (let e = 0; e < 4; e++) {
            const a = pts[e], b = pts[(e + 1) & 3];
            const minX = a[0] < b[0] ? a[0] : b[0];
            const maxX = a[0] > b[0] ? a[0] : b[0];
            if (fx >= minX && fx <= maxX && maxX - minX > 0.001) {
              const t = (fx - a[0]) / (b[0] - a[0]);
              const iy = a[1] + (b[1] - a[1]) * t;
              if (iy < topY) topY = iy;
            }
          }
          if (topY < Infinity && this.dy >= -2 && prevY + this.h <= topY + 18 && this.y + this.h >= topY - 4) {
            this.y = topY - this.h;
            this.dy = 0;
            grounded = true;
            restingOn = ent;
          }
        } else {
          const rx = fx - cx;
          const ry = this.y + this.h * 0.5 - cy;
          const lx = rx * c + ry * s;
          const ly = -rx * s + ry * c;
          const penY = hh + this.w * 0.48 - Math.abs(ly);
          if (Math.abs(lx) <= hw + this.h * 0.35 && penY > 0) {
            const sign = ly >= 0 ? 1 : -1;
            this.x += -s * sign * penY;
            this.y += c * sign * penY;
            this.dx = 0;
            wallSide = -s * sign < 0 ? -1 : 1;
            touchedWall = true;
          }
        }
        continue;
      } else {
        hit = this.x < ent.x + ew && this.x + this.w > ent.x && this.y < ent.y + eh && this.y + this.h > ent.y;
      }
      if (hit) {
        if (isThin || ent.type === "cloud" || ent.type === "bounce" || ent.type === "rotating") {
          const snapTol = ent.type === "bounce" ? 24 : ent.dy && ent.dy > 0 ? 24 : 16;
          if (this.dy >= 0 && localPrevY + this.h <= ent.y + snapTol && (!this.input.down || ent.type === "cloud")) {
            const pushY = ent.y - this.h - localY;
            this.y += isRotating ? pushY * invCos : pushY;
            this.x -= isRotating ? pushY * invSin : 0;
            this.dy = 0;
            grounded = true;
            restingOn = ent;
            if (ent.type === "bounce") {
              this.dy = -15;
              grounded = false;
              this.jumping = true;
              this._jumpCount = 1;
              if (room) room.io.to(room.id).emit("sfx", { type: "bounce", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            } else if (ent.type === "cloud") {
              ent.fadeable = true;
              if (!ent.fadeAfter) ent.fadeAfter = 120;
            }
          }
        } else {
          if (this.dy >= 0 && localPrevY + this.h <= ent.y + 16) {
            const pushY = ent.y - this.h - localY;
            this.y += isRotating ? pushY * invCos : pushY;
            this.x -= isRotating ? pushY * invSin : 0;
            this.dy = 0;
            grounded = true;
            restingOn = ent;
          } else if (this.dy < 0 && localPrevY >= ent.y + eh - 20) {
            const pushY = ent.y + eh - localY;
            this.y += isRotating ? pushY * invCos : pushY;
            this.x -= isRotating ? pushY * invSin : 0;
            this.dy = 0;
          }
        }
      }
    }
    this._onIce = false;
    if (ice) {
      if (this.dy >= 0) {
        if (ice.overlapsRect(this.x + 4, this.y + this.h - 4, this.w - 8, 4)) {
          for (let lift = 1; lift <= 24; lift++) {
            if (!ice.overlapsRect(this.x + 4, this.y - lift + this.h - 1, this.w - 8, 1)) {
              this.y -= lift;
              break;
            }
          }
          this.dy = 0;
          grounded = true;
          this._onIce = true;
        } else if (ice.overlapsRect(this.x + 4, this.y + this.h, this.w - 8, 4)) {
          this.dy = 0;
          grounded = true;
          this._onIce = true;
        }
      } else if (this.dy < 0 && ice.overlapsRect(this.x + 4, this.y, this.w - 8, 8)) {
        for (let drop = 1; drop <= 24; drop++) {
          if (!ice.overlapsRect(this.x + 4, this.y + drop, this.w - 8, 4)) {
            this.y += drop;
            break;
          }
        }
        this.dy = 0;
      }
    }
    if (restingOn) {
      if (!restingOn._iceJammed) {
        if (restingOn.dx) this.x += restingOn.dx;
        if (restingOn.dy) this.y += restingOn.dy;
        if (restingOn.type === "rotating" && restingOn.rotSpeed) {
          const cx = restingOn.x + (restingOn.w || 50) / 2;
          const cy = restingOn.y + (restingOn.h || 20) / 2;
          const rx = this.x + this.w / 2 - cx;
          const ry = this.y + this.h - cy;
          this.x -= ry * restingOn.rotSpeed;
          this.y += rx * restingOn.rotSpeed;
        }
      }
      if (restingOn.type === "conveyor" && restingOn.beltSpeed && (!room || room.countdown <= 0)) {
        const prevBeltX = this.x;
        this.x += restingOn.beltSpeed * (this.isCrouching ? 0.45 : 1);
        const beltIce = currentStage && currentStage._iceTerrain && currentStage._iceTerrain.hasIce ? currentStage._iceTerrain : null;
        if (beltIce && beltIce.overlapsRect(this.x + 2, this.y + 4, this.w - 4, this.h - 10)) {
          this.x = prevBeltX;
        }
      }
    }
    this._rotSlope = restingOn && restingOn.type === "rotating" ? restingOn._rotAngle || 0 : 0;
    this.onWall = touchedWall && !grounded;
    this.wallDir = wallSide;
    this.grounded = grounded;
    if (grounded) {
      this.jumping = false;
      this._jumpCount = 0;
      if (restingOn && restingOn.type === "bounce") {
        const force = restingOn.bounceForce || 25;
        this.dy = -force;
        this.jumping = true;
        if (room) room.io.to(room.id).emit("sfx", { type: "jump", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      }
    } else {
      this.jumping = true;
    }
    this.lastRestingAngle = restingOn ? restingOn.parentAngle : void 0;
    if (this._crouchCd > 0) this._crouchCd--;
    if (this.input.down && grounded && this.dashTimer <= 0 && (this.isCrouching || !(this._crouchCd > 0))) {
      if (!this.isCrouching) {
        this.isCrouching = true;
        this._crouchBaseY = this.y;
        this.y += 20;
        this.h = 36;
      }
      this.dx *= 0.1;
    } else {
      if (this.isCrouching) {
        this.isCrouching = false;
        this.y -= 20;
        this.h = 56;
        this._crouchCd = 14;
      }
    }
    if (this.isJuggernaut && this.isCrouching && this.h !== 56) {
      this.y = (this._crouchBaseY !== void 0 ? this._crouchBaseY : this.y - 20) + 28;
      this.h = 56;
    } else if (this.isJuggernaut && !this.isCrouching && this.h !== 84) {
      if (this._crouchBaseY !== void 0) this.y = this._crouchBaseY;
      this.h = 84;
      this._crouchBaseY = void 0;
    }
    const meleeAnimActive = ["punch", "heavy_punch", "sword_swing", "javelin_thrust", "hammer_swing", "hammer_heavy"].includes(this.anim) && this.animT > 0;
    if (meleeAnimActive) this.animT--;
    else if (this.isCrouching) this.anim = "crouch";
    else if (Math.abs(this.dx) > 0.5 && this.dashTimer <= 0) this.anim = "walk";
    else this.anim = "idle";
    if (this.throwCooldown <= 0) {
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        if (this.x < p.x + 40 && this.x + this.w > p.x && this.y < p.y + 35 && this.y + this.h > p.y) {
          if (p.type === "blood_orb") {
            if (this.perk === "vampire" && p.orbSourceId !== this.id && (!p.orbTeam || p.orbTeam !== this.team)) {
              this.health = Math.min(this.maxHealth || 100, this.health + 10);
              if (p._p2body && room && room.physicsWorld) room.physicsWorld.removeBody(p._p2body);
              pickups[i] = pickups[pickups.length - 1];
              pickups.pop();
              if (room) {
                room.io.to(room.id).emit("sfx", { type: "blood_orb", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
                room.io.to(room.id).emit("vfx", { type: "hit", x: this.x + 16, y: this.y + 20, col: "blood", targetId: this.id });
              }
              break;
            }
            continue;
          }
          if (p.isCapsule) {
            const capsule = BUFFS[p.capsuleType];
            if (capsule) capsule.apply(this, room);
            if (p._p2body && room && room.physicsWorld) {
              room.physicsWorld.removeBody(p._p2body);
            }
            pickups[i] = pickups[pickups.length - 1];
            pickups.pop();
            break;
          }
          if (this.isJuggernaut || (this.trapDisarm || 0) > 0) continue;
          let ammo = p.ammo;
          if (!p._bonusApplied && !p.stuck) {
            if (this.perk === "scavenger" && WEAPONS[p.type] && !WEAPONS[p.type].noScavBonus) ammo = Math.ceil(ammo * 1.5);
            else if (this.perk === "demolition") {
              if (p.type === "rocket") ammo = Math.max(ammo, 5);
              else if (p.type === "grenade" || p.type === "freeze") ammo = Math.max(ammo, 2);
            } else if (this.perk === "ninja" && p.type === "ninjaStar") {
              ammo = Math.max(ammo, 5);
            }
          }
          if (this.weapon && this.weapon.type === "ninjaStar" && p.type === "ninjaStar") {
            const maxStar = this.perk === "ninja" ? 5 : WEAPONS.ninjaStar.ammo;
            this.weapon.ammo = Math.min(maxStar, this.weapon.ammo + ammo);
            if (p._p2body && room && room.physicsWorld) {
              room.physicsWorld.removeBody(p._p2body);
            }
            pickups[i] = pickups[pickups.length - 1];
            pickups.pop();
            if (room) room.io.to(room.id).emit("sfx", { type: "pickup_ninjaStar", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            break;
          }
          if (!this.weapon) {
            this.weapon = { type: p.type, ammo };
            this.lastFireTime = 0;
            this.pickupDelay = (typeof now !== "undefined" ? now : Date.now()) + (({
              awp: 700, shotgun: 640, lever: 620, rocket: 620, ak47: 600, m4: 600, hammer: 600,
              sks: 580, bow: 580, harpoon: 580, pistol: 560, revolver: 560, smg_m45: 560, smg_ppsh: 560, silenced: 540
            })[p.type] || 460);
            if (this.input && this.input.throw) this._throwReleased = false;
            if (onEvent) onEvent("collect", p.type);
            if (p._p2body && room && room.physicsWorld) {
              room.physicsWorld.removeBody(p._p2body);
            }
            pickups[i] = pickups[pickups.length - 1];
            pickups.pop();
            if (room) {
              room.io.to(room.id).emit("sfx", { type: "pickup_" + p.type, x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
              room.io.to(room.id).emit("vfx", { type: "pickup_fly", x: p.x + 20, y: p.y + 12.5, wType: p.type, targetId: this.id, angle: p.angle || 0 });
            }
            break;
          }
        }
      }
    }
    this._updateHarpoon(fighters, currentStage, room, now);
    this._checkHammerIceCollision(fighters, currentStage, room, now);
    this.checkHazards(hazards, currentStage, room);
  }
  checkHazards(hazards, currentStage, room) {
    const deathY = currentStage.height ? currentStage.height + 100 : FLOOR_Y + 500;
    if (this.y > deathY || this.health <= 0) {
      if (!this.isDead) {
        this.deaths++;
        this.health = 0;
        this.isDead = true;
        if (this.y <= deathY) this.dropWeaponOnDeath(room);
        clearSpecialWeaponStates(this);
        if (room) room.io.to(room.id).emit("sfx", { type: "bodysplat", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      }
    }
    if (hazards && !this.isDead) {
      if (currentStage.hazard === "lava" && this.y + this.h > hazards.lavaY) {
        this.health = 0;
        if (room) room.io.to(room.id).emit("sfx", { type: "explode", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      }
      if (currentStage.hazard === "poison_rise" && hazards.poisonY !== void 0 && this.y + this.h > hazards.poisonY) {
        this.health = Math.max(0, this.health - 0.48);
        this.trapPoison = Math.max(this.trapPoison || 0, 15);
        if (!this._inToxic) {
          this._inToxic = true;
          if (room) room.io.to(room.id).emit("sfx", { type: "toxic_splash", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        }
      } else {
        this._inToxic = false;
      }
      if (currentStage.hazard === "saws") {
        if (this.x < hazards.wallL + 26 || this.x + this.w > hazards.wallR - 26) {
          this.health = 0;
          if (room) room.io.to(room.id).emit("sfx", { type: "punch", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        }
      }
      if (currentStage.spikes) {
        for (const s of currentStage.spikes) {
          const dir = s.dir || 0;
          const w = s.w || 40;
          const h = s.h || 20;
          let minX, maxX, minY, maxY;
          if (dir === 90) {
            minX = s.x;
            maxX = s.x + h;
            minY = s.y - w / 2;
            maxY = s.y + w / 2;
          } else if (dir === 180) {
            minX = s.x - w / 2;
            maxX = s.x + w / 2;
            minY = s.y;
            maxY = s.y + h;
          } else if (dir === 270) {
            minX = s.x - h;
            maxX = s.x;
            minY = s.y - w / 2;
            maxY = s.y + w / 2;
          } else {
            minX = s.x - w / 2;
            maxX = s.x + w / 2;
            minY = s.y - h;
            maxY = s.y;
          }
          if (this.x < maxX && this.x + this.w > minX && this.y + this.h > minY && this.y < maxY) {
            this.health = 0;
            if (room) room.io.to(room.id).emit("sfx", { type: "punch", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            break;
          }
        }
      }
    }
  }
  _movePullStep(tx, ty, speed, stage, room) {
    const fw = this.w || 32;
    const fh = this.h || 50;
    const cx = this.x + fw * 0.5;
    const cy = this.y + fh * 0.5;
    const dx = tx - cx;
    const dy = ty - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return true;
    const stepLen = Math.min(speed, dist);
    const subSteps = Math.max(1, Math.ceil(stepLen / 6));
    const sx = dx / dist * (stepLen / subSteps);
    const sy = dy / dist * (stepLen / subSteps);
    const plats = stage && stage.platforms ? stage.platforms : [];
    const ice = stage && stage._iceTerrain && stage._iceTerrain.hasIce ? stage._iceTerrain : null;
    const isBlocked = (nx, ny) => {
      if (ice && ice.overlapsRect(nx + 2, ny + 4, fw - 4, fh - 8)) return true;
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        if (!p || p._broken || p._hidden || p.type === "thin" || p.type === "bounce" || p.type === "bumper") continue;
        if (ice && (p.type === "glass" || p.breakable)) continue;
        if (nx + fw > p.x && nx < p.x + (p.w || 50) && ny + fh > p.y && ny < p.y + (p.h || 10)) {
          return true;
        }
      }
      return false;
    };
    let movedAny = false;
    for (let s = 0; s < subSteps; s++) {
      let stepMoved = false;
      if (Math.abs(sx) > 0.001 && !isBlocked(this.x + sx, this.y)) {
        this.x += sx;
        stepMoved = true;
      }
      if (Math.abs(sy) > 0.001 && !isBlocked(this.x, this.y + sy)) {
        this.y += sy;
        stepMoved = true;
      }
      if (stepMoved) movedAny = true;
      else break;
    }
    if (!movedAny) {
      this.dx = 0;
      this.dy = 0;
      return true;
    }
    this.dx = dx / dist * stepLen;
    this.dy = dy / dist * stepLen;
    this.grounded = false;
    return dist <= speed + 18;
  }
  _updateHarpoon(fighters, currentStage, room, now) {
    const h = this._harpoon;
    if (!h) return;
    if (!this.weapon || this.weapon.type !== "harpoon") {
      this._harpoon = null;
      return;
    }
    if (h.phase === "missed") {
      const fcx = this.x + (this.w || 32) * 0.5 + Math.cos(this.angle || 0) * 34;
      const fcy = this.y + (this.h || 50) * 0.5 + Math.sin(this.angle || 0) * 34;
      if (h.reelMs > 0) {
        if (h.reelStartX === void 0) {
          h.reelStartX = h.x;
          h.reelStartY = h.y;
        }
        const rp = Math.min(1, h.reelMs / (WEAPONS.harpoon.reelMs || 1200));
        h.x = h.reelStartX + (fcx - h.reelStartX) * rp;
        h.y = h.reelStartY + (fcy - h.reelStartY) * rp;
      } else {
        h.reelStartX = void 0;
        h.reelStartY = void 0;
        h.vy = Math.min(16, (h.vy || 0) + 0.65);
        const ny = (h.y || fcy) + h.vy;
        let landed = false;
        const plats = currentStage && currentStage.platforms ? currentStage.platforms : [];
        const ice = currentStage && currentStage._iceTerrain && currentStage._iceTerrain.hasIce ? currentStage._iceTerrain : null;
        if (ice && ice.overlapsRect(h.x - 4, ny - 4, 8, 8)) landed = true;
        if (!landed) {
          for (let i = 0; i < plats.length; i++) {
            const p = plats[i];
            if (!p || p._broken || p._hidden || p.type === "cloud") continue;
            if (ice && !p._iceStaffBlock && (p.type === "glass" || p.breakable)) continue;
            if (h.x >= p.x && h.x <= p.x + (p.w || 50) && ny >= p.y && ny <= p.y + (p.h || 10)) {
              h.y = p.y - 3;
              h.vy = 0;
              landed = true;
              break;
            }
          }
        }
        if (!landed) {
          const maxY = (room && room.worldH ? room.worldH : 800) - 8;
          if (ny >= maxY) {
            h.y = maxY;
            h.vy = 0;
          } else {
            h.y = ny;
          }
        }
      }
      return;
    }
    if (h.phase === "latched_wall") {
      const ice = currentStage && currentStage._iceTerrain && currentStage._iceTerrain.hasIce ? currentStage._iceTerrain : null;
      const iceGone = h.onIce && (!ice || !ice.overlapsRect(h.x - 10, h.y - 10, 20, 20));
      const boxGone = h.boxRef && (h.boxRef.broken || h.boxRef.hp <= 0);
      if ((h.platRef && h.platRef._broken) || iceGone || boxGone || Date.now() >= h.expiresAt) {
        if (room && room.io) {
          const sx = Math.round(this.x + (this.w || 32) * 0.5 + Math.cos(this.angle || 0) * 34);
          const sy = Math.round(this.y + (this.h || 50) * 0.5 + Math.sin(this.angle || 0) * 34);
          const ex = Math.round(h.x || sx);
          const ey = Math.round(h.y || sy);
          room.io.to(room.id).emit("vfx", { type: "harpoon_snap", x1: sx, y1: sy, x2: ex, y2: ey });
          room.io.to(room.id).emit("sfx", { type: "harpoon_snap", x: ex, y: ey });
        }
        if (this.weapon && this.weapon.type === "harpoon") {
          this.weapon.ammo = 0;
        }
        this._harpoon = null;
        return;
      }
      if (h.boxRef) {
        h.x = h.boxRef.x + (h.boxRef.w || 40) * 0.5;
        h.y = h.boxRef.y + (h.boxRef.h || 40) * 0.5;
      } else if (h.platRef && h.localX !== void 0) {
        const p = h.platRef;
        const pcx = p.x + (p.w || 50) * 0.5;
        const pcy = p.y + (p.h || 10) * 0.5;
        const th = p.type === "rotating" ? (p._rotAngle || 0) : 0;
        const cs = Math.cos(th), sn = Math.sin(th);
        h.x = pcx + h.localX * cs - h.localY * sn;
        h.y = pcy + h.localX * sn + h.localY * cs;
      }
    } else if (h.phase === "latched_fighter") {
      const tgt = fighters ? fighters.find((f) => f.id === h.targetId) : null;
      if (!tgt || tgt.isDead || tgt.isSpectator || Date.now() >= h.expiresAt) {
        const snappedUnused = !!(tgt && !tgt.isDead && !tgt.isSpectator && Date.now() >= h.expiresAt);
        if (room && room.io) {
          const sx = Math.round(this.x + (this.w || 32) * 0.5 + Math.cos(this.angle || 0) * 34);
          const sy = Math.round(this.y + (this.h || 50) * 0.5 + Math.sin(this.angle || 0) * 34);
          const ex = Math.round(tgt ? tgt.x + (tgt.w || 32) * 0.5 : (h.x || sx));
          const ey = Math.round(tgt ? tgt.y + (tgt.h || 50) * 0.5 : (h.y || sy));
          room.io.to(room.id).emit("vfx", { type: "harpoon_snap", x1: sx, y1: sy, x2: ex, y2: ey });
          room.io.to(room.id).emit("sfx", { type: "harpoon_snap", x: ex, y: ey });
        }
        if (snappedUnused && this.weapon && this.weapon.type === "harpoon") {
          this.weapon.ammo = 0;
        }
        this._harpoon = null;
        return;
      }
      h.x = tgt.x + (tgt.w || 32) * 0.5;
      h.y = tgt.y + (tgt.h || 50) * 0.5;
    } else if (h.phase === "pulling") {
      const doneTime = now >= h.pullEnd;
      if (h.kind === "wall") {
        if (h.platRef && h.platRef._broken) {
          this._isHarpoonPulled = false;
          this._harpoon = null;
          this._forcePosSeq = (this._forcePosSeq || 0) + 1;
          return;
        }
        if (h.platRef && h.localX !== void 0) {
          const p = h.platRef;
          const pcx = p.x + (p.w || 50) * 0.5;
          const pcy = p.y + (p.h || 10) * 0.5;
          const th = p.type === "rotating" ? (p._rotAngle || 0) : 0;
          const cs = Math.cos(th), sn = Math.sin(th);
          h.x = pcx + h.localX * cs - h.localY * sn;
          h.y = pcy + h.localX * sn + h.localY * cs;
          h.destX = h.x;
          h.destY = h.y;
        }
        this._isHarpoonPulled = true;
        const reached = this._movePullStep(h.destX, h.destY, 15, currentStage, room);
        if (reached || doneTime) {
          this._isHarpoonPulled = false;
          this.dx *= 0.25;
          this.dy = Math.min(this.dy * 0.2, -2.5);
          this._lowGravUntil = now + 300;
          this._harpoon = null;
          this._forcePosSeq = (this._forcePosSeq || 0) + 1;
        }
      } else if (h.kind === "box") {
        const b = h.boxRef;
        if (!b || b.broken || b.hp <= 0) {
          this._isHarpoonPulled = false;
          this._harpoon = null;
          this._forcePosSeq = (this._forcePosSeq || 0) + 1;
          return;
        }
        this._isHarpoonPulled = true;
        const r1 = this._movePullStep(h.midX, h.midY, 13, currentStage, room);
        const bw = b.w || 40, bh = b.h || 40;
        const bcx = b.x + bw * 0.5, bcy = b.y + bh * 0.5;
        const bdx = h.midX - bcx, bdy = h.midY - bcy;
        const bDist = Math.hypot(bdx, bdy);
        let r2 = bDist <= 18;
        if (!r2 && bDist > 0.01) {
          const bStep = Math.min(7.5, bDist);
          b.x += bdx / bDist * bStep;
          b.y += bdy / bDist * bStep;
          b.dx = bdx / bDist * bStep * 0.25;
          b.dy = bdy / bDist * bStep * 0.25;
          if (b._p2body) {
            b._p2body.position[0] = b.x + bw * 0.5;
            b._p2body.position[1] = b.y + bh * 0.5;
            b._p2body.velocity[0] = 0;
            b._p2body.velocity[1] = 0;
          }
        }
        h.x = b.x + bw * 0.5;
        h.y = b.y + bh * 0.5;
        const sep = Math.hypot((this.x + (this.w || 32) * 0.5) - h.x, (this.y + (this.h || 50) * 0.5) - h.y);
        if (sep < 46 || (r1 && r2) || doneTime) {
          this._isHarpoonPulled = false;
          this.dx *= 0.25;
          this.dy *= 0.25;
          this._harpoon = null;
          this._forcePosSeq = (this._forcePosSeq || 0) + 1;
        }
      } else if (h.kind === "fighter") {
        const tgt = fighters ? fighters.find((f) => f.id === h.targetId) : null;
        if (!tgt || tgt.isDead || tgt.isSpectator) {
          this._isHarpoonPulled = false;
          this._harpoon = null;
          this._forcePosSeq = (this._forcePosSeq || 0) + 1;
          return;
        }
        this._isHarpoonPulled = true;
        tgt._isHarpoonPulled = true;
        const r1 = this._movePullStep(h.midX, h.midY, 13, currentStage, room);
        const r2 = tgt._movePullStep(h.midX, h.midY, 13, currentStage, room);
        h.x = tgt.x + (tgt.w || 32) * 0.5;
        h.y = tgt.y + (tgt.h || 50) * 0.5;
        const sep = Math.hypot((this.x + (this.w || 32) * 0.5) - h.x, (this.y + (this.h || 50) * 0.5) - h.y);
        if (sep < 44 || (r1 && r2) || doneTime) {
          this._isHarpoonPulled = false;
          tgt._isHarpoonPulled = false;
          this.dx = 0;
          this.dy = 0;
          tgt.dx = 0;
          tgt.dy = 0;
          const lockMs = WEAPONS.harpoon.meetLockMs || 250;
          this._attackLockUntil = Math.max(this._attackLockUntil || 0, now + lockMs);
          this._attackLockNeedRelease = true;
          tgt._attackLockUntil = Math.max(tgt._attackLockUntil || 0, now + lockMs);
          tgt._attackLockNeedRelease = true;
          this._harpoon = null;
          this._forcePosSeq = (this._forcePosSeq || 0) + 1;
          tgt._forcePosSeq = (tgt._forcePosSeq || 0) + 1;
        }
      }
    }
  }
  _checkHammerIceCollision(fighters, currentStage, room, now) {
    const hl = this._hammerLaunched;
    if (!hl) return;
    if (now > hl.expiresAt || hl.iceBonusUsed) {
      if (now > hl.expiresAt) this._hammerLaunched = null;
      return;
    }
    const spd = Math.hypot(this.dx || 0, this.dy || 0);
    if (spd < 8) return;
    const ice = currentStage && currentStage._iceTerrain && currentStage._iceTerrain.hasIce ? currentStage._iceTerrain : null;
    if (!ice) return;
    const fw = this.w || 32;
    const fh = this.h || 50;
    if (ice.overlapsRect(this.x - 4, this.y - 4, fw + 8, fh + 8)) {
      hl.iceBonusUsed = true;
      if (this.buffAegis) {
        this.buffAegis = false;
        if (room && room.io) {
          room.io.to(room.id).emit("sfx", { type: "aegis_break", x: Math.round(this.x + fw * 0.5), y: Math.round(this.y + fh * 0.5) });
          room.io.to(room.id).emit("vfx", { type: "aegis_break", x: this.x + fw * 0.5, y: this.y + fh * 0.5 });
        }
        return;
      }
      const bonusDmg = WEAPONS.hammer.iceBonusDmg || 10;
      const curHp = this.health || 0;
      const newHp = Math.max(0, curHp - bonusDmg);
      this.health = newHp;
      this._lastDamageTime = now;
      const attacker = fighters ? fighters.find((f) => f.id === hl.ownerId) : null;
      if (curHp > 0 && newHp <= 0 && attacker && room) {
        const isWarmup = (room.modeType === "ffa" || room.modeType === "deathmatch") && room.state === "WAITING_FOR_PLAYERS";
        if (!isWarmup) {
          attacker.kills++;
          if (typeof room.announceKill === "function") {
            room.announceKill(attacker, this, { isHeadshot: false, isMelee: true });
          }
        }
      }
      const cx = Math.round(this.x + fw * 0.5);
      const cy = Math.round(this.y + fh * 0.5);
      const seed = Math.round((cx * 7 + cy * 13) % 997 + 1);
      ice.carveCircle(cx, cy, 32, seed);
      if (room && room.io) {
        room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: cx, y: cy });
        room.io.to(room.id).emit("vfx", { type: "ice_carve", x: cx, y: cy, r: 32, s: seed });
        room.io.to(room.id).emit("vfx", { type: "hit", x: cx, y: cy, dmg: bonusDmg, col: "#7fe9ff", targetId: this.id });
      }
    }
  }
  updateHuman(projectiles, room, now, onEvent) {
    if (this.iceTimer > 0) return;
    this.roomRef = room;
    let _origInput = null;
    if (this.trapConfusion > 0) {
      _origInput = this.input;
      const inv = Object.assign({}, this.input);
      inv.left = this.input.right;
      inv.right = this.input.left;
      inv.up = this.input.down;
      inv.down = this.input.up;
      this.input = inv;
    }
    try {
    if (this.input.emoteStr) {
      this.currentEmote = this.input.emoteStr;
      if (this.currentEmote === "sit") this.emoteTimer = 300;
      else if (this.currentEmote === "bow" || this.currentEmote === "salute" || this.currentEmote === "flex" || this.currentEmote === "gg") this.emoteTimer = 150;
      else this.emoteTimer = 120;
      if (room) room.io.to(room.id).emit("sfx", { type: "emote_" + this.currentEmote, x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      this.input.emoteStr = null;
      if (_origInput) _origInput.emoteStr = null;
    }
    const isMoving = this.input.left || this.input.right || this.input.up || this.input.attack || this.input.dash;
    if (isMoving && this.currentEmote) {
      this.currentEmote = null;
    }
    if (this.currentEmote) {
      this.emoteTimer--;
      if (this.emoteTimer <= 0) this.currentEmote = null;
    }
    if (this.dashTimer <= 0) {
      let spdMult = 1;
      if (this.lastRestingAngle !== void 0) {
        let deg = Math.abs(this.lastRestingAngle * 180 / Math.PI) % 180;
        if (deg > 90) deg = 180 - deg;
        let tan = Math.tan(this.lastRestingAngle);
        let isUphill = false;
        if (this.input.right && tan < -0.05) isUphill = true;
        if (this.input.left && tan > 0.05) isUphill = true;
        if (isUphill) {
          if (deg >= 60) spdMult = 0.2;
          else if (deg >= 45) spdMult = 0.4;
          else if (deg >= 30) spdMult = 0.6;
          else if (deg >= 15) spdMult = 0.8;
        }
      }
      if (this._rotSlope && Math.abs(this._rotSlope) > 0.08) {
        const cosS = Math.abs(Math.cos(this._rotSlope));
        const tanS = Math.tan(this._rotSlope);
        const uphill = this.input.right && tanS < -0.05 || this.input.left && tanS > 0.05;
        spdMult *= Math.max(0.28, cosS) * (uphill ? 0.72 : 1);
      }
      let wepSpdMult = 1;
      if (this.weapon && this.weapon.type === "hammer" && this._hammerCharge > 0) {
        const hk = Math.min(1, this._hammerCharge / (WEAPONS.hammer.chargeTicks || 90));
        wepSpdMult = 1 - 0.45 * hk;
      } else if (this.weapon && this.weapon.type === "harpoon" && this._harpoon && this._harpoon.phase === "missed" && this._harpoon.reelMs > 0) {
        wepSpdMult = 0.7;
      }
      const spd = 2.5 * (this._speedMult || 1) * (this._scavBoost || 1) * spdMult * wepSpdMult;
      if (this._bumperLaunchT > 0) {
        if (this.input.left) {
          this.dx -= spd * 0.22;
          this.facing = -1;
        }
        if (this.input.right) {
          this.dx += spd * 0.22;
          this.facing = 1;
        }
      } else {
        if (this.input.left) {
          this.dx -= spd;
          this.facing = -1;
        }
        if (this.input.right) {
          this.dx += spd;
          this.facing = 1;
        }
        const maxSpd = 8 * (this._speedMult || 1) * (this._scavBoost || 1) * spdMult * wepSpdMult;
        this.dx = Math.max(-maxSpd, Math.min(maxSpd, this.dx));
      }
    }
    const airDashLocked = !!(this._airDashLockUntil && now < this._airDashLockUntil);
    if (!this.input.dash) this.dashReleased = true;
    if (this.input.dash && this.dashReleased && this.dashTimer <= 0 && !airDashLocked && this.dashCooldown <= 0 && !this.onWall && !this.isCrouching) {
      this.dashTimer = 8;
      this.dashReleased = false;
      if (this.buffOverdriveDashes > 0) {
        this.buffOverdriveDashes--;
        this.dashCooldown = this.buffOverdriveDashes > 0 ? 10 : Math.round(300 * (this._dashCdMult || 1));
      } else {
        this.dashCooldown = Math.round(300 * (this._dashCdMult || 1));
      }
      this.currentEmote = null;
      if (room) {
        room.io.to(room.id).emit("sfx", { type: "dash", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        room.io.to(room.id).emit("vfx", { type: "dash", x: this.x, y: this.y, dir: this.dx > 0 ? 1 : -1, w: this.w || 32, h: this.h || 50, col: this.color || "#fff" });
      }
      if (onEvent) onEvent("dash");
    }
    if (!this.input.up) {
      this.upReleased = true;
    }
    if (this.input.up && this.upReleased && !this.isCrouching) {
      if (!this.jumping) {
        this.dy = -15.5 * (this._jumpMult || 1);
        this.jumping = true;
        this.upReleased = false;
        this._jumpCount = 1;
        if (room) room.io.to(room.id).emit("sfx", { type: "jump", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        if (onEvent) onEvent("jump");
      } else if (this.onWall) {
        this.dy = -12;
        this.dx = -this.wallDir * 10;
        this.onWall = false;
        this.upReleased = false;
        if (room) room.io.to(room.id).emit("sfx", { type: "jump", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      } else if (!airDashLocked && this._jumpCount < (this._jumpCount === 0 ? 1 : 2 + (this.extraJumps || 0))) {
        this.dy = -15.5 * 0.8 * (this._jumpMult || 1);
        this.upReleased = false;
        this._jumpCount = this._jumpCount === 0 ? 2 : this._jumpCount + 1;
        if (room) room.io.to(room.id).emit("sfx", { type: "jump_air", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        if (this.roomRef) this.roomRef.io.to(this.roomRef.id).emit("vfx", { type: "puff", x: this.x + 16, y: this.y + this.h });
      }
    }
    if (this.parryTimer > 0) this.parryTimer--;
    if (this.input.mousePos) {
      const sc = this.isJuggernaut ? 1.5 : 1;
      const centerX = this.isJuggernaut ? this.x + 18 : this.x + 12;
      const centerY = (this.isJuggernaut ? this.y + 38 : this.y + 25) - (this.isCrouching ? (this.isJuggernaut ? 28 : 20) : 0);
      const rawAng = Math.atan2(this.input.mousePos.y - centerY, this.input.mousePos.x - centerX);
      const facingLeft = Math.abs(rawAng) > Math.PI / 2;
      const weaponY = (this.isCrouching ? 8 : -2) * sc * (facingLeft ? -1 : 1);
      const adjustedCenterX = centerX - Math.sin(rawAng) * weaponY;
      const adjustedCenterY = centerY + Math.cos(rawAng) * weaponY;
      this.angle = Math.atan2(this.input.mousePos.y - adjustedCenterY, this.input.mousePos.x - adjustedCenterX);
    }
    const attackPressed = !!(this.input.attack && !this._prevAttack);
    if (!this.input.attack) {
      this._harpoonNeedRelease = false;
      this._lightningNeedRelease = false;
      if (!this._attackLockUntil || now >= this._attackLockUntil) {
        this._attackLockNeedRelease = false;
      }
    }
    const attackLocked = !!(this._attackLockUntil && now < this._attackLockUntil) || !!this._attackLockNeedRelease;
    if (this.weapon && this.weapon.type === "bow") {
      if (this.input.attack && !attackLocked) {
        if (now - this.lastFireTime >= 500) {
          if (!this._bowCharge && room) room.io.to(room.id).emit("sfx", { type: "bow_cast", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          this._bowCharge = (this._bowCharge || 0) + 1;
        }
      } else if (this._bowCharge > 0) {
        this.fire(projectiles, room, now);
        this._prevAttack = !!this.input.attack;
        return;
      }
    }
    if (!this.input.throw) {
      this._throwReleased = true;
    }
    const canThrowNow = this.input.throw && this._throwReleased !== false && now >= (this.pickupDelay || 0);
    const isThrownConsumable = !!(this.weapon && this.weapon.type === "javelin");
    if (canThrowNow && this.weapon && !isThrownConsumable) {
      this.throwWeapon(room, false, now);
      this.input.throw = false;
      this._throwReleased = false;
      this._prevAttack = !!this.input.attack;
      return;
    }
    if (this.weapon && this.weapon.type === "harpoon") {
      if (!attackLocked && now >= (this.pickupDelay || 0)) {
        const h = this._harpoon;
        if (!h && this.weapon.ammo > 0 && attackPressed && !this._harpoonNeedRelease) {
          this._fireHarpoonShot(projectiles, room, now);
        } else if (h && (h.phase === "latched_wall" || h.phase === "latched_fighter") && attackPressed && !this._harpoonNeedRelease) {
          this._startHarpoonPull(room, now);
        } else if (h && h.phase === "missed") {
          if (this.input.attack && !this._harpoonNeedRelease) {
            h.reelMs = (h.reelMs || 0) + 16.67;
            if (h.reelMs >= (WEAPONS.harpoon.reelMs || 1200)) {
              this.weapon.ammo = WEAPONS.harpoon.ammo || 999;
              this._harpoon = null;
              this._harpoonNeedRelease = true;
              if (room && room.io) room.io.to(room.id).emit("sfx", { type: "pickup_harpoon", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            }
          } else {
            h.reelMs = 0;
          }
        }
      }
      this._prevAttack = !!this.input.attack;
      return;
    }
    if (this.weapon && this.weapon.type === "hammer") {
      const canUseHammer = !attackLocked && now >= (this.pickupDelay || 0) && now >= (this._hammerMissLockUntil || 0) && now - this.lastFireTime >= WEAPONS.hammer.fireRate;
      if (this.input.attack && canUseHammer) {
        const maxHCharge = WEAPONS.hammer.chargeTicks || 90;
        const prevHCharge = this._hammerCharge || 0;
        this._hammerCharge = Math.min(maxHCharge, prevHCharge + 1);
        if (prevHCharge < maxHCharge && this._hammerCharge >= maxHCharge && room && room.io) {
          room.io.to(room.id).emit("sfx", { type: "hammer_full", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        }
      } else if ((this._hammerCharge || 0) > 0) {
        const k = Math.min(1, this._hammerCharge / (WEAPONS.hammer.chargeTicks || 90));
        this._hammerCharge = 0;
        if (!attackLocked) this._fireHammerSwing(k, room, now, onEvent);
      }
      this._prevAttack = !!this.input.attack;
      return;
    }
    if (this.weapon && this.weapon.type === "lightning_staff") {
      this._lightningCharge = 0;
      const canUseStaff = !attackLocked && this.weapon.ammo > 0 && now >= (this.pickupDelay || 0) && now - this.lastFireTime >= WEAPONS.lightning_staff.fireRate;
      if (this.input.attack && canUseStaff) {
        this._fireLightningStaff(room, now);
      }
      this._prevAttack = !!this.input.attack;
      return;
    }
    if (this.weapon && this.weapon.type === "laser") {
      const lw = WEAPONS.laser;
      const chargeT = lw.chargeTicks || 12;
      const beamT = lw.beamTicks || 60;
      const tickEvery = lw.tickEvery || 6;
      const canStart = !attackLocked && this.weapon.ammo > 0 && now >= (this.pickupDelay || 0) && now - this.lastFireTime >= lw.fireRate;
      if (this._laserState && this._laserState.phase === "firing") {
        const ls = this._laserState;
        ls.ticksLeft--;
        // Slightly heavy Kamehameha tracking toward current aim angle
        let diff = Math.atan2(Math.sin((this.angle || 0) - ls.angle), Math.cos((this.angle || 0) - ls.angle));
        const maxStep = 0.008;
        ls.angle += Math.abs(diff) <= maxStep ? diff : Math.sign(diff) * maxStep;
        // Apply light recoil push while firing
        applyFighterKnockback(this, -Math.cos(ls.angle) * 0.28, -Math.sin(ls.angle) * 0.28, room, true);
        // Wall/crate-piercing line-segment hit check (dmg every tickEvery ticks)
        const scale = this.isJuggernaut ? 1.5 : 1;
        const lFacingLeft = Math.abs(ls.angle) > Math.PI / 2;
        const lWeaponY = (this.isCrouching ? 8 : -2) * scale * (lFacingLeft ? -1 : 1);
        const lCos = Math.cos(ls.angle), lSin = Math.sin(ls.angle);
        const ox = (this.isJuggernaut ? this.x + 18 : this.x + 12) - lSin * lWeaponY;
        const oy = ((this.isJuggernaut ? this.y + 38 : this.y + 25) - (this.isCrouching ? (this.isJuggernaut ? 28 : 20) : 0)) + lCos * lWeaponY;
        const range = lw.range || 2000;
        const ex = ox + Math.cos(ls.angle) * range;
        const ey = oy + Math.sin(ls.angle) * range;
        const kRem = Math.max(0.18, ls.ticksLeft / beamT);
        const halfW = ((lw.beamWidth || 34) * 0.5) * (0.45 + 0.55 * Math.min(1, kRem * 1.4));
        const dx = ex - ox, dy = ey - oy;
        const lenSq = dx * dx + dy * dy || 1;
        const dmg = this.isJuggernaut ? lw.dmg * 2 : lw.dmg;
        const distToSeg = (px, py) => {
          const t = Math.max(0, Math.min(1, ((px - ox) * dx + (py - oy) * dy) / lenSq));
          return Math.hypot(px - (ox + t * dx), py - (oy + t * dy));
        };
        if (room && room.fighters) {
          for (let i = 0; i < room.fighters.length; i++) {
            const tgt = room.fighters[i];
            if (!tgt || tgt === this || tgt.isDead || tgt.isSpectator) continue;
            if (room.modeType === "team" && this.team && tgt.team && this.team === tgt.team) continue;
            if (room.isJuggernautRound && !this.isJuggernaut && !tgt.isJuggernaut) continue;
            const lastHit = ls.hitAt.get(tgt.id) || 0;
            if (ls.elapsed - lastHit < tickEvery) continue;
            const hb = getFighterHurtbox(tgt.x, tgt.y, !!tgt.isCrouching, !!tgt.isJuggernaut);
            const tcx = hb.x + hb.w * 0.5;
            const tcy = hb.y + hb.h * 0.5;
            if (distToSeg(tcx, tcy) <= halfW + hb.w * 0.55) {
              ls.hitAt.set(tgt.id, ls.elapsed);
              const applied = tgt.buffAegis > 0 ? Math.max(1, Math.round(dmg * 0.5)) : dmg;
              tgt.health = Math.max(0, (tgt.health || 0) - applied);
              if (onEvent && this.id) onEvent("dmg", Math.round(applied), this.id);
              if (tgt.health <= 0) {
                tgt.isDead = true;
                tgt.lastAttacker = this;
                tgt.dropWeaponOnDeath(room);
                clearSpecialWeaponStates(tgt);
                if (onEvent && this.id) onEvent("kill", 1, this.id);
                if (this.perk === "vampire") {
                  this.health = Math.min(this.maxHealth || 100, (this.health || 0) + 15);
                }
                if (room.io) room.io.to(room.id).emit("sfx", { type: "death", x: Math.round(tcx), y: Math.round(tcy) });
              } else {
                applyFighterKnockback(tgt, Math.cos(ls.angle) * 2.1, Math.sin(ls.angle) * 1.4, room, true);
              }
            }
          }
        }
        if (room && room.boxes) {
          for (let i = 0; i < room.boxes.length; i++) {
            const b = room.boxes[i];
            if (!b || b.dead || b.hp <= 0) continue;
            const bKey = "box_" + (b.id || i);
            const lastHit = ls.hitAt.get(bKey) || 0;
            if (ls.elapsed - lastHit < tickEvery) continue;
            const bcx = b.x + (b.w || 40) * 0.5;
            const bcy = b.y + (b.h || 40) * 0.5;
            if (distToSeg(bcx, bcy) <= halfW + Math.max(b.w || 40, b.h || 40) * 0.45) {
              ls.hitAt.set(bKey, ls.elapsed);
              if (typeof b.takeDamage === "function") b.takeDamage(dmg * 1.5, room, this);
              else b.hp = Math.max(0, b.hp - dmg * 1.5);
            }
          }
        }
        if (room && room.currentStage && ls.elapsed % tickEvery === 0) {
          const stg = room.currentStage;
          const swW = room.worldW || stg.width || WORLD_W;
          const swH = room.worldH || stg.height || 900;
          if (stg._iceTerrain && stg._iceTerrain.hasIce) {
            const ice = stg._iceTerrain;
            const carveR = Math.max(20, Math.round(halfW * 1.2));
            let carvedAny = false;
            for (let d = 24; d <= range; d += 30) {
              const px = ox + lCos * d;
              const py = oy + lSin * d;
              if (px < -40 || px > swW + 40 || py < -40 || py > swH + 40) break;
              if (!ice.overlapsRect(px - carveR, py - carveR, carveR * 2, carveR * 2)) continue;
              const seed = Math.round((px * 11 + py * 17) % 997 + 1);
              if (ice.carveCircle(px, py, carveR, seed)) {
                carvedAny = true;
                if (room.io) room.io.to(room.id).emit("vfx", { type: "ice_carve", x: Math.round(px), y: Math.round(py), r: carveR, s: seed });
              }
            }
            if (carvedAny && room.io) {
              room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: Math.round(ox), y: Math.round(oy) });
            }
          }
          if (Array.isArray(stg.platforms)) {
            const snapPlats = stg.platforms.slice();
            for (const gp of snapPlats) {
              if (!gp || gp._broken || gp._hidden) continue;
              if (gp.type !== "glass" && !gp.breakable && !gp._iceStaffBlock) continue;
              const gcx = gp.x + (gp.w || 0) * 0.5;
              const gcy = gp.y + (gp.h || 20) * 0.5;
              const t = Math.max(0, Math.min(1, ((gcx - ox) * dx + (gcy - oy) * dy) / lenSq));
              const hx = ox + t * dx;
              const hy = oy + t * dy;
              const clX = Math.max(gp.x, Math.min(gp.x + (gp.w || 0), hx));
              const clY = Math.max(gp.y, Math.min(gp.y + (gp.h || 20), hy));
              if (Math.hypot(hx - clX, hy - clY) <= halfW + 12) {
                carveGlassPlatform(stg.platforms, gp, clX, clY, Math.round(halfW * 2.5), dmg * 2, room);
              }
            }
          }
        }
        ls.elapsed++;
        if (ls.ticksLeft <= 0) {
          this._laserState = null;
          this.lastFireTime = now;
          if (this.weapon && this.weapon.type === "laser") {
            this.weapon.ammo = Math.max(0, (this.weapon.ammo || 0) - 1);
            if (this.weapon.ammo <= 0) this.weapon = null;
          }
        }
      } else if (this.input.attack && canStart) {
        if (!this._laserState) {
          this._laserState = { phase: "charging", ticksLeft: chargeT, angle: this.angle || 0, elapsed: 0, hitAt: new Map() };
        } else {
          this._laserState.angle = this.angle || 0;
          this._laserState.ticksLeft--;
          if (this._laserState.ticksLeft <= 0) {
            this._laserState = { phase: "firing", ticksLeft: beamT, angle: this.angle || 0, elapsed: 0, hitAt: new Map() };
            this.lastFireTime = now;
            if (room && room.io) room.io.to(room.id).emit("sfx", { type: "laser", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          }
        }
      } else if (this._laserState && this._laserState.phase === "charging") {
        this._laserState = null;
      }
      this._prevAttack = !!this.input.attack;
      return;
    } else if (this._laserState) {
      this._laserState = null;
    }
    if (!attackLocked && (this.input.attack || canThrowNow && this.throwCooldown <= 0 && (!this.weapon || isThrownConsumable)) && !(this.weapon && this.weapon.type === "bow")) {
      this.fire(projectiles, room, now, onEvent);
      if (canThrowNow && isThrownConsumable) {
        this._throwReleased = false;
      }
    }
    this._prevAttack = !!this.input.attack;
    } finally {
      if (_origInput) this.input = _origInput;
    }
  }
  _clampMuzzleDist(room, ox, oy, cos, sin, maxDist) {
    const stage = room && room.currentStage;
    if (!stage) return maxDist;
    const plats = stage.platforms || [];
    const ice = stage._iceTerrain && stage._iceTerrain.hasIce ? stage._iceTerrain : null;
    for (let d = 8; d <= maxDist; d += 4) {
      const px = ox + cos * d;
      const py = oy + sin * d;
      if (ice && ice.isSolid(px, py)) return Math.max(8, d - 3);
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        if (!p || p._broken || p._hidden || p.type === "bumper" || p.type === "cloud") continue;
        if (ice && (p.type === "glass" || p.breakable)) continue;
        const pw = p.w || 50, ph = p.h || 10;
        if (p.type === "rotating" && p._rotAngle) {
          const rx = px - (p.x + pw * 0.5), ry = py - (p.y + ph * 0.5);
          const rc = Math.cos(-p._rotAngle), rs = Math.sin(-p._rotAngle);
          if (Math.abs(rx * rc - ry * rs) <= pw * 0.5 && Math.abs(rx * rs + ry * rc) <= ph * 0.5) return Math.max(8, d - 3);
        } else if (px >= p.x && px <= p.x + pw && py >= p.y && py <= p.y + ph) {
          return Math.max(8, d - 3);
        }
      }
      if (room && room.boxes) {
        for (let i = 0; i < room.boxes.length; i++) {
          const b = room.boxes[i];
          if (!b || b.dead || b.hp <= 0) continue;
          const bw = b.w || 40, bh = b.h || 40;
          if (px >= b.x && px <= b.x + bw && py >= b.y && py <= b.y + bh) {
            return Math.max(8, d - 3);
          }
        }
      }
    }
    return maxDist;
  }
  _fireHarpoonShot(projectiles, room, now) {
    const w = WEAPONS.harpoon;
    const centerX = this.isJuggernaut ? this.x + 18 : this.x + 12;
    const centerY = (this.isJuggernaut ? this.y + 38 : this.y + 25) - (this.isCrouching ? (this.isJuggernaut ? 28 : 20) : 0);
    const scale = this.isJuggernaut ? 1.5 : 1;
    const facingLeft = Math.abs(this.angle || 0) > Math.PI / 2;
    const weaponY = (this.isCrouching ? 8 : -2) * scale * (facingLeft ? -1 : 1);
    const cos = Math.cos(this.angle), sin = Math.sin(this.angle);
    const ox = centerX - sin * weaponY;
    const oy = centerY + cos * weaponY;
    const dist = this._clampMuzzleDist(room, ox, oy, cos, sin, 54 * scale);
    const sx = ox + cos * dist;
    const sy = oy + sin * dist;
    this.lastFireTime = now;
    if (!w.infiniteAmmo) this.weapon.ammo = 0;
    this._harpoonNeedRelease = true;
    const proj = new Projectile(this, {
      x: sx - 8,
      y: sy - 5,
      startX: sx - 8,
      startY: sy - 5,
      maxDist: w.range || 450,
      dx: Math.cos(this.angle) * w.speed,
      dy: Math.sin(this.angle) * w.speed,
      dmg: this.isJuggernaut ? w.dmg * 2 : w.dmg,
      col: w.color,
      type: "harpoon_hook",
      w: 16,
      h: 10,
      life: 45,
      angle: this.angle,
      grav: w.grav
    });
    projectiles.push(proj);
    this._harpoon = { phase: "flying", projId: proj.id, x: sx, y: sy, reelMs: 0 };
    if (room && room.io) room.io.to(room.id).emit("sfx", { type: "harpoon_fire", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
  }
  _startHarpoonPull(room, now) {
    const h = this._harpoon;
    if (!h) return;
    const maxMs = WEAPONS.harpoon.pullMaxMs || 800;
    this._harpoonNeedRelease = true;
    if (h.phase === "latched_wall") {
      if (h.boxRef && !h.boxRef.broken && h.boxRef.hp > 0) {
        const ocx = this.x + (this.w || 32) * 0.5;
        const ocy = this.y + (this.h || 50) * 0.5;
        const bcx = h.boxRef.x + (h.boxRef.w || 40) * 0.5;
        const bcy = h.boxRef.y + (h.boxRef.h || 40) * 0.5;
        this._harpoon = {
          phase: "pulling",
          kind: "box",
          boxRef: h.boxRef,
          x: bcx,
          y: bcy,
          midX: (ocx + bcx) * 0.5,
          midY: (ocy + bcy) * 0.5,
          pullEnd: now + maxMs
        };
      } else {
        this._harpoon = {
          phase: "pulling",
          kind: "wall",
          x: h.x,
          y: h.y,
          destX: h.x,
          destY: h.y,
          platRef: h.platRef,
          localX: h.localX,
          localY: h.localY,
          pullEnd: now + maxMs
        };
      }
      if (room && room.io) room.io.to(room.id).emit("sfx", { type: "harpoon_pull", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
    } else if (h.phase === "latched_fighter") {
      const tgt = room && room.fighters ? room.fighters.find((f) => f.id === h.targetId) : null;
      if (!tgt || tgt.isDead || tgt.isSpectator) {
        this._harpoon = null;
        return;
      }
      const ocx = this.x + (this.w || 32) * 0.5;
      const ocy = this.y + (this.h || 50) * 0.5;
      const tcx = tgt.x + (tgt.w || 32) * 0.5;
      const tcy = tgt.y + (tgt.h || 50) * 0.5;
      this._harpoon = {
        phase: "pulling",
        kind: "fighter",
        targetId: tgt.id,
        x: tcx,
        y: tcy,
        midX: (ocx + tcx) * 0.5,
        midY: (ocy + tcy) * 0.5,
        pullEnd: now + maxMs
      };
      if (room && room.io) room.io.to(room.id).emit("sfx", { type: "harpoon_pull", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
    }
  }
  _fireHammerSwing(k, room, now, onEvent) {
    const w = WEAPONS.hammer;
    this.lastFireTime = now;
    this.anim = k >= 0.35 ? "hammer_heavy" : "hammer_swing";
    this.animT = k >= 0.35 ? 20 : 14;
    const baseDmg = Math.round(w.dmg + (w.maxDmg - w.dmg) * k);
    const dmg = this.isJuggernaut ? baseDmg * 2 : baseDmg;
    const centerX = this.isJuggernaut ? this.x + 18 : this.x + 16;
    const centerY = (this.isJuggernaut ? this.y + 42 : this.y + 25) - (this.isCrouching ? 20 : 0);
    const dir = Math.cos(this.angle) >= 0 ? 1 : -1;
    const reach = (this.isJuggernaut ? 132 : 96);
    let hitAny = false;
    if (room && room.io) {
      room.io.to(room.id).emit("sfx", { type: k >= 0.75 ? "hammer_heavy" : "hammer_swing", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      room.io.to(room.id).emit("vfx", { type: "hammer_swing", x: Math.round(centerX), y: Math.round(centerY), angle: dir >= 0 ? 0 : Math.PI, k: +k.toFixed(2), dir });
    }
    const isSpleef = room && room.currentStage && room.currentStage.mutator === "spleef";
    const isWarmup = room && (room.modeType === "ffa" || room.modeType === "deathmatch") && room.state === "WAITING_FOR_PLAYERS";
    const sc = this.isJuggernaut ? 1.35 : 1;
    let localAim = dir >= 0 ? (this.angle || 0) : Math.PI - (this.angle || 0);
    localAim = Math.max(-1.05, Math.min(1.05, Math.atan2(Math.sin(localAim), Math.cos(localAim)) * 0.80));
    const startA = (k >= 0.35 ? -1.75 : -1.55) + localAim;
    const endA = (k >= 0.35 ? 0.44 : 0.34) + localAim;
    const wallR = 14 * sc;
    const hitR = 26 * sc;
    const arcSteps = 12;
    const hitFighters = new Set();
    const hitBoxes = new Set();
    const hitGlass = new Set();
    let hitSoundPlayed = false;
    let wallHitPt = null;
    const hRewindMs = !this.isCPU && (this._rttMs || 0) >= 18 ? Math.min(150, Math.round(this._rttMs * 0.5 + 40)) : 0;
    const hNowRew = hRewindMs > 0 ? performance.now() - hRewindMs : 0;
    const plats = room && room.currentStage && room.currentStage.platforms ? room.currentStage.platforms : null;

    // Step along the actual aimed hammer arc and STOP immediately if the hammer head hits a solid wall/platform!
    for (let s = 0; s <= arcSteps; s++) {
      const frac = s / arcSteps;
      const a = startA + (endA - startA) * frac;
      const hxOff = (4 + 9 * frac) + Math.cos(a) * 51;
      const hyOff = (-10 + 14 * frac) + Math.sin(a) * 51;
      const headX = centerX + dir * hxOff * sc;
      const headY = centerY + hyOff * sc;

      // 1. Check breakable glass first (shatters through) and solid walls/platforms (stops the swing!)
      if (plats) {
        let bestWallDistSq = Infinity;
        for (const p of plats) {
          if (!p || p._broken || p._hidden || p.isGhost || p.type === "lava" || p.type === "water" || p.type === "bounce") continue;
          const pw = p.w || 50;
          const ph = p.h || 20;
          const cx = Math.max(p.x, Math.min(headX, p.x + pw));
          const cy = Math.max(p.y, Math.min(headY, p.y + ph));
          const dSq = (cx - headX) * (cx - headX) + (cy - headY) * (cy - headY);
          if (p.breakable || p.type === "glass") {
            if (!hitGlass.has(p) && dSq <= hitR * hitR) {
              hitGlass.add(p);
              hitAny = true;
              hitSoundPlayed = true;
              carveGlassPlatform(plats, p, headX, headY, 78, Math.max(38, dmg), room);
            }
          } else if (dSq <= wallR * wallR && dSq < bestWallDistSq) {
            bestWallDistSq = dSq;
            wallHitPt = { x: Math.round(cx), y: Math.round(cy) };
          }
        }
      }

      // 2. Fighters hit at this point along the arc
      if (room && room.fighters) {
        for (const f of room.fighters) {
          if (f === this || f.isDead || f.isSpectator || hitFighters.has(f)) continue;
          if (room.modeType === "team" && f.team && f.team === this.team) continue;
          if (room.isJuggernautRound && !this.isJuggernaut && !f.isJuggernaut) continue;
          let fx = f.x, fy = f.y, fw = f.w || 32, fh = f.h || 50;
          if (hRewindMs > 0 && f._posHist && f._posHist.length > 0) {
            const hist = samplePosHistory(f._posHist, hNowRew);
            if (hist) { fx = hist.x; fy = hist.y; fw = hist.w; fh = hist.h; }
          }
          const cx = Math.max(fx, Math.min(headX, fx + fw));
          const cy = Math.max(fy, Math.min(headY, fy + fh));
          if ((cx - headX) * (cx - headX) + (cy - headY) * (cy - headY) <= hitR * hitR) {
            hitFighters.add(f);
            hitAny = true;
            if (f.buffAegis) {
              f.buffAegis = false;
              if (room.io) {
                room.io.to(room.id).emit("sfx", { type: "aegis_break", x: Math.round(f.x + f.w * 0.5), y: Math.round(f.y + f.h * 0.5) });
                room.io.to(room.id).emit("vfx", { type: "aegis_break", x: f.x + f.w * 0.5, y: f.y + f.h * 0.5 });
              }
              continue;
            }
            const finalDmg = isSpleef ? 0 : dmg;
            const curHp = f.health || 0;
            const newHp = Math.max(0, curHp - finalDmg);
            f.health = newHp;
            f._lastDamageTime = now;
            f._revealUntil = now + 1e3;
            if (!isWarmup && curHp > 0 && newHp <= 0 && finalDmg > 0) {
              this.kills++;
              if (typeof room.announceKill === "function") {
                room.announceKill(this, f, { isHeadshot: false, isMelee: true });
              }
              if (this.perk === "vampire") {
                this.health = Math.min(this.maxHealth, this.health + 15);
              }
            }
            if (onEvent && finalDmg > 0) onEvent("dmg", Math.round(finalDmg), this.id);
            const awayDir = (f.x + f.w * 0.5) >= centerX ? 1 : -1;
            if (k < 0.15) {
              applyFighterKnockback(f, awayDir * 2.2, -11.5, room, false);
            } else {
              const kbX = awayDir * (8 + k * 24);
              const kbY = -(6.5 + k * 9.5);
              applyFighterKnockback(f, kbX, kbY, room, false);
            }
            f._hammerLaunched = { ownerId: this.id, expiresAt: now + 1300, iceBonusUsed: false };
            if (k >= 0.75) {
              f._airDashLockUntil = Math.max(f._airDashLockUntil || 0, now + (w.airLockMs || 600));
            }
            if (room.io) {
              hitSoundPlayed = true;
              room.io.to(room.id).emit("sfx", { type: "hammer_hit", x: Math.round(f.x), y: Math.round(f.y) });
              room.io.to(room.id).emit("vfx", { type: "hammer_impact", x: Math.round(f.x + f.w * 0.5), y: Math.round(f.y + f.h * 0.5), k: +k.toFixed(2) });
              room.io.to(room.id).emit("vfx", { type: "hit", x: Math.round(f.x + f.w * 0.5), y: Math.round(f.y + f.h * 0.5), dmg: finalDmg, col: "#ff8a1e", targetId: f.id });
            }
          }
        }
      }

      // 3. Boxes hit at this point along the arc (never hits boxes behind you or past a wall!)
      if (room && room.boxes) {
        for (const b of room.boxes) {
          if (!b || b.broken || b.hp <= 0 || hitBoxes.has(b)) continue;
          const bw = b.w || 40, bh = b.h || 40;
          const cx = Math.max(b.x, Math.min(headX, b.x + bw));
          const cy = Math.max(b.y, Math.min(headY, b.y + bh));
          if ((cx - headX) * (cx - headX) + (cy - headY) * (cy - headY) <= hitR * hitR) {
            hitBoxes.add(b);
            hitAny = true;
            b.hp -= dmg;
            b.dx = (b.dx || 0) + dir * (6 + k * 14);
            b.dy = (b.dy || 0) - (4 + k * 6);
            if (room.io && !hitSoundPlayed) {
              hitSoundPlayed = true;
              const bx = Math.round(cx), by = Math.round(cy);
              room.io.to(room.id).emit("sfx", { type: "hammer_hit", x: bx, y: by });
              room.io.to(room.id).emit("vfx", { type: "hammer_impact", x: bx, y: by, k: +(k * 0.75).toFixed(2) });
            }
          }
        }
      }

      // Stop the swing arc right at the wall/platform contact point so nothing behind it gets hit!
      if (wallHitPt) break;
    }

    if (room && room.currentStage && room.currentStage._iceTerrain && room.currentStage._iceTerrain.hasIce) {
      const ice = room.currentStage._iceTerrain;
      const samples = [
        { dist: reach * 0.26, angles: [-1.1, -0.2, 0.25] },
        { dist: reach * 0.62, angles: [-1.7, -1.05, -0.35, 0.25, 0.75] }
      ];
      const rCarve = Math.round(30 + k * 18);
      let shattered = false;
      for (let sIdx = 0; sIdx < samples.length; sIdx++) {
        const dist = samples[sIdx].dist;
        const angs = samples[sIdx].angles;
        for (let i = 0; i < angs.length; i++) {
          const a = dir >= 0 ? angs[i] : Math.PI - angs[i];
          const sx = centerX + Math.cos(a) * dist;
          const sy = centerY + Math.sin(a) * dist;
          if (ice.overlapsRect(sx - rCarve * 0.75, sy - rCarve * 0.75, rCarve * 1.5, rCarve * 1.5)) {
            const seed = Math.round((sx * 7 + sy * 13) % 997 + 1);
            if (ice.carveCircle(sx, sy, rCarve, seed)) {
              hitAny = true;
              if (room.io) {
                if (!shattered) {
                  shattered = true;
                  hitSoundPlayed = true;
                  room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: Math.round(sx), y: Math.round(sy) });
                }
                room.io.to(room.id).emit("vfx", { type: "ice_carve", x: Math.round(sx), y: Math.round(sy), r: rCarve, s: seed });
              }
            }
          }
        }
      }
    }
    if (wallHitPt && room && room.io && !hitSoundPlayed) {
      room.io.to(room.id).emit("sfx", { type: "hammer_hit", x: wallHitPt.x, y: wallHitPt.y });
      room.io.to(room.id).emit("vfx", { type: "hammer_impact", x: wallHitPt.x, y: wallHitPt.y, k: +(Math.min(0.6, 0.12 + k * 0.48)).toFixed(2), wall: true });
    }
    if (!hitAny) {
      this._hammerMissLockUntil = now + (w.missLockMs || 500);
    }
  }
  _fireLightningStaff(room, now) {
    const w = WEAPONS.lightning_staff;
    if (!room) return;
    this.lastFireTime = now;
    const centerX = this.isJuggernaut ? this.x + 18 : this.x + 16;
    const centerY = (this.isJuggernaut ? this.y + 42 : this.y + 25) - (this.isCrouching ? 20 : 0);
    const mp = this.input && this.input.mousePos;
    let tx, ty;
    if (mp && typeof mp.x === "number" && typeof mp.y === "number") {
      tx = mp.x;
      ty = mp.y;
    } else {
      const hit = raycastFirstSurface(centerX, centerY, this.angle, 900, room.currentStage, room.worldW, room.worldH);
      tx = hit.x;
      ty = hit.y;
    }
    tx = Math.max(20, Math.min((room.worldW || 1600) - 20, Math.round(tx)));
    ty = Math.max(20, Math.min((room.worldH || 800) - 20, Math.round(ty)));
    this.weapon.ammo--;
    if (this.weapon.ammo <= 0) this.weapon = null;
    if (!room._staffLightnings) room._staffLightnings = [];
    room._staffLightnings.push({
      x: tx,
      y: ty,
      ownerId: this.id,
      warnTicks: w.warnTicks || 54,
      dmg: this.isJuggernaut ? w.dmg * 2 : w.dmg,
      radius: w.radius || 58
    });
    if (room.io) {
      const tipX = Math.round(centerX + Math.cos(this.angle) * 56);
      const tipY = Math.round(centerY + Math.sin(this.angle) * 56);
      room.io.to(room.id).emit("vfx", { type: "lightning_warn", xs: [tx], life: w.warnTicks || 54 });
      room.io.to(room.id).emit("vfx", { type: "lightning_cast", x: tipX, y: tipY, tx, ty });
      room.io.to(room.id).emit("sfx", { type: "lightning_warn", x: tx, y: ty });
    }
  }
  updateCPU(fighters, projectiles, currentStage, now) {
    if (this.iceTimer > 0) return;
    const target = this.chooseTarget(fighters);
    if (!target) return;
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    this.angle = Math.atan2(dy, dx);
    if (Math.abs(dx) > 150) this.dx += dx > 0 ? 1 : -1;
    if (Math.random() < 0.04) this.fire(projectiles, null, now);
  }
  fire(projectiles, room, now, onEvent) {
    if (!now) now = Date.now();
    const centerX = this.isJuggernaut ? this.x + 18 : this.x + 12;
    const centerY = (this.isJuggernaut ? this.y + 38 : this.y + 25) - (this.isCrouching ? (this.isJuggernaut ? 28 : 20) : 0);
    if (!this.weapon) {
      const punchCd = this._punchCd || 500;
      if (now - this.lastFireTime < punchCd) return;
      const isHeavy = this.input.throw && !this.input.attack;
      this.lastFireTime = isHeavy ? now + punchCd : now;
      this.anim = isHeavy ? "heavy_punch" : "punch";
      this.animT = isHeavy ? 26 : punchCd < 400 ? 11 : 15;
      const baseDmg = this.isJuggernaut ? 50 : this._punchDmg || 25;
      const heavyMult = this.perk === "martial_artist" ? 1.25 : 2;
      const punchDmg = isHeavy ? Math.round(baseDmg * heavyMult) : baseDmg;
      const punchKb = isHeavy ? (this._punchKb || 8) * 1.5 : this._punchKb || 8;
      const scale = this.isJuggernaut ? 1.5 : 1;
      const weaponY = (this.isCrouching ? 8 : -2) * scale;
      const isBareFist = this.perk === "martial_artist" || this.isJuggernaut;
      const isKnifeSlash = !isHeavy && !isBareFist;
      const isMa = this.perk === "martial_artist" && !this.isJuggernaut;
      const pw = isKnifeSlash ? 14 : 10;
      const ph = isKnifeSlash ? 16 : 10;
      const reach = isMa ? (isHeavy ? 14 : 10) : (isKnifeSlash ? 14 : 15);
      // Separate projectile travel speed from knockback so Martial Artist's _punchKb=14 doesn't overshoot knife reach!
      const projSpd = isMa ? (isHeavy ? 10 : 8) : punchKb;
      const punchHitKb = isMa ? (isHeavy ? 8 : 5) : 0;
      projectiles.push(new Projectile(this, {
        x: centerX + Math.cos(this.angle) * reach - Math.sin(this.angle) * weaponY - pw / 2,
        y: centerY + Math.sin(this.angle) * reach + Math.cos(this.angle) * weaponY - ph / 2,
        dx: this.dx + Math.cos(this.angle) * projSpd,
        dy: this.dy + Math.sin(this.angle) * projSpd,
        dmg: punchDmg,
        col: this.color,
        type: "punch",
        w: pw,
        h: ph,
        life: 3,
        angle: this.angle,
        hitKb: punchHitKb,
        isPunch: true,
        isHeavy
      }));
      if (isHeavy && !this.isCrouching) {
        this.dx += Math.cos(this.angle) * 6;
        this.dy += Math.sin(this.angle) * 6;
      }
      if (room) {
        room.io.to(room.id).emit("sfx", { type: isBareFist ? "martial_punch" : "knife_slash", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      }
      return;
    }
    if (this.pickupDelay && now < this.pickupDelay) return;
    const w = WEAPONS[this.weapon.type];
    if (!w) return;
    if (this.weapon.type === "sword") {
      fireSword(this, projectiles, room, now, Projectile);
      return;
    }
    if (this.weapon.type === "javelin") {
      fireJavelin(this, projectiles, room, now, Projectile);
      return;
    }
    if (this.weapon.type === "bow") {
      fireBow(this, projectiles, room, now, Projectile);
      return;
    }
    if (this.weapon.type === "ninjaStar") {
      fireNinjaStar(this, projectiles, room, now, Projectile);
      return;
    }
    if (this.weapon.type === "blood_staff") {
      if (this.weapon.ammo <= 0) {
        this.weapon = null;
        return;
      }
      if (now - this.lastFireTime < w.fireRate) return;
      const hpCost = w.hpCost || 6;
      if ((this.health || 0) <= hpCost) return;
      this.lastFireTime = now;
      this.weapon.ammo--;
      this.health = Math.max(1, this.health - hpCost);
      this._lastDamageTime = now;
      const scale = this.isJuggernaut ? 1.5 : 1;
      const facingLeft = Math.abs(this.angle || 0) > Math.PI / 2;
      const weaponY = (this.isCrouching ? 8 : -2) * scale * (facingLeft ? -1 : 1);
      const cosB = Math.cos(this.angle), sinB = Math.sin(this.angle);
      const oxB = centerX - sinB * weaponY;
      const oyB = centerY + cosB * weaponY;
      const dist = this._clampMuzzleDist(room, oxB, oyB, cosB, sinB, 54 * scale);
      const sx = oxB + cosB * dist;
      const sy = oyB + sinB * dist;
      const isFrenzy = this.health <= (this.maxHealth || 100) * 0.5;
      const baseDmg = isFrenzy ? Math.round(w.dmg * (w.frenzyMult || 1.35)) : w.dmg;
      projectiles.push(new Projectile(this, {
        x: sx,
        y: sy,
        dx: Math.cos(this.angle) * w.speed,
        dy: Math.sin(this.angle) * w.speed,
        dmg: this.isJuggernaut ? baseDmg * 2 : baseDmg,
        col: isFrenzy ? "#ff0a35" : w.color,
        type: "blood_bolt",
        hitKb: w.hitKb || 3.5,
        w: isFrenzy ? 18 : 14,
        h: isFrenzy ? 13 : 10,
        life: 110,
        angle: this.angle,
        grav: w.grav
      }));
      if (room && room.io) {
        room.io.to(room.id).emit("sfx", { type: "blood_cast", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        room.io.to(room.id).emit("vfx", { type: "blood_cost", x: Math.round(centerX), y: Math.round(centerY), tx: Math.round(sx), ty: Math.round(sy) });
      }
      if (this.weapon.ammo <= 0) this.weapon = null;
      return;
    }
    if (this.weapon.type === "ice_staff") {
      if (this.weapon.ammo <= 0) {
        this.weapon = null;
        return;
      }
      if (now - this.lastFireTime < w.fireRate) return;
      if (!room || !room.currentStage) return;
      const mp = this.input && this.input.mousePos;
      let tx, ty;
      if (mp && typeof mp.x === "number" && typeof mp.y === "number") {
        tx = mp.x;
        ty = mp.y;
      } else {
        tx = centerX + Math.cos(this.angle) * 180;
        ty = centerY + Math.sin(this.angle) * 180;
      }
      const pl = computeIceBlockPlacement(this, tx, ty, w.range || 400, room.currentStage, room.fighters, room.worldW, room.worldH, this.input && this.input.iceOrient);
      if (!pl.valid) {
        this.lastFireTime = now - w.fireRate + 200;
        if (room.io) room.io.to(this.id).emit("sfx", { type: "portal_invalid" });
        return;
      }
      this.lastFireTime = now;
      this.weapon.ammo--;
      if (!room.currentStage._iceTerrain) {
        const t = new IceTerrain(room.worldW || 1600, room.worldH || 800);
        Object.defineProperty(room.currentStage, "_iceTerrain", {
          value: t,
          writable: true,
          configurable: true,
          enumerable: false
        });
      }
      room.currentStage._iceTerrain.addRect(pl.bx, pl.by, pl.bw, pl.bh);
      if (room.io) {
        const tipX = Math.round(centerX + Math.cos(this.angle) * 54);
        const tipY = Math.round(centerY + Math.sin(this.angle) * 54);
        room.io.to(room.id).emit("sfx", { type: "ice_cast", x: Math.round(pl.bx + pl.bw * 0.5), y: Math.round(pl.by + pl.bh * 0.5) });
        room.io.to(room.id).emit("vfx", { type: "ice_cast", x1: tipX, y1: tipY, bx: pl.bx, by: pl.by, bw: pl.bw, bh: pl.bh });
      }
      if (this.weapon.ammo <= 0) this.weapon = null;
      return;
    }
    if (this.weapon.ammo <= 0) {
      this.weapon = null;
      return;
    }
    if (now - this.lastFireTime < w.fireRate) return;
    this.lastFireTime = now;
    if (!(room && room.currentStage && room.currentStage.mutator === "spleef")) {
      this.weapon.ammo--;
    }
    if (w.type === "portal_blue" || w.type === "portal_orange") {
      if (room) {
        const key = w.type === "portal_blue" ? "blue" : "orange";
        const mp = this.input && this.input.mousePos;
        const tx = mp && typeof mp.x === "number" ? mp.x : centerX + Math.cos(this.angle) * 220;
        const ty = mp && typeof mp.y === "number" ? mp.y : centerY + Math.sin(this.angle) * 220;
        const isPortalLab = room.currentStage && room.currentStage.id === "portal_arena";
        const minX = isPortalLab ? 134 : 50;
        const maxX = isPortalLab ? 1466 : (room.worldW || 1600) - 50;
        const minY = isPortalLab ? 128 : 50;
        const maxY = isPortalLab ? 462 : (room.worldH || 640) - 50;
        let invalid = tx < minX || tx > maxX || ty < minY || ty > maxY;
        if (!invalid && room.currentStage && room.currentStage._iceTerrain && room.currentStage._iceTerrain.hasIce) {
          if (room.currentStage._iceTerrain.overlapsRect(tx - 20, ty - 28, 40, 56)) {
            invalid = true;
          }
        }
        if (!invalid && room.currentStage && room.currentStage.platforms) {
          const pHalfW = 20, pHalfH = 28;
          for (const plat of room.currentStage.platforms) {
            if (!plat || plat._broken || plat._hidden) continue;
            const plW = plat.w || 50, plH = plat.h || 10;
            if (tx + pHalfW > plat.x && tx - pHalfW < plat.x + plW && ty + pHalfH > plat.y && ty - pHalfH < plat.y + plH) {
              invalid = true;
              break;
            }
          }
        }
        if (invalid) {
          this.weapon.ammo++;
          if (room.io) {
            room.io.to(this.id).emit("sfx", { type: "portal_invalid" });
            room.io.to(this.id).emit("vfx", {
              type: "mutator_toast",
              text: "INVALID PORTAL SPOT!",
              col: "#ef4444"
            });
          }
          return;
        }
        if (!room._portals) room._portals = { blue: null, orange: null };
        const px = tx, py = ty;
        const muzzleX = centerX + Math.cos(this.angle) * 28;
        const muzzleY = centerY + Math.sin(this.angle) * 28;
        applyFighterKnockback(this, -Math.cos(this.angle) * 3.5, -Math.sin(this.angle) * 3.5, room, true);
        room._portals[key] = { x: Math.round(px), y: Math.round(py) };
        if (room.io) {
          const pCol = key === "blue" ? "#38bdf8" : "#fb923c";
          room.io.to(room.id).emit("sfx", { type: "portal_shoot", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          room.io.to(room.id).emit("vfx", {
            type: "portal_shot",
            x1: Math.round(muzzleX),
            y1: Math.round(muzzleY),
            x2: Math.round(px),
            y2: Math.round(py),
            col: pCol
          });
          room.io.to(room.id).emit("vfx", {
            type: "mutator_toast",
            text: key === "blue" ? "BLUE PORTAL OPENED!" : "ORANGE PORTAL OPENED!",
            col: pCol
          });
        }
      }
      if (this.weapon.ammo <= 0) this.weapon = null;
      return;
    }
    if (w.type === "pellet") {
      applyFighterKnockback(this, -Math.cos(this.angle) * (w.recoil || w.knockback || 15), -Math.sin(this.angle) * (w.recoil || w.knockback || 15), room, true);
      this.dashTimer = 0;
      this.onWall = false;
      if (this.dy < 0) this.jumping = true;
      const scale = this.isJuggernaut ? 1.5 : 1;
      const facingLeft = Math.abs(this.angle) > Math.PI / 2;
      const weaponY = (this.isCrouching ? 8 : -2) * scale * (facingLeft ? -1 : 1);
      const cosP = Math.cos(this.angle), sinP = Math.sin(this.angle);
      const oxP = centerX - sinP * weaponY;
      const oyP = centerY + cosP * weaponY;
      const dist = this._clampMuzzleDist(room, oxP, oyP, cosP, sinP, 44 * scale);
      for (let i = 0; i < w.count; i++) {
        let spreadAngle = this.angle + (Math.random() - 0.5) * w.spread;
        let spd = w.speed + (Math.random() - 0.5) * 6;
        projectiles.push(new Projectile(this, {
          x: oxP + cosP * dist,
          y: oyP + sinP * dist,
          dx: Math.cos(spreadAngle) * spd,
          dy: Math.sin(spreadAngle) * spd,
          dmg: this.isJuggernaut ? w.dmg * 2 : w.dmg,
          col: w.color,
          type: w.type,
          hitKb: w.hitKb || 0,
          w: 5,
          h: 5,
          life: 30,
          angle: spreadAngle,
          grav: w.grav
        }));
      }
    } else {
      if (w.recoil) {
        applyFighterKnockback(this, -Math.cos(this.angle) * w.recoil, -Math.sin(this.angle) * w.recoil, room, true);
      }
      const scale = this.isJuggernaut ? 1.5 : 1;
      const facingLeft = Math.abs(this.angle) > Math.PI / 2;
      const weaponY = (this.isCrouching ? 8 : -2) * scale * (facingLeft ? -1 : 1);
      const muzzleMap = { pistol: 28, revolver: 30, silenced: 38, smg_m45: 36, smg_ppsh: 43, lever: 50, sks: 50, ak47: 48, m4: 52, awp: 68, rocket: 52, laser: 54, grenade: 26, freeze: 26 };
      const dist = (muzzleMap[this.weapon.type] || 40) * scale;
      const dtFire = Math.max(0, (now - (this._prevShotAt || now)) / 1e3);
      this._prevShotAt = now;
      this._recoilLift = (this._recoilLift || 0) * Math.exp(-2.8 * dtFire);
      const liftStepMap = { ak47: 0.036, m4: 0.022, pistol: 0.028, silenced: 0.018, revolver: 0.058, smg_m45: 0.022, smg_ppsh: 0.025, lever: 0.042, sks: 0.04 };
      const maxLiftMap = { ak47: 0.16, m4: 0.11, pistol: 0.06, silenced: 0.05, revolver: 0.12, smg_m45: 0.14, smg_ppsh: 0.18, lever: 0.08, sks: 0.11 };
      const bloomMaxMap = { ak47: 0.065, m4: 0.045, pistol: 0.02, silenced: 0.022, revolver: 0.03, smg_m45: 0.095, smg_ppsh: 0.125, lever: 0.016, sks: 0.025 };
      const liftStep = liftStepMap[this.weapon.type] || 0;
      const maxLift = maxLiftMap[this.weapon.type] || 0;
      const crouchFactor = this.isCrouching ? 0.55 : 1;
      const curLift = this._recoilLift * crouchFactor;
      const bloomMax = bloomMaxMap[this.weapon.type] || 0;
      const bloomRatio = maxLift > 0 ? Math.max(0, (this._recoilLift / maxLift - 0.38) / 0.62) : 0;
      const bloom = bloomMax > 0 && bloomRatio > 0 ? (Math.random() - 0.5) * 2 * bloomMax * bloomRatio * crouchFactor : 0;
      const shotAngle = this.angle + (facingLeft ? curLift : -curLift) + bloom;
      if (liftStep > 0) this._recoilLift = Math.min(maxLift, this._recoilLift + liftStep);
      const cosS = Math.cos(shotAngle), sinS = Math.sin(shotAngle);
      const oxS = centerX - sinS * weaponY;
      const oyS = centerY + cosS * weaponY;
      const clampedDist = this._clampMuzzleDist(room, oxS, oyS, cosS, sinS, dist);
      const pw = w.type === "missile" || w.type === "freeze" || w.type === "grenade" ? 30 : w.type === "beam" || w.type === "bolt" ? 8 : 10;
      const ph = w.type === "missile" || w.type === "freeze" || w.type === "grenade" ? 15 : w.type === "beam" ? 8 : w.type === "bolt" ? 3 : 4;
      const centered = w.type === "beam" || w.type === "missile" || w.type === "bolt" || w.type === "bullet";
      const offX = centered ? pw * 0.5 : 0;
      const offY = centered ? ph * 0.5 : 0;
      projectiles.push(new Projectile(this, {
        x: oxS + cosS * clampedDist - offX,
        y: oyS + sinS * clampedDist - offY,
        dx: Math.cos(shotAngle) * w.speed,
        dy: Math.sin(shotAngle) * w.speed,
        dmg: this.isJuggernaut ? w.dmg * 2 : w.dmg,
        col: w.color,
        type: w.type,
        hitKb: w.hitKb || 0,
        w: pw,
        h: ph,
        life: w.type === "missile" ? 260 : 100,
        angle: shotAngle,
        grav: w.grav
      }));
      if (w.type === "missile" && room) {
        const backCos = -cosS, backSin = -sinS;
        const maxBack = 70 * scale;
        const halfCone = 30 * scale;
        const bbDmg = this.isJuggernaut ? 36 : 18;
        const isTeam = room.modeType === "team";
        const isSpleef = room.currentStage && room.currentStage.mutator === "spleef";
        const isWarmup = (room.modeType === "ffa" || room.modeType === "deathmatch") && room.state === "WAITING_FOR_PLAYERS";
        if (room.fighters) {
          for (let i = 0; i < room.fighters.length; i++) {
            const f = room.fighters[i];
            if (!f || f === this || f.isDead || f.isSpectator) continue;
            if (isTeam && f.team && f.team === this.team) continue;
            if (room.isJuggernautRound && !this.isJuggernaut && !f.isJuggernaut) continue;
            const fx = f.x + (f.w || 24) * 0.5;
            const fy = f.y + (f.h || 56) * 0.5;
            const rx = fx - oxS, ry = fy - oyS;
            const along = rx * backCos + ry * backSin;
            const perp = Math.abs(rx * -backSin + ry * backCos);
            if (along >= 6 && along <= maxBack && perp <= halfCone) {
              if (f.buffAegis) {
                f.buffAegis = false;
                if (room.io) {
                  room.io.to(room.id).emit("sfx", { type: "aegis_break", x: Math.round(fx), y: Math.round(fy) });
                  room.io.to(room.id).emit("vfx", { type: "aegis_break", x: fx, y: fy });
                }
                continue;
              }
              const dealt = isSpleef ? 0 : bbDmg;
              if (dealt > 0) {
                const prevHp = f.health || 0;
                f.health = isWarmup ? Math.max(1, prevHp - dealt) : Math.max(0, prevHp - dealt);
                f._lastDamageTime = now;
                f._lastAttacker = this;
                if (!isWarmup && prevHp > 0 && f.health <= 0 && !f.isDead) {
                  this.kills = (this.kills || 0) + 1;
                  if (typeof room.announceKill === "function") room.announceKill(this, f, { isHeadshot: false, isMelee: false });
                }
              }
              if (!isSpleef) {
                applyFighterKnockback(f, backCos * 12, backSin * 12 * 0.5 - 3.5, room, false);
              }
              if (room.io) {
                room.io.to(room.id).emit("vfx", { type: "hit", x: Math.round(fx), y: Math.round(fy), dmg: dealt, col: "#ff6b35", targetId: f.id });
              }
            }
          }
        }
        if (room.boxes) {
          for (let i = 0; i < room.boxes.length; i++) {
            const b = room.boxes[i];
            if (!b || b.broken || b.hp <= 0) continue;
            const bx = b.x + (b.w || 50) * 0.5;
            const by = b.y + (b.h || 50) * 0.5;
            const rx = bx - oxS, ry = by - oyS;
            const along = rx * backCos + ry * backSin;
            const perp = Math.abs(rx * -backSin + ry * backCos);
            if (along >= 6 && along <= maxBack && perp <= halfCone + 14) {
              b.hp = Math.max(0, b.hp - bbDmg);
              if (b._p2body) {
                b._p2body.velocity[0] += backCos * 260;
                b._p2body.velocity[1] += backSin * 180 - 90;
              } else {
                b.dx = (b.dx || 0) + backCos * 8;
                b.dy = (b.dy || 0) - 3;
              }
            }
          }
        }
      }
    }
    if (room) {
      let sfxType = this.weapon.type;
      if (sfxType === "grenade") sfxType = "grenade_throw";
      if (sfxType === "freeze") sfxType = "freezer_throw";
      room.io.to(room.id).emit("sfx", { type: sfxType, x: Math.round(this.x || 0), y: Math.round(this.y || 0), lastShot: this.weapon.ammo <= 0, ownerId: this.id });
    }
    if (this.weapon.ammo <= 0) {
      this.weapon = null;
    }
  }
  dropWeaponOnDeath(room) {
    if (!this.weapon || !room || !room.pickups) return;
    const type = this.weapon.type;
    const ammo = this.weapon.ammo;
    this.weapon = null;
    if (typeof ammo === "number" && ammo <= 0) return;
    const centerX = this.isJuggernaut ? this.x + 18 : this.x + 16;
    const centerY = (this.isJuggernaut ? this.y + 42 : this.y + 25) - (this.isCrouching ? 20 : 0);
    const vx = (Math.random() - 0.5) * 4;
    const vy = -(4.5 + Math.random() * 2);
    const pickup = new WeaponPickup(type, centerX - 20, centerY - 12, vx, vy, null, ammo);
    pickup._bonusApplied = true;
    pickup.da = (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.5);
    pickup.roomRef = room;
    if (room.modeType === "deathmatch") {
      pickup.expiresAt = Date.now() + 9000;
    }
    room.pickups.push(pickup);
    if (room._createP2BodyForPickup) room._createP2BodyForPickup(pickup);
  }
  throwWeapon(room, isDisarm = false, now = 0) {
    if (!this.weapon) return;
    clearSpecialWeaponStates(this);
    const type = this.weapon.type;
    const ammo = this.weapon.ammo;
    this.weapon = null;
    this.throwCooldown = 30;
    if (!isDisarm && now) this.lastFireTime = now;
    if (room) room.io.to(room.id).emit("sfx", { type: "weapon_throw", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
    const speed = 20;
    const vx = Math.cos(this.angle) * speed;
    const vy = Math.sin(this.angle) * speed;
    const centerX = this.isJuggernaut ? this.x + 18 : this.x + 16;
    const centerY = (this.isJuggernaut ? this.y + 42 : this.y + 25) - (this.isCrouching ? 20 : 0);
    const scale = this.isJuggernaut ? 1.5 : 1;
    const weaponY = (this.isCrouching ? 8 : -2) * scale;
    const spawnDist = this.isJuggernaut ? 60 : 30;
    const spawnX = centerX + Math.cos(this.angle) * spawnDist - Math.sin(this.angle) * weaponY;
    const spawnY = centerY + Math.sin(this.angle) * spawnDist + Math.cos(this.angle) * weaponY;
    const pickup = new WeaponPickup(type, spawnX - 20, spawnY - 12, vx, vy, this.id, ammo);
    pickup._bonusApplied = true;
    pickup.da = (Math.random() > 0.5 ? 1 : -1) * (3 + Math.random() * 3);
    pickup.roomRef = room;
    room.pickups.push(pickup);
    if (room && room._createP2BodyForPickup) room._createP2BodyForPickup(pickup);
  }
  chooseTarget(fighters) {
    let t = null, best = 1e9;
    for (const f of fighters) {
      if (f === this || f.isDead || f.isSpectator) continue;
      const d = Math.abs(f.x - this.x);
      if (d < best) {
        best = d;
        t = f;
      }
    }
    return t;
  }
  getPublicState() {
    return {
      id: this.id,
      name: this.name,
      x: this.x,
      y: this.y,
      facing: this.facing,
      angle: this.angle,
      health: this.health,
      isDead: this.isDead,
      color: this.color,
      anim: this.anim,
      weapon: this.weapon ? { type: this.weapon.type, ammo: this.weapon.ammo } : null,
      kills: this.kills,
      deaths: this.deaths,
      lastFire: this.lastFireTime,
      bowCharge: this.weapon && this.weapon.type === "bow" ? Math.min(1, (this._bowCharge || 0) / 45) : 0,
      isDashing: this.dashTimer > 0,
      emote: this.currentEmote,
      emoteT: this.emoteTimer,
      aura: this.aura,
      hat: this.hat,
      spec: this.isSpectator,
      jg: this.isJuggernaut,
      mh: this.maxHealth
    };
  }
}
let _nextProjId = 1;
function carveGlassPlatform(platforms, p, hitX, hitY, holeW, dmg, room) {
  if (!p || p._broken) return;
  const isSpleef = room && room.currentStage && room.currentStage.mutator === "spleef";
  const isVertical = (p.h || 20) > (p.w || 20) * 1.4;
  if (isVertical) {
    if (!Array.isArray(p._cracksY)) p._cracksY = [];
    const clampedY = Math.max(p.y + 8, Math.min(p.y + p.h - 8, Math.round(hitY)));
    const holeH = Math.max(76, holeW);
    const hasNearbyCrack2 = p._cracksY.some((cy) => Math.abs(cy - clampedY) <= holeH * 0.55);
    if (!isSpleef && !hasNearbyCrack2 && dmg < 38) {
      p._cracksY.push(clampedY);
      if (room) {
        room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: Math.round(hitX || p.x), y: Math.round(clampedY) });
        room.io.to(room.id).emit("vfx", { type: "glass_crack", x: p.x + p.w / 2, y: clampedY });
      }
      return;
    }
    const holeT = Math.max(p.y, Math.round(clampedY - holeH / 2));
    const holeB = Math.min(p.y + p.h, Math.round(clampedY + holeH / 2));
    p._broken = true;
    if (p._p2body && room && room.physicsWorld) {
      room.physicsWorld.removeBody(p._p2body);
      p._p2body = null;
    }
    const minPieceH = 26;
    const topH = holeT - p.y;
    const botH = p.y + p.h - holeB;
    if (topH >= minPieceH) {
      platforms.push({
        x: p.x,
        y: p.y,
        w: p.w,
        h: topH,
        type: p.type,
        breakable: true,
        hp: p.hp || 45,
        maxHp: p.maxHp || 45,
        _jaggedT: !!p._jaggedT,
        _jaggedB: true,
        _cracksY: p._cracksY.filter((cy) => cy < holeT - 6)
      });
    }
    if (botH >= minPieceH) {
      platforms.push({
        x: p.x,
        y: holeB,
        w: p.w,
        h: botH,
        type: p.type,
        breakable: true,
        hp: p.hp || 45,
        maxHp: p.maxHp || 45,
        _jaggedT: true,
        _jaggedB: !!p._jaggedB,
        _cracksY: p._cracksY.filter((cy) => cy > holeB + 6)
      });
    }
    if (room) {
      if (room.fighters) {
        for (const f of room.fighters) {
          if (f._harpoon && f._harpoon.platRef === p) {
            clearHarpoonTether(f);
            if (f.weapon && f.weapon.type === "harpoon") f.weapon = null;
          }
        }
      }
      room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: Math.round(p.x + p.w / 2), y: Math.round((holeT + holeB) / 2) });
      room.io.to(room.id).emit("vfx", {
        type: "glass_shatter",
        x: p.x + p.w / 2,
        y: (holeT + holeB) / 2,
        w: Math.max(30, p.w),
        h: Math.max(44, holeB - holeT)
      });
    }
    return;
  }
  if (!Array.isArray(p._cracks)) p._cracks = [];
  const clampedX = Math.max(p.x + 8, Math.min(p.x + p.w - 8, Math.round(hitX)));
  const hasNearbyCrack = p._cracks.some((cx) => Math.abs(cx - clampedX) <= holeW * 0.6);
  if (!isSpleef && !hasNearbyCrack && dmg < 38) {
    p._cracks.push(clampedX);
    if (room) {
      room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: Math.round(clampedX), y: Math.round(p.y + (p.h || 20) / 2) });
      room.io.to(room.id).emit("vfx", { type: "glass_crack", x: clampedX, y: p.y + (p.h || 20) / 2 });
    }
    return;
  }
  const holeL = Math.max(p.x, Math.round(clampedX - holeW / 2));
  const holeR = Math.min(p.x + p.w, Math.round(clampedX + holeW / 2));
  p._broken = true;
  if (p._p2body && room && room.physicsWorld) {
    room.physicsWorld.removeBody(p._p2body);
    p._p2body = null;
  }
  const minPieceW = 28;
  const leftW = holeL - p.x;
  const rightW = p.x + p.w - holeR;
  if (leftW >= minPieceW) {
    const leftPiece = {
      x: p.x,
      y: p.y,
      w: leftW,
      h: p.h,
      type: p.type,
      breakable: true,
      hp: p.hp || 45,
      maxHp: p.maxHp || 45,
      _jaggedL: !!p._jaggedL,
      _jaggedR: true,
      _cracks: p._cracks.filter((cx) => cx < holeL - 6)
    };
    platforms.push(leftPiece);
  }
  if (rightW >= minPieceW) {
    const rightPiece = {
      x: holeR,
      y: p.y,
      w: rightW,
      h: p.h,
      type: p.type,
      breakable: true,
      hp: p.hp || 45,
      maxHp: p.maxHp || 45,
      _jaggedL: true,
      _jaggedR: !!p._jaggedR,
      _cracks: p._cracks.filter((cx) => cx > holeR + 6)
    };
    platforms.push(rightPiece);
  }
  if (room) {
    if (room.fighters) {
      for (const f of room.fighters) {
        if (f._harpoon && f._harpoon.platRef === p) {
          clearHarpoonTether(f);
          if (f.weapon && f.weapon.type === "harpoon") f.weapon = null;
        }
      }
    }
    room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: Math.round((holeL + holeR) / 2), y: Math.round(p.y + (p.h || 20) / 2) });
    room.io.to(room.id).emit("vfx", {
      type: "glass_shatter",
      x: (holeL + holeR) / 2,
      y: p.y + (p.h || 20) / 2,
      w: Math.max(40, holeR - holeL),
      h: p.h || 20
    });
  }
}
class Projectile {
  constructor(owner, props) {
    this.id = _nextProjId++;
    this.owner = owner;
    this.x = props.x;
    this.y = props.y;
    this.dx = props.dx;
    this.dy = props.dy;
    this.dmg = props.dmg;
    this.col = props.col;
    this.type = props.type;
    this.w = props.w;
    this.h = props.h;
    this.life = props.life;
    this.angle = props.angle;
    this.grav = props.grav || 0;
    this.dead = false;
    this.spin = !!props.spin;
    this.isPunch = !!props.isPunch;
    this.isHeavy = !!props.isHeavy;
    this.hitKb = props.hitKb || 0;
    this.upLift = props.upLift !== void 0 ? props.upLift : null;
    this.noHeadshot = !!props.noHeadshot;
    this.ownerGrace = props.ownerGrace !== void 0 ? props.ownerGrace : 999;
    this.startX = props.startX !== void 0 ? props.startX : this.x;
    this.startY = props.startY !== void 0 ? props.startY : this.y;
    this.maxDist = props.maxDist || 0;
    this._baseSpeed = Math.hypot(this.dx || 0, this.dy || 0);
    this._parried = false;
    this.hitTargets = props.hitTargets || null;
  }
  // YENİ: Yerdeki silahları itebilmesi için pickups eklendi
  update(fighters, currentStage, boxes, room, pickups, onEvent) {
    if (this._portalWarp) {
      const nowMs = Date.now();
      if (nowMs >= this._portalWarp.endMs) {
        const w = this._portalWarp;
        const dst = w.dst;
        const dirOff = dst.dir === "up" ? [0, -30] : dst.dir === "down" ? [0, 30] : dst.dir === "left" ? [-30, 0] : dst.dir === "right" ? [30, 0] : [Math.cos(this.angle) * 28, Math.sin(this.angle) * 28];
        this.x = dst.x + dirOff[0];
        this.y = dst.y + dirOff[1];
        this.prevX = this.x;
        this.prevY = this.y;
        this.id = _nextProjId++;
        this._portalCd = 14;
        this.ownerGrace = 0;
        this._portalWarp = null;
        if (room && room.io && (!dst._lastProjVfxAt || nowMs - dst._lastProjVfxAt >= 65)) {
          dst._lastProjVfxAt = nowMs;
          room.io.to(room.id).emit("vfx", { type: "portal_warp_vfx", x: Math.round(dst.x), y: Math.round(dst.y), dir: dst.dir || null, kind: "out", col: w.outCol, small: 1 });
        }
      }
      return;
    }
    if (this.type === "blood_bolt" && fighters && fighters.length) {
      const spd = Math.hypot(this.dx, this.dy);
      if (spd > 1) {
        const curAng = Math.atan2(this.dy, this.dx);
        const isTeam = room && room.modeType === "team";
        let bestT = null;
        let bestD2 = 185 * 185;
        for (let i = 0; i < fighters.length; i++) {
          const f = fighters[i];
          if (!f || f.isDead || f.isSpectator || f === this.owner) continue;
          if (isTeam && this.owner && f.team && f.team === this.owner.team) continue;
          if (room && room.isJuggernautRound && this.owner && !this.owner.isJuggernaut && !f.isJuggernaut) continue;
          const tx = f.x + (f.w || 24) * 0.5;
          const ty = f.y + (f.h || 56) * 0.45;
          const ddx = tx - this.x;
          const ddy = ty - this.y;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 >= bestD2 || d2 < 4) continue;
          const diff = Math.atan2(Math.sin(Math.atan2(ddy, ddx) - curAng), Math.cos(Math.atan2(ddy, ddx) - curAng));
          if (Math.abs(diff) > 1.35) continue;
          bestD2 = d2;
          bestT = diff;
        }
        if (bestT !== null) {
          const maxTurn = 0.052;
          const turn = Math.max(-maxTurn, Math.min(maxTurn, bestT));
          const nextAng = curAng + turn;
          this.dx = Math.cos(nextAng) * spd;
          this.dy = Math.sin(nextAng) * spd;
        }
      }
    }
    const speedSq = this.dx * this.dx + this.dy * this.dy;
    const steps = Math.ceil(Math.sqrt(speedSq) / 6);
    if (room && room._blackHole && this.type !== "beam" && !this.isPunch) {
      const bh = room._blackHole;
      const ddx = bh.x - this.x, ddy = bh.y - this.y;
      const dist = Math.hypot(ddx, ddy);
      if (dist < bh.r * 0.85) {
        this.dead = true;
        return;
      }
      if (dist < bh.pullR && dist > 1) {
        const pull = (1 - dist / bh.pullR) * 1.15;
        this.dx += ddx / dist * pull;
        this.dy += ddy / dist * pull;
      }
    }
    const stageGravScale = (room && room.currentStage && typeof room.currentStage.gravity === "number") ? (room.currentStage.gravity / GRAVITY) : 1;
    for (let s = 0; s < steps; s++) {
      this.dy += (this.grav * stageGravScale) / steps;
      this.prevX = this.x;
      this.prevY = this.y;
      this.x += this.dx / steps;
      this.y += this.dy / steps;
      this.angle = Math.atan2(this.dy, this.dx);
      if (this.type === "harpoon_hook" && this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
        this.owner._harpoon.x = this.x;
        this.owner._harpoon.y = this.y;
        if (this.maxDist > 0 && Math.hypot(this.x - this.startX, this.y - this.startY) >= this.maxDist) {
          this.dead = true;
          this.owner._harpoon = { phase: "missed", x: this.x, y: this.y, reelMs: 0 };
          break;
        }
      }
      if (this.checkCollision(fighters, currentStage, boxes, room, pickups, onEvent)) break;
    }
    if (this._portalCd > 0) this._portalCd--;
    if (!this.dead && !this.isPunch && this.type !== "portal_blue" && this.type !== "portal_orange" && (!this._portalCd || this._portalCd <= 0) && room) {
      const pairs = [];
      if (room._portals && room._portals.blue && room._portals.orange) {
        pairs.push({ a: room._portals.blue, b: room._portals.orange });
      }
      if (Array.isArray(room._staticPortals)) {
        for (let pi = 0; pi < room._staticPortals.length; pi++) pairs.push(room._staticPortals[pi]);
      }
      for (let pi = 0; pi < pairs.length; pi++) {
        const pb = pairs[pi].a, po = pairs[pi].b;
        if (!pb || !po) continue;
        const hitA = Math.hypot(this.x - pb.x, this.y - pb.y) < 32;
        const hitB = !hitA && Math.hypot(this.x - po.x, this.y - po.y) < 32;
        if (!hitA && !hitB) continue;
        if (this.type === "harpoon_hook") {
          this.dead = true;
          if (this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
            this.owner._harpoon = { phase: "missed", x: this.x, y: this.y, reelMs: 0 };
          }
          break;
        }
        const src = hitA ? pb : po;
        const dst = hitA ? po : pb;
        const nowMs = Date.now();
        const inCol = hitA ? "#38bdf8" : "#fb923c";
        const outCol = hitA ? "#fb923c" : "#38bdf8";
        this._portalWarp = { dst, endMs: nowMs + 140, outCol };
        if (room && room.io && (!src._lastProjVfxAt || nowMs - src._lastProjVfxAt >= 65)) {
          src._lastProjVfxAt = nowMs;
          room.io.to(room.id).emit("vfx", { type: "portal_warp_vfx", x: Math.round(src.x), y: Math.round(src.y), dir: src.dir || null, kind: "in", col: inCol, small: 1 });
        }
        break;
      }
    }
    if (this.ownerGrace > 0) this.ownerGrace--;
    this.life--;
    if (this.life <= 0) {
      if (this.type === "harpoon_hook" && this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
        this.owner._harpoon = { phase: "missed", x: this.x, y: this.y, reelMs: 0 };
      }
      this.dead = true;
    }
  }
  checkCollision(fighters, currentStage, boxes, room, pickups, onEvent) {
    if (room && room.state !== "PLAYING" && !((room.modeType === "ffa" || room.modeType === "deathmatch") && room.state === "WAITING_FOR_PLAYERS")) {
      this.dmg = 0;
    }
    const canRewind = this.owner && !this.owner.isCPU && (this.owner._rttMs || 0) >= 18 && this.type !== "blood_bolt" && this.type !== "grenade" && this.type !== "freeze" && this.type !== "missile";
    const rewindMs = canRewind ? Math.min(150, Math.round(this.owner._rttMs * 0.5 + 40)) : 0;
    const nowRew = rewindMs > 0 ? performance.now() - rewindMs : 0;
    for (const f of fighters) {
      if (f === this.owner && this.ownerGrace > 0 || f.isDead || f.isSpectator || f._portalWarp) continue;
      if (room && room.modeType === "team" && this.owner && f.team && f.team === this.owner.team) continue;
      if (room && room.isJuggernautRound && this.owner && f !== this.owner && !this.owner.isJuggernaut && !f.isJuggernaut) continue;
      if (this.hitTargets && this.hitTargets.includes(f.id)) continue;
      let hx = f.x, hy = f.y, isC = !!f.isCrouching, isJg = !!f.isJuggernaut;
      if (rewindMs > 0 && f !== this.owner && f._posHist && f._posHist.length > 0) {
        const hist = samplePosHistory(f._posHist, nowRew);
        if (hist) {
          hx = hist.x;
          hy = hist.y;
          if (hist.c !== void 0) isC = !!hist.c;
          if (hist.jg !== void 0) isJg = !!hist.jg;
        }
      }
      const hb = getFighterHurtbox(hx, hy, isC, isJg);
      const fx = hb.x, fy = hb.y, fw = hb.w, fh = hb.h;
      if (this.x < fx + fw && this.x + this.w > fx && this.y < fy + fh && this.y + this.h > fy) {
        if (checkParry(f, this)) {
          if (room) {
            room.io.to(room.id).emit("sfx", { type: "parry", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            room.io.to(room.id).emit("vfx", { type: "parry", x: this.x, y: this.y });
          }
          return false;
        }
        if (f.anim === "punch" && f.animT > 5 && this.type !== "beam" && this.type !== "punch" && this.type !== "melee_sword" && this.type !== "hammer_swing") {
          if (this.type === "harpoon_hook") {
            this.dead = true;
            if (this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
              this.owner._harpoon = { phase: "missed", x: this.x, y: this.y, reelMs: 0 };
            }
            if (room) {
              room.io.to(room.id).emit("sfx", { type: "parry", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
              room.io.to(room.id).emit("vfx", { type: "parry", x: this.x, y: this.y });
            }
            return true;
          }
          this.dx *= -1.5;
          this.dy *= -1.5;
          this.angle = Math.atan2(this.dy, this.dx);
          this.owner = f;
          this.dmg *= 1.5;
          this._parried = true;
          if (room) {
            room.io.to(room.id).emit("sfx", { type: "parry", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            room.io.to(room.id).emit("vfx", { type: "parry", x: this.x, y: this.y });
          }
          return false;
        }
        let isHeadshot = false;
        let isLegshot = false;
        const noHeadshot = this.noHeadshot || this.type === "blood_bolt" || this.isPunch && this.owner && this.owner.perk === "martial_artist";
        const fH = fh;
        const headH = hb.headH;
        const hitCenterY = this.y + (this.h || 0) * 0.5;
        const relY = (hitCenterY - fy) / fH;
        const isRangedHit = !this.isPunch && this.type !== "blood_bolt" && this.type !== "melee_sword" && this.type !== "melee_javelin" && this.type !== "melee_javelin_throw" && this.type !== "missile" && this.type !== "grenade" && this.type !== "freeze";
        if (!noHeadshot && hitCenterY <= fy + headH) {
          isHeadshot = true;
        } else if (isRangedHit && !isC && relY >= hb.legRatio) {
          isLegshot = true;
        }
        const isSpleef = room && room.currentStage && room.currentStage.mutator === "spleef";
        const hsMult = this.isPunch ? 1.4 : 2;
        const rawFinalDmg = isHeadshot ? Math.round(this.dmg * hsMult) : isLegshot && this.dmg > 0 ? Math.max(1, Math.round(this.dmg * 0.7)) : this.dmg;
        const finalDmg = isSpleef ? 0 : rawFinalDmg;
        if (f) f._revealUntil = performance.now() + 1e3;
        let curHp = f.health !== void 0 ? f.health : f.hp;
        if (isNaN(curHp) || curHp === void 0) curHp = 0;
        const isWarmup = room && (room.modeType === "ffa" || room.modeType === "deathmatch") && room.state === "WAITING_FOR_PLAYERS";
        if (!isWarmup && curHp - finalDmg <= 0 && !f.isDead && finalDmg > 0 && this.owner) {
          this.owner.kills++;
          if (room && typeof room.announceKill === "function") {
            const isMeleeKill = !!(this.isPunch || this.type === "melee_sword" || this.type === "melee_javelin");
            room.announceKill(this.owner, f, { isHeadshot, isMelee: isMeleeKill });
          }
        }
        if (this.type === "melee_javelin_throw") {
          if (!this.hitTargets) this.hitTargets = [];
          this.hitTargets.push(f.id);
          if (f.dx !== void 0) {
            f.dx += Math.cos(this.angle) * 15;
            f.dy -= 5;
          }
        }
        if (this.hitTargets) this.hitTargets.push(f.id);
        this.hit(f, room, fighters, boxes, isHeadshot, pickups, onEvent, isLegshot);
        if (this.type === "melee_javelin_throw") return false;
        return true;
      }
    }
    if (room && room.projectiles && !this.dead) {
      const myCX = this.x + (this.w || 6) * 0.5;
      const myCY = this.y + (this.h || 6) * 0.5;
      const myR = Math.max(this.w || 6, this.h || 6) * 0.5;
      for (let pi = 0; pi < room.projectiles.length; pi++) {
        const other = room.projectiles[pi];
        if (!other || other === this || other.dead) continue;
        if (other.type !== "missile" && other.type !== "grenade" && other.type !== "freeze") continue;
        if (other.owner && this.owner && other.owner === this.owner) continue;
        const oCX = other.x + (other.w || 12) * 0.5;
        const oCY = other.y + (other.h || 12) * 0.5;
        const hitR = 16 + myR;
        const ddx = myCX - oCX, ddy = myCY - oCY;
        if (ddx * ddx + ddy * ddy <= hitR * hitR) {
          if (this.owner) other.owner = this.owner;
          other.hit(null, room, fighters, boxes, false, pickups, onEvent);
          if (room.io) {
            room.io.to(room.id).emit("sfx", { type: "midair_intercept", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            room.io.to(room.id).emit("vfx", { type: "parry", x: oCX, y: oCY });
          }
          this.dead = true;
          return true;
        }
      }
    }
    for (const b of boxes) {
      if (b.hp <= 0) continue;
      if (this.hitTargets && this.hitTargets.includes("box_" + b.id)) continue;
      if (this.x < b.x + b.w && this.x + this.w > b.x && this.y < b.y + b.h && this.y + this.h > b.y) {
        if (this.hitTargets) this.hitTargets.push("box_" + b.id);
        if (this.type === "harpoon_hook") {
          b.hp -= this.dmg || 12;
          b.dx = (b.dx || 0) + Math.cos(this.angle) * 2.5;
          this.dead = true;
          if (this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
            if (!b.broken && b.hp > 0) {
              this.owner._harpoon = {
                phase: "latched_wall",
                x: b.x + (b.w || 40) * 0.5,
                y: b.y + (b.h || 40) * 0.5,
                boxRef: b,
                expiresAt: Date.now() + (WEAPONS.harpoon.windowMs || 2000)
              };
            } else {
              this.owner._harpoon = { phase: "missed", x: this.x, y: this.y, reelMs: 0 };
            }
          }
          if (room && room.io) {
            room.io.to(room.id).emit("sfx", { type: "knife_hitwall", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            room.io.to(room.id).emit("vfx", { type: "hit", x: this.x, y: this.y, col: "wall", pType: this.type });
          }
          return true;
        }
        if (this.type === "melee_javelin_throw") {
          b.hp = 0;
          this.hit(b, room, fighters, boxes, false, pickups, onEvent);
          if (pickups && room) {
            const jx = (this.prevX !== void 0 ? this.prevX : this.x) + (this.w || 0) * 0.5;
            const jy = (this.prevY !== void 0 ? this.prevY : this.y) + (this.h || 0) * 0.5;
            const jp = new WeaponPickup("javelin", jx, jy, -(this.dx || 0) * 0.14, -2.8, null, 1);
            jp._bonusApplied = true;
            jp.angle = this.angle;
            jp.roomRef = room;
            jp._spawnSafeUntil = Date.now() + 260;
            if (room._createP2BodyForPickup) {
              room._createP2BodyForPickup(jp);
              jp.useP2 = true;
            }
            pickups.push(jp);
          }
          return true;
        }
        if (this.type === "grenade" && room) room.io.to(room.id).emit("sfx", { type: "grenade_hit", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        this.hit(b, room, fighters, boxes, false, pickups, onEvent);
        return true;
      }
    }
    if (pickups && this.type !== "harpoon_hook") {
      const nowMs = Date.now();
      for (const p of pickups) {
        if (p._spawnSafeUntil && nowMs < p._spawnSafeUntil) continue;
        if (this.x < p.x + p.w && this.x + this.w > p.x && this.y < p.y + p.h && this.y + this.h > p.y) {
          if (this.type === "melee_ninja_star") {
            if (p.type === "ninjaStar" && (p.ammo || 1) < 3) {
              p.ammo = (p.ammo || 1) + 1;
              p._bonusApplied = true;
              if (room && room.io) {
                const hx = Math.round(p.x + (p.w || 20) * 0.5);
                const hy = Math.round(p.y + (p.h || 20) * 0.5);
                room.io.to(room.id).emit("sfx", { type: "ninjastar_wall", x: hx, y: hy });
                room.io.to(room.id).emit("vfx", { type: "hit", x: hx, y: hy, col: "wall", pType: this.type });
              }
              this.dead = true;
              return true;
            }
            if (!p.stuck) {
              p.dx = Math.max(-4, Math.min(4, (p.dx || 0) + Math.max(-2.5, Math.min(2.5, this.dx * 0.08))));
              p.dy = Math.max(-3, (p.dy || 0) - 1.2);
            }
            continue;
          }
          if (this.type === "melee_javelin_throw") {
            if (!p.stuck) {
              p.dx = Math.max(-4, Math.min(4, (p.dx || 0) + Math.max(-2.5, Math.min(2.5, this.dx * 0.08))));
              p.dy = Math.max(-3, (p.dy || 0) - 1.2);
            }
            continue;
          }
          p.dx = Math.max(-4, Math.min(4, (p.dx || 0) + Math.max(-2.5, Math.min(2.5, this.dx * 0.08))));
          p.dy = Math.max(-3, (p.dy || 0) - 1.2);
          if (this.type === "grenade" && room) room.io.to(room.id).emit("sfx", { type: "grenade_hit", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          this.hit(null, room, fighters, boxes, false, pickups, onEvent);
          return true;
        }
      }
    }
    const ice = currentStage && currentStage._iceTerrain && currentStage._iceTerrain.hasIce ? currentStage._iceTerrain : null;
    if (ice) {
      const hx = this.x + (this.w || 4) / 2;
      const hy = this.y + (this.h || 4) / 2;
      const isMelee = this.type === "punch" || this.type === "sword" || this.type === "melee_sword" || this.type === "melee_javelin";
      const prevHitIce = isMelee && this.prevX !== void 0 && ice.overlapsRect(this.prevX, this.prevY, this.w || 10, this.h || 10);
      const curHitIce = isMelee ? ice.overlapsRect(this.x, this.y, this.w || 10, this.h || 10) : ice.isSolid(hx, hy);
      const hitIce = curHitIce || prevHitIce;
      if (hitIce) {
        if (this.type === "harpoon_hook") {
          if (this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
            this.owner._harpoon = {
              phase: "latched_wall",
              x: hx,
              y: hy,
              platRef: null,
              onIce: true,
              expiresAt: Date.now() + (WEAPONS.harpoon.windowMs || 2000)
            };
          }
          if (room && room.io) {
            room.io.to(room.id).emit("sfx", { type: "knife_hitwall", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            room.io.to(room.id).emit("vfx", { type: "hit", x: this.x, y: this.y, col: "wall", pType: this.type });
          }
          this.dead = true;
          return true;
        }
        const carveX = prevHitIce ? this.prevX + (this.w || 10) / 2 : hx;
        const carveY = prevHitIce ? this.prevY + (this.h || 10) / 2 : hy;
        let r = 20;
        if (this.type === "punch") r = this.isHeavy ? 34 : 28;
        else if (this.type === "sword" || this.type === "melee_sword") r = 38;
        else if (this.type === "pellet") r = 26;
        else if (this.dmg >= 50) r = 30;
        else if (this.dmg >= 25) r = 24;
        const seed = Math.round((carveX * 7 + carveY * 13) % 997 + 1);
        ice.carveCircle(carveX, carveY, r, seed);
        if (room) {
          room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          room.io.to(room.id).emit("vfx", { type: "ice_carve", x: Math.round(carveX), y: Math.round(carveY), r, s: seed });
        }
        if (this.type === "grenade" && room) room.io.to(room.id).emit("sfx", { type: "grenade_hit", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        this.hit(null, room, fighters, boxes, false, pickups, onEvent);
        return true;
      }
    }
    for (const p of getActivePlatforms(currentStage.platforms)) {
      if (p.type === "cloud") continue;
      if (ice && (p.type === "glass" || p.breakable)) continue;
      if (p.type === "bumper") {
        const bx = p.x + (p.w || (p.r || 30) * 2) / 2;
        const by = p.y + (p.h || (p.r || 30) * 2) / 2;
        const br = p.r || Math.min(p.w || 60, p.h || 60) / 2;
        const px = this.x + (this.w || 4) / 2;
        const py = this.y + (this.h || 4) / 2;
        const dist = Math.hypot(px - bx, py - by);
        if (dist <= br + 4 && dist > 0.01) {
          if (this.type === "harpoon_hook") {
            this.dead = true;
            if (this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
              this.owner._harpoon = { phase: "missed", x: this.x, y: this.y, reelMs: 0 };
            }
            if (room && room.io) {
              room.io.to(room.id).emit("sfx", { type: "bounce", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
              room.io.to(room.id).emit("vfx", { type: "bumper_hit", x: bx, y: by, r: br, col: p.col || "#f43f5e" });
            }
            return true;
          }
          const nx = (px - bx) / dist;
          const ny = (py - by) / dist;
          const dot = this.dx * nx + this.dy * ny;
          if (dot < 0) {
            let ndx = (this.dx - 2 * dot * nx) * 1.12;
            let ndy = (this.dy - 2 * dot * ny) * 1.12;
            const nSpd = Math.hypot(ndx, ndy);
            const maxSpd = Math.min(38, Math.max(14, (this._baseSpeed || nSpd) * 1.5));
            if (nSpd > maxSpd && nSpd > 0.01) {
              const s = maxSpd / nSpd;
              ndx *= s;
              ndy *= s;
            }
            this.dx = ndx;
            this.dy = ndy;
            this.angle = Math.atan2(this.dy, this.dx);
            this.x = bx + nx * (br + 7) - (this.w || 4) / 2;
            this.y = by + ny * (br + 7) - (this.h || 4) / 2;
            this.prevX = this.x;
            this.prevY = this.y;
            this.ownerGrace = 0;
            this._bumperBounces = (this._bumperBounces || 0) + 1;
            if (this._bumperBounces <= 2) {
              if (this.type === "pellet") {
                this.life = Math.max(this.life, 30);
              } else if (this.type === "bullet" || this.type === "bolt" || this.type === "melee_bow_arrow") {
                this.life = Math.max(this.life, 45);
              }
            }
            if (room) {
              room.io.to(room.id).emit("sfx", { type: "bounce", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
              room.io.to(room.id).emit("vfx", { type: "bumper_hit", x: bx, y: by, r: br, col: p.col || "#f43f5e" });
            }
            return true;
          }
        }
        continue;
      }
      let hitPlat = false;
      if (p.type === "rotating" && p._rotAngle) {
        const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
        const bx = this.x + (this.w || 4) / 2 - cx;
        const by = this.y + (this.h || 4) / 2 - cy;
        const c = Math.cos(-p._rotAngle), s = Math.sin(-p._rotAngle);
        const lx = bx * c - by * s;
        const ly = bx * s + by * c;
        hitPlat = Math.abs(lx) <= p.w / 2 + (this.w || 4) / 2 && Math.abs(ly) <= p.h / 2 + (this.h || 4) / 2;
      } else {
        hitPlat = this.x + this.w > p.x && this.x < p.x + p.w && this.y + this.h > p.y && this.y < p.y + p.h;
      }
      if (hitPlat) {
        if (this.type === "harpoon_hook") {
          if (this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
            const hx = this.x + (this.w || 4) * 0.5;
            const hy = this.y + (this.h || 4) * 0.5;
            const pcx = p.x + (p.w || 50) * 0.5;
            const pcy = p.y + (p.h || 10) * 0.5;
            const th = p.type === "rotating" ? (p._rotAngle || 0) : 0;
            const rc = Math.cos(-th), rs = Math.sin(-th);
            const rx = hx - pcx, ry = hy - pcy;
            this.owner._harpoon = {
              phase: "latched_wall",
              x: hx,
              y: hy,
              platRef: p,
              localX: rx * rc - ry * rs,
              localY: rx * rs + ry * rc,
              expiresAt: Date.now() + (WEAPONS.harpoon.windowMs || 2000)
            };
          }
          if (room && room.io) {
            room.io.to(room.id).emit("sfx", { type: "knife_hitwall", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
            room.io.to(room.id).emit("vfx", { type: "hit", x: this.x, y: this.y, col: "wall", pType: this.type });
          }
          this.dead = true;
          return true;
        }
        if (p.breakable || p.type === "glass") {
          const hitX = this.x + (this.w || 4) / 2;
          const hitY = this.y + (this.h || 4) / 2;
          const isMeleeDig = this.type === "punch" || this.type === "sword" || this.type === "melee_sword";
          const dmg = isMeleeDig ? 45 : Math.max(15, this.dmg || 15);
          const holeW = isMeleeDig ? 74 : dmg >= 60 ? 82 : 66;
          carveGlassPlatform(currentStage.platforms, p, hitX, hitY, holeW, dmg, room);
        }
        if ((this.type === "melee_ninja_star" || this.type === "melee_javelin_throw") && room && pickups) {
          const pickupType = this.type === "melee_ninja_star" ? "ninjaStar" : "javelin";
          const px = (this.prevX || this.x) + (this.w || 0) / 2;
          const py = (this.prevY || this.y) + (this.h || 0) / 2;
          const pickup = new WeaponPickup(pickupType, px, py, 0, 0, null, 1);
          pickup._bonusApplied = true;
          pickup.angle = this.angle;
          pickup.stuck = true;
          pickup._stuckPlat = p;
          if (p.type === "rotating" || p.rotSpeed) {
            const pcx = p.x + (p.w || 50) / 2, pcy = p.y + (p.h || 20) / 2;
            const a0 = p._rotAngle || 0;
            const relX = pickup.x + pickup.w / 2 - pcx;
            const relY = pickup.y + pickup.h / 2 - pcy;
            const c = Math.cos(-a0), s = Math.sin(-a0);
            pickup._stuckLX = relX * c - relY * s;
            pickup._stuckLY = relX * s + relY * c;
            pickup._stuckRelA = pickup.angle - a0;
          } else {
            pickup._stuckOffX = pickup.x - p.x;
            pickup._stuckOffY = pickup.y - p.y;
          }
          pickup.roomRef = room;
          pickups.push(pickup);
          const sfxType = this.type === "melee_javelin_throw" ? "knife_hitwall" : "ninjastar_wall";
          room.io.to(room.id).emit("sfx", { type: sfxType, x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          room.io.to(room.id).emit("vfx", { type: "hit", x: this.x + (this.w || 0) / 2, y: this.y + (this.h || 0) / 2, col: "wall", pType: this.type });
          this.dead = true;
          return true;
        }
        if (this.type === "grenade" && room) room.io.to(room.id).emit("sfx", { type: "grenade_hit", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        this.hit(null, room, fighters, boxes, false, pickups, onEvent);
        return true;
      }
    }
    return false;
  }
  hit(target, room, fighters, boxes, isHeadshot, pickups, onEvent, isLegshot = false) {
    if (room) {
      const isFighterTarget = !!(target && target.health !== void 0);
      room.io.to(room.id).emit("vfx", {
        type: "hit",
        x: this.x + (this.w || 0) / 2,
        y: this.y + (this.h || 0) / 2,
        col: isFighterTarget ? "blood" : "wall",
        targetId: isFighterTarget ? target.id : null,
        pType: this.type,
        hs: isHeadshot ? 1 : 0
      });
      if (["punch", "melee_sword", "melee_javelin"].includes(this.type) && (!target || target.hp !== void 0)) {
        room.io.to(room.id).emit("sfx", { type: "knife_hitwall", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      }
      if (this.type === "melee_bow_arrow") {
        room.io.to(room.id).emit("sfx", { type: "bow_hit", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      }
    }
    if (isHeadshot && room && target) {
      if (!(this.type === "punch" && this.isHeavy)) {
        room.io.to(room.id).emit("sfx", { type: "headshot", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
      }
    }
    if (target && target.health !== void 0) {
      if (target.buffAegis) {
        target.buffAegis = false;
        if (room) {
          room.io.to(room.id).emit("sfx", { type: "aegis_break", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          room.io.to(room.id).emit("vfx", { type: "aegis_break", x: target.x + 16, y: target.y + 25 });
        }
        this.dead = true;
        return;
      }
    }
    if (target) {
      const isSpleef = room && room.currentStage && room.currentStage.mutator === "spleef";
      const hsMult = this.isPunch ? 1.4 : 2;
      let dmgToApply = isHeadshot ? Math.round(this.dmg * hsMult) : isLegshot && this.dmg > 0 ? Math.max(1, Math.round(this.dmg * 0.7)) : this.dmg;
      if (isSpleef && target.health !== void 0) {
        dmgToApply = 0;
        if (target.dx !== void 0) {
          target.dx += Math.cos(this.angle || 0) * 6;
          target.dy = Math.min(target.dy || 0, -2.5);
        }
      }
      if (this.owner && this.owner.perk === "assassin" && this.isPunch) {
        const targetFacing = target.facing || 1;
        const attackSide = Math.sign((this.owner.x || 0) - (target.x || 0));
        if (attackSide === -targetFacing) dmgToApply = Math.round(dmgToApply * 1.75);
      }
      if (typeof target.takeDamage === "function") {
        const wasDead = target.isDead;
        target.takeDamage(dmgToApply, room);
        if (target.isDead && !wasDead && this.owner) {
          this.owner.kills++;
          if (this.owner.id && room) {
          }
        }
        if (this.owner && this.owner.id && onEvent) {
          onEvent("dmg", Math.round(dmgToApply), this.owner.id);
        }
      } else {
        let curHp = target.health !== void 0 ? target.health : target.hp;
        if (isNaN(curHp) || curHp === void 0) curHp = 0;
        const newHp = Math.max(0, curHp - dmgToApply);
        if (target.health !== void 0) {
          target.health = newHp;
          if (!isHeadshot && target.health > 0 && room && dmgToApply >= 25) {
            const nowMs = Date.now();
            if (!target._lastDmgSfxAt || nowMs - target._lastDmgSfxAt >= 850) {
              target._lastDmgSfxAt = nowMs;
              room.io.to(room.id).emit("sfx", { type: "damage", x: Math.round((target.x || 0) + (target.w || 32) * 0.5), y: Math.round((target.y || 0) + (target.h || 50) * 0.5) });
            }
          }
          if (this.owner && this.owner.id && onEvent) {
            onEvent("dmg", Math.round(dmgToApply), this.owner.id);
          }
          if (curHp > 0 && newHp <= 0 && this.owner && this.owner.perk === "vampire") {
            this.owner.health = Math.min(this.owner.maxHealth, this.owner.health + 15);
          }
          if (dmgToApply > 0 && room && pickups && fighters) {
            if (room.modeType === "deathmatch") {
              // In Deathmatch, avoid cluttering the floor with blood orbs; give Vampire direct lifesteal on hit
              if (this.owner && this.owner !== target && !this.owner.isDead && this.owner.perk === "vampire") {
                this.owner.health = Math.min(this.owner.maxHealth || 100, (this.owner.health || 0) + Math.round(dmgToApply * 0.14));
              }
            } else {
              const hasEnemyVamp = fighters.some(
                (f) => f !== target && !f.isDead && !f.isSpectator && f.perk === "vampire" && !(room.modeType === "team" && f.team && target.team && f.team === target.team)
              );
              if (hasEnemyVamp) {
                target._bloodDmgAcc = (target._bloodDmgAcc || 0) + dmgToApply;
                while (target._bloodDmgAcc >= 50) {
                  target._bloodDmgAcc -= 50;
                  const orb = new WeaponPickup("blood_orb", target.x + 16, target.y + 18, (Math.random() - 0.5) * 4.5, -4.5);
                  orb.w = 18;
                  orb.h = 18;
                  orb.orbTeam = target.team || null;
                  orb.orbSourceId = target.id || null;
                  orb.expiresAt = Date.now() + 12e3;
                  orb.roomRef = room;
                  pickups.push(orb);
                  if (room._createP2BodyForPickup) {
                    room._createP2BodyForPickup(orb);
                    orb.useP2 = true;
                  }
                }
              }
            }
          }
          if (this.type === "blood_bolt" && !this._parried && this.owner && !this.owner.isDead && this.owner !== target) {
            const retHp = WEAPONS.blood_staff && WEAPONS.blood_staff.hpReturn || 10;
            const prevOwnerHp = this.owner.health || 0;
            this.owner.health = Math.min(this.owner.maxHealth || 100, prevOwnerHp + retHp);
            const actualHeal = Math.round(this.owner.health - prevOwnerHp);
            if (room && room.io) {
              room.io.to(room.id).emit("vfx", { type: "blood_return", x1: Math.round(target.x + 16), y1: Math.round(target.y + 25), targetId: this.owner.id, heal: actualHeal });
            }
          }
          if (this.type === "harpoon_hook" && this.owner && this.owner._harpoon && this.owner._harpoon.projId === this.id) {
            if (newHp > 0 && !target.isDead) {
              this.owner._harpoon = {
                phase: "latched_fighter",
                targetId: target.id,
                x: target.x + (target.w || 32) * 0.5,
                y: target.y + (target.h || 50) * 0.5,
                expiresAt: Date.now() + (WEAPONS.harpoon.windowMs || 2000)
              };
            } else {
              this.owner._harpoon = null;
            }
          }
          if (this.type === "punch" && this.isHeavy && room) {
            room.io.to(room.id).emit("sfx", { type: "knife_stab", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          }
        } else if (target.hp !== void 0) target.hp = newHp;
      }
      if (target.health !== void 0 && !isSpleef) {
        let kb = this.hitKb || 0;
        if (!kb && this.type === "melee_sword") kb = WEAPONS.sword && WEAPONS.sword.hitKb || 10;
        else if (!kb && this.type === "melee_javelin") kb = WEAPONS.javelin && WEAPONS.javelin.hitKb || 9;
        else if (!kb && this.type === "melee_bow_arrow") kb = WEAPONS.bow && WEAPONS.bow.hitKb || 4.5;
        if (kb > 0) {
          const ang = this.angle || Math.atan2(this.dy || 0, this.dx || 1);
          const upLift = this.upLift !== null && this.upLift !== void 0
            ? this.upLift
            : (this.type === "melee_sword" || this.type === "melee_javelin" ? -3 : kb >= 8 ? -2.2 : -0.8);
          applyFighterKnockback(target, Math.cos(ang) * kb, Math.sin(ang) * kb * 0.45 + upLift, room, false);
        }
      }
      if (this.isPunch && this.isHeavy && this.owner && this.owner.perk === "martial_artist" && target.weapon) {
        const nowMs = Date.now();
        if ((!target._disarmImmuneUntil || nowMs >= target._disarmImmuneUntil) && typeof target.throwWeapon === "function" && room) {
          target._disarmImmuneUntil = nowMs + 5e3;
          target.throwWeapon(room, true);
          room.io.to(room.id).emit("sfx", { type: "disarm", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        }
      }
    }
    if (target && this.stun) {
      target.iceTimer = Math.max(target.iceTimer || 0, 60);
    }
    if (this.type === "missile" || this.type === "freeze" || this.type === "grenade") {
      const weaponKey = this.type === "missile" ? "rocket" : this.type;
      let area = WEAPONS[weaponKey] ? WEAPONS[weaponKey].area : 120;
      if (this.owner && this.owner.perk === "demolition") area *= 1.2;
      if (this.type === "missile" && room) {
        if (this.owner && !this.owner.isDead && this.owner.perk !== "demolition") {
          const ownerCX = this.owner.isJuggernaut ? this.owner.x + 18 : this.owner.x + 16;
          const ownerCY = this.owner.isJuggernaut ? this.owner.y + 42 : this.owner.y + 25;
          const ownerDist = Math.hypot(ownerCX - this.x, ownerCY - this.y);
          if (ownerDist < 120) {
            const selfDmg = Math.round(35 * (1 - ownerDist / 120));
            this.owner.health = Math.max(0, this.owner.health - selfDmg);
          }
        }
        const SHRAPNEL_COUNT = 8;
        const SHRAPNEL_DMG = 18;
        for (let i = 0; i < SHRAPNEL_COUNT; i++) {
          const angle = Math.PI * 2 / SHRAPNEL_COUNT * i + (Math.random() - 0.5) * 0.4;
          const speed = 9 + Math.random() * 6;
          room.projectiles.push(new Projectile(this.owner, {
            x: this.x,
            y: this.y,
            dx: Math.cos(angle) * speed,
            dy: Math.sin(angle) * speed,
            dmg: SHRAPNEL_DMG,
            col: "#ff6b35",
            type: "shrapnel",
            w: 6,
            h: 6,
            life: 42,
            angle,
            grav: 0.35,
            ownerGrace: 3
          }));
        }
      }
      if (room && room.currentStage && room.currentStage._iceTerrain && room.currentStage._iceTerrain.hasIce) {
        const blastR = Math.round(Math.max(46, area * 0.62));
        const seed = Math.round((this.x * 11 + this.y * 17) % 997 + 1);
        if (room.currentStage._iceTerrain.carveCircle(this.x, this.y, blastR, seed)) {
          room.io.to(room.id).emit("sfx", { type: "box_break", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          room.io.to(room.id).emit("vfx", { type: "ice_carve", x: Math.round(this.x), y: Math.round(this.y), r: blastR, s: seed });
        }
      } else if (room && room.currentStage && room.currentStage.platforms) {
        const snapshotPlats = room.currentStage.platforms.slice();
        for (const gp of snapshotPlats) {
          if (gp._broken || !(gp.breakable || gp.type === "glass")) continue;
          const closestX = Math.max(gp.x, Math.min(gp.x + gp.w, this.x));
          const closestY = Math.max(gp.y, Math.min(gp.y + gp.h, this.y));
          const gd = Math.hypot(closestX - this.x, closestY - this.y);
          if (gd < area * 0.9) {
            carveGlassPlatform(room.currentStage.platforms, gp, closestX, closestY, Math.round(area * 0.85), 80, room);
          }
        }
      }
      [...fighters, ...boxes].forEach((e) => {
        if (e.isDead || e.health !== void 0 && e.health <= 0 || e.hp !== void 0 && e.hp <= 0 || e.isSpectator) return;
        const isFighter = e.health !== void 0;
        if (isFighter && e.id && this.owner && e !== this.owner) {
          if (room && room.modeType === "team" && e.team && e.team === this.owner.team) return;
          if (room && room.isJuggernautRound && !this.owner.isJuggernaut && !e.isJuggernaut) return;
        }
        const eHb = isFighter ? getFighterHurtbox(e.x, e.y, !!e.isCrouching, !!e.isJuggernaut) : null;
        const centerX = isFighter ? (eHb.x + eHb.w * 0.5) : e.x + (e.w || 50) / 2;
        const centerY = isFighter ? (eHb.y + eHb.h * 0.5) : e.y + (e.h || 50) / 2;
        const d = Math.hypot(centerX - this.x, centerY - this.y);
        if (d < area) {
          if (isFighter && e.buffAegis && (this.type === "grenade" || this.type === "freeze" || (this.type === "missile" && e !== target && e !== this.owner))) {
            e.buffAegis = false;
            if (room && room.io) {
              room.io.to(room.id).emit("sfx", { type: "aegis_break", x: Math.round(centerX), y: Math.round(centerY) });
              room.io.to(room.id).emit("vfx", { type: "aegis_break", x: centerX, y: centerY });
            }
            return;
          }
          if (isFighter && (this.type === "missile" || this.type === "grenade")) {
            const maxBlastKb = this.type === "missile" ? 15 : 12;
            const blastKb = maxBlastKb * (1 - d / area);
            if (blastKb > 0.5) {
              const bAng = Math.atan2(centerY - this.y, centerX - this.x);
              applyFighterKnockback(e, Math.cos(bAng) * blastKb, Math.sin(bAng) * blastKb * 0.65 - 3.5 * (1 - d / area), room, false);
            }
          }
          if (this.type === "missile" && e !== target && e !== this.owner) {
            const splashDmg = Math.round(this.dmg * 0.85 * (1 - (d / area) * 0.65));
            let oldH = isFighter ? e.health : e.hp;
            if (isNaN(oldH) || oldH === void 0) oldH = 0;
            const isWarmup = room && (room.modeType === "ffa" || room.modeType === "deathmatch") && room.state === "WAITING_FOR_PLAYERS";
            const newHp = isFighter && isWarmup ? Math.max(1, oldH - splashDmg) : Math.max(0, oldH - splashDmg);
            if (isFighter) e.health = newHp;
            else if (e.hp !== void 0) e.hp = newHp;
            if (isFighter && oldH > 0 && newHp <= 0 && e.id && this.owner && e !== this.owner && splashDmg > 0) {
              this.owner.kills++;
              if (room && typeof room.announceKill === "function") room.announceKill(this.owner, e, {});
            }
            if (isFighter && this.owner && this.owner.id && onEvent) onEvent("dmg", splashDmg, this.owner.id);
          } else if (this.type === "grenade") {
            const dmg = this.dmg * (1 - d / area);
            let oldH = isFighter ? e.health : e.hp;
            if (e === this.owner && this.owner.perk === "demolition") return;
            if (isNaN(oldH) || oldH === void 0) oldH = 0;
            let newHp = Math.max(0, oldH - dmg);
            if (isFighter) e.health = newHp;
            else if (e.hp !== void 0) e.hp = newHp;
            if (isFighter && oldH > 0 && newHp <= 0 && e.id && e !== this.owner && this.dmg > 0) {
              this.owner.kills++;
              if (room && typeof room.announceKill === "function") room.announceKill(this.owner, e, {});
            }
            if (isFighter && this.owner && this.owner.id && onEvent) onEvent("dmg", Math.round(dmg), this.owner.id);
          } else if (this.type === "freeze") {
            if (isFighter && e.id) {
              e.iceTimer = 120;
              let oldH = e.health;
              let newHp = Math.max(0, oldH - this.dmg);
              e.health = newHp;
              if (oldH > 0 && newHp <= 0 && this.owner && this.dmg > 0) {
                this.owner.kills++;
                if (room && typeof room.announceKill === "function") room.announceKill(this.owner, e, {});
              }
              if (this.owner && this.owner.id && onEvent) onEvent("dmg", Math.round(this.dmg), this.owner.id);
            } else if (e.hp !== void 0) {
              e.hp = Math.max(0, e.hp - this.dmg);
            }
          }
        }
      });
      if (pickups) {
        pickups.forEach((p) => {
          const centerX = p.x + 20;
          const centerY = p.y + 12.5;
          const d = Math.hypot(centerX - this.x, centerY - this.y);
          if (d < area) {
            const force = (1 - d / area) * 15;
            const angle = Math.atan2(centerY - this.y, centerX - this.x);
            p.dx += Math.cos(angle) * force;
            p.dy += Math.sin(angle) * force - 5;
          }
        });
      }
      if (room) {
        let vfxType = "explosion";
        if (this.type === "freeze") vfxType = "freeze_explosion";
        else if (this.type === "grenade") vfxType = "grenade_explosion";
        room.io.to(room.id).emit("vfx", { type: vfxType, x: this.x, y: this.y });
        let sfxType = "explode";
        if (this.type === "freeze") sfxType = "freezer_explode";
        room.io.to(room.id).emit("sfx", { type: sfxType, x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        if (this.type === "freeze") {
          room.io.to(room.id).emit("sfx", { type: "frost_effect", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
        }
      }
    }
    if (!(this.type === "melee_javelin_throw" && target && target.health !== void 0)) {
      this.dead = true;
    }
  }
}
let _nextPickupId = 1;
let _nextBoxId = 1;
class WeaponPickup {
  constructor(type, x, y, dx = 0, dy = 0, ownerId = null, ammo = null) {
    this.id = _nextPickupId++;
    this.type = type;
    this.dx = dx;
    this.dy = dy;
    const wData = WEAPONS[type] || {};
    this.w = wData.w || 40;
    this.h = wData.h || 25;
    this.x = x - this.w / 2;
    this.y = y - this.h / 2;
    this.ownerId = ownerId;
    this.grace = 15;
    this.ammo = ammo !== null && ammo !== void 0 ? ammo : WEAPONS[type] ? WEAPONS[type].ammo : 0;
    this.angle = 0;
    this.da = ownerId !== null ? (Math.random() - 0.5) * 0.5 : 0;
    this.roomRef = null;
    this.hasSoundPlayed = false;
    this.spawnTime = Date.now();
    this.expiresAt = this.spawnTime + 2e4;
    this.mass = 1;
  }
  update(platforms, boxes, fighters, hazards, currentStage, allPickups, roomRef) {
    const isTeamWeapon = this.type !== "blood_orb" && !this.isCapsule && roomRef && roomRef.modeType === "team";
    const isPortalWeapon = this.type === "portal_blue" || this.type === "portal_orange";
    const expireTime = isTeamWeapon ? (this.spawnTime + 35e3) : this.expiresAt;
    if (!isPortalWeapon && !this.neverDespawn && expireTime && Date.now() > expireTime) {
      this.grace = -999;
      return;
    }
    if (this.stuck) {
      if (this._stuckPlat) {
        const sp = this._stuckPlat;
        if (sp._broken || sp._hidden) {
          this.stuck = false;
          this._stuckPlat = null;
        } else if (sp.type === "rotating" || sp.rotSpeed) {
          const pcx = sp.x + (sp.w || 50) / 2, pcy = sp.y + (sp.h || 20) / 2;
          const a = sp._rotAngle || 0;
          const c = Math.cos(a), s = Math.sin(a);
          const wx = pcx + (this._stuckLX || 0) * c - (this._stuckLY || 0) * s;
          const wy = pcy + (this._stuckLX || 0) * s + (this._stuckLY || 0) * c;
          this.x = wx - this.w / 2;
          this.y = wy - this.h / 2;
          this.angle = a + (this._stuckRelA || 0);
        } else {
          this.x = sp.x + (this._stuckOffX || 0);
          this.y = sp.y + (this._stuckOffY || 0);
        }
      }
      if (currentStage.hazard === "lava" && this.y > hazards.lavaY) this.grace = -999;
      return;
    }
    if (currentStage.hazard === "lava" && this.y > hazards.lavaY) {
      this.grace = -999;
      return;
    }
    if (this.grace > 0) this.grace--;
    if (this.ownerId !== null) {
      const throwSpd = this._p2body ? Math.hypot(this._p2body.velocity[0], this._p2body.velocity[1]) / 60 : Math.hypot(this.dx || 0, this.dy || 0);
      if (throwSpd < 4.5) {
        if (this.grace <= 0) this.ownerId = null;
      } else {
        const thrower = fighters.find((ff) => ff.id === this.ownerId);
        for (const f of fighters) {
          if (f.isDead || f.isSpectator || f.id === this.ownerId && this.grace > 0) continue;
          if (thrower && roomRef) {
            if (roomRef.modeType === "team" && thrower.team && f.team === thrower.team) continue;
            if (roomRef.isJuggernautRound && !thrower.isJuggernaut && !f.isJuggernaut) continue;
          }
          if (this.x < f.x + f.w && this.x + 40 > f.x && this.y < f.y + f.h + 20 && this.y + 25 > f.y - 10) {
            let isHeadshot = false;
            if (this.y >= f.y - 10 && this.y <= f.y + 15) {
              isHeadshot = true;
            }
            if (f.buffAegis) {
              f.buffAegis = false;
              if (this.roomRef) {
                this.roomRef.io.to(this.roomRef.id).emit("vfx", { type: "aegis_break", x: f.x + f.w / 2, y: f.y + f.h / 2 });
                this.roomRef.io.to(this.roomRef.id).emit("sfx", { type: "parry", x: Math.round(f.x + f.w / 2), y: Math.round(f.y + f.h / 2) });
              }
            } else {
              let curHp = f.health !== void 0 ? f.health : 0;
              const baseThrowDmg = this.type === "hammer" ? 30 : 20;
              f.health = Math.max(0, curHp - (isHeadshot ? baseThrowDmg * 2 : baseThrowDmg));
              if (isHeadshot && this.roomRef) {
                this.roomRef.io.to(this.roomRef.id).emit("sfx", { type: "headshot", x: Math.round(f.x + f.w / 2), y: Math.round(f.y + 10) });
              }
            }
            if (this._p2body) {
              this._p2body.velocity[0] *= -0.6;
              this._p2body.velocity[1] = -240;
            } else {
              this.dx = -this.dx * 0.6;
              this.dy = -4;
            }
            this.da = (Math.random() - 0.5) * 0.2;
            this.ownerId = null;
            break;
          }
        }
      }
    }
    if (platforms && platforms.length > 0) {
      const pcx = this.x + (this.w || 40) / 2;
      const pcy = this.y + (this.h || 25) / 2;
      const pr = Math.max(this.w || 40, this.h || 25) * 0.35;
      for (const plat of platforms) {
        if (!plat || plat.type !== "bumper") continue;
        const bx = plat.x + (plat.w || (plat.r || 30) * 2) / 2;
        const by = plat.y + (plat.h || (plat.r || 30) * 2) / 2;
        const br = plat.r || Math.min(plat.w || 60, plat.h || 60) / 2;
        const ddx = pcx - bx, ddy = pcy - by;
        const dist = Math.hypot(ddx, ddy);
        const minDist = br + pr;
        if (dist < minDist && dist > 0.01) {
          const nx = ddx / dist, ny = ddy / dist;
          const newCX = bx + nx * (minDist + 4);
          const newCY = by + ny * (minDist + 4);
          this.x = newCX - (this.w || 40) / 2;
          this.y = newCY - (this.h || 25) / 2;
          const pwr = plat.power || 17;
          if (this._p2body) {
            this._p2body.position[0] = newCX;
            this._p2body.position[1] = newCY;
            this._p2body.velocity[0] = nx * pwr * 48;
            this._p2body.velocity[1] = ny * pwr * 48;
            this._p2body.angularVelocity = (nx >= 0 ? 1 : -1) * 14;
          }
          this.dx = nx * pwr;
          this.dy = ny * pwr;
          this.da = nx >= 0 ? 0.35 : -0.35;
          if (roomRef) {
            roomRef.io.to(roomRef.id).emit("sfx", { type: "bounce", x: Math.round(bx), y: Math.round(by) });
            roomRef.io.to(roomRef.id).emit("vfx", { type: "bumper_hit", x: bx, y: by, r: br, col: plat.col || "#f43f5e" });
          }
          break;
        }
      }
    }
    if (this.useP2) {
      if (platforms && platforms.length > 0 && this._p2body) {
        const pw = this.w || 40;
        const ph = this.h || 25;
        const footY = this.y + ph;
        for (const plat of platforms) {
          if (!plat || plat._broken || plat._hidden) continue;
          const hasMove = !!(plat.dx || plat.dy);
          const hasBelt = plat.type === "conveyor" && !!plat.beltSpeed;
          if (!hasMove && !hasBelt) continue;
          if (this.x + pw > plat.x + 2 && this.x < plat.x + (plat.w || 80) - 2 && Math.abs(footY - plat.y) <= 12) {
            if (hasMove) {
              this.x += plat.dx || 0;
              this.y += plat.dy || 0;
              this._p2body.position[0] += plat.dx || 0;
              this._p2body.position[1] += plat.dy || 0;
            }
            if (hasBelt) {
              this.x += plat.beltSpeed;
              this._p2body.position[0] += plat.beltSpeed;
              this._p2body.velocity[0] = this._p2body.velocity[0] * 0.7 + plat.beltSpeed * 60 * 0.3;
            }
            break;
          }
        }
      }
      // Settle resting weapons flat horizontally (0 or PI) so they tip over naturally instead of balancing upright on end!
      if (this._p2body) {
        const pvx = this._p2body.velocity[0];
        const pvy = this._p2body.velocity[1];
        const pav = this._p2body.angularVelocity;
        if (Math.abs(pvx) < 55 && Math.abs(pvy) < 45 && Math.abs(pav) < 1.6) {
          const curA = this._p2body.angle || 0;
          const flatA = Math.round(curA / Math.PI) * Math.PI;
          const diffA = flatA - curA;
          if (Math.abs(diffA) > 0.04) {
            this._p2body.angle = curA + diffA * 0.16;
            this._p2body.angularVelocity *= 0.80;
          }
        }
      }
      const pIce = currentStage && currentStage._iceTerrain && currentStage._iceTerrain.hasIce ? currentStage._iceTerrain : null;
      if (pIce && this._p2body) {
        const vx0 = this._p2body.velocity[0];
        const vy0 = this._p2body.velocity[1];
        // Horizontal wall collision first (prevents thrown weapons entering vertical ice blocks)
        const midY = this.y + 3;
        const midH = Math.max(4, this.h - 8);
        if (vx0 >= 0 && pIce.overlapsRect(this.x + this.w - 4, midY, 6, midH)) {
          for (let push = 1; push <= 32; push++) {
            if (!pIce.overlapsRect(this.x - push + this.w - 3, midY, 4, midH)) {
              this.x -= push;
              this._p2body.position[0] = this.x + this.w / 2;
              break;
            }
          }
          this._p2body.velocity[0] = -Math.abs(vx0) * 0.35;
          this.dx = this._p2body.velocity[0] / 60;
        } else if (vx0 <= 0 && pIce.overlapsRect(this.x - 2, midY, 6, midH)) {
          for (let push = 1; push <= 32; push++) {
            if (!pIce.overlapsRect(this.x + push - 1, midY, 4, midH)) {
              this.x += push;
              this._p2body.position[0] = this.x + this.w / 2;
              break;
            }
          }
          this._p2body.velocity[0] = Math.abs(vx0) * 0.35;
          this.dx = this._p2body.velocity[0] / 60;
        }
        // Ceiling collision
        if (vy0 < 0 && pIce.overlapsRect(this.x + 2, this.y - 2, this.w - 4, 6)) {
          for (let drop = 1; drop <= 24; drop++) {
            if (!pIce.overlapsRect(this.x + 2, this.y + drop, this.w - 4, 2)) {
              this.y += drop;
              this._p2body.position[1] = this.y + this.h / 2;
              break;
            }
          }
          this._p2body.velocity[1] = Math.abs(vy0) * 0.25;
          this.dy = this._p2body.velocity[1] / 60;
        }
        // Floor collision (resting on top of ice)
        if (pIce.overlapsRect(this.x + 2, this.y + this.h - 4, this.w - 4, 8)) {
          for (let lift = 1; lift <= 24; lift++) {
            if (!pIce.overlapsRect(this.x + 2, this.y - lift + this.h - 2, this.w - 4, 2)) {
              this.y -= lift;
              this._p2body.position[1] = this.y + this.h / 2;
              break;
            }
          }
          const vy = this._p2body.velocity[1];
          if (vy > 140) {
            this._p2body.velocity[1] = -vy * 0.28;
            this._p2body.angularVelocity += this._p2body.velocity[0] * 4e-3 + (Math.random() - 0.5) * 1.2;
          } else if (vy > 0) {
            this._p2body.velocity[1] = 0;
            const a = this._p2body.angle || 0;
            const targetA = Math.round(a / Math.PI) * Math.PI;
            const diff = targetA - a;
            this._p2body.angle = a + diff * 0.18;
            this._p2body.angularVelocity *= 0.85;
          }
          this._p2body.velocity[0] *= 0.94;
          this.dx = this._p2body.velocity[0] / 60;
          this.dy = this._p2body.velocity[1] / 60;
        }
      }
      if (this.y > FLOOR_Y + 1500) {
        this.grace = -999;
      }
      return;
    }
    const prevY = this.y;
    const grav = (currentStage && currentStage.gravity || GRAVITY) * 0.6;
    this.dy += grav;
    this.x += this.dx;
    this.y += this.dy;
    this.angle += this.da;
    if (this.ownerId !== null) {
      this.dx *= 0.96;
    } else {
      this.dx *= 0.88;
      this.da *= 0.88;
    }
    if (allPickups) {
      for (const other of allPickups) {
        if (other === this) continue;
        resolveElasticCollision(this, other);
      }
    }
    for (const b of boxes) {
      if (b.hp <= 0) continue;
      resolveElasticCollision(this, b);
    }
    const platformList = getActivePlatforms(platforms);
    for (const ent of platformList) {
      resolveCircleAABBCollision(this, ent, ent.type === "thin", prevY);
      if (ent && (ent.dx || ent.dy || (ent.type === "conveyor" && ent.beltSpeed))) {
        const pw = this.w || 40;
        const ph = this.h || 25;
        if (this.x + pw > ent.x + 2 && this.x < ent.x + (ent.w || 80) - 2 && Math.abs((this.y + ph) - ent.y) <= 10) {
          if (ent.dx) this.x += ent.dx;
          if (ent.dy) this.y += ent.dy;
          if (ent.type === "conveyor" && ent.beltSpeed) this.x += ent.beltSpeed;
        }
      }
    }
    if (this.y > FLOOR_Y + 1500) {
      this.grace = -999;
    }
    if (Math.abs(this.dx) < 1 && Math.abs(this.dy) < 1) {
      this.da *= 0.8;
      const targetAngle = Math.round(this.angle / (Math.PI / 2)) * (Math.PI / 2);
      this.angle += (targetAngle - this.angle) * 0.2;
    }
  }
}
class Box {
  constructor(x, y, props = {}) {
    this.id = _nextBoxId++;
    this.hp = props.health || 50;
    this.loot = props.drop || props.loot || "random";
    this.w = 50;
    this.h = 50;
    this.x = x - this.w / 2;
    this.y = y - this.h / 2;
    this.dy = 0;
    this.dx = 0;
    this.angle = 0;
    this.da = 0;
    this.broken = false;
    this.mass = 3;
  }
  push(force, allBoxes) {
    if (this._p2body) {
      if (typeof this._p2body.wakeUp === "function") this._p2body.wakeUp();
      // Also wake adjacent/stacked crates so pushing one crate smoothly moves neighbors too
      if (allBoxes) {
        for (let i = 0; i < allBoxes.length; i++) {
          const ob = allBoxes[i];
          if (ob && ob !== this && !ob.broken && ob._p2body && typeof ob._p2body.wakeUp === "function") {
            if (Math.hypot(ob.x - this.x, ob.y - this.y) < 150) ob._p2body.wakeUp();
          }
        }
      }
      const isDash = Math.abs(force) >= 10;
      const maxVx = isDash ? 460 : 210;
      const nextVx = this._p2body.velocity[0] + force * (isDash ? 20 : 11);
      this._p2body.velocity[0] = Math.max(-maxVx, Math.min(maxVx, nextVx));
      const maxAv = isDash ? 4.2 : 1.8;
      const nextAv = this._p2body.angularVelocity + force * (isDash ? 0.11 : 0.045);
      this._p2body.angularVelocity = Math.max(-maxAv, Math.min(maxAv, nextAv));
    } else {
      this.dx += force / (this.mass * 1.6);
      this.da += force * 6e-4;
    }
  }
  update(platforms, allBoxes, hazards, currentStage, room) {
    if (this.hp > 0 && currentStage && hazards) {
      if (currentStage.hazard === "lava" && this.y + this.h >= hazards.lavaY) {
        this.hp = 0;
      } else if (currentStage.hazard === "saws" && (this.x < hazards.wallL + 26 || this.x + this.w > hazards.wallR - 26)) {
        this.hp = 0;
      }
    }
    if (this.hp <= 0) {
      if (!this.broken) {
        this.broken = true;
        if (room) {
          if (this._p2body && room.physicsWorld) {
            room.physicsWorld.removeBody(this._p2body);
            if (room._p2Bodies) room._p2Bodies.delete(this);
            this._p2body = null;
            // Wake nearby sleeping stacked crates so towers crumble immediately when a base crate breaks!
            for (const ob of allBoxes || []) {
              if (ob && ob !== this && !ob.broken && ob._p2body && typeof ob._p2body.wakeUp === "function") {
                if (Math.hypot(ob.x - this.x, ob.y - this.y) < 220) ob._p2body.wakeUp();
              }
            }
          }
          room.io.to(room.id).emit("sfx", { type: this.tnt ? "explode" : "box_break", x: Math.round(this.x || 0), y: Math.round(this.y || 0) });
          room.io.to(room.id).emit("vfx", { type: this.tnt ? "explosion" : "box_fragments", x: this.x + 25, y: this.y + 25 });
          if (this.tnt) {
            const tcx = this.x + 25, tcy = this.y + 25;
            for (const f of room.fighters || []) {
              if (f.isDead || f.isSpectator) continue;
              const d = Math.hypot(f.x + f.w / 2 - tcx, f.y + f.h / 2 - tcy);
              if (d < 135) {
                const falloff = 1 - d / 135;
                if (f.buffAegis) {
                  f.buffAegis = false;
                  room.io.to(room.id).emit("vfx", { type: "aegis_break", x: f.x + f.w / 2, y: f.y + f.h / 2 });
                  room.io.to(room.id).emit("sfx", { type: "parry", x: Math.round(f.x + f.w / 2), y: Math.round(f.y + f.h / 2) });
                } else {
                  f.health = Math.max(0, f.health - Math.round(65 * falloff));
                }
                const ang = Math.atan2(f.y + f.h / 2 - tcy, f.x + f.w / 2 - tcx);
                f.dx += Math.cos(ang) * 14 * falloff;
                f.dy += Math.sin(ang) * 12 * falloff - 4;
              }
            }
            for (const ob of room.boxes || []) {
              if (ob === this || ob.broken || ob.hp <= 0) continue;
              const d = Math.hypot(ob.x + 25 - tcx, ob.y + 25 - tcy);
              if (d < 145) ob.hp = 0;
            }
            if (room.currentStage && room.currentStage._iceTerrain && room.currentStage._iceTerrain.hasIce) {
              const blastR = 84;
              const seed = Math.round((tcx * 11 + tcy * 17) % 997 + 1);
              if (room.currentStage._iceTerrain.carveCircle(tcx, tcy, blastR, seed)) {
                room.io.to(room.id).emit("sfx", { type: "ice_shatter", x: Math.round(tcx), y: Math.round(tcy) });
                room.io.to(room.id).emit("vfx", { type: "ice_carve", x: Math.round(tcx), y: Math.round(tcy), r: blastR, s: seed });
              }
            } else if (room.currentStage && room.currentStage.platforms) {
              const snapshotPlats = room.currentStage.platforms.slice();
              for (const gp of snapshotPlats) {
                if (gp._broken || !(gp.breakable || gp.type === "glass")) continue;
                const closestX = Math.max(gp.x, Math.min(gp.x + gp.w, tcx));
                const closestY = Math.max(gp.y, Math.min(gp.y + gp.h, tcy));
                if (Math.hypot(closestX - tcx, closestY - tcy) < 120) {
                  carveGlassPlatform(room.currentStage.platforms, gp, closestX, closestY, 110, 80, room);
                }
              }
            }
          }
          if (this.loot !== "none" && room.pickups) {
            let dropType = this.loot;
            if (currentStage && currentStage.noDrops && currentStage.mutator !== "conveyor_factory") {
              dropType = currentStage.defaultWeapon || null;
            } else if (dropType === "random" || !dropType) {
              let weaponKeys = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].mapOnly);
              if (currentStage && currentStage.onlyDrops) {
                weaponKeys = currentStage.onlyDrops;
              }
              dropType = weaponKeys[Math.floor(Math.random() * weaponKeys.length)];
            }
            if (dropType) {
              const hopDx = (Math.random() - 0.5) * 2.8;
              const pickup = new WeaponPickup(dropType, this.x + 25, this.y + 14, hopDx, -5.4);
              pickup.da = (Math.random() > 0.5 ? 1 : -1) * 2.4;
              pickup._spawnSafeUntil = Date.now() + 500;
              pickup.roomRef = room;
              room.pickups.push(pickup);
              if (room._createP2BodyForPickup) {
                room._createP2BodyForPickup(pickup);
                pickup.useP2 = true;
              }
            }
          }
        }
      }
      return;
    }
    if (this.useP2) {
      if (this._p2body && currentStage && currentStage.platforms && (!room || room.countdown <= 0)) {
        for (const plat of currentStage.platforms) {
          if (plat.type === "conveyor" && plat.beltSpeed) {
            if (this.x + this.w > plat.x && this.x < plat.x + plat.w && Math.abs(this.y + this.h - plat.y) <= 14) {
              if (typeof this._p2body.wakeUp === "function") this._p2body.wakeUp();
              const targetVx = plat.beltSpeed * 60;
              // Drive via pure velocity (no teleporting position[0]) so blocked crates never create reverse solver bounce into stacked crates!
              if ((targetVx > 0 && this._p2body.velocity[0] < targetVx) || (targetVx < 0 && this._p2body.velocity[0] > targetVx)) {
                this._p2body.velocity[0] = targetVx;
              }
              break;
            }
          }
        }
        if (this._bumperCd > 0) this._bumperCd--;
        if (!this._bumperCd) {
          const bcx = this.x + this.w * 0.5;
          const bcy = this.y + this.h * 0.5;
          for (const plat of currentStage.platforms) {
            if (plat.type !== "bumper") continue;
            const br = plat.r || (plat.w ? plat.w * 0.5 : 32);
            const px = plat.x + br;
            const py = plat.y + br;
            const dxB = bcx - px;
            const dyB = bcy - py;
            const distB = Math.hypot(dxB, dyB);
            const minDist = br + 26;
            if (distB < minDist) {
              let nx = distB > 0.01 ? dxB / distB : 0;
              let ny = distB > 0.01 ? dyB / distB : -1;
              if (plat.pushDir) {
                nx = plat.pushDir * 0.72;
                ny = -0.69;
              } else if (ny > -0.25) {
                ny = -0.65;
                const nl = Math.hypot(nx, ny) || 1;
                nx /= nl; ny /= nl;
              }
              const pwr = (plat.power || 18) * 34;
              if (typeof this._p2body.wakeUp === "function") this._p2body.wakeUp();
              this._p2body.position[0] = px + nx * (minDist + 4);
              this._p2body.position[1] = py + ny * (minDist + 4);
              this._p2body.velocity[0] = nx * pwr;
              this._p2body.velocity[1] = ny * pwr - 120;
              this._p2body.angularVelocity = (nx >= 0 ? 1 : -1) * 7.5;
              this._bumperCd = 10;
              if (room && room.io) {
                room.io.to(room.id).emit("sfx", { type: "bounce", x: Math.round(px), y: Math.round(py) });
                room.io.to(room.id).emit("vfx", { type: "bumper_hit", x: px, y: py, r: br, col: plat.col || "#f43f5e" });
              }
              break;
            }
          }
        }
      }
      // Gently settle nearly-resting boxes to a clean 90-degree angle so stacks stay neat & upright
      if (this._p2body) {
        const bvx = this._p2body.velocity[0];
        const bvy = this._p2body.velocity[1];
        const bav = this._p2body.angularVelocity;
        if (Math.abs(bvx) < 40 && Math.abs(bvy) < 40 && Math.abs(bav) < 0.9) {
          const curA = this._p2body.angle || 0;
          const snapA = Math.round(curA / (Math.PI / 2)) * (Math.PI / 2);
          const diffA = snapA - curA;
          if (Math.abs(diffA) < 0.35) {
            this._p2body.angle = curA + diffA * 0.14;
            this._p2body.angularVelocity *= 0.82;
          }
        }
      }
      const bIce = currentStage && currentStage._iceTerrain && currentStage._iceTerrain.hasIce ? currentStage._iceTerrain : null;
      if (bIce && this._p2body) {
        const a = this._p2body.angle || 0;
        const rotHalfW = (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) * (this.w * 0.5);
        const rotHalfH = (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) * (this.h * 0.5);
        let centerX = this._p2body.position[0];
        let centerY = this._p2body.position[1];
        // Horizontal ice-wall collision first (stops conveyor boxes from pushing through ice_staff walls!)
        const sideY = centerY - rotHalfH + 6;
        const sideH = Math.max(8, rotHalfH * 2 - 14);
        const vxB = this._p2body.velocity[0];
        const hitRightIce = bIce.overlapsRect(centerX + rotHalfW - 4, sideY, 7, sideH);
        const hitLeftIce = bIce.overlapsRect(centerX - rotHalfW - 3, sideY, 7, sideH);
        if (hitRightIce && (!hitLeftIce || vxB >= 0)) {
          for (let push = 1; push <= 40; push++) {
            if (!bIce.overlapsRect(centerX - push + rotHalfW - 3, sideY, 4, sideH)) {
              centerX -= push;
              this._p2body.position[0] = centerX;
              this.x = centerX - this.w / 2;
              break;
            }
          }
          if (this._p2body.velocity[0] > 0) this._p2body.velocity[0] = 0;
          this.dx = this._p2body.velocity[0] / 60;
        } else if (hitLeftIce) {
          for (let push = 1; push <= 40; push++) {
            if (!bIce.overlapsRect(centerX + push - rotHalfW - 1, sideY, 4, sideH)) {
              centerX += push;
              this._p2body.position[0] = centerX;
              this.x = centerX - this.w / 2;
              break;
            }
          }
          if (this._p2body.velocity[0] < 0) this._p2body.velocity[0] = 0;
          this.dx = this._p2body.velocity[0] / 60;
        }
        // Floor collision (resting on top of horizontal ice) — require center support so >50% overhanging crates tip & fall naturally!
        const botY = centerY + rotHalfH;
        const leftHit = bIce.overlapsRect(this.x + 4, botY - 4, 12, 8);
        const midHit = bIce.overlapsRect(centerX - 6, botY - 4, 12, 8);
        const rightHit = bIce.overlapsRect(this.x + this.w - 16, botY - 4, 12, 8);
        if (midHit || (leftHit && rightHit)) {
          for (let lift = 1; lift <= 26; lift++) {
            if (!bIce.overlapsRect(centerX - 8, botY - lift - 2, 16, 2)) {
              this._p2body.position[1] -= lift;
              this.y = this._p2body.position[1] - this.h / 2;
              break;
            }
          }
          const vy = this._p2body.velocity[1];
          if (vy > 160) {
            this._p2body.velocity[1] = -vy * 0.18;
          } else if (vy > 0) {
            this._p2body.velocity[1] = 0;
            const targetA = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
            this._p2body.angle = a + (targetA - a) * 0.14;
            this._p2body.angularVelocity *= 0.86;
          }
          this._p2body.velocity[0] *= 0.94;
          this.dx = this._p2body.velocity[0] / 60;
          this.dy = this._p2body.velocity[1] / 60;
        } else if (leftHit || rightHit) {
          // Overhanging edge (>50% off the ice): gentle gravity tip over the corner (no artificial sideways kick!)
          if (typeof this._p2body.wakeUp === "function") this._p2body.wakeUp();
          const tipDir = leftHit ? 1 : -1;
          this._p2body.angularVelocity = Math.max(-2.4, Math.min(2.4, this._p2body.angularVelocity + tipDir * 0.14));
          this._p2body.velocity[0] += tipDir * 2.2;
          if (this._p2body.velocity[1] > 45) this._p2body.velocity[1] *= 0.88;
          this.dx = this._p2body.velocity[0] / 60;
          this.dy = this._p2body.velocity[1] / 60;
        }
      }
      const currentWorldW2 = currentStage && currentStage.width ? currentStage.width : typeof WORLD_W !== "undefined" ? WORLD_W : 1600;
      if (this.x < 0) {
        this.x = 0;
        if (this._p2body) {
          this._p2body.position[0] = this.w / 2;
          this._p2body.velocity[0] *= -0.3;
        }
      }
      if (this.x + this.w > currentWorldW2) {
        this.x = currentWorldW2 - this.w;
        if (this._p2body) {
          this._p2body.position[0] = currentWorldW2 - this.w / 2;
          this._p2body.velocity[0] *= -0.3;
        }
      }
      if (this.y > 1500) {
        this.hp = 0;
      }
      return;
    }
    const prevY = this.y;
    this.dy += currentStage && currentStage.gravity || GRAVITY;
    this.dx *= 0.95;
    this.da *= 0.95;
    this.x += this.dx;
    this.y += this.dy;
    this.angle += this.da;
    for (const b of allBoxes) {
      if (b === this || b.hp <= 0) continue;
      resolveElasticCollision(this, b);
    }
    const platformList = getActivePlatforms(platforms);
    for (const p of platformList) {
      resolveCircleAABBCollision(this, p, p.type === "thin", prevY);
    }
    if (Math.abs(this.dx) < 1 && Math.abs(this.dy) < 1) {
      this.da *= 0.8;
      const targetAngle = Math.round(this.angle / (Math.PI / 2)) * (Math.PI / 2);
      this.angle += (targetAngle - this.angle) * 0.2;
    }
    const currentWorldW = currentStage && currentStage.width ? currentStage.width : typeof WORLD_W !== "undefined" ? WORLD_W : 1600;
    this.x = Math.max(0, Math.min(currentWorldW - this.w, this.x));
  }
}
function applyFighterKnockback(f, kx, ky, room, isRecoil = false) {
  if (!f || f.isDead || f.isSpectator) return;
  let mult = 1;
  if (!isRecoil) {
    if (f.isJuggernaut) mult *= 0.4;
    else if (f.perk === "tank") mult *= 0.7;
  }
  if (f.isCrouching) mult *= 0.3;
  const fkx = kx * mult;
  const fky = ky * mult;
  if (f.dx !== void 0) f.dx += fkx;
  if (f.dy !== void 0) f.dy += fky;
  if (Math.abs(fkx) >= 5.5) f._bumperLaunchT = Math.max(f._bumperLaunchT || 0, 10);
  if (room && room.io && f.id) {
    room.io.to(room.id).emit("vfx", {
      type: "kb",
      targetId: f.id,
      dx: +fkx.toFixed(2),
      dy: +fky.toFixed(2)
    });
  }
}
function samplePosHistory(hist, targetTs) {
  const n = hist.length;
  if (n === 0) return null;
  if (targetTs <= hist[0].ts) return hist[0];
  if (targetTs >= hist[n - 1].ts) return hist[n - 1];
  for (let i = n - 2; i >= 0; i--) {
    const a = hist[i], b = hist[i + 1];
    if (targetTs >= a.ts && targetTs <= b.ts) {
      const span = b.ts - a.ts;
      const t = span > 0.001 ? (targetTs - a.ts) / span : 0;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        w: b.w,
        h: b.h,
        c: b.c,
        jg: b.jg
      };
    }
  }
  return hist[n - 1];
}
function tickBuffs(f, room) {
  if (f.trapPoison > 0) {
    f.trapPoison--;
    if (f.trapPoison % 60 === 0) {
      f.health = Math.max(1, f.health - 2);
      if (room) room.io.to(room.id).emit("vfx", { type: "poison", x: f.x + 16, y: f.y + 25 });
    }
  }
  if (f.trapConfusion > 0) f.trapConfusion--;
  if (f.trapDisarm > 0) {
    f.trapDisarm--;
    if (f.weapon) {
      clearSpecialWeaponStates(f);
      f.weapon = null;
    }
  }
  if (f.trapJackTimer > 0) {
    f.trapJackTimer--;
    f.dx = 0;
    f.dy = 0;
    f.jumping = false;
    if (f.trapJackTimer === 0) {
      if (f.buffAegis) {
        f.buffAegis = false;
        if (room) {
          room.io.to(room.id).emit("vfx", { type: "aegis_break", x: f.x + f.w / 2, y: f.y + f.h / 2 });
          room.io.to(room.id).emit("sfx", { type: "parry", x: Math.round(f.x + f.w / 2), y: Math.round(f.y + f.h / 2) });
        }
      } else {
        f.health = 0;
      }
      if (room) {
        room.io.to(room.id).emit("vfx", { type: "explosion", x: f.x + f.w / 2, y: f.y + f.h / 2 });
        room.io.to(room.id).emit("sfx", { type: "explode", x: Math.round(f.x + f.w / 2), y: Math.round(f.y + f.h / 2) });
      }
    }
  }
  const baseSpeed = f._baseSpeedMult !== void 0 ? f._baseSpeedMult : 1;
  if (f.buffAdrenaline > 0) {
    f.buffAdrenaline--;
    f._speedMult = baseSpeed * 1.4;
  } else {
    f._speedMult = baseSpeed;
  }
  if (f.buffPhantom > 0) f.buffPhantom--;
}
export { Fighter, Projectile, WeaponPickup, Box, WORLD_W, GRAVITY, WEAPONS, STAGES, FLOOR_Y, applyFighterKnockback, carveGlassPlatform };
