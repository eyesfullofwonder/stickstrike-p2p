import { HostIO } from "./hostIO.js";
import { registerHostHandlers } from "./hostHandlers.js";
const io = new HostIO((to, ev, data, members) => {
  self.postMessage({ t: "emit", to, ev, data, members });
});
const controller = registerHostHandlers(io, (meta) => {
  self.postMessage({ t: "lobbyMeta", meta });
});
self.onmessage = (e) => {
  const msg = e.data;
  if (!msg) return;
  if (msg.t === "connect") {
    io.connectClient(msg.id, msg.meta || {});
  } else if (msg.t === "in") {
    io.handleIncoming(msg.from, msg.ev, msg.data);
  } else if (msg.t === "disconnect") {
    io.disconnectClient(msg.id);
  } else if (msg.t === "shutdown") {
    controller.stopAll();
    self.close();
  }
};
self.postMessage({ t: "ready" });
