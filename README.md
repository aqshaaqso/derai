# DERAI Demo Pemantauan Partai

Dashboard React dan Vite mandiri dengan 24 peserta Pemilu 2024. Mention, eksposur, demografi, profil, hubungan, isu, dan hasil respons menggunakan data simulasi. Draf, keputusan, dan riwayat tersimpan di sesi tab browser.

## Menjalankan demo

Dari folder ini, jalankan `npm ci` lalu `npm run dev`. Buka [demo lokal DERAI](http://127.0.0.1:5175/). Jalankan `npm test` untuk menguji data dan alur persetujuan, atau `npm run build` untuk membuat situs statis di `dist/`. Pratinjau hasil build dengan `npm run preview`.

## Mencoba alur utama

1. Buka Ringkasan, cari Demokrat, lalu pilih kartu untuk melihat tren serta mention.
2. Buka Spasial dan pilih Aceh atau Lampung. Peta dan peringkat memakai estimasi eksposur dalam periode terpilih. Demografi dihitung dari sampel simulasi percakapan seluruh partai di provinsi itu.
3. Buka Analisis Partai/Organisasi dan pilih anggota atau cakupan rekomendasi tokoh.
4. Buka isu negatif dari Playbook atau halaman Usulan & Persetujuan. Gunakan peran Analis untuk mengirim draf, lalu ganti peran ke Peninjau untuk mengambil keputusan. Setelah disetujui, kembali ke Analis untuk mencatat hasil simulasi.
5. Buka Knowledge Graph dan Person Graph untuk memilih target, medium, serta bukti relasi.

Estimasi eksposur adalah penjumlahan jangkauan konten simulasi. Perubahan eksposur membandingkan dua periode berurutan yang sama panjang. Peringkat provinsi dihitung dari eksposur.

## Sumber aset

- Daftar partai mengikuti [Keputusan KPU Nomor 552 Tahun 2022](https://jdih.kpu.go.id/data/data_kepkpu/2022kpt552.pdf).
- Geometri dari [Indonesia GeoJSON & TopoJSON Maps (38 Provinces), Deny Herianto dan kontributor](https://github.com/denyherianto/indonesia-geojson-topojson-maps-with-38-provinces), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Demo menambahkan ID lokal unik agar provinsi pemekaran Papua dengan kode sumber yang berulang dapat dipilih terpisah. Geometri sumber dipertahankan.
