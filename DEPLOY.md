# Deploy — Ternak3D

App ini sekarang jalan di **Cloudflare Workers** (bukan Pages), dibangun dengan
`@opennextjs/cloudflare`. Database: **D1**.

## Status konfigurasi

- Pages project `ternak3d` → build otomatis **dimatikan** (mode static export lama
  tidak bisa membangun app Next.js dinamis ini). Domain `ternak3d.pages.dev`
  sementara mengarah ke konten terakhir yang berhasil.
- Worker `ternak3d` → **belum dibuat**. Perlu satu kali setup di dashboard.
- D1 `ternak3d` → sudah ada, skema + seed sudah dimigrasi
  (`d688870d-dce0-4731-b5e3-f1f32f963bcb`).

## Setup sekali jalan (dari dashboard, tanpa terminal)

1. **Workers & Pages → Create → Workers → Connect to Git**
   - Repo: `ibnuhazar101/ternak3d`, branch `main`
   - Build command : `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
2. **Settings → Bindings → D1 database**
   - Variable name: `DB`
   - Database: `ternak3d`
3. **Settings → Variables and Secrets → Add secret**
   - Name: `SESSION_SECRET`
   - Value: string acak panjang, minimal 16 karakter
     (`openssl rand -base64 48` di mesin mana pun, atau 48 karakter acak)
4. **Deploy.** Worker akan hidup di `ternak3d.<subdomain>.workers.dev`.

## Setelah deploy pertama

Buka `/` → form akan menampilkan **“Buat admin pertama”** karena tabel `users`
masih kosong. Setelah akun pertama dibuat, pendaftaran tertutup otomatis.

## Verifikasi cepat

```bash
curl -s https://ternak3d.<subdomain>.workers.dev/api/me
# harapan: {"user":null}

curl -s -X POST https://ternak3d.<subdomain>.workers.dev/api/animals
# harapan: {"error":"Belum masuk"} dengan status 401
```

Kalau `/api/me` membalas `{"user":null}` dan `/api/animals` membalas 401, berarti
binding D1 dan secret sudah benar.

## Migrasi database

`wrangler.jsonc` sudah menunjuk `migrations_dir: migrations`. Untuk database baru:

```bash
npx wrangler d1 execute ternak3d --remote --file=./migrations/0001_init.sql
```

## Kalau ingin tetap di ternak3d.pages.dev

Tidak bisa dengan arsitektur sekarang: Pages + `next-on-pages` sudah tidak
didukung untuk Next 15. Pilihan yang tersedia:

- **A.** Pakai Worker, domain `*.workers.dev` (paling sedikit usaha).
- **B.** Pasang custom domain ke Worker, lalu arahkan `ternak3d.pages.dev`/
  domain sendiri ke sana.
- **C.** Kembali ke Pages statis + Supabase, yaitu jalur B yang sempat
  dipertimbangkan. Perlu menulis ulang lapisan data (± 30 menit), tapi framework
  tidak disentuh lagi.
