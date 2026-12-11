// Proxy profil Mini World untuk Netlify Function.
// Dipanggil halaman lewat /api/profile?uid=...

const API = "https://checkprofile.xeon-eb0.workers.dev/";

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

export default async function handler(request) {
  if (request.method !== "GET") {
    return json({ error: "Pakai GET." }, 405);
  }

  const uid = normalizeUid(new URL(request.url).searchParams.get("uid"));

  if (!uid) {
    return json({ error: "UID-nya engga valid." }, 400);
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

    return new Response(body, {
      status: upstream.status,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch {
    return json({ error: "Lagi engga bisa nyambung ke Mini World." }, 502);
  }
}

export const config = {
  path: "/api/profile",
};
