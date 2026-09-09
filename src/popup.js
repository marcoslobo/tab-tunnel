"use strict";

const DEFAULTS = {
  enabled: true,
  targetBase: "http://localhost:3000"
};

const $ = (id) => document.getElementById(id);

const els = {
  enabled: $("enabled"),
  statusPill: $("statusPill"),
  statusPillText: $("statusPillText"),
  targetBase: $("targetBase"),
  save: $("save"),
  test: $("test"),
  clear: $("clear"),
  status: $("status"),
  deliveries: $("deliveries"),
  deliveryCount: $("deliveryCount"),
  empty: $("empty"),
  pagination: $("pagination"),
  prevPage: $("prevPage"),
  nextPage: $("nextPage"),
  pageInfo: $("pageInfo")
};

async function getConfig() {
  const stored = await chrome.storage.local.get("config");
  return Object.assign({}, DEFAULTS, stored.config || {});
}

async function setConfig(patch) {
  const current = await getConfig();
  const next = Object.assign({}, current, patch);
  await chrome.storage.local.set({ config: next });
  return next;
}

function updateStatusPill(isEnabled) {
  if (!els.statusPill) return;
  els.statusPill.classList.toggle("disabled", !isEnabled);
  els.statusPillText.textContent = isEnabled ? "Active" : "Disabled";
}

let statusTimer = null;
function setStatus(message, isError) {
  if (!els.status) return;
  els.status.textContent = message || "";
  els.status.classList.toggle("error", !!isError);
  if (statusTimer) clearTimeout(statusTimer);
  if (message) {
    statusTimer = setTimeout(() => {
      els.status.textContent = "";
      els.status.classList.remove("error");
    }, 2800);
  }
}

function fmtDateTime(ts) {
  try {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch (e) {
    return "";
  }
}

function fmtFullDate(ts) {
  try {
    const d = new Date(ts);
    return d.toLocaleString();
  } catch (e) {
    return "";
  }
}

function tryFormatJson(raw) {
  if (!raw || typeof raw !== "string") return raw || "";
  try {
    const obj = JSON.parse(raw);
    return JSON.stringify(obj, null, 2);
  } catch (e) {
    return raw;
  }
}

async function copyToClipboard(text, btnElement) {
  try {
    await navigator.clipboard.writeText(text);
    const originalText = btnElement.textContent;
    btnElement.textContent = "Copied!";
    setTimeout(() => {
      btnElement.textContent = originalText;
    }, 1500);
  } catch (e) {
    btnElement.textContent = "Error";
  }
}

function buildCurlCommand(d) {
  const method = d.method || "GET";
  const url = d.target || "http://localhost:3000";
  let cmd = `curl -X ${method} "${url}"`;

  if (Array.isArray(d.reqHeaders)) {
    for (const [k, v] of d.reqHeaders) {
      const lower = k.toLowerCase();
      if (lower === "host" || lower === "content-length") continue;
      const safeVal = String(v).replace(/"/g, '\\"');
      cmd += ` \\\n  -H "${k}: ${safeVal}"`;
    }
  }

  if (d.reqBody && method !== "GET" && method !== "HEAD") {
    const safeBody = String(d.reqBody).replace(/'/g, "'\\''");
    cmd += ` \\\n  -d '${safeBody}'`;
  }

  return cmd;
}

// Map tracking the active tab for each expanded item: delivery.time -> tabName
const activeSubTabs = new Map();
// Keys (delivery timestamps) whose detail panel is currently expanded.
const expanded = new Set();

function createInfoCell(label, value, isFullWidth = false) {
  if (value === undefined || value === null || value === "") return null;
  const cell = document.createElement("div");
  cell.className = "info-cell" + (isFullWidth ? " full-width" : "");

  const lbl = document.createElement("div");
  lbl.className = "info-label";
  lbl.textContent = label;

  const val = document.createElement("div");
  val.className = "info-val";
  val.textContent = value;

  cell.append(lbl, val);
  return cell;
}

function buildDetail(d) {
  const detail = document.createElement("div");
  detail.className = "detail-panel";

  const key = d.time;
  const currentTab = activeSubTabs.get(key) || "overview";

  // 1. Quick action bar (Copy cURL, Copy Body, Copy Target)
  const actionsBar = document.createElement("div");
  actionsBar.className = "detail-actions-bar";

  const curlBtn = document.createElement("button");
  curlBtn.className = "btn-chip";
  curlBtn.innerHTML = `<span>Copy cURL</span>`;
  curlBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    copyToClipboard(buildCurlCommand(d), curlBtn);
  });
  actionsBar.appendChild(curlBtn);

  if (d.reqBody) {
    const copyBodyBtn = document.createElement("button");
    copyBodyBtn.className = "btn-chip";
    copyBodyBtn.innerHTML = `<span>Copy Request Body</span>`;
    copyBodyBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      copyToClipboard(tryFormatJson(d.reqBody), copyBodyBtn);
    });
    actionsBar.appendChild(copyBodyBtn);
  }

  if (d.resBody) {
    const copyResBtn = document.createElement("button");
    copyResBtn.className = "btn-chip";
    copyResBtn.innerHTML = `<span>Copy Response Body</span>`;
    copyResBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      copyToClipboard(tryFormatJson(d.resBody), copyResBtn);
    });
    actionsBar.appendChild(copyResBtn);
  }

  detail.appendChild(actionsBar);

  // 2. Sub Tabs Navigation
  const nav = document.createElement("div");
  nav.className = "sub-tabs-nav";

  const tabsConfig = [
    { id: "overview", label: "Overview" },
    { id: "headers", label: `Req Headers (${(d.reqHeaders && d.reqHeaders.length) || 0})` },
    { id: "body", label: d.reqBody ? "Req Body" : "Body (0)" },
    { id: "response", label: d.ok ? `Res (${d.status || 200})` : "Response" },
    { id: "raw", label: "Raw / cURL" }
  ];

  const panesMap = new Map();

  for (const tab of tabsConfig) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `sub-tab-btn ${currentTab === tab.id ? "active" : ""}`;
    btn.textContent = tab.label;

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      activeSubTabs.set(key, tab.id);
      nav.querySelectorAll(".sub-tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      panesMap.forEach((pane, paneId) => {
        pane.style.display = paneId === tab.id ? "flex" : "none";
      });
    });

    nav.appendChild(btn);
  }
  detail.appendChild(nav);

  // 3. PANE: Overview
  const overviewPane = document.createElement("div");
  overviewPane.className = "sub-tab-pane";
  overviewPane.style.display = currentTab === "overview" ? "flex" : "none";

  const grid = document.createElement("div");
  grid.className = "info-grid";

  const timeCell = createInfoCell("Time", fmtFullDate(d.time));
  const latencyCell = createInfoCell("Latency", d.ms !== undefined ? `${d.ms} ms` : "");
  const targetCell = createInfoCell("Target URL", d.target, true);
  const statusCell = createInfoCell("HTTP Status", d.ok ? `${d.status} ${d.statusText || "OK"}` : `Failed (${d.error || "Error"})`);
  const methodVerCell = createInfoCell("Method & Protocol", `${d.method} · ${d.httpVersion || "HTTP/1.1"}`);
  const sourceCell = createInfoCell("Client IP", d.remote_addr || "127.0.0.1");

  if (timeCell) grid.appendChild(timeCell);
  if (latencyCell) grid.appendChild(latencyCell);
  if (targetCell) grid.appendChild(targetCell);
  if (statusCell) grid.appendChild(statusCell);
  if (methodVerCell) grid.appendChild(methodVerCell);
  if (sourceCell) grid.appendChild(sourceCell);

  overviewPane.appendChild(grid);
  panesMap.set("overview", overviewPane);
  detail.appendChild(overviewPane);

  // 4. PANE: Request Headers
  const headersPane = document.createElement("div");
  headersPane.className = "sub-tab-pane";
  headersPane.style.display = currentTab === "headers" ? "flex" : "none";

  if (Array.isArray(d.reqHeaders) && d.reqHeaders.length) {
    const box = document.createElement("div");
    box.className = "section-box";

    const boxHeader = document.createElement("div");
    boxHeader.className = "box-header";

    const title = document.createElement("span");
    title.className = "box-title";
    title.textContent = `Request Headers (${d.reqHeaders.length})`;

    const copyBtn = document.createElement("button");
    copyBtn.className = "btn-copy";
    copyBtn.textContent = "Copy Headers";
    const headersRawText = d.reqHeaders.map(([k, v]) => `${k}: ${v}`).join("\n");
    copyBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      copyToClipboard(headersRawText, copyBtn);
    });

    boxHeader.append(title, copyBtn);
    box.appendChild(boxHeader);

    const table = document.createElement("div");
    table.className = "headers-table";

    for (const [k, v] of d.reqHeaders) {
      const row = document.createElement("div");
      row.className = "header-row";

      const kSpan = document.createElement("span");
      kSpan.className = "header-name";
      kSpan.textContent = `${k}:`;

      const vSpan = document.createElement("span");
      vSpan.className = "header-value";
      vSpan.textContent = v;

      row.append(kSpan, vSpan);
      table.appendChild(row);
    }
    box.appendChild(table);
    headersPane.appendChild(box);
  } else {
    const emptyH = document.createElement("div");
    emptyH.className = "empty-detail-text";
    emptyH.textContent = "No request headers available";
    headersPane.appendChild(emptyH);
  }
  panesMap.set("headers", headersPane);
  detail.appendChild(headersPane);

  // 5. PANE: Request Body
  const bodyPane = document.createElement("div");
  bodyPane.className = "sub-tab-pane";
  bodyPane.style.display = currentTab === "body" ? "flex" : "none";

  if (d.reqBody) {
    const box = document.createElement("div");
    box.className = "section-box";

    const boxHeader = document.createElement("div");
    boxHeader.className = "box-header";

    const title = document.createElement("span");
    title.className = "box-title";
    title.textContent = "Request Body" + (d.bodyTruncated ? " (truncated)" : "");

    const formattedBody = tryFormatJson(d.reqBody);

    const copyBtn = document.createElement("button");
    copyBtn.className = "btn-copy";
    copyBtn.textContent = "Copy Body";
    copyBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      copyToClipboard(formattedBody, copyBtn);
    });

    boxHeader.append(title, copyBtn);
    box.appendChild(boxHeader);

    const pre = document.createElement("pre");
    pre.className = "code-box";
    pre.textContent = formattedBody;
    box.appendChild(pre);

    bodyPane.appendChild(box);
  } else {
    const emptyB = document.createElement("div");
    emptyB.className = "empty-detail-text";
    emptyB.textContent = "No request body (empty)";
    bodyPane.appendChild(emptyB);
  }
  panesMap.set("body", bodyPane);
  detail.appendChild(bodyPane);

  // 6. PANE: Response (from localhost)
  const resPane = document.createElement("div");
  resPane.className = "sub-tab-pane";
  resPane.style.display = currentTab === "response" ? "flex" : "none";

  if (d.ok) {
    const box = document.createElement("div");
    box.className = "section-box";

    const boxHeader = document.createElement("div");
    boxHeader.className = "box-header";

    const title = document.createElement("span");
    title.className = "box-title";
    title.textContent = `Response Body (HTTP ${d.status} ${d.statusText || "OK"})`;

    if (d.resBody) {
      const copyBtn = document.createElement("button");
      copyBtn.className = "btn-copy";
      copyBtn.textContent = "Copy Response";
      const formattedRes = tryFormatJson(d.resBody);
      copyBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        copyToClipboard(formattedRes, copyBtn);
      });
      boxHeader.append(title, copyBtn);
    } else {
      boxHeader.append(title);
    }
    box.appendChild(boxHeader);

    const pre = document.createElement("pre");
    pre.className = "code-box";
    pre.textContent = d.resBody ? tryFormatJson(d.resBody) : "(Empty response body from localhost)";
    box.appendChild(pre);
    resPane.appendChild(box);

    if (Array.isArray(d.resHeaders) && d.resHeaders.length) {
      const hBox = document.createElement("div");
      hBox.className = "section-box";

      const hHeader = document.createElement("div");
      hHeader.className = "box-header";
      const hTitle = document.createElement("span");
      hTitle.className = "box-title";
      hTitle.textContent = `Response Headers (${d.resHeaders.length})`;
      hHeader.appendChild(hTitle);
      hBox.appendChild(hHeader);

      const table = document.createElement("div");
      table.className = "headers-table";

      for (const [k, v] of d.resHeaders) {
        const row = document.createElement("div");
        row.className = "header-row";

        const kSpan = document.createElement("span");
        kSpan.className = "header-name";
        kSpan.textContent = `${k}:`;

        const vSpan = document.createElement("span");
        vSpan.className = "header-value";
        vSpan.textContent = v;

        row.append(kSpan, vSpan);
        table.appendChild(row);
      }
      hBox.appendChild(table);
      resPane.appendChild(hBox);
    }
  } else {
    const errBox = document.createElement("div");
    errBox.className = "empty-detail-text";
    errBox.style.color = "var(--err-text)";
    errBox.style.borderColor = "var(--err-border)";
    errBox.innerHTML = `<strong>Replay Failed:</strong> ${d.error || "Connection refused"}<br><span style="color: var(--text-dim); font-size: 10px;">Check if your local server is running on ${d.target || "localhost"}.</span>`;
    resPane.appendChild(errBox);
  }
  panesMap.set("response", resPane);
  detail.appendChild(resPane);

  // 7. PANE: Raw / cURL
  const rawPane = document.createElement("div");
  rawPane.className = "sub-tab-pane";
  rawPane.style.display = currentTab === "raw" ? "flex" : "none";

  // cURL box
  const curlBox = document.createElement("div");
  curlBox.className = "section-box";

  const curlHeader = document.createElement("div");
  curlHeader.className = "box-header";

  const curlTitle = document.createElement("span");
  curlTitle.className = "box-title";
  curlTitle.textContent = "cURL Command";

  const copyCurlBtn = document.createElement("button");
  copyCurlBtn.className = "btn-copy";
  copyCurlBtn.textContent = "Copy cURL";
  const curlCmd = buildCurlCommand(d);
  copyCurlBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    copyToClipboard(curlCmd, copyCurlBtn);
  });

  curlHeader.append(curlTitle, copyCurlBtn);
  curlBox.appendChild(curlHeader);

  const curlPre = document.createElement("pre");
  curlPre.className = "code-box";
  curlPre.textContent = curlCmd;
  curlBox.appendChild(curlPre);

  rawPane.appendChild(curlBox);

  // Raw HTTP Request frame box
  if (d.rawRequest) {
    const rawBox = document.createElement("div");
    rawBox.className = "section-box";

    const rawHeader = document.createElement("div");
    rawHeader.className = "box-header";

    const rawTitle = document.createElement("span");
    rawTitle.className = "box-title";
    rawTitle.textContent = "Raw HTTP Wire Request";

    const copyRawBtn = document.createElement("button");
    copyRawBtn.className = "btn-copy";
    copyRawBtn.textContent = "Copy Raw";
    copyRawBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      copyToClipboard(d.rawRequest, copyRawBtn);
    });

    rawHeader.append(rawTitle, copyRawBtn);
    rawBox.appendChild(rawHeader);

    const rawPre = document.createElement("pre");
    rawPre.className = "code-box";
    rawPre.textContent = d.rawRequest;
    rawBox.appendChild(rawPre);

    rawPane.appendChild(rawBox);
  }

  panesMap.set("raw", rawPane);
  detail.appendChild(rawPane);

  return detail;
}

const PAGE_SIZE = 10;
let currentPage = 1;
let allDeliveries = [];

function renderCurrentPage() {
  const totalItems = allDeliveries.length;
  if (totalItems === 0) {
    els.deliveries.innerHTML = "";
    if (els.deliveryCount) els.deliveryCount.textContent = "0";
    if (els.pagination) els.pagination.style.display = "none";
    if (els.empty) els.empty.style.display = "flex";
    return;
  }

  if (els.empty) els.empty.style.display = "none";
  if (els.deliveryCount) els.deliveryCount.textContent = String(totalItems);

  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = allDeliveries.slice(startIdx, startIdx + PAGE_SIZE);

  els.deliveries.innerHTML = "";

  for (const d of pageItems) {
    const li = document.createElement("li");
    li.className = "delivery-item";
    const key = d.time;
    const isOpen = expanded.has(key);
    if (isOpen) li.classList.add("open");

    const row = document.createElement("button");
    row.type = "button";
    row.className = "delivery-row";

    // Method Badge
    const method = String(d.method || "GET").toUpperCase();
    const methodBadge = document.createElement("span");
    methodBadge.className = `method-badge method-${method}`;
    methodBadge.textContent = method;

    // Path
    const path = document.createElement("span");
    path.className = "delivery-path";
    path.textContent = d.path || d.target || "/";
    path.title = d.target || "";

    // Meta (Status pill + Latency + Chevron)
    const meta = document.createElement("div");
    meta.className = "delivery-meta";

    const statusPill = document.createElement("span");
    statusPill.className = `status-pill ${d.ok ? "ok" : "err"}`;
    statusPill.textContent = d.ok ? `${d.status} OK` : (d.error ? "Error" : "Failed");

    const latencyPill = document.createElement("span");
    latencyPill.className = "latency-pill";
    latencyPill.textContent = `${d.ms || 0}ms`;

    const chevronSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    chevronSvg.setAttribute("class", "chevron");
    chevronSvg.setAttribute("viewBox", "0 0 24 24");
    chevronSvg.setAttribute("fill", "none");
    chevronSvg.setAttribute("stroke", "currentColor");
    chevronSvg.setAttribute("stroke-width", "2");
    chevronSvg.setAttribute("stroke-linecap", "round");
    chevronSvg.setAttribute("stroke-linejoin", "round");

    const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    polyline.setAttribute("points", "6 9 12 15 18 9");
    chevronSvg.appendChild(polyline);

    meta.append(statusPill, latencyPill, chevronSvg);
    row.append(methodBadge, path, meta);
    li.appendChild(row);

    // Lazy load detail: only construct DOM when expanded
    let detail = null;
    if (isOpen) {
      detail = buildDetail(d);
      detail.style.display = "flex";
      li.appendChild(detail);
    }

    row.addEventListener("click", () => {
      const willOpen = !expanded.has(key);
      if (willOpen) {
        expanded.add(key);
        li.classList.add("open");
        if (!detail) {
          detail = buildDetail(d);
          li.appendChild(detail);
        }
        detail.style.display = "flex";
      } else {
        expanded.delete(key);
        li.classList.remove("open");
        if (detail) {
          detail.style.display = "none";
        }
      }
    });

    els.deliveries.appendChild(li);
  }

  // Update Pagination Controls
  if (totalItems > PAGE_SIZE) {
    if (els.pagination) els.pagination.style.display = "flex";
    if (els.pageInfo) els.pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    if (els.prevPage) els.prevPage.disabled = currentPage <= 1;
    if (els.nextPage) els.nextPage.disabled = currentPage >= totalPages;
  } else {
    if (els.pagination) els.pagination.style.display = "none";
  }
}

async function refreshDeliveries() {
  const { deliveries = [] } = await chrome.storage.local.get("deliveries");
  allDeliveries = Array.isArray(deliveries) ? deliveries : [];
  // Ensure newest items are first:
  allDeliveries.sort((a, b) => (b.time || 0) - (a.time || 0));
  renderCurrentPage();
}

async function init() {
  const config = await getConfig();
  els.enabled.checked = config.enabled;
  updateStatusPill(config.enabled);
  els.targetBase.value = config.targetBase;
  await refreshDeliveries();
}

if (els.prevPage) {
  els.prevPage.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderCurrentPage();
    }
  });
}

if (els.nextPage) {
  els.nextPage.addEventListener("click", () => {
    const totalPages = Math.max(1, Math.ceil(allDeliveries.length / PAGE_SIZE));
    if (currentPage < totalPages) {
      currentPage++;
      renderCurrentPage();
    }
  });
}

els.enabled.addEventListener("change", async () => {
  const isEnabled = els.enabled.checked;
  await setConfig({ enabled: isEnabled });
  updateStatusPill(isEnabled);
  setStatus(isEnabled ? "Forwarding enabled" : "Forwarding disabled");
});

els.save.addEventListener("click", async () => {
  const value = els.targetBase.value.trim();
  if (!/^https?:\/\/.+/i.test(value)) {
    setStatus("Invalid URL (use http://localhost:PORT)", true);
    return;
  }
  await setConfig({ targetBase: value });
  setStatus("Settings saved successfully");
});

els.test.addEventListener("click", async () => {
  const value = els.targetBase.value.trim();
  if (value) await setConfig({ targetBase: value });
  setStatus("Sending sample test…");
  try {
    const result = await chrome.runtime.sendMessage({ type: "test" });
    if (result && result.ok) {
      setStatus(`Test delivered successfully (HTTP ${result.status})`);
    } else {
      setStatus(`Failed: ${((result && result.error) || "no response")}`, true);
    }
  } catch (e) {
    setStatus("Failed to contact background worker", true);
  }
  await refreshDeliveries();
});

els.clear.addEventListener("click", async () => {
  await chrome.storage.local.set({ deliveries: [] });
  allDeliveries = [];
  currentPage = 1;
  expanded.clear();
  renderCurrentPage();
});

// Debounced live update while popup is open to handle rapid webhook bursts smoothly
let debounceTimer = null;
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.deliveries) {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      refreshDeliveries();
    }, 120);
  }
});

init();
