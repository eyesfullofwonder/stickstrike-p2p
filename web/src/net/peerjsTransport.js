import Peer from "peerjs";
import { encodeMsg, decodeMsg } from "./codec.js";
import { getIceServers } from "./iceConfig.js";
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ";
const PEER_PREFIX = "ss2p-";
const FAST_EVENTS = /* @__PURE__ */ new Set(["s", "input", "p", "r"]);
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
export function createPeerJsHost({ roomCode, onReady, onPeerConnect, onPeerMessage, onPeerClose, onError }) {
  const code = normalizeRoomCode(roomCode) || generateRoomCode();
  const peers = /* @__PURE__ */ new Map();
  let peer = null;
  let closed = false;
  async function init() {
    const iceServers = await getIceServers();
    if (closed) return;
    peer = new Peer(PEER_PREFIX + code.toLowerCase(), {
      config: { iceServers }
    });
    peer.on("open", () => {
      if (closed) return;
      if (onReady) onReady(code);
    });
    peer.on("connection", (conn) => {
      if (closed) {
        try {
          conn.close();
        } catch {
        }
        return;
      }
      const peerId = conn.peer;
      let entry = peers.get(peerId);
      if (!entry) {
        entry = { rel: null, fast: null, opened: false, closed: false };
        peers.set(peerId, entry);
      }
      const handleData = (raw) => {
        if (closed || entry.closed) return;
        try {
          const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
          const { ev, data } = decodeMsg(text);
          if (onPeerMessage) onPeerMessage(peerId, ev, data);
        } catch (err) {
          console.warn("[PeerJSHost] decode error:", err);
        }
      };
      const closeEntry = () => {
        if (entry.closed) return;
        entry.closed = true;
        peers.delete(peerId);
        try {
          if (entry.rel) entry.rel.close();
        } catch {
        }
        try {
          if (entry.fast) entry.fast.close();
        } catch {
        }
        if (entry.opened && onPeerClose) onPeerClose(peerId);
      };
      if (conn.label === "fast") {
        entry.fast = conn;
        conn.on("data", handleData);
      } else {
        entry.rel = conn;
        conn.on("open", () => {
          if (closed || entry.closed) return;
          if (!entry.opened) {
            entry.opened = true;
            if (onPeerConnect) onPeerConnect(peerId);
          }
        });
        conn.on("data", handleData);
        conn.on("close", closeEntry);
        conn.on("error", closeEntry);
      }
    });
    peer.on("error", (err) => {
      if (closed) return;
      console.warn("[PeerJSHost] warning:", err?.type || err?.message || err);
      if (onError) onError(err);
    });
  }
  init().catch((err) => {
    console.warn("[PeerJSHost] init warning (local play still works):", err);
  });
  return {
    code,
    sendToPeer(peerId, ev, data) {
      if (closed) return;
      const entry = peers.get(peerId);
      if (!entry || entry.closed) return;
      const useFast = FAST_EVENTS.has(ev);
      const ch = useFast && entry.fast && entry.fast.open ? entry.fast : entry.rel;
      if (ch && ch.open) {
        try {
          ch.send(encodeMsg(ev, data));
        } catch (err) {
          console.warn("[PeerJSHost] send error:", err);
        }
      }
    },
    hasPeer(peerId) {
      return peers.has(peerId);
    },
    getPeerIds() {
      return Array.from(peers.keys());
    },
    close() {
      if (closed) return;
      closed = true;
      for (const entry of peers.values()) {
        try {
          if (entry.rel) entry.rel.close();
        } catch {
        }
        try {
          if (entry.fast) entry.fast.close();
        } catch {
        }
      }
      peers.clear();
      if (peer) {
        try {
          peer.destroy();
        } catch {
        }
        peer = null;
      }
    }
  };
}
export function connectPeerJsGuest({ roomCode, onOpen, onMessage, onClose, onError }) {
  const code = normalizeRoomCode(roomCode);
  const hostPeerId = PEER_PREFIX + code.toLowerCase();
  let peer = null;
  let rel = null;
  let fast = null;
  let opened = false;
  let closed = false;
  let timeoutId = null;
  function fail(msg) {
    if (closed) return;
    closed = true;
    if (timeoutId) clearTimeout(timeoutId);
    try {
      if (rel) rel.close();
    } catch {
    }
    try {
      if (fast) fast.close();
    } catch {
    }
    try {
      if (peer) peer.destroy();
    } catch {
    }
    if (onError) onError(msg);
  }
  function triggerClose() {
    if (closed) return;
    closed = true;
    if (timeoutId) clearTimeout(timeoutId);
    try {
      if (rel) rel.close();
    } catch {
    }
    try {
      if (fast) fast.close();
    } catch {
    }
    try {
      if (peer) peer.destroy();
    } catch {
    }
    if (onClose) onClose();
  }
  function handleData(raw) {
    if (closed) return;
    try {
      const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
      const { ev, data } = decodeMsg(text);
      if (onMessage) onMessage(ev, data);
    } catch (err) {
      console.warn("[PeerJSGuest] decode error:", err);
    }
  }
  timeoutId = setTimeout(() => {
    if (!opened && !closed) {
      fail("Room not found. Check the code or the host may have closed the room.");
    }
  }, 15e3);
  async function init() {
    const iceServers = await getIceServers();
    if (closed) return;
    peer = new Peer(void 0, {
      config: { iceServers }
    });
    peer.on("open", () => {
      if (closed) return;
      rel = peer.connect(hostPeerId, { label: "rel", reliable: true, serialization: "raw" });
      fast = peer.connect(hostPeerId, { label: "fast", reliable: false, serialization: "raw" });
      rel.on("open", () => {
        if (closed) return;
        opened = true;
        if (timeoutId) clearTimeout(timeoutId);
        try {
          const pc = rel.peerConnection;
          if (pc && pc.getStats) {
            pc.getStats().then((stats) => {
              let pair = null;
              stats.forEach((s) => {
                if (s.type === "candidate-pair" && (s.selected || s.state === "succeeded")) pair = s;
              });
              if (pair) {
                const loc = stats.get(pair.localCandidateId);
                const rem = stats.get(pair.remoteCandidateId);
                console.info("[StickStrike ICE]", {
                  local: loc ? `${loc.candidateType}/${loc.protocol}` : "?",
                  remote: rem ? `${rem.candidateType}/${rem.protocol}` : "?",
                  rttMs: pair.currentRoundTripTime != null ? Math.round(pair.currentRoundTripTime * 1e3) : "?"
                });
              }
            }).catch(() => {
            });
          }
        } catch {
        }
        if (onOpen) onOpen();
      });
      rel.on("data", handleData);
      rel.on("close", () => {
        if (opened) triggerClose();
        else fail("Host closed the connection.");
      });
      rel.on("error", () => {
        if (opened) triggerClose();
        else fail("Could not connect to room.");
      });
      fast.on("data", handleData);
    });
    peer.on("error", (err) => {
      if (closed) return;
      if (err && err.type === "peer-unavailable") {
        fail("Room not found. Check the code or the host may have closed the room.");
      } else if (!opened) {
        fail("Connection error: " + (err?.type || "signaling unreachable"));
      } else {
        triggerClose();
      }
    });
  }
  init().catch(() => {
    fail("Could not initialize WebRTC.");
  });
  return {
    send(ev, data) {
      if (closed) return;
      const useFast = FAST_EVENTS.has(ev);
      const ch = useFast && fast && fast.open ? fast : rel;
      if (ch && ch.open) {
        try {
          ch.send(encodeMsg(ev, data));
        } catch (err) {
          console.warn("[PeerJSGuest] send error:", err);
        }
      }
    },
    close() {
      triggerClose();
    }
  };
}
