import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");
const rootAssetsDir = path.join(rootDir, "assets");
const publicDir = path.join(rootDir, "public");

execSync("npx vite build", { stdio: "inherit" });

for (const file of ["favicon.ico", "iridium-interface.png", "robots.txt"]) {
  const src = path.join(publicDir, file);
  if (existsSync(src)) {
    cpSync(src, path.join(distDir, file));
    cpSync(src, path.join(rootDir, file));
  }
}

if (existsSync(rootAssetsDir)) {
  rmSync(rootAssetsDir, { recursive: true, force: true });
}
mkdirSync(rootAssetsDir, { recursive: true });

cpSync(path.join(distDir, "index.html"), path.join(rootDir, "index.html"));
cpSync(path.join(distDir, "index.html"), path.join(rootDir, "404.html"));
cpSync(path.join(distDir, "assets"), rootAssetsDir, { recursive: true });

let maxBytes = 0;
let totalBytes = 0;
for (const entry of readdirSync(rootAssetsDir)) {
  const bytes = statSync(path.join(rootAssetsDir, entry)).size;
  totalBytes += bytes;
  if (bytes > maxBytes) maxBytes = bytes;
}

console.log(
  `EdgeOne Drop static root ready: index.html + 404.html + assets/ (${(totalBytes / 1024 / 1024).toFixed(2)} MB total, max chunk ${(maxBytes / 1024 / 1024).toFixed(2)} MB)`,
);
