"use strict";

// This public value is an API origin, never an API key or backend secret.
window.KING_ISRAR_API_BASE_URL = "";

window.kingIsrarApiUrl = function (path) {
    if (typeof path !== "string" || !path.startsWith("/api/")) {
        throw new Error("Only API endpoints may use the configured backend origin.");
    }

    const configured = String(window.KING_ISRAR_API_BASE_URL || "").trim();
    if (!configured) return path;

    let backend;
    try { backend = new URL(configured); }
    catch { throw new Error("The API endpoint configuration is invalid."); }

    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(backend.hostname);
    if ((backend.protocol !== "https:" && !(loopback && backend.protocol === "http:")) ||
            backend.username || backend.password || backend.pathname !== "/" || backend.search || backend.hash) {
        throw new Error("The API endpoint must be an HTTPS origin without credentials or a path.");
    }

    return new URL(path, backend.origin).toString();
};
