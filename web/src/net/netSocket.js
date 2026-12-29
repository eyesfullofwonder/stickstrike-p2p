import {
  generateRoomCode,
  normalizeRoomCode,
  createPeerJsHost,
  connectPeerJsGuest
} from "./cfTransport.js";
function randomId() {
  return "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
const IGNORED_LEGACY_EVENTS = /* @__PURE__ */ new Set(["authenticate", "buyCosmetic", "xpEvent"]);
export class NetSocket {
  constructor(opts = {}) {
    this.id = randomId();
    this.connected = true;
    this.activeRoomCode = null;
    this._listeners = /* @__PURE__ */ new Map();
    this._callbacks = {};
    this._worker = null;
    this._standbyWorker = null;
    this._standbyReady = false;
    this._role = null;
    this._peerLink = null;
    this._hostLobbyHandle = null;
    this._hostPeers = /* @__PURE__ */ new Map();
    this._peerJsHost = null;
    this._knownLobbies = [];
    this._signaling = opts.signaling || null;
    this._createPeerLink = opts.createPeerLink || null;
    this._lobbyUnsub = null;
    if (this._signaling && typeof this._signaling.listLobbies === "function") {
      this._lobbyUnsub = this._signaling.listLobbies((rooms) => {
        this._knownLobbies = rooms || [];
        const totalOnline = Math.max(1, this._knownLobbies.reduce((s, r) => s + (r.count || 0), 0));
        this._dispatch("lobbyUpdate", { totalOnline, rooms: this._knownLobbies });
      });
    }
    setTimeout(() => {
      if (this.connected) {
        this._dispatch("connect");
        if (this._knownLobbies.length === 0) {
          this._dispatch("lobbyUpdate", { totalOnline: 1, rooms: [] });
        }
      }
    }, 0);
    if (typeof window !== "undefined") {
      window.addEventListener("beforeunload", () => this.leaveSession());
      setTimeout(() => this._prewarmWorker(), 150);
    }
  }
  _prewarmWorker() {
    if (this._standbyWorker || typeof Worker === "undefined") return;
    try {
      const w = new Worker(new URL("../host/host.worker.js", import.meta.url), { type: "module" });
      this._standbyWorker = w;
      this._standbyReady = false;
      w.onmessage = (e) => {
        if (e.data && e.data.t === "ready") {
          this._standbyReady = true;
        }
      };
    } catch {
    }
  }
  on(ev, fn) {
    let list = this._listeners.get(ev);
    if (!list) {
      list = [];
      this._listeners.set(ev, list);
    }
    list.push(fn);
    this._callbacks["$" + ev] = list;
    return this;
  }
  once(ev, fn) {
    const wrapper = (data) => {
      this.off(ev, wrapper);
      fn(data);
    };
    return this.on(ev, wrapper);
  }
  off(ev, fn) {
    const list = this._listeners.get(ev);
    if (!list) return this;
    const idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
    return this;
  }
  _dispatch(ev, data) {
    if (ev === "matchStats") return;
    if (ev === "joined" && data) {
      data = { ...data, roomCode: this.activeRoomCode || data.roomId };
    }
    const list = this._listeners.get(ev);
    if (!list || list.length === 0) return;
    const copy = list.slice();
    for (let i = 0; i < copy.length; i++) {
      try {
        copy[i](data);
      } catch (err) {
        console.error(`[NetSocket] Listener error on '${ev}':`, err);
      }
    }
  }
  emit(ev, data) {
    if (IGNORED_LEGACY_EVENTS.has(ev)) return this;
    if (ev === "joinRoom") {
      this._handleJoinRoom(data || {});
      return this;
    }
    if (this._role === "host" && this._worker) {
      this._worker.postMessage({ t: "in", from: this.id, ev, data });
    } else if (this._role === "guest" && this._peerLink) {
      this._peerLink.send(ev, data);
    }
    return this;
  }
  _handleJoinRoom(payload) {
    this.leaveSession();
    const wantHost = payload.asHost === true;
    const wantGuest = payload.asHost === false;
    const requestedCode = normalizeRoomCode(payload.roomId);
    const localLobby = requestedCode ? this._knownLobbies.find((r) => normalizeRoomCode(r.id) === requestedCode && r.hostId !== this.id) : null;
    if (wantHost) {
      const code = requestedCode || generateRoomCode(6);
      this._startHostSession(code, { ...payload, roomId: code });
    } else if (localLobby && this._signaling && this._createPeerLink) {
      this._startLocalGuestSession(localLobby.id, { ...payload, roomId: localLobby.id });
    } else if (wantGuest && requestedCode) {
      this._startPeerJsGuestSession(requestedCode, { ...payload, roomId: requestedCode });
    } else {
      const code = requestedCode || generateRoomCode(6);
      this._startHostSession(code, { ...payload, roomId: code });
    }
  }
  _startHostSession(roomCode, joinPayload) {
    this._role = "host";
    this.activeRoomCode = roomCode;
    if (typeof window !== "undefined") window.__ssRoomCode = roomCode;
    let worker;
    let alreadyReady = false;
    if (this._standbyWorker) {
      worker = this._standbyWorker;
      alreadyReady = this._standbyReady;
      this._standbyWorker = null;
      this._standbyReady = false;
    } else {
      worker = new Worker(new URL("../host/host.worker.js", import.meta.url), { type: "module" });
    }
    this._worker = worker;
    let joinedSent = false;
    const sendInit = () => {
      if (joinedSent || this._worker !== worker) return;
      joinedSent = true;
      worker.postMessage({ t: "connect", id: this.id, meta: { isHost: true } });
      worker.postMessage({ t: "in", from: this.id, ev: "joinRoom", data: joinPayload });
      if (!joinPayload.isMenuDemo && !joinPayload.isEditorTest && joinPayload.mode !== "training") {
        this._advertiseLocalLobby(roomCode, joinPayload);
        this._startPeerJsHost(roomCode);
      }
    };
    worker.onmessage = (e) => {
      const msg = e.data;
      if (!msg) return;
      if (msg.t === "ready" && !joinedSent) {
        sendInit();
      } else if (msg.t === "emit") {
        this._routeWorkerEmit(msg);
      } else if (msg.t === "lobbyMeta") {
        if (this._hostLobbyHandle) {
          if (msg.meta) {
            this._hostLobbyHandle.update({ ...msg.meta, hostId: this.id });
          } else {
            this._hostLobbyHandle.close();
            this._hostLobbyHandle = null;
          }
        }
      }
    };
    worker.onerror = (err) => {
      console.error("[HostWorker] error:", err);
    };
    if (alreadyReady) {
      sendInit();
    }
  }
  _startPeerJsHost(roomCode) {
    this._peerJsHost = createPeerJsHost({
      roomCode,
      onReady: (code) => {
        this.activeRoomCode = code;
        if (typeof window !== "undefined") window.__ssRoomCode = code;
        this._dispatch("roomCodeReady", { roomCode: code });
      },
      onPeerConnect: (peerId) => {
        if (this._worker) {
          this._worker.postMessage({ t: "connect", id: peerId, meta: { isHost: false } });
        }
      },
      onPeerMessage: (peerId, ev, data) => {
        if (ev === "p" && this._peerJsHost) {
          this._peerJsHost.sendToPeer(peerId, "r", data);
          return;
        }
        if (this._worker) {
          this._worker.postMessage({ t: "in", from: peerId, ev, data });
        }
      },
      onPeerClose: (peerId) => {
        if (this._worker) {
          this._worker.postMessage({ t: "disconnect", id: peerId });
        }
      },
      onError: () => {
      }
    });
  }
  _advertiseLocalLobby(roomId, joinPayload) {
    if (!this._signaling || typeof this._signaling.createLobby !== "function") return;
    const mode = joinPayload.mode || "ffa";
    const max = mode === "team" ? 10 : 8;
    const handle = this._signaling.createLobby({
      id: roomId,
      hostId: this.id,
      mode,
      mapId: joinPayload.mapId || null,
      hasPassword: !!joinPayload.password,
      count: 1,
      max,
      players: [{ name: joinPayload.playerName || "Stickman" }]
    });
    this._hostLobbyHandle = handle;
    if (handle && typeof handle.onPeer === "function" && this._createPeerLink) {
      handle.onPeer((peerId, peerSignal) => {
        if (!this._worker) return;
        const link = this._createPeerLink({
          isHost: true,
          peerId,
          signal: peerSignal,
          onOpen: () => {
            if (this._worker) {
              this._worker.postMessage({ t: "connect", id: peerId, meta: { isHost: false } });
            }
          },
          onMessage: (ev, data) => {
            if (this._worker) {
              this._worker.postMessage({ t: "in", from: peerId, ev, data });
            }
          },
          onClose: () => {
            this._hostPeers.delete(peerId);
            if (this._worker) {
              this._worker.postMessage({ t: "disconnect", id: peerId });
            }
          }
        });
        this._hostPeers.set(peerId, link);
      });
    }
  }
  _sendToRemotePeer(peerId, ev, data) {
    const localPeer = this._hostPeers.get(peerId);
    if (localPeer) {
      localPeer.send(ev, data);
      return;
    }
    if (this._peerJsHost && this._peerJsHost.hasPeer(peerId)) {
      this._peerJsHost.sendToPeer(peerId, ev, data);
    }
  }
  _routeWorkerEmit(msg) {
    const { to, ev, data, members } = msg;
    if (to === "*") {
      this._dispatch(ev, data);
      for (const peer of this._hostPeers.values()) peer.send(ev, data);
      if (this._peerJsHost) {
        for (const pid of this._peerJsHost.getPeerIds()) {
          this._peerJsHost.sendToPeer(pid, ev, data);
        }
      }
      return;
    }
    if (to === this.id) {
      this._dispatch(ev, data);
      return;
    }
    if (this._hostPeers.has(to) || this._peerJsHost && this._peerJsHost.hasPeer(to)) {
      this._sendToRemotePeer(to, ev, data);
      return;
    }
    if (Array.isArray(members)) {
      for (let i = 0; i < members.length; i++) {
        const m = members[i];
        if (m === this.id) {
          this._dispatch(ev, data);
        } else {
          this._sendToRemotePeer(m, ev, data);
        }
      }
    }
  }
  _startLocalGuestSession(roomId, joinPayload) {
    this._role = "guest";
    this.activeRoomCode = normalizeRoomCode(roomId);
    if (typeof window !== "undefined") window.__ssRoomCode = this.activeRoomCode;
    const signal = this._signaling.connect(roomId, { peerId: this.id });
    const link = this._createPeerLink({
      isHost: false,
      peerId: this.id,
      signal,
      onOpen: () => {
        link.send("joinRoom", joinPayload);
      },
      onMessage: (ev, data) => {
        this._dispatch(ev, data);
      },
      onClose: () => {
        if (this._role === "guest") {
          this._role = null;
          this._peerLink = null;
          this.activeRoomCode = null;
          this._dispatch("kicked", "Host disconnected. Returned to lobby.");
        }
      }
    });
    this._peerLink = link;
  }
  _startPeerJsGuestSession(roomCode, joinPayload) {
    this._role = "guest";
    this.activeRoomCode = roomCode;
    if (typeof window !== "undefined") window.__ssRoomCode = roomCode;
    const link = connectPeerJsGuest({
      roomCode,
      onOpen: () => {
        link.send("joinRoom", joinPayload);
      },
      onMessage: (ev, data) => {
        this._dispatch(ev, data);
      },
      onClose: () => {
        if (this._role === "guest") {
          this._role = null;
          this._peerLink = null;
          this.activeRoomCode = null;
          this._dispatch("kicked", "Host disconnected. Returned to lobby.");
        }
      },
      onError: (msg) => {
        if (this._role === "guest") {
          this._role = null;
          this._peerLink = null;
          this.activeRoomCode = null;
          this._dispatch("kicked", msg || "Could not connect to room.");
        }
      }
    });
    this._peerLink = link;
  }
  leaveSession() {
    if (this._hostLobbyHandle) {
      try {
        this._hostLobbyHandle.close();
      } catch {
      }
      this._hostLobbyHandle = null;
    }
    if (this._peerJsHost) {
      try {
        this._peerJsHost.close();
      } catch {
      }
      this._peerJsHost = null;
    }
    for (const peer of this._hostPeers.values()) {
      try {
        peer.close();
      } catch {
      }
    }
    this._hostPeers.clear();
    if (this._worker) {
      try {
        this._worker.postMessage({ t: "shutdown" });
      } catch {
      }
      try {
        this._worker.terminate();
      } catch {
      }
      this._worker = null;
    }
    if (this._peerLink) {
      try {
        this._peerLink.close();
      } catch {
      }
      this._peerLink = null;
    }
    this._role = null;
    this.activeRoomCode = null;
    if (typeof window !== "undefined") window.__ssRoomCode = null;
    setTimeout(() => this._prewarmWorker(), 100);
  }
  disconnect() {
    this.leaveSession();
    this.connected = false;
    if (this._lobbyUnsub) {
      try {
        this._lobbyUnsub();
      } catch {
      }
      this._lobbyUnsub = null;
    }
    this._dispatch("disconnect", "io client disconnect");
  }
}
