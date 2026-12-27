const CHANNEL_NAME = "stickstrike_p2p_v1";
const HEARTBEAT_MS = 2e3;
const STALE_MS = 6e3;
export function createBroadcastChannelSignaling() {
  return {
    createLobby(initialMeta) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      let meta = { ...initialMeta, updatedAt: Date.now() };
      let closed = false;
      const peerListeners = [];
      const peerSignalHandlers = /* @__PURE__ */ new Map();
      const advertise = () => {
        if (closed) return;
        meta.updatedAt = Date.now();
        ch.postMessage({ type: "lobby_ad", room: meta });
      };
      ch.onmessage = (e) => {
        if (closed) return;
        const msg = e.data;
        if (!msg) return;
        if (msg.type === "who_is_hosting") {
          advertise();
          return;
        }
        if (msg.type === "peer_hello" && msg.roomId === meta.id && msg.peerId) {
          const peerId = msg.peerId;
          if (!peerSignalHandlers.has(peerId)) {
            peerSignalHandlers.set(peerId, /* @__PURE__ */ new Set());
            const peerSignal = {
              send(payload) {
                if (closed) return;
                ch.postMessage({
                  type: "sig",
                  roomId: meta.id,
                  peerId,
                  from: "host",
                  payload
                });
              },
              onMessage(cb) {
                const set = peerSignalHandlers.get(peerId);
                if (set) set.add(cb);
              },
              close() {
                peerSignalHandlers.delete(peerId);
              }
            };
            for (const cb of peerListeners) cb(peerId, peerSignal);
          }
          return;
        }
        if (msg.type === "sig" && msg.roomId === meta.id && msg.from === "guest" && msg.peerId) {
          const set = peerSignalHandlers.get(msg.peerId);
          if (set) {
            for (const cb of set) cb(msg.payload);
          }
        }
      };
      advertise();
      const timer = setInterval(advertise, HEARTBEAT_MS);
      return {
        onPeer(cb) {
          peerListeners.push(cb);
        },
        update(nextMeta) {
          meta = { ...meta, ...nextMeta, updatedAt: Date.now() };
          advertise();
        },
        close() {
          if (closed) return;
          closed = true;
          clearInterval(timer);
          try {
            ch.postMessage({ type: "lobby_closed", roomId: meta.id });
            ch.close();
          } catch {
          }
          peerSignalHandlers.clear();
        }
      };
    },
    listLobbies(cb) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      const lobbies = /* @__PURE__ */ new Map();
      let unsubscribed = false;
      const emit = () => {
        if (unsubscribed) return;
        const arr = [];
        for (const entry of lobbies.values()) {
          arr.push(entry.room);
        }
        cb(arr);
      };
      ch.onmessage = (e) => {
        if (unsubscribed) return;
        const msg = e.data;
        if (!msg) return;
        if (msg.type === "lobby_ad" && msg.room && msg.room.id) {
          lobbies.set(msg.room.id, { room: msg.room, lastSeen: Date.now() });
          emit();
        } else if (msg.type === "lobby_closed" && msg.roomId) {
          if (lobbies.delete(msg.roomId)) emit();
        }
      };
      ch.postMessage({ type: "who_is_hosting" });
      const pruneTimer = setInterval(() => {
        if (unsubscribed) return;
        const now = Date.now();
        let changed = false;
        for (const [id, entry] of lobbies) {
          if (now - entry.lastSeen > STALE_MS) {
            lobbies.delete(id);
            changed = true;
          }
        }
        if (changed) emit();
      }, 2e3);
      return () => {
        unsubscribed = true;
        clearInterval(pruneTimer);
        try {
          ch.close();
        } catch {
        }
      };
    },
    connect(roomId, { peerId }) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      const listeners = /* @__PURE__ */ new Set();
      let closed = false;
      ch.onmessage = (e) => {
        if (closed) return;
        const msg = e.data;
        if (msg && msg.type === "sig" && msg.roomId === roomId && msg.peerId === peerId && msg.from === "host") {
          for (const cb of listeners) cb(msg.payload);
        }
      };
      const hello = () => {
        if (!closed) ch.postMessage({ type: "peer_hello", roomId, peerId });
      };
      hello();
      return {
        send(payload) {
          if (closed) return;
          ch.postMessage({
            type: "sig",
            roomId,
            peerId,
            from: "guest",
            payload
          });
        },
        onMessage(cb) {
          listeners.add(cb);
        },
        close() {
          if (closed) return;
          closed = true;
          listeners.clear();
          try {
            ch.close();
          } catch {
          }
        }
      };
    }
  };
}
