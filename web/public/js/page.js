(function() {
  window.isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || navigator.maxTouchPoints > 0;
  if (window.isMobile) document.body.classList.add("mobile-device");
})();
function scaleLobby() {
  const stage = document.getElementById("lobby-stage");
  if (!stage) return;
  const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.scaleLobby = scaleLobby;
window.addEventListener("resize", scaleLobby);
document.addEventListener("DOMContentLoaded", scaleLobby);
function copyText(text, btn, doneLabel = "COPIED!") {
  if (!text) return;
  const finish = () => {
    if (!btn) return;
    const orig = btn.textContent;
    btn.textContent = doneLabel;
    setTimeout(() => {
      btn.textContent = orig;
    }, 1400);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(finish).catch(() => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      } catch {
      }
      finish();
    });
  } else {
    finish();
  }
}
window.copyRoomCode = function(btn) {
  copyText(window.__ssRoomCode || "", btn, "COPIED!");
};
window.copyInviteLink = function(btn) {
  const code = window.__ssRoomCode || "";
  if (!code) return;
  const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(code)}`;
  copyText(url, btn, "COPIED!");
};
(function initTips() {
  const isTauri = !!(window.__TAURI__ && window.__TAURI__.core);
  const tips = [
    "Press W near a wall to wall-jump!",
    "Use SHIFT to dash through projectiles or flank your opponent.",
    "Share your 6-character room code or invite link so friends can join instantly.",
    ...(isTauri ? [] : ["Press F anytime to toggle fullscreen mode."]),
    "All hats, auras, colors, and heroes are unlocked for everyone!"
  ];
  const tipEl = document.getElementById("pro-tip");
  if (!tipEl) return;
  let idx = 0;
  setInterval(() => {
    idx = (idx + 1) % tips.length;
    tipEl.innerHTML = "<strong>TIP:</strong> " + tips[idx];
  }, 8e3);
})();
document.addEventListener("click", (e) => {
  const tab = e.target.closest("[data-armory-tab]");
  if (tab) {
    const target = tab.dataset.armoryTab;
    document.querySelectorAll("[data-armory-tab]").forEach((b) => b.classList.toggle("active", b === tab));
    document.querySelectorAll(".armory-tab-content").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== "tab-" + target);
    });
    return;
  }
  const playTab = e.target.closest("[data-play-tab]");
  if (playTab) {
    window.setPlayTab(playTab.dataset.playTab);
    return;
  }
});
window.openLobbyDrawer = function(panel) {
  const lobbyEl = document.getElementById("lobby");
  const titleEl = document.getElementById("b-drawer-title");
  if (!lobbyEl) return;
  const titles = {
    play: "PLAY · CREATE ROOM",
    join: "JOIN WITH CODE",
    fighters: "SELECT FIGHTER",
    customize: "CUSTOMIZE",
    settings: "SETTINGS & CONTROLS"
  };
  document.querySelectorAll(".b-drawer-panel").forEach((p) => {
    p.classList.toggle("hidden", p.id !== "drawer-" + panel);
  });
  if (titleEl) titleEl.textContent = titles[panel] || "MENU";
  lobbyEl.classList.add("drawer-open");
  window._lobbyDrawerOpen = true;
  window._lobbyDrawerPanel = panel;
  lobbyEl.classList.toggle("hero-focus", panel === "fighters" || panel === "customize");
  if (panel === "join") {
    const jn = document.getElementById("joinNameInput");
    const pn = document.getElementById("playerNameInput");
    if (jn && pn && pn.value) jn.value = pn.value;
    const codeInp = document.getElementById("joinCodeInput");
    if (codeInp && !codeInp.value) setTimeout(() => codeInp.focus(), 120);
  } else if (panel === "play") {
    const pn = document.getElementById("playerNameInput");
    const jn = document.getElementById("joinNameInput");
    if (pn && jn && jn.value) pn.value = jn.value;
  }
};
window.closeLobbyDrawer = function() {
  const lobbyEl = document.getElementById("lobby");
  if (lobbyEl) lobbyEl.classList.remove("drawer-open");
  window._lobbyDrawerOpen = false;
  window._lobbyDrawerPanel = null;
  const lobbyElClose = document.getElementById("lobby");
  if (lobbyElClose) lobbyElClose.classList.remove("hero-focus");
};
window.setPlayTab = function(target) {
  window.openLobbyDrawer(target === "join" ? "join" : "play");
};
document.addEventListener("DOMContentLoaded", () => {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      const lobbyEl = document.getElementById("lobby");
      if (lobbyEl && !lobbyEl.classList.contains("hidden")) {
        e.preventDefault();
        return;
      }
    }
    if (e.key === "Escape" && window._lobbyDrawerOpen) {
      window.closeLobbyDrawer();
    }
    if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === "a") {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA") e.preventDefault();
    }
  });
  const pn = document.getElementById("playerNameInput");
  const jn = document.getElementById("joinNameInput");
  if (pn && jn) {
    const saved = window.Profile ? window.Profile.getName() : "Stickman";
    pn.value = saved;
    jn.value = saved;
    pn.addEventListener("input", () => {
      jn.value = pn.value;
      if (window.Profile) window.Profile.setName(pn.value);
    });
    jn.addEventListener("input", () => {
      pn.value = jn.value;
      if (window.Profile) window.Profile.setName(jn.value);
    });
  }
  const syncSlider = (lobbyId, gameId, pctId) => {
    const ls = document.getElementById(lobbyId);
    const gs = document.getElementById(gameId);
    const lp = document.getElementById(pctId);
    if (!ls || !gs) return;
    ls.value = gs.value;
    if (lp) lp.textContent = Math.round(parseFloat(ls.value) * 100) + "%";
    ls.addEventListener("input", () => {
      gs.value = ls.value;
      if (lp) lp.textContent = Math.round(parseFloat(ls.value) * 100) + "%";
      gs.dispatchEvent(new Event("input", { bubbles: true }));
    });
    gs.addEventListener("input", () => {
      ls.value = gs.value;
      if (lp) lp.textContent = Math.round(parseFloat(gs.value) * 100) + "%";
    });
  };
  syncSlider("lobbySfxSlider", "volumeSlider", "lobbySfxPct");
  syncSlider("lobbyAmbSlider", "ambientSlider", "lobbyAmbPct");
  syncSlider("lobbyAnnouncerSlider", "announcerSlider", "lobbyAnnouncerPct");
});
document.addEventListener("DOMContentLoaded", () => {
  if (typeof socket !== "undefined") {
    socket.on("kicked", (msg) => {
      console.warn("Disconnected from room:", msg);
      const gc = document.getElementById("game-container");
      if (gc) {
        gc.classList.add("hidden");
        gc.style.display = "none";
      }
      const hudCode = document.getElementById("hud-room-code");
      if (hudCode) hudCode.classList.add("hidden");
      const rlo = document.getElementById("room-lobby-overlay");
      if (rlo) rlo.classList.add("hidden");
      const lb = document.getElementById("lobby");
      if (lb) lb.classList.remove("hidden");
      if (typeof exitGameMode === "function") {
        try {
          exitGameMode();
        } catch {
        }
      }
      if (typeof toggleLeaveButton === "function") {
        try {
          toggleLeaveButton(false);
        } catch {
        }
      }
    });
  }
});
