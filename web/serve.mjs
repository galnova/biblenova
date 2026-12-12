// Local test server for the web app. No packages needed.
//   node web/serve.mjs              opens http://localhost:8080 in your browser
//   node web/serve.mjs --no-open    same, without opening the browser
// Also prints an address to open on a phone on the same Wi-Fi.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, normalize, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { networkInterfaces } from "node:os";
import { spawn } from "node:child_process";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

const server = createServer(async (req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch {
    path = "/index.html"; // a malformed address: let the app show "Page not found"
  }
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT + sep) || file.includes(`${sep}tools${sep}`)) {
    res.writeHead(403).end();
    return;
  }
  try {
    // App pages like /john/3 have no file: serve the app and let it route.
    const body = await readFile(extname(file) ? file : join(ROOT, "index.html"));
    // no-cache: the browser checks for a newer file on every load.
    const type = TYPES[extname(file) || ".html"] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
});

// Start on PORT; if it's taken (for example, the server is already running), try the next one.
function start(port, triesLeft = 10) {
  server.once("error", (err) => {
    if (err.code === "EADDRINUSE" && triesLeft > 0) {
      console.log(`Port ${port} is busy, trying ${port + 1}…`);
      start(port + 1, triesLeft - 1);
    } else {
      console.error(err.message);
      process.exit(1);
    }
  });
  server.listen(port, () => {
    const url = `http://localhost:${port}`;
    console.log(`\nBibleNova running at ${url}`);
    for (const nets of Object.values(networkInterfaces()))
      for (const n of nets ?? [])
        if (n.family === "IPv4" && !n.internal) console.log(`On a phone (same Wi-Fi): http://${n.address}:${port}`);
    console.log("Press Ctrl+C to stop.\n");
    if (!process.argv.includes("--no-open")) openBrowser(url);
  });
}

function openBrowser(url) {
  const cmd =
    process.platform === "win32" ? ["cmd", ["/c", "start", "", url]]
    : process.platform === "darwin" ? ["open", [url]]
    : ["xdg-open", [url]];
  spawn(cmd[0], cmd[1], { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

start(PORT);
