"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const script = path.join(root, "scripts", "build-pages.js");

function runBuild(apiOrigin, cwd = root) {
    const env = { ...process.env };
    if (apiOrigin === undefined) delete env.KING_ISRAR_API_BASE_URL;
    else env.KING_ISRAR_API_BASE_URL = apiOrigin;
    return spawnSync(process.execPath, [path.join(cwd, "scripts", "build-pages.js")], { cwd, env, encoding: "utf8" });
}

function createBuildFixture() {
    const fixture = fs.mkdtempSync(path.join(root, ".pages-build-test-"));
    fs.mkdirSync(path.join(fixture, "scripts"), { recursive: true });
    fs.mkdirSync(path.join(fixture, "public", "bot"), { recursive: true });
    fs.copyFileSync(script, path.join(fixture, "scripts", "build-pages.js"));
    for (const asset of ["index.html", "api-config.js", "bot/index.html"]) {
        fs.copyFileSync(path.join(root, "public", asset), path.join(fixture, "public", asset));
    }
    return fixture;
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

test("Pages build is backend-independent and contains only the reviewed static assets", () => {
    const fixture = createBuildFixture();
    try {
        const result = runBuild("https://temporary.trycloudflare.com", fixture);
        assert.equal(result.status, 0, result.stderr);
        const output = path.join(fixture, "pages-dist");
        const files = [];
        const list = (directory, prefix = "") => {
            for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
                const relative = path.posix.join(prefix, entry.name);
                if (entry.isDirectory()) list(path.join(directory, entry.name), relative);
                else files.push(relative);
            }
        };
        list(output);
        assert.deepEqual(files.sort(), ["_headers", "_redirects", "api-config.js", "bot/index.html", "index.html"]);
        const homepage = fs.readFileSync(path.join(output, "index.html"), "utf8");
        assert.match(homepage, /id="brandTitle">ZINRAR CYBER<\/h1>/);
        assert.match(homepage, /i ❤️ u 4 ever Z/);
        const config = fs.readFileSync(path.join(output, "api-config.js"), "utf8");
        assert.match(config, /window\.KING_ISRAR_API_BASE_URL = ""/);
        assert.doesNotMatch(config, /trycloudflare\.com/);
    } finally {
        fs.rmSync(fixture, { recursive: true, force: true });
    }
});
