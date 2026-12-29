import { GameRoom } from "../shared/room.js";
import { Box, WeaponPickup } from "../shared/game_logic.js";
export function registerHostHandlers(io, onLobbyMetaChange) {
  const rooms = {};
  function notifyLobbyMeta(roomId) {
    if (!onLobbyMetaChange) return;
    const r = rooms[roomId];
    if (!r) {
      onLobbyMetaChange(null);
      return;
    }
    const maxPlayers = r.maxPlayers || ((r.modeType === "team" || r.modeType === "deathmatch") ? 10 : 4);
    onLobbyMetaChange({
      id: r.id,
      mode: r.modeType,
      mapId: r.currentStage ? r.currentStage.id : r.initialMapId || null,
      hasPassword: false,
      count: Object.keys(r.players).length,
      max: maxPlayers,
      players: r.fighters.map((f) => ({ name: f.name }))
    });
  }
  io.on("connection", (socket) => {
    socket._lastActivity = Date.now();
    socket._afkWarned = false;
    socket.on("joinRoom", (payload = {}) => {
      let { roomId, playerName, charType, charAura, charHat, charPerk, perk, mode, mapId, maxPlayers: reqMax, timeLimit: reqTime, dmKillLimit: reqKillLimit, customStage } = payload;
      if (!roomId) roomId = "default";
      if (!rooms[roomId]) {
        const room2 = new GameRoom(roomId, io, mode || "ffa", mapId || null, customStage || null);
        const isLarge = mode === "team" || mode === "deathmatch";
        const maxCap = isLarge ? 10 : 4;
        const parsedMax = parseInt(reqMax, 10);
        room2.maxPlayers = parsedMax >= 2 && parsedMax <= maxCap ? parsedMax : maxCap;
        const parsedTime = parseInt(reqTime, 10);
        if (parsedTime >= 60 && parsedTime <= 1200) {
          room2.timeLimit = parsedTime;
          if (mode === "deathmatch") room2.dmTimeLimit = parsedTime;
        }
        const parsedKL = parseInt(reqKillLimit, 10);
        if (mode === "deathmatch" && parsedKL >= 5 && parsedKL <= 100) {
          room2.dmKillLimit = parsedKL;
        }
        room2.onGameOverCallback = (records) => {
          io.to(roomId).emit("matchStats", {
            mode: room2.modeType,
            map: room2.currentStage ? room2.currentStage.name : "Unknown",
            records: records.map((r) => ({ socketId: r.socketId, ...r.data }))
          });
        };
        rooms[roomId] = room2;
      }
      const room = rooms[roomId];
      const maxPlayers = room.maxPlayers || ((room.modeType === "team" || room.modeType === "deathmatch") ? 10 : 4);
      const hardRoomCap = maxPlayers + 5;
      if (Object.keys(room.players).length >= hardRoomCap && !room.players[socket.id]) {
        return socket.emit("kicked", "Room is full");
      }
      socket.join(roomId);
      socket.roomId = roomId;
      const player = room.addPlayer(
        socket.id,
        playerName || "Stickman",
        charType || "#ed4245",
        charAura || "none",
        charHat || "none",
        charPerk || perk || "none"
      );
      if (player) {
        if (payload.isMenuDemo) {
          room.isMenuDemo = true;
          room.fighters = room.fighters.filter((f) => f.id !== "warmup_dummy");
          player.isSpectator = true;
          player.spec = true;
          player.isDead = true;
          player.health = 0;
          player.maxHealth = 100;
          if (typeof room.addBot === "function") {
            for (let bi = 0; bi < 4; bi++) room.addBot(null);
          }
          room.state = "PLAYING";
          room.countdown = 0;
          if (typeof room.prepareNewRound === "function") room.prepareNewRound();
          socket.emit("joined", {
            roomId,
            playerId: socket.id,
            fighters: room.getFighters(),
            isHost: true,
            mode: "ffa",
            isMenuDemo: true
          });
          if (room.currentStage) room.emitStageUpdate(socket);
          return;
        }
        if (payload.isEditorTest) room.isEditorTest = true;
        socket.emit("joined", {
          roomId,
          playerId: socket.id,
          fighters: room.getFighters(),
          isHost: room.ownerId === socket.id,
          mode: room.modeType,
          isEditorTest: !!payload.isEditorTest
        });
        if (room.currentStage) {
          room.emitStageUpdate(socket);
        }
        io.to(roomId).emit("playerJoined", {
          playerId: socket.id,
          fighters: room.getFighters()
        });
        notifyLobbyMeta(roomId);
      }
    });
    socket.on("selectTeam", (team) => {
      if (socket.roomId && rooms[socket.roomId]) {
        rooms[socket.roomId].setPlayerTeam(socket.id, team);
      }
    });
    socket.on("changePerk", (perkId) => {
      if (socket.roomId && rooms[socket.roomId] && typeof rooms[socket.roomId].setPlayerPerk === "function") {
        rooms[socket.roomId].setPlayerPerk(socket.id, perkId);
      }
    });
    socket.on("setDmLoadout", (wepType) => {
      if (socket.roomId && rooms[socket.roomId] && typeof rooms[socket.roomId].setDmLoadout === "function") {
        rooms[socket.roomId].setDmLoadout(socket.id, wepType);
      }
    });
    socket.on("claimDmUpgrade", () => {
      if (socket.roomId && rooms[socket.roomId] && typeof rooms[socket.roomId].claimDmUpgrade === "function") {
        rooms[socket.roomId].claimDmUpgrade(socket.id);
      }
    });
    socket.on("startGame", () => {
      if (socket.roomId && rooms[socket.roomId]) {
        const rm = rooms[socket.roomId];
        const ok = rm.hostStart(socket.id);
        if (!ok) {
          socket.emit("hostStartError", rm.modeType === "team" ? "Cannot start: need all players to select teams" : "Need at least 2 players to start.");
        }
      }
    });
    socket.on("returnToLobby", () => {
      if (socket.roomId && rooms[socket.roomId]) {
        rooms[socket.roomId].returnToLobby();
      }
    });
    socket.on("rematch", () => {
      const room = socket.roomId && rooms[socket.roomId];
      if (!room || room.ownerId !== socket.id) return;
      room.matchWinner = null;
      room.teamScores = { red: 0, blue: 0 };
      room.ffaWins = {};
      for (const f of room.fighters) {
        f.kills = 0;
        f.deaths = 0;
      }
      room.state = "COUNTDOWN";
      room.countdown = 3;
      room.prepareNewRound();
      room.startCountdown();
      room.broadcastRoomInfo();
      if (!room.loop) room.startGameLoop();
    });
    socket.on("shuffleTeams", () => {
      if (socket.roomId && rooms[socket.roomId] && rooms[socket.roomId].ownerId === socket.id) {
        rooms[socket.roomId].shuffleTeams();
      }
    });
    socket.on("resetTeams", () => {
      if (socket.roomId && rooms[socket.roomId] && rooms[socket.roomId].ownerId === socket.id) {
        rooms[socket.roomId].resetTeams();
      }
    });
    socket.on("addBot", (opts) => {
      const room = socket.roomId && rooms[socket.roomId];
      if (room && room.ownerId === socket.id && typeof room.addBot === "function") {
        room.addBot(opts && opts.team ? opts.team : null);
      }
    });
    socket.on("removeBot", (opts) => {
      const room = socket.roomId && rooms[socket.roomId];
      if (room && room.ownerId === socket.id && typeof room.removeBot === "function") {
        room.removeBot(opts && opts.botId ? opts.botId : null);
      }
    });
    socket.on("setBotDifficulty", (diff) => {
      const room = socket.roomId && rooms[socket.roomId];
      if (room && room.ownerId === socket.id && typeof room.setBotDifficulty === "function") {
        room.setBotDifficulty(diff);
      }
    });
    socket.on("updateRoomSettings", (settings) => {
      if (socket.roomId && rooms[socket.roomId] && rooms[socket.roomId].ownerId === socket.id) {
        rooms[socket.roomId].updateSettings(settings);
        notifyLobbyMeta(socket.roomId);
      }
    });
    socket.on("editorTestMap", (mapData) => {
      const roomId = socket.roomId;
      if (!roomId || !rooms[roomId]) return;
      const room = rooms[roomId];
      if (room.modeType !== "training") return;
      const stage = JSON.parse(JSON.stringify(mapData));
      stage.spawnPoints = stage.spawnPoints || [];
      stage.platforms = stage.platforms || [];
      stage.spikes = stage.spikes || [];
      stage.boxes = stage.boxes || [];
      stage.fixedWeapons = stage.fixedWeapons || [];
      stage.decors = stage.decors || [];
      stage.redSpawns = stage.redSpawns || [];
      stage.blueSpawns = stage.blueSpawns || [];
      if (!stage.spawnPoints.length && stage.redSpawns.length) {
        stage.spawnPoints = [...stage.redSpawns, ...stage.blueSpawns];
      }
      if (!stage.spawnPoints.length) {
        stage.spawnPoints = [{ x: (stage.width || 1600) / 2, y: (stage.height || 800) / 2 - 100 }];
      }
      room.currentStage = stage;
      room.worldW = stage.width || 1600;
      room.worldH = stage.height || 800;
      room.hazards = { lavaY: 1e3, wallL: -200, wallR: room.worldW + 200 };
      room.projectiles = [];
      room.pickups = [];
      room.boxes = [];
      stage.platforms.forEach((p, idx) => {
        p._editorIndex = idx;
        if (p.type === "moving") {
          const spd = parseFloat(p.speed) || 2;
          const range = parseInt(p.range) || 200;
          const dir = p.dir || "right";
          if (dir === "right") {
            p.dx = spd;
            p.minX = p.x;
            p.maxX = p.x + range;
          } else if (dir === "left") {
            p.dx = -spd;
            p.minX = p.x - range;
            p.maxX = p.x;
          } else if (dir === "down") {
            p.dy = spd;
            p.minY = p.y;
            p.maxY = p.y + range;
          } else if (dir === "up") {
            p.dy = -spd;
            p.minY = p.y - range;
            p.maxY = p.y;
          }
        }
        if (p.type === "rotating") {
          p._cx = p.x + p.w / 2;
          p._cy = p.y + p.h / 2;
          p._rotAngle = 0;
          p._rotSpeed = (parseFloat(p.rotSpeed) || 1) * Math.PI / 180;
          if (p.rotDir === "ccw") p._rotSpeed *= -1;
          p.children = [];
          const size = Math.min(p.w, p.h);
          const length = Math.max(p.w, p.h);
          const numChildren = Math.ceil(length / 12);
          const step = length / numChildren;
          const startOffset = -length / 2 + step / 2;
          for (let i = 0; i < numChildren; i++) {
            p.children.push({
              type: "invisible_solid",
              x: p._cx - size / 2,
              y: p._cy - size / 2,
              w: size,
              h: size,
              _offsetDist: startOffset + i * step,
              dx: 0,
              dy: 0
            });
          }
        }
      });
      if (stage.decors) {
        stage.decors.forEach((d) => {
          if (d.type === "rock") {
            stage.platforms.push({ x: d.x - 36, y: d.y - 15, w: 72, h: 15, type: "normal", _isRock: true });
            stage.platforms.push({ x: d.x - 28, y: d.y - 32, w: 56, h: 17, type: "normal", _isRock: true });
            stage.platforms.push({ x: d.x - 16, y: d.y - 44, w: 38, h: 12, type: "normal", _isRock: true });
          }
        });
      }
      if (stage.boxes) {
        stage.boxes.forEach((b) => {
          const box = new Box(b.x, b.y, b);
          box.roomRef = room;
          room.boxes.push(box);
        });
      }
      if (stage.fixedWeapons) {
        stage.fixedWeapons.forEach((fw) => {
          const pickup = new WeaponPickup(fw.type, fw.x, fw.y);
          pickup.roomRef = room;
          room.pickups.push(pickup);
        });
      }
      if (stage.hazard === "lava") room.hazards.lavaY = 1e3;
      else if (stage.hazard === "saws") {
        room.hazards.wallL = -200;
        room.hazards.wallR = room.worldW + 200;
      }
      const fighter = room.players[socket.id];
      if (fighter && stage.spawnPoints.length > 0) {
        const sp = stage.spawnPoints[0];
        fighter.x = sp.x;
        fighter.y = sp.y;
        fighter.dx = 0;
        fighter.dy = 0;
        fighter.health = fighter.maxHealth;
        fighter.isDead = false;
        fighter.isSpectator = false;
      }
      room.emitStageUpdate();
    });
    socket.on("input", (input) => {
      socket._lastActivity = Date.now();
      socket._afkWarned = false;
      if (socket.roomId && rooms[socket.roomId] && rooms[socket.roomId].players[socket.id]) {
        if (Array.isArray(input)) {
          const b = input[0] | 0;
          const unpacked = {
            left: !!(b & 1),
            right: !!(b & 2),
            up: !!(b & 4),
            down: !!(b & 8),
            attack: !!(b & 16),
            throw: !!(b & 32),
            dash: !!(b & 64),
            revive: !!(b & 128),
            quickRevive: !!(b & 256),
            isMobile: !!(b & 512),
            iceOrient: b & 1024 ? (b & 2048 ? "h" : "v") : null,
            mousePos: { x: input[1] || 0, y: input[2] || 0 }
          };
          if (input.length >= 8 && typeof input[3] === "number" && typeof input[4] === "number") {
            const lf = input[6] | 0;
            unpacked.clientPos = {
              x: input[3],
              y: input[4],
              dy: input[5] || 0,
              grounded: !!(lf & 1),
              crouch: !!(lf & 2),
              dash: !!(lf & 4),
              facing: lf & 8 ? -1 : 1,
              ackFps: input[7] | 0
            };
          }
          input = unpacked;
        }
        rooms[socket.roomId].handleInput(socket.id, input);
      }
    });
    socket.on("chatMessage", (msg) => {
      socket._lastActivity = Date.now();
      socket._afkWarned = false;
      const roomId = socket.roomId;
      if (roomId && rooms[roomId] && rooms[roomId].players[socket.id]) {
        const text = typeof msg === "string" ? msg.trim() : "";
        if (!text) return;
        if (text.startsWith("/")) {
          rooms[roomId].handleAdminCommand(socket.id, text);
          return;
        }
        const player = rooms[roomId].players[socket.id];
        io.to(roomId).emit("chatMessage", { id: player.id, name: player.name, color: player.color, text });
      }
    });
    socket.on("playSound", (soundData) => {
      if (socket.roomId) {
        socket.to(socket.roomId).emit("playSound", { ...soundData, sourceId: socket.id });
      }
    });
    socket.on("p", (t, rtt) => {
      socket._lastActivity = Date.now();
      if (typeof rtt === "number" && Number.isFinite(rtt)) {
        const roomId = socket.roomId;
        const p = roomId && rooms[roomId] && rooms[roomId].players[socket.id];
        if (p) p._rttMs = Math.max(0, Math.min(200, rtt | 0));
      }
      socket.emit("r", t);
    });
    socket.on("disconnect", () => {
      const roomId = socket.roomId;
      if (roomId && rooms[roomId] && rooms[roomId].players[socket.id]) {
        const room = rooms[roomId];
        room.removePlayer(socket.id);
        io.to(roomId).emit("playerLeft", { playerId: socket.id, fighters: room.getFighters() });
        if (Object.keys(room.players).length === 0) {
          room.stop();
          delete rooms[roomId];
        }
        notifyLobbyMeta(roomId);
      }
    });
  });
  return {
    rooms,
    stopAll() {
      for (const id of Object.keys(rooms)) {
        rooms[id].stop();
        delete rooms[id];
      }
    }
  };
}
