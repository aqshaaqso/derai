# Rencana Kerja Pengembangan Aplikasi DERAI

> **Sumber dokumen:** Rencana Kerja Pengembangan Aplikasi DERAI (1 Desember 2026 · @Deden)  
> **Jadwal pengembangan:** 12 minggu (4 Januari – 29 Maret 2027, 51 hari kerja efektif, 6 sprint)  
> **Total upaya & anggaran:** 297 mandays (7 orang) · Rp880.550.000 sebelum PPN (Rp977.410.500 termasuk PPN 11%)  
> **Model bisnis:** Multi-tenant SaaS, harga Rp350 juta/klien/tahun · Titik impas di klien ke-5 · Margin kotor 33% (10 klien) / 47% (20 klien)

## 1. Tujuan Pengembangan

1. Menyiapkan **4 fitur demo** (No. 1–4) agar siap produksi.
2. Membangun **13 fitur baru** (No. 5–6, 8–18) sebagai MVP analitik dan otomasi.
3. Menyediakan fondasi **platform multi-tenant** (isolasi data per klien, RBAC, kuota topik, pencatatan pemakaian untuk penagihan, dan audit log).
4. Menghasilkan struktur biaya operasional kompetitif (tetap Rp54,9 jt/bln + variabel Rp11,5 jt/klien/bln).

## 2. Di Luar Lingkup & Prinsip Kepatuhan

| Kebijakan | Ketentuan |
| --- | --- |
| **Fitur No. 7 (Di luar lingkup)** | Rekayasa tren dengan akun tidak autentik melanggar ketentuan seluruh platform media sosial. Amplifikasi hanya dilakukan melalui akun resmi terverifikasi lewat **Fitur No. 6**. |
| **Tanpa Scraping** | Seluruh pengumpulan data menggunakan konektor **API resmi** platform dan feed RSS/Google News. |
| **UU PDP** | Demografi hanya ditampilkan secara **agregat** (tanpa per akun) dan **tanpa foto wajah / data biometrik**. Pemantauan KPI anggota (Fitur No. 9) mewajibkan **persetujuan (consent)** tertulis saat pendaftaran. Minimasi PII sebelum panggilan API LLM. |
| **Hak Cipta Media Daring** | Pemantauan berita (Fitur No. 15) hanya menyimpan **ringkasan, metadata, dan tautan sumber** — bukan salinan penuh artikel. |
| **Aplikasi Seluler Native** | Di luar lingkup MVP; akses seluler melalui dasbor web responsif dan notifikasi WhatsApp/Telegram. |
| **Pelatihan Model dari Nol** | Di luar lingkup MVP; memakai API LLM, embedding multibahasa siap pakai, dan pustaka deret waktu. |

## 3. Cakupan API Resmi per Platform

| Platform | Akses Resmi | Cakupan untuk DERAI | Batasan Utama |
| --- | --- | --- | --- |
| **X** | X API pay-per-use (berbayar) | Pencarian kata kunci unggahan publik | Biaya per post read (~US$0,005); maks 3 juta post read/bulan (~60 klien) |
| **YouTube** | YouTube Data API (gratis) | Pencarian video & komentar publik | 10.000 unit & 100 pencarian/hari; tambah kuota via audit kepatuhan |
| **Threads** | Threads API (gratis) | Pencarian kata kunci unggahan publik | Wajib izin `threads_keyword_search` via App Review; kuota mingguan terbatas |
| **Instagram** | Instagram Graph API (gratis) | Hashtag publik & akun bisnis milik klien | **30 hashtag unik / akun bisnis / 7 hari**; nama pengguna tidak tersedia pada hasil tagar; wajib App Review |
| **Facebook** | Graph API (gratis) | Halaman Facebook milik klien | Tidak ada pencarian kata kunci publik komersial |

> Cakupan Instagram & Facebook yang lebih luas ditawarkan sebagai **add-on penyedia data berlisensi** (di luar anggaran dasar).

## 4. Matriks Keterlacakan 17 Fitur ke Kode Sumber

| No | Fitur | Kondisi Awal | Peluang | Fase | Total MD | Modul Implementasi |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Pengumpulan data media sosial berbasis topik | Demo | Sedang | 2 | 13 | `src/data.ts`, `src/analytics.ts`, `src/IngestionNews.tsx` |
| 2 | Estimasi profil demografis akun | Demo | Sedang | 2 | 8 | `src/data.ts`, `src/Spatial.tsx` |
| 3 | Graf relasi antarakun | Demo | Tinggi | 2 | 9 | `src/Graph.tsx` |
| 4 | Playbook rekomendasi tindakan | Demo | Tinggi | 2 | 7 | `src/responses.ts`, `src/ResponsePage.tsx` |
| 5 | Tindak lanjut otomatis berbasis agen | Baru | Tinggi | 5 | 15 | `src/responses.ts`, `src/AgentStrategy.tsx` |
| 6 | Rekomendasi strategi trafik & sentimen | Baru | Sedang | 5 | 12 | `src/analytics.ts`, `src/AgentStrategy.tsx` |
| ~~7~~ | ~~Rekayasa tren akun tidak autentik~~ | *Ditolak* | — | — | 0 | **Di luar lingkup** (kebijakan platform) |
| 8 | Pengukuran popularitas tokoh potensial | Baru | Tinggi | 4 | 9 | `src/analytics.ts`, `src/FiguresElectability.tsx` |
| 9 | KPI anggota organisasi | Baru | Sedang | 4 | 11 | `src/analytics.ts`, `src/Organization.tsx` |
| 10 | Analisis elektabilitas pesaing & pemicu | Baru | Sedang | 4 | 13 | `src/analytics.ts`, `src/FiguresElectability.tsx` |
| 11 | Peringatan dini isu krisis | Baru | Tinggi | 3 | 10 | `src/analytics.ts`, `src/CrisisForecast.tsx` |
| 12 | Pengelompokan narasi otomatis | Baru | Tinggi | 3 | 12 | `src/analytics.ts`, `src/NarrativeSentiment.tsx` |
| 13 | Sentimen bahasa daerah & bahasa gaul | Baru | Sedang | 3 | 13 | `src/analytics.ts`, `src/NarrativeSentiment.tsx` |
| 14 | Pemetaan influencer & pemimpin opini | Baru | Tinggi | 3 | 9 | `src/analytics.ts`, `src/Graph.tsx` |
| 15 | Pemantauan media daring & portal berita | Baru | Tinggi | 3 | 13 | `src/analytics.ts`, `src/IngestionNews.tsx` |
| 16 | Pengukuran efektivitas kampanye | Baru | Sedang | 4 | 9 | `src/analytics.ts`, `src/Campaign.tsx` |
| 17 | Prediksi tren isu (3–7 hari) | Baru | Sedang | 4 | 12 | `src/analytics.ts`, `src/CrisisForecast.tsx` |
| 18 | Notifikasi WhatsApp & Telegram | Baru | Tinggi | 3 | 7 | `src/analytics.ts`, `src/Notifications.tsx` |
| — | Platform Multi-Tenant, RBAC, Kuota & Audit Log | Lintas fitur | — | 1–6 | 115 | `src/tenant.ts`, `src/TenantAdmin.tsx`, `src/main.tsx` |

## 5. Gerbang Persetujuan (2027)

- **G1 (15 Jan 2027):** Kebutuhan, arsitektur, dan desain UI disetujui; lingkup dibekukan.
- **G2 (29 Jan 2027):** Fitur 1–4 siap produksi.
- **G3 (5 Mar 2027):** Code freeze (sebelum libur Nyepi & Idulfitri 6–15 Mar 2027).
- **G4 (24 Mar 2027):** UAT disetujui.
- **Go-live (29 Mar 2027):** Rilis produksi dan serah terima dokumentasi.

## 6. Ringkasan Ekonomi & COGS

- **Pengembangan:** Rp662,5 jt (SDM) + Rp138,0 jt (non-SDM) + Rp80,05 jt (kontingensi 10%) = **Rp880,55 jt** (belum PPN) · Kurs Rp17.700/USD.
- **Amortisasi (3 tahun):** Rp293,5 jt/tahun.
- **Biaya tetap platform:** Rp54,9 jt/bulan (Rp659,0 jt/tahun) → Total tetap + amortisasi = **Rp952,5 jt/tahun**.
- **Biaya variabel per klien:** Rp11,5 jt/bulan (**Rp138,0 jt/tahun**).
- **Titik impas pada Rp350 jt/klien/tahun:** `952,5 ÷ (350 − 138) = 4,49` → **5 klien**.
