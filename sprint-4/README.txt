KOSKU SPACE
================

Website pengelolaan kos dengan dua jenis penyewaan: Kos Bulanan dan Kos Fleksibel.

TEKNOLOGI YANG DIGUNAKAN
========================
Teknologi inti:
- HTML5: struktur halaman website.
- CSS3: pengaturan tampilan dan tata letak.
- JavaScript: logika aplikasi dan interaksi pengguna.

Framework:
- Tailwind CSS: membantu pengaturan tampilan antarmuka.

Library pendukung (bukan framework):
- Chart.js: grafik pada dashboard/laporan.
- Three.js: visualisasi bangunan dan tur kamar 3D.
- Lucide Icons: ikon antarmuka.

Font:
- Plus Jakarta Sans melalui Google Fonts.

Catatan: Website ini tidak menggunakan framework frontend seperti React, Vue,
atau Angular. Teknologi dan library di atas dipertahankan agar tampilan serta
fitur yang sudah ada tidak berubah.

CARA MENJALANKAN
1. Ekstrak folder Kosku-Space.
2. Buka index.html menggunakan Chrome atau Edge.
3. Gunakan akun demo di bawah.

AKUN DEMO
- Admin: admin@simkos.demo / Admin123
- Pemilik: pemilik@simkos.demo / Pemilik123
- Penghuni: penghuni@simkos.demo / Penghuni123

JENIS SEWA
- Kos Bulanan: tagihan berulang per bulan, jatuh tempo tanggal 10.
- Kos Fleksibel: tanggal masuk dan keluar dicatat; total dihitung dari jumlah hari dikali tarif harian tipe kamar; Admin menandai status pembayaran.

TIPE KAMAR
- Standar: kasur single, lemari, meja belajar, kipas angin, WiFi.
- Superior: kasur queen, AC, kamar mandi dalam, lemari, meja belajar, WiFi.
- Deluxe: kasur king, AC, kamar mandi dalam, Smart TV, lemari, meja kerja, mini fridge, WiFi.

FASILITAS BERSAMA
- Dapur Umum.
- Tempat Santai.

HAK AKSES
- Admin: mengelola seluruh data dan akun Pemilik.
- Pemilik: melihat seluruh data kos (hanya-baca).
- Penghuni: melihat informasi dan tagihan miliknya.

CATATAN
Ini prototype front-end berbasis localStorage. Data hanya tersimpan pada browser/perangkat yang digunakan. OTP dan login sosial merupakan simulasi. Untuk produksi perlu backend, database, autentikasi aman, dan pemeriksaan izin di server.

VISUALISASI 3D (diperbarui)
Bangunan courtyard 2 lantai, 18 kamar (6 per tipe).
- Lantai 1: kiri 6 kamar Standar; kanan dapur umum + tempat makan; belakang kamar mandi umum + gudang; depan taman kecil.
- Lantai 2: kiri 6 kamar Superior; kanan 6 kamar Deluxe; belakang dan depan tempat santai.
- Tombol "Lantai 1 dari atas" / "Lantai 2 dari atas" melepas atap sehingga isi tiap lantai terlihat dari atas.
- Butuh internet untuk memuat three.js dari CDN.

Isi kamar di visualisasi 3D mengikuti tipe:
- Standar: kasur single, lemari, meja belajar + kursi, kipas angin berdiri, router WiFi. Tanpa kamar mandi dalam (memakai KM umum di lantai 1).
- Superior: kasur queen, AC, kamar mandi dalam, lemari, meja belajar + kursi, router WiFi.
- Deluxe: kasur king, AC, kamar mandi dalam, Smart TV, lemari, meja kerja + kursi, mini fridge, router WiFi.
Berlaku di tampak atas per lantai dan di tur kamar.

KAMAR TERISI DI 3D + TANGGAL KELUAR (v6)
Tanggal keluar penghuni
- Kos Fleksibel: tanggal keluar wajib (seperti sebelumnya) dan kini bisa diedit; total sewa dihitung ulang otomatis.
- Kos Bulanan: ada isian "Rencana tanggal keluar (opsional)" saat Tambah Penyewa. Bisa diisi/diubah/dikosongkan lewat Edit data penghuni.
- Tampil di: daftar & profil penghuni (kolom "Keluar" + hitung mundur), detail kamar, dan beranda penghuni.
- Warna hitung mundur: hijau (> 7 hari), kuning (<= 7 hari), merah (hari ini / sudah lewat).

Kamar terisi di visualisasi 3D
- Jendela kamar menyala hangat + tirai ungu (terlihat dari luar bangunan), papan status di dinding sisi pintu.
- Tampak atas per lantai: penghuni berdiri di kamar, selimut berantakan, laptop menyala di meja, cangkir, tas, sepatu.
- Label kamar menampilkan nama depan penghuni dan tanggal keluar. Merah = akan keluar <= 7 hari.
- Tur kamar: penghuni, laptop menyala, tas, sepatu, jaket + kartu info (nama, jenis sewa, masuk, keluar, sisa hari).
- Panel "Status hunian kamar" di bawah 3D: ringkasan terisi/kosong/perbaikan dan daftar penghuni urut tanggal keluar terdekat; klik nama untuk membuka kamarnya.
- Data contoh baru memiliki beberapa tanggal keluar. Jika browser sudah menyimpan data lama, tanggal keluar bisa ditambah lewat Edit data penghuni (atau Reset ke data contoh).

SINKRON DATA KAMAR <-> VISUALISASI 3D (v7)
- Data kamar sekarang 18 kamar, sama dengan bangunan 3D: Standar S01-S06 (Lantai 1), Superior U01-U06 (Lantai 2), Deluxe D01-D06 (Lantai 2).
- Data lama (kamar 101-304, 3 lantai) otomatis dikonversi saat dibuka: 101->S01, 204->U04, 302->D02, dst. Penghuni, pembayaran, dan riwayat ikut dipindahkan; kamar yang kurang dilengkapi (Kosong) sampai 6 per tipe.
- Status kamar selalu mengikuti data penghuni (ada penghuni = Terisi, tidak ada = Kosong). Status Perbaikan tetap.
- Fasilitas kamar mandi mengikuti 3D: Standar = kamar mandi umum, Superior/Deluxe = kamar mandi dalam.
- Tambah/Edit kamar: lantai otomatis sesuai tipe, nomor kamar disarankan otomatis, dan maksimal 6 kamar per tipe (sesuai bangunan 3D).
- Denah kamar & dropdown 3D diurutkan Standar, Superior, Deluxe.

FASILITAS UMUM SESUAI VISUALISASI 3D (v8)
Menu Fasilitas kini berisi 8 fasilitas bersama, sama dengan yang ada di 3D:
Dapur Umum, Tempat Makan, Tempat Santai, Taman Kecil, Kamar Mandi Umum, Gudang, Halaman Tengah, serta Gerbang & Area Parkir.
- Setiap kartu menampilkan lokasi di bangunan, isi/perlengkapan, jam operasional, tata tertib, dan tombol "Lihat di visualisasi 3D".
- Data lama (hanya Dapur Umum & Tempat Santai) otomatis dilengkapi; fasilitas tambahan buatan sendiri tetap dipertahankan.
- Di 3D, denah Lantai 1 kini juga diberi label Halaman Tengah dan Area Parkir.
- Ilustrasi baru di folder assets: tempat-makan, taman-kecil, km-umum, gudang, halaman-tengah, parkir (.svg).

FASILITAS <-> VISUALISASI 3D TERHUBUNG, SEMUA BISA DIKLIK (v9)
Dari menu Fasilitas Umum
- Tombol "Lihat di visualisasi 3D" (dan klik gambar fasilitas) langsung membawa ke fasilitas yang dituju: lantai otomatis berpindah (Lantai 1 / Lantai 2), kamera terbang ke fasilitas itu, area fasilitas berkedip ungu, dan kartu info muncul.
- Di kartu info 3D ada tombol "Detail & tata tertib" untuk kembali ke kartu fasilitas tersebut (otomatis digulir dan disorot).

Di visualisasi 3D, semuanya bisa diklik
- Kamar (18 kamar, termasuk labelnya): klik untuk masuk tur interior kamar. Bisa dari tampilan seluruh bangunan, Lantai 1, maupun Lantai 2.
- Fasilitas: Dapur Umum, Tempat Makan, Tempat Santai, Taman Kecil, Kamar Mandi Umum, Gudang, Halaman Tengah (termasuk tangga), Gerbang & Area Parkir. Klik objeknya atau labelnya untuk fokus + kartu info.
- Arahkan kursor: objek yang bisa diklik menyala dan muncul keterangan singkat; kursor berubah jadi tangan.
- Tombol/kartu di bawah 3D: deretan tombol fasilitas, serta kartu Lantai 1, Lantai 2, Halaman tengah, dan Area depan juga bisa diklik.
- Tombol ↻, Tampak depan, Tampak atas, atau Bangunan melepas fokus dan mengembalikan kamera ke tampilan awal.


PERBAIKAN LOGIN SOSIAL + GAMBAR KAMAR (v10)
Login Google / Facebook / HP baru tidak lagi langsung punya kamar
- Sebelumnya akun yang belum punya data penghuni otomatis diberi kamar U04 (atau penghuni pertama). Cadangan itu dihapus.
- Kamar hanya muncul bila akun terhubung ke data penghuni: email atau nomor HP cocok dengan data penghuni yang didaftarkan Admin.
- Akun demo tetap berjalan: penghuni@simkos.demo dan HP 0833-3333-3333 terhubung ke kamar U04.
- Akun yang belum terdaftar melihat "Kamar Anda: Belum ada", "Belum ada tagihan", dan pesan agar menghubungi Admin. Halaman Kamar dan Pembayaran juga menampilkan pesan yang sama.
- Agar akun Google/Facebook mendapat kamar: Admin menambah penyewa dengan email akun itu (contoh simulasi: demo.google@simkos.demo, demo.facebook@simkos.demo).

Gambar kamar di Data Kamar disamakan dengan visualisasi 3D
- assets/kamar-standar.svg, kamar-superior.svg, kamar-deluxe.svg dibuat ulang sebagai denah tampak atas dengan koordinat, warna, dan perabot yang sama dengan tur interior 3D (visualisasi3d.js, fungsi buildTour).
- Standar: kasur single, lemari + router, meja belajar + kursi, kipas berdiri, tanpa kamar mandi dalam.
- Superior: kasur queen + 2 nakas, AC, kamar mandi dalam, lemari, meja belajar, sofa + meja kopi.
- Deluxe: kasur king + 2 nakas, AC, Smart TV, mini fridge, kamar mandi dalam, meja kerja, sofa + meja kopi.


PERBAIKAN HASIL UJI (v11)
- PH-05 / PH-07 (nama dan deposit tidak tersimpan): penyebabnya kolom Email di form Edit Penghuni berstatus wajib, sedangkan penghuni contoh tidak punya email, sehingga tombol Simpan diblokir validasi browser tanpa pesan. Email kini opsional (boleh kosong), dan email yang sama dengan penghuni lain ditolak dengan pesan jelas. Nama, HP, deposit, dan tanggal keluar tersimpan ke data kamar dan localStorage.
- PH-10 (filter Menunggak): tombol filter kini menampilkan jumlah, mis. "Menunggak (2)". Di atas tabel ada keterangan "Menampilkan X dari Y penghuni", tiap baris punya atribut data-status dan data-kamar, dan ada pesan khusus bila tidak ada yang menunggak. Status memakai satu sumber yang sama dengan tagihan.
  Catatan: status Menunggak hanya muncul bila tanggal sudah lewat tanggal 10 dan tagihan bulan ini belum dibayar (pada data contoh: S03 dan U04).
- LP-03 (unduh CSV di file://): tautan unduhan kini dipasang ke halaman sebelum diklik, ada pesan konfirmasi, dan bila browser tetap memblokir, isi CSV ditampilkan di jendela agar bisa disalin.
