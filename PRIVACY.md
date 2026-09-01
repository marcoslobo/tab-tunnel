# Privacy Policy for Tab Tunnel

**Last updated:** August 27, 2026

## Overview

Tab Tunnel ("the extension") is a developer tool designed to capture HTTP webhook payloads received in a Request Catcher browser tab and replay them to a local development server (`localhost`).

We believe in complete transparency and privacy. Tab Tunnel is built to operate locally on your machine without collecting, storing, or selling your personal information.

---

## 1. Information Collection and Storage

- **No Personal Data Collected:** Tab Tunnel does not collect, track, or transmit any personally identifiable information (PII), browsing history, analytics, or tracking data.
- **Local Storage Only:** The extension uses `chrome.storage.local` exclusively on your device to store:
  - Your configuration preferences (e.g., your configured localhost target URL and whether forwarding is enabled).
  - A temporary in-memory/local log of recent webhook deliveries (up to 50 items) so you can inspect HTTP status, headers, and payloads in the popup interface.
- **No Cloud Sync:** None of your data is synced with Google servers (`chrome.storage.sync` is not used).

---

## 2. Network Communication and Third-Party Services

- **Local Replay:** HTTP requests forwarded by Tab Tunnel are sent directly from your browser's background service worker to the destination you configure (restricted to `http://localhost/*` and `http://127.0.0.1/*`).
- **No Third-Party Tracking:** Tab Tunnel contains no analytics SDKs, advertising libraries, external trackers, or remote telemetry scripts.
- **No External Servers:** The developers of Tab Tunnel operate no backend servers that receive, process, or store your webhook traffic.

---

## 3. Data Sharing and Disclosure

Because Tab Tunnel does not collect any data, we do not sell, trade, rent, or otherwise share any user information with third parties for any purpose.

---

## 4. User Controls and Data Deletion

You have complete control over your data:
- You can clear your recent delivery history at any time by clicking the **"limpar"** (Clear) button inside the extension popup.
- Uninstalling the extension automatically removes all locally stored configuration and history from your browser.

---

## 5. Changes to This Privacy Policy

If any changes are made to how Tab Tunnel functions or handles data in future updates, this policy will be revised accordingly with an updated date.

---

## 6. Contact & Support

If you have questions or concerns about this privacy policy, please open an issue on the project repository:
- **GitHub Issues:** [https://github.com/marcoslobo/tab-tunnel/issues](https://github.com/marcoslobo/tab-tunnel/issues)
