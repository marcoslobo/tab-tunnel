// Runs in the page's MAIN world at document_start, before Request Catcher's
// own client script connects. It wraps window.WebSocket so we can observe the
// messages pushed over the "/init-client" socket without disturbing the page.
(function () {
  "use strict";

  var NativeWebSocket = window.WebSocket;
  if (typeof NativeWebSocket !== "function") return;

  function isCatcherSocket(url) {
    try {
      var u = new URL(url, window.location.href);
      return u.pathname === "/init-client";
    } catch (e) {
      return /\/init-client(\?|#|$)/.test(String(url));
    }
  }

  function forward(rawData) {
    var payload;
    try {
      payload = JSON.parse(rawData);
    } catch (e) {
      return; // not a request frame we understand
    }
    window.postMessage(
      { __tabTunnel: true, type: "webhook", payload: payload },
      window.location.origin
    );
  }

  function WrappedWebSocket(url, protocols) {
    var ws =
      protocols === undefined
        ? new NativeWebSocket(url)
        : new NativeWebSocket(url, protocols);

    if (isCatcherSocket(url)) {
      ws.addEventListener("message", function (event) {
        forward(event.data);
      });
    }
    return ws;
  }

  // Preserve the public surface of the native constructor so the page keeps
  // working exactly as before.
  WrappedWebSocket.prototype = NativeWebSocket.prototype;
  WrappedWebSocket.CONNECTING = NativeWebSocket.CONNECTING;
  WrappedWebSocket.OPEN = NativeWebSocket.OPEN;
  WrappedWebSocket.CLOSING = NativeWebSocket.CLOSING;
  WrappedWebSocket.CLOSED = NativeWebSocket.CLOSED;

  try {
    Object.defineProperty(window, "WebSocket", {
      configurable: true,
      writable: true,
      value: WrappedWebSocket
    });
  } catch (e) {
    try {
      window.WebSocket = WrappedWebSocket;
    } catch (e2) {
      /* give up silently; page keeps native behaviour */
    }
  }
})();
