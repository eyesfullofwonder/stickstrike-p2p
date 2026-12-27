import { DurableObject } from "cloudflare:workers";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store"
};

function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS }
  });
}

function stripPort53(iceServers) {
  if (!Array.isArray(iceServers)) return [];
  return iceServers.map((s) => {
    if (!s || !s.urls) return s;
    if (Array.isArray(s.urls)) {
      const urls = s.urls.filter((u) => !/:53(\?|$)/.test(String(u)));
      return { ...s, urls };
    }
    return /:53(\?|$)/.test(String(s.urls)) ? null : s;
  }).filter((s) => s && (!Array.isArray(s.urls) || s.urls.length > 0));
}

export class SignalRoom extends DurableObject {
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return jsonRes({ error: "Expected WebSocket upgrade" }, 426);
    }
    const url = new URL(request.url);
    const role = url.searchParams.get("role") === "host" ? "host" : "guest";
    const peerId = (url.searchParams.get("peerId") || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || ("p_" + crypto.randomUUID().slice(0, 8));
    const code = (url.searchParams.get("code") || "").toUpperCase();

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    if (role === "host") {
      for (const oldHost of this.ctx.getWebSockets("host")) {
        try { oldHost.close(1000, "replaced"); } catch {}
      }
      this.ctx.acceptWebSocket(server, ["host", "id:" + peerId]);
      server.serializeAttachment({ role: "host", peerId, code });
      try {
        server.send(JSON.stringify({ t: "ready", code, peerId }));
      } catch {}
      return new Response(null, { status: 101, webSocket: client });
    }

    const hosts = this.ctx.getWebSockets("host");
    if (hosts.length === 0) {
      this.ctx.acceptWebSocket(server, ["rejected"]);
      try {
        server.send(JSON.stringify({ t: "error", msg: "Room not found. Check the code or the host may have closed the room." }));
        server.close(4004, "no_host");
      } catch {}
      return new Response(null, { status: 101, webSocket: client });
    }

    for (const dup of this.ctx.getWebSockets("id:" + peerId)) {
      try { dup.close(1000, "duplicate"); } catch {}
    }

    this.ctx.acceptWebSocket(server, ["guest", "id:" + peerId]);
    server.serializeAttachment({ role: "guest", peerId, code });

    const hostWs = hosts[0];
    const hostMeta = hostWs.deserializeAttachment() || {};
    try {
      server.send(JSON.stringify({ t: "host-found", hostId: hostMeta.peerId || "host", peerId }));
    } catch {}
    try {
      hostWs.send(JSON.stringify({ t: "peer-join", peerId }));
    } catch {}

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, raw) {
    if (typeof raw !== "string") return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg.t !== "string") return;
    if (msg.t === "ping") {
      try { ws.send(JSON.stringify({ t: "pong" })); } catch {}
      return;
    }
    const meta = ws.deserializeAttachment() || {};
    if (meta.role === "host") {
      if (!msg.to) return;
      const targets = this.ctx.getWebSockets("id:" + msg.to);
      for (const target of targets) {
        try {
          target.send(JSON.stringify({ t: msg.t, from: "host", payload: msg.payload }));
        } catch {}
      }
    } else if (meta.role === "guest") {
      const hosts = this.ctx.getWebSockets("host");
      for (const hostWs of hosts) {
        try {
          hostWs.send(JSON.stringify({ t: msg.t, from: meta.peerId, payload: msg.payload }));
        } catch {}
      }
    }
  }

  webSocketClose(ws) {
    this._handleDisconnect(ws);
  }

  webSocketError(ws) {
    this._handleDisconnect(ws);
  }

  _handleDisconnect(ws) {
    const meta = ws.deserializeAttachment() || {};
    if (meta.role === "host") {
      for (const guestWs of this.ctx.getWebSockets("guest")) {
        try {
          guestWs.send(JSON.stringify({ t: "host-left" }));
          guestWs.close(1000, "host_left");
        } catch {}
      }
    } else if (meta.role === "guest" && meta.peerId) {
      for (const hostWs of this.ctx.getWebSockets("host")) {
        try {
          hostWs.send(JSON.stringify({ t: "peer-left", peerId: meta.peerId }));
        } catch {}
      }
    }
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === "/health" || pathname === "/") {
      return jsonRes({ ok: true, service: "stickstrike-signal" });
    }

    if (pathname === "/turn") {
      if (!env.TURN_KEY_ID || !env.TURN_API_TOKEN) {
        return jsonRes({ error: "TURN not configured", iceServers: [] }, 503);
      }
      try {
        const res = await fetch(
          `https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`,
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${env.TURN_API_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ ttl: 86400 })
          }
        );
        if (!res.ok) {
          return jsonRes({ error: "TURN upstream error", status: res.status, iceServers: [] }, 502);
        }
        const data = await res.json();
        const iceServers = stripPort53(data && data.iceServers ? data.iceServers : []);
        return jsonRes({ iceServers });
      } catch (err) {
        return jsonRes({ error: "TURN fetch exception", iceServers: [] }, 502);
      }
    }

    const roomMatch = pathname.match(/^\/room\/([A-Za-z0-9_-]{2,24})$/);
    if (roomMatch) {
      const code = roomMatch[1].toUpperCase();
      const id = env.SIGNAL_ROOM.idFromName(code);
      const stub = env.SIGNAL_ROOM.get(id);
      const fwdUrl = new URL(request.url);
      fwdUrl.searchParams.set("code", code);
      return stub.fetch(new Request(fwdUrl.toString(), request));
    }

    return jsonRes({ error: "Not found" }, 404);
  }
};
