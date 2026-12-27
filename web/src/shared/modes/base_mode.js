class BaseMode {
  constructor(room) {
    this.room = room;
    this.type = "base";
  }
  /** Yeni tur başlamadan hemen önce çağrılır (harita seçimi, spawn vb.) */
  onRoundStart() {
  }
  /** Her tick'te game loop tarafından çağrılır */
  onTick(now) {
  }
  /** Kazanma/kaybetme koşulunu kontrol eder. true dönerse tur biter. */
  checkWinCondition() {
    return false;
  }
  /** Bir oyuncu öldüğünde çağrılır */
  onPlayerDeath(fighter) {
  }
  /** Silah kutusu düşme aralığını ms olarak döner */
  getDropInterval() {
    return 4e3;
  }
  /** Client'a gönderilecek ek mod verisi */
  getModeState() {
    return {};
  }
  /** Tur sonu temizliği */
  onRoundEnd() {
  }
}
export { BaseMode };
