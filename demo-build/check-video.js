#!/usr/bin/env node
/* ============================================================================
   Pulls still frames out of the tour clip so it can be reviewed by eye.

       node demo-build/check-video.js            every 6 seconds
       node demo-build/check-video.js --every 2

   The build's leak scan reads text. A clip is a picture of a screen: a host, a
   project name, an access key or a card number shown in it passes the scan
   untouched. This is the only way to check one - look at it.
   ========================================================================== */
"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const VIDEO = path.join(ROOT, "demo", "media", "demo-api-console.mp4");
const args = process.argv.slice(2);
const everyAt = args.indexOf("--every");
const EVERY = everyAt !== -1 ? Number(args[everyAt + 1]) : 6;
const OUT = path.join(os.tmpdir(), "kona-demo-frames");

if (!fs.existsSync(VIDEO)) {
  console.error("No clip at " + VIDEO + "\nBuild it first:  npm run build:demo");
  process.exit(1);
}

/* ffmpeg is not a dependency of this project; it is only needed for this check */
function findFfmpeg() {
  const probe = spawnSync("ffmpeg", ["-version"], { stdio: "ignore", shell: true });
  if (probe.status === 0) return "ffmpeg";
  const winget = path.join(os.homedir(), "AppData", "Local", "Microsoft", "WinGet", "Links", "ffmpeg.exe");
  return fs.existsSync(winget) ? winget : null;
}

const ffmpeg = findFfmpeg();
if (!ffmpeg) {
  console.error("ffmpeg is not installed, so the frames cannot be pulled out here.\n"
    + "Either install it (winget install Gyan.FFmpeg), or just open the clip and watch it:\n  "
    + VIDEO);
  process.exit(1);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const result = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-i", VIDEO,
  "-vf", "fps=1/" + EVERY + ",scale=1280:-1", "-q:v", "4",
  path.join(OUT, "frame-%03d.jpg")], { stdio: "inherit" });

if (result.status !== 0) {
  console.error("ffmpeg could not read the clip.");
  process.exit(1);
}

const frames = fs.readdirSync(OUT).filter((name) => name.endsWith(".jpg"));
console.log("\n" + frames.length + " frame(s), one every " + EVERY + "s:");
console.log("  " + OUT);
console.log("\nLook for: a private host, an ASP id, an access key, a portal project name,");
console.log("a real card number, a real userId, a personal name or e-mail address.");
console.log("None of those may be in a clip that is going to be deployed publicly.");
