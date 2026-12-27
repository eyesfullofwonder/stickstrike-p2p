export const CF_TURN_URL = "https://stickstrike-signal.baglac.workers.dev/turn";
export const DEFAULT_ICE_SERVERS = [
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: "stun:stun.l.google.com:19302" }
];
let cachedIceServers = null;
let iceFetchPromise = null;
function filterCleanIce(list) {
  const out = [];
  for (const s of list) {
    if (!s || !s.urls) continue;
    const rawUrls = Array.isArray(s.urls) ? s.urls : [s.urls];
    const isTurn = rawUrls.some((u) => /^turns?:/i.test(String(u)));
    if (!isTurn) continue;
    const kept = rawUrls.filter((u) => {
      const str = String(u);
      return /^turn:.*:3478\?transport=(udp|tcp)$/i.test(str);
    });
    const chosen = kept.length ? kept : rawUrls.slice(0, 2);
    for (const u of chosen.slice(0, 2)) {
      out.push({ ...s, urls: u });
    }
  }
  return out;
}
export async function getIceServers() {
  if (cachedIceServers) return cachedIceServers;
  if (!iceFetchPromise) {
    iceFetchPromise = fetch(CF_TURN_URL, { method: "GET" }).then((r) => r.ok ? r.json() : Promise.reject(new Error("TURN fetch failed"))).then((payload) => {
      const raw = payload && payload.iceServers ? payload.iceServers : payload;
      const list = Array.isArray(raw) ? raw : raw && raw.urls ? [raw] : [];
      const cleanTurn = filterCleanIce(list);
      const isLocalDev = typeof location !== "undefined" && (location.hostname === "localhost" || location.hostname === "127.0.0.1");
      cachedIceServers = cleanTurn.length ? (isLocalDev ? [{ urls: "stun:stun.l.google.com:19302" }, ...cleanTurn] : cleanTurn) : DEFAULT_ICE_SERVERS;
      return cachedIceServers;
    }).catch(() => {
      cachedIceServers = DEFAULT_ICE_SERVERS;
      return cachedIceServers;
    });
  }
  return iceFetchPromise;
}
if (typeof window !== "undefined") {
  setTimeout(() => {
    getIceServers().catch(() => {
    });
  }, 600);
}
