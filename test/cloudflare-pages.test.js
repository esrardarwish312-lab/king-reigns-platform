"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const script = path.join(root, "scripts", "build-pages.js");

function runBuild(apiOrigin) {
    const env = { ...process.env };
    if (apiOrigin === undefined) delete env.KING_ISRAR_API_BASE_URL;
    else env.KING_ISRAR_API_BASE_URL = apiOrigin;
    return spawnSync(process.execPath, [script], { cwd: root, env, encoding: "utf8" });
}

test("Cloudflare Pages config targets the static project and explicit output directory", () => {
    const config = fs.readFileSync(path.join(root, "wrangler.toml"), "utf8");
    assert.match(config, /^name = "king-reigns-platform"$/m);
    assert.match(config, /^pages_build_output_dir = "\.\/pages-dist"$/m);
    const builder = fs.readFileSync(script, "utf8");
    assert.match(builder, /\["index\.html", "api-config\.js", "bot\/index\.html"\]/);
    assert.match(builder, /path\.join\(outputRoot, "_headers"\)/);
    assert.match(builder, /path\.join\(outputRoot, "_redirects"\)/);
});

test("Pages build rejects missing, insecure, and reserved placeholder backend origins", () => {
    for (const origin of [undefined, "http://api.example.com", "https://api.example.com", "https://api.example.com/v1", "https://localhost", "https://temporary.trycloudflare.com"]) {
        const result = runBuild(origin);
        assert.notEqual(result.status, 0, `builder unexpectedly accepted ${origin || "a missing origin"}`);
        assert.match(result.stderr, /KING_ISRAR_API_BASE_URL/);
    }
});
