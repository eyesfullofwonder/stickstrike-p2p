class MobileController {
  constructor(clientKeys, setMousePos, onInputChange, getGameState, myId) {
    this.keys = clientKeys;
    this.setMousePos = setMousePos;
    this.onInputChange = onInputChange || (() => {
    });
    this.getGameState = getGameState;
    this.myId = myId;
    this.active = "ontouchstart" in window;
    this.joyL = { active: false, identifier: null, startX: 0, startY: 0, currX: 0, currY: 0, radius: 55 };
    this.joyR = { active: false, identifier: null, startX: 0, startY: 0, currX: 0, currY: 0, radius: 50, threshold: 0.15 };
    this.fireActive = false;
    this.targetLockId = null;
    if (!this.active) return;
    this.initUI();
    this.bindEvents();
  }
  initUI() {
    const overlay = document.createElement("div");
    overlay.id = "mobile-overlay";
    overlay.style.display = "none";
    const svgJump = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19V5m0 0l-7 7m7-7l7 7"/></svg>`;
    const svgDash = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>`;
    const svgThrow = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-5-9h10v2H7z"/></svg>`;
    const svgFire = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>`;
    const svgEmote = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5s.67 1.5 1.5 1.5zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>`;
    overlay.innerHTML = `
            <style>
                #mobile-overlay {
                    position: fixed; inset: 0; z-index: 999999;
                    pointer-events: none; user-select: none; -webkit-tap-highlight-color: transparent;
                }
                .joystick-base {
                    position: absolute; width: 110px; height: 110px;
                    background: rgba(255,255,255,0.08); border: 1.5px solid rgba(255,255,255,0.15);
                    border-radius: 50%; pointer-events: none; display: none; backdrop-filter: blur(3px);
                }
                .joystick-knob {
                    position: absolute; width: 45px; height: 45px;
                    background: rgba(255,255,255,0.3); border-radius: 50%;
                    left: 32.5px; top: 32.5px; box-shadow: 0 0 10px rgba(0,0,0,0.2);
                }
                .mobile-btn {
                    position: absolute; display: flex; align-items: center; justify-content: center;
                    color: white; pointer-events: auto; backdrop-filter: blur(4px); 
                    transition: transform 0.1s, background 0.2s;
                    background: rgba(255,255,255,0.12); border: 2px solid rgba(255,255,255,0.25);
                }
                .mobile-btn svg { width: 55%; height: 55%; opacity: 0.8; pointer-events: none; }
                .mobile-btn:active { transform: scale(0.9); background: rgba(255,255,255,0.35); }
                
                #btn-jump { right: 45px; bottom: 135px; width: 75px; height: 75px; border-radius: 50%; }
                #btn-dash { right: 145px; bottom: 45px; width: 60px; height: 60px; border-radius: 50%; }
                #btn-throw { right: 45px; bottom: 35px; width: 60px; height: 60px; border-radius: 50%; color: #ff4d4d; }
                
                #btn-fire { 
                    right: 140px; bottom: 130px; width: 90px; height: 90px; border-radius: 50%;
                    background: rgba(237, 66, 69, 0.2); border-color: rgba(237, 66, 69, 0.4);
                }
                #btn-fire svg { width: 65%; height: 65%; color: #ed4245; opacity: 1; }
                
                #btn-emote { right: 220px; bottom: 45px; width: 50px; height: 50px; border-radius: 50%; background: rgba(88, 101, 242, 0.15); border-color: rgba(88, 101, 242, 0.3); }
                #btn-emote svg { color: #5865f2; opacity: 0.9; }

                #btn-interact { left: 50%; bottom: 60px; transform: translateX(-50%); display: none; padding: 0 20px; border-radius: 25px; width: auto; height: 45px; font-family: 'Orbitron'; font-size: 11px; }
            </style>
            
            <div id="joyL-base" class="joystick-base"><div id="joyL-knob" class="joystick-knob"></div></div>
            <div id="joyR-base" class="joystick-base"><div id="joyR-knob" class="joystick-knob"></div></div>
            
            <button id="btn-fire" class="mobile-btn">${svgFire}</button>
            <button id="btn-jump" class="mobile-btn">${svgJump}</button>
            <button id="btn-dash" class="mobile-btn">${svgDash}</button>
            <button id="btn-throw" class="mobile-btn">${svgThrow}</button>
            <button id="btn-emote" class="mobile-btn">${svgEmote}</button>
            <button id="btn-interact" class="mobile-btn">INTERACT (E)</button>
        `;
    document.body.appendChild(overlay);
    this.overlay = overlay;
    this.ui = {
      joyL: document.getElementById("joyL-base"),
      knobL: document.getElementById("joyL-knob"),
      joyR: document.getElementById("joyR-base"),
      knobR: document.getElementById("joyR-knob"),
      interact: document.getElementById("btn-interact")
    };
  }
  bindEvents() {
    window.addEventListener("touchstart", (e) => this.handleTouch(e, "start"), { passive: false });
    window.addEventListener("touchmove", (e) => this.handleTouch(e, "move"), { passive: false });
    window.addEventListener("touchend", (e) => this.handleTouch(e, "end"), { passive: false });
    const btnMap = {
      "btn-jump": "w",
      "btn-dash": "shift",
      "btn-throw": "q",
      "btn-fire": "mouse0"
    };
    Object.entries(btnMap).forEach(([id, key]) => {
      const btn = document.getElementById(id);
      btn.addEventListener("touchstart", (e) => {
        e.preventDefault();
        this.keys[key] = true;
        if (id === "btn-fire") this.fireActive = true;
        this.onInputChange();
      });
      btn.addEventListener("touchend", (e) => {
        e.preventDefault();
        this.keys[key] = false;
        if (id === "btn-fire") this.fireActive = false;
        this.onInputChange();
      });
    });
    document.getElementById("btn-emote").addEventListener("touchstart", (e) => {
      e.preventDefault();
      this.keys["e"] = true;
      this.onInputChange();
    });
    document.getElementById("btn-emote").addEventListener("touchend", (e) => {
      e.preventDefault();
      this.keys["e"] = false;
      this.onInputChange();
    });
    document.getElementById("btn-interact").addEventListener("touchstart", (e) => {
      e.preventDefault();
      this.keys["e"] = true;
      this.onInputChange();
    });
    document.getElementById("btn-interact").addEventListener("touchend", (e) => {
      e.preventDefault();
      this.keys["e"] = false;
      this.onInputChange();
    });
  }
  handleTouch(e, type) {
    const lobby = document.getElementById("lobby");
    if (lobby && !lobby.classList.contains("hidden")) return;
    const touches = e.changedTouches;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const x = t.clientX, y = t.clientY;
      if (type === "start") {
        if (t.target.closest(".mobile-btn")) continue;
        if (x < window.innerWidth * 0.4) {
          if (!this.joyL.active) {
            this.joyL.active = true;
            this.joyL.identifier = t.identifier;
            this.joyL.startX = x;
            this.joyL.startY = y;
            this.updateJoystickUI("L", x, y, 0, 0);
          }
        } else if (x > window.innerWidth * 0.4) {
          if (!this.joyR.active) {
            this.joyR.active = true;
            this.joyR.identifier = t.identifier;
            const margin = 60;
            this.joyR.startX = Math.max(margin, Math.min(window.innerWidth - margin, x));
            this.joyR.startY = Math.max(margin, Math.min(window.innerHeight - margin, y));
            this.updateJoystickUI("R", this.joyR.startX, this.joyR.startY, 0, 0);
          }
        }
      } else if (type === "move") {
        if (this.joyL.active && t.identifier === this.joyL.identifier) {
          this.processJoystick("L", x, y);
          e.preventDefault();
        }
        if (this.joyR.active && t.identifier === this.joyR.identifier) {
          this.processJoystick("R", x, y);
          e.preventDefault();
        }
      } else if (type === "end") {
        if (this.joyL.active && t.identifier === this.joyL.identifier) {
          this.joyL.active = false;
          this.keys["a"] = false;
          this.keys["d"] = false;
          this.keys["s"] = false;
          this.keys["w"] = false;
          this.ui.joyL.style.display = "none";
          this.onInputChange();
        }
        if (this.joyR.active && t.identifier === this.joyR.identifier) {
          this.joyR.active = false;
          this.ui.joyR.style.display = "none";
          this.onInputChange();
        }
      }
    }
  }
  processJoystick(side, x, y) {
    const joy = side === "L" ? this.joyL : this.joyR;
    let dx = x - joy.startX, dy = y - joy.startY;
    const dist = Math.hypot(dx, dy);
    if (dist > joy.radius) {
      dx = dx / dist * joy.radius;
      dy = dy / dist * joy.radius;
    }
    this.updateJoystickUI(side, joy.startX, joy.startY, dx, dy);
    const normX = dx / joy.radius, normY = dy / joy.radius;
    if (side === "L") {
      this.keys["a"] = normX < -0.3;
      this.keys["d"] = normX > 0.3;
      this.keys["s"] = normY > 0.6;
      this.keys["w"] = normY < -0.6;
    } else {
      const angle = Math.atan2(dy, dx);
      this.setMousePos(angle, dist / joy.radius);
    }
    this.onInputChange();
  }
  updateJoystickUI(side, sx, sy, dx, dy) {
    const base = side === "L" ? this.ui.joyL : this.ui.joyR;
    const knob = side === "L" ? this.ui.knobL : this.ui.knobR;
    base.style.display = "block";
    base.style.left = `${sx - 55}px`;
    base.style.top = `${sy - 55}px`;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  update() {
    if (!this.active) return;
    const lobby = document.getElementById("lobby");
    if (lobby) {
      this.overlay.style.display = lobby.classList.contains("hidden") ? "block" : "none";
    }
    if (this.overlay.style.display === "none") return;
    const state = this.getGameState();
    if (!state || !state.fighters) return;
    const myId = typeof this.myId === "function" ? this.myId() : this.myId;
    const myPlayer = state.fighters.find((f) => f.id === myId);
    if (!myPlayer || myPlayer.isDead) return;
    if (this.fireActive && !this.joyR.active) {
      let nearest = null;
      let minDist = 450;
      state.fighters.forEach((f) => {
        if (f.id === myId || f.isDead || f.spec) return;
        if (state.mode && state.mode.type === "team" && f.team === myPlayer.team) return;
        const d = Math.hypot(f.x - myPlayer.x, f.y - myPlayer.y);
        if (d < minDist) {
          minDist = d;
          nearest = f;
        }
      });
      if (state.zombies) {
        state.zombies.forEach((z) => {
          if (z.isDead) return;
          const d = Math.hypot(z.x - myPlayer.x, z.y - myPlayer.y);
          if (d < minDist) {
            minDist = d;
            nearest = z;
          }
        });
      }
      if (nearest) {
        const targetX = nearest.jg ? nearest.x + 24 : nearest.x + 16;
        const targetY = nearest.jg ? nearest.y + 40 : nearest.y + 30;
        const myX = myPlayer.jg ? myPlayer.x + 24 : myPlayer.x + 16;
        const myY = myPlayer.jg ? myPlayer.y + 40 : myPlayer.y + 30;
        const angle = Math.atan2(targetY - myY, targetX - myX);
        this.setMousePos(angle, 1);
        this.targetLockId = nearest.id || nearest.uid;
        this.onInputChange();
      } else {
        this.targetLockId = null;
      }
    } else {
      this.targetLockId = null;
    }
  }
  showInteract(show) {
    if (this.ui) this.ui.interact.style.display = show ? "flex" : "none";
  }
}
window.MobileController = MobileController;
