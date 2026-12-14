# Antislop Audit 001 Follow-up Report (2026-12-14)

Ref: `anti-slop/audit-001-2026-12-14.md`
Approved items: Semua (1-12)

## Resolution Summary

1. **[FIXED] R-37 (Design Direction Required)** - Menetapkan arah **Buku Rapor Editorial** dengan dial `ENERGY 2 / RHYTHM 2 / MOTION 1` di `Kalkulator/DESIGN.md`, lengkap dengan palet, tipografi, motif, dan alasan setiap keputusan desain.
2. **[FIXED] R-02 (Copywriting - Em Dash)** - Seluruh 6 karakter em dash (`—`) di `App.tsx` (catatan linearitas SMK, label PNG, opsi dropdown, placeholder, sel kosong) diganti koma/tanda hubung `-`. Pemeriksaan regex `U+2014` di seluruh `src/` dan `index.html` menghasilkan 0 temuan.
3. **[FIXED] R-39 (Accessible Semantics & Affordances)** - `index.html` diperbarui ke `<html lang="id">` dan `<title>HitungRapor - Simulasi dan Tren Nilai SNBP SMA & SMK</title>`; landmark `<footer>` ditambahkan; seluruh input custom jurusan, nilai semester, tambah mapel, dan tombol hapus diberi `<label htmlFor>` / `aria-label`; `cursor: pointer`, `:disabled { cursor: not-allowed }`, dan `@media (prefers-reduced-motion: reduce)` diatur terpusat di `src/index.css`.
4. **[FIXED] R-32 (Keyboard Accessibility & Focus States)** - Menghapus seluruh `focus:outline-none` yang meniadakan indikator fokus dan menggantinya dengan aturan `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }` di `src/index.css`.
5. **[FIXED] R-03 (Mobile Responsiveness & Tap Targets)** - Menambahkan tata letak kartu rapor bertumpuk khusus mobile (`md:hidden`) dengan grid nilai 5 kolom (`S1` sampai `S5`) sehingga bebas horizontal overflow, dan memastikan kontrol sentuh utama memakai `min-h-[44px]` / `min-w-[44px]`.
6. **[FIXED] R-25 (Color Contrast)** - Mengganti teks redup `#8C877E` (~3.35:1) dengan token semantik `--ink-muted` (`#5C574E` di terang, `#A39E93` di gelap), `--accent` (`#B84327` di terang, `#E87A5D` di gelap), dan status colors yang seluruhnya di atas rasio 4.5:1 (WCAG AA).
7. **[FIXED] R-27 (UI States)** - Menambahkan empty state daftar mapel kosong (dengan tombol muat contoh/template kosong), empty state nilai kosong (`-`, status `Belum Ada Nilai`, empty state grafik tren, tombol unduh PNG nonaktif dengan keterangan), peringatan validasi nilai di luar 0-100 dan form tambah mapel kosong/duplikat, serta banner status (`aria-live="polite"`) dan state proses unduh PNG.
8. **[FIXED] R-06 (Typography)** - Mengganti default `system-ui` + all-caps `font-mono` dengan pasangan `Newsreader` (serif editorial untuk wordmark, judul, dan skor utama) + `Plus Jakarta Sans` (sans Indonesia untuk tabel/form) dengan `tabular-nums`.
9. **[FIXED] R-04 (Icons)** - Mengganti simbol bintang generik (`★`/`☆`) dengan ikon SVG inline fungsional (centang/tambah untuk penandaan bobot 50% pendukung, matahari/bulan untuk tema, unduh PNG, dan hapus).
10. **[FIXED] R-14 & Part 1 Slop Clusters** - Menghapus garis kiri dekoratif (`border-l-4`) dan kotak bertumpuk (`bg-[#F4F1EA]` di dalam kartu); menggantinya dengan strip konfigurasi terbuka, strip metrik terpisah hairline (`divide-x`), dan penggaris perbandingan skor terhadap target referensi.
11. **[FIXED] R-20, R-05, R-31 (Visual Identity & Section Rhythm)** - Menerapkan motif garis buku rapor + stempel nilai, focal point tunggal pada lembar Skor Gabungan SNBP, ritme 2-lapis (strip konfigurasi terbuka -> workspace asimetris 7/5 -> footer metodologi/privasi), serta menuliskan alasan tiap keputusan di `DESIGN.md`.
12. **[FIXED] R-21 (Theme / Light-Dark Mode)** - Menambahkan toggle tema Terang/Gelap yang tersimpan di `localStorage` (`hitung_rapor_theme`), menghormati `prefers-color-scheme`, memperbarui seluruh token CSS + grafik SVG + ekspor kartu PNG di kedua mode, serta menghapus file sisa Vite `src/App.css`.

## Build & Verification Evidence
- `npm.cmd run lint`: PASS (0 error, 0 warning; termasuk perbaikan `react-hooks/set-state-in-effect` lewat inisialisasi state lazy).
- `npm.cmd run build` (`tsc -b && vite build`): PASS (18 modul terkompilasi, CSS 24.91 kB, JS 266.82 kB).
- Preview server berjalan di `http://127.0.0.1:4173/`.
- Catatan R-35: Chrome DevTools MCP tidak tersedia di sesi ini sehingga seluruh elemen interaktif diverifikasi melalui build, lint, dan inspeksi kode handler secara menyeluruh (bukan klik otomatis di Chrome).
