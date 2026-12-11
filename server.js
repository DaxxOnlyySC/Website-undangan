// Static server for the invitation + same-origin API for the Mini World
// profile lookup and concert registration. The profile API does not send
// CORS headers, so the browser cannot call it cross-origin directly.

import http from "node:http";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8765;
const HOST = process.env.HOST || "127.0.0.1";
const API = "https://checkprofile.xeon-eb0.workers.dev/";
const DATA_DIR = path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "registrations.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const registry = new Map();
let writeQueue = Promise.resolve();

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body),
  });
  res.end(body);
}

function normalizeUid(value) {
  const uid = String(value ?? "").trim();
  return /^\d{5,12}$/.test(uid) ? uid : "";
}

function cleanNick(value) {
  return String(value ?? "")
    .replace(/#[0-9A-Za-z]{1,5}/g, "")
    .replace(/#/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 48);
}

function cleanCountry(value) {
  const code = String(value ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : "";
}

function cleanStoredEntry(value) {
  if (!value || typeof value !== "object") return null;

  const uid = normalizeUid(value.uid);
  if (!uid) return null;

  const registeredAt = new Date(value.registeredAt);
  if (Number.isNaN(registeredAt.getTime())) return null;

  const checkedAt = new Date(value.checkedAt || value.registeredAt);

  return {
    uid,
    uin: String(value.uin ?? "").replace(/\D/g, "").slice(0, 12),
    nick: cleanNick(value.nick) || "Pemain Mini World",
    country: cleanCountry(value.country),
    registeredAt: registeredAt.toISOString(),
    checkedAt: Number.isNaN(checkedAt.getTime())
      ? registeredAt.toISOString()
      : checkedAt.toISOString(),
  };
}

async function loadRegistry() {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) throw new Error("format data bukan array");

    for (const value of list) {
      const entry = cleanStoredEntry(value);
      if (entry) registry.set(entry.uid, entry);
    }

    console.log(`Data pendaftar: ${registry.size} UID`);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error(`Gagal membaca data pendaftar: ${error.message}`);
    }
  }
}

function persistRegistry() {
  const snapshot = JSON.stringify([...registry.values()], null, 2);

  writeQueue = writeQueue
    .then(async () => {
      await mkdir(DATA_DIR, { recursive: true });
      const tempFile = `${DATA_FILE}.tmp`;
      await writeFile(tempFile, snapshot, "utf8");
      await rename(tempFile, DATA_FILE);
    })
    .catch((error) => {
      console.error(`Gagal menyimpan data pendaftar: ${error.message}`);
    });

  return writeQueue;
}

function readJson(req, limit = 4096) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;

      if (size > limit) {
        const error = new Error("Body terlalu besar");
        error.status = 413;
        reject(error);
        req.destroy();
        return;
      }

      chunks.push(chunk);
    });

    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(JSON.parse(raw || "{}"));
      } catch {
        const error = new Error("JSON tidak valid");
        error.status = 400;
        reject(error);
      }
    });

    req.on("error", reject);
  });
}

async function fetchProfile(uid) {
  const upstream = await fetch(`${API}?uid=${uid}`, {
    headers: {
      accept: "application/json",
      "user-agent": "mini-world-invite/1.0",
    },
    signal: AbortSignal.timeout(12000),
  });

  let payload = null;
  try {
    payload = await upstream.json();
  } catch {
    payload = null;
  }

  if (!upstream.ok || !payload || payload.code !== 0 || !payload.data) {
    const error = new Error("UID tidak ditemukan");
    error.status = 404;
    throw error;
  }

  const data = payload.data;
  return {
    uin: String(data.uin ?? "").replace(/\D/g, "").slice(0, 12),
    nick: cleanNick(data.nick) || "Pemain Mini World",
    country: cleanCountry(data.country),
  };
}

async function handleProfile(url, res) {
  const uid = normalizeUid(url.searchParams.get("uid"));

  if (!uid) {
    sendJson(res, 400, { error: "uid tidak valid" });
    return;
  }

  try {
    const upstream = await fetch(`${API}?uid=${uid}`, {
      headers: {
        accept: "application/json",
        "user-agent": "mini-world-invite/1.0",
      },
      signal: AbortSignal.timeout(12000),
    });
    const body = await upstream.text();

    res.writeHead(upstream.status, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "content-length": Buffer.byteLength(body),
    });
    res.end(body);
  } catch (error) {
    sendJson(res, 502, {
      error: "Gagal menghubungi API profil.",
      detail: error.message,
    });
  }
}

async function handleRegister(req, res) {
  let body;

  try {
    body = await readJson(req);
  } catch (error) {
    sendJson(res, error.status || 400, { error: error.message });
    return;
  }

  const uid = normalizeUid(body.uid);

  if (!uid) {
    sendJson(res, 400, { error: "UID-nya isinya angka aja, 5 sampai 12 digit." });
    return;
  }

  let profile;

  try {
    profile = await fetchProfile(uid);
  } catch (error) {
    sendJson(res, error.status === 404 ? 404 : 502, {
      error:
        error.status === 404
          ? "UID itu engga ketemu. Cek lagi angka UID-nya."
          : "Lagi engga bisa ngecek UID. Coba lagi sebentar.",
    });
    return;
  }

  const existing =
    registry.get(uid) ||
    (profile.uin
      ? [...registry.values()].find((item) => item.uin === profile.uin)
      : null);

  const finalUid = existing ? existing.uid : uid;
  const now = new Date().toISOString();
  const entry = {
    uid: finalUid,
    uin: profile.uin,
    nick: profile.nick,
    country: profile.country,
    registeredAt: existing?.registeredAt || now,
    checkedAt: now,
  };

  registry.set(finalUid, entry);
  await persistRegistry();

  sendJson(res, 200, {
    ok: true,
    duplicate: Boolean(existing),
    total: registry.size,
    entry,
  });
}

function handleRegistrations(res) {
  const entries = [...registry.values()].sort((a, b) =>
    a.registeredAt.localeCompare(b.registeredAt)
  );

  sendJson(res, 200, {
    ok: true,
    total: entries.length,
    entries,
  });
}

async function handleStatic(url, req, res) {
  let pathname;

  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    res.end("Bad request");
    return;
  }

  if (pathname === "/") pathname = "/index.html";

  const filePath = path.resolve(path.join(ROOT, pathname));
  const rootPrefix = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;

  if (!filePath.startsWith(rootPrefix)) {
    res.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  const relativePath = path.relative(ROOT, filePath).toLowerCase();

  if (
    relativePath === "data" ||
    relativePath.startsWith("data" + path.sep)
  ) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  try {
    const info = await stat(filePath);
    const finalPath = info.isDirectory()
      ? path.join(filePath, "index.html")
      : filePath;
    const body = await readFile(finalPath);

    res.writeHead(200, {
      "content-type":
        MIME[path.extname(finalPath).toLowerCase()] ||
        "application/octet-stream",
      "cache-control": "no-cache",
      "content-length": body.length,
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || HOST}`);

  if (url.pathname === "/api/profile") {
    await handleProfile(url, res);
    return;
  }

  if (url.pathname === "/api/register") {
    if (req.method !== "POST") {
      sendJson(res, 405, { error: "Pakai POST." });
      return;
    }

    await handleRegister(req, res);
    return;
  }

  if (url.pathname === "/api/registrations") {
    if (req.method !== "GET") {
      sendJson(res, 405, { error: "Pakai GET." });
      return;
    }

    handleRegistrations(res);
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    res.end("Method not allowed");
    return;
  }

  await handleStatic(url, req, res);
});

async function start() {
  await loadRegistry();

  server.listen(PORT, HOST, () => {
    console.log(`Undangan jalan di http://${HOST}:${PORT}/`);
    console.log(`Proxy profil   : http://${HOST}:${PORT}/api/profile?uid=320454366`);
    console.log(`Pendaftaran    : http://${HOST}:${PORT}/api/registrations`);
  });
}

start();
