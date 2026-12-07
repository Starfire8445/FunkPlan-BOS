// Ausschließlich für den automatisierten Test eines GitHub-Pages-Projektpfads.
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "../dist");
const mime = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".html": "text/html",
  ".txt": "text/plain",
};
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (!url.pathname.startsWith("/funkplan-bos/")) {
        res.writeHead(404);
        res.end();
        return;
      }
      const relative =
        decodeURIComponent(url.pathname.slice("/funkplan-bos/".length)) ||
        "index.html";
      const file = path.resolve(root, relative);
      if (!file.startsWith(root + path.sep)) {
        res.writeHead(403);
        res.end();
        return;
      }
      const body = await fs.readFile(file);
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  })
  .listen(4174, "127.0.0.1", () =>
    console.log("Subpath test: http://127.0.0.1:4174/funkplan-bos/"),
  );
