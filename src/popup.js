"use strict";

const DEFAULTS = {
  enabled: true,
  targetBase: "http://localhost:3000"
};

const $ = (id) => document.getElementById(id);

const els = {
  enabled: $("enabled"),
  targetBase: $("targetBase"),
  save: $("save"),
  test: $("test"),
  clear: $("clear"),
  status: $("status"),
  deliveries: $("deliveries"),
  empty: $("empty")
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

function setStatus(message, isError) {
  els.status.textContent = message || "";
  els.status.classList.toggle("error", !!isError);
  if (message) {
    setTimeout(() => {
      els.status.textContent = "";
      els.status.classList.remove("error");
    }, 2500);
  }
}

function fmtTime(ts) {
  try {
    return new Date(ts).toLocaleTimeString();
  } catch (e) {
    return "";
  }
}

function renderDeliveries(deliveries) {
  els.deliveries.innerHTML = "";
  if (!deliveries || deliveries.length === 0) {
    els.empty.style.display = "block";
    return;
  }
  els.empty.style.display = "none";

  for (const d of deliveries) {
    const li = document.createElement("li");

    const dot = document.createElement("span");
    dot.className = "dot " + (d.ok ? "ok" : "err");
    dot.title = d.ok ? "status " + d.status : d.error || "falhou";

    const method = document.createElement("span");
    method.className = "method";
    method.textContent = d.method || "";

    const path = document.createElement("span");
    path.className = "path";
    path.textContent = d.path || d.target || "";
    path.title = d.target || "";

    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent = d.ok ? d.status + " · " + d.ms + "ms" : "erro";

    li.append(dot, method, path, meta);
    els.deliveries.appendChild(li);
  }
}

async function refreshDeliveries() {
  const { deliveries = [] } = await chrome.storage.local.get("deliveries");
  renderDeliveries(deliveries);
}

async function init() {
  const config = await getConfig();
  els.enabled.checked = config.enabled;
  els.targetBase.value = config.targetBase;
  await refreshDeliveries();
}

els.enabled.addEventListener("change", async () => {
  await setConfig({ enabled: els.enabled.checked });
  setStatus(els.enabled.checked ? "Encaminhamento ligado" : "Encaminhamento desligado");
});

els.save.addEventListener("click", async () => {
  const value = els.targetBase.value.trim();
  if (!/^https?:\/\/.+/i.test(value)) {
    setStatus("URL inválida (use http://localhost:PORTA)", true);
    return;
  }
  await setConfig({ targetBase: value });
  setStatus("Salvo");
});

els.test.addEventListener("click", async () => {
  const value = els.targetBase.value.trim();
  if (value) await setConfig({ targetBase: value });
  setStatus("Enviando teste…");
  try {
    const result = await chrome.runtime.sendMessage({ type: "test" });
    if (result && result.ok) {
      setStatus("Teste entregue (HTTP " + result.status + ")");
    } else {
      setStatus("Falha: " + ((result && result.error) || "sem resposta"), true);
    }
  } catch (e) {
    setStatus("Falha ao contatar o background", true);
  }
  await refreshDeliveries();
});

els.clear.addEventListener("click", async () => {
  await chrome.storage.local.set({ deliveries: [] });
  await refreshDeliveries();
});

// Keep the list live while the popup is open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.deliveries) {
    renderDeliveries(changes.deliveries.newValue || []);
  }
});

init();
