import { BaseMode } from "./base_mode.js";
import { STAGES } from "../maps.js";
class FFAMode extends BaseMode {
  constructor(room) {
    super(room);
    this.type = "ffa";
  }
  /** Harita seçimi + Juggernaut event tetikleme */
  onRoundStart() {
    const room = this.room;
    room.selectedStageIndex = (room.selectedStageIndex + 1) % STAGES.length;
    room.currentStage = JSON.parse(JSON.stringify(STAGES[room.selectedStageIndex]));
    const playerCount = room.fighters.length;
    room.isJuggernautRound = playerCount >= 4 && Math.random() < 0.15;
    let juggernautIndex = -1;
    if (room.isJuggernautRound) juggernautIndex = Math.floor(Math.random() * playerCount);
    for (let i = 0; i < room.fighters.length; i++) {
      const f = room.fighters[i];
      const spawn = room.currentStage.spawnPoints[i % room.currentStage.spawnPoints.length];
      f.reset(spawn, room.currentStage.defaultWeapon || null);
      f.isSpectator = false;
      if (room.isJuggernautRound && i === juggernautIndex) {
        f.isJuggernaut = true;
        const jgHp = playerCount * 120;
        f.maxHealth = jgHp;
        f.health = jgHp;
        f.w = 48;
        f.h = 84;
        f.speedMult = 0.85;
        f.damageMult = 1.5;
      }
    }
  }
  /** GDD: Dinamik silah düşme aralığı — 2 kişi=12sn, 3 kişi=8sn, 4 kişi=6sn */
  getDropInterval() {
    const count = this.room.fighters.length;
    if (count <= 1) return 12e3;
    return Math.max(4e3, 14e3 - count * 2e3);
  }
  /** FFA: Son 1 kişi kalınca tur biter */
  checkWinCondition() {
    const room = this.room;
    let aliveCount = 0;
    let winner = null;
    for (const f of room.fighters) {
      if (!f.isDead && !f.isSpectator) {
        aliveCount++;
        winner = f;
      }
    }
    if (aliveCount <= 1 && room.fighters.length > 1) {
      room.state = "GAME_OVER";
      room.io.to(room.id).emit("gameOver", { winner: winner ? winner.name : "NOBODY" });
      setTimeout(() => {
        room.state = "COUNTDOWN";
        room.countdown = 3;
        room.prepareNewRound();
        room.startCountdown();
      }, 3e3);
      return true;
    }
    return false;
  }
  getModeState() {
    return { type: "ffa" };
  }
}
export { FFAMode };
