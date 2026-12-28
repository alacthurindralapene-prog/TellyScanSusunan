PRODUCTION SCANNING SYSTEM
==========================

ISI FOLDER
- index.html : struktur halaman
- style.css  : desain/tampilan
- app.js     : fungsi aplikasi

CARA MENJALANKAN
1. Extract ZIP ke folder di komputer.
2. Buka folder tersebut menggunakan Visual Studio Code.
3. Jalankan index.html menggunakan ekstensi Live Server.
4. Buka alamat localhost yang diberikan Live Server.
5. Izinkan akses kamera saat browser meminta izin.

PENTING TENTANG SCAN QR
- Kamera umumnya hanya berjalan di HTTPS atau localhost.
- QR Code karyawan harus berisi NIK/kode karyawan, misalnya KRY001.
- Tambahkan data karyawan terlebih dahulu di menu Master Karyawan.
- Jika kamera tidak tersedia, gunakan input NIK manual.

CARA IMPORT MASTER KARYAWAN
- Siapkan Excel dengan judul kolom: NIK | Nama | Jabatan
- Pilih file di bagian Import dari Excel.
- Sistem akan menambahkan karyawan baru dan memperbarui NIK yang sudah ada.

PENYIMPANAN DATA
- Versi awal ini menyimpan data pada localStorage browser/perangkat.
- Data tidak otomatis tersinkron antar komputer/HP.
- Jangan hapus data browser sebelum melakukan Export Excel.
- Lakukan Export Excel berkala sebagai backup.

KETERBATASAN
- QR scan dan Excel memakai library CDN, sehingga koneksi internet diperlukan untuk memuat library.
- Ini adalah prototipe lokal satu perangkat, belum menggunakan server/database bersama.
- Untuk pemakaian produksi multi-user, perlu backend dan database pusat.
