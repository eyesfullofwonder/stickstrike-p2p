import { encodeMsg, decodeMsg } from "./codec.js";
import { getIceServers } from "./iceConfig.js";
const FAST_EVENTS = /* @__PURE__ */ new Set(["s", "input", "p", "r"]);
export function createPeerLink({ isHost, peerId, signal, onOpen, onMessage, onClose }) {
  let pc = null;
  let relCh = null;
  let fastCh = null;
  let opened = false;
  let closed = false;
  let remoteDescSet = false;
  const pendingIce = [];
  function triggerClose() {
    if (closed) return;
    closed = true;
    try {
      if (relCh) relCh.close();
    } catch {
    }
    try {
      if (fastCh) fastCh.close();
    } catch {
    }
    try {
      if (pc) pc.close();
    } catch {
    }
    try {
      if (signal) signal.close();
    } catch {
    }
    if (onClose) onClose();
  }
  function handleChannelMessage(e) {
    if (closed) return;
    try {
      const { ev, data } = decodeMsg(e.data);
      if (onMessage) onMessage(ev, data);
    } catch (err) {
      console.warn("[PeerLink] decode error:", err);
    }
  }
  function bindChannel(ch) {
    if (ch.label === "rel") {
      relCh = ch;
      ch.onopen = () => {
        if (!opened && !closed) {
          opened = true;
          if (onOpen) onOpen();
        }
      };
      ch.onmessage = handleChannelMessage;
      ch.onclose = () => triggerClose();
      ch.onerror = () => triggerClose();
    } else if (ch.label === "fast") {
      fastCh = ch;
      ch.onmessage = handleChannelMessage;
    }
  }
  async function flushPendingIce() {
    while (pendingIce.length > 0 && pc && remoteDescSet && !closed) {
      const cand = pendingIce.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (err) {
        console.warn("[PeerLink] addIceCandidate error:", err);
      }
    }
  }
  async function init() {
    const iceServers = await getIceServers();
    if (closed) return;
    const isLocalDev = typeof location !== "undefined" && (location.hostname === "localhost" || location.hostname === "127.0.0.1");
    pc = new RTCPeerConnection(isLocalDev ? { iceServers } : { iceServers, iceTransportPolicy: "relay" });
    pc.onicecandidate = (e) => {
      if (e.candidate && !closed) {
        signal.send({ kind: "ice", payload: e.candidate.toJSON() });
      }
    };
    pc.onconnectionstatechange = () => {
      if (!pc) return;
      const st = pc.connectionState;
      if (st === "disconnected" || st === "failed" || st === "closed") {
        triggerClose();
      }
    };
    signal.onMessage(async (msg) => {
      if (closed || !pc || !msg) return;
      try {
        if (msg.kind === "offer" && !isHost) {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.payload));
          remoteDescSet = true;
          await flushPendingIce();
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          signal.send({ kind: "answer", payload: { type: answer.type, sdp: answer.sdp } });
        } else if (msg.kind === "answer" && isHost) {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.payload));
          remoteDescSet = true;
          await flushPendingIce();
        } else if (msg.kind === "ice" && msg.payload) {
          if (remoteDescSet) {
            await pc.addIceCandidate(new RTCIceCandidate(msg.payload));
          } else {
            pendingIce.push(msg.payload);
          }
        }
      } catch (err) {
        console.warn("[PeerLink] signaling error:", err);
      }
    });
    if (isHost) {
      bindChannel(pc.createDataChannel("rel", { ordered: true }));
      bindChannel(pc.createDataChannel("fast", { ordered: false, maxRetransmits: 0 }));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      signal.send({ kind: "offer", payload: { type: offer.type, sdp: offer.sdp } });
    } else {
      pc.ondatachannel = (e) => {
        bindChannel(e.channel);
      };
    }
  }
  init().catch((err) => {
    console.error("[PeerLink] init failed:", err);
    triggerClose();
  });
  return {
    send(ev, data) {
      if (closed) return;
      const useFast = FAST_EVENTS.has(ev);
      const ch = useFast && fastCh && fastCh.readyState === "open" ? fastCh : relCh;
      if (ch && ch.readyState === "open") {
        try {
          ch.send(encodeMsg(ev, data));
        } catch (err) {
          console.warn("[PeerLink] send error:", err);
        }
      }
    },
    close() {
      triggerClose();
    }
  };
}
