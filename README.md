# Undangan Konser HUT Ke-10 Mini World CREATA

Halaman undangan satu layar penuh untuk konser **“Mari, Bersukacitalah!”** — Mini World CREATA Indonesia & Malaysia. Ada pendaftaran UID dan daftar peserta yang bisa dilihat semua orang.

## Jalanin di lokal

Butuh Node.js 22 (lihat `.nvmrc`).

```powershell
npm run dev
```

Atau langsung:

```powershell
node server.js
```

Buka `http://127.0.0.1:8765/`.

Server lokal melayani file statis, proxy same-origin untuk API profil host, dan menyimpan pendaftaran di `data/registrations.json`. API profil tidak mengirim header CORS, jadi tanpa proxy popup profil bakal gagal dimuat.

Kalau cuma mau lihat halaman tanpa popup profil dan tanpa pendaftaran, file statis juga bisa dibuka langsung atau lewat:

```powershell
python -m http.server 8765
```

## Deploy ke Cloudflare Pages

Versi Cloudflare memakai `dist/` untuk file statis dan `functions/api/` untuk API. Data pendaftaran disimpan di KV, bukan di `data/registrations.json`.

### 1. Siapkan repo GitHub

Repo: `https://github.com/DaxxOnlyySC/Website-undangan`

GitHub tidak menerima spasi di nama repo, jadi namanya ditulis `Website-undangan`.

### 2. Buat KV namespace

1. Buka Cloudflare dashboard → **Storage & Databases** → **KV**.
2. Klik **Create namespace**.
3. Nama: `website-undangan-registrations`.

### 3. Buat project Pages

1. Buka **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pilih repo `Website-undangan`.
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Framework preset: `None`
6. Environment variable (kalau build image-nya masih pakai Node lama): `NODE_VERSION=22`
7. Klik **Save and Deploy**.

### 4. Bind KV

1. Buka project Pages → **Settings** → **Bindings**.
2. Klik **Add** → **KV namespace**.
3. Variable name: `REGISTRATIONS`
4. Pilih namespace `website-undangan-registrations`.
5. Simpan, lalu klik **Retry deployment** (atau push commit baru).

Setelah itu halaman bisa dibuka di `https://website-undangan.pages.dev`.

### Deploy lewat CLI (opsional)

```powershell
npx wrangler login
npm run build
npx wrangler pages deploy dist --project-name website-undangan
```

Binding KV tetap ditambahkan dari dashboard project.

## Struktur

```text
index.html                    isi undangan
style.css                     tampilan, emas gelap, responsif
script.js                     animasi, salin info, lightbox, profil host, pendaftaran
server.js                     server lokal + API profil + API pendaftaran
functions/api/profile.js      proxy profil untuk Cloudflare Pages
functions/api/register.js     pendaftaran UID untuk Cloudflare Pages
functions/api/registrations.js daftar peserta untuk Cloudflare Pages
scripts/build.mjs             nyalin file statis ke dist/ buat deploy
data/registrations.json       data lokal, dibuat otomatis, tidak ikut Git
assets/hall.jpg               background hero — foto aula dari kamu, tidak diubah
assets/map-showcase.png       map Graha Unesa dari kamu, tidak diubah
assets/poster-main.jpg        poster utama dari kamu, tidak diubah
assets/poster-rules.jpg       poster aturan dasar dari kamu, tidak diubah
```

Semua gambar dipakai apa adanya. Jangan resize, crop, atau timpa file-nya kecuali diminta.

## Bagian halaman

1. Hero — tanggal, waktu, map, host
2. Surat undangan
3. Kartu detail — tanggal 20 Desember 2026 + kartu UID **320454366**
4. Pendaftaran UID + tombol **Lihat orang yang daftar konser**
5. Rundown
6. Band members — 6 pemain dan posisinya
7. Map Graha Unesa + lightbox
8. Poster utama & aturan dasar + lightbox
9. Penutup dan tombol salin info
10. Special thanks — promotors, security & staff

## Pendaftaran konser

Pengunjung isi UID Mini World (5–12 digit). Server ngecek UID itu ke API profil, lalu menyimpan nama, kode negara, dan UID-nya.

- `POST /api/register` dengan body `{ "uid": "320454366" }`
- `GET /api/registrations` untuk daftar pendaftar
- Satu UID cuma punya satu baris. Kalau daftar ulang, data lama diperbarui dan `registeredAt` tetap.
- Daftar diurutkan dari yang paling awal daftar.
- `data/registrations.json` tidak bisa diakses lewat URL; server memblokir path `/data/`.
- Kalau server dimatikan, data tetap ada dan dibaca lagi saat server dinyalakan.

Data lokal dan data Cloudflare terpisah. Pendaftar di `127.0.0.1` tidak otomatis muncul di `pages.dev`, dan sebaliknya.

## Profil host

Klik kartu UID untuk membuka profil host. Datanya diambil dari:

```text
https://checkprofile.xeon-eb0.workers.dev/?uid=320454366
```

Yang ditampilkan: nickname, status online, jumlah teman/follower/following, negara, aktif terakhir (WIB), dan foto profil dari `data.header`.

Alurnya:

- Halaman memanggil `/api/profile?uid=320454366` (proxy di `server.js` atau `functions/api/profile.js`).
- Kalau proxy tidak ada, halaman coba panggil API langsung.
- Foto profil HTTP otomatis dialihkan lewat `images.weserv.nl` saat halaman dibuka via HTTPS, lalu fallback ke huruf awal kalau gambar tetap gagal.

## Catatan deploy

- `npm run build` cuma dipakai untuk deploy. Untuk kerja lokal, cukup `npm run dev`.
- `dist/` dan `node_modules/` tidak ikut Git.
- `data/registrations.json` tidak ikut Git supaya data pendaftar tidak kebawa ke repo.
- Cloudflare Pages memakai KV `REGISTRATIONS`; tanpa binding itu, pendaftaran dan daftar peserta bakal balikin error.
- Font: Cormorant Garamond + Jost dari Google Fonts; ada fallback serif/sans sistem.
- Animasi menghormati `prefers-reduced-motion`.
- Tombol **Salin Info** menyalin ringkasan undangan ke clipboard.
- Map dan poster bisa diklik untuk dilihat lebih besar.
- Kode negara ditampilkan sebagai badge (contoh `ID`) plus nama negaranya.
- Validasi UID ada di browser dan di server; nama dibersihkan dari tagar sebelum disimpan.
- Tanpa framework. Build cuma dipakai untuk deploy.
