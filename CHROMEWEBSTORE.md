# Chrome Web Store Listing — Tab Tunnel

> Last Updated: 2026-08-27

---

## Store Listing (English — Global Developer Visibility)

**Extension Name** [REQUIRED]
```
Tab Tunnel
```
*(Max 75 characters — 10 characters used)*

**Short Description** [REQUIRED]
```
Forward webhooks from Request Catcher directly to localhost with instant, faithful HTTP method, header, and body replay.
```
*(Max 132 characters — 119 characters used)*

**Detailed Description** [REQUIRED]
```
Tab Tunnel turns any open tab on Request Catcher into a seamless local webhook tunnel for your development workflow — no ngrok, no port forwarding, and no third-party reverse tunnel daemons required.

While your Request Catcher tab remains open, incoming webhooks received on your subdomain are captured in real time and faithfully replayed (preserving HTTP method, path, headers, and request body) directly to your local development server (e.g., http://localhost:3000).

KEY FEATURES
• Faithful HTTP Replay: Replays exact HTTP methods (POST, GET, PUT, PATCH, DELETE, etc.), paths, headers, and payload bodies.
• Zero External Dependencies: Runs entirely within your browser — no accounts, CLI daemons, or tunneling subscription limits.
• Live Activity Monitor: Built-in popup display showing HTTP response status, millisecond latency, headers, and payload previews.
• Integrated Test Trigger: Send sample HTTP POST requests directly from the popup to verify your local endpoint instantly.
• Instant Toggle: Enable or disable forwarding at any time with a single click.

HOW TO USE
1. Open your subdomain on Request Catcher (e.g., https://my-service.requestcatcher.com).
2. Click the Tab Tunnel icon in Chrome and set your local target URL (e.g., http://localhost:3000).
3. Keep the forwarding toggle enabled.
4. Point your webhook provider (Stripe, GitHub, Shopify, Discord, Slack, etc.) to your Request Catcher URL.
5. All incoming webhooks will be delivered straight to your local application!

PRIVACY & SECURITY
Tab Tunnel does not collect, track, or transmit your data to any remote servers. Webhook traffic is relayed strictly between Request Catcher and your configured local server (localhost / 127.0.0.1). User preferences and recent logs reside exclusively in your browser's local storage.

PERMISSIONS
• storage: Used to save your target localhost URL and recent delivery history locally.
• http://localhost/* and http://127.0.0.1/*: Host permissions required to deliver webhooks to your local machine.
• https://*.requestcatcher.com/*: Content script matching pattern to listen to incoming webhook socket events.

SUPPORT & OPEN SOURCE
Tab Tunnel is open source. If you have questions, feedback, or need help, check out the project repository on GitHub.
```

**Category** [REQUIRED]
```
Developer Tools
```

**Single Purpose** [REQUIRED]
```
Forward HTTP webhook requests received in an open Request Catcher tab directly to a local development server on localhost.
```

**Primary Language** [REQUIRED]
```
English
```

---

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon128.png` / `store-assets/store-icon-128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-1.png` |
| Screenshot 2 [RECOMMENDED] | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-2.png` |
| Small Promo Tile [RECOMMENDED] | 440×280 PNG | ✅ Ready | `store-assets/promo-small.png` |
| Marquee Promo Tile | 1400×560 PNG | ✅ Ready | `store-assets/promo-marquee.png` |

### Screenshot Recommendations
- **Screenshot 1 (Main):** Split view or browser view showing a Request Catcher tab on the left and the Tab Tunnel popup on the right displaying successful deliveries to `http://localhost:3000` with `200 OK` and low latency.
- **Screenshot 2 (Request Inspector):** The popup with an expanded delivery item showing parsed HTTP Headers and the JSON Body.

---

## Permissions Justification (For CWS Review Team)

> **For fast approval:** Copy and paste these exact justifications into the Developer Dashboard permission fields.

| Permission | Type | Justification (English) |
|---|---|---|
| `storage` | permissions | Used exclusively to persist user settings locally (target localhost URL, toggle state) and temporary delivery logs shown in the popup UI. |
| `http://localhost/*`<br>`http://127.0.0.1/*` | host_permissions | Required by the background service worker to replay captured HTTP webhook requests (method, path, headers, and body) directly to the user's local development server. |
| `https://*.requestcatcher.com/*` | content_scripts (match pattern) | Required to observe incoming webhook events streamed via WebSocket on the user's open Request Catcher tab, forwarding them to the service worker for local replay. |

---

## Privacy & Data Use (CWS Declarations)

**Does the extension collect user data?**
> **No** (The extension does not collect or transmit personal or browsing data to any external servers).

| Dashboard Question | Answer |
|---|---|
| Personally identifiable information | **No** |
| Health information | **No** |
| Financial and payment information | **No** |
| Authentication information | **No** |
| Personal communications | **No** |
| Location | **No** |
| Web history | **No** |
| User activity | **No** |
| Website content | **No** |

### Data Use Certification
- [x] The developer certifies that data is NOT sold to third parties.
- [x] The developer certifies that data is NOT used for purposes unrelated to the extension's core functionality.
- [x] The developer certifies that data is NOT used for creditworthiness or lending purposes.

---

## Privacy Policy

**Privacy Policy URL**:
```
https://github.com/<your-username>/tab-tunnel/blob/main/PRIVACY.md
```
*(Or GitHub Pages / Gist link hosting the `PRIVACY.md` file)*

---

## Distribution

- **Visibility**: Public
- **Regions**: All regions
- **Pricing**: Free

---

## Developer Info

- **Publisher Name**: [Your Name or Org]
- **Contact Email**: [Your Contact Email]
- **Support URL / Email**: `https://github.com/<your-username>/tab-tunnel/issues`

---

## Version History

| Version | Date | Changes | Status |
|---|---|---|---|
| 0.1.0 | 2026-08-27 | Initial release: WebSocket interception on Request Catcher, local HTTP replay, popup UI with delivery log and test trigger. | Ready for Submission |
