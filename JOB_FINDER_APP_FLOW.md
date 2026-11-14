# Job Finder --- Application Flow

> Dokumen ini menjelaskan alur pengguna, perilaku utama, dan batasan MVP
> aplikasi Job Finder.
>
> **Status:** Disetujui sebagai dasar implementasi MVP\
> **Arsitektur:** Frontend-only, local-first\
> **Deployment:** Web application

## 1. Ringkasan Produk

Job Finder adalah aplikasi web personal yang membantu pengguna menemukan
lowongan pekerjaan yang relevan dengan kualifikasi dalam CV mereka.

Pengguna mengunggah CV, meminta aplikasi mencari lowongan, melihat hasil
pencocokan, lalu memilih untuk melamar atau memperbaiki CV. Sistem
menggunakan rule-based matching (tanpa AI) untuk membandingkan profil CV
dengan persyaratan lowongan.

### Tujuan utama

1.  Mengumpulkan lowongan dari sumber yang didukung.
2.  Menyatukan lowongan ke dalam format data yang konsisten.
3.  Membandingkan persyaratan lowongan dengan profil CV pengguna.
4.  Mengurutkan dan menjelaskan rekomendasi lowongan.
5.  Membantu pengguna memperbaiki penyajian CV tanpa mengarang
    pengalaman atau kualifikasi.
6.  Mengarahkan pengguna ke halaman lamaran resmi perusahaan.

### Keputusan MVP

---

Area Keputusan

---

Platform Web application

Arsitektur Modular frontend, local-first

Backend Tidak digunakan pada MVP

Penyimpanan IndexedDB melalui Dexie.js

CV matching Rule-based, tanpa AI

Job collection Automatic dan manual

CV input PDF dan DOCX

Authentication Tidak diperlukan

Application submission Pengguna melamar melalui situs
sumber/perusahaan

Deployment Static hosting
-----------------------------------------------------------------------

## 2. Alur Utama Pengguna

Alur inti aplikasi:

**Upload CV → Review CV Profile → Find Matching Jobs → Collect Jobs →
Match & Rank → Review Recommendations → Apply atau Improve CV →
Re-match**

### Tahap 1 --- Upload CV

Pengguna membuka halaman **My CV** dan mengunggah CV dalam format PDF
atau DOCX.

Sistem: - Memvalidasi tipe dan ukuran file. - Mengekstrak teks dari
dokumen. - Mengidentifikasi informasi yang relevan. - Membentuk profil
CV terstruktur.

Informasi yang diekstrak dapat mencakup: - Informasi kontak dan profil
profesional. - Skills. - Work experience. - Education. - Projects. -
Certifications. - Languages.

Hasil parsing tidak boleh langsung dianggap selalu benar. Pengguna harus
dapat memeriksa dan mengoreksi data yang diekstrak.

### Tahap 2 --- Review CV Profile

Sebelum pencarian pertama, pengguna melihat hasil ekstraksi dalam bentuk
profil terstruktur.

Pengguna dapat: - Mengoreksi informasi yang salah. - Menambahkan skill
atau pengalaman yang terlewat. - Menghapus informasi yang tidak
relevan. - Menyimpan profil sebagai versi CV.

Setelah profil disimpan, pengguna dapat memulai pencarian pekerjaan.

### Tahap 3 --- Find Matching Jobs

Pengguna menekan tombol **Find Matching Jobs**.

Aplikasi menjalankan proses berikut: 1. Memuat CV profile aktif dan
preferensi pencarian. 2. Memeriksa sumber lowongan yang diaktifkan. 3.
Mengumpulkan lowongan dari sumber yang dapat diakses dengan metode yang
diizinkan. 4. Memasukkan lowongan manual yang telah ditambahkan
pengguna. 5. Menormalisasi data lowongan. 6. Mendeteksi dan menghindari
duplikasi. 7. Menyimpan lowongan baru atau memperbarui data yang
berubah. 8. Menjalankan matching engine terhadap CV profile aktif. 9.
Menyimpan hasil pencocokan. 10. Menampilkan rekomendasi kepada pengguna.

Tampilkan status proses, jumlah lowongan yang ditemukan, sumber yang
berhasil diproses, dan sumber yang mengalami error.

### Tahap 4 --- Job Recommendations

Aplikasi menampilkan daftar lowongan yang telah dicocokkan dengan CV.

Daftar diurutkan berdasarkan match score tertinggi secara default.
Pengguna tetap dapat: - Mencari berdasarkan judul atau perusahaan. -
Memfilter berdasarkan lokasi, remote/hybrid/on-site, tipe pekerjaan,
sumber, tanggal, dan rentang skor. - Mengurutkan berdasarkan skor,
tanggal, atau relevansi. - Membuka detail lowongan. - Menyimpan
lowongan.

Semua kelompok skor tetap dapat dilihat. Lowongan dengan skor rendah
tidak otomatis dihapus atau disembunyikan.

#### Kategori rekomendasi awal

Score Kategori Saran tindakan

---

80--100 Strong Match Apply
60--79 Partial Match Review dan pertimbangkan Improve CV
0--59 Low Match Consider Skipping

Rentang tersebut adalah nilai awal untuk MVP dan harus dievaluasi
menggunakan hasil pengujian. Skor bukan probabilitas diterima kerja dan
bukan jaminan bahwa pengguna memenuhi seluruh persyaratan.

### Tahap 5 --- Job Detail dan Match Analysis

Ketika pengguna memilih lowongan, aplikasi menampilkan dua kelompok
informasi.

**Job Information** - Job title. - Company. - Location dan work
arrangement. - Employment type. - Salary jika tersedia. - Job
description. - Responsibilities. - Requirements. - Tanggal posting jika
tersedia. - Sumber dan tautan lowongan asli.

**Your Match Analysis** - Overall match score. - Matched skills. -
Missing skills. - Required criteria yang terpenuhi atau belum
terpenuhi. - Experience compatibility. - Education/language
compatibility jika relevan. - Alasan utama hasil pencocokan. - Saran
tindakan.

Aplikasi harus membedakan: - **Not found in CV:** informasi tidak
ditemukan dalam CV. - **Confirmed missing:** pengguna telah
mengonfirmasi bahwa kualifikasi tersebut memang belum dimiliki. -
**Unknown:** informasi belum cukup untuk menentukan kecocokan.

Jangan menyimpulkan bahwa pengguna tidak memiliki suatu skill hanya
karena skill tersebut tidak tertulis di CV.

### Tahap 6A --- Apply

Jika pengguna memutuskan melamar: 1. Pengguna menekan **Apply Now**. 2.
Aplikasi membuka tautan lamaran asli dari perusahaan atau platform
sumber. 3. Aplikasi dapat meminta pengguna mengonfirmasi bahwa mereka
telah mengirim lamaran. 4. Jika dikonfirmasi, aplikasi membuat atau
memperbarui application record dengan status `applied`. 5. Pengguna
dapat memperbarui status lamaran secara manual.

MVP tidak mengirim lamaran otomatis, tidak mengisi formulir pihak ketiga
secara otomatis, dan tidak mengklaim bahwa lamaran berhasil dikirim
hanya karena tautan dibuka.

### Tahap 6B --- Improve CV

Jika pengguna memilih **Improve My CV**, aplikasi menampilkan
rekomendasi berdasarkan perbandingan CV dan job description.

Contoh rekomendasi: - Skill relevan ada dalam profil CV tetapi belum
ditampilkan dengan jelas pada bagian yang sesuai. - Pengalaman atau
proyek relevan dapat dijelaskan dengan lebih spesifik. - Keyword relevan
dari job description belum ditemukan dalam CV. - Informasi penting pada
CV belum lengkap atau belum terstruktur.

Pengguna dapat mengedit profil atau konten CV secara manual, lalu
menyimpan hasilnya sebagai versi baru.

**Batasan integritas CV:** aplikasi tidak boleh menyarankan pengguna
mengaku memiliki skill, pengalaman, sertifikasi, atau pendidikan yang
sebenarnya tidak dimiliki. Keyword hanya boleh ditambahkan jika sesuai
dengan fakta dan pengalaman pengguna.

### Tahap 7 --- Update CV dan Re-match

Setelah CV diperbarui: 1. Pengguna menyimpan versi CV baru. 2. Versi
baru menjadi profil aktif jika dipilih pengguna. 3. Pengguna menekan
**Find Matching Jobs** atau **Re-match Jobs**. 4. Matching engine
menghitung ulang skor menggunakan CV versi baru. 5. Aplikasi menyimpan
hasil matching dengan referensi ke versi CV yang digunakan. 6. Pengguna
dapat membandingkan hasil antarversi CV.

Contoh:

Job CV v1 CV v2

---

Backend Developer 65% 92%
Golang Engineer 72% 95%
Frontend Developer 80% 78%

Perbandingan hanya valid jika lowongan yang dibandingkan memiliki data
dan persyaratan yang sebanding. Perubahan skor tidak menjamin
peningkatan peluang diterima.

## 3. Diagram Alur Pengguna

```mermaid
flowchart TD
    A[User opens Job Finder] --> B[Upload CV]
    B --> C[Parse CV]
    C --> D[Review and edit CV profile]
    D --> E[Save CV version]
    E --> F[Click Find Matching Jobs]
    F --> G[Collect jobs from enabled sources]
    G --> H[Normalize and deduplicate]
    H --> I[Save jobs locally]
    I --> J[Run rule-based matching]
    J --> K[Display ranked recommendations]
    K --> L[Open job detail and match analysis]
    L --> M{User decision}
    M -->|Apply| N[Open original application URL]
    N --> O[User confirms application]
    O --> P[Track application]
    M -->|Improve CV| Q[Show improvement suggestions]
    Q --> R[User edits CV]
    R --> S[Save new CV version]
    S --> T[Re-match jobs]
    T --> K
```

## 4. Job Collection: Automatic dan Manual

Job collection memiliki dua jalur.

### 4.1 Automatic collection

Aplikasi menyediakan source adapters untuk sumber yang mendukung
pengambilan data secara sah dan teknis.

Prioritas integrasi: 1. API resmi atau API publik yang diizinkan. 2.
RSS/feed atau endpoint publik yang memang disediakan untuk konsumsi
data. 3. Integrasi lain yang secara eksplisit diizinkan oleh sumber.

Sumber target produk: - LinkedIn. - Glints. - Indeed. - Remote OK. - We
Work Remotely. - Wellfound.

Daftar target tidak berarti seluruh sumber pasti dapat diintegrasikan
secara otomatis. Setiap sumber harus diverifikasi berdasarkan API,
akses, autentikasi, CORS, rate limit, dan Terms of Service. Jangan
melewati login, CAPTCHA, paywall, atau proteksi anti-bot.

Karena MVP berjalan di browser: - Pengumpulan berjalan ketika aplikasi
aktif. - Pengumpulan dapat dipicu saat aplikasi dibuka atau melalui
tombol refresh. - Interval otomatis hanya berjalan selama
halaman/aplikasi tetap aktif. - Proses tidak dijamin berjalan ketika
browser ditutup. - Per-source cooldown dan retry harus diterapkan.

Jika browser tidak dapat mengakses sumber secara langsung karena CORS
atau pembatasan lain, tandai sumber sebagai unsupported/temporarily
unavailable dan sediakan metode manual. Jangan menganggap proxy publik
sebagai solusi produksi yang aman.

### 4.2 Manual collection

Pengguna dapat menambahkan lowongan melalui: - Paste job description. -
Input informasi lowongan melalui form. - Paste URL lowongan.

Untuk URL import, aplikasi hanya boleh mengambil konten melalui metode
yang diizinkan dan dapat diakses browser. Jika pengambilan URL gagal,
pengguna dapat menempelkan job description dan mengisi informasi penting
secara manual.

### 4.3 Normalisasi dan deduplikasi

Setiap adapter menghasilkan normalized job object dengan struktur
konsisten.

Contoh:

```javascript
{
  id: "internal-uuid",
  source: "remoteok",
  sourceId: "source-job-id",
  title: "Backend Developer",
  company: "Example Company",
  description: "Job description...",
  requirements: [],
  skills: [],
  location: "Remote",
  employmentType: "full-time",
  salary: {
    min: null,
    max: null,
    currency: "USD"
  },
  url: "https://example.com/jobs/123",
  postedAt: null,
  collectedAt: "2026-11-10T00:00:00.000Z"
}
```

Gunakan kombinasi `source + sourceId` sebagai identitas eksternal bila
tersedia. Untuk lowongan manual atau sumber tanpa ID stabil, gunakan URL
canonical dan pemeriksaan kemiripan atribut sebagai fallback. Jangan
menghapus dua lowongan hanya karena judulnya sama.

## 5. Rule-based Matching

Matching engine membandingkan CV profile dengan normalized job data.
Engine harus menjadi modul domain murni, terpisah dari React, IndexedDB,
dan source adapters.

### Kriteria awal

Kriteria Bobot awal

---

Skills 35%
Experience 30%
Education 15%
Language 20%
Total 100%

Bobot hanya dihitung dari kriteria yang relevan dan memiliki data yang
cukup. Kriteria yang tidak tersedia harus ditandai unknown, bukan
otomatis dianggap gagal atau cocok.

### Jenis persyaratan

- Required / mandatory.
- Preferred / nice-to-have.
- Minimum experience.
- Seniority.
- Education.
- Language.
- Location dan work arrangement.

Persyaratan mandatory perlu ditampilkan terpisah dari skor agregat. Skor
tinggi tidak boleh menutupi kegagalan pada syarat wajib yang benar-benar
telah dikonfirmasi.

### Hasil matching

```javascript
{
  id: "match-uuid",
  jobId: "job-uuid",
  cvProfileId: "cv-version-uuid",
  score: 78,
  recommendation: "improve_cv",
  matchedSkills: ["Golang", "PostgreSQL"],
  missingSkills: ["Redis", "Docker"],
  unknownRequirements: [],
  reasons: [
    "Strong overlap in backend skills",
    "Relevant experience was identified",
    "Some preferred skills were not found in the CV"
  ],
  calculatedAt: "2026-11-10T00:00:00.000Z"
}
```

`missingSkills` harus diinterpretasikan sebagai skill yang tidak
ditemukan dalam data CV, bukan bukti bahwa pengguna tidak memilikinya.

## 6. Halaman Aplikasi

---

Route Halaman Tanggung jawab

---

`/` Dashboard Ringkasan CV,
pencarian, dan
rekomendasi

`/cv` My CV Upload, review, edit,
dan versioning CV

`/discover` Discover Jobs Hasil pencarian dan
filter lowongan

`/jobs/:id` Job Detail Deskripsi dan match
analysis

`/recommendations` Recommendations Lowongan yang diurutkan
berdasarkan kecocokan

`/saved` Saved Jobs Lowongan yang disimpan

`/applications` Applications Pelacakan lamaran
manual

`/preferences` Preferences Preferensi pekerjaan
dan sumber

`/sources` Job Sources Konfigurasi dan status
sumber

`/settings` Settings Storage, export, dan
import data
-----------------------------------------------------------------------

## 7. Data yang Disimpan Secara Lokal

Gunakan IndexedDB melalui Dexie.js.

Store Isi

---

`jobs` Lowongan yang dikumpulkan atau diimpor
`cvProfiles` Versi CV dan profil terstruktur
`matchResults` Hasil matching per job dan CV version
`savedJobs` Lowongan yang disimpan
`applications` Status dan catatan lamaran
`preferences` Preferensi pencarian pengguna
`sources` Konfigurasi adapter sumber
`collectionLogs` Riwayat collection dan error

Data bersifat lokal pada browser/perangkat pengguna. MVP tidak
menyediakan akun, sinkronisasi lintas perangkat, atau backup cloud.
Sediakan export/import agar pengguna dapat memindahkan atau mencadangkan
data.

## 8. Batasan MVP

Termasuk: - Upload CV PDF/DOCX. - Parsing dan koreksi profil CV. - CV
versioning. - Manual job import. - Automatic collection dari sumber yang
secara teknis dan legal mendukungnya. - Normalisasi dan deduplikasi. -
Rule-based matching. - Penjelasan hasil matching. - Rekomendasi Apply /
Improve CV / Consider Skipping. - Tautan menuju halaman lamaran asli. -
Tracking lamaran manual. - IndexedDB persistence. - Export/import data.

Tidak termasuk: - Backend, database server, atau BFF. - User
authentication dan multi-user. - Sinkronisasi cloud. - Crawling yang
melewati proteksi atau pembatasan platform. - Jaminan automatic
collection dari seluruh sumber target. - AI/LLM-based matching. -
AI-generated CV. - Automatic job application submission. - Pengiriman CV
atau data pribadi ke pihak ketiga tanpa tindakan dan persetujuan
pengguna.

## 9. Acceptance Criteria MVP

MVP dianggap memenuhi alur inti apabila:

1.  Pengguna dapat mengunggah PDF atau DOCX yang didukung.
2.  Sistem mengekstrak informasi CV dan pengguna dapat mengoreksinya.
3.  Profil CV dapat disimpan dan dibuka kembali setelah halaman dimuat
    ulang.
4.  Pengguna dapat menjalankan pencarian melalui tombol Find Matching
    Jobs.
5.  Sistem dapat mengumpulkan lowongan dari setidaknya satu sumber
    otomatis yang telah diverifikasi dan menerima lowongan manual.
6.  Lowongan disimpan dalam format normalized dan duplikasi yang jelas
    dapat dicegah.
7.  Matching engine menghasilkan skor, kategori, dan alasan yang dapat
    dijelaskan.
8.  Hasil dapat diurutkan dan difilter.
9.  Pengguna dapat membuka detail lowongan dan tautan lamaran asli.
10. Pengguna dapat menyimpan lowongan dan mencatat status lamaran.
11. Pengguna dapat memperbarui CV sebagai versi baru dan menjalankan
    matching ulang.
12. Pengguna dapat mengekspor dan mengimpor data lokal.
13. Kegagalan satu sumber tidak menghentikan pemrosesan sumber lain.
14. Aplikasi tidak mengklaim bahwa lowongan telah dilamar hanya karena
    tautan eksternal dibuka.

## 10. Prinsip Implementasi

- UI tidak boleh mengakses IndexedDB secara langsung; gunakan
  repository/service.
- Source adapter hanya mengambil dan menormalisasi data, bukan
  menghitung match score.
- Matching engine tidak boleh bergantung pada UI atau persistence
  layer.
- Semua hasil matching harus mencatat versi CV yang digunakan.
- Semua proses collection harus memiliki status dan error handling.
- Data dari sumber eksternal harus diperlakukan sebagai input tidak
  tepercaya.
- Jangan mengarang data lowongan, persyaratan, atau informasi
  perusahaan yang tidak tersedia.
- Jangan mengubah fakta pengalaman pengguna saat memberikan saran CV.
- Semua fitur inti harus tetap dapat digunakan tanpa backend.

---

**Kesimpulan:** Job Finder MVP adalah aplikasi web local-first yang
mengubah CV pengguna menjadi profil terstruktur, mengumpulkan lowongan
melalui sumber yang didukung, menghitung kecocokan secara rule-based,
dan membantu pengguna memilih antara melamar atau memperbaiki CV.
Backend baru dipertimbangkan jika kebutuhan collection, sinkronisasi,
keamanan, atau pemrosesan latar belakang sudah melampaui kemampuan
browser.
