# Contributing to Tab Tunnel

Thank you for your interest in contributing to Tab Tunnel! We welcome bug reports, feature suggestions, and code contributions.

---

## 🛠️ Development Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/marcoslobo/tab-tunnel.git
   cd tab-tunnel
   ```

2. **Load the extension in Chrome:**
   - Go to `chrome://extensions`
   - Turn on **Developer mode**
   - Click **Load unpacked** and select the repository root directory.

3. **Run the local test server:**
   ```bash
   node test/echo-server.js 3000
   ```

4. **Making Changes:**
   - Extension logic lives in `src/`:
     - `src/inject.js`: WebSocket hook in the MAIN world.
     - `src/content.js`: Isolated world bridge.
     - `src/background.js`: Service worker handling raw HTTP parsing and replay.
     - `src/popup.html`, `src/popup.css`, `src/popup.js`: Popup interface and inspector.
   - After making changes, click the **Reload (⟳)** button in `chrome://extensions`.

---

## 📦 Building Releases

Run the packaging script to verify that distribution ZIP packages build cleanly:

```bash
./build.sh
```

---

## 📋 Pull Request Workflow (Step-by-Step)

1. **Fork the repo** on GitHub by clicking the **Fork** button at [marcoslobo/tab-tunnel](https://github.com/marcoslobo/tab-tunnel).
2. **Clone your fork locally**:
   ```bash
   git clone https://github.com/<YOUR-GITHUB-USERNAME>/tab-tunnel.git
   cd tab-tunnel
   git remote add upstream https://github.com/marcoslobo/tab-tunnel.git
   ```
3. **Create a dedicated feature branch** from `master`:
   ```bash
   git checkout master
   git pull upstream master
   git checkout -b feat/your-feature-name
   ```
4. **Develop and test**:
   - Verify that `node --check src/*.js` passes without syntax errors.
   - Run `./build.sh` to ensure packages build cleanly.
   - Ensure no telemetry, tracking scripts, or unnecessary permissions are added.
5. **Commit your changes**:
   Use descriptive, conventional commit messages:
   ```bash
   git add .
   git commit -m "feat(scope): describe what was changed"
   ```
6. **Push to your fork**:
   ```bash
   git push origin feat/your-feature-name
   ```
7. **Open a Pull Request**:
   - Go to your fork on GitHub and click **Compare & pull request**.
   - Set the base repository to `marcoslobo/tab-tunnel` and base branch to `master`.
   - Provide a clear description and submit for review.
