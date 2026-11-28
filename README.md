# Ternak3D

Dashboard internal untuk track ternak sapi & kambing, dengan kandang 3D dan visualisasi pertumbuhan.

## Jalankan

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export -> ./out
```

## Aset 3D (WAJIB diunduh dulu)

Model tidak ikut di repo (lisensi & ukuran). Unduh ke `public/models/`:

```bash
mkdir -p public/models
curl -L -o public/models/cow.glb   'https://huggingface.co/datasets/codepawl/quaternius-glb/resolve/main/engine/farmanimal__Cow/farmanimal__Cow.glb'
curl -L -o public/models/sheep.glb 'https://huggingface.co/datasets/codepawl/quaternius-glb/resolve/main/engine/farmanimal__Sheep/farmanimal__Sheep.glb'
```

- Sumber: Quaternius - Farm Animal Pack (https://quaternius.com/packs/farmanimal.html)
- Lisensi: CC0 1.0 (attribution opsional)
- Mirror GLB: https://huggingface.co/datasets/codepawl/quaternius-glb
- Catatan: paket ini tidak punya model kambing. Untuk kambing dipakai model Sheep sebagai placeholder.

## Konsep pertumbuhan

Kurva logistik per spesies:

```
w(t) = Wm / (1 + (Wm/Wb - 1) * e^(-k t))
```

| Bulan | Sapi (kg) | Kambing (kg) |
|---|---|---|
| 0 | 30 | 2.5 |
| 6 | 65 | 5 |
| 12 | 130 | 8 |
| 24 | 343 | 20 |
| 36 | 495 | 34 |

Skala visual = (w / bobot_referensi_model)^0.85, di-clamp 0.22-1.45.
Kalau ada bobot timbang aktual, bobot itu dipakai lebih dulu.

## Fitur

- Kandang 3D dengan 3 paddock (sapi dewasa, sapi muda, kambing)
- Klik hewan -> panel detail (umur, bobot, kurva tumbuh, proyeksi +3/+6 bulan)
- Slider **simulasi waktu** 0-36 bulan: geser dan hewannya membesar sesuai umur
- Daftar ternak dengan status (sehat / bunting / sakit / siap jual)

## Langkah berikutnya

- Ganti data seed (`lib/data.ts`) dengan API/database
- Model kambing asli
- Modul vaksin, IB, pakan, penjualan
