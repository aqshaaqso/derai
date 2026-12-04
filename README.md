# DERAI — Platform Multi-Tenant Pemantauan & Analisis Percakapan Publik

Aplikasi web React + Vite + TypeScript yang diperbarui dari demo pemantauan partai agar selaras dengan dokumen **[Rencana Kerja Pengembangan Aplikasi DERAI](docs/rencana-kerja-derai.md)** (1 Desember 2026): **17 fitur MVP** (4 fitur demo diperkuat + 13 fitur baru) di atas fondasi **multi-tenant, RBAC, kuota pemakaian, dan audit log**.

> **Catatan mode lokal:** Seluruh konektor API resmi (X, YouTube, Threads, Instagram, Facebook), RSS berita, LLM, dan notifikasi WhatsApp/Telegram berjalan menggunakan simulasi deterministik agar dapat dijalankan mandiri tanpa kredensial. Lihat [.env.example](.env.example) untuk variabel lingkungan integrasi produksi.

## Menjalankan aplikasi

```bash
npm ci
npm run dev      # buka http://127.0.0.1:5175/
npm test         # jalankan seluruh unit test (Vitest)
npm run build    # cek TypeScript (tsc --noEmit) & build ke dist/
npm run preview  # pratinjau hasil build di port 4175
```

## Cakupan 17 Fitur + Fondasi Multi-Tenant

### Fondasi Lintas Fitur (`src/tenant.ts`, `src/TenantAdmin.tsx`)
- **Multi-tenant & isolasi data:** 3 profil klien contoh (`CL-001`, `CL-002`, `CL-003`) dengan namespace penyimpanan terpisah (`derai.mt.v1.<tenantId>.*`).
- **RBAC:** 4 peran (`Admin Tenant`, `Analis`, `Peninjau`, `Pimpinan`) dengan pemisahan tugas antara penyusun draf dan pemberi persetujuan.
- **Kuota & pencatatan pemakaian:** X API pay-per-use (50 rb read/klien/bln, batas platform 3 jt/bln), LLM + cache hit rate, YouTube Data API (10.000 unit & 100 pencarian/hari), Instagram (30 hashtag unik/akun bisnis/7 hari), WhatsApp BSP.
- **Simulasi COGS & kelayakan:** Sesuai dokumen (biaya dev Rp880,55 jt, amortisasi 3 tahun Rp293,5 jt/thn, opex tetap Rp54,9 jt/bln, variabel Rp11,5 jt/klien/bln, titik impas **5 klien** pada harga Rp350 jt/klien/thn, margin kotor **33%** pada 10 klien).
- **Audit log per tenant.**

### 4 Fitur Demo Diperkuat
1. **Pengumpulan data media sosial berbasis topik (`src/IngestionNews.tsx`)** — 5 konektor API resmi (`X`, `YouTube`, `Threads`, `Instagram`, `Facebook`), manajemen topik & jadwal, validasi kuota 30 hashtag unik IG/akun bisnis/7 hari, berbagi data antarklien, filter spam & duplikat. **Tanpa scraping.**
2. **Estimasi profil demografis akun (`src/Spatial.tsx`)** — Agregat usia, gender, dan lokasi pada 38 provinsi dengan **tingkat keyakinan terkalibrasi**, kepatuhan **UU PDP** (non-biometrik, tanpa foto wajah, tanpa per akun), serta eksklusi hasil pencarian tagar Instagram tanpa username.
3. **Graf relasi antarakun (`src/Graph.tsx`)** — Knowledge Graph & Person Graph berbasis interaksi (tanpa menarik data pengikut), deteksi komunitas, skor sentralitas, dan filter kanal/interaksi.
4. **Playbook rekomendasi tindakan (`src/ResponsePage.tsx`)** — Editor playbook & mesin pemicu berbasis aturan + pencatatan aksi tim + alur persetujuan Analis–Peninjau.

### 13 Fitur Baru MVP
5. **Tindak lanjut otomatis berbasis agen (`src/AgentStrategy.tsx`)** — Draf Laporan Harian/Mingguan/Krisis dari angka terstruktur sistem + bukti unggahan + **persetujuan manual wajib** sebelum dikirim.
6. **Rekomendasi strategi trafik & sentimen (`src/AgentStrategy.tsx`)** — Heatmap waktu unggah, topik, pesan kunci, dan tagar **khusus akun resmi terverifikasi**.
8. **Pengukuran popularitas tokoh potensial (`src/FiguresElectability.tsx`)** — Indeks gabungan (volume, share of voice, engagement, sentimen) dengan alias & kata pengecualian.
9. **KPI anggota organisasi (`src/Organization.tsx`)** — Bobot KPI admin, registrasi akun X & Meta Bisnis/Kreator, estimasi biaya X API, **formulir persetujuan UU PDP wajib**, dan rekomendasi tokoh dinamis.
10. **Analisis elektabilitas pesaing & faktor pemicu (`src/FiguresElectability.tsx`)** — Label wajib **"Indikator Digital (Bukan Hasil Survei)"**, deteksi titik perubahan statistik, atribusi klaster/berita, dan sandingan survei publik.
11. **Peringatan dini isu krisis (`src/CrisisForecast.tsx`)** — Deteksi anomali z-score & ambang manual yang dapat diatur (kesiapan data dasar 2–4 minggu) + kirim cepat ke WA/TG.
12. **Pengelompokan narasi otomatis (`src/NarrativeSentiment.tsx`)** — Klaster berbasis embedding multibahasa, ringkasan LLM, fitur **ganti nama & gabung klaster**.
13. **Sentimen bahasa daerah & bahasa gaul (`src/NarrativeSentiment.tsx`)** — Indonesia, Jawa, Sunda & slang, kamus interaktif, uji klasifikasi & sarkasme, serta laporan evaluasi **1.000 teks berlabel**.
14. **Pemetaan influencer & pemimpin opini (`src/Graph.tsx`)** — Skor gabungan sentralitas, jangkauan & engagement per topik/provinsi beserta **persentase cakupan lokasi**.
15. **Pemantauan media daring & portal berita (`src/IngestionNews.tsx`)** — RSS portal & Google News berdampingan dengan medsos; **hanya menyimpan ringkasan & tautan sumber** (patuh hak cipta).
16. **Pengukuran efektivitas kampanye (`src/Campaign.tsx`)** — Perbandingan sebelum–sesudah terhadap **topik kontrol** (lift bersih) + catatan peristiwa eksternal.
17. **Prediksi tren isu (`src/CrisisForecast.tsx`)** — Proyeksi volume & sentimen **3–7 hari** dengan **rentang ketidakpastian 90%** (minimal 4–8 minggu riwayat).
18. **Notifikasi WhatsApp & Telegram (`src/Notifications.tsx`)** — WhatsApp Business Platform via BSP resmi (verifikasi bisnis, templat, estimasi biaya) & Telegram Bot gratis + log pengiriman.

> **Di luar lingkup:** **Fitur No. 7** (rekayasa tren dengan akun tidak autentik) ditolak dan dinonaktifkan karena melanggar kebijakan seluruh platform media sosial.

## Sumber aset

- Daftar 24 partai mengikuti [Keputusan KPU Nomor 552 Tahun 2022](https://jdih.kpu.go.id/data/data_kepkpu/2022kpt552.pdf).
- Geometri 38 provinsi dari [Indonesia GeoJSON & TopoJSON Maps (38 Provinces), Deny Herianto dan kontributor](https://github.com/denyherianto/indonesia-geojson-topojson-maps-with-38-provinces), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
