// Pendaftaran UID konser. Data disimpan di Netlify Blobs, jadi tetap ada
// walau site di-deploy ulang.

import { getStore } from "@netlify/blobs";

const API = "https://checkprofile.xeon-eb0.workers.dev/";
const STORE_NAME = "registrations";
const STORE_KEY = "entries";

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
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

async function fetchProfile(uid) {
  const response = await fetch(`${API}?uid=${uid}`, {
    headers: {
      accept: "application/json",
      "user-agent": "mini-world-invite/1.0",
    },
    signal: AbortSignal.timeout(12000),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || payload.code !== 0 || !payload.data) {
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

function getRegistrationStore() {
  return getStore({ name: STORE_NAME, consistency: "strong" });
}

export default async function handler(request) {
  if (request.method !== "POST") {
    return json({ error: "Pakai POST." }, 405);
  }

  let body;

  try {
    const raw = await request.text();
    if (raw.length > 4096) {
      return json({ error: "Kiriman datanya kegedean." }, 413);
    }
    body = JSON.parse(raw || "{}");
  } catch {
    return json({ error: "Format datanya engga kebaca." }, 400);
  }

  const uid = normalizeUid(body?.uid);

  if (!uid) {
    return json(
      { error: "UID-nya isinya angka aja, 5 sampai 12 digit." },
      400
    );
  }

  let profile;

  try {
    profile = await fetchProfile(uid);
  } catch (error) {
    return json(
      {
        error:
          error?.status === 404
            ? "UID itu engga ketemu. Cek lagi angka UID-nya."
            : "Lagi engga bisa ngecek UID. Coba lagi sebentar.",
      },
      error?.status === 404 ? 404 : 502
    );
  }

  const store = getRegistrationStore();
  let entries;

  try {
    const stored = await store.get(STORE_KEY, { type: "json" });
    entries = Array.isArray(stored) ? stored : [];
  } catch {
    return json(
      { error: "Daftar pendaftar lagi engga bisa dibaca. Coba lagi." },
      500
    );
  }

  const existing =
    entries.find((item) => item?.uid === uid) ||
    (profile.uin
      ? entries.find((item) => item?.uin === profile.uin)
      : null);

  const finalUid = existing?.uid || uid;
  const now = new Date().toISOString();
  const entry = {
    uid: finalUid,
    uin: profile.uin,
    nick: profile.nick,
    country: profile.country,
    registeredAt: existing?.registeredAt || now,
    checkedAt: now,
  };

  const next = entries.filter(
    (item) =>
      item?.uid !== finalUid && (!profile.uin || item?.uin !== profile.uin)
  );
  next.push(entry);

  try {
    await store.setJSON(STORE_KEY, next);
  } catch {
    return json(
      { error: "Pendaftaran belum kesimpan. Coba lagi sebentar." },
      500
    );
  }

  return json({
    ok: true,
    duplicate: Boolean(existing),
    total: next.length,
    entry,
  });
}

export const config = {
  path: "/api/register",
};
