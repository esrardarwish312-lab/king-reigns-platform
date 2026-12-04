"use strict";

const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const publicRoot = path.join(projectRoot, "public");
const outputRoot = path.join(projectRoot, "pages-dist");

if (fs.existsSync(outputRoot)) {
    throw new Error("pages-dist already exists. Preserve or move this generated artifact before rebuilding.");
}

// Intentionally copy only these reviewed browser assets. Never recursively copy public/.
for (const relativePath of ["index.html", "api-config.js", "bot/index.html"]) {
    const sourcePath = path.join(publicRoot, relativePath);
    if (!fs.statSync(sourcePath).isFile()) {
        throw new Error(`Required frontend asset is missing: ${relativePath}`);
    }
}

fs.mkdirSync(path.join(outputRoot, "bot"), { recursive: true });
fs.copyFileSync(path.join(publicRoot, "index.html"), path.join(outputRoot, "index.html"));
fs.copyFileSync(path.join(publicRoot, "bot/index.html"), path.join(outputRoot, "bot/index.html"));

const configSource = fs.readFileSync(path.join(publicRoot, "api-config.js"), "utf8");
if (!/window\.KING_ISRAR_API_BASE_URL\s*=\s*"";/.test(configSource)) {
    throw new Error("public/api-config.js is missing its expected safe API origin setting.");
}
// Keep the deployed frontend fully static and backend-independent.
fs.writeFileSync(path.join(outputRoot, "api-config.js"), configSource);

fs.writeFileSync(path.join(outputRoot, "_headers"), [
    "/*",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  X-Frame-Options: DENY",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
    ""
].join("\n"));
fs.writeFileSync(path.join(outputRoot, "_redirects"), "/bot /bot/ 301\n");

console.log("Built backend-independent Cloudflare Pages frontend from the reviewed asset allowlist.");
