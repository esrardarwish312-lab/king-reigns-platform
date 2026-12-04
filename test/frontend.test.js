"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");

test("dashboard exposes real pairing, status, activity, command, and device controls", () => {
    for (const marker of [
        'id="pairForm"', 'id="codeValue"', 'id="customCode"',
        '"/api/pair/status"', '"/api/activity"', '"/api/status"',
        'navigator.getBattery', 'id="commandFilters"', 'id="themeToggle"'
    ]) assert.ok(html.includes(marker), "missing dashboard capability: " + marker);
});

test("dashboard lists only the implemented Baileys commands and has no fake server selector", () => {
    for (const command of ['name:".menu"', 'name:".help"', 'name:".ping"', 'name:".time"', 'name:".date"']) {
        assert.ok(html.includes(command), "missing supported command " + command);
    }
    assert.equal(html.includes("Server 1"), false);
    assert.equal(html.includes("userLimit"), false);
});

test("activity rendering uses text nodes and includes responsive theme support", () => {
    assert.ok(html.includes("label.textContent = String(event.event"));
    assert.ok(html.includes("@media(max-width:760px)"));
    assert.ok(html.includes("data-theme=dark"));
    assert.equal(html.includes("innerHTML"), false);
});


test("pairing status keeps polling active sessions and clears it after logout", () => {
    assert.ok(html.includes("data.hasSession === true"));
    assert.ok(html.includes("setInterval(refreshPairStatus, 10000)"));
    assert.ok(html.includes("if (error.status === 401)"));
    assert.ok(html.includes("statusTimer = null"));
});


test("opening screen uses the requested ZINRAR CYBER heading and subtitle", () => {
    assert.ok(html.includes("id=\"brandTitle\">ZINRAR CYBER</h1>"));
    assert.ok(html.includes('<p class="brand-caption">i ❤️ u 4 ever Z</p>'));
    assert.ok(html.includes("class=\"brand-hero\" aria-labelledby=\"brandTitle\""));
    assert.ok(html.includes("<title>KING ISRAR REIGNS CYBERY</title>"));
    assert.ok(html.includes('name="application-name" content="KING ISRAR REIGNS CYBERY"'));
    assert.ok(html.includes('property="og:title" content="KING ISRAR REIGNS CYBERY"'));
    assert.ok(html.includes("font-size:clamp(34px,7.5vw,104px)"));
    assert.ok(html.includes("@media(max-width:760px){.brand-hero"));
    assert.ok(html.includes("@media(prefers-reduced-motion:reduce){.brand-hero-content"));
    assert.ok(html.includes("@keyframes brand-orbit"));
    assert.ok(html.includes("aria-label=\"KING ISRAR REIGNS CYBERY home\""));
    assert.ok(html.includes("<footer class=\"footer\">KING ISRAR REIGNS CYBERY"));
    assert.doesNotMatch(html, /id="brandTitle">KING ISRAR/);
});

test("main dashboard exposes only phone-number pairing-code UI", () => {
    assert.doesNotMatch(html, /QR|qrImage|qrMode|qr-image/);
    assert.ok(html.includes('mode: "code"'));
    assert.ok(html.includes('data.mode === "code"'));
    assert.ok(html.includes("Link with phone number"));
});

test("frontend API client uses credentialed configurable HTTPS API origins", () => {
    const config = fs.readFileSync(path.join(__dirname, "..", "public", "api-config.js"), "utf8");
    assert.ok(html.includes('<script src="/api-config.js"></script>'));
    assert.ok(botHtml.includes('<script src="/api-config.js"></script>'));
    assert.ok(html.includes('credentials: "include"'));
    assert.ok(botHtml.includes('credentials:"include"'));
    assert.ok(config.includes("window.KING_ISRAR_API_BASE_URL = \"\""));
    assert.ok(config.includes('backend.protocol !== "https:"'));
    assert.ok(config.includes('path.startsWith("/api/")'));
});

test("Vercel frontend root is static-only and excludes local backups", () => {
    const vercelRoot = path.join(__dirname, "..", "public");
    const config = JSON.parse(fs.readFileSync(path.join(vercelRoot, "vercel.json"), "utf8"));
    const ignored = fs.readFileSync(path.join(vercelRoot, ".vercelignore"), "utf8");
    assert.equal(config.framework, null);
    assert.equal(config.outputDirectory, ".");
    assert.equal(Object.hasOwn(config, "functions"), false);
    assert.match(ignored, /\*\.backup\*/);
    assert.equal(fs.existsSync(path.join(vercelRoot, "server.js")), false);
    assert.equal(fs.existsSync(path.join(vercelRoot, "data")), false);
    assert.equal(fs.existsSync(path.join(vercelRoot, "private")), false);
});


test("monochrome theme uses neutral colors and retains its theme control", () => {
    assert.ok(html.includes('<html lang="en" data-theme="dark">'));
    assert.ok(html.includes("--page:#050505"));
    assert.ok(html.includes("--surface:#101010"));
    assert.ok(html.includes("--surface2:#181818"));
    assert.ok(html.includes('setTheme(savedTheme === "light" ? "light" : "dark")'));
    assert.ok(html.includes('id="themeToggle"'));
    assert.ok(html.includes("button:focus-visible"));
    assert.ok(html.includes("king-cybery-theme-luxury"));
    assert.ok(html.includes("data-theme=light"));
    const hexColors = [...html.matchAll(/#([0-9a-f]{3,8})\b/gi)].map(match => match[1]);
    for (const token of hexColors) {
        const rgb = token.length === 3 || token.length === 4 ? [...token.slice(0, 3)] : [token.slice(0, 2), token.slice(2, 4), token.slice(4, 6)];
        assert.ok([3, 4, 6, 8].includes(token.length), "invalid CSS color length: #" + token);
        assert.equal(rgb[0].toLowerCase(), rgb[1].toLowerCase(), "non-monochrome color: #" + token);
        assert.equal(rgb[1].toLowerCase(), rgb[2].toLowerCase(), "non-monochrome color: #" + token);
    }
});


test("responsive visual polish uses a smaller mobile hero, system font, and nav-safe padding", () => {
    assert.ok(html.includes('font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'));
    assert.ok(html.includes("min-height:clamp(245px,36vh,310px)"));
    assert.ok(html.includes("padding-bottom:calc(128px + env(safe-area-inset-bottom))"));
    assert.ok(html.includes('font-weight:800;line-height:.95;letter-spacing:-.035em'));
    assert.ok(html.includes(".brand-kicker{margin-bottom:14px}.brand-caption{margin-top:15px}"));
    assert.ok(html.includes(".main{margin-left:244px;max-width:1560px;padding:0 38px 52px}"));
});


test("pairing UI exposes only account session disconnect and reconnect controls", () => {
    assert.ok(html.includes('id="sessionActions"'));
    assert.ok(html.includes('id="disconnectSession"'));
    assert.ok(html.includes('id="reconnectSession"'));
    assert.ok(html.includes('api("/api/pair/" + action'));
    assert.ok(html.includes('addEventListener("click", () => runSessionAction("disconnect"))'));
    assert.ok(html.includes('addEventListener("click", () => runSessionAction("reconnect"))'));
    assert.ok(html.includes('FAILED:"Session failed'));
});


const botHtml = fs.readFileSync(path.join(__dirname, "..", "public", "bot", "index.html"), "utf8");

test("public bot portal uses only real pairing, account, status, and session APIs", () => {
    for (const endpoint of ["/api/auth/me", "/api/auth/login", "/api/auth/register", "/api/auth/logout", "/api/status", "/api/pair", "/api/pair/status"]) {
        assert.ok(botHtml.includes(endpoint), "missing backend endpoint " + endpoint);
    }
    assert.ok(botHtml.includes('api("/api/pair/"+action'));
    assert.ok(botHtml.includes('aria-label="Bot portal profile"'));
    assert.ok(botHtml.includes('id="miniMode" type="button" disabled'));
    assert.ok(botHtml.includes("No mini-bot service is configured."));
    assert.ok(botHtml.includes('data.mode === "code"'));
    assert.ok(botHtml.includes('if (healthy) {'));
    assert.ok(botHtml.includes('const body={phone,consent:true,mode:"code"};'));
    assert.doesNotMatch(botHtml, /QR|qrImage|qrMode|qr-image/);
    for (const command of ['name:".menu"', 'name:".help"', 'name:".ping"', 'name:".time"', 'name:".date"']) assert.ok(botHtml.includes(command));
    assert.equal(botHtml.includes('name:".play"'), false);
    assert.equal(botHtml.includes("innerHTML"), false);
    assert.ok(botHtml.includes("<title>KING ISRAR REIGNS CYBERY</title>"));
    assert.ok(botHtml.includes('name="application-name" content="KING ISRAR REIGNS CYBERY"'));
    assert.ok(botHtml.includes('aria-label="KING ISRAR REIGNS CYBERY home"'));
    assert.ok(botHtml.includes("<strong>KING ISRAR REIGNS CYBERY</strong>"));
    assert.doesNotMatch(botHtml, /ZINRAR CYBER|KING REIGNS/i);
    assert.ok(botHtml.includes('credentials:"include"'));
});

test("bot portal color tokens are monochrome and layout includes phone breakpoints", () => {
    const colors=[...botHtml.matchAll(/#([0-9a-f]{3,8})\b/gi)].map(match=>match[1]);
    for (const token of colors) {
        assert.ok([3,4,6,8].includes(token.length));
        const rgb=token.length <= 4 ? [...token.slice(0,3)] : [token.slice(0,2),token.slice(2,4),token.slice(4,6)];
        assert.equal(rgb[0].toLowerCase(),rgb[1].toLowerCase(),"non-monochrome portal color #"+token);
        assert.equal(rgb[1].toLowerCase(),rgb[2].toLowerCase(),"non-monochrome portal color #"+token);
    }
    assert.ok(botHtml.includes("@media(max-width:800px)"));
    assert.ok(botHtml.includes("@media(max-width:520px)"));
    assert.ok(botHtml.includes("prefers-reduced-motion"));
});
