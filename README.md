# Token Dashboard

Dashboard lokal untuk melihat pemakaian token OpenCode per provider dan model: step, input, output, reasoning, serta cache read/write. Satu halaman, tanpa build, tanpa dependensi npm.

Data diambil langsung dari CLI OpenCode (`opencode stats`), jadi angka yang tampil sama dengan yang kamu lihat di terminal.

## Prasyarat

- **Node.js 18+** — cek dengan `node -v`.
- **OpenCode CLI** yang mendukung `opencode stats --json` (v2.x). Cek dengan:
  ```bash
  opencode stats --models --days 7 --json
  ```
  Kalau perintah itu mengeluarkan JSON, dashboard siap dipakai. Kalau `opencode` tidak dikenali, tambahkan folder binary OpenCode ke `PATH`.

## Menjalankan

```bash
npm start
```

Atau tanpa npm:

```bash
node server.mjs
```

Browser akan terbuka otomatis di <http://127.0.0.1:7788>.

- **Windows:** bisa juga klik dua kali `buka.cmd`.
- **Tanpa membuka browser:** `node server.mjs --no-open`.
- **Ganti port:** `PORT=8080 node server.mjs` (PowerShell: `$env:PORT=8080; node server.mjs`).

Hentikan dengan `Ctrl+C`.

## Yang ditampilkan

- Ringkasan total token, jumlah step, jumlah provider aktif, dan provider terbesar.
- Tabel per provider: porsi token, daftar model, step, input, output, reasoning, cache read, cache write.
- Filter rentang: hari ini (1 hari), 7 hari, 30 hari, atau seluruh riwayat.
- Data diperbarui otomatis tiap 30 detik; tombol **Muat ulang** untuk memaksa.

Hanya trafik yang lewat OpenCode yang terhitung. Pemakaian model di luar OpenCode tidak muncul.

## Cara kerja

```
browser  →  server.mjs  →  opencode stats --models --days N --json
```

- `server.mjs` menjalankan perintah di atas, mengagregasi baris per `providerID`, lalu menyajikan JSON.
- Hasil di-cache 10 detik agar klik filter tidak memanggil CLI berulang kali.
- `index.html` dirender di browser dan mengambil data dari `/api/stats`.

### Endpoint

| Endpoint | Keterangan |
| --- | --- |
| `GET /` | Halaman dashboard |
| `GET /api/stats?days=7` | Data agregat; `days` = `1`–`9999` atau `all` |

## Privasi

- Server hanya mendengarkan di `127.0.0.1`, tidak bisa diakses dari jaringan lain.
- Tidak ada data yang dikirim ke internet; dashboard hanya membaca statistik lokal OpenCode.
- Tidak ada dependensi npm dan tidak ada telemetri.

## Struktur proyek

```
index.html    UI dashboard (HTML + CSS + JS, tanpa build)
server.mjs    Server HTTP + pemanggil `opencode stats`
buka.cmd      Peluncur cepat untuk Windows
package.json  Metadata dan `npm start`
LICENSE       Lisensi MIT
```

## Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| `'opencode' is not recognized` / `Gagal menjalankan opencode` | OpenCode belum terpasang atau tidak ada di `PATH`. Jalankan `opencode --version` di terminal yang sama. |
| `opencode stats gagal` | Perintah `stats` tidak tersedia di versi OpenCode kamu. Perbarui OpenCode. |
| `Gagal memuat data: Unexpected token` | Output CLI bukan JSON (mis. ada peringatan di stdout). Jalankan perintah `opencode stats --models --days 7 --json` di terminal dan lihat pesannya. |
| Tabel kosong | Belum ada pemakaian pada rentang itu, atau filter terlalu sempit. Coba **Semua**. |
| Port 7788 sudah dipakai | Server lama masih jalan. Dashboard akan membuka instance yang sudah ada; hentikan proses lama atau pakai `PORT` lain. |

## Lisensi

[MIT](LICENSE) © 2026 Shooya. Bebas dipakai, diubah, dan didistribusikan dengan mencantumkan hak cipta.
