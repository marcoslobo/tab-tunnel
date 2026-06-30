// Tiny zero-dependency echo server for verifying Tab Tunnel locally.
//
//   node test/echo-server.js [port]      (default 3000)
//
// It prints every request it receives (method, path, headers, body) and
// replies 200 OK, so you can confirm that webhooks caught in the browser are
// being replayed faithfully to localhost.

const http = require("http");

const port = Number(process.argv[2]) || 9000;

const server = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const body = Buffer.concat(chunks).toString("utf8");
    const stamp = new Date().toISOString();
    console.log(`\n[${stamp}] ${req.method} ${req.url}`);
    for (const [k, v] of Object.entries(req.headers)) {
      console.log(`  ${k}: ${v}`);
    }
    if (body) console.log(`  --\n  ${body.replace(/\n/g, "\n  ")}`);

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, received: { method: req.method, path: req.url } }));
  });
});

server.listen(port, () => {
  console.log(`Tab Tunnel echo server listening on http://localhost:${port}`);
});
