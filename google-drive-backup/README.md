# Google Drive Backup — BMS Express

Skrip Apps Script untuk menyimpan backup BMS Express ke folder Drive yang ditentukan.

## Folder tujuan
https://drive.google.com/drive/folders/1Ss_iAaCo1zGPeX4slp-xBQHjHtaCfM5t

## Pasang layanan
1. Buka https://script.google.com/ dan buat project baru.
2. Salin seluruh isi `Code.gs` dari folder ini ke editor Apps Script.
3. Buka **Project Settings → Script Properties → Add script property**.
4. Isi:
   - Property: `API_TOKEN`
   - Value: buat token acak panjang minimal 32 karakter. Simpan baik-baik; jangan kirim ke orang lain.
5. Pastikan akun yang menjalankan Apps Script memiliki akses edit ke folder Drive tujuan.
6. Klik **Deploy → New deployment → Web app**.
7. Pilih **Execute as: Me** dan **Who has access: Anyone**, lalu Deploy dan berikan izin akses Drive.
8. Salin URL Web App yang berakhiran `/exec`. URL ini nanti dimasukkan ke pengaturan Google Drive di aplikasi BMS Express.

## Catatan
- Skrip hanya menerima file backup berformat `EXPEDISI_BRU_OFFLINE`.
- File disimpan sebagai JSON di folder tujuan.
- Daftar backup terbaru dan pemulihan tersedia melalui endpoint Apps Script.
- Jangan menghapus backup lokal sebelum uji upload dan pemulihan berhasil.
- Setelah deployment pertama, jika mengubah kode Apps Script, buat deployment versi baru.
