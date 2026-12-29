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

const _submitRateMap = new Map();
const _submittedMapKeys = new Set();

function checkSubmitRate(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const arr = (_submitRateMap.get(ip) || []).filter((t) => now - t < windowMs);
  if (arr.length >= 2) {
    _submitRateMap.set(ip, arr);
    return false;
  }
  arr.push(now);
  _submitRateMap.set(ip, arr);
  return true;
}

async function computeMapHash(mapData) {
  const canonical = JSON.stringify({
    theme: mapData.theme || "nature",
    mode: mapData.mode || "ffa",
    width: mapData.width,
    height: mapData.height,
    gravity: mapData.gravity,
    hazard: mapData.hazard || "none",
    mutator: mapData.mutator || "none",
    defaultWeapon: mapData.defaultWeapon || "none",
    noDrops: !!mapData.noDrops,
    noDespawn: !!mapData.noDespawn,
    platforms: mapData.platforms || [],
    spawnPoints: mapData.spawnPoints || [],
    redSpawns: mapData.redSpawns || [],
    blueSpawns: mapData.blueSpawns || [],
    spikes: mapData.spikes || [],
    boxes: mapData.boxes || [],
    fixedWeapons: mapData.fixedWeapons || [],
    capsules: mapData.capsules || [],
    decors: mapData.decors || []
  });
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function isMapSubmittedServer(hash, mapId) {
  if (_submittedMapKeys.has("h:" + hash) || (mapId && _submittedMapKeys.has("id:" + mapId))) return true;
  try {
    const cache = caches.default;
    const hitH = await cache.match(new Request(`https://stickstrike-signal.internal/submitted-hash/${hash}`));
    if (hitH) return true;
    if (mapId) {
      const hitId = await cache.match(new Request(`https://stickstrike-signal.internal/submitted-id/${encodeURIComponent(mapId)}`));
      if (hitId) return true;
    }
  } catch {}
  return false;
}

async function markMapSubmittedServer(hash, mapId) {
  _submittedMapKeys.add("h:" + hash);
  if (mapId) _submittedMapKeys.add("id:" + mapId);
  if (_submittedMapKeys.size > 4000) _submittedMapKeys.clear();
  try {
    const cache = caches.default;
    const opts = { headers: { "Cache-Control": "public, max-age=604800" } };
    await cache.put(new Request(`https://stickstrike-signal.internal/submitted-hash/${hash}`), new Response("1", opts));
    if (mapId) {
      await cache.put(new Request(`https://stickstrike-signal.internal/submitted-id/${encodeURIComponent(mapId)}`), new Response("1", opts));
    }
  } catch {}
}

function decodeBase64Png(dataUrl) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/png;base64,")) return null;
  const b64 = dataUrl.slice("data:image/png;base64,".length);
  if (b64.length > 480000) return null;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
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

    if (pathname === "/submit-map" && request.method === "POST") {
      if (!env.DISCORD_MAP_WEBHOOK_URL) {
        return jsonRes({ error: "Map submissions not configured" }, 503);
      }
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (!checkSubmitRate(ip)) {
        return jsonRes({ error: "Too many submissions. Please wait a few minutes." }, 429);
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonRes({ error: "Invalid JSON body" }, 400);
      }
      const mapData = body && body.mapData;
      if (!mapData || typeof mapData !== "object" || !Array.isArray(mapData.platforms) || mapData.platforms.length < 1 || mapData.platforms.length > 80) {
        return jsonRes({ error: "Invalid map data (1-80 platforms required)" }, 400);
      }
      const totalObjs = mapData.platforms.length
        + (mapData.spawnPoints?.length || 0)
        + (mapData.redSpawns?.length || 0)
        + (mapData.blueSpawns?.length || 0)
        + (mapData.spikes?.length || 0)
        + (mapData.boxes?.length || 0)
        + (mapData.fixedWeapons?.length || 0)
        + (mapData.capsules?.length || 0)
        + (mapData.decors?.length || 0);
      if (totalObjs > 180) {
        return jsonRes({ error: "Too many objects (max 180 total)" }, 400);
      }
      const mapJsonText = JSON.stringify(mapData, null, 2);
      if (mapJsonText.length > 50000) {
        return jsonRes({ error: "Map JSON too large (max 50 KB)" }, 413);
      }
      const mapName = String(mapData.name || "Custom Map").trim().slice(0, 36) || "Custom Map";
      const mapId = String(mapData.id || "custom_map").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 36) || "custom_map";
      const mapHash = await computeMapHash(mapData);
      if (await isMapSubmittedServer(mapHash, mapId)) {
        return jsonRes({ error: "This map has already been submitted." }, 409);
      }
      const creator = String(body.creator || "Anonymous").trim().slice(0, 32) || "Anonymous";
      const note = String(body.note || "").trim().slice(0, 220);
      const shareCode = typeof body.shareCode === "string" ? body.shareCode.trim().slice(0, 1800) : "";
      const spCount = mapData.mode === "team"
        ? ((mapData.redSpawns?.length || 0) + (mapData.blueSpawns?.length || 0))
        : (mapData.spawnPoints?.length || 0);
      const pngBytes = decodeBase64Png(body.thumbnailPng);

      const fields = [
        { name: "Creator", value: creator, inline: true },
        { name: "Mode / Theme", value: `${String(mapData.mode || "ffa").toUpperCase()} · ${String(mapData.theme || "nature").toUpperCase()}`, inline: true },
        { name: "Objects", value: `${mapData.platforms.length} plats · ${spCount} spawns · ${(mapData.spikes?.length || 0)} spikes`, inline: true }
      ];
      if (mapData.hazard && mapData.hazard !== "none") fields.push({ name: "Hazard", value: String(mapData.hazard), inline: true });
      if (mapData.mutator && mapData.mutator !== "none") fields.push({ name: "Mutator", value: String(mapData.mutator), inline: true });
      if (note) fields.push({ name: "Note", value: note, inline: false });
      if (shareCode && shareCode.length <= 980) {
        fields.push({ name: "Import Code", value: "```\n" + shareCode + "\n```", inline: false });
      }

      const embed = {
        title: `🗺️ New Map Submission: ${mapName}`,
        color: 0x38bdf8,
        fields,
        timestamp: new Date().toISOString()
      };
      if (pngBytes) embed.image = { url: "attachment://preview.png" };

      const form = new FormData();
      form.append("payload_json", JSON.stringify({ embeds: [embed] }));
      form.append("files[0]", new Blob([mapJsonText], { type: "application/json" }), `${mapId}.json`);
      if (pngBytes) {
        form.append("files[1]", new Blob([pngBytes], { type: "image/png" }), "preview.png");
      }

      try {
        const dRes = await fetch(env.DISCORD_MAP_WEBHOOK_URL, { method: "POST", body: form });
        if (!dRes.ok) {
          return jsonRes({ error: "Discord webhook rejected request", status: dRes.status }, 502);
        }
        await markMapSubmittedServer(mapHash, mapId);
        return jsonRes({ ok: true });
      } catch {
        return jsonRes({ error: "Failed to reach Discord webhook" }, 502);
      }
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
