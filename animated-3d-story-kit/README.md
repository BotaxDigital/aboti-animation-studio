# Kit Video Cerita 3D (template + skill + tool)

Paket ini berisi semua yang dipakai untuk membuat video **Galveston** (vertikal 9:16, 1080×1920, 60 detik). Isinya:

| Folder / file | Isi |
|---|---|
| `skill/animated-3d-story-video/SKILL.md` | Skill untuk Claude Code: aturan gaya, alur kerja, dan semua aturan dari review Anda (kamera terbang/dive, tanpa potongan objek, warna cerah, karakter beradegan, ombak dan cipratan). |
| `template/` | Proyek Remotion + three.js lengkap dari video Galveston, siap diubah untuk cerita baru. |
| `template/src/kit.js` | Alat pembuat dunia: rumah, gereja, dongkrak, tong, peti, papan nama, perahu, air dan ombak, kerikil/rumput (`scatterGround`), material PBR. |
| `template/src/char.js` | Karakter 2D dengan pose dan properti (melambai, menunjuk, menyekop, memalu, berdoa, mendayung, memancing, payung, dll). |
| `template/src/props.js` | Properti tambahan: gerobak, karung pasir, pagar, tiang telegraf, ember, sekop, rumput, genangan. |
| `template/src/world.js` | Dunia Galveston (5 lokasi) + rencana kamera (`shotPlan`). |
| `template/src/Sample.jsx` | Kamera (dive, terbang, gerak napas saat diam), cahaya, warna, depth of field, bloom. |
| `template/vo_lines.txt` | Teks narasi, satu kalimat per baris. |
| `template/sentence_times.json` | Waktu mulai/selesai tiap kalimat (mengatur timing kamera dan adegan). |
| `template/make_vo.py`, `join_vo.py` | Pembuat voice-over sementara dengan espeak-ng. |
| `template/render.bat` / `render.sh` | Render video penuh di laptop (Windows / Mac-Linux). |
| `template/stills.sh`, `render_parts.sh` | Cek frame contoh dan render paralel (Mac/Linux/Git Bash). |

## 1. Yang perlu dipasang di laptop
1. **Node.js 18 atau lebih baru**: https://nodejs.org (pilih LTS).
2. **Python 3** (untuk voice-over dan lembar cuplikan): https://python.org. Lalu jalankan `pip install pillow`.
3. **espeak-ng** (opsional, hanya untuk voice-over sementara): https://github.com/espeak-ng/espeak-ng/releases. Kalau Anda punya rekaman suara sendiri, tidak perlu.
4. **Google Chrome** sudah cukup. Remotion juga bisa mengunduh browser sendiri saat render pertama.

## 2. Pasang template
```bash
cd template
npm install
```

## 3. Lihat dan edit video secara langsung
```bash
npm run studio
```
Browser akan terbuka dengan pratinjau video. Geser timeline untuk melihat tiap detik. Setiap kali file di `src/` disimpan, pratinjau ikut diperbarui.

## 4. Render video final
- **Windows:** klik dua kali `template/render.bat`.
- **Mac/Linux:** jalankan `./render.sh`.
- **Cara lain:** `npm run build`.

Hasilnya `template/out/final.mp4` (1080×1920, dengan suara). Render memakan waktu kira-kira 10–40 menit, tergantung laptop. Laptop dengan GPU lebih cepat.

## 5. Membuat cerita baru
1. Tulis narasi di `vo_lines.txt`, satu kalimat per baris.
2. Buat suara: `python make_vo.py` (espeak-ng). Untuk rekaman sendiri, simpan sebagai `public/voiceover.wav` dan isi `sentence_times.json` dengan waktu tiap kalimat. Bentuknya sama seperti contoh.
3. Ubah dunia di `src/world.js`. Setiap lokasi ada di posisi x berbeda (`LOC = [0, 40, 80, 120, 160]`), dibangun dengan alat dari `kit.js`, `props.js` dan `char.js`.
4. Ubah kamera di `shotPlan()` (`src/world.js`):
   - `K(waktuTiba, waktuBerangkat, posisiKamera, titikDilihat)` = kamera berhenti dan "bernapas" di satu adegan.
   - `inA` / `outA` = pindah lokasi dengan **zoom masuk ke benda** (hanya bila bendanya cocok dengan adegan berikutnya).
   - `flyOut` / `flyIn` = pindah lokasi dengan **kamera terbang** naik-mundur lalu turun.
5. Cek beberapa frame: `npm run still` (ubah `--frame=` di `package.json`), atau `./stills.sh cek 5 12 20` untuk lembar cuplikan.
6. Render (langkah 4).

## 6. Pasang skill di Claude Code (laptop)
Salin folder `skill/animated-3d-story-video` ke:
- Windows: `C:\Users\<nama>\.claude\skills\animated-3d-story-video\`
- Mac/Linux: `~/.claude/skills/animated-3d-story-video/`

Setelah itu, di Claude Code cukup minta: "buat video cerita 3D tentang …". Claude akan mengikuti skill ini dan memakai `template/` sebagai titik awal kalau folder itu ada di proyek Anda.

## Catatan
- Semua model dibuat dengan kode, tanpa file gambar atau model 3D. Hanya suara yang berupa file.
- Wajah karakter tidak pernah di-blur: depth of field memakai masker karakter.
- Kalau render error karena GPU, ganti `--gl=angle` di `package.json` menjadi `--gl=swangle` (lebih lambat, tapi selalu jalan).
