# Audit Migrasi Keuangan BMS Mitra Mobile ke BMS Express

Tanggal audit: 11 Desember 2026
Status: audit baca-saja; belum ada perubahan pada BMS Mitra Mobile, database sumber, atau transaksi BMS Express.

## Tujuan

BMS Mitra Mobile adalah acuan alur dan aturan keuangan yang sudah berjalan. BMS Express akan menjadi aplikasi gabungan untuk operasional Expedisi BRU Majalengka dan Bounty, dengan laporan masing-masing unit serta laporan gabungan. Alur INV BMS Express yang saat ini sudah benar harus tetap dipertahankan, sedangkan alur dan fitur keuangan yang relevan dari BMS Mitra Mobile diterapkan tanpa menyalin modul yang tidak relevan.

## Batas aman

- Repository sumber `bagjasindo/BMS-Mitra-Mobile` hanya dibaca. Jangan mengubah kode, schema, RPC, atau transaksi di sana.
- Repository target `bagjasindo/BMSexpress` adalah satu-satunya target pengembangan.
- Jangan menghapus atau menimpa data lokal IndexedDB BMS Express selama migrasi.
- Jangan mengimpor data sebelum backup, pemetaan ID, dan rekonsiliasi jumlah/nilai selesai.
- Jangan mengklaim data sudah dipindahkan sebelum ada bukti jumlah baris dan total nominal cocok.

## Temuan BMS Mitra Mobile

### Struktur alur keuangan yang ditemukan pada kode

1. Master expedisi: sopir, kendaraan, pelanggan, rute, dan tujuan.
2. Trip / Surat Jalan: input trip, beberapa tujuan dalam satu perjalanan, rincian muatan, koreksi, dan pengaitan ke invoice.
3. Invoice: pemilihan trip, pembuatan nomor INV, rincian tagihan, koreksi dan penghapusan sesuai hak akses.
4. Pembayaran invoice: pembayaran dapat dicatat per invoice dan memiliki tanggal, nominal, metode, referensi, dan catatan.
5. BOP / biaya perjalanan: biaya operasional yang terkait dengan perjalanan.
6. Perawatan kendaraan: tanggal, kendaraan, kategori servis, nominal, referensi, dan catatan.
7. Laporan laba/rugi expedisi dan laporan global.
8. Arus kas, biaya umum, pembelian langsung, hutang supplier, pembayaran supplier, uang muka, dan penggajian adalah bagian keuangan lain di aplikasi sumber; cakupannya harus dipetakan berdasarkan relevansi terhadap usaha expedisi, bukan disalin secara membabi buta.

### Snapshot jumlah baris pada database sumber saat audit

| Tabel | Baris |
|---|---:|
| finance_expedition_trips | 51 |
| finance_expedition_invoices | 8 |
| finance_expedition_invoice_items | 51 |
| finance_expedition_payments | 10 |
| finance_expedition_bop | 24 |
| finance_expedition_maintenance | 22 |
| expedition_vehicles | 3 |
| expedition_drivers | 2 |
| expedition_customers | 2 |
| expedition_routes | 2 |
| expedition_destinations | 6 |
| finance_expedition_trip_destinations | 58 |
| bop_outside | 82 |
| barn_maintenance_costs | 170 |
| finance_direct_purchases | 49 |
| supplier_payments | 6 |

Angka di atas adalah jumlah baris saat audit, bukan jumlah yang sudah dimigrasikan. Snapshot dapat berubah jika aplikasi sumber terus digunakan.

## Temuan BMS Express

- BMS Express saat ini menyimpan state transaksi dan master melalui IndexedDB browser (`bru-offline-db`, store `app`).
- Alur INV saat ini dikelola di `index.html`; nomor INV, pengelompokan transaksi, edit invoice yang belum dibayar, penghapusan asosiasi INV dengan konfirmasi, dan pencatatan pembayaran sudah ada.
- BMS Express belum menggunakan Supabase.
- Alur INV BMS Express dinyatakan pengguna sudah benar dan wajib dipertahankan. Porting dari BMS Mitra Mobile tidak boleh mengganti aturan INV yang sudah berjalan tanpa perbandingan dan persetujuan.

## Rancangan pemetaan untuk BMS Express

### Pemisahan unit usaha

Setiap transaksi keuangan expedisi harus memiliki identitas unit usaha yang konsisten, minimal:
- `BRU_MAJALENGKA`
- `BOUNTY`

Unit usaha wajib ikut tersimpan pada trip/SJ, invoice, item invoice, pembayaran, biaya perjalanan, dan laporan. Nomor INV dan aturan pelanggan tetap mengikuti konfigurasi/alur masing-masing, tidak diasumsikan sama.

### Biaya kendaraan

- Master kendaraan bersifat bersama/global.
- Biaya servis dicatat pada kendaraan yang benar.
- Biaya perjalanan dicatat berdasarkan kendaraan dan trip.
- Biaya tersebut dibebankan ke BRU atau Bounty sesuai perjalanan/pemakaian yang menimbulkan biaya.
- Jika satu biaya benar-benar dipakai bersama dan tidak dapat ditautkan ke satu unit/perjalanan, tandai sebagai biaya bersama dan jangan membebankannya dua kali.

### Laporan

- Laporan BRU Majalengka: pendapatan, INV, pembayaran, biaya perjalanan, servis, dan laba/rugi BRU.
- Laporan Bounty: komponen yang sama untuk Bounty.
- Laporan gabungan: agregasi dua unit, tanpa menggandakan transaksi bersama.
- Arus kas harus dapat ditelusuri kembali ke transaksi sumber; pembayaran invoice tidak boleh dihitung lagi sebagai pendapatan kedua kali.

## Urutan implementasi yang aman

1. Selesaikan pemetaan kode, tabel, kolom, RPC, dan aturan nomor INV dari kedua aplikasi.
2. Tetapkan skema Supabase baru khusus BMS Express setelah organisasi dan biaya proyek dikonfirmasi.
3. Siapkan tabel, foreign key, indeks, RLS, dan RPC transaksi atomik; jangan menyalin RPC sumber tanpa menyesuaikan otorisasi dan skema.
4. Hubungkan BMS Express ke Supabase dengan tetap menyediakan strategi offline/rekonsiliasi yang aman.
5. Uji skenario BRU dan Bounty terpisah: trip multi-tujuan, pelanggan dengan format INV berbeda, pembayaran bertahap/potongan, BOP, servis kendaraan, edit/hapus sesuai status, dan laporan.
6. Backup dan migrasikan data lama dengan ID sumber/provenance serta kunci anti-duplikasi.
7. Rekonsiliasi jumlah baris, nomor INV, total tagihan, pembayaran, biaya, dan saldo sebelum sistem dipakai sebagai sumber data utama.

## Hal yang belum dilakukan / belum dapat dinyatakan PASS

- Belum ada project Supabase baru untuk BMS Express.
- Belum ada data sumber yang disalin.
- Belum ada migrasi transaksi atau master.
- Belum ada uji end-to-end pada BMS Express yang terhubung ke Supabase.
- Belum ada rekonsiliasi nominal antara laporan sumber dan laporan target.

## Gerbang sebelum membuat Supabase baru

Organisasi yang tersedia pada akun Supabase BMS-Online adalah `BMS-Mitra-Online`. Pembuatan project baru dapat menimbulkan biaya. Project tidak dibuat sampai pemilik menyetujui organisasi tujuan dan memahami biaya yang dikutip Supabase.
