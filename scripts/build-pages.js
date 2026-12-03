"use strict";

const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const publicRoot = path.join(projectRoot, "public");
const outputRoot = path.join(projectRoot, "pages-dist");

function getApiOrigin(value) {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error("KING_ISRAR_API_BASE_URL must be set to the backend HTTPS origin.");
    }

    let parsed;
    try {
        parsed = new URL(value.trim());
    } catch {
        throw new Error("KING_ISRAR_API_BASE_URL must be a valid HTTPS origin.");
    }

    if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
            parsed.pathname !== "/" || parsed.search || parsed.hash) {
        throw new Error("KING_ISRAR_API_BASE_URL must be an HTTPS origin without credentials, path, query, or fragment.");
    }

    const hostname = parsed.hostname.toLowerCase();
    const reservedPlaceholder = hostname === "example.com" || hostname.endsWith(".example.com") ||
        hostname === "example.org" || hostname.endsWith(".example.org") ||
        hostname === "example.net" || hostname.endsWith(".example.net") ||
        hostname.endsWith(".example") || hostname.endsWith(".invalid") ||
        hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".test") ||
        hostname.endsWith(".trycloudflare.com");
    if (reservedPlaceholder) {
        throw new Error("KING_ISRAR_API_BASE_URL must use a stable real backend hostname, not a placeholder, local host, or Quick Tunnel.");
    }
    return parsed.origin;
}

const apiOrigin = getApiOrigin(process.env.KING_ISRAR_API_BASE_URL);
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
const assignment = /window\.KING_ISRAR_API_BASE_URL\s*=\s*"";/;
if (!assignment.test(configSource)) {
    throw new Error("public/api-config.js is missing its expected safe API origin setting.");
}
fs.writeFileSync(path.join(outputRoot, "api-config.js"), configSource.replace(assignment,
    `window.KING_ISRAR_API_BASE_URL = ${JSON.stringify(apiOrigin)};`));

fs.writeFileSync(path.join(outputRoot, "_headers"), [
    "/*",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  X-Frame-Options: DENY",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
    ""
].join("\n"));
fs.writeFileSync(path.join(outputRoot, "_redirects"), "/bot /bot/ 301\n");

console.log("Built Cloudflare Pages static frontend from the reviewed asset allowlist.");
