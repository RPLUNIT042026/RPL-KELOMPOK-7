# Black Box dan White Box

**Aplikasi: Kosku Space (Sistem Informasi Manajemen Kos, versi v9)**

## 1. Black Box

Black box menguji fungsi aplikasi dari sisi pengguna, hanya melihat input dan output tanpa memperhatikan kode program. Teknik yang dipakai adalah *equivalence partitioning* dan *boundary value analysis*.

Akun uji: Admin `admin@simkos.demo` / `Admin123`, Pemilik `pemilik@simkos.demo` / `Pemilik123`, Penghuni `penghuni@simkos.demo` / `Penghuni123`. Kode OTP demo `123456`.

Catatan pelaksanaan: seluruh kasus dijalankan pada kode asli v9 di Node.js, bukan klik langsung di peramban. Kasus 1–5 dan 7–29 memanggil fungsi `script.js` dengan DOM tiruan dan data contoh bawaan, sehingga pesan pada kolom Hasil Aktual adalah pesan yang benar-benar dikeluarkan kode. Kasus 30–35 memanggil `visualisasi3d.js` dengan three.js tiruan, sehingga yang terbukti adalah logikanya (lantai, fokus, kartu info, sorotan, klik). Kasus 6 diperiksa pada atribut form di `index.html`. Tampilan visual 3D (animasi kamera, warna sorotan) dan validasi bawaan peramban sebaiknya tetap dilihat langsung di Chrome atau Edge.

| No | Fitur | Skenario / Input | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Login | admin@simkos.demo, sandi Admin123 | Masuk sebagai Admin | Masuk sebagai admin (Administrator Kosku Space) | Berhasil |
| 2 | Login | pemilik@simkos.demo, sandi Pemilik123 | Masuk sebagai Pemilik | Masuk sebagai pemilik (Pemilik Kos) | Berhasil |
| 3 | Login | penghuni@simkos.demo, sandi Penghuni123 | Masuk sebagai Penghuni | Masuk sebagai penghuni (Penghuni Kos) | Berhasil |
| 4 | Login | admin@simkos.demo, sandi salah123 | Muncul pesan "Email atau kata sandi salah" | Muncul pesan "Email atau kata sandi salah. Jika belum punya akun, silakan daftar sebagai Penghuni." | Berhasil |
| 5 | Login | ADMIN@SIMKOS.DEMO (huruf besar), sandi Admin123 | Email tidak peka huruf besar-kecil, berhasil masuk | Masuk sebagai admin (Administrator Kosku Space) | Berhasil |
| 6 | Login | Email dan sandi dikosongkan | Form menolak, kolom wajib diisi | Kolom email dan sandi memiliki atribut `required` di `index.html`, sehingga peramban menolak pengiriman form kosong | Berhasil |
| 7 | Login | admin@simkos.demo, sandi admin123 (beda huruf kecil) | Sandi peka huruf besar-kecil, ditolak | Muncul pesan "Email atau kata sandi salah..." | Berhasil |
| 8 | Registrasi | Nama Budi, email baru, sandi abcd, konfirmasi abcd | Akun Penghuni tersimpan, pesan sukses | Akun tersimpan dengan peran penghuni dan muncul pesan "Akun Penghuni berhasil dibuat. Silakan masuk." | Berhasil |
| 9 | Registrasi | Sandi abcd, konfirmasi abce | Muncul pesan sandi tidak sama | Muncul pesan "Kata sandi dan ulangi kata sandi belum sama." | Berhasil |
| 10 | Registrasi | Email admin@simkos.demo (sudah terdaftar) | Muncul pesan email sudah terdaftar | Muncul pesan "Email ini sudah terdaftar. Silakan masuk menggunakan akun tersebut." | Berhasil |
| 11 | Login HP | 0812 3456 7890 | Lanjut ke langkah OTP | Muncul pesan "Kode OTP terkirim. Pada mode demo, kodenya 123456." | Berhasil |
| 12 | Login HP | +62 812-3456-7890 (format internasional) | Dinormalkan, lanjut ke langkah OTP | Muncul pesan "Kode OTP terkirim..." | Berhasil |
| 13 | Login HP | 0812345678 (9 digit, batas bawah valid) | Lanjut ke langkah OTP | Muncul pesan "Kode OTP terkirim..." | Berhasil |
| 14 | Login HP | 081234567 (8 digit, di bawah batas) | Ditolak, nomor tidak valid | Muncul pesan "Nomor HP tidak valid. Contoh: 0812 3456 7890." | Berhasil |
| 15 | Login HP | 0812345678901 (12 digit, batas atas valid) | Lanjut ke langkah OTP | Muncul pesan "Kode OTP terkirim..." | Berhasil |
| 16 | Login HP | 081234567890123 (14 digit, di atas batas) | Ditolak, nomor tidak valid | Muncul pesan "Nomor HP tidak valid. Contoh: 0812 3456 7890." | Berhasil |
| 17 | Login HP | 0712345678 (bukan awalan 8) dan `abc` | Ditolak, nomor tidak valid | Keduanya muncul pesan "Nomor HP tidak valid..." | Berhasil |
| 18 | OTP | Kode 123456 | Masuk sebagai Penghuni | Masuk sebagai penghuni dan muncul "Berhasil masuk dengan nomor HP (mode demo)." | Berhasil |
| 19 | OTP | Kode 000000 | Muncul pesan kode OTP salah | Muncul pesan "Kode OTP salah. Pada mode demo gunakan 123456." | Berhasil |
| 20 | Tambah kamar | Nomor S01 (sudah ada) | Muncul pesan kamar sudah ada | Muncul pesan "Kamar S01 sudah ada" | Berhasil |
| 21 | Tambah kamar | Kamar Standar baru saat sudah ada 6 | Ditolak, tipe sudah penuh | Muncul pesan "Kamar tipe Standar sudah 6 (penuh) sesuai bangunan 3D." | Berhasil |
| 22 | Tambah kamar | Harga 0 (batas bawah, lapis validasi kode) | Ditolak, nomor dan harga harus valid | Muncul pesan "Nomor kamar dan harga harus valid." | Berhasil |
| 23 | Tambah kamar | Login Pemilik mencoba menambah kamar | Ditolak, khusus Admin | Muncul pesan "Akses ditolak. Hanya Admin yang dapat mengelola data." | Berhasil |
| 24 | Tambah kamar | Kamar baru S06X (slot Standar tersedia) | Kamar tersimpan | Muncul pesan "Kamar S06X berhasil ditambahkan" | Berhasil |
| 25 | Tambah penghuni | Fleksibel, kamar U03 (Superior), masuk 2026-12-20, keluar 2026-12-27 | Total 7 hari x Rp50.000 = Rp350.000, kamar menjadi Terisi | Tersimpan 7 hari, total Rp350.000, kamar U03 berstatus Terisi, akun login dibuat | Berhasil |
| 26 | Tambah penghuni | Fleksibel, tanggal keluar sama dengan tanggal masuk | Ditolak, keluar harus setelah masuk | Muncul pesan "Tanggal keluar harus setelah tanggal masuk." | Berhasil |
| 27 | Tambah penghuni | Bulanan, rencana keluar hari ini | Ditolak, harus setelah hari ini | Muncul pesan "Tanggal keluar harus setelah hari ini." | Berhasil |
| 28 | Tambah penghuni | Email admin@simkos.demo | Ditolak, email milik Admin/Pemilik | Muncul pesan "Email sudah digunakan akun Admin/Pemilik. Gunakan email lain." | Berhasil |
| 29 | Check-out | Check-out penghuni Rina Lestari (kamar S01) | Penghuni dihapus, kamar kembali Kosong | Muncul "Check-out Rina Lestari selesai", kamar S01 berstatus Kosong | Berhasil |
| 30 | Fasilitas ke 3D | Klik "Lihat di visualisasi 3D" pada Dapur Umum | Halaman 3D terbuka di Lantai 1, kamera fokus ke dapur, kartu info tampil | Tombol Lantai 1 aktif, keterangan "Dapur Umum · Lantai 1 · tampak dari atas", kartu info Dapur Umum tampil | Berhasil |
| 31 | Fasilitas ke 3D | Klik "Lihat di visualisasi 3D" pada Tempat Santai | Otomatis pindah ke Lantai 2 dan fokus ke tempat santai | Tombol Lantai 2 aktif, keterangan "Tempat Santai · Lantai 2 · tampak dari atas" | Berhasil |
| 32 | Visualisasi 3D | Klik kamar S01 (atau labelnya) | Masuk tur interior kamar S01 | Keterangan berubah menjadi "Tur interior · Kamar S01 · Standar" | Berhasil |
| 33 | Visualisasi 3D | Klik area Gudang, lalu tombol "Detail & tata tertib" | Area disorot, kartu info tampil, lalu kembali ke menu Fasilitas pada kartu Gudang | Kartu info Gudang tampil; tombol detail membuka halaman Fasilitas dan menandai kartu `gudang` untuk digulir dan disorot | Berhasil |
| 34 | Visualisasi 3D | Arahkan kursor ke kamar atau fasilitas | Objek menyala, muncul keterangan singkat, kursor berubah tangan | Muncul keterangan "Dapur Umum · klik untuk fokus", kotak area menyala dengan garis tepi tampil, dan padam saat kursor keluar | Berhasil |
| 35 | Visualisasi 3D | Geser mouse untuk memutar tampilan | Kamera berputar dan tidak memicu klik | Setelah digeser lalu dilepas, tampilan tetap di denah Lantai 1 dan tidak masuk tur kamar | Berhasil |

**Kesimpulan:** Seluruh 35 kasus uji sudah dijalankan dan seluruhnya sesuai dengan hasil yang diharapkan, sehingga fungsi login, registrasi, login HP dan OTP, pengelolaan kamar dan penghuni, check-out, pembatasan hak akses, serta klik dan fokus pada visualisasi 3D berjalan sesuai dengan kebutuhan. Tampilan visual 3D masih perlu dicek langsung di peramban.

## 2. White Box

White box menguji struktur logika di dalam kode. Teknik yang dipakai adalah **basis path testing**. Fungsi yang diuji adalah **validasi form Tambah Pembayaran** (`savePayment`) pada file `script.js`, karena memiliki banyak percabangan dan menentukan status Lunas atau Sebagian.

### 2.1 Kode Program yang Diuji

Kode asli fungsi `savePayment`. Nomor pada komentar sesuai dengan node pada flowgraph.

```
function savePayment(e) {
  e.preventDefault();                                          // node 1
  if (!requireAdmin()) return;                                 // node 2 (return = node 3)
  const t = store.tenants.find(x => x.id === document.getElementById('ap-tenant').value);   // node 4
  if (!t) return notify('Data penghuni tidak ditemukan.', false);                           // node 5 (return = node 6)
  const g = tagihan(t);
  const nominal = Number(document.getElementById('ap-nom').value);                          // node 7
  if (!Number.isFinite(nominal) || nominal <= 0)               // node 8 dan node 9
    return notify('Masukkan jumlah pembayaran yang valid.', false);                         // node 10
  if (nominal > g.sisa)                                        // node 11
    return notify(`Pembayaran melebihi sisa tagihan ${formatRp(g.sisa)}. Data tidak disimpan.`, false);   // node 12
  const status = nominal === g.sisa ? 'Lunas' : 'Sebagian';    // node 13 (Lunas = node 14, Sebagian = node 15)
  catatBayar(t, nominal, status);
  store.adminActivities.unshift({ title: `Pembayaran kamar ${t.kamar} diterima`, sub: `${hariIni()} • ${formatRp(nominal)} (${status})`, icon: 'wallet' });
  hideModal(); renderView(); notify(`Pembayaran ${formatRp(nominal)} berhasil dicatat.`);   // node 16
}                                                              // node 17 (selesai)
```

### 2.2 Flowgraph

![Flowgraph validasi form tambah pembayaran](flowgraph.png)

Node berwarna krem dengan garis cokelat adalah node keputusan (predicate): node 2, 5, 8, 9, 11, dan 13. Garis dari node 3, 6, 10, dan 12 menuju node 17 (selesai) adalah keluar lebih awal (`return`).

| Node | Keterangan |
| ---- | ---------- |
| 1 | Mulai, cegah submit bawaan form |
| 2 | Keputusan: pengguna bukan Admin? |
| 3 | Pesan akses ditolak, keluar |
| 4 | Cari penghuni yang dipilih |
| 5 | Keputusan: penghuni tidak ditemukan? |
| 6 | Pesan data penghuni tidak ditemukan, keluar |
| 7 | Hitung tagihan dan baca nominal |
| 8 | Keputusan: nominal bukan angka? |
| 9 | Keputusan: nominal kurang dari atau sama dengan 0? |
| 10 | Pesan jumlah pembayaran tidak valid, keluar |
| 11 | Keputusan: nominal melebihi sisa tagihan? |
| 12 | Pesan melebihi sisa tagihan, keluar |
| 13 | Keputusan: nominal sama dengan sisa tagihan? |
| 14 | Status Lunas |
| 15 | Status Sebagian |
| 16 | Catat pembayaran, perbarui tampilan, pesan sukses |
| 17 | Selesai |

### 2.3 Cyclomatic Complexity

- Jumlah node (N) = 17
- Jumlah edge (E) = 22
- Jumlah node keputusan (P) = 6

Rumus 1: V(G) = E - N + 2 = 22 - 17 + 2 = **7**

Rumus 2: V(G) = P + 1 = 6 + 1 = **7**

Jadi terdapat **7 jalur independen** yang harus diuji.

### 2.4 Basis Path

| Jalur | Urutan Node | Keterangan |
| ----- | ----------- | ---------- |
| 1 | 1-2-3-17 | Bukan Admin |
| 2 | 1-2-4-5-6-17 | Penghuni tidak ditemukan |
| 3 | 1-2-4-5-7-8-10-17 | Nominal bukan angka |
| 4 | 1-2-4-5-7-8-9-10-17 | Nominal 0 atau negatif |
| 5 | 1-2-4-5-7-8-9-11-12-17 | Nominal melebihi sisa tagihan |
| 6 | 1-2-4-5-7-8-9-11-13-14-16-17 | Nominal sama dengan sisa, status Lunas |
| 7 | 1-2-4-5-7-8-9-11-13-15-16-17 | Nominal kurang dari sisa, status Sebagian |

### 2.5 Kasus Uji Basis Path

Data awal: penghuni Sari Wulandari (kamar S03, ID `PS03`, Kos Bulanan), sisa tagihan Rp650.000. Setiap jalur dijalankan pada kode asli dengan kondisi data yang sama.

| Jalur | Data Uji | Hasil yang Diharapkan | Hasil Aktual | Status |
| ----- | -------- | --------------------- | ------------------------------------ | ------ |
| 1 | Login sebagai Penghuni, nominal 650000 | Ditolak, pesan akses ditolak | Muncul "Akses ditolak. Hanya Admin yang dapat mengelola data." | Berhasil |
| 2 | Admin, ID penghuni tidak ada | Pesan data penghuni tidak ditemukan | Muncul "Data penghuni tidak ditemukan." | Berhasil |
| 3 | Admin, PS03, nominal `abc` (tidak dapat diketik pada kolom `type=number`, maka fungsi dipanggil langsung) | Pesan jumlah pembayaran tidak valid | Muncul "Masukkan jumlah pembayaran yang valid." | Berhasil |
| 4 | Admin, PS03, nominal 0 dan nominal -50000 | Pesan jumlah pembayaran tidak valid | Keduanya muncul "Masukkan jumlah pembayaran yang valid." dan tidak ada pembayaran baru | Berhasil |
| 5 | Admin, PS03, nominal 650001 (sisa + 1) | Pesan melebihi sisa tagihan, data tidak disimpan | Muncul "Pembayaran melebihi sisa tagihan Rp 650.000. Data tidak disimpan." dan sisa tetap Rp650.000 | Berhasil |
| 6 | Admin, PS03, nominal 650000 (sama dengan sisa) | Pembayaran tersimpan, status Lunas | Muncul "Pembayaran Rp 650.000 berhasil dicatat.", status tagihan Lunas, sisa Rp0 | Berhasil |
| 7 | Admin, PS03, nominal 300000 (kurang dari sisa) | Pembayaran tersimpan, status Sebagian | Muncul "Pembayaran Rp 300.000 berhasil dicatat.", status tagihan Sebagian, sisa Rp350.000 | Berhasil |

**Kesimpulan:** Ketujuh jalur independen sudah diuji dan seluruhnya menghasilkan keluaran sesuai dengan yang diharapkan, sehingga seluruh jalur logika pada validasi form Tambah Pembayaran telah teruji.

## 3. Perbandingan Singkat

| Aspek | Black Box | White Box |
| ----- | --------- | --------- |
| Fokus | Fungsi dan keluaran | Struktur dan alur kode |
| Yang diketahui penguji | Input dan output saja | Kode program |
| Teknik di sini | Equivalence partitioning, boundary value | Basis path, cyclomatic complexity |
| Contoh di aplikasi | Login, tambah kamar, tambah penghuni, visualisasi 3D | Validasi form tambah pembayaran |
