import { Fighter, Projectile, WeaponPickup, Box, WORLD_W, applyFighterKnockback, carveGlassPlatform } from "./game_logic.js";
import { IceTerrain } from "./ice_terrain.js";
import p2 from "p2";
import { STAGES, TEAM_STAGES, DM_STAGES, DM_LOADOUT_WEAPONS, WARMUP_STAGE } from "./maps.js";
import { WEAPONS } from "./weapons.js";
import { clearSpecialWeaponStates, clearHarpoonTether } from "./melee.js";
import { tickBuffs, randomCapsuleType, BUFFS } from "./buffs.js";
import { applyPerk, getPerkWeaponAmmo } from "./perks.js";
import { createBotIdentity, updateBotAI } from "./bot_ai.js";
class TeamMode {
  constructor(room) {
    this.room = room;
    this.type = "team";
  }
  getModeState() {
    return { type: "team" };
  }
}
class TrainingMode {
  constructor(room) {
    this.room = room;
    this.type = "training";
  }
  getDropInterval() {
    return 5e3;
  }
  getModeState() {
    return { type: "training" };
  }
}
const SNAPSHOT_EVERY = 2;
class GameRoom {
  constructor(id, io, modeType = "ffa", selectedMapId = null, customStage = null) {
    this.id = id;
    this.io = io;
    this.modeType = ["ffa", "team", "training", "deathmatch"].includes(modeType) ? modeType : "ffa";
    this.maxPlayers = (this.modeType === "team" || this.modeType === "deathmatch") ? 10 : 8;
    this.dmKillLimit = 25;
    this.dmTimeLimit = 300;
    this._dmTicks = 0;
    this._dmEvent = null;
    this._dmEventTimer = 0;
    this._dmNextEventAt = 2400;
    this._dmLastEventType = "";
    this._dmCrownSpot = null;
    this._dmNextCenterAt = 1800;
    this._dmCenterToggle = 0;
    this._dmBaseGravity = 0.7;
    this.mode = this.createMode(this.modeType);
    this.players = {};
    this.fighters = [];
    this.projectiles = [];
    this.pickups = [];
    this.boxes = [];
    this.ownerId = null;
    this.customStageDef = customStage && typeof customStage === "object" && Array.isArray(customStage.platforms)
      ? JSON.parse(JSON.stringify(customStage))
      : null;
    if (this.modeType === "team") {
      this.state = "WAITING_FOR_HOST";
    } else {
      this.state = "WAITING_FOR_PLAYERS";
    }
    this.selectedStageIndex = -1;
    if (this.customStageDef) {
      this.currentStage = JSON.parse(JSON.stringify(this.customStageDef));
      if (this.modeType === "team") this.teamMapFixed = true;
    } else if (this.modeType === "team" && selectedMapId) {
      const mapIdx = TEAM_STAGES.findIndex((s) => s.id === selectedMapId);
      this.selectedStageIndex = mapIdx >= 0 ? mapIdx : 0;
      this.currentStage = JSON.parse(JSON.stringify(TEAM_STAGES[this.selectedStageIndex]));
      this.teamMapFixed = true;
    } else if (this.modeType === "team") {
      this.selectedStageIndex = Math.floor(Math.random() * TEAM_STAGES.length);
      this.currentStage = JSON.parse(JSON.stringify(TEAM_STAGES[this.selectedStageIndex]));
      this.teamMapFixed = true;
    } else if (this.modeType === "ffa" || this.modeType === "deathmatch") {
      if (this.modeType === "deathmatch" && selectedMapId) {
        const dmIdx = DM_STAGES.findIndex((s) => s.id === selectedMapId);
        this.selectedStageIndex = dmIdx >= 0 ? dmIdx : 0;
      } else {
        this.selectedStageIndex = -1;
      }
      this.currentStage = JSON.parse(JSON.stringify(WARMUP_STAGE));
    } else {
      this.selectedStageIndex = 0;
      this.currentStage = JSON.parse(JSON.stringify(STAGES[0]));
    }
    this.hazards = { lavaY: 1e3, wallL: -200, wallR: WORLD_W + 200 };
    this.isJuggernautRound = false;
    this.loop = null;
    this.tickRate = 60;
    this.lastDropTime = 0;
    this._tickCount = 0;
    this._lastPlatformSig = "";
    this.dropCount = 0;
    this.countdown = -1;
    this.lastTickTime = performance.now();
    this.serverTick = 0;
    this.roundStartTime = 0;
    this.onGameOverCallback = null;
    this.teamScores = { red: 0, blue: 0 };
    this.matchWinner = null;
    this.botDifficulty = "normal";
  }
  createMode(modeType) {
    return null;
  }
  _getSpawnPoint(index) {
    if (this.currentStage && this.currentStage.spawnPoints && this.currentStage.spawnPoints.length > 0) {
      return this.currentStage.spawnPoints[index % this.currentStage.spawnPoints.length];
    } else if (this.currentStage && this.currentStage.redSpawns && this.currentStage.redSpawns.length > 0) {
      return this.currentStage.redSpawns[index % this.currentStage.redSpawns.length];
    } else if (this.currentStage && this.currentStage.blueSpawns && this.currentStage.blueSpawns.length > 0) {
      return this.currentStage.blueSpawns[index % this.currentStage.blueSpawns.length];
    }
    return { x: typeof WORLD_W !== "undefined" ? WORLD_W / 2 : 800, y: 100 };
  }
  addPlayer(id, name, color, aura, hat, perk = "none") {
    if (!this.ownerId) this.ownerId = id;
    const slotIndex = Object.keys(this.players).length;
    const fighter = new Fighter(id, slotIndex, color || "#ed4245", false, name, aura, hat);
    fighter.perk = perk || "none";
    if (this.modeType === "team") {
      fighter.team = null;
    }
    const spawn = this._getSpawnPoint(slotIndex);
    fighter.x = spawn.x;
    fighter.y = spawn.y;
    if (this.state === "PLAYING" && this.modeType !== "training" && this.modeType !== "deathmatch") {
      fighter.isSpectator = true;
      fighter.y = -500;
    }
    this.players[id] = fighter;
    this.fighters.push(fighter);
    if ((this.modeType === "ffa" || this.modeType === "deathmatch") && this.state === "WAITING_FOR_PLAYERS") {
      if (!this._warmupInit) {
        this.enterWarmup();
      } else {
        fighter.reset(null);
        fighter.x = spawn.x;
        fighter.y = spawn.y;
        applyPerk(fighter, fighter.perk || "none");
        fighter.health = fighter.maxHealth;
      }
    } else if (this.modeType === "deathmatch" && this.state === "PLAYING") {
      const dmSp = this._getSmartDmSpawn(fighter);
      fighter.reset(dmSp);
      applyPerk(fighter, fighter.perk || "none");
      fighter.health = fighter.maxHealth;
      this._giveDmLoadout(fighter);
      fighter._spawnShieldTicks = 90;
    } else if (this.modeType !== "team") {
      this.checkStartCondition();
    }
    this.broadcastRoomInfo();
    return fighter;
  }
  removePlayer(id) {
    delete this.players[id];
    this.fighters = this.fighters.filter((f) => f.id !== id);
    if (this.ownerId === id) {
      const nextHuman = Object.values(this.players).find((f) => !f.isBot);
      this.ownerId = nextHuman ? nextHuman.id : null;
    }
    if (!Object.values(this.players).some((f) => !f.isBot)) {
      this.players = {};
      this.fighters = [];
      this.teamScores = { red: 0, blue: 0 };
      this.ffaWins = {};
      this.matchWinner = null;
    }
    this.checkStartCondition();
    this.broadcastRoomInfo();
  }
  addBot(preferredTeam = null) {
    const realFighters = this.fighters.filter((f) => !f.trainingDummy);
    if (this.modeType === "team") {
      const teamFighters = realFighters.filter((f) => f.team === "red" || f.team === "blue");
      if (teamFighters.length >= (this.maxPlayers || 10)) return null;
    } else if (realFighters.length >= this.maxPlayers) {
      return null;
    }
    const palette = ["#ed4245", "#5865f2", "#3ba55d", "#f59e0b", "#a855f7", "#06b6d4", "#ec4899", "#84cc16"];
    const slotIndex = realFighters.length;
    const ident = createBotIdentity(realFighters.map((f) => f.name));
    const botId = `bot_${Date.now().toString(36)}_${Math.floor(Math.random() * 9999)}`;
    const color = palette[slotIndex % palette.length];
    const bot = new Fighter(botId, slotIndex, color, false, ident.name, ident.aura, ident.hat);
    bot.perk = ident.perk;
    bot.isBot = true;
    bot.botDifficulty = this.botDifficulty || "normal";
    if (this.modeType === "team") {
      const teamCap = Math.max(1, Math.floor((this.maxPlayers || 10) / 2));
      const redCount = this.fighters.filter((f) => f.team === "red").length;
      const blueCount = this.fighters.filter((f) => f.team === "blue").length;
      if (preferredTeam === "red" && redCount < teamCap) bot.team = "red";
      else if (preferredTeam === "blue" && blueCount < teamCap) bot.team = "blue";
      else if (redCount <= blueCount && redCount < teamCap) bot.team = "red";
      else if (blueCount < teamCap) bot.team = "blue";
      else return null;
    }
    const spawn = this._getSpawnPoint(slotIndex);
    bot.x = spawn.x;
    bot.y = spawn.y;
    if (this.state === "PLAYING" && this.modeType !== "training" && this.modeType !== "deathmatch") {
      bot.isSpectator = true;
      bot.y = -500;
    }
    this.players[botId] = bot;
    this.fighters.push(bot);
    if (((this.modeType === "ffa" || this.modeType === "deathmatch") && this.state === "WAITING_FOR_PLAYERS") || this.modeType === "training") {
      if ((this.modeType === "ffa" || this.modeType === "deathmatch") && !this._warmupInit) {
        this.enterWarmup();
      } else {
        bot.reset(null);
        bot.x = spawn.x;
        bot.y = spawn.y;
        applyPerk(bot, bot.perk || "none");
        if (this.currentStage && this.currentStage.mutator === "one_hp") bot.maxHealth = 1;
        bot.health = bot.maxHealth;
      }
    } else if (this.modeType === "deathmatch" && this.state === "PLAYING") {
      const dmSp = this._getSmartDmSpawn(bot);
      bot.reset(dmSp);
      applyPerk(bot, bot.perk || "none");
      bot.health = bot.maxHealth;
      this._giveDmLoadout(bot);
      bot._spawnShieldTicks = 90;
    }
    this.broadcastRoomInfo();
    return bot;
  }
  removeBot(botId = null) {
    if (botId) {
      const idx = this.fighters.findIndex((f) => f && f.isBot && f.id === botId);
      if (idx >= 0) {
        const f = this.fighters[idx];
        delete this.players[f.id];
        this.fighters.splice(idx, 1);
        this.broadcastRoomInfo();
        return true;
      }
      return false;
    }
    for (let i = this.fighters.length - 1; i >= 0; i--) {
      const f = this.fighters[i];
      if (f && f.isBot) {
        delete this.players[f.id];
        this.fighters.splice(i, 1);
        this.broadcastRoomInfo();
        return true;
      }
    }
    return false;
  }
  setBotDifficulty(arg) {
    if (arg && typeof arg === "object" && arg.botId) {
      const d = arg.diff;
      if (d !== "easy" && d !== "normal" && d !== "hard") return;
      const target = this.fighters.find((f) => f && f.id === arg.botId && f.isBot);
      if (!target) return;
      target.botDifficulty = d;
      this.broadcastRoomInfo();
      return;
    }
    if (arg !== "easy" && arg !== "normal" && arg !== "hard") return;
    this.botDifficulty = arg;
    this.broadcastRoomInfo();
  }
  handleInput(id, input) {
    if (this.players[id] && !this.players[id].isSpectator) {
      if (this.modeType === "training" && input.training) {
        this.handleTrainingInput(this.players[id], input.training);
      }
      this.players[id].setInput(input);
    }
  }
  handleTrainingInput(player, training) {
    if (training.mapId) {
      let stageDef = STAGES.find((s) => s.id === training.mapId);
      let idx = STAGES.findIndex((s) => s.id === training.mapId);
      if (!stageDef) {
        stageDef = TEAM_STAGES.find((s) => s.id === training.mapId);
        idx = 0;
      }
      if (stageDef) {
        this.selectedStageIndex = idx;
        this.currentStage = JSON.parse(JSON.stringify(stageDef));
        this.projectiles = [];
        this.pickups = [];
        this.boxes = [];
        this.physicsWorld = new p2.World({ gravity: [0, 1500] });
        this.physicsWorld.defaultContactMaterial.friction = 0.72;
        this.physicsWorld.defaultContactMaterial.restitution = 0.04;
        this.physicsWorld.solver.iterations = 20;
        this.physicsWorld.solver.tolerance = 1e-3;
        this._p2Bodies = /* @__PURE__ */ new Map();
        this._mutatorTimer = 0;
        this._windDir = 0;
        this._gravHigh = false;
        this._lightningXs = null;
        this._lightningWarnTicks = 0;
        this._crownHolderId = null;
        this._hotPotato = null;
        this._hotPotatoRespawnT = 0;
        this._blackHole = null;
        this._portals = { blue: null, orange: null };
        this._conveyorSide = 0;
    this._roundTicks = 0;
    this._suddenDeath = false;
    this._sdInset = 0;
    this._slowMoTicks = 0;
    this._lastDeathPos = null;
        this.hazards = { lavaY: 1e3, poisonY: 720, wallL: -200, wallR: WORLD_W + 200 };
        this._lastHzSig = "";
        for (let i = 0; i < this.fighters.length; i++) {
          const f = this.fighters[i];
          const sp = this._getSpawnPoint(i);
          f.x = sp.x;
          f.y = sp.y;
          f.dx = 0;
          f.dy = 0;
          f.isDead = false;
          f._isKing = false;
          f.trapConfusion = 0;
          f.buffPhantom = 0;
          if (this.currentStage.mutator === "one_hp") {
            applyPerk(f, f.perk || "none");
            f.maxHealth = 1;
            f.health = 1;
          } else if (f.trainingDummy) {
            f.maxHealth = 300;
            f.health = 300;
          } else {
            applyPerk(f, f.perk || "none");
            f.health = f.maxHealth;
          }
          if (this.currentStage.defaultWeapon && WEAPONS[this.currentStage.defaultWeapon]) {
            f.weapon = { type: this.currentStage.defaultWeapon, ammo: getPerkWeaponAmmo(f.perk, this.currentStage.defaultWeapon) };
          } else if (!f.trainingDummy) {
            f.weapon = null;
          }
        }
        this._initPhysicsBodies();
        this.emitStageUpdate();
        if (this.currentStage.mutator === "one_hp") {
          this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "1 HP \u2014 ONE HIT KILLS!", col: "#ef4444" });
        } else if (this.currentStage.mutator === "spleef") {
          this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "SPLEEF: 0 PLAYER DMG \u2014 BREAK THE ICE!", col: "#38bdf8" });
        }
      }
    }
    if (training.weapon && WEAPONS[training.weapon]) {
      clearSpecialWeaponStates(player);
      player.weapon = { type: training.weapon, ammo: getPerkWeaponAmmo(player.perk, training.weapon) };
    }
    if (training.perk) {
      applyPerk(player, training.perk);
    }
    if (training.buff && BUFFS[training.buff]) {
      BUFFS[training.buff].apply(player, this);
    }
    if (training.spawnDummy) {
      const dummy = new Fighter(`dummy_${Date.now()}`, this.fighters.length, "#95a5a6", false, "DUMMY");
      const spawn = this._getSpawnPoint(this.fighters.length + 1);
      dummy.x = spawn.x;
      dummy.y = spawn.y;
      const isOneHp = this.currentStage && this.currentStage.mutator === "one_hp";
      dummy.maxHealth = isOneHp ? 1 : 300;
      dummy.health = dummy.maxHealth;
      dummy.trainingDummy = true;
      this.fighters.push(dummy);
    }
    if (training.despawnDummy) {
      for (let i = this.fighters.length - 1; i >= 0; i--) {
        const f = this.fighters[i];
        if (f && (f.trainingDummy || f.isBot)) {
          if (f.isBot) delete this.players[f.id];
          this.fighters.splice(i, 1);
        }
      }
      this.projectiles = [];
      this.pickups = [];
      this.boxes = [];
      this._suddenDeath = false;
      this._sdInset = 0;
      this._portals = { blue: null, orange: null };
      this._hotPotato = null;
      this._staffLightnings = [];
      this._lightningWarnTicks = 0;
      if (this.customStageDef) {
        this.currentStage = JSON.parse(JSON.stringify(this.customStageDef));
      } else {
        const origStage = STAGES.find((s) => s.id === this.currentStage.id) || TEAM_STAGES.find((s) => s.id === this.currentStage.id);
        if (origStage) this.currentStage = JSON.parse(JSON.stringify(origStage));
      }
      this.physicsWorld = new p2.World({ gravity: [0, 1500] });
      this.physicsWorld.defaultContactMaterial.friction = 0.72;
      this.physicsWorld.defaultContactMaterial.restitution = 0.04;
      this.physicsWorld.solver.iterations = 20;
      this.physicsWorld.solver.tolerance = 1e-3;
      this._p2Bodies = new Map();
      clearSpecialWeaponStates(player);
      const sp0 = this._getSpawnPoint(0);
      player.reset(sp0, this.currentStage.defaultWeapon || null);
      player.isJuggernaut = false;
      player.w = 32;
      player.h = 56;
      player._infAmmo = false;
      applyPerk(player, player.perk || "none");
      if (this.currentStage.mutator === "one_hp") player.maxHealth = 1;
      player.health = player.maxHealth;
      player._forcePosSeq = (player._forcePosSeq || 0) + 1;
      this._initPhysicsBodies();
      this.emitStageUpdate();
      this.broadcastRoomInfo();
      if (this.io) this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "SANDBOX CLEARED", col: "#38bdf8" });
    }
    if (training.addBot) {
      this.addBot();
    }
    if (training.removeBot) {
      this.removeBot();
    }
    if (training.botDiff) {
      this.setBotDifficulty(training.botDiff);
    }
    if (training.healRefill) {
      player.health = player.maxHealth || 100;
      player.poisonTicks = 0;
      player.confusionTicks = 0;
      player.disarmTicks = 0;
      player.jackTimer = 0;
      player.iceTicks = 0;
      if (player.weapon && WEAPONS[player.weapon.type]) {
        player.weapon.ammo = WEAPONS[player.weapon.type].ammo;
      }
      if (this.io) this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "HEALED & REFILLED", col: "#4ade80" });
    }
    if (training.toggleInfAmmo) {
      player._infAmmo = !player._infAmmo;
      if (player._infAmmo && player.weapon && WEAPONS[player.weapon.type]) {
        player.weapon.ammo = WEAPONS[player.weapon.type].ammo;
      }
      if (this.io) this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: player._infAmmo ? "INFINITE AMMO  \u2022  ON" : "INFINITE AMMO  \u2022  OFF", col: "#38bdf8" });
    }
    if (training.toggleSuddenDeath) {
      if (this._suddenDeath) {
        this._suddenDeath = false;
        this._sdInset = 0;
      } else {
        this._suddenDeath = true;
        this._sdInset = 2;
        this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "SUDDEN DEATH  •  WALLS CLOSING IN!", col: "#ef4444" });
        this.io.to(this.id).emit("sfx", { type: "lightning_warn" });
      }
    }
    if (training.toggleJuggernaut) {
      clearSpecialWeaponStates(player);
      player.isJuggernaut = !player.isJuggernaut;
      if (player.isJuggernaut) {
        const oldH = player.h || 56;
        player.isCrouching = false;
        player.w = 36;
        player.h = 84;
        player.x -= 6;
        player.y -= player.h - oldH;
        player.maxHealth = 480;
        player.health = 480;
        player.weapon = null;
        player._speedMult = 0.72;
        player._baseSpeedMult = 0.72;
        player._dashCdMult = 1.6;
        player._forcePosSeq = (player._forcePosSeq || 0) + 1;
        if (this.io) this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "JUGGERNAUT MODE ON", col: "#f59e0b" });
      } else {
        const oldH = player.h || 84;
        player.isCrouching = false;
        player.w = 24;
        player.h = 56;
        player.x += 6;
        player.y += oldH - player.h;
        player.maxHealth = 100;
        player.health = 100;
        player._speedMult = 1;
        player._baseSpeedMult = 1;
        player._dashCdMult = 1;
        applyPerk(player, player.perk || "none");
        player._forcePosSeq = (player._forcePosSeq || 0) + 1;
        if (this.io) this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "JUGGERNAUT MODE OFF", col: "#94a3b8" });
      }
    }
  }
  buildMatchRecords(winMsg, winner) {
    const durationSeconds = Math.max(0, Math.floor((Date.now() - this.roundStartTime) / 1e3));
    const playerFighters = this.fighters.filter((f) => !f.trainingDummy);
    const roomKills = playerFighters.reduce((sum, f) => sum + (f.kills || 0), 0);
    return playerFighters.map((f) => {
      let won = false;
      if (this.isJuggernautRound) {
        won = winMsg === "JUGGERNAUT WINS" && f.isJuggernaut || winMsg === "PEOPLE WIN" && !f.isJuggernaut;
      } else if (this.modeType === "team") {
        won = winMsg === `${f.team ? f.team.toUpperCase() : "NONE"} TEAM WINS`;
      } else {
        won = !!(winner && winner.id === f.id);
      }
      const xpEarned = (f.kills || 0) * 10 + (won ? 50 : 0);
      const coinsEarned = (f.kills || 0) * 10 + (won ? 50 : 0);
      return {
        socketId: f.id,
        data: {
          mode: this.modeType,
          kills: f.kills || 0,
          deaths: f.deaths || 0,
          roomKills,
          durationSeconds,
          xpEarned,
          coinsEarned,
          date: Date.now(),
          won
        }
      };
    });
  }
  returnToLobby() {
    this.state = "WAITING";
    this._paused = false;
    this.teamScores = { red: 0, blue: 0 };
    this.matchWinner = null;
    this.botDifficulty = "normal";
    this.ffaWins = {};
    this._firstBloodDone = false;
    this.projectiles = [];
    this.pickups = [];
    this.boxes = [];
    this.fighters.forEach((f) => {
      f.isDead = false;
      f.isSpectator = false;
      f.kills = 0;
      f.deaths = 0;
    });
    this.broadcastRoomInfo();
    this.emitStageUpdate();
  }
  setPlayerPerk(id, perkId) {
    const valid = ["none", "tank", "assassin", "acrobat", "scavenger", "sprinter", "vampire", "martial_artist", "demolition", "ninja"];
    if (!valid.includes(perkId)) return;
    const f = this.players[id];
    if (!f) return;
    const label = perkId === "none" ? "SURVIVOR" : perkId.replace(/_/g, " ").toUpperCase();
    if (this.modeType === "training" || this.state === "WAITING" || this.state === "WAITING_FOR_PLAYERS" || this.state === "WAITING_FOR_HOST" || this.state === "COUNTDOWN") {
      f.perk = perkId;
      f._pendingPerk = null;
      applyPerk(f, perkId);
      this.io.to(id).emit("vfx", { type: "mutator_toast", text: `CLASS CHANGED: ${label}`, col: "#38bdf8" });
      this.broadcastRoomInfo();
    } else {
      f._pendingPerk = perkId;
      this.io.to(id).emit("vfx", { type: "mutator_toast", text: `NEXT ROUND CLASS: ${label}`, col: "#38bdf8" });
    }
  }
  setPlayerTeam(id, team) {
    const fighter = this.players[id];
    if (!fighter) return;
    if (team !== "red" && team !== "blue" && team !== null) return;
    if (fighter.team === team) return;
    if (team) {
      const teamCap = Math.max(1, Math.floor((this.maxPlayers || 10) / 2));
      const teamCount = this.fighters.filter((f) => f.team === team).length;
      if (teamCount >= teamCap) return;
    }
    fighter.team = team;
    if (this.state === "PLAYING") {
      fighter.isSpectator = true;
      fighter.y = -500;
    } else {
      fighter.isSpectator = false;
    }
    this.broadcastRoomInfo();
  }
  shuffleTeams() {
    const eligible = this.fighters.filter((f) => !f.trainingDummy);
    const shuffled = [...eligible].sort(() => Math.random() - 0.5);
    shuffled.forEach((f, i) => {
      f.team = i % 2 === 0 ? "red" : "blue";
    });
    this.broadcastRoomInfo();
  }
  resetTeams() {
    this.fighters.forEach((f) => f.team = null);
    this.broadcastRoomInfo();
  }
  updateSettings(settings) {
    if (settings.mapId && this.modeType === "team") {
      if (settings.mapId === "none") {
        this.selectedStageIndex = -1;
        this.currentStage = null;
      } else {
        const idx = TEAM_STAGES.findIndex((s) => s.id === settings.mapId);
        if (idx >= 0) {
          this.selectedStageIndex = idx;
          this.currentStage = JSON.parse(JSON.stringify(TEAM_STAGES[idx]));
          this.emitStageUpdate();
        } else {
          this.selectedStageIndex = -1;
          this.currentStage = null;
        }
      }
    }
    if (settings.timeLimit) {
      this.timeLimit = parseInt(settings.timeLimit);
    }
    this.broadcastRoomInfo();
  }
  broadcastRoomInfo() {
    const redCount = this.fighters.filter((f) => f.team === "red").length;
    const blueCount = this.fighters.filter((f) => f.team === "blue").length;
    const botCount = this.fighters.filter((f) => f.isBot).length;
    const playerList = this.fighters.filter((f) => !f.trainingDummy).map((f) => ({
      id: f.id,
      name: f.name,
      team: f.team,
      color: f.color,
      perk: f.perk || "none",
      charType: f.charType || "classic",
      charHat: f.charHat || "none",
      charAura: f.charAura || "none",
      isSpec: f.isSpectator,
      isBot: !!f.isBot,
      botDiff: f.botDifficulty || this.botDifficulty || "normal"
    }));
    this.io.to(this.id).emit("roomInfo", {
      ownerId: this.ownerId,
      redCount,
      blueCount,
      botCount,
      players: playerList,
      state: this.state,
      mode: this.modeType,
      maxPlayers: this.maxPlayers,
      teamScores: this.teamScores,
      matchWinner: this.matchWinner,
      botDifficulty: this.botDifficulty || "normal",
      mapList: (this.modeType === "team" ? TEAM_STAGES : STAGES).map((s) => ({ id: s.id, name: s.name || s.id })),
      settings: {
        mapId: this.currentStage ? this.currentStage.id : null,
        timeLimit: this.timeLimit || 180
      }
    });
  }
  enterWarmup() {
    this._warmupInit = true;
    this.state = "WAITING_FOR_PLAYERS";
    this.countdown = -1;
    this.projectiles = [];
    this.pickups = [];
    this.boxes = [];
    this.currentStage = JSON.parse(JSON.stringify(WARMUP_STAGE));
    this.worldW = this.currentStage.width || 1600;
    this.worldH = this.currentStage.height || 800;
    this.hazards = { lavaY: 1e3, poisonY: 720, wallL: -200, wallR: WORLD_W + 200 };
    this._blackHole = null;
    this._hotPotato = null;
    this._portals = { blue: null, orange: null };
    this._crownHolderId = null;
    this._dmCrownSpot = null;
    this._dmEvent = null;
    this._dmEventTimer = 0;
    this._windDir = 0;
    this._roundTicks = 0;
    this._suddenDeath = false;
    this._sdInset = 0;
    this._slowMoTicks = 0;
    this._lastDeathPos = null;
    this.physicsWorld = new p2.World({ gravity: [0, 1500] });
    this.physicsWorld.defaultContactMaterial.friction = 0.72;
    this.physicsWorld.defaultContactMaterial.restitution = 0.04;
    this.physicsWorld.solver.iterations = 20;
    this.physicsWorld.solver.tolerance = 1e-3;
    this._p2Bodies = new Map();
    this.fighters = this.fighters.filter((f) => !f.trainingDummy);
    this.fighters.forEach((f, idx) => {
      const sp = this._getSpawnPoint(idx);
      f.reset(null);
      f.x = sp.x;
      f.y = sp.y;
      f.isSpectator = false;
      f._isKing = false;
      f._dmUpgradeType = null;
      f._dmJuggTicks = 0;
      f.isJuggernaut = false;
      f.w = 24;
      f.h = 56;
      f._spawnShieldTicks = 0;
      f._killStreak = 0;
      applyPerk(f, f.perk || "none");
      f.health = f.maxHealth;
    });
    const dummy = new Fighter("warmup_dummy", 99, "#64748b", false, "TARGET", "none", "none");
    dummy.trainingDummy = true;
    dummy.x = 788;
    dummy.y = 170;
    dummy.maxHealth = 200;
    dummy.health = 200;
    this.fighters.push(dummy);
    if (this.modeType === "training") {
      this.fighters = this.fighters.filter((f) => !f.trainingDummy);
      const d0 = new Fighter(`dummy_${Date.now()}`, this.fighters.length, "#95a5a6", false, "DUMMY");
      const dsp = this._getSpawnPoint(1);
      d0.x = dsp.x;
      d0.y = dsp.y;
      d0.maxHealth = this.currentStage && this.currentStage.mutator === "one_hp" ? 1 : 300;
      d0.health = d0.maxHealth;
      d0.trainingDummy = true;
      this.fighters.push(d0);
    }
    this._initPhysicsBodies();
    this.emitStageUpdate();
    if (!this.loop) this.startGameLoop();
  }
  hostStart(socketId) {
    if (socketId !== this.ownerId) return false;
    const playerCount = Object.keys(this.players).length;
    if (this.modeType === "team") {
      if (this.selectedStageIndex === -1) {
        this.io.to(socketId).emit("hostStartError", "Please select a map first.");
        return false;
      }
      const redCount = this.fighters.filter((f) => f.team === "red" && !f.isSpectator).length;
      const blueCount = this.fighters.filter((f) => f.team === "blue" && !f.isSpectator).length;
      if (redCount < 1 || blueCount < 1) return false;
    } else if (this.modeType === "ffa" || this.modeType === "deathmatch") {
      if (playerCount < 2) {
        this.io.to(socketId).emit("hostStartError", "Need at least 2 players to start.");
        return false;
      }
      this._warmupInit = false;
      this.fighters = this.fighters.filter((f) => !f.trainingDummy);
      for (const f of this.fighters) {
        f.kills = 0;
        f.deaths = 0;
        f._killStreak = 0;
        f._warmupRespawnT = 0;
        f._dmDeathStreak = 0;
        f._dmUpgradeType = null;
        f._dmJuggTicks = 0;
        f._dmCountedDeath = false;
        f._spawnShieldTicks = 0;
      }
    }
    this._firstBloodDone = false;
    this.state = "COUNTDOWN";
    this.countdown = 3;
    this.prepareNewRound();
    this.startCountdown();
    this.broadcastRoomInfo();
    if (!this.loop) this.startGameLoop();
    return true;
  }
  checkStartCondition() {
    if (this.modeType === "team") return;
    if (this.modeType === "ffa" || this.modeType === "deathmatch") {
      const count = Object.keys(this.players).length;
      if (count < 2 && this.state !== "WAITING_FOR_PLAYERS") {
        this.enterWarmup();
      }
      return;
    }
    const minPlayers = 1;
    if (this.state === "WAITING_FOR_PLAYERS" && Object.keys(this.players).length >= minPlayers) {
      this._firstBloodDone = false;
      if (this.modeType === "training") {
        this.state = "PLAYING";
        this.countdown = 0;
        this.prepareNewRound();
      } else {
        this.state = "COUNTDOWN";
        this.countdown = 3;
        this.prepareNewRound();
        this.startCountdown();
      }
      if (!this.loop) this.startGameLoop();
    } else if (Object.keys(this.players).length < minPlayers) {
      this.state = "WAITING_FOR_PLAYERS";
      this.countdown = -1;
    }
  }
  prepareNewRound() {
    this.projectiles = [];
    this.pickups = [];
    this.boxes = [];
    this.roundStartTime = Date.now();
    if (this.modeType !== "training" && this.modeType !== "deathmatch" && this.io) {
      this.io.to(this.id).emit("sfx", { type: "ut_prepare" });
    }
    this.physicsWorld = new p2.World({ gravity: [0, 1500] });
    this.physicsWorld.defaultContactMaterial.friction = 0.72;
    this.physicsWorld.defaultContactMaterial.restitution = 0.04;
    this.physicsWorld.solver.iterations = 20;
    this.physicsWorld.solver.tolerance = 1e-3;
    this._p2Bodies = /* @__PURE__ */ new Map();
    {
      if (this.customStageDef) {
        this.currentStage = JSON.parse(JSON.stringify(this.customStageDef));
      } else if (this.isMenuDemo) {
        const demoPool = ["forest_clearing", "snow_fort", "grenade_pit", "laser_lab", "saw_corridor", "desert_canyon", "sword_dojo", "shuriken_rooftops", "bow_canyon", "javelin_colosseum", "magma_rise", "tnt_warehouse", "sky_bounce", "iron_maiden"];
        const curId = this.currentStage ? this.currentStage.id : "";
        const cands = demoPool.filter((id) => id !== curId);
        const pickId = cands[Math.floor(Math.random() * cands.length)] || demoPool[0];
        const idx = STAGES.findIndex((s) => s.id === pickId);
        this.selectedStageIndex = idx >= 0 ? idx : 0;
        this.currentStage = JSON.parse(JSON.stringify(STAGES[this.selectedStageIndex]));
      } else if (this.modeType === "team" && this.teamMapFixed) {
        this.currentStage = JSON.parse(JSON.stringify(TEAM_STAGES[this.selectedStageIndex]));
      } else if (this.modeType === "deathmatch") {
        this.selectedStageIndex = (this.selectedStageIndex + 1) % DM_STAGES.length;
        this.currentStage = JSON.parse(JSON.stringify(DM_STAGES[this.selectedStageIndex]));
      } else {
        this.selectedStageIndex = (this.selectedStageIndex + 1) % STAGES.length;
        this.currentStage = JSON.parse(JSON.stringify(STAGES[this.selectedStageIndex]));
      }
      if ((this._juggCdRounds || 0) > 0) this._juggCdRounds--;
      this.isJuggernautRound = !this.isMenuDemo && this.modeType === "ffa" && Object.keys(this.players).length >= 4 && !(this._juggCdRounds > 0) && Math.random() < 0.1;
      if (this.isJuggernautRound) this._juggCdRounds = 4;
      let juggernautIndex = -1;
      if (this.isJuggernautRound) {
        const eligibleIdx = [];
        for (let i = 0; i < this.fighters.length; i++) {
          const ff = this.fighters[i];
          if (ff && !ff.isSpectator && !ff.trainingDummy) eligibleIdx.push(i);
        }
        if (eligibleIdx.length > 0) {
          juggernautIndex = eligibleIdx[Math.floor(Math.random() * eligibleIdx.length)];
        } else {
          this.isJuggernautRound = false;
        }
      }
      let _perkChanged = false;
      const _demoUsedNames = [];
      const _demoPalette = ["#ed4245", "#5865f2", "#3ba55d", "#f59e0b", "#a855f7", "#06b6d4", "#ec4899", "#84cc16"];
      for (let i = 0; i < this.fighters.length; i++) {
        const f = this.fighters[i];
        if (this.isMenuDemo && f.isBot) {
          const ident = createBotIdentity(_demoUsedNames);
          _demoUsedNames.push(ident.name);
          f.name = ident.name;
          f.perk = ident.perk;
          f.hat = ident.hat;
          f.aura = ident.aura;
          f.color = _demoPalette[Math.floor(Math.random() * _demoPalette.length)];
        }
        if (f._pendingPerk) _perkChanged = true;
        let spawn;
        if (this.modeType === "team" && this.currentStage.redSpawns && this.currentStage.blueSpawns) {
          if (f.team === "red") {
            const redIdx = this.fighters.filter((ff, ii) => ii < i && ff.team === "red").length;
            spawn = this.currentStage.redSpawns[redIdx % this.currentStage.redSpawns.length];
          } else if (f.team === "blue") {
            const blueIdx = this.fighters.filter((ff, ii) => ii < i && ff.team === "blue").length;
            spawn = this.currentStage.blueSpawns[blueIdx % this.currentStage.blueSpawns.length];
          } else {
            spawn = this._getSpawnPoint(i);
          }
        } else {
          spawn = this._getSpawnPoint(i);
        }
        f.reset(spawn, this.currentStage.defaultWeapon || null);
        if (this.isMenuDemo && f.isBot) {
          applyPerk(f, f.perk || "none");
          f.health = f.maxHealth;
        }
        f.isSpectator = (this.isMenuDemo && !f.isBot) || (this.modeType === "team" && !f.team);
        if (f.isSpectator) {
          f.y = -500;
          if (this.customStageDef) {
        this.currentStage = JSON.parse(JSON.stringify(this.customStageDef));
      } else if (this.isMenuDemo) {
            f.isDead = true;
            f.health = 0;
          }
        }
        if (this.isJuggernautRound && i === juggernautIndex) {
          f.isJuggernaut = true;
          const jgHp = Object.keys(this.players).length * 120;
          f.maxHealth = jgHp;
          f.health = jgHp;
          f.w = 36;
          f.h = 84;
          f.weapon = null;
          f._speedMult = 0.72;
          f._baseSpeedMult = 0.72;
          f._dashCdMult = 1.6;
        }
      }
      if (_perkChanged) this.broadcastRoomInfo();
    }
    if (this.currentStage.hazard === "lava") this.hazards.lavaY = 1e3;
    else if (this.currentStage.hazard === "poison_rise") this.hazards.poisonY = 720;
    else if (this.currentStage.hazard === "saws") {
      this.hazards.wallL = -200;
      this.hazards.wallR = WORLD_W + 200;
    }
    this._mutatorTimer = 0;
    this._windDir = 0;
    this._gravHigh = false;
    this._lightningXs = null;
    this._lightningWarnTicks = 0;
    this._staffLightnings = [];
    this._crownHolderId = null;
    this._hotPotato = null;
    this._hotPotatoRespawnT = 0;
    this._blackHole = null;
    this._portals = { blue: null, orange: null };
    this._conveyorSide = 0;
    this._roundTicks = 0;
    this._suddenDeath = false;
    this._sdInset = 0;
    this._slowMoTicks = 0;
    this._lastDeathPos = null;
    for (const f of this.fighters) {
      f._isKing = false;
      f._wonEmoteDone = false;
      f._portalCd = 0;
      f._posHist = [];
      f._spawnShieldTicks = 0;
      f._dmUpgradeType = null;
      f._dmJuggTicks = 0;
      if (!this.isJuggernautRound || !f.isJuggernaut) {
        f.isJuggernaut = false;
        f.w = 24;
        f.h = 56;
      }
      f._dmDeathStreak = 0;
      f._dmCountedDeath = false;
      f._warmupRespawnT = 0;
      clearSpecialWeaponStates(f);
      if (this.modeType === "deathmatch" && !f.isSpectator) {
        f.kills = 0;
        f.deaths = 0;
        f._killStreak = 0;
        this._giveDmLoadout(f);
        f._spawnShieldTicks = 90;
      }
    }
    if (this.modeType === "deathmatch") {
      this._dmTicks = 0;
      this._dmEvent = null;
      this._dmEventTimer = 0;
      this._dmNextEventAt = 2400;
      this._dmCrownSpot = null;
      this._dmNextCenterAt = 1500;
      this._dmCenterToggle = 0;
      this._dmBaseGravity = (this.currentStage && typeof this.currentStage.gravity === "number") ? this.currentStage.gravity : 0.7;
    }
    if (this.currentStage && this.currentStage.mutator === "one_hp") {
      for (const f of this.fighters) {
        if (!f.isSpectator) {
          f.maxHealth = 1;
          f.health = 1;
        }
      }
    }
    if (this.modeType === "training") {
      this.fighters = this.fighters.filter((f) => !f.trainingDummy);
      const d0 = new Fighter(`dummy_${Date.now()}`, this.fighters.length, "#95a5a6", false, "DUMMY");
      const dsp = this._getSpawnPoint(1);
      d0.x = dsp.x;
      d0.y = dsp.y;
      d0.maxHealth = this.currentStage && this.currentStage.mutator === "one_hp" ? 1 : 300;
      d0.health = d0.maxHealth;
      d0.trainingDummy = true;
      this.fighters.push(d0);
    }
    this._initPhysicsBodies();
    this.emitStageUpdate();
  }
  _initPhysicsBodies() {
    this.iceTerrain = IceTerrain.fromStage(this.currentStage);
    if (this.currentStage) {
      Object.defineProperty(this.currentStage, "_iceTerrain", {
        value: this.iceTerrain,
        enumerable: false,
        writable: true,
        configurable: true
      });
    }
    if (this.currentStage && Array.isArray(this.currentStage.decors) && Array.isArray(this.currentStage.platforms)) {
      const hasRocks = this.currentStage.platforms.some((p) => p._isRock);
      if (!hasRocks) {
        for (const d of this.currentStage.decors) {
          if (d && d.type === "rock") {
            const sx = (d.w || 80) / 80;
            const sy = (d.h || 80) / 80;
            const slices = [
              [-37, 37.5, 0, 7],
              [-34.5, 36.2, 7, 14],
              [-30.5, 34, 14, 22],
              [-24.5, 29.5, 22, 30],
              [-18.5, 23.5, 30, 38],
              [-9, 16, 38, 44]
            ];
            for (let si = 0; si < slices.length; si++) {
              const sl = slices[si];
              const lx = Math.round(d.x + sl[0] * sx);
              const rx = Math.round(d.x + sl[1] * sx);
              const by = Math.round(d.y - sl[2] * sy);
              const ty = Math.round(d.y - sl[3] * sy);
              const sw = Math.max(8, rx - lx);
              const sh = Math.max(4, by - ty);
              this.currentStage.platforms.push({
                x: lx,
                y: ty,
                w: sw,
                h: sh,
                _isRock: true
              });
            }
          }
        }
      }
    }
    if (this.physicsWorld && this.currentStage.platforms) {
      const mats = this._ensureP2Materials();
      for (const plat of this.currentStage.platforms) {
        if (plat._broken || plat._hidden || plat.type === "bumper" || plat.type === "glass" || plat.breakable) continue;
        const pw = plat.w || 50, ph = plat.h || 10;
        const body = new p2.Body({
          mass: 0,
          // static
          position: [plat.x + pw / 2, plat.y + ph / 2]
        });
        const shape = new p2.Box({ width: pw, height: ph });
        shape.collisionGroup = 1;
        shape.collisionMask = 3;
        if (mats) shape.material = mats.platMat;
        body.addShape(shape);
        this.physicsWorld.addBody(body);
        Object.defineProperty(plat, "_p2body", { value: body, enumerable: false, writable: true, configurable: true });
      }
    }
    this._staticPortals = Array.isArray(this.currentStage.portals)
      ? this.currentStage.portals.map((pr) => ({
          a: { x: pr.a.x, y: pr.a.y, dir: pr.a.dir || "" },
          b: { x: pr.b.x, y: pr.b.y, dir: pr.b.dir || "" }
        }))
      : null;
    if (this.currentStage.boxes) {
      for (const b of this.currentStage.boxes) {
        const box = new Box(b.x, b.y, b);
        if (this.currentStage.tntBoxes || b.tnt) box.tnt = true;
        this.boxes.push(box);
        this._createP2BodyForBox(box);
      }
    }
    if (this.currentStage.fixedWeapons) {
      const isTeamMap = this.modeType === "team" && String(this.currentStage.id || "").startsWith("team_");
      const randPool = isTeamMap ? Object.keys(WEAPONS).filter((k) => !WEAPONS[k].mapOnly) : null;
      const stageW = this.currentStage.width || WORLD_W;
      const symPicked = new Map();
      for (const fw of this.currentStage.fixedWeapons) {
        let wType = fw.type;
        if (isTeamMap && randPool && randPool.length > 0) {
          const symKey = `${Math.round(Math.abs(fw.x - stageW * 0.5) / 20)}_${Math.round(fw.y / 20)}`;
          if (!symPicked.has(symKey)) {
            symPicked.set(symKey, randPool[Math.floor(Math.random() * randPool.length)]);
          }
          wType = symPicked.get(symKey);
        }
        const pickup = new WeaponPickup(wType, fw.x, fw.y);
        pickup.roomRef = this;
        this.pickups.push(pickup);
        this._createP2BodyForPickup(pickup);
      }
    }
  }
  _ensureP2Materials() {
    if (!this.physicsWorld) return null;
    if (this.physicsWorld._stickMats) return this.physicsWorld._stickMats;
    this.physicsWorld.sleepMode = p2.World.BODY_SLEEPING;
    const boxMat = new p2.Material();
    const platMat = new p2.Material();
    this.physicsWorld.addContactMaterial(new p2.ContactMaterial(boxMat, platMat, {
      friction: 0.42,
      restitution: 0.05,
      stiffness: 1e6,
      relaxation: 4
    }));
    this.physicsWorld.addContactMaterial(new p2.ContactMaterial(boxMat, boxMat, {
      friction: 0.88,
      restitution: 0.02,
      stiffness: 1e6,
      relaxation: 4
    }));
    const mats = { boxMat, platMat };
    this.physicsWorld._stickMats = mats;
    return mats;
  }
  _createP2BodyForBox(box) {
    if (!this.physicsWorld) return;
    const mats = this._ensureP2Materials();
    box.w = box.w || 50;
    box.h = box.h || 50;
    const body = new p2.Body({
      mass: 12,
      position: [box.x + box.w / 2, box.y + box.h / 2],
      angle: box.angle || 0,
      angularDamping: 0.78,
      damping: 0.14,
      allowSleep: true,
      sleepSpeedLimit: 20,
      sleepTimeLimit: 0.35
    });
    const shape = new p2.Box({ width: box.w, height: box.h });
    shape.collisionGroup = 1;
    shape.collisionMask = 3;
    if (mats) shape.material = mats.boxMat;
    body.addShape(shape);
    this.physicsWorld.addBody(body);
    Object.defineProperty(box, "_p2body", { value: body, enumerable: false, writable: true, configurable: true });
    this._p2Bodies.set(box, body);
  }
  _createP2BodyForPickup(pickup) {
    if (!this.physicsWorld) return;
    const mass = typeof WEAPONS !== "undefined" && WEAPONS[pickup.type] && WEAPONS[pickup.type].mass ? WEAPONS[pickup.type].mass : Math.max(0.5, pickup.w * pickup.h / 500);
    const body = new p2.Body({
      mass,
      position: [pickup.x + pickup.w / 2, pickup.y + pickup.h / 2],
      velocity: [pickup.dx * 60, pickup.dy * 60],
      angularVelocity: pickup.da || 0,
      angularDamping: 0.7,
      damping: 0.28,
      allowSleep: false
    });
    const shape = new p2.Box({ width: pickup.w, height: pickup.h });
    shape.collisionGroup = 2;
    shape.collisionMask = 1;
    body.addShape(shape);
    this.physicsWorld.addBody(body);
    Object.defineProperty(pickup, "_p2body", { value: body, enumerable: false, writable: true, configurable: true });
    this._p2Bodies.set(pickup, body);
  }
  _computePlatformSig() {
    if (!this.currentStage || !this.currentStage.platforms) return "";
    const pls = this.currentStage.platforms;
    let sig = pls.length + ":";
    for (let i = 0; i < pls.length; i++) {
      const p = pls[i];
      const ck = p._cracks ? p._cracks.length : p._cracked ? 1 : 0;
      sig += p._broken ? "B" : p._hidden ? "H" : ck ? "C" + ck : "1";
      if (p.fadeState) sig += p.fadeState[0];
    }
    return sig;
  }
  emitStageUpdate(targetSocket = null) {
    if (!this.currentStage) return;
    if (!targetSocket) {
      this._stageSeq = (this._stageSeq || 0) + 1 | 0;
      this._lastPlatformSig = this._computePlatformSig();
    }
    this.worldW = (this.currentStage && this.currentStage.width) || 1600;
    this.worldH = (this.currentStage && this.currentStage.height) || 800;
    const payload = {
      st: this._stageSeq || 1,
      id: this.currentStage.id,
      name: this.currentStage.name || this.currentStage.id,
      theme: this.currentStage.theme,
      hazard: this.currentStage.hazard,
      mutator: this.currentStage.mutator || null,
      defaultWeapon: this.currentStage.defaultWeapon || null,
      isJuggernaut: this.isJuggernautRound,
      mode: this.modeType,
      worldW: this.currentStage.width,
      worldH: this.currentStage.height,
      gravity: this.currentStage.gravity || 0.7,
      platforms: this.currentStage.platforms,
      iceCarves: this.currentStage.iceCarves || null,
      spikes: this.currentStage.spikes,
      decors: this.currentStage.decors
    };
    if (targetSocket) targetSocket.emit("stageUpdate", payload);
    else this.io.to(this.id).emit("stageUpdate", payload);
  }
  _getSmartDmSpawn(fighter) {
    const pts = (this.currentStage && Array.isArray(this.currentStage.spawnPoints) && this.currentStage.spawnPoints.length > 0)
      ? this.currentStage.spawnPoints
      : [{ x: 400, y: 600 }, { x: 2000, y: 600 }];
    const enemies = this.fighters.filter((o) => o && o !== fighter && !o.isDead && !o.isSpectator);
    if (!enemies.length) return pts[Math.floor(Math.random() * pts.length)];
    const scored = pts.map((pt) => {
      let minD = Infinity;
      for (const e of enemies) {
        const d = Math.hypot((e.x || 0) - pt.x, (e.y || 0) - pt.y);
        if (d < minD) minD = d;
      }
      return { pt, minD };
    });
    scored.sort((a, b) => b.minD - a.minD);
    const topN = Math.min(3, scored.length);
    return scored[Math.floor(Math.random() * topN)].pt;
  }
  _pickBotDmWeapon(f) {
    const p = f.perk || "none";
    const byPerk = {
      ninja: ["smg_m45", "smg_ppsh", "shotgun"],
      assassin: ["awp", "sks", "lever"],
      tank: ["shotgun", "ak47", "m4"],
      sprinter: ["smg_m45", "smg_ppsh", "shotgun"],
      acrobat: ["shotgun", "smg_ppsh", "m4"]
    };
    const pool = byPerk[p] || DM_LOADOUT_WEAPONS;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  _giveDmLoadout(f) {
    if (!f) return;
    let wt = f._dmLoadout;
    if (!wt || !DM_LOADOUT_WEAPONS.includes(wt)) {
      wt = f.isBot ? this._pickBotDmWeapon(f) : "ak47";
      f._dmLoadout = wt;
    }
    if (WEAPONS[wt]) {
      f.weapon = { type: wt, ammo: getPerkWeaponAmmo(f.perk, wt) };
    }
  }
  setDmLoadout(socketId, wepType) {
    if (!DM_LOADOUT_WEAPONS.includes(wepType)) return false;
    const f = this.players[socketId];
    if (!f) return false;
    f._dmLoadout = wepType;
    if (this.modeType === "deathmatch" && this.state === "WAITING_FOR_PLAYERS" && !f.isDead) {
      f.weapon = { type: wepType, ammo: getPerkWeaponAmmo(f.perk, wepType) };
    }
    return true;
  }
  claimDmUpgrade(socketId) {
    if (this.modeType !== "deathmatch" || this.state !== "PLAYING") return false;
    const f = this.players[socketId];
    if (!f || f.isDead || f.isSpectator || !f._dmUpgradeType) return false;
    const upg = f._dmUpgradeType;
    f._dmUpgradeType = null;
    if (upg === "juggernaut") {
      f.isJuggernaut = true;
      f.maxHealth = 250;
      f.health = 250;
      f.w = 36;
      f.h = 84;
      f._speedMult = 0.82;
      f._baseSpeedMult = 0.82;
      f._dmJuggTicks = 900; // 15 seconds
      f.weapon = { type: "hammer", ammo: getPerkWeaponAmmo(f.perk, "hammer") };
      this.io.to(this.id).emit("sfx", { type: "pickup_hammer", x: Math.round(f.x), y: Math.round(f.y) });
      return true;
    }
    const wt = upg === "rocket" ? "rocket" : "laser";
    f.weapon = { type: wt, ammo: getPerkWeaponAmmo(f.perk, wt) };
    this.io.to(this.id).emit("sfx", { type: wt === "rocket" ? "pickup_rocket" : "pickup_laser", x: Math.round(f.x), y: Math.round(f.y) });
    return true;
  }
  announceKill(killer, victim, opts = {}) {
    if (victim) {
      victim._killStreak = 0;
      victim._dmUpgradeType = null;
      victim._dmJuggTicks = 0;
      victim.isJuggernaut = false;
      victim.w = 32;
      victim.h = 50;
    }
    if (!this.io || !killer || killer === victim) return;
    killer._dmDeathStreak = 0;
    const now = Date.now();
    killer._killStreak = (killer._killStreak || 0) + 1;
    if (this.modeType === "deathmatch" && this.state === "PLAYING") {
      if (killer._isKing) {
        killer.health = Math.min(killer.maxHealth || 100, (killer.health || 0) + 20);
        killer.buffAdrenaline = Math.max(killer.buffAdrenaline || 0, 240);
      }
      if (killer._killStreak === 3) {
        killer.buffAegis = true;
        this.io.to(this.id).emit("sfx", { type: "buff_aegis", x: Math.round(killer.x), y: Math.round(killer.y) });
      } else if (killer._killStreak === 5) {
        killer._dmUpgradeType = Math.random() < 0.5 ? "laser" : "rocket";
        this.io.to(this.id).emit("sfx", { type: "buff_aegis", x: Math.round(killer.x), y: Math.round(killer.y) });
        if (killer.isBot) {
          setTimeout(() => { if (!killer.isDead && killer._dmUpgradeType) this.claimDmUpgrade(killer.id); }, 650);
        }
      } else if (killer._killStreak === 8) {
        killer._dmUpgradeType = "juggernaut";
        this.io.to(this.id).emit("sfx", { type: "buff_aegis", x: Math.round(killer.x), y: Math.round(killer.y) });
        if (killer.isBot) {
          setTimeout(() => { if (!killer.isDead && killer._dmUpgradeType === "juggernaut") this.claimDmUpgrade(killer.id); }, 650);
        }
      }
    }
    if (now - (killer._lastKillAt || 0) <= 4200) {
      killer._multiKill = (killer._multiKill || 1) + 1;
    } else {
      killer._multiKill = 1;
    }
    killer._lastKillAt = now;
    const emitUT = (sfxType, toastText, col) => {
      if (this.modeType === "deathmatch") return;
      this.io.to(this.id).emit("sfx", { type: sfxType });
      if (toastText) {
        this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: toastText, col: col || "#f59e0b" });
      }
    };
    const kName = (killer.name || "PLAYER").toUpperCase();
    if (!this._firstBloodDone && this.modeType !== "training") {
      this._firstBloodDone = true;
      emitUT("ut_firstblood", `FIRST BLOOD \u2014 ${kName}!`, "#ef4444");
    } else if (killer._multiKill >= 2) {
      const mk = killer._multiKill;
      if (mk === 2) emitUT("ut_doublekill", `DOUBLE KILL \u2014 ${kName}!`, "#f97316");
      else if (mk === 3) emitUT("ut_triplekill", `TRIPLE KILL \u2014 ${kName}!`, "#f59e0b");
      else if (mk === 4) emitUT("ut_multikill", `MULTI KILL \u2014 ${kName}!`, "#eab308");
      else if (mk === 5) emitUT("ut_megakill", `MEGA KILL \u2014 ${kName}!`, "#ec4899");
      else if (mk === 6) emitUT("ut_ultrakill", `ULTRA KILL \u2014 ${kName}!`, "#a855f7");
      else emitUT("ut_monsterkill", `MONSTER KILL \u2014 ${kName}!`, "#ef4444");
    } else if (opts.isHeadshot) {
      emitUT("ut_headshot", null);
    } else if (opts.isMelee) {
      emitUT("ut_humiliation", `HUMILIATION \u2014 ${kName}!`, "#f43f5e");
    }
    const ks = killer._killStreak;
    if (ks === 3) emitUT("ut_killingspree", `${kName} IS ON A KILLING SPREE!`, "#fbbf24");
    else if (ks === 4) emitUT("ut_rampage", `${kName} IS ON A RAMPAGE!`, "#f97316");
    else if (ks === 5) emitUT("ut_dominating", `${kName} IS DOMINATING!`, "#ef4444");
    else if (ks === 6) emitUT("ut_unstoppable", `${kName} IS UNSTOPPABLE!`, "#ec4899");
    else if (ks === 7) emitUT("ut_godlike", `${kName} IS GODLIKE!`, "#a855f7");
    else if (ks === 8) emitUT("ut_wickedsick", `${kName} IS WICKED SICK!`, "#38bdf8");
    else if (ks === 9) emitUT("ut_ludacrisskill", `LUDICROUS KILL \u2014 ${kName}!`, "#ef4444");
    else if (ks >= 10) emitUT("ut_holyshit", `HOLY SHIT \u2014 ${kName}!`, "#fbbf24");
  }
  startCountdown() {
    if (this._cdInterval) {
      clearInterval(this._cdInterval);
      this._cdInterval = null;
    }
    this._cdInterval = setInterval(() => {
      if (this.state !== "COUNTDOWN") {
        clearInterval(this._cdInterval);
        this._cdInterval = null;
        return;
      }
      this.countdown--;
      if (this.countdown <= 0) {
        clearInterval(this._cdInterval);
        this._cdInterval = null;
        for (let f of this.fighters) {
          if (!f.isSpectator) {
            f.health = f.maxHealth;
            f.isDead = false;
          }
        }
        this.state = "PLAYING";
      }
    }, 1e3);
  }
  spawnPickup() {
    if (this.currentStage.noDrops) return;
    if (this.modeType === "training" || this.modeType === "deathmatch") return;
    const playerCount = Math.max(1, Object.values(this.players).filter((f) => !f.isSpectator).length);
    const maxPickups = Math.min(22, 8 + playerCount * 2);
    for (let spawnIndex = 0; spawnIndex < playerCount; spawnIndex++) {
      if (this.pickups.length >= maxPickups) break;
      this.dropCount++;
      const pad = 100;
      const stageW = (this.currentStage && this.currentStage.width) || WORLD_W;
      const spikes = (this.currentStage && Array.isArray(this.currentStage.spikes)) ? this.currentStage.spikes : [];
      const plats = (this.currentStage && Array.isArray(this.currentStage.platforms)) ? this.currentStage.platforms.filter((p) => p && !p._broken && !p._hidden && p.type !== "bumper") : [];
      const isNearSpike = (tx) => spikes.some((s) => {
        if (!s) return false;
        const sw = (s.dir === 90 || s.dir === 270) ? (s.h || 22) : (s.w || 90);
        return Math.abs(tx - s.x) <= sw * 0.5 + 48;
      });
      const hasSafePlatform = (tx) => !plats.length || plats.some((p) => tx >= p.x + 18 && tx <= p.x + (p.w || 80) - 18);
      let x = pad + Math.random() * Math.max(200, stageW - pad * 2);
      for (let tries = 0; tries < 16; tries++) {
        const cand = pad + Math.random() * Math.max(200, stageW - pad * 2);
        if (!isNearSpike(cand) && (tries >= 10 || hasSafePlatform(cand))) {
          x = cand;
          break;
        }
      }
      const y = -100;
      if (this.dropCount % 5 === 0) {
        const capsuleType = randomCapsuleType();
        const capsule = new WeaponPickup("__capsule__", x, y);
        capsule.capsuleType = capsuleType;
        capsule.isCapsule = true;
        capsule.roomRef = this;
        this.pickups.push(capsule);
        this._createP2BodyForPickup(capsule);
        continue;
      }
      let weaponKeys = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].mapOnly);
      if (this.currentStage.onlyDrops) {
        weaponKeys = this.currentStage.onlyDrops;
      }
      const type = weaponKeys[Math.floor(Math.random() * weaponKeys.length)];
      const pickup = new WeaponPickup(type, x, y);
      pickup.roomRef = this;
      this.pickups.push(pickup);
      this._createP2BodyForPickup(pickup);
    }
  }
  tickFadeablePlatforms() {
    for (const p of this.currentStage.platforms || []) {
      if (!p.fadeable && p.type !== "cloud") continue;
      if (p._hidden) continue;
      const pw = p.w || 50;
      const occupied = this.fighters.some((f) => {
        if (f.isDead || f.isSpectator) return false;
        const fw = f.w || (f.isJuggernaut ? 36 : 24);
        const fh = f.h || (f.isJuggernaut ? 84 : 56);
        if (f.x + fw <= p.x - 4 || f.x >= p.x + pw + 4) return false;
        const footY = f.y + fh;
        return footY >= p.y - 16 && footY <= p.y + 18;
      });
      p._fadeTimer = occupied ? (p._fadeTimer || 0) + 1 : Math.max(0, (p._fadeTimer || 0) - 1);
      if (p._fadeTimer >= (p.fadeAfter || 120)) {
        p._hidden = true;
        this.io.to(this.id).emit("sfx", { type: "cloud_fade" });
      }
    }
  }
  startGameLoop() {
    const TICK_MS = 1e3 / this.tickRate;
    this.loop = true;
    let expectedTime = performance.now() + TICK_MS;
    const tick = () => {
      if (!this.loop) return;
      if (this._paused) {
        this.broadcastState();
        expectedTime += TICK_MS;
        const delayP = Math.max(4, expectedTime - performance.now());
        setTimeout(tick, delayP);
        return;
      }
      const now = performance.now();
      this.serverTick = Math.round(now - this.lastTickTime);
      this.lastTickTime = now;
      const isWarmup = (this.modeType === "ffa" || this.modeType === "deathmatch") && this.state === "WAITING_FOR_PLAYERS";
      let isSlowSkip = false;
      if (this._slowMoTicks > 0) {
        this._slowMoTicks--;
        if (this._slowMoTicks % 4 !== 0) isSlowSkip = true;
      }
      if (!isSlowSkip && (this.state === "PLAYING" || this.state === "COUNTDOWN" || this.state === "GAME_OVER" || isWarmup)) {
        if (this.currentStage.platforms) {
          this.currentStage.platforms.forEach((p) => {
            if (p._broken || p._hidden) return;
            if (!p._moveInit) {
              p._moveInit = true;
              if (p.type === "moving" && p.range) {
                const spd = p.speed || 2;
                if (p.dir === "right" || p.dir === "left") {
                  const sign = p.dir === "left" ? -1 : 1;
                  p.minX = Math.min(p.x, p.x + sign * p.range);
                  p.maxX = Math.max(p.x, p.x + sign * p.range);
                  p.dx = sign * spd;
                } else if (p.dir === "up" || p.dir === "down") {
                  const sign = p.dir === "up" ? -1 : 1;
                  p.minY = Math.min(p.y, p.y + sign * p.range);
                  p.maxY = Math.max(p.y, p.y + sign * p.range);
                  p.dy = sign * spd;
                }
              }
              if (p.dx && p.minX !== void 0 && p.maxX !== void 0 && p.maxX > p.minX) {
                p._cx = (p.minX + p.maxX) * 0.5;
                p._ax = (p.maxX - p.minX) * 0.5;
                const ratio = Math.max(-1, Math.min(1, (p.x - p._cx) / p._ax));
                p._px = Math.asin(ratio);
                p._wx = Math.abs(p.dx) / p._ax * 1.15;
                if (p.dx < 0) p._px = Math.PI - p._px;
              }
              if (p.dy && p.minY !== void 0 && p.maxY !== void 0 && p.maxY > p.minY) {
                p._cy = (p.minY + p.maxY) * 0.5;
                p._ay = (p.maxY - p.minY) * 0.5;
                const ratio = Math.max(-1, Math.min(1, (p.y - p._cy) / p._ay));
                p._py = Math.asin(ratio);
                p._wy = Math.abs(p.dy) / p._ay * 1.15;
                if (p.dy < 0) p._py = Math.PI - p._py;
              }
            }
            const iceT = this.currentStage && this.currentStage._iceTerrain && this.currentStage._iceTerrain.hasIce ? this.currentStage._iceTerrain : null;
            let jammedNow = false;
            if (p._ax) {
              const prevX = p.x;
              const nextPx = p._px + p._wx;
              const nextX = p._cx + Math.sin(nextPx) * p._ax;
              if (iceT && iceT.overlapsRect(nextX, p.y, p.w || 50, p.h || 10)) {
                p.dx = 0;
                jammedNow = true;
              } else {
                p._px = nextPx;
                p.x = nextX;
                p.dx = p.x - prevX;
              }
            } else if (p.dx || p._savedDx) {
              const stepDx = p.dx || p._savedDx;
              const nextX = p.x + stepDx;
              if (iceT && iceT.overlapsRect(nextX, p.y, p.w || 50, p.h || 10)) {
                if (p.dx) p._savedDx = p.dx;
                p.dx = 0;
                jammedNow = true;
              } else {
                p.dx = stepDx;
                p._savedDx = 0;
                p.x = nextX;
                if (p.x < p.minX || p.x > p.maxX) p.dx *= -1;
              }
            }
            if (p._ay) {
              const prevY = p.y;
              const nextPy = p._py + p._wy;
              const nextY = p._cy + Math.sin(nextPy) * p._ay;
              if (iceT && iceT.overlapsRect(p.x, nextY, p.w || 50, p.h || 10)) {
                p.dy = 0;
                jammedNow = true;
              } else {
                p._py = nextPy;
                p.y = nextY;
                p.dy = p.y - prevY;
              }
            } else if (p.dy || p._savedDy) {
              const stepDy = p.dy || p._savedDy;
              const nextY = p.y + stepDy;
              if (iceT && iceT.overlapsRect(p.x, nextY, p.w || 50, p.h || 10)) {
                if (p.dy) p._savedDy = p.dy;
                p.dy = 0;
                jammedNow = true;
              } else {
                p.dy = stepDy;
                p._savedDy = 0;
                p.y = nextY;
                if (p.y < p.minY || p.y > p.maxY) p.dy *= -1;
              }
            }
            if (p.rotSpeed || p.type === "rotating") {
              const nextAng = (p._rotAngle || 0) + (p.rotSpeed || 0.02);
              let rotBlocked = false;
              if (iceT) {
                const pw = p.w || 50, ph = p.h || 10;
                const pcx = p.x + pw * 0.5, pcy = p.y + ph * 0.5;
                const cs = Math.cos(nextAng), sn = Math.sin(nextAng);
                const hw = pw * 0.5, hh = ph * 0.5;
                const segs = Math.max(4, Math.ceil(pw / 16));
                for (let k = 0; k <= segs; k++) {
                  const lx = -hw + pw * k / segs;
                  if (iceT.isSolid(pcx + lx * cs + hh * sn, pcy + lx * sn - hh * cs) || iceT.isSolid(pcx + lx * cs - hh * sn, pcy + lx * sn + hh * cs)) {
                    rotBlocked = true;
                    break;
                  }
                }
              }
              if (rotBlocked) {
                jammedNow = true;
              } else {
                p._rotAngle = nextAng;
              }
            }
            if (jammedNow && !p._iceJammed && this.io) {
              this.io.to(this.id).emit("sfx", { type: "knife_hitwall", x: Math.round(p.x + (p.w || 50) * 0.5), y: Math.round(p.y + (p.h || 10) * 0.5) });
            }
            p._iceJammed = jammedNow;
          });
          if (this.countdown <= 0) {
            this.tickFadeablePlatforms();
          }
        }
        if (this.state === "PLAYING" && this.countdown <= 0) {
          let aliveForHazard = 0;
          for (let i = 0; i < this.fighters.length; i++) {
            const f = this.fighters[i];
            if (f && !f.isDead && !f.isSpectator) aliveForHazard++;
          }
          const minAlive = this.modeType === "training" ? 1 : 2;
          if (aliveForHazard >= minAlive) {
            if (this.currentStage.hazard === "lava") {
              const lSpd = typeof this.currentStage.lavaSpeed === "number" ? this.currentStage.lavaSpeed : 0.5;
              if (this.hazards.lavaY > 160) this.hazards.lavaY = Math.max(160, this.hazards.lavaY - lSpd);
            } else if (this.currentStage.hazard === "poison_rise") {
              if (this.hazards.poisonY === void 0) this.hazards.poisonY = 720;
              if (this.hazards.poisonY > 155) this.hazards.poisonY -= 0.34;
            } else if (this.currentStage.hazard === "saws") {
              const ww = this.worldW || (this.currentStage && this.currentStage.width) || WORLD_W || 1600;
              const maxL = ww * 0.5 - 110;
              const minR = ww * 0.5 + 110;
              if (this.hazards.wallL < maxL) this.hazards.wallL = Math.min(maxL, this.hazards.wallL + 0.8);
              if (this.hazards.wallR > minR) this.hazards.wallR = Math.max(minR, this.hazards.wallR - 0.8);
            }
          }
        }
        if (this.state === "PLAYING" && this.countdown <= 0 && this.currentStage && (this.currentStage.id === "snow_fort" || this.currentStage.id === "grenade_pit")) {
          this._snowRainTick = (this._snowRainTick || 0) + 1;
          if (this._snowRainTick % 140 === 60 && this.pickups.length < 10) {
            const ww = this.worldW || 1600;
            const rx = 160 + Math.random() * Math.max(200, ww - 320);
            const dropType = this.currentStage.id === "grenade_pit" ? "grenade" : "freeze";
            const pk = new WeaponPickup(dropType, rx, -20);
            pk.roomRef = this;
            this.pickups.push(pk);
            if (this._createP2BodyForPickup) this._createP2BodyForPickup(pk);
          }
        }
        const playerCount = Object.keys(this.players).length;
        const dropInterval = this.modeType === "team" ? 1e4 : this.mode && this.mode.getDropInterval ? this.mode.getDropInterval() : playerCount >= 4 ? 6e3 : playerCount >= 3 ? 8e3 : 12e3;
        if (this.state === "PLAYING" && now - this.lastDropTime > dropInterval) {
          if (this.modeType === "team") {
            if (this.boxes.length < 24) {
              const ww = this.worldW || this.currentStage && this.currentStage.width || 1600;
              const rx = 220 + Math.random() * Math.max(200, ww - 440);
              const box = new Box(rx, -40, {});
              this.boxes.push(box);
              this._createP2BodyForBox(box);
            }
            this.lastDropTime = now;
          } else if (this.currentStage && this.currentStage.mutator === "crate_rain") {
            if (this.boxes.length < 18) {
              const rx = 180 + Math.random() * ((this.worldW || 1600) - 360);
              const box = new Box(rx, -40, {});
              this.boxes.push(box);
              this._createP2BodyForBox(box);
            }
            this.lastDropTime = now - (dropInterval - 2400);
          } else {
            this.spawnPickup();
            this.lastDropTime = now;
          }
        }
        if (this.state === "PLAYING" && this.countdown <= 0 && this.currentStage && this.currentStage.mutator) {
          this._mutatorTimer = (this._mutatorTimer || 0) + 1;
          const mut = this.currentStage.mutator;
          if (mut === "one_hp") {
            if (this._mutatorTimer === 1) {
              this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "1 HP \u2014 ONE HIT KILLS!", col: "#ef4444" });
            }
            for (const f of this.fighters) {
              if (f.isDead || f.isSpectator) continue;
              if (f.maxHealth !== 1) f.maxHealth = 1;
              if (f.health > 1) f.health = 1;
            }
          } else if (mut === "spleef") {
            if (this._mutatorTimer === 1) {
              this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "SPLEEF: 0 PLAYER DMG \u2014 BREAK THE ICE!", col: "#38bdf8" });
            }
          } else if (mut === "ghost_forest") {
            for (const f of this.fighters) {
              if (f.isDead || f.isSpectator) continue;
              const revealed = f._revealUntil && now < f._revealUntil || f.dashTimer > 0 || now - (f.lastFireTime || 0) < 950;
              f.buffPhantom = revealed ? 0 : 40;
            }
          } else if (mut === "zero_g_overdrive") {
            for (const f of this.fighters) {
              if (!f.isDead && !f.isSpectator) {
                f.buffAdrenaline = 60;
                f._speedMult = (f._baseSpeedMult || 1) * 1.35;
              }
            }
          } else if (mut === "glitch_lab") {
            if (this._mutatorTimer >= 120 && (this._mutatorTimer - 120) % 270 === 0) {
              this._glitchCount = (this._glitchCount || 0) + 1;
              const doInvert = this._glitchCount % 2 === 0;
              const glitchPool = ["shotgun", "sniper", "rocket", "laser", "minigun", "bow", "sword", "grenade", "ak47", "freeze"];
              for (const f of this.fighters) {
                if (f.isDead || f.isSpectator) continue;
                if (doInvert) f.trapConfusion = 90;
                const pick = glitchPool[Math.floor(Math.random() * glitchPool.length)];
                if (WEAPONS[pick]) {
                  f.weapon = { type: pick, ammo: getPerkWeaponAmmo(f.perk, pick) };
                  this.io.to(f.id).emit("sfx", { type: "pickup_" + pick, x: Math.round(f.x || 0), y: Math.round(f.y || 0) });
                }
              }
              this.io.to(this.id).emit("sfx", { type: "glitch_swap" });
              this.io.to(this.id).emit("vfx", { type: "glitch_pulse" });
              this.io.to(this.id).emit("vfx", {
                type: "mutator_toast",
                text: doInvert ? "GLITCH! WEAPONS SWAPPED + INVERTED!" : "GLITCH! WEAPONS SWAPPED!",
                col: "#c084fc"
              });
            }
          } else if (mut === "thunder_dome") {
            if (this._mutatorTimer >= 140 && (this._mutatorTimer - 140) % 270 === 0) {
              const alive = this.fighters.filter((f) => !f.isDead && !f.isSpectator);
              const xs = [];
              for (const f of alive) {
                const tx = Math.round(f.x + f.w / 2);
                if (!xs.some((ex) => Math.abs(ex - tx) < 70)) xs.push(tx);
                if (xs.length >= 3) break;
              }
              if (xs.length === 0) xs.push(Math.round((this.worldW || 1600) * 0.5));
              this._lightningXs = xs;
              this._lightningWarnTicks = 84;
              this.io.to(this.id).emit("vfx", { type: "lightning_warn", xs: this._lightningXs });
              this.io.to(this.id).emit("sfx", { type: "lightning_warn" });
            }
            if (this._lightningWarnTicks > 0) {
              this._lightningWarnTicks--;
              if (this._lightningWarnTicks === 0 && this._lightningXs) {
                this.io.to(this.id).emit("vfx", { type: "lightning_strike", xs: this._lightningXs });
                this.io.to(this.id).emit("sfx", { type: "lightning_strike" });
                for (const lx of this._lightningXs) {
                  let shieldRoofY = null;
                  if (this.currentStage && this.currentStage._iceTerrain && this.currentStage._iceTerrain.hasIce) {
                    const ice = this.currentStage._iceTerrain;
                    const maxY = this.worldH || (this.currentStage.height || 800);
                    for (let cy = 40; cy <= maxY; cy += 18) {
                      if (ice.overlapsRect(lx - 16, cy - 10, 32, 20)) {
                        shieldRoofY = cy;
                        const blastR = 68;
                        const seed = Math.round((lx * 11 + cy * 17) % 997 + 1);
                        if (ice.carveCircle(lx, cy, blastR, seed)) {
                          this.io.to(this.id).emit("vfx", { type: "ice_carve", x: Math.round(lx), y: cy, r: blastR, s: seed });
                          this.io.to(this.id).emit("sfx", { type: "ice_shatter", x: Math.round(lx), y: cy });
                        }
                        break;
                      }
                    }
                  }
                  for (const f of this.fighters) {
                    if (f.isDead || f.isSpectator) continue;
                    if (shieldRoofY !== null && (f.y + (f.h || 50) * 0.5) > shieldRoofY + 14) continue;
                    if (Math.abs(f.x + f.w / 2 - lx) < 58) {
                      if (f.buffAegis) {
                        f.buffAegis = false;
                        this.io.to(this.id).emit("vfx", { type: "aegis_break", x: f.x + f.w / 2, y: f.y + f.h / 2 });
                        this.io.to(this.id).emit("sfx", { type: "parry", x: Math.round(f.x + f.w / 2), y: Math.round(f.y + f.h / 2) });
                      } else {
                        f.health = Math.max(0, f.health - 75);
                      }
                      f.dy = -12;
                      f.dx += Math.random() < 0.5 ? -6 : 6;
                    }
                  }
                }
                this._lightningXs = null;
              }
            }
          } else if (mut === "wind_canyon") {
            const phase = this._mutatorTimer % 280;
            if (phase === 45) {
              this._windDir = this._windDir === 0 ? Math.random() < 0.5 ? -1 : 1 : -this._windDir;
              this.io.to(this.id).emit("sfx", { type: "wind_gust" });
              this.io.to(this.id).emit("vfx", {
                type: "mutator_toast",
                text: this._windDir > 0 ? ">>> GALE FORCE WIND (CROUCH!) >>>" : "<<< GALE FORCE WIND (CROUCH!) <<<",
                col: "#38bdf8"
              });
            } else if (phase === 245) {
              this._windDir = 0;
            }
            if (this._windDir !== 0) {
              for (const f of this.fighters) {
                if (f.isDead || f.isSpectator) continue;
                f.dx += this._windDir * (f.isCrouching ? 0.2 : f.grounded ? 1.35 : 1.1);
              }
              for (const p of this.projectiles) {
                p.dx += this._windDir * 0.22;
              }
            }
          } else if (mut === "gravity_pulse") {
            if (this._mutatorTimer % 360 === 180) {
              this._gravHigh = !this._gravHigh;
              this.currentStage.gravity = this._gravHigh ? 1.45 : 0.24;
              this.io.to(this.id).emit("vfx", {
                type: "mutator_toast",
                text: this._gravHigh ? "HEAVY GRAVITY!" : "LOW GRAVITY!",
                col: this._gravHigh ? "#f97316" : "#38bdf8"
              });
            }
          } else if (mut === "kings_crown") {
            if (this._crownHolderId) {
              const curKing = this.fighters.find((f) => f.id === this._crownHolderId && !f.isDead && !f.isSpectator);
              if (!curKing) {
                for (const other of this.fighters) other._isKing = false;
                this._crownHolderId = null;
                this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "CROWN RETURNED TO THRONE!", col: "#fbbf24" });
              }
            }
            if (!this._crownHolderId) {
              const crownPlat = (this.currentStage.platforms || []).find((p) => p._isCrown);
              if (crownPlat) {
                for (const f of this.fighters) {
                  if (f.isDead || f.isSpectator) continue;
                  const onCrown = f.x + f.w > crownPlat.x && f.x < crownPlat.x + crownPlat.w && Math.abs(f.y + f.h - crownPlat.y) < 22;
                  if (onCrown) {
                    for (const other of this.fighters) other._isKing = false;
                    this._crownHolderId = f.id;
                    f._isKing = true;
                    this.io.to(this.id).emit("sfx", { type: "crown_pickup" });
                    this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: `${(f.name || "PLAYER").toUpperCase()} CLAIMED THE CROWN!`, col: "#fbbf24" });
                    break;
                  }
                }
              }
            }
            if (this._mutatorTimer % 20 === 0 && this._crownHolderId) {
              const king = this.fighters.find((f) => f.id === this._crownHolderId && !f.isDead && !f.isSpectator);
              if (king) {
                king._isKing = true;
                king.health = Math.min(king.maxHealth || 100, king.health + 2);
                king.buffAdrenaline = 40;
                king._speedMult = (king._baseSpeedMult || 1) * 1.3;
              }
            }
          } else if (mut === "hot_potato") {
            if (this._mutatorTimer === 1) {
              this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "HOT POTATO \u2014 PASS THE BOMB!", col: "#ef4444" });
            }
            if (this._mutatorTimer % 200 === 90 && this.pickups.length < 10) {
              const ww = this.worldW || 1600;
              const rx = 200 + Math.random() * Math.max(200, ww - 400);
              if (Math.random() < 0.35) {
                const pk = new WeaponPickup("freeze", rx, -20);
                pk.roomRef = this;
                this.pickups.push(pk);
                if (this._createP2BodyForPickup) this._createP2BodyForPickup(pk);
              } else {
                const hpBuffs = ["adrenaline", "aegis", "confusion", "phantom", "overdrive"];
                const bType = hpBuffs[Math.floor(Math.random() * hpBuffs.length)];
                const cap = new WeaponPickup("__capsule__", rx, -20);
                cap.isCapsule = true;
                cap.capsuleType = bType;
                cap.roomRef = this;
                this.pickups.push(cap);
                if (this._createP2BodyForPickup) this._createP2BodyForPickup(cap);
              }
            }
            const alive = this.fighters.filter((f) => !f.isDead && !f.isSpectator);
            if (!this._hotPotato) {
              if (this._hotPotatoRespawnT > 0) {
                this._hotPotatoRespawnT--;
              } else if (alive.length >= 2) {
                const chosen = alive[Math.floor(Math.random() * alive.length)];
                this._hotPotato = { holderId: chosen.id, ticks: 420, passCd: 30 };
                this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: `${(chosen.name || "PLAYER").toUpperCase()} HAS THE BOMB!`, col: "#ef4444" });
              }
            } else {
              const holder = alive.find((f) => f.id === this._hotPotato.holderId);
              if (!holder) {
                this._hotPotato = null;
                this._hotPotatoRespawnT = 60;
              } else {
                this._hotPotato.ticks--;
                if (this._hotPotato.passCd > 0) this._hotPotato.passCd--;
                const hpT = this._hotPotato.ticks;
                if (hpT > 0 && (hpT > 120 && hpT % 60 === 0 || hpT <= 120 && hpT % 30 === 0)) {
                  this.io.to(this.id).emit("sfx", { type: "hot_potato_tick" });
                }
                holder._speedMult = (holder._baseSpeedMult || 1) * 1.25;
                if (this._hotPotato.passCd <= 0) {
                  for (const other of alive) {
                    if (other === holder) continue;
                    const dist = Math.hypot(holder.x + holder.w / 2 - (other.x + other.w / 2), holder.y + holder.h / 2 - (other.y + other.h / 2));
                    if (dist < 44) {
                      holder._speedMult = holder._baseSpeedMult || 1;
                      this._hotPotato.holderId = other.id;
                      this._hotPotato.ticks = 420;
                      this._hotPotato.passCd = 28;
                      this.io.to(this.id).emit("sfx", { type: "hot_potato_pass" });
                      this.io.to(this.id).emit("vfx", { type: "parry", x: other.x + 16, y: other.y + 20 });
                      break;
                    }
                  }
                }
                if (this._hotPotato && this._hotPotato.ticks <= 0) {
                  if (holder.buffAegis) {
                    holder.buffAegis = false;
                    holder._speedMult = holder._baseSpeedMult || 1;
                    this.io.to(this.id).emit("sfx", { type: "aegis_break" });
                    this.io.to(this.id).emit("vfx", { type: "aegis_break", x: holder.x + 16, y: holder.y + 25 });
                    this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: `${(holder.name || "PLAYER").toUpperCase()}'S AEGIS BLOCKED THE BOMB!`, col: "#60a5fa" });
                  } else {
                    holder.health = 0;
                    this.io.to(this.id).emit("sfx", { type: "explode" });
                    this.io.to(this.id).emit("vfx", { type: "explosion", x: holder.x + 16, y: holder.y + 25 });
                  }
                  this._hotPotato = null;
                  this._hotPotatoRespawnT = 75;
                }
              }
            }
          } else if (mut === "black_hole") {
            if (!this._blackHole) {
              this._blackHole = { x: 800, y: 315, r: 30, pullR: 460 };
              this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "BLACK HOLE \u2014 IT GROWS STRONGER!", col: "#c084fc" });
            }
            const bh = this._blackHole;
            let aliveForBh = 0;
            for (let i = 0; i < this.fighters.length; i++) {
              const f = this.fighters[i];
              if (f && !f.isDead && !f.isSpectator) aliveForBh++;
            }
            const minAliveBh = this.modeType === "training" ? 1 : 2;
            if (this.state === "PLAYING" && this.countdown <= 0 && aliveForBh >= minAliveBh && bh.r < 720) {
              bh.r = Math.min(720, bh.r + 0.24);
              bh.pullR = Math.min(1450, 480 + (bh.r - 30) * 1.65);
            }
            const g = Math.max(0, (bh.r - 30) / 100);
            const growthScale = Math.min(9.5, 1 + g * 1.05 + g * g * 0.14);
            const crouchAnchor = Math.min(0.92, 0.42 + g * 0.12);
            for (const f of this.fighters) {
              if (f.isDead || f.isSpectator) continue;
              const ddx = bh.x - (f.x + f.w / 2);
              const ddy = bh.y - (f.y + f.h / 2);
              const dist = Math.hypot(ddx, ddy);
              if (dist < bh.r + 12) {
                f.health = 0;
                this.io.to(this.id).emit("sfx", { type: "blackhole" });
              } else if (dist < bh.pullR && dist > 1) {
                const distFactor = 0.22 + 0.78 * (1 - dist / bh.pullR);
                const pull = distFactor * 0.95 * growthScale * (f.isCrouching ? crouchAnchor : 1);
                f.dx += ddx / dist * pull;
                const upPull = ddy / dist * pull * (ddy < 0 ? 1.25 : 1);
                f.dy += upPull;
                if (upPull < -0.55 || pull > 2.2) {
                  f.grounded = false;
                  f.jumping = true;
                }
              }
            }
            for (const b of this.boxes) {
              if (b.broken || !b._p2body) continue;
              const ddx = bh.x - (b.x + b.w / 2), ddy = bh.y - (b.y + b.h / 2);
              const dist = Math.hypot(ddx, ddy);
              if (dist < bh.r + 14) {
                b.hp = 0;
                b.broken = true;
              } else if (dist < bh.pullR && dist > 1) {
                const pull = (1 - dist / bh.pullR) * 28 * growthScale;
                b._p2body.velocity[0] += ddx / dist * pull;
                b._p2body.velocity[1] += ddy / dist * pull;
              }
            }
            for (const p of this.pickups) {
              if (!p._p2body) continue;
              const ddx = bh.x - (p.x + p.w / 2), ddy = bh.y - (p.y + p.h / 2);
              const dist = Math.hypot(ddx, ddy);
              if (dist < bh.r * 0.85) {
                p.grace = -999;
              } else if (dist < bh.pullR && dist > 1) {
                const pull = (1 - dist / bh.pullR) * 32 * growthScale;
                p._p2body.velocity[0] += ddx / dist * pull;
                p._p2body.velocity[1] += ddy / dist * pull;
              }
            }
          } else if (mut === "portal_lab") {
            if (this._mutatorTimer === 1) {
              this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "GRAB BLUE & ORANGE PORTAL DEVICES!", col: "#38bdf8" });
            }
          } else if (mut === "conveyor_factory") {
            if (this._mutatorTimer === 1) {
              this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "CONVEYOR FACTORY \u2014 BREAK CRATES FOR WEAPONS!", col: "#f59e0b" });
            }
            if (this._mutatorTimer % 150 === 20 && this.boxes.length < 20) {
              const waveCount = Math.random() < 0.35 ? 3 + Math.floor(Math.random() * 2) : 1;
              for (let c = 0; c < waveCount && this.boxes.length < 20; c++) {
                const fromLeft = (this._conveyorSide + c) % 2 === 0;
                const offset = Math.floor(c / 2) * 62;
                const sx = fromLeft ? -115 - offset : 1715 + offset;
                const box = new Box(sx, 412, {});
                this.boxes.push(box);
                this._createP2BodyForBox(box);
              }
              this._conveyorSide++;
            }
          }
        }
        // Active portal pair teleportation works on ALL maps (portal gun + static map portals)
        const _allPortalPairs = [];
        if (this._portals && this._portals.blue && this._portals.orange) {
          _allPortalPairs.push({ a: this._portals.blue, b: this._portals.orange, cd: 90 });
        }
        if (Array.isArray(this._staticPortals)) {
          for (let pi = 0; pi < this._staticPortals.length; pi++) {
            _allPortalPairs.push({ a: this._staticPortals[pi].a, b: this._staticPortals[pi].b, cd: 22 });
          }
        }
        if (_allPortalPairs.length > 0) {
          const warpNow = Date.now();
          for (const f of this.fighters) {
            if (f.isDead || f.isSpectator) { f._portalWarp = null; continue; }
            if (f._portalWarp) {
              const w = f._portalWarp;
              f.dx = 0; f.dy = 0;
              if (warpNow >= w.endMs) {
                const dst = w.dst;
                const offX = dst.dir === "left" ? -34 : dst.dir === "right" ? 34 : 0;
                const offY = dst.dir === "up" ? -38 : dst.dir === "down" ? 38 : 0;
                f.x = dst.x - f.w / 2 + offX;
                f.y = dst.y - f.h / 2 + offY;
                if (dst.dir === "up") f.dy = -Math.max(10, Math.abs(w.inDy || 0));
                else if (dst.dir === "down") f.dy = Math.max(6, Math.abs(w.inDy || 0));
                else { f.dx = w.inDx || 0; f.dy = w.inDy || 0; }
                f._portalCd = w.cd;
                f._portalWarp = null;
                f._forcePosSeq = (f._forcePosSeq || 0) + 1;
                this.io.to(this.id).emit("sfx", { type: "portal_warp", x: Math.round(dst.x), y: Math.round(dst.y) });
                this.io.to(this.id).emit("vfx", { type: "portal_warp_vfx", x: Math.round(dst.x), y: Math.round(dst.y), dir: dst.dir || null, kind: "out", col: w.outCol });
              }
              continue;
            }
            if (f._portalCd > 0) f._portalCd--;
            if (f._portalCd > 0) continue;
            const fcx = f.x + f.w / 2, fcy = f.y + f.h / 2;
            for (let pi = 0; pi < _allPortalPairs.length; pi++) {
              const pair = _allPortalPairs[pi];
              const pb = pair.a, po = pair.b;
              const hitA = Math.hypot(fcx - pb.x, fcy - pb.y) < 34;
              const hitB = !hitA && Math.hypot(fcx - po.x, fcy - po.y) < 34;
              if (!hitA && !hitB) continue;
              const src = hitA ? pb : po;
              const dst = hitA ? po : pb;
              const inCol = hitA ? "#38bdf8" : "#fb923c";
              const outCol = hitA ? "#fb923c" : "#38bdf8";
              f._portalWarp = { dst, inDx: f.dx || 0, inDy: f.dy || 0, endMs: warpNow + 220, cd: pair.cd, outCol };
              f.x = src.x - f.w / 2;
              f.y = src.y - f.h / 2;
              f.dx = 0; f.dy = 0;
              f._forcePosSeq = (f._forcePosSeq || 0) + 1;
              clearHarpoonTether(f);
              for (const of2 of this.fighters) {
                if (of2._harpoon && of2._harpoon.targetId === f.id) clearHarpoonTether(of2);
              }
              this.io.to(this.id).emit("sfx", { type: "portal_warp", x: Math.round(src.x), y: Math.round(src.y) });
              this.io.to(this.id).emit("vfx", { type: "portal_warp_vfx", x: Math.round(src.x), y: Math.round(src.y), dir: src.dir || null, kind: "in", col: inCol });
              break;
            }
          }
          // Teleport thrown/moving weapon pickups through portals with 220ms wormhole transit
          for (const pk of this.pickups) {
            if (!pk || pk.stuck) continue;
            if (pk._portalWarp) {
              const w = pk._portalWarp;
              if (warpNow >= w.endMs) {
                const dst = w.dst;
                const pw = pk.w || 40, ph = pk.h || 25;
                const offX = dst.dir === "left" ? -32 : dst.dir === "right" ? 32 : 0;
                const offY = dst.dir === "up" ? -34 : dst.dir === "down" ? 34 : 0;
                pk.x = dst.x - pw * 0.5 + offX;
                pk.y = dst.y - ph * 0.5 + offY;
                const spd = Math.max(5, Math.hypot(w.vx || 0, w.vy || 0));
                if (dst.dir === "up") { pk.dx = (w.vx || 0) * 0.4; pk.dy = -Math.max(8, spd * 0.85); }
                else if (dst.dir === "down") { pk.dx = (w.vx || 0) * 0.4; pk.dy = Math.max(6, spd * 0.85); }
                else if (dst.dir === "left") { pk.dx = -Math.max(6, spd * 0.85); pk.dy = (w.vy || 0) * 0.5; }
                else if (dst.dir === "right") { pk.dx = Math.max(6, spd * 0.85); pk.dy = (w.vy || 0) * 0.5; }
                else { pk.dx = w.vx || 0; pk.dy = w.vy || 0; }
                if (pk._p2body) {
                  pk._p2body.position[0] = pk.x + pw * 0.5;
                  pk._p2body.position[1] = pk.y + ph * 0.5;
                  pk._p2body.velocity[0] = (pk.dx || 0) * 60;
                  pk._p2body.velocity[1] = (pk.dy || 0) * 60;
                  if (pk._p2body.wakeUp) pk._p2body.wakeUp();
                }
                pk._portalCd = w.cd;
                pk._portalWarp = null;
                this.io.to(this.id).emit("sfx", { type: "portal_warp", x: Math.round(dst.x), y: Math.round(dst.y) });
                this.io.to(this.id).emit("vfx", { type: "portal_warp_vfx", x: Math.round(dst.x), y: Math.round(dst.y), dir: dst.dir || null, kind: "out", col: w.outCol });
              }
              continue;
            }
            if (pk._portalCd > 0) { pk._portalCd--; continue; }
            const pw = pk.w || 40, ph = pk.h || 25;
            const pcx = pk.x + pw * 0.5, pcy = pk.y + ph * 0.5;
            for (let pi = 0; pi < _allPortalPairs.length; pi++) {
              const pair = _allPortalPairs[pi];
              const pb = pair.a, po = pair.b;
              const hitA = Math.hypot(pcx - pb.x, pcy - pb.y) < 34;
              const hitB = !hitA && Math.hypot(pcx - po.x, pcy - po.y) < 34;
              if (!hitA && !hitB) continue;
              const src = hitA ? pb : po;
              const dst = hitA ? po : pb;
              const inCol = hitA ? "#38bdf8" : "#fb923c";
              const outCol = hitA ? "#fb923c" : "#38bdf8";
              pk._portalWarp = { dst, vx: pk.dx || 0, vy: pk.dy || 0, endMs: warpNow + 220, cd: pair.cd, outCol };
              pk.x = -9999; pk.y = -9999; pk.dx = 0; pk.dy = 0;
              if (pk._p2body) {
                pk._p2body.position[0] = -9999;
                pk._p2body.position[1] = -9999;
                pk._p2body.velocity[0] = 0;
                pk._p2body.velocity[1] = 0;
              }
              this.io.to(this.id).emit("sfx", { type: "portal_warp", x: Math.round(src.x), y: Math.round(src.y) });
              this.io.to(this.id).emit("vfx", { type: "portal_warp_vfx", x: Math.round(src.x), y: Math.round(src.y), dir: src.dir || null, kind: "in", col: inCol });
              break;
            }
          }
        }
        if (this.physicsWorld && this.countdown <= 0) {
          if (this.currentStage.platforms) {
            for (const plat of this.currentStage.platforms) {
              if (plat._broken || plat._hidden || plat.type === "bumper" || plat.type === "glass" || plat.breakable) {
                if (plat._p2body) {
                  this.physicsWorld.removeBody(plat._p2body);
                  plat._p2body = null;
                  for (const pk of this.pickups) {
                    if (pk._p2body && pk._p2body.wakeUp) pk._p2body.wakeUp();
                  }
                  for (const bx of this.boxes) {
                    if (bx._p2body && bx._p2body.wakeUp) bx._p2body.wakeUp();
                  }
                }
                continue;
              }
              if (!plat._p2body) {
                const pw = plat.w || 50, ph = plat.h || 10;
                const body = new p2.Body({
                  mass: 0,
                  position: [plat.x + pw / 2, plat.y + ph / 2]
                });
                const pShape = new p2.Box({ width: pw, height: ph });
                pShape.collisionGroup = 1;
                pShape.collisionMask = 3;
                body.addShape(pShape);
                this.physicsWorld.addBody(body);
                Object.defineProperty(plat, "_p2body", { value: body, enumerable: false, writable: true, configurable: true });
              }
              if (plat._p2body) {
                if (plat.dx || plat.dy) {
                  plat._p2body.position[0] = plat.x + (plat.w || 50) / 2;
                  plat._p2body.position[1] = plat.y + (plat.h || 10) / 2;
                }
                if (plat.type === "rotating" || plat.rotSpeed) {
                  plat._p2body.angle = plat._rotAngle || 0;
                }
              }
            }
          }
          for (const pickup of this.pickups) {
            if (pickup._p2body) {
              const p2vx = pickup._p2body.velocity[0] / 60;
              const p2vy = pickup._p2body.velocity[1] / 60;
              if (Math.abs(pickup.dx - p2vx) > 0.01 || Math.abs(pickup.dy - p2vy) > 0.01) {
                pickup._p2body.velocity[0] = pickup.dx * 60;
                pickup._p2body.velocity[1] = pickup.dy * 60;
              }
            }
          }
          const stageGrav = (this.currentStage && typeof this.currentStage.gravity === "number") ? this.currentStage.gravity : 0.7;
          const targetP2Grav = (stageGrav / 0.7) * 1500;
          if (Math.abs(this.physicsWorld.gravity[1] - targetP2Grav) > 1) {
            this.physicsWorld.gravity[1] = targetP2Grav;
            for (const box of this.boxes) {
              if (box && box._p2body && typeof box._p2body.wakeUp === "function") box._p2body.wakeUp();
            }
          }
          this.physicsWorld.step(1 / 60);
          for (const pickup of this.pickups) {
            if (pickup._p2body) {
              if (pickup._p2body.angularVelocity > 5) pickup._p2body.angularVelocity = 5;
              if (pickup._p2body.angularVelocity < -5) pickup._p2body.angularVelocity = -5;
            }
          }
          for (const box of this.boxes) {
            if (box._p2body) {
              const bd = box._p2body;
              const nextX = bd.position[0] - box.w / 2;
              const nextY = bd.position[1] - box.h / 2;
              const prevX = box._prevTickX !== void 0 ? box._prevTickX : nextX;
              const prevY = box._prevTickY !== void 0 ? box._prevTickY : nextY;
              box.x = nextX;
              box.y = nextY;
              box.angle = bd.angle;
              // Use actual net displacement so a crate wedged against an ice wall on a conveyor has dx=0 instead of reverse solver bounce!
              const netDx = nextX - prevX;
              const netDy = nextY - prevY;
              box.dx = Math.abs(netDx) < 0.05 ? 0 : Math.max(-18, Math.min(18, netDx));
              box.dy = Math.abs(netDy) < 0.05 ? 0 : Math.max(-18, Math.min(18, netDy));
              box._prevTickX = nextX;
              box._prevTickY = nextY;
            }
          }
          for (const pickup of this.pickups) {
            if (pickup._p2body) {
              pickup.x = pickup._p2body.position[0] - pickup.w / 2;
              pickup.y = pickup._p2body.position[1] - pickup.h / 2;
              pickup.angle = pickup._p2body.angle;
              pickup.dx = pickup._p2body.velocity[0] / 60;
              pickup.dy = pickup._p2body.velocity[1] / 60;
            }
          }
        }
        for (const b of this.boxes) {
          b.useP2 = !!b._p2body;
          b.update(this.currentStage.platforms, this.boxes, this.hazards, this.currentStage, this);
        }
        for (let bi = this.boxes.length - 1; bi >= 0; bi--) {
          if (this.boxes[bi].broken || this.boxes[bi].hp <= 0) {
            if (this.boxes[bi]._p2body && this.physicsWorld) {
              this.physicsWorld.removeBody(this.boxes[bi]._p2body);
              this._p2Bodies.delete(this.boxes[bi]);
              delete this.boxes[bi]._p2body;
            }
            this.boxes.splice(bi, 1);
          }
        }
        if (isWarmup) {
          this._warmupBoxTick = (this._warmupBoxTick || 0) + 1;
          if (this._warmupBoxTick % 260 === 0 && this.boxes.length < 3) {
            const rx = 300 + Math.random() * 1e3;
            const box = new Box(rx, -40, {});
            this.boxes.push(box);
            this._createP2BodyForBox(box);
          }
        }
        for (let fi = 0; fi < this.fighters.length; fi++) {
          const f = this.fighters[fi];
          if (f.trainingDummy && (f.isDead || f.health <= 0)) {
            f.isDead = false;
            f.health = f.maxHealth;
            if (isWarmup) {
              f.x = 788;
              f.y = 170;
            } else {
              const dsp = this._getSpawnPoint(fi + 1);
              f.x = dsp.x;
              f.y = dsp.y;
            }
            f.dx = 0;
            f.dy = 0;
          } else if ((isWarmup || this.modeType === "training" || (this.modeType === "deathmatch" && this.state === "PLAYING")) && (f.isDead || f.health <= 0)) {
            const isDmLive = this.modeType === "deathmatch" && this.state === "PLAYING";
            if (isDmLive && !f._dmCountedDeath) {
              f._dmCountedDeath = true;
              f._dmDeathStreak = (f._dmDeathStreak || 0) + 1;
              f._dmUpgradeType = null;
              f._dmJuggTicks = 0;
              f.isJuggernaut = false;
              f.w = 32;
              f.h = 50;
              if (f._isKing) {
                f._isKing = false;
                this._crownHolderId = null;
                const ww = this.worldW || 3400;
                const wh = this.worldH || 1400;
                const cx = Math.round(f.x + 16);
                const cy = Math.round(f.y + 16);
                const hasFloorBelow = (this.currentStage && Array.isArray(this.currentStage.platforms)) && this.currentStage.platforms.some(
                  (p) => p && !p._broken && !p._hidden && cx >= p.x - 16 && cx <= p.x + p.w + 16 && p.y >= cy - 20 && p.y <= cy + 280
                );
                if (!hasFloorBelow || cx < 140 || cx > ww - 140 || cy > wh - 220 || cy < 60) {
                  const cs = (this.currentStage && this.currentStage.centerSpot) || { x: Math.round(ww * 0.5), y: 554 };
                  this._dmCrownSpot = { x: cs.x, y: cs.y };
                } else {
                  this._dmCrownSpot = { x: cx, y: cy };
                }
              }
            }
            f._warmupRespawnT = (f._warmupRespawnT || 0) + 1;
            const respawnTicks = isDmLive ? 300 : 140;
            if (f._warmupRespawnT >= respawnTicks) {
              const prevWepType = this.modeType === "training" && f.weapon ? f.weapon.type : null;
              const prevInf = !!f._infAmmo;
              const sp = isDmLive ? this._getSmartDmSpawn(f) : this._getSpawnPoint(fi);
              f.reset(null);
              f.x = sp.x;
              f.y = sp.y;
              if (f._pendingPerk) { f.perk = f._pendingPerk; f._pendingPerk = null; }
              applyPerk(f, f.perk || "none");
              if (this.currentStage && this.currentStage.mutator === "one_hp") {
                f.maxHealth = 1;
              }
              f.health = f.maxHealth;
              if (isDmLive) {
                this._giveDmLoadout(f);
                f._spawnShieldTicks = 90;
                f._dmCountedDeath = false;
                const leaderKills = this.fighters.reduce((mx, o) => Math.max(mx, o ? (o.kills || 0) : 0), 0);
                if ((leaderKills - (f.kills || 0) >= 5) || (f._dmDeathStreak || 0) >= 3) {
                  f.buffAegis = true;
                  f.buffAdrenaline = Math.max(f.buffAdrenaline || 0, 480);
                  f._dmDeathStreak = 0;
                  this.io.to(this.id).emit("sfx", { type: "buff_aegis", x: Math.round(f.x), y: Math.round(f.y) });
                }
              } else if (prevWepType && WEAPONS[prevWepType]) {
                f.weapon = { type: prevWepType, ammo: getPerkWeaponAmmo(f.perk, prevWepType) };
              } else if (this.currentStage && this.currentStage.defaultWeapon && WEAPONS[this.currentStage.defaultWeapon]) {
                f.weapon = { type: this.currentStage.defaultWeapon, ammo: getPerkWeaponAmmo(f.perk, this.currentStage.defaultWeapon) };
              }
              f._infAmmo = prevInf;
              f._warmupRespawnT = 0;
              f._forcePosSeq = (f._forcePosSeq || 0) + 1;
            }
          }
          if (f._dmJuggTicks > 0 && !f.isDead && !f.isSpectator) {
            f._dmJuggTicks--;
            if (f._dmJuggTicks <= 0) {
              f.isJuggernaut = false;
              f.w = 32;
              f.h = 50;
              applyPerk(f, f.perk || "none");
              f.health = Math.min(f.health, f.maxHealth);
              this._giveDmLoadout(f);
            }
          }
          if (f._spawnShieldTicks > 0 && !f.isDead && !f.isSpectator) {
            if (f.input && (f.input.attack || f.input.throw)) {
              f._spawnShieldTicks = 0;
            } else {
              f._spawnShieldTicks--;
              f.health = f.maxHealth;
            }
          }
          if (f.isBot && !f.isDead && !f.isSpectator) {
            if ((this.state === "PLAYING" || isWarmup) && this.countdown <= 0) {
              updateBotAI(f, this, now);
            } else if (this.state === "GAME_OVER") {
              const emotes = ["flip", "dance", "wave", "taunt", "bow", "flex", "laugh", "salute", "spin", "sit"];
              const emoteStr = !f._wonEmoteDone ? emotes[Math.floor(Math.random() * emotes.length)] : null;
              f._wonEmoteDone = true;
              f.setInput({
                left: false,
                right: false,
                up: false,
                down: false,
                dash: false,
                attack: false,
                throw: false,
                emoteStr
              });
            } else {
              f.setInput({ left: false, right: false, up: false, down: false, dash: false, attack: false, throw: false });
            }
          }
          f.update(this.fighters, this.projectiles, this.currentStage, this.pickups, this.boxes, this, now, this.hazards);
          if (f._spawnShieldTicks > 0 && !f.isSpectator) {
            f.health = f.maxHealth;
            f.isDead = false;
          }
          tickBuffs(f, this);
        }
        const targets = this.fighters;
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          this.projectiles[i].update(targets, this.currentStage, this.boxes, this, this.pickups);
          if (this.projectiles[i].dead) this.projectiles.splice(i, 1);
        }
        if (this._staffLightnings && this._staffLightnings.length > 0) {
          for (let i = this._staffLightnings.length - 1; i >= 0; i--) {
            const st = this._staffLightnings[i];
            st.warnTicks--;
            if (st.warnTicks <= 0) {
              this._staffLightnings.splice(i, 1);
              this.io.to(this.id).emit("vfx", { type: "lightning_strike", xs: [st.x] });
              this.io.to(this.id).emit("sfx", { type: "lightning_strike", x: st.x, y: st.y });
              const owner = this.fighters.find((f) => f.id === st.ownerId) || null;
              const isWarmup = (this.modeType === "ffa" || this.modeType === "deathmatch") && this.state === "WAITING_FOR_PLAYERS";
              const isSpleef = this.currentStage && this.currentStage.mutator === "spleef";
              for (const f of this.fighters) {
                if (f.isDead || f.isSpectator) continue;
                if (this.modeType === "team" && owner && f !== owner && f.team && owner.team && f.team === owner.team) continue;
                if (this.isJuggernautRound && owner && f !== owner && !owner.isJuggernaut && !f.isJuggernaut) continue;
                if (Math.abs(f.x + (f.w || 32) * 0.5 - st.x) < (st.radius || 58)) {
                  if (f.buffAegis) {
                    f.buffAegis = false;
                    this.io.to(this.id).emit("sfx", { type: "aegis_break", x: Math.round(f.x + (f.w || 32) * 0.5), y: Math.round(f.y + (f.h || 50) * 0.5) });
                    this.io.to(this.id).emit("vfx", { type: "aegis_break", x: f.x + (f.w || 32) * 0.5, y: f.y + (f.h || 50) * 0.5 });
                    continue;
                  }
                  const dmg = isSpleef ? 0 : st.dmg || 40;
                  const curHp = f.health || 0;
                  const newHp = Math.max(0, curHp - dmg);
                  f.health = newHp;
                  f._lastDamageTime = now;
                  applyFighterKnockback(f, (f.x + (f.w || 32) * 0.5 >= st.x ? 1 : -1) * 5, -10, this, false);
                  if (!isWarmup && curHp > 0 && newHp <= 0 && owner && owner !== f && dmg > 0) {
                    owner.kills++;
                    if (typeof this.announceKill === "function") {
                      this.announceKill(owner, f, { isHeadshot: false, isMelee: false });
                    }
                    if (owner.perk === "vampire") {
                      owner.health = Math.min(owner.maxHealth || 100, (owner.health || 0) + 15);
                    }
                  }
                  this.io.to(this.id).emit("vfx", { type: "hit", x: Math.round(f.x + 16), y: Math.round(f.y + 25), dmg, col: "#22d3ee", targetId: f.id });
                }
              }
              if (this.boxes) {
                for (const b of this.boxes) {
                  if (!b || b.broken || b.hp <= 0) continue;
                  if (Math.abs(b.x + (b.w || 40) * 0.5 - st.x) < (st.radius || 58)) {
                    b.hp -= st.dmg || 40;
                  }
                }
              }
              const strikeR = st.radius || 58;
              if (this.currentStage && this.currentStage._iceTerrain && this.currentStage._iceTerrain.hasIce) {
                const ice = this.currentStage._iceTerrain;
                const blastR = Math.round(strikeR * 0.9);
                const maxY = this.worldH || (this.currentStage.height || 900);
                let carvedAny = false;
                for (let cy = 24; cy <= maxY; cy += Math.max(36, Math.round(blastR * 0.9))) {
                  if (!ice.overlapsRect(st.x - blastR, cy - blastR, blastR * 2, blastR * 2)) continue;
                  const seed = Math.round((st.x * 11 + cy * 17) % 997 + 1);
                  if (ice.carveCircle(st.x, cy, blastR, seed)) {
                    carvedAny = true;
                    this.io.to(this.id).emit("vfx", { type: "ice_carve", x: Math.round(st.x), y: cy, r: blastR, s: seed });
                  }
                }
                if (carvedAny) {
                  this.io.to(this.id).emit("sfx", { type: "ice_shatter", x: Math.round(st.x), y: Math.round(st.y || 300) });
                }
              }
              if (this.currentStage && Array.isArray(this.currentStage.platforms)) {
                const snapPlats = this.currentStage.platforms.slice();
                for (const gp of snapPlats) {
                  if (!gp || gp._broken || gp._hidden) continue;
                  if (gp.type !== "glass" && !gp.breakable && !gp._iceStaffBlock) continue;
                  if (st.x >= gp.x - strikeR * 0.6 && st.x <= gp.x + (gp.w || 0) + strikeR * 0.6) {
                    carveGlassPlatform(this.currentStage.platforms, gp, st.x, gp.y + (gp.h || 20) * 0.5, Math.round(strikeR * 1.5), st.dmg || 50, this);
                  }
                }
              }
            }
          }
        }
        for (const f of this.fighters) {
          if (f.isDead && (f._harpoon || f._hammerCharge || f._lightningCharge || f._laserState)) {
        f._laserState = null;
            clearSpecialWeaponStates(f);
          }
          if (f.isDead && !f._recordedDeathPos) {
            f._recordedDeathPos = true;
            this._lastDeathPos = { x: Math.round((f.x || 0) + (f.w || 32) * 0.5), y: Math.round((f.y || 0) + (f.h || 50) * 0.5) };
            if (this.isMenuDemo && f.isBot && this.state === "PLAYING" && this._slowMoTicks <= 0 && (!this._lastDemoSlowAt || now - this._lastDemoSlowAt > 4500)) {
              this._lastDemoSlowAt = now;
              this._slowMoTicks = 60;
              if (this.io) this.io.to(this.id).emit("demoKillCam", this._lastDeathPos);
            }
          } else if (!f.isDead) {
            f._recordedDeathPos = false;
            if (!f.isSpectator) {
              if (!f._posHist) f._posHist = [];
              f._posHist.push({ ts: now, x: f.x, y: f.y, w: f.w || 24, h: f.h || 56, c: !!f.isCrouching, jg: !!f.isJuggernaut });
              if (f._posHist.length > 22) f._posHist.shift();
            }
          }
        }
        if (this.state === "PLAYING" && this.countdown <= 0 && this.modeType !== "training" && this.modeType !== "deathmatch" && this.fighters.length > 1) {
          this._roundTicks = (this._roundTicks || 0) + 1;
          const sdThreshold = this.modeType === "team" ? Math.max(30, this.timeLimit || 120) * 60 : 2400;
          if (!this._suddenDeath && this._roundTicks === sdThreshold - 300) {
            this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "SUDDEN DEATH IN 5 SECONDS!", col: "#f59e0b" });
            this.io.to(this.id).emit("sfx", { type: "lightning_warn" });
          }
          if (!this._suddenDeath && this._roundTicks >= sdThreshold) {
            this._suddenDeath = true;
            this._sdInset = 0;
            this.io.to(this.id).emit("vfx", { type: "mutator_toast", text: "SUDDEN DEATH  •  WALLS CLOSING IN!", col: "#ef4444" });
            this.io.to(this.id).emit("sfx", { type: "lightning_warn" });
            const sdWeps = ["awp", "rocket", "hammer", "lightning_staff", "blood_staff"];
            const chosen = sdWeps[Math.floor(Math.random() * sdWeps.length)];
            const ww = this.worldW || 1600;
            const pk = new WeaponPickup(chosen, ww * 0.5 - 20, 90);
            pk.roomRef = this;
            this.pickups.push(pk);
            if (this._createP2BodyForPickup) this._createP2BodyForPickup(pk);
          }
        }
        if (this.state === "PLAYING" && this._suddenDeath) {
          this._roundTicks = (this._roundTicks || 0) + 1;
          const ww = (this.currentStage && this.currentStage.width) || this.worldW || 1600;
          const maxInset = Math.max(120, ww * 0.5 - 140);
          this._sdInset = Math.min(maxInset, (this._sdInset || 0) + 0.72);
          for (const f of this.fighters) {
            if (f.isDead || f.isSpectator) continue;
            const cx = (f.x || 0) + (f.w || 32) * 0.5;
            if (cx < this._sdInset || cx > ww - this._sdInset) {
              f.health = Math.max(0, (f.health || 0) - 0.42);
              const pushDir = cx < this._sdInset ? 1 : -1;
              f.dx = (f.dx || 0) + pushDir * 0.38;
              if (this._roundTicks % 18 === 0) {
                this.io.to(this.id).emit("vfx", { type: "hit", x: cx, y: (f.y || 0) + 24, dmg: 8, col: "#ef4444", targetId: f.id });
              }
            }
          }
        }
        for (let i = this.pickups.length - 1; i >= 0; i--) {
          this.pickups[i].useP2 = !!this.pickups[i]._p2body;
          this.pickups[i].update(this.currentStage.platforms, this.boxes, this.fighters, this.hazards, this.currentStage, this.pickups, this);
          if (this.pickups[i].grace === -999) {
            if (this.pickups[i]._p2body && this.physicsWorld) {
              this.physicsWorld.removeBody(this.pickups[i]._p2body);
              this._p2Bodies.delete(this.pickups[i]);
            }
            this.pickups.splice(i, 1);
          }
        }
      }
      if (this.modeType === "training") {
        for (const f of this.fighters) {
          if (f._infAmmo && f.weapon && WEAPONS[f.weapon.type] && f.weapon.ammo < WEAPONS[f.weapon.type].ammo) {
            f.weapon.ammo = WEAPONS[f.weapon.type].ammo;
          }
        }
      }
      if (this.modeType === "deathmatch" && this.state === "PLAYING") {
        this._dmTicks = (this._dmTicks || 0) + 1;
        // Periodic top-down Buff Capsule drops (every 12s, max 4 capsules on map — no weapon spam)
        if (this._dmTicks > 0 && this._dmTicks % 720 === 0) {
          const capCount = this.pickups.filter((p) => p && p.isCapsule).length;
          if (capCount < 4) {
            const ww = this.worldW || 3400;
            const rx = 280 + Math.random() * Math.max(600, ww - 560);
            const pk = new WeaponPickup("__capsule__", rx, 50, (Math.random() - 0.5) * 2, 1.5);
            pk.capsuleType = randomCapsuleType();
            pk.isCapsule = true;
            pk.roomRef = this;
            this.pickups.push(pk);
            if (this._createP2BodyForPickup) this._createP2BodyForPickup(pk);
          }
        }
        // Passive King's Crown HP Regen (+2 HP every 15 ticks = +8 HP/sec)
        if (this._dmTicks % 15 === 0) {
          for (const f of this.fighters) {
            if (f && f._isKing && !f.isDead && !f.isSpectator && f.health < (f.maxHealth || 100)) {
              f.health = Math.min(f.maxHealth || 100, f.health + 2);
            }
          }
        }
        // Center Control Point: alternates between King's Crown (if unheld) and Unique Center Buff
        if (this._dmTicks >= (this._dmNextCenterAt || 1500)) {
          this._dmNextCenterAt = this._dmTicks + 2100; // every 35s
          const cs = (this.currentStage && this.currentStage.centerSpot) || { x: Math.round((this.worldW || 3400) * 0.5), y: 560 };
          this._dmCenterToggle = (this._dmCenterToggle || 0) + 1;
          const someoneKing = this.fighters.some((o) => o && o._isKing && !o.isDead);
          if (!someoneKing && !this._dmCrownSpot && (this._dmCenterToggle % 2 === 1)) {
            this._dmCrownSpot = { x: cs.x, y: cs.y };
            this.io.to(this.id).emit("sfx", { type: "buff_aegis", x: cs.x, y: cs.y });
          } else {
            const centerBuffs = ["aegis", "overdrive", "adrenaline", "medkit"];
            const cb = centerBuffs[Math.floor(Math.random() * centerBuffs.length)];
            const pk = new WeaponPickup("__capsule__", cs.x, cs.y - 30, 0, -2);
            pk.capsuleType = cb;
            pk.isCapsule = true;
            pk.roomRef = this;
            this.pickups.push(pk);
            if (this._createP2BodyForPickup) this._createP2BodyForPickup(pk);
          }
        }
        // Check King's Crown pickup
        if (this._dmCrownSpot) {
          for (const f of this.fighters) {
            if (!f || f.isDead || f.isSpectator) continue;
            if (Math.hypot((f.x + 16) - this._dmCrownSpot.x, (f.y + 25) - this._dmCrownSpot.y) < 48) {
              f._isKing = true;
              this._crownHolderId = f.id;
              this._dmCrownSpot = null;
              f.buffAdrenaline = Math.max(f.buffAdrenaline || 0, 360);
              this.io.to(this.id).emit("sfx", { type: "buff_aegis", x: Math.round(f.x), y: Math.round(f.y) });
              break;
            }
          }
        }
        // Global Chaos Events (every ~45s, lasts 14s)
        if (this._dmEventTimer > 0) {
          this._dmEventTimer--;
          if (this._dmEvent === "CRATE_SHOWER" && this._dmEventTimer % 110 === 0) {
            const rx = 260 + Math.random() * Math.max(600, (this.worldW || 3400) - 520);
            const pk = new WeaponPickup("__capsule__", rx, 50, (Math.random() - 0.5) * 3, 2);
            pk.capsuleType = randomCapsuleType();
            pk.isCapsule = true;
            pk.roomRef = this;
            this.pickups.push(pk);
            if (this._createP2BodyForPickup) this._createP2BodyForPickup(pk);
          }
          if (this._dmEventTimer <= 0) {
            if (this._dmEvent === "LOW_GRAVITY" && this.currentStage) {
              this.currentStage.gravity = this._dmBaseGravity;
            }
            this._dmEvent = null;
          }
        } else if (this._dmTicks >= (this._dmNextEventAt || 2400)) {
          this._dmNextEventAt = this._dmTicks + 2700; // every 45s
          const evPool = ["SPEED_FRENZY", "GHOST_HUNT", "OVERDRIVE_RUSH", "LOW_GRAVITY", "CRATE_SHOWER"].filter((ev) => ev !== this._dmLastEventType);
          const ev = evPool[Math.floor(Math.random() * evPool.length)];
          this._dmLastEventType = ev;
          this._dmEvent = ev;
          this._dmEventTimer = 840; // 14s
          if (ev === "SPEED_FRENZY") {
            this.fighters.forEach((f) => { if (f && !f.isDead && !f.isSpectator) f.buffAdrenaline = Math.max(f.buffAdrenaline || 0, 840); });
            this.io.to(this.id).emit("sfx", { type: "buff_adrenaline" });
          } else if (ev === "GHOST_HUNT") {
            this.fighters.forEach((f) => { if (f && !f.isDead && !f.isSpectator) f.buffPhantom = Math.max(f.buffPhantom || 0, 840); });
            this.io.to(this.id).emit("sfx", { type: "buff_phantom" });
          } else if (ev === "OVERDRIVE_RUSH") {
            this.fighters.forEach((f) => { if (f && !f.isDead && !f.isSpectator) f.buffOverdriveDashes = Math.max(f.buffOverdriveDashes || 0, 5); });
            this.io.to(this.id).emit("sfx", { type: "buff_overdrive" });
          } else if (ev === "LOW_GRAVITY" && this.currentStage) {
            this.currentStage.gravity = 0.36;
            this.io.to(this.id).emit("sfx", { type: "buff_overdrive" });
          } else if (ev === "CRATE_SHOWER") {
            this.io.to(this.id).emit("sfx", { type: "buff_medkit" });
          }
        }
      }
      if (this.state === "PLAYING") {
        let aliveCount = 0;
        let winner = null;
        for (const f of this.fighters) {
          if (!f.isDead && !f.isSpectator) {
            aliveCount++;
            winner = f;
          }
        }
        let isGameOver = false;
        let winMsg = winner ? winner.name : "NOBODY";
        if (this.isJuggernautRound) {
          const jugg = this.fighters.find((f) => f.isJuggernaut);
          if (!jugg || jugg.isDead) {
            isGameOver = true;
            winMsg = "PEOPLE WIN";
          } else if (!jugg.isDead && aliveCount <= 1) {
            isGameOver = true;
            winMsg = "JUGGERNAUT WINS";
          }
        } else if (this.modeType === "team") {
          const aliveTeams = new Set(this.fighters.filter((f) => !f.isDead && !f.isSpectator && f.team).map((f) => f.team));
          if (aliveTeams.size <= 1 && this.fighters.length > 1) {
            isGameOver = true;
            const winTeam = [...aliveTeams][0];
            if (winTeam) {
              this.teamScores[winTeam]++;
              if (this.teamScores[winTeam] >= 10) this.matchWinner = winTeam;
            }
            winMsg = winTeam ? `${winTeam.toUpperCase()} TEAM WINS` : "NOBODY";
            this.broadcastRoomInfo();
          }
        } else if (this.modeType === "deathmatch") {
          const sorted = this.fighters
            .filter((f) => f && !f.isSpectator && !f.trainingDummy)
            .sort((a, b) => (b.kills - a.kills) || (a.deaths - b.deaths));
          const top = sorted[0] || null;
          const timeUp = (this._dmTicks || 0) >= (this.dmTimeLimit || 300) * 60;
          if (timeUp && top) {
            isGameOver = true;
            winner = top;
            this.matchWinner = top.name;
            winMsg = `${top.name} WINS (${top.kills} KILLS)`;
          }
        } else if (this.modeType !== "training") {
          if (aliveCount <= 1 && this.fighters.length > 1) {
            isGameOver = true;
            if (winner) {
              if (!this.ffaWins) this.ffaWins = {};
              this.ffaWins[winner.name] = (this.ffaWins[winner.name] || 0) + 1;
            }
          }
        }
        if (isGameOver && this.fighters.length > 1) {
          this.state = "GAME_OVER";
          this._slowMoTicks = 108;
          const fkPos = this._lastDeathPos || (winner ? { x: Math.round(winner.x + 16), y: Math.round(winner.y + 25) } : { x: Math.round((this.worldW || 1600) * 0.5), y: 360 });
          const dmLeaderboard = this.modeType === "deathmatch"
            ? this.fighters
                .filter((f) => f && !f.isSpectator && !f.trainingDummy)
                .sort((a, b) => (b.kills - a.kills) || (a.deaths - b.deaths))
                .map((f) => ({ id: f.id, name: f.name, kills: f.kills || 0, deaths: f.deaths || 0, color: f.color, isKing: !!f._isKing }))
            : null;
          this.io.to(this.id).emit("gameOver", {
            winner: winMsg,
            mode: this.modeType,
            teamScores: this.teamScores,
            matchWinner: this.matchWinner,
            isJuggernautRound: this.isJuggernautRound,
            juggernautWon: this.isJuggernautRound && winMsg === "JUGGERNAUT WINS",
            dmLeaderboard,
            dmReturnSec: this.modeType === "deathmatch" ? 10 : 0,
            fk: fkPos
          });
          if (this.onGameOverCallback) {
            this.onGameOverCallback(this.buildMatchRecords(winMsg, winner));
          }
          if (this.isMenuDemo) {
            this.matchWinner = null;
            this.ffaWins = {};
            setTimeout(() => {
              if (!this.isMenuDemo) return;
              this.state = "PLAYING";
              this.countdown = 0;
              this.prepareNewRound();
            }, 1800);
          } else if (this.modeType === "deathmatch") {
            if (this._dmEndTimer) clearTimeout(this._dmEndTimer);
            this._dmEndTimer = setTimeout(() => {
              this._dmEndTimer = null;
              if (!this.loop) return;
              this.matchWinner = null;
              this.enterWarmup();
              this.broadcastRoomInfo();
            }, 10000);
          } else if (!this.matchWinner) {
            setTimeout(() => {
              this.state = "COUNTDOWN";
              this.countdown = 3;
              this.prepareNewRound();
              this.startCountdown();
            }, 3500);
          }
        }
      }
      const platSig = this._computePlatformSig();
      if (platSig !== this._lastPlatformSig) {
        this._lastPlatformSig = platSig;
        if (this.currentStage && this.currentStage.platforms) {
          this.io.to(this.id).emit("platforms", this.currentStage.platforms.filter((p) => !p._broken && !p._hidden));
        }
      }
      this._tickCount++;
      if (this._slowMoTicks > 0) {
        if (!isSlowSkip) this.broadcastState();
      } else if (this._tickCount % SNAPSHOT_EVERY === 0) {
        this.broadcastState();
      }
      expectedTime += TICK_MS;
      const nowEnd = performance.now();
      let drift = expectedTime - nowEnd;
      if (drift < -250) {
        expectedTime = nowEnd + TICK_MS;
        drift = TICK_MS;
      }
      setTimeout(tick, Math.max(0, drift));
    };
    setTimeout(tick, TICK_MS);
  }
  broadcastState() {
    this._snapSeq = (this._snapSeq || 0) + 1 | 0;
    const isMetaKeyframe = this._snapSeq % 15 === 1;
    const isWorldKeyframe = this._snapSeq % 30 === 1;
    const fOut = [];
    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      const o = {
        id: f.id,
        x: f.x | 0,
        y: f.y | 0,
        a: +f.angle.toFixed(2),
        h: f.health | 0
      };
      const metaKey = `${f.name}|${f.color}|${f.aura || ""}|${f.hat || ""}|${f.perk || ""}|${f.team || ""}`;
      if (isMetaKeyframe || f._lastMetaKey !== metaKey) {
        f._lastMetaKey = metaKey;
        o.n = f.name;
        o.c = f.color;
        if (f.aura && f.aura !== "none") o.au = f.aura;
        if (f.hat && f.hat !== "none") o.ht = f.hat;
        if (f.perk && f.perk !== "none") o.pk = f.perk;
        if (f.team) o.tm = f.team;
        o.mf = 1;
      }
      const dy = +(f.dy || 0).toFixed(1);
      if (dy) o.dy = dy;
      if (f.isDead) o.d = 1;
      if (!f.isDead && !f.isSpectator && f.input && f.input.mousePos) {
        o.mx = f.input.mousePos.x | 0;
        o.my = f.input.mousePos.y | 0;
      }
      if (f.dashTimer > 0 || f.isDashing) o.dash = 1;
      if (f.anim) o.an = f.anim;
      if (f.animT) o.at = f.animT | 0;
      if (f._swordCombo) o.sc = 1;
      if (f.weapon) o.w = { t: f.weapon.type, a: f.weapon.ammo };
      if (f.weapon && f.weapon.type === "bow" && f._bowCharge) o.bc = +Math.min(1, f._bowCharge / 45).toFixed(2);
      if (f.weapon && f.weapon.type === "hammer" && f._hammerCharge) o.hc = +Math.min(1, f._hammerCharge / 90).toFixed(2);
      if (f.weapon && f.weapon.type === "lightning_staff" && f._lightningCharge) o.lc = +Math.min(1, f._lightningCharge / 30).toFixed(2);
      if (f.weapon && f.weapon.type === "laser" && f._laserState) {
        const ls = f._laserState;
        const maxT = ls.phase === "firing" ? 60 : 12;
        o.ls = { p: ls.phase === "firing" ? 2 : 1, a: +ls.angle.toFixed(3), k: +Math.max(0, Math.min(1, ls.ticksLeft / maxT)).toFixed(2) };
      }
      if (f.weapon && f.weapon.type === "harpoon" && f._harpoon) {
        const hh = f._harpoon;
        const nowMs = Date.now();
        const ph = hh.phase === "flying" ? "f" : hh.phase === "latched_wall" ? "w" : hh.phase === "latched_fighter" ? "e" : hh.phase === "pulling" ? "p" : "m";
        const hto = { ph, x: Math.round(hh.x || 0), y: Math.round(hh.y || 0) };
        if (hh.targetId) hto.tid = hh.targetId;
        if (hh.expiresAt && (ph === "w" || ph === "e")) hto.rem = +Math.max(0, Math.min(1, (hh.expiresAt - nowMs) / 2000)).toFixed(2);
        if (ph === "m" && hh.reelMs > 0) hto.r = +Math.min(1, hh.reelMs / 1200).toFixed(2);
        o.htp = hto;
      }
      if (f.kills) o.k = f.kills;
      if (f.deaths) o.de = f.deaths;
      if (f.lastFireTime) o.lf = f.lastFireTime;
      if (f.currentEmote) o.em = f.currentEmote;
      if (f.emoteTimer) o.emt = f.emoteTimer | 0;
      if (f.dashCooldown > 0) o.dcd = f.dashCooldown | 0;
      if (f.isSpectator) o.sp = 1;
      if (f.isJuggernaut) o.jg = 1;
      if (f.maxHealth && f.maxHealth !== 100) o.mh = f.maxHealth;
      if (f.iceTimer > 0) o.ic = f.iceTimer | 0;
      if (f.buffPhantom > 0) o.ph = f.buffPhantom | 0;
      if (f.buffAdrenaline > 0) o.ad = f.buffAdrenaline | 0;
      if (f.buffOverdriveDashes > 0) o.od = f.buffOverdriveDashes | 0;
      if (f.buffAegis) o.ae = 1;
      if (f.trapPoison > 0) o.po = f.trapPoison | 0;
      if (f.trapConfusion > 0) o.cf = f.trapConfusion | 0;
      if (f.trapDisarm > 0) o.da = f.trapDisarm | 0;
      if (f.trapJackTimer > 0) o.jk = f.trapJackTimer | 0;
      if (f._isKing) o.kg = 1;
      if (f._spawnShieldTicks > 0) o.ss = 1;
      if (f._dmUpgradeType) o.lr = f._dmUpgradeType;
      if ((f._killStreak || 0) >= 2) o.ks = f._killStreak;
      if (this.modeType === "deathmatch" && f.isDead && f._warmupRespawnT > 0) {
        o.rt = +Math.max(0, (300 - f._warmupRespawnT) / 60).toFixed(1);
      }
      if (f.grounded) o.g = 1;
      if (f.isCrouching) o.cr = 1;
      if (f._isHarpoonPulled) o.hpul = 1;
      if (f._portalWarp) o.pw = 1;
      const perfNow = performance.now();
      if (f._lowGravUntil && perfNow < f._lowGravUntil) o.lg = 1;
      if (f._airDashLockUntil && perfNow < f._airDashLockUntil) o.adl = 1;
      if (f._forcePosSeq) o.fps = f._forcePosSeq;
      fOut.push(o);
    }
    const pOut = [];
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p._portalWarp) continue;
      const po = { id: p.id, x: p.x | 0, y: p.y | 0, t: p.type, a: +p.angle.toFixed(2), c: p.col };
      const vx = +(p.dx || 0).toFixed(1);
      const vy = +(p.dy || 0).toFixed(1);
      if (vx) po.vx = vx;
      if (vy) po.vy = vy;
      pOut.push(po);
    }
    let uSig = "" + this.pickups.length;
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      uSig += `|${p.type},${p.x | 0},${p.y | 0},${(p.angle || 0) * 10 | 0}`;
    }
    let uOut = null;
    if (isWorldKeyframe || uSig !== this._lastUSig) {
      this._lastUSig = uSig;
      uOut = [];
      for (let i = 0; i < this.pickups.length; i++) {
        const p = this.pickups[i];
        const uo = { id: p.id, t: p.type, x: p.x | 0, y: p.y | 0 };
        const a = +(p.angle || 0).toFixed(2);
        if (a) uo.a = a;
        if (p.w && p.w !== 40) uo.w = p.w;
        if (p.h && p.h !== 25) uo.h = p.h;
        if (p.capsuleType) uo.ct = p.capsuleType;
        const isTeamWep = this.modeType === "team" && p.type !== "blood_orb" && !p.capsuleType;
        if (p.expiresAt && !isTeamWep) uo.exp = p.expiresAt;
        uOut.push(uo);
      }
    }
    let bSig = "" + this.boxes.length;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      bSig += `|${b.x | 0},${b.y | 0},${b.broken ? 1 : 0}`;
    }
    let bOut = null;
    if (isWorldKeyframe || bSig !== this._lastBSig) {
      this._lastBSig = bSig;
      bOut = [];
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        const bo = { id: b.id, x: b.x | 0, y: b.y | 0 };
        const a = +(b.angle || 0).toFixed(2);
        if (a) bo.a = a;
        if (b.broken) bo.br = 1;
        if (b.tnt) bo.tnt = 1;
        bOut.push(bo);
      }
    }
    const dpOut = [];
    if (this.currentStage && this.currentStage.platforms) {
      for (let i = 0; i < this.currentStage.platforms.length; i++) {
        const p = this.currentStage.platforms[i];
        if (p.dx || p.dy || p._savedDx || p._savedDy || p._ax || p._ay || p.rotSpeed || p.type === "rotating" || p.type === "moving") {
          const rawA = p._rotAngle || 0;
          const normA = Math.atan2(Math.sin(rawA), Math.cos(rawA));
          const dpItem = { i, x: p.x | 0, y: p.y | 0, a: +normA.toFixed(3) };
          if (p._iceJammed) dpItem.j = 1;
          dpOut.push(dpItem);
        }
      }
    }
    this.worldW = (this.currentStage && this.currentStage.width) || 1600;
    this.worldH = (this.currentStage && this.currentStage.height) || 800;
    const payload = {
      st: this._stageSeq || 0,
      ts: Math.round(performance.now()),
      f: fOut,
      cd: this.countdown,
      mode: this.mode && this.mode.getModeState ? this.mode.getModeState() : { type: this.modeType },
      sj: this.serverTick
    };
    if (pOut.length || this._hadProj) {
      payload.p = pOut;
      this._hadProj = pOut.length > 0;
    }
    if (uOut !== null) payload.u = uOut;
    if (bOut !== null) payload.b = bOut;
    const hzSig = this.hazards ? `${this.hazards.lavaY | 0},${this.hazards.poisonY | 0},${this.hazards.wallL | 0},${this.hazards.wallR | 0}` : "";
    if (isWorldKeyframe || hzSig !== this._lastHzSig) {
      this._lastHzSig = hzSig;
      payload.hz = this.hazards;
    }
    if (dpOut.length) payload.dp = dpOut;
    if (this._windDir) payload.wd = this._windDir;
    if (this.currentStage && this.currentStage.mutator === "gravity_pulse") payload.gr = this.currentStage.gravity;
    if (this._hotPotato) payload.hp = { id: this._hotPotato.holderId, t: Math.ceil(this._hotPotato.ticks / 60) };
    if (this._blackHole) payload.bh = { x: this._blackHole.x, y: this._blackHole.y, r: +this._blackHole.r.toFixed(1), pr: Math.round(this._blackHole.pullR) };
    const hasGunPt = !!(this._portals && (this._portals.blue || this._portals.orange));
    const hasStaticPt = !!(Array.isArray(this._staticPortals) && this._staticPortals.length > 0);
    if (hasGunPt || hasStaticPt) {
      payload.pt = {
        blue: hasGunPt ? this._portals.blue : null,
        orange: hasGunPt ? this._portals.orange : null,
        pairs: hasStaticPt ? this._staticPortals : null
      };
    }
    if (this._suddenDeath) payload.sd = Math.round(this._sdInset || 0);
    if (this._paused) payload.pa = 1;
    if (this.modeType === "team" && this.state === "PLAYING") {
      const remTicks = Math.max(0, Math.max(30, this.timeLimit || 120) * 60 - (this._roundTicks || 0));
      payload.rt = Math.ceil(remTicks / 60);
    }
    if (this.modeType === "deathmatch" && this.state === "PLAYING") {
      const remTicks = Math.max(0, (this.dmTimeLimit || 300) * 60 - (this._dmTicks || 0));
      const dmObj = {
        kl: this.dmKillLimit || 25,
        tl: Math.ceil(remTicks / 60)
      };
      if (this._dmEvent && this._dmEventTimer > 0) {
        dmObj.ev = this._dmEvent;
        dmObj.evT = Math.ceil(this._dmEventTimer / 60);
      }
      if (this._dmCrownSpot) dmObj.cr = this._dmCrownSpot;
      payload.dm = dmObj;
      if (this._dmEvent === "LOW_GRAVITY" && this.currentStage) {
        payload.gr = this.currentStage.gravity;
      }
    }
    this.io.to(this.id).emit("s", payload);
  }
  getFighters() {
    return this.fighters.map((f) => f.getPublicState());
  }
  handleAdminCommand(socketId, rawMsg) {
    const sender = this.players[socketId];
    if (!sender) return;
    const reply = (text, color = "#fbbf24") => {
      this.io.to(socketId).emit("chatMessage", { id: "sys", name: "SYSTEM", color, text });
    };
    const announceAll = (text, color = "#38bdf8") => {
      this.io.to(this.id).emit("chatMessage", { id: "sys", name: "MATCH", color, text });
    };
    if (socketId !== this.ownerId) {
      reply("Only the host can use admin commands.", "#f87171");
      return;
    }
    const parts = rawMsg.trim().split(/\s+/);
    const cmd = (parts[0] || "").toLowerCase();
    const args = parts.slice(1);
    const findPlayerByName = (q) => {
      const low = String(q || "").toLowerCase();
      if (!low) return null;
      return this.fighters.find((f) => !f.trainingDummy && String(f.name || "").toLowerCase() === low)
        || this.fighters.find((f) => !f.trainingDummy && String(f.name || "").toLowerCase().startsWith(low))
        || this.fighters.find((f) => !f.trainingDummy && String(f.name || "").toLowerCase().includes(low));
    };
    switch (cmd) {
      case "/help":
        reply("/pause /unpause /restart /reset /end /map <id> /score <r> <b> /swap /move <name> <red|blue|spec> /kick <name> /say <msg>", "#7dd3fc");
        break;
      case "/pause":
        this._paused = true;
        announceAll("Match paused by host.", "#fbbf24");
        this.broadcastState();
        break;
      case "/unpause":
      case "/resume":
        this._paused = false;
        announceAll("Match resumed.", "#4ade80");
        this.broadcastState();
        break;
      case "/restart":
        this._paused = false;
        this.prepareNewRound();
        this.state = "COUNTDOWN";
        this.countdown = 3;
        this.broadcastRoomInfo();
        this.startCountdown();
        if (!this.loop) this.startGameLoop();
        announceAll("Round restarted by host.", "#38bdf8");
        break;
      case "/reset":
        this._paused = false;
        this.teamScores = { red: 0, blue: 0 };
        this.fighters.forEach((f) => { f.kills = 0; f.deaths = 0; });
        this.prepareNewRound();
        this.state = "COUNTDOWN";
        this.countdown = 3;
        this.broadcastRoomInfo();
        this.startCountdown();
        if (!this.loop) this.startGameLoop();
        announceAll("Match reset by host (0 - 0).", "#fbbf24");
        break;
      case "/end":
        this._paused = false;
        this.returnToLobby();
        announceAll("Host ended the match.", "#f87171");
        break;
      case "/map": {
        const q = (args[0] || "").toLowerCase();
        if (!q) {
          reply("Usage: /map <mapId>", "#f87171");
          break;
        }
        const pool = this.modeType === "team" ? TEAM_STAGES : this.modeType === "deathmatch" ? DM_STAGES : STAGES;
        const idx = pool.findIndex((s) => String(s.id).toLowerCase() === q || String(s.name || "").toLowerCase().includes(q));
        if (idx < 0) {
          reply(`Map not found: ${args[0]}`, "#f87171");
          break;
        }
        this.selectedStageIndex = idx;
        if (this.modeType === "team") this.teamMapFixed = true;
        this._paused = false;
        this.prepareNewRound();
        this.state = "COUNTDOWN";
        this.countdown = 3;
        this.broadcastRoomInfo();
        this.startCountdown();
        if (!this.loop) this.startGameLoop();
        announceAll(`Map changed to ${pool[idx].name || pool[idx].id}`, "#38bdf8");
        break;
      }
      case "/score": {
        const r = parseInt(args[0], 10);
        const b = parseInt(args[1], 10);
        if (!Number.isFinite(r) || !Number.isFinite(b) || r < 0 || b < 0) {
          reply("Usage: /score <red> <blue>", "#f87171");
          break;
        }
        this.teamScores = { red: r, blue: b };
        this.broadcastRoomInfo();
        announceAll(`Score set to RED ${r} - ${b} BLUE`, "#fbbf24");
        break;
      }
      case "/swap":
        this.fighters.forEach((f) => {
          if (f.team === "red") f.team = "blue";
          else if (f.team === "blue") f.team = "red";
        });
        this.broadcastRoomInfo();
        announceAll("Teams swapped by host.", "#38bdf8");
        break;
      case "/move": {
        if (args.length < 2) {
          reply("Usage: /move <name> <red|blue|spec>", "#f87171");
          break;
        }
        const target = findPlayerByName(args[0]);
        const destRaw = args[1].toLowerCase();
        if (!target) {
          reply(`Player not found: ${args[0]}`, "#f87171");
          break;
        }
        if (destRaw === "red" || destRaw === "blue") {
          this.setPlayerTeam(target.id, destRaw);
          announceAll(`${target.name} moved to ${destRaw.toUpperCase()}.`, destRaw === "red" ? "#f87171" : "#60a5fa");
        } else if (destRaw === "spec" || destRaw === "spectator") {
          this.setPlayerTeam(target.id, null);
          announceAll(`${target.name} moved to spectator.`, "#94a3b8");
        } else {
          reply("Team must be red, blue, or spec.", "#f87171");
        }
        break;
      }
      case "/kick": {
        const target = findPlayerByName(args.join(" "));
        if (!target) {
          reply(`Player not found: ${args.join(" ")}`, "#f87171");
          break;
        }
        if (target.id === this.ownerId) {
          reply("You cannot kick yourself.", "#f87171");
          break;
        }
        if (target.isBot) {
          this.removeBot(target.id);
          announceAll(`Bot ${target.name} removed.`, "#fbbf24");
        } else {
          this.io.to(target.id).emit("kicked", "Kicked by host");
          this.removePlayer(target.id);
          announceAll(`${target.name} was kicked by host.`, "#f87171");
        }
        break;
      }
      case "/say": {
        const text = args.join(" ").trim();
        if (!text) {
          reply("Usage: /say <message>", "#f87171");
          break;
        }
        announceAll(text.slice(0, 120), "#fde047");
        break;
      }
      default:
        reply(`Unknown command: ${cmd} (type /help)`, "#f87171");
        break;
    }
  }
  stop() {
    this.loop = false;
    if (this._dmEndTimer) { clearTimeout(this._dmEndTimer); this._dmEndTimer = null; }
  }
}
export { GameRoom };
