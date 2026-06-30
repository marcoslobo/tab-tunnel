// Runs in the isolated content-script world. It bridges the captured webhook
// (posted by inject.js from the page's MAIN world) to the background service
// worker, which is the only context with host permission to reach localhost.
(function () {
  "use strict";

  window.addEventListener("message", function (event) {
    if (event.source !== window) return;

    var data = event.data;
    if (!data || data.__tabTunnel !== true || data.type !== "webhook") return;

    try {
      chrome.runtime.sendMessage({ type: "webhook", payload: data.payload });
    } catch (e) {
      // The service worker may be momentarily unavailable; the next webhook
      // will wake it up again.
    }
  });
})();
