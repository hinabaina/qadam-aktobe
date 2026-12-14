// Local preview of the static export with gzip, like GitHub Pages serves it.
// Usage: npm run build && npm run preview  →  http://127.0.0.1:4010
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const root = join(import.meta.dirname, "..", "out");
const port = Number(process.env.PORT ?? 4010);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".txt": "text/plain; charset=utf-8",
};

async function file(path) {
  const full = normalize(join(root, decodeURIComponent(path)));
  if (!full.startsWith(root)) return null;
  try {
    const s = await stat(full);
    return s.isDirectory() ? file(join(path, "index.html")) : { full, body: await readFile(full) };
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let f = await file(url.pathname);
  let code = 200;
  if (!f) {
    f = await file("/404.html");
    code = 404;
  }
  const type = types[extname(f.full)] ?? "application/octet-stream";
  const zip = /gzip/.test(req.headers["accept-encoding"] ?? "") && !type.startsWith("font/");
  const body = zip ? gzipSync(f.body) : f.body;
  res.writeHead(code, { "content-type": type, ...(zip ? { "content-encoding": "gzip" } : {}) });
  res.end(body);
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
