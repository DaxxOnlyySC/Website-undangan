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

## Deploy ke Netlify

Versi Netlify memakai `dist/` untuk file statis, `netlify/functions/` untuk API, dan Netlify Blobs untuk menyimpan pendaftaran. Engga perlu bikin database atau nyambungin layanan lain.

### 1. Siapkan repo GitHub

Repo: `https://github.com/DaxxOnlyySC/Website-undangan`

GitHub tidak menerima spasi di nama repo, jadi namanya ditulis `Website-undangan`.

### 2. Hubungkan repo di Netlify

1. Buka Netlify dashboard → **Add new site** → **Import an existing project**.
2. Pilih **GitHub**, lalu repo `Website-undangan`.
3. Branch: `main`.
4. Build command: `npm run build`
5. Publish directory: `dist`
6. Klik **Deploy site**.

`netlify.toml` sudah ngatur build command, publish directory, dan functions directory. Jadi kalau Netlify baca file itu, setting-nya otomatis sama.

Kalau site-nya sebelumnya dibuat lewat drag-and-drop, buka **Site configuration** → **Build & deploy** → **Link repository**, lalu pilih repo yang sama. Setelah itu setiap push ke `main` otomatis deploy ulang.

### 3. Selesai

Setelah deploy sukses, halaman bisa dibuka di domain Netlify kamu. API-nya otomatis aktif di:

```text
/api/profile
/api/register
/api/registrations
```

Data pendaftaran disimpan di Netlify Blobs, store `registrations`, key `entries`, dengan strong consistency. Bisa dilihat lewat **Data & Storage** → **Blobs** di dashboard Netlify.

### Deploy lewat CLI (opsional)

```powershell
npx netlify-cli login
npx netlify-cli link
npm run deploy
```

`npm run deploy` menjalankan build lalu deploy ke production, termasuk functions-nya.

## Struktur

```text
index.html                      isi undangan
style.css                       tampilan, emas gelap, responsif
script.js                       animasi, salin info, lightbox, profil host, pendaftaran
server.js                       server lokal + API profil + API pendaftaran
netlify/functions/profile.mjs   proxy profil untuk Netlify
netlify/functions/register.mjs  pendaftaran UID untuk Netlify
netlify/functions/registrations.mjs daftar peserta untuk Netlify
netlify.toml                    konfigurasi build, publish, dan functions
scripts/build.mjs               nyalin file statis ke dist/ buat deploy
data/registrations.json         data lokal, dibuat otomatis, tidak ikut Git
assets/hall.jpg                 background hero — foto aula dari kamu, tidak diubah
assets/map-showcase.png         map Graha Unesa dari kamu, tidak diubah
assets/poster-main.jpg          poster utama dari kamu, tidak diubah
assets/poster-rules.jpg         poster aturan dasar dari kamu, tidak diubah
```

Semua gambar dipakai apa adanya. Jangan resize, crop, atau timpa file-nya kecuali diminta.

## Bagian halaman

1. Hero — tanggal, waktu, map, host
2. Surat undangan
3. Kartu detail — tanggal 20 Desember 2026 + kartu UID **320454366**
4. Pendaftaran UID + tombol **Lihat orang yang daftar konser**
5. Rundown
6. Band members — 7 pemain dan posisinya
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
- `data/registrations.json` tidak bisa diakses lewat URL; server lokal memblokir path `/data/`.
- Di Netlify, file sumber functions dan data lokal engga ikut ke-publish karena publish directory-nya cuma `dist/`.

Data lokal dan data Netlify terpisah. Pendaftar di `127.0.0.1` tidak otomatis muncul di domain Netlify, dan sebaliknya.

## Profil host

Klik kartu UID untuk membuka profil host. Datanya diambil dari:

```text
https://checkprofile.xeon-eb0.workers.dev/?uid=320454366
```

Yang ditampilkan: nickname, status online, jumlah teman/follower/following, negara, aktif terakhir (WIB), dan foto profil dari `data.header`.

Alurnya:

- Halaman memanggil `/api/profile?uid=320454366` (proxy di `server.js` atau `netlify/functions/profile.mjs`).
- Kalau proxy tidak ada, halaman coba panggil API langsung.
- Foto profil HTTP otomatis dialihkan lewat `images.weserv.nl` saat halaman dibuka via HTTPS, lalu fallback ke huruf awal kalau gambar tetap gagal.

## Catatan deploy

- `npm run build` cuma dipakai untuk deploy. Untuk kerja lokal, cukup `npm run dev`.
- `dist/`, `node_modules/`, dan `.netlify/` tidak ikut Git.
- `data/registrations.json` tidak ikut Git supaya data pendaftar tidak kebawa ke repo.
- Netlify Functions jalan di Node 22 sesuai `netlify.toml`.
- Netlify Blobs dipakai buat data pendaftaran; engga ada binding manual yang perlu dipasang.
- Font: Cormorant Garamond + Jost dari Google Fonts; ada fallback serif/sans sistem.
- Animasi menghormati `prefers-reduced-motion`.
- Panel, kartu, poster, tombol, dan dialog pakai liquid glass yang udah dioptimalkan: kaca tebal dengan gradien, tepi terang, rim kristal diam, kilau diagonal statis, dan cahaya warna di belakang tiap bagian. Blur backdrop cuma dipakai di permukaan utama dengan radius kecil, gelembung kaca engga pakai filter, dan cuma dua field gelembung (hero & penutup) yang gerak pelan di layar ≥721px. Kalau perangkat minta transparansi dikurangi (`prefers-reduced-transparency`), kacanya jadi lebih pekat; kalau minta gerakan dikurangi (`prefers-reduced-motion`), semua animasinya berhenti.
- Tombol **Salin Info** menyalin ringkasan undangan ke clipboard.
- Map dan poster bisa diklik untuk dilihat lebih besar.
- Kode negara ditampilkan sebagai badge (contoh `ID`) plus nama negaranya.
- Validasi UID ada di browser dan di server; nama dibersihkan dari tagar sebelum disimpan.
- Tanpa framework. Build cuma dipakai untuk deploy.
