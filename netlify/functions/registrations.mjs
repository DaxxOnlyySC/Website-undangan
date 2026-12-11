// Daftar peserta konser. Datanya dibaca dari Netlify Blobs.

import { getStore } from "@netlify/blobs";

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

function cleanStoredEntry(value) {
  if (!value || typeof value !== "object") return null;

  const uid = String(value.uid ?? "").trim();
  if (!/^\d{5,12}$/.test(uid)) return null;

  const registeredAt = new Date(value.registeredAt);
  if (Number.isNaN(registeredAt.getTime())) return null;

  const checkedAt = new Date(value.checkedAt || value.registeredAt);

  return {
    uid,
    uin: String(value.uin ?? "").replace(/\D/g, "").slice(0, 12),
    nick: String(value.nick || "Pemain Mini World").slice(0, 48),
    country: /^[A-Z]{2}$/.test(String(value.country || "").toUpperCase())
      ? String(value.country).toUpperCase()
      : "",
    registeredAt: registeredAt.toISOString(),
    checkedAt: Number.isNaN(checkedAt.getTime())
      ? registeredAt.toISOString()
      : checkedAt.toISOString(),
  };
}

export default async function handler(request) {
  if (request.method !== "GET") {
    return json({ error: "Pakai GET." }, 405);
  }

  try {
    const store = getStore({ name: STORE_NAME, consistency: "strong" });
    const stored = await store.get(STORE_KEY, { type: "json" });
    const entries = (Array.isArray(stored) ? stored : [])
      .map(cleanStoredEntry)
      .filter(Boolean)
      .sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));

    return json({
      ok: true,
      total: entries.length,
      entries,
    });
  } catch {
    return json(
      { error: "Daftar pendaftar lagi engga bisa dibaca. Coba lagi." },
      500
    );
  }
}

export const config = {
  path: "/api/registrations",
};
