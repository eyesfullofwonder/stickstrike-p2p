import { NetSocket } from "./net/netSocket.js";
import { createPeerLink } from "./net/peer.js";
import { createBroadcastChannelSignaling } from "./net/signaling/broadcastChannel.js";
const localSignaling = createBroadcastChannelSignaling();
window.Profile = {
  getName() {
    const saved = (localStorage.getItem("ss_player_name") || "").trim();
    return saved || "Stickman";
  },
  setName(name) {
    const clean = String(name || "").trim().slice(0, 16) || "Stickman";
    try {
      localStorage.setItem("ss_player_name", clean);
    } catch {
    }
    return clean;
  },
  getCosmetics() {
    return {
      color: localStorage.getItem("ss_color") || "#ed4245",
      hat: localStorage.getItem("ss_hat") || "none",
      aura: localStorage.getItem("ss_aura") || "none",
      perk: localStorage.getItem("stickfight_perk") || localStorage.getItem("ss_perk") || "none"
    };
  },
  saveCosmetics({ color, hat, aura, perk }) {
    try {
      if (color !== void 0) localStorage.setItem("ss_color", color);
      if (hat !== void 0) localStorage.setItem("ss_hat", hat);
      if (aura !== void 0) localStorage.setItem("ss_aura", aura);
      if (perk !== void 0) {
        localStorage.setItem("ss_perk", perk);
        localStorage.setItem("stickfight_perk", perk);
      }
    } catch {
    }
  }
};
window.Api = {
  mode: "serverless",
  async getAdConfig() {
    return { enabled: false, ads: [] };
  },
  async getPatchBanner() {
    return { enabled: false };
  },
  async getLeaderboard() {
    return { ok: true, players: [] };
  },
  async logAnalytics() {
    return { ok: true };
  },
  async saveCosmetics(data) {
    window.Profile.saveCosmetics({
      color: data?.equippedColor,
      hat: data?.equippedHat,
      aura: data?.equippedAura,
      perk: data?.equippedPerk
    });
    return { ok: true };
  },
  async fetchJson() {
    return { ok: true };
  }
};
window.Net = {
  _signaling: localSignaling,
  _createPeerLink: createPeerLink,
  connect(opts = {}) {
    const sock = new NetSocket({
      ...opts,
      signaling: this._signaling,
      createPeerLink: this._createPeerLink
    });
    window.__ssSocket = sock;
    return sock;
  }
};
window.io = (opts) => window.Net.connect(opts);
