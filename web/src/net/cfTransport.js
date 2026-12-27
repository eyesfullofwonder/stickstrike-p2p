import { createPeerLink } from "./peer.js";

export const SIGNAL_BASE = "wss://stickstrike-signal.baglac.workers.dev";
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ";

export function generateRoomCode(len = 6) {
  let out = "";
  for (let i = 0; i < len; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function normalizeRoomCode(code) {
  return String(code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
}

function randomPeerId() {
  return "p" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function openSignalSocket(code, role, peerId) {
  const url = `${SIGNAL_BASE}/room/${encodeURIComponent(code)}?role=${role}&peerId=${encodeURIComponent(peerId)}`;
  return new WebSocket(url);
}

function wsSend(ws, obj) {
  if (ws && ws.readyState === 1) {
    try {
      ws.send(JSON.stringify(obj));
    } catch {
    }
  }
}

export function createPeerJsHost({ roomCode, onReady, onPeerConnect, onPeerMessage, onPeerClose, onError }) {
  const code = normalizeRoomCode(roomCode) || generateRoomCode();
  const hostPeerId = randomPeerId();
  const peers = new Map();
  let ws = null;
  let closed = false;
  let pingTimer = null;
  let reconnectTimer = null;
  let readyFired = false;

  function makeSignal(peerId) {
    const queue = [];
    let handler = null;
    return {
      send(msg) {
        wsSend(ws, { t: "sig", to: peerId, payload: msg });
      },
      onMessage(fn) {
        handler = fn;
        while (queue.length) handler(queue.shift());
      },
      _deliver(msg) {
        if (handler) handler(msg);
        else queue.push(msg);
      },
      close() {
      }
    };
  }

  function addPeer(peerId) {
    const old = peers.get(peerId);
    if (old) {
      try {
        old.link.close();
      } catch {
      }
      peers.delete(peerId);
    }
    const signal = makeSignal(peerId);
    const entry = { signal, link: null, opened: false };
    peers.set(peerId, entry);
    entry.link = createPeerLink({
      isHost: true,
      peerId,
      signal,
      onOpen: () => {
        if (closed) return;
        entry.opened = true;
        if (onPeerConnect) onPeerConnect(peerId);
      },
      onMessage: (ev, data) => {
        if (closed) return;
        if (onPeerMessage) onPeerMessage(peerId, ev, data);
      },
      onClose: () => {
        if (peers.get(peerId) === entry) peers.delete(peerId);
        if (entry.opened && onPeerClose) onPeerClose(peerId);
      }
    });
  }

  function connect() {
    if (closed) return;
    ws = openSignalSocket(code, "host", hostPeerId);
    ws.onmessage = (e) => {
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (!msg) return;
      if (msg.t === "ready") {
        if (!readyFired) {
          readyFired = true;
          if (onReady) onReady(code);
        }
      } else if (msg.t === "peer-join" && msg.peerId) {
        addPeer(msg.peerId);
      } else if (msg.t === "sig" && msg.from) {
        const entry = peers.get(msg.from);
        if (entry) entry.signal._deliver(msg.payload);
      } else if (msg.t === "peer-left" && msg.peerId) {
        const entry = peers.get(msg.peerId);
        if (entry && !entry.opened) {
          try {
            entry.link.close();
          } catch {
          }
          peers.delete(msg.peerId);
        }
      }
    };
    ws.onclose = () => {
      if (closed) return;
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, 1500);
    };
    ws.onerror = (err) => {
      if (!readyFired && onError) onError(err);
    };
  }

  connect();
  pingTimer = setInterval(() => wsSend(ws, { t: "ping" }), 25e3);

  return {
    code,
    sendToPeer(peerId, ev, data) {
      if (closed) return;
      const entry = peers.get(peerId);
      if (entry && entry.opened) entry.link.send(ev, data);
    },
    hasPeer(peerId) {
      const entry = peers.get(peerId);
      return !!(entry && entry.opened);
    },
    getPeerIds() {
      const out = [];
      for (const [id, entry] of peers) if (entry.opened) out.push(id);
      return out;
    },
    close() {
      if (closed) return;
      closed = true;
      clearInterval(pingTimer);
      clearTimeout(reconnectTimer);
      for (const entry of peers.values()) {
        try {
          entry.link.close();
        } catch {
        }
      }
      peers.clear();
      if (ws) {
        try {
          ws.close();
        } catch {
        }
        ws = null;
      }
    }
  };
}

export function connectPeerJsGuest({ roomCode, onOpen, onMessage, onClose, onError }) {
  const code = normalizeRoomCode(roomCode);
  const peerId = randomPeerId();
  let ws = null;
  let link = null;
  let opened = false;
  let closed = false;
  let timeoutId = null;
  const sigQueue = [];
  let sigHandler = null;

  function cleanup() {
    if (timeoutId) clearTimeout(timeoutId);
    if (link) {
      try {
        link.close();
      } catch {
      }
    }
    if (ws) {
      try {
        ws.close();
      } catch {
      }
      ws = null;
    }
  }

  function fail(msg) {
    if (closed) return;
    closed = true;
    cleanup();
    if (onError) onError(msg);
  }

  function triggerClose() {
    if (closed) return;
    closed = true;
    cleanup();
    if (onClose) onClose();
  }

  timeoutId = setTimeout(() => {
    if (!opened && !closed) fail("Could not connect to room. Check the code or try again.");
  }, 2e4);

  const signal = {
    send(msg) {
      wsSend(ws, { t: "sig", payload: msg });
    },
    onMessage(fn) {
      sigHandler = fn;
      while (sigQueue.length) sigHandler(sigQueue.shift());
    },
    close() {
    }
  };

  ws = openSignalSocket(code, "guest", peerId);
  ws.onmessage = (e) => {
    let msg;
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    if (!msg || closed) return;
    if (msg.t === "error") {
      fail(msg.msg || "Room not found. Check the code or the host may have closed the room.");
    } else if (msg.t === "host-found") {
      if (link) return;
      link = createPeerLink({
        isHost: false,
        peerId,
        signal,
        onOpen: () => {
          if (closed) return;
          opened = true;
          if (timeoutId) clearTimeout(timeoutId);
          setTimeout(() => {
            if (ws && opened) {
              try {
                ws.close();
              } catch {
              }
              ws = null;
            }
          }, 4e3);
          if (onOpen) onOpen();
        },
        onMessage: (ev, data) => {
          if (!closed && onMessage) onMessage(ev, data);
        },
        onClose: () => {
          link = null;
          if (opened) triggerClose();
          else fail("Could not connect to room.");
        }
      });
    } else if (msg.t === "sig") {
      if (sigHandler) sigHandler(msg.payload);
      else sigQueue.push(msg.payload);
    } else if (msg.t === "host-left") {
      if (!opened) fail("Host closed the room.");
    }
  };
  ws.onerror = () => {
    if (!opened) fail("Connection error: signaling unreachable");
  };
  ws.onclose = (e) => {
    if (!opened && !closed && e && e.code === 4004) {
      fail("Room not found. Check the code or the host may have closed the room.");
    }
  };

  return {
    send(ev, data) {
      if (!closed && link && opened) link.send(ev, data);
    },
    close() {
      triggerClose();
    }
  };
}
