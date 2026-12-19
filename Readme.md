================================================================================
PRODUCT REQUIREMENTS DOCUMENT (PRD) — PERSONAL LIFE OS (DAILYOS / LIFETRACK)
================================================================================

1. INFORMASI PRODUK
--------------------------------------------------------------------------------
- Nama Produk (Sementara) : DailyOS / LifeTrack
- Platform Frontend       : Mobile (iOS & Android via Expo Go / React Native TypeScript)
- Backend API             : Node.js (Express.js / NestJS + TypeScript)
- Database                : MySQL (Tahap 1 offline-first opsional dengan AsyncStorage)
- Tujuan Utama            : Satu aplikasi terpusat untuk mengelola jadwal
                            kuliah-kerja-olahraga, memantau arus kas harian,
                            menjaga jadwal perawatan aset/kendaraan, menyimpan
                            dokumen penting, dan mengevaluasi progres mingguan.
- Target Pengguna         : Pengguna pribadi (mahasiswa sekaligus pekerja aktif)
                            serta proyek unggulan portofolio/CV.

2. ARSITEKTUR FITUR (MODULES & USER STORIES)
--------------------------------------------------------------------------------
A. Home Dashboard (Beranda Harian)
   - Agenda Time Blocking berikutnya (misal: "19:00 - 21:00 Kuliah").
   - Ringkasan pengeluaran hari ini vs batas harian.
   - Quick Action Button (+ Catat Pengeluaran, + Blok Waktu, + Checklist).
   - Peringatan jika ada servis/dokumen mendekati jatuh tempo (H-7).

B. Time Blocking & Rutinitas (Kuliah, Kerja, Olahraga)
   - Timeline Harian: Blok waktu per jam dengan kode warna
     (Biru = Kerja, Ungu = Kuliah, Hijau = Olahraga, Kuning = Pribadi).
   - Recurring Blocks: Jadwal berulang otomatis (misal: Kerja Senin-Jumat).
   - Checklist & Streak: Tandai selesai untuk menambah rekor streak.

C. Keuangan Pribadi (Finance Tracker)
   - Catat transaksi cepat (Pemasukan / Pengeluaran), nominal, kategori, catatan.
   - Pengaturan budget bulanan per kategori.
   - Ringkasan saldo berjalan & persentase pemakaian budget bulan ini.

D. Garasi / Aset & Pengingat Servis
   - Daftar aset (Motor, Laptop, AC, dll.).
   - Parameter pengingat ganda: berdasarkan tanggal (tiap X bulan) atau
     kilometer (tiap X km, khusus kendaraan).
   - Riwayat servis (tanggal, biaya, bengkel/toko, sparepart yang diganti).

E. Vault Dokumen & Info Penting
   - Simpan foto/scan dokumen via kamera/galeri (expo-image-picker):
     STNK, SIM, KTP, Kartu Mahasiswa, Nota Garansi, dll.
   - Metadata: Judul, Kategori, Nomor Referensi, Tanggal Kedaluwarsa.
   - Keamanan tambahan (opsional): Face ID / Touch ID / PIN HP
     (expo-local-authentication).

F. Weekly Review
   - Kartu statistik otomatis tiap akhir pekan (sesi olahraga, % time blocking,
     total pengeluaran minggu ini vs minggu lalu).
   - Radar minggu depan (jadwal servis, tugas, atau dokumen jatuh tempo H-14).
   - Refleksi singkat 3 pertanyaan (Wins, Blocker, Next Focus).

3. STRUKTUR NAVIGASI (5 BOTTOM TABS)
--------------------------------------------------------------------------------
1. Home     : Dashboard ringkas hari ini + tombol aksi cepat.
2. Schedule : Time Blocking harian & checklist rutinitas.
3. Finance  : Catat & pantau pemasukan/pengeluaran.
4. Assets   : Pengingat Servis & Vault Dokumen (segmented tab).
5. Review   : Ringkasan Weekly Review, riwayat refleksi, dan Pengaturan.

4. SKEMA DATABASE (MYSQL)
--------------------------------------------------------------------------------
Tabel: time_blocks
- id (INT, PK, AUTO_INCREMENT)
- title (VARCHAR)
- category (ENUM: 'WORK', 'STUDY', 'WORKOUT', 'PERSONAL')
- date (DATE)
- start_time (TIME)
- end_time (TIME)
- is_completed (BOOLEAN)
- is_recurring (BOOLEAN)
- created_at (TIMESTAMP)

Tabel: transactions
- id (INT, PK, AUTO_INCREMENT)
- type (ENUM: 'INCOME', 'EXPENSE')
- category (VARCHAR)
- amount (DECIMAL(12,2))
- notes (TEXT)
- transaction_date (DATETIME)

Tabel: assets
- id (INT, PK, AUTO_INCREMENT)
- name (VARCHAR)
- type (ENUM: 'VEHICLE', 'ELECTRONIC', 'OTHER')
- current_odometer (INT, NULL)
- created_at (TIMESTAMP)

Tabel: maintenance_logs
- id (INT, PK, AUTO_INCREMENT)
- asset_id (INT, FK -> assets.id)
- service_name (VARCHAR)
- service_date (DATE)
- next_due_date (DATE, NULL)
- next_due_km (INT, NULL)
- cost (DECIMAL(12,2))
- notes (TEXT)

Tabel: documents
- id (INT, PK, AUTO_INCREMENT)
- title (VARCHAR)
- category (VARCHAR)
- reference_number (VARCHAR, NULL)
- file_uri (VARCHAR)
- expiry_date (DATE, NULL)
- notes (TEXT)
- created_at (TIMESTAMP)

Tabel: weekly_reviews
- id (INT, PK, AUTO_INCREMENT)
- week_start_date (DATE)
- week_end_date (DATE)
- total_workout_done (INT)
- total_expense (DECIMAL(12,2))
- wins_note (TEXT)
- blocker_note (TEXT)
- next_focus_note (TEXT)
- created_at (TIMESTAMP)

5. ROADMAP PENGERJAAN
--------------------------------------------------------------------------------
- Sprint 1 : Setup Expo Go (TypeScript + Expo Router), buat navigasi 5 Tab,
             selesaikan UI Home + Time Blocking.
- Sprint 2 : Setup backend Node.js (Express/NestJS) + koneksi MySQL (Prisma /
             Sequelize / mysql2), integrasi API Finance & Pengingat Servis.
- Sprint 3 : Tambahkan fitur Vault Dokumen (kamera/galeri + Face ID lock) dan
             halaman Weekly Review otomatis.
- Sprint 4 : Polish UI, notifikasi lokal (expo-notifications), dan deployment
             backend Node.js + MySQL.