#!/usr/bin/env node
/* ============================================================================
   A plain static server for demo/ - the same thing Vercel does, locally.

       node demo-build/serve.js            ->  http://127.0.0.1:3000
       node demo-build/serve.js --port 4000

   Stdlib only, so it works offline. It serves files and nothing else: there is
   no /api/ here and there does not need to be, because the demo answers every
   one of those inside the page.
   ========================================================================== */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "demo");
const args = process.argv.slice(2);
const portAt = args.indexOf("--port");
const PORT = portAt !== -1 ? Number(args[portAt + 1]) : 3000;
const HOST = "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".ico": "image/x-icon"
};

if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error("No demo/ to serve yet. Build it first:  npm run build:demo");
  process.exit(1);
}

const server = http.createServer((request, response) => {
  let relative;
  try {
    relative = decodeURIComponent(request.url.split("?")[0]);
  } catch (error) {
    response.writeHead(400, { "Content-Type": "text/plain" });
    response.end("bad request");
    return;
  }
  /* the sign-in page is the way in, as vercel.json also says */
  if (relative === "/" || relative === "") relative = "/login.html";
  /* clean URLs, the way Vercel serves them */
  if (!path.extname(relative) && fs.existsSync(path.join(ROOT, relative + ".html"))) {
    relative += ".html";
  }

  const file = path.resolve(path.join(ROOT, relative));
  /* never serve anything outside demo/ */
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    response.writeHead(403, { "Content-Type": "text/plain" });
    response.end("forbidden");
    return;
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    console.log("  404  " + relative);
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("not found: " + relative);
    return;
  }

  const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
  const size = fs.statSync(file).size;

  /* A browser does not download a video and then play it: it asks for byte
     ranges, and asks again for wherever the scrubber is dragged to. Answering
     every request with the whole file leaves seeking broken, because that needs
     a 206 with a Content-Range. Vercel's CDN does this for static files; so
     does this, which is what makes the tour behave the same way locally. */
  const isMedia = type.startsWith("video/") || type.startsWith("audio/");
  const range = isMedia ? (request.headers.range || "").trim() : "";
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);

  if (match && (match[1] !== "" || match[2] !== "")) {
    let start, end = size - 1;
    if (match[1] === "") {
      start = Math.max(0, size - Number(match[2]));          /* bytes=-500 */
    } else {
      start = Number(match[1]);
      if (match[2] !== "") end = Math.min(Number(match[2]), size - 1);
    }
    if (start > end || start >= size) {
      response.writeHead(416, { "Content-Range": "bytes */" + size });
      response.end();
      return;
    }
    response.writeHead(206, {
      "Content-Type": type,
      "Content-Length": end - start + 1,
      "Content-Range": "bytes " + start + "-" + end + "/" + size,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=86400",
      "X-Demo-Mock": "true"
    });
    fs.createReadStream(file, { start: start, end: end })
      .on("error", () => response.destroy())
      .pipe(response);
    return;
  }

  if (isMedia) {
    response.writeHead(200, {
      "Content-Type": type,
      "Content-Length": size,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=86400",
      "X-Demo-Mock": "true"
    });
    fs.createReadStream(file).on("error", () => response.destroy()).pipe(response);
    return;
  }

  const body = fs.readFileSync(file);
  response.writeHead(200, {
    "Content-Type": type,
    "Content-Length": body.length,
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "X-Demo-Mock": "true"
  });
  response.end(body);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error("Port " + PORT + " is already in use. Try:  node demo-build/serve.js --port "
      + (PORT + 1));
    process.exit(1);
  }
  throw error;
});

server.listen(PORT, HOST, () => {
  console.log("KONA WebView console - DEMO");
  console.log("  serving : " + ROOT);
  console.log("  open    : http://" + HOST + ":" + PORT + "/login.html");
  console.log("  sign in : demo / demo  (or anything)");
  console.log("  Ctrl+C to stop.");
});
