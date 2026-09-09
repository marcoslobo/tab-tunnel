// Tab Tunnel — background service worker.
// Receives captured webhooks, reconstructs the original HTTP request from the
// raw request text, and replays it faithfully against the configured localhost
// target.

const DEFAULTS = {
  enabled: true,
  targetBase: "http://localhost:3000",
  logLimit: 100
};

// Cap on how much request body we keep per entry, to avoid bloating storage.
const MAX_BODY_LOG = 8000;

// Headers that describe the original hop and must not be replayed verbatim.
// The browser sets the correct values for the new request to localhost.
const HOP_BY_HOP = new Set([
  "host",
  "content-length",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "accept-encoding"
]);

async function getConfig() {
  const stored = await chrome.storage.local.get("config");
  return Object.assign({}, DEFAULTS, stored.config || {});
}

// Parse a full raw HTTP request string into its parts.
function parseRawRequest(raw) {
  const out = { method: null, target: null, version: null, headers: [], body: "" };
  if (typeof raw !== "string" || raw.length === 0) return out;

  let headerBlock;
  let body;
  let idx = raw.indexOf("\r\n\r\n");
  if (idx !== -1) {
    headerBlock = raw.slice(0, idx);
    body = raw.slice(idx + 4);
  } else {
    idx = raw.indexOf("\n\n");
    if (idx !== -1) {
      headerBlock = raw.slice(0, idx);
      body = raw.slice(idx + 2);
    } else {
      headerBlock = raw;
      body = "";
    }
  }

  const lines = headerBlock.split(/\r\n|\n/);
  const requestLine = lines.shift() || "";
  const m = requestLine.match(/^(\S+)\s+(\S+)\s+(HTTP\/\d(?:\.\d)?)\s*$/);
  if (m) {
    out.method = m[1];
    out.target = m[2];
    out.version = m[3];
  }

  for (const line of lines) {
    if (!line) continue;
    const c = line.indexOf(":");
    if (c === -1) continue;
    out.headers.push([line.slice(0, c).trim(), line.slice(c + 1).trim()]);
  }

  out.body = body;
  return out;
}

function buildTargetUrl(base, path) {
  const cleanBase = String(base || "").replace(/\/+$/, "");
  const p = path || "/";
  return cleanBase + (p.startsWith("/") ? p : "/" + p);
}

async function replay(payload, config) {
  const parsed = parseRawRequest(payload && payload.raw_request);
  const method = String(payload.method || parsed.method || "GET").toUpperCase();
  const path = payload.path || parsed.target || "/";
  const url = buildTargetUrl(config.targetBase, path);
  const httpVersion = parsed.version || "HTTP/1.1";

  const headers = new Headers();
  for (const [k, v] of parsed.headers) {
    if (HOP_BY_HOP.has(k.toLowerCase())) continue;
    try {
      headers.append(k, v);
    } catch (e) {
      // Forbidden header names are silently dropped by the platform; ignore.
    }
  }

  const init = { method, headers, redirect: "manual" };
  const bodylessMethod = method === "GET" || method === "HEAD";
  if (!bodylessMethod && parsed.body && parsed.body.length > 0) {
    init.body = parsed.body;
  }

  // Snapshot of the incoming request, kept so the popup can show details later.
  const reqHeaders = parsed.headers.map(([k, v]) => [k, v]);
  const reqBody =
    typeof parsed.body === "string" && parsed.body.length > MAX_BODY_LOG
      ? parsed.body.slice(0, MAX_BODY_LOG)
      : parsed.body || "";
  const bodyTruncated =
    typeof parsed.body === "string" && parsed.body.length > MAX_BODY_LOG;

  const rawRequest = (payload && payload.raw_request) || "";

  const started = Date.now();
  const base = {
    url,
    method,
    path,
    httpVersion,
    rawRequest,
    reqHeaders,
    reqBody,
    bodyTruncated
  };

  try {
    const res = await fetch(url, init);
    const ms = Date.now() - started;

    const resHeaders = [];
    for (const [k, v] of res.headers.entries()) {
      resHeaders.push([k, v]);
    }

    let resBody = "";
    let resBodyTruncated = false;
    try {
      const text = await res.text();
      if (typeof text === "string" && text.length > MAX_BODY_LOG) {
        resBody = text.slice(0, MAX_BODY_LOG);
        resBodyTruncated = true;
      } else {
        resBody = text || "";
      }
    } catch (e) {}

    return Object.assign(base, {
      ok: true,
      status: res.status,
      statusText: res.statusText || (res.status === 200 ? "OK" : ""),
      resHeaders,
      resBody,
      resBodyTruncated,
      ms
    });
  } catch (e) {
    return Object.assign(base, {
      ok: false,
      status: null,
      statusText: "",
      resHeaders: [],
      resBody: "",
      resBodyTruncated: false,
      ms: Date.now() - started,
      error: (e && e.message) || String(e)
    });
  }
}

async function pushLog(entry, limit) {
  const stored = await chrome.storage.local.get("deliveries");
  const deliveries = stored.deliveries || [];
  deliveries.unshift(entry);
  await chrome.storage.local.set({ deliveries: deliveries.slice(0, limit) });
}

let badgeTimer = null;
function flashBadge(ok) {
  chrome.action.setBadgeBackgroundColor({ color: ok ? "#16a34a" : "#dc2626" });
  chrome.action.setBadgeText({ text: ok ? "✓" : "!" });
  if (badgeTimer) clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => chrome.action.setBadgeText({ text: "" }), 4000);
}

async function handleWebhook(payload) {
  const config = await getConfig();
  if (!config.enabled) return;

  const result = await replay(payload, config);
  await pushLog(
    {
      time: Date.now(),
      method: result.method,
      path: (payload && payload.path) || result.path || "/",
      httpVersion: result.httpVersion || "HTTP/1.1",
      remote_addr: (payload && payload.remote_addr) || null,
      target: result.url,
      ok: result.ok,
      status: result.status,
      statusText: result.statusText || "",
      ms: result.ms,
      error: result.error || null,
      rawRequest: result.rawRequest || "",
      reqHeaders: result.reqHeaders || [],
      reqBody: result.reqBody || "",
      bodyTruncated: !!result.bodyTruncated,
      resHeaders: result.resHeaders || [],
      resBody: result.resBody || "",
      resBodyTruncated: !!result.resBodyTruncated
    },
    config.logLimit
  );
  flashBadge(result.ok);
}

async function handleTest() {
  const config = await getConfig();
  const targetHost = String(config.targetBase).replace(/^https?:\/\//, "");
  const sample = {
    time: new Date().toISOString(),
    method: "POST",
    path: "/tab-tunnel/test",
    remote_addr: "127.0.0.1",
    raw_request:
      "POST /tab-tunnel/test HTTP/1.1\r\n" +
      "Host: " +
      targetHost +
      "\r\n" +
      "Content-Type: application/json\r\n" +
      "User-Agent: TabTunnel/0.1.0\r\n" +
      "X-Tab-Tunnel: test\r\n" +
      "\r\n" +
      '{\n  "message": "Hello from Tab Tunnel test!",\n  "timestamp": "' +
      new Date().toISOString() +
      '"\n}'
  };
  const result = await replay(sample, config);
  await pushLog(
    {
      time: Date.now(),
      method: result.method,
      path: sample.path,
      httpVersion: result.httpVersion || "HTTP/1.1",
      remote_addr: "127.0.0.1",
      target: result.url,
      ok: result.ok,
      status: result.status,
      statusText: result.statusText || "",
      ms: result.ms,
      error: result.error || null,
      rawRequest: sample.raw_request,
      reqHeaders: result.reqHeaders || [],
      reqBody: result.reqBody || "",
      bodyTruncated: !!result.bodyTruncated,
      resHeaders: result.resHeaders || [],
      resBody: result.resBody || "",
      resBodyTruncated: !!result.resBodyTruncated
    },
    config.logLimit
  );
  flashBadge(result.ok);
  return result;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === "webhook") {
    handleWebhook(msg.payload).catch((e) => console.error("[tab-tunnel]", e));
    return false;
  }

  if (msg.type === "test") {
    handleTest()
      .then((result) => sendResponse(result))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true; // keep the message channel open for the async response
  }

  return false;
});
