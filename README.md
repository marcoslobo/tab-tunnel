<p align="center">
  <img src="store-assets/promo-marquee.png" alt="Tab Tunnel Banner" width="100%" />
</p>

<h1 align="center">Tab Tunnel</h1>

<p align="center">
  <strong>Turn any open Request Catcher tab into an instant localhost webhook tunnel.</strong><br>
  No ngrok daemons. No open router ports. Zero account signups.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/manifest-v3-success.svg" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/chrome-supported-brightgreen.svg" alt="Chrome Supported" />
  <img src="https://img.shields.io/badge/firefox-ready-orange.svg" alt="Firefox Ready" />
</p>

---

## ⚡ Overview

When testing incoming webhooks from external services (Stripe, GitHub, Shopify, Discord, Mercado Pago, etc.), developers usually rely on reverse tunnel CLI tools like `ngrok` or expose local ports.

**Tab Tunnel** offers a frictionless alternative:
1. Open a subdomain tab on **[Request Catcher](https://requestcatcher.com)** (e.g. `https://my-app.requestcatcher.com`).
2. Keep the tab open.
3. Every webhook received by your Request Catcher tab is captured in real-time and **faithfully replayed** (preserving HTTP method, path, headers, and body) directly to your local development server (e.g. `http://localhost:3000`).

```
External Service ──Webhook──▶ your-sub.requestcatcher.com (Chrome Tab)
                                         │
                                 Tab Tunnel Extension
                                         │
                              Faithful HTTP Replay
                                         ▼
                             http://localhost:3000/...
```

---

## ✨ Features

- **Faithful HTTP Replay:** Exact replication of request methods (`POST`, `GET`, `PUT`, `PATCH`, `DELETE`), custom headers, query paths, and request payloads.
- **Deep Request & Response Inspector:**
  - **Req Headers:** Formatted key-value table of all incoming headers.
  - **Req Body:** Automatic JSON syntax formatting and truncation safeguards.
  - **Local Response:** Captures response status (`200 OK`, `500`, etc.), response headers, and response body returned by your local server.
- **One-Click Export:** Instant **Copy as cURL**, **Copy Body**, and **Copy Response** buttons to test and reproduce requests anywhere.
- **Integrated Test Trigger:** Send instant sample requests directly from the popup to verify your local endpoint connectivity.
- **Zero Cloud Footprint:** Runs 100% inside your browser. No telemetry, no external accounts, and no data leaves your machine.

---

## 📸 Interface Preview

<p align="center">
  <img src="store-assets/screenshot-1.png" alt="Tab Tunnel Main Interface" width="90%" />
</p>

---

## 🚀 Installation & Quick Start

### Load Unpacked (Developer Mode)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/marcoslobo/tab-tunnel.git
   cd tab-tunnel
   ```
2. Open Google Chrome and navigate to:
   ```text
   chrome://extensions
   ```
3. Enable **Developer mode** in the top right corner.
4. Click **Load unpacked** (*Carregar sem compactação*) in the top left.
5. Select the `tab-tunnel` root directory (containing `manifest.json`).
6. Pin **Tab Tunnel** to your browser toolbar.

---

## 🛠️ How to Use

1. **Open your catcher tab:** Visit your subdomain on Request Catcher (e.g. `https://my-app.requestcatcher.com`).
2. **Configure local target:** Click the Tab Tunnel icon and enter your local server URL (e.g. `http://localhost:3000`). Make sure forwarding is toggled **Active**.
3. **Set your webhook URL:** Configure your external provider (Stripe, GitHub, etc.) to deliver webhooks to `https://my-app.requestcatcher.com/webhook`.
4. **Develop locally:** Webhooks will stream live into your local application!

---

## 🧪 Testing Locally

The repository includes a zero-dependency local echo server for immediate verification:

```bash
# Start the echo server on port 3000
node test/echo-server.js 3000
```

1. Click **"Send Test"** inside the extension popup.
2. Observe the terminal output showing the method, headers, and payload.
3. Observe the popup delivery list showing `200 OK` with latency.

Alternatively, send a manual test webhook:
```bash
curl -X POST https://my-app.requestcatcher.com/api/payment \
  -H "Content-Type: application/json" \
  -d '{"event": "charge.success", "amount": 100}'
```

---

## 🔬 How It Works (Architecture)

1. **`src/inject.js`** *(MAIN world, document_start)*: Wraps `window.WebSocket` to passively monitor incoming messages on the Request Catcher client socket (`/init-client`) without interfering with the page DOM.
2. **`src/content.js`** *(ISOLATED world)*: Bridges the captured payload from the page context to the extension background service worker.
3. **`src/background.js`** *(Service Worker)*:
   - Parses the raw HTTP wire request (`raw_request`).
   - Strips hop-by-hop headers (`Host`, `Content-Length`, `Connection`, etc.) so the platform generates valid hop headers for the new request.
   - Executes the replay request against the target `localhost` using `fetch()`.
   - Records the local response (status code, response headers, response body, latency) and saves it to local storage for inspection.

---

## 📦 Building Release Packages

To build production-ready packages for the Chrome Web Store, Microsoft Edge Add-ons, and Mozilla Firefox:

```bash
chmod +x build.sh
./build.sh
```

Packages are generated in `dist/`:
- `dist/tab-tunnel-<version>-chrome.zip` (Chrome & Edge)
- `dist/tab-tunnel-<version>-firefox.zip` (Mozilla Firefox AMO)

---

## 🔒 Permissions & Privacy

| Permission | Reason |
|---|---|
| `storage` | Stores local target configuration and recent delivery logs on your device. |
| `http://localhost/*`, `http://127.0.0.1/*` | Required to replay webhooks to your local machine. |
| `https://*.requestcatcher.com/*` | Matches the Request Catcher tab to observe incoming webhooks. |

Read our full [Privacy Policy](PRIVACY.md). Tab Tunnel does not collect, log, or transmit any user data or telemetry.

---

## 🤝 Contributing

Contributions, feature ideas, and bug fixes are very welcome! To maintain high code quality and smooth collaboration, please follow this step-by-step fork workflow:

### Step 1: Fork the Repository
1. Navigate to [github.com/marcoslobo/tab-tunnel](https://github.com/marcoslobo/tab-tunnel).
2. Click the **Fork** button in the top right corner to create your own copy of the repository.

### Step 2: Clone Your Fork Locally
Clone your newly created fork to your local machine:
```bash
git clone https://github.com/<YOUR-GITHUB-USERNAME>/tab-tunnel.git
cd tab-tunnel
```

Add the original repository as an `upstream` remote to easily keep your fork synchronized:
```bash
git remote add upstream https://github.com/marcoslobo/tab-tunnel.git
```

### Step 3: Create a Feature Branch
Always create a dedicated branch from `master` for your changes:
```bash
git checkout master
git pull upstream master
git checkout -b feat/your-feature-name
# or for bug fixes:
git checkout -b fix/your-bug-fix
```

### Step 4: Develop & Test
1. Make your edits in `src/` or relevant files.
2. Load the unpacked extension in Chrome via `chrome://extensions` (**Developer mode** > **Load unpacked** > select repository root).
3. Test with the local echo server:
   ```bash
   node test/echo-server.js 3000
   ```
4. Verify JavaScript syntax:
   ```bash
   node --check src/*.js
   ```
5. Test release packaging:
   ```bash
   ./build.sh
   ```

### Step 5: Commit Your Changes
Use conventional, descriptive commit messages:
```bash
git add .
git commit -m "feat(popup): add new custom feature"
```

### Step 6: Push to Your Fork
```bash
git push origin feat/your-feature-name
```

### Step 7: Open a Pull Request
1. Go to your fork on GitHub (`https://github.com/<YOUR-GITHUB-USERNAME>/tab-tunnel`).
2. Click the **Compare & pull request** banner.
3. Make sure the base repository is `marcoslobo/tab-tunnel` and the base branch is `master`.
4. Provide a clear title and description of your changes.
5. Click **Create pull request**!

For additional guidelines, see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## ☕ Support & Donations

If **Tab Tunnel** saves you time, prevents ngrok subscription headaches, or speeds up your webhook workflow, consider supporting the project!

You can send crypto donations on **any EVM-compatible network** to the following universal address:

```text
0x8130ca084a97B0d249230C7ec522ab6Eb8702F5e
```

<details>
<summary><b>View Supported EVM Networks</b></summary>

- **Ethereum Mainnet** (ETH / ERC-20)
- **Base**
- **Polygon (PoS)**
- **Arbitrum One**
- **Optimism (OP Mainnet)**
- **BNB Smart Chain (BSC)**
- **Avalanche C-Chain**
- **Linea**, **Scroll**, **zkSync**, and any other EVM-compatible network.
</details>

---

## 📄 License

This project is licensed under the [MIT License](LICENSE) &copy; 2026 Marcos Lobo.
