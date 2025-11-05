# Product Requirement Document (PRD)

Nama Produk: Peningkatan CMS Liputan6 untuk Validasi SEO & Efisiensi Konten

Versi: 4.0 (Finalisasi Lengkap)

Tanggal Pembuatan: 27 Oktober 2025

Dibuat Oleh: Tim Product

---

## 1\. Tujuan dan Sasaran

Tujuan: Mengimplementasikan serangkaian validasi *pre-publish* dan fitur efisiensi di CMS untuk memastikan konten Liputan6 memenuhi standar SEO *on-page* yang ketat, sekaligus membedakan persyaratan kualitas antara konten *Timeless* dan *Trending*.

Sasaran (Goals):

* Meningkatkan *organic traffic* dengan memastikan 100% konten mematuhi standar SEO yang ditetapkan.  
* Mengurangi *error* publikasi dan mempercepat proses *editing* redaksi.  
* Memastikan konsistensi kualitas konten berdasarkan kategori (*Timeless* vs. *Trending*).

---

## 2\. Stakeholder

* Product Manager  
* Tim Redaksi/Editor Liputan6  
* Tim SEO  
* Tim Developer (Front-end & Back-end)  
* QA (Quality Assurance) Team

---

## 3\. Workflow (Alur Kerja)

Alur kerja ini menjelaskan proses pembuatan, validasi, hingga publikasi artikel baru.

| Langkah | Aktor | Deskripsi Proses |
| :---- | :---- | :---- |
| 1\. Pembuatan Konten | Redaksi | Redaksi memilih kategori (Timeless/Trending) dan memasukkan Keyword Utama. Kemdudian mengisi semua elemen konten (Judul, Body, Meta Desc, Tag, Gambar). |
| 2\. Kustomisasi URL | Redaksi | Redaksi mengedit slug URL secara manual (URL-001) untuk optimalisasi SEO. |
| 3\. Persiapan Gambar | Redaksi/CMS | Redaksi mengunggah gambar. CMS menerapkan cropping otomatis ke 1280x720px (IMG-002) dan redaksi mengisi Alt Text (IMG-004). |
| 4\. Inisiasi Publish | Redaksi | Redaksi menekan tombol "Publish". |
| 5\. Eksekusi Validasi Global | Sistem CMS | Sistem menjalankan validasi untuk persyaratan Global (Tag, Title, Meta Desc, Keyword di P1, Heading, Image Alt, URL Slug Global). |
| 6\. Eksekusi Validasi Kategori | Sistem CMS | Sistem menjalankan validasi khusus berdasarkan kategori yang dipilih: Timeless atau Trending. |
| 7\. Hasil Validasi | Sistem CMS | Jika LULUS: Artikel di-publish. Jika GAGAL: Notifikasi error yang spesifik dan user-friendly muncul di kolom yang bermasalah. Tombol publish dinonaktifkan. |
| 8\. Revisi dan Publish Ulang | Redaksi | Redaksi memperbaiki kesalahan sesuai notifikasi dan kembali ke Langkah 4\. |

---

## 4\. Persyaratan Detail (Detail Requirements)

Persyaratan ini diurutkan dan dikelompokkan sesuai dengan *input* awal.

### 4.1. Persyaratan Fungsional Umum (Global)

| Fungsionalitas | Status | Detail Request (ALL) | Deskripsi Fungsional & Kriteria Keberhasilan | Notes (Klarifikasi/Isu) |
| :---- | :---- | :---- | :---- | :---- |
| URL | Completed | Custom Edit SLUG/Permalink di CMS Liputan6 untuk kebutuhan SEO \+ Redaksi konten timeless. | Fungsi: Memungkinkan editor untuk mengubah slug URL secara manual. Kriteria: Slug yang tersimpan adalah hasil custom edit redaksi. |  |
| Backlink | Completed | Hilangkan fitur: link auto active CMS. | Fungsi: Menghapus kemampuan CMS untuk secara otomatis mengubah teks URL menjadi hyperlink. Kriteria: Editor dapat copy-paste URL tanpa otomatis menjadi tautan aktif. |  |
| Image (Support & Cropping) | Not Started | 1\. CMS butuh support format WEBP, AVIF 2\. Ukuran gambar CMS 1280x720px Fixing (Cropping). | Fungsi: 1\. Menambahkan dukungan format gambar modern. 2\. Otomatisasi cropping gambar saat upload ke 1280x720px (16:9). Kriteria: 1\. File WEBP/AVIF berhasil di-upload. 2\. Semua gambar yang diunggah memiliki dimensi 1280x720px. | Hanya untuk headline |
| Menu/Kanal | Backlog | Hilangkan fitur Kanal sudah tidak aktif di CMS. | Fungsi: Menghapus atau menyembunyikan kanal yang sudah decommissioned dari pilihan menu CMS. Kriteria: Kanal yang tidak aktif tidak muncul di interface CMS. | Kanal yg di-hide di Channel Management, tidak ditampilkan di pilihan menu |

### 4.2. Syarat Publish: Metadata & Struktur Konten (Global)

| Fungsionalitas | Status | Detail Request (ALL) | Deskripsi Fungsional & Kriteria Keberhasilan | Validation? *Blocking Publish/Warning* | Notes (Klarifikasi/Isu) |
| ----- | ----- | ----- | ----- | ----- | ----- |
| Title | Not Started | Syarat publish, title: \- Panjang judul maks 100 \- Keyword ada di depan, maks 2 kw tambahan di depan. | Validasi:  1\. Maksimal 100 karakter.  2\. Keyword utama harus berada dalam 3 kata pertama.  **Kriteria:** Notifikasi error jika judul terlalu panjang atau keyword tidak di depan. | Blocking Publish |  |
| Meta Desc | Not Started | Syarat publish, meta desc: \- Panjang maks 160 \- ada keyword utama \- tidak sama dengan body artikel. | **Validasi:**  Maksimal 160 karakter.  Mengandung keyword utama.  Meta Desc tidak exact match dengan paragraf yang ada di body artikel.  **Kriteria:** Semua 3 poin harus lulus agar publish berhasil. | Blocking Publish | Bagaimana tingkat akurasi untuk validasi "tidak sama dengan body artikel"? Apakah dicek terhadap seluruh body atau hanya P1? Perlu persentase kesamaan maksimal. **Exact match** |
| Paragraf Pertama | Not Started | Syarat publish, paragraf pertama: \- mengandung keyword. | **Validasi:** Paragraf pertama artikel (P1) harus mengandung keyword utama.  **Kriteria:** Notifikasi error jika keyword tidak ditemukan pada P1. | Blocking Publish |  |
| Heading | Not Started | Syarat publish, heading: \- Penggunaan H1-H6 sesuai. | **Validasi:** Memastikan hirarki heading digunakan dengan benar (misal: H3 tidak boleh langsung setelah H1).  **Kriteria:** Validasi struktur heading berhasil sebelum publish. | Blocking Publish | Kronologikal di body artikel |
| Image Headline & Body | Not Started | Syarat publish, image headline & body: \- 1280\*720 \- alt image relevan dan mengandung keyword utama. | **Validasi:**  Memastikan ukuran 1280x720px.  Alt text wajib diisi dan mengandung keyword utama.  **Kriteria:**  Publish gagal jika Alt text kosong atau tidak mengandung keyword. | Warning | Apakah validasi ukuran 1280\*720 dilakukan sebelum atau sesudah cropping otomatis (IMG-002)? **Hanya di headline**  **Body foto tidak ada batasan ukuran dan ratio** By FE |
| Tag | Not Started | Syarat publish, tag: \- minimal 5 tagging, kurang dari itu tidak bisa publish. | **Validasi:** Saat publish, wajib ada minimal 5 tag.  **Kriteria:** Tombol publish dinonaktifkan jika tag kurang dari 5, dengan pesan error. | Blocking Publish | Bagaimana dengan editor lain seperti kebutuhan untuk pembuatan teks advertorial? Tidak ada batasan Apakah diterapkan di text saja atau berlaku juga untuk foto dan video? bebas |
| Tagging Source   | Not Started | Syarat publish, tagging source:  **Trending terkini \-\>** Daily Rekomendasi **Topik Viral \-\>** Predictive **Konten Timeless → penulis 5 orang** Advertorial (**Advertorial, Advertorial gov, Copywriter, Partnership, Kilas, Initiative content**) Exclusive source / reporting, Others: no specific tag. Trending Berulang  Propose baru: trending berulang tag auto by system (TBD) | **Fungsi:** Menambahkan kolom/pilihan untuk menetapkan jenis sumber konten.  **Validasi:** Memastikan salah satu tag source yang didefinisikan dipilih, kecuali untuk others.  **Kriteria:** Kolom ini mandatory | Warning | Perlu definisi jelas untuk masing-masing kategori tagging source (misalnya, apa batas antara 'Trending berulang' dan 'Trending consolidation'). By human or system? Ready by system: Advertorial Penambahan validasi terisi tag yg sesuai/belum **Pending:** Belum ada cara untuk menentukan tag base on keyword   |

### 

### 4.3. Persyaratan Kategori: TIMELESS

Persyaratan ini hanya berlaku untuk konten yang ditandai sebagai *Timeless* (Evergreen).

| Fungsionalitas | Status | Detail Request (TIMELESS) | Deskripsi Fungsional & Kriteria Keberhasilan | Validation? *Blocking Publish/Warning* | Notes (Klarifikasi/Isu) |
| ----- | ----- | ----- | ----- | ----- | ----- |
| URL Slug | Not Started | Syarat publish, URL slug: \- Sesuai keyword \- Tidak sama dengan judul. | **Validasi:** URL custom slug harus sama dengan keyword utama dan tidak boleh duplikasi.  **Kriteria:** Artikel tidak bisa publish jika validasi gagal. | Blocking Publish | Apakah "Sesuai keyword" berarti slug harus mengandung keyword atau harus sama dengan keyword? Bagaimana jika ada keyword yang mau dikerjakan sama? **Slug harus unique, tidak duplicate Hanya editor tertentu (13 orang) Exact match dan unique** |
| Panjang Konten | Not Started | Syarat publish, panjang konten: \- 800-1500 kata. | **Validasi:** Jumlah kata harus berada dalam rentang 800 hingga 1500\.  **Kriteria:** Sistem menghitung kata dan memberikan notifikasi jika kurang dari 800 atau lebih dari 1,500. Editor tetap bisa publish | Warning | Bagaimana jika lebih dari 1500? **Maksimal 2000**  Warning tetapi bisa publish |
| Konten Listicle | Not Started | Syarat publish, konten listicle: Ada gambar di setiap tag heading. | **Validasi:** Jika format listicle, setiap sub-judul (H2) harus disertai gambar. Dengan susunan: **h2, image, body paragraph** **Kriteria:** Notifikasi error jika ada heading 2 di listicle tanpa ada gambar. | Warning | Bagaimana sistem CMS mengidentifikasi bahwa sebuah artikel adalah format listicle (misalnya, via template atau tagging kategori)? Heading berapa yang dimaksud sebagai listicle? **H2 Wajib**  **H2 image, body** |
| Paging | Not Started | Paging: tanpa paging. | **Fungsi:** Fitur separator paging harus dinonaktifkan untuk kategori ini. Virtual PV dihilangkan dan tidak men-*generate* url lain (?page=x) **Kriteria:** Frontend tidak men-generate fitur separator/virtual PV | Tidak ada perubahan di CMS | Tanpa paging di FE atau CMS? **Perubahan di FE saja**  Jika di FE, bagaimana dengan target PV? **Perlu ubah KPI PV**  Apakah impact ke Ranking SW? **Tidak ada**  Trial di kanal: **Islami** |

4.4. Persyaratan Kategori: TRENDING

Persyaratan ini hanya berlaku untuk konten yang ditandai sebagai *Trending* (Berita Cepat).

| Fungsionalitas | Status | Detail Request (TRENDING) | Deskripsi Fungsional & Kriteria Keberhasilan | Validation? *Blocking Publish/Warning* | Notes (Klarifikasi/Isu) |
| ----- | ----- | ----- | ----- | ----- | ----- |
| Panjang Konten | Not Started | Syarat publish, panjang konten: \- 200-700 kata. | **Validasi:** Jumlah kata harus berada dalam rentang 200 hingga 700\. Maksimal 1,000 kata  **Kriteria:** Sistem menghitung kata dan memberikan notifikasi jika kurang dari 200 atau lebih dari 700\. Editor tetap bisa publish | Warning | Bagaimana jika kata lebih dari 700?  Max 1000 Warning tetapi bisa publish |

## 5\. Pertanyaan Umum/General

1. Aturan ini berlaku untuk CMS di site mana? **Liputan6 saja**  
2. Bagaimana dengan artikel yang ditulis untuk brand/advertorial dan artikel untuk partnership? **Diskusi dengan CMA** [C Murtyas Puspasari](mailto:murtyas.puspasari@kly.id)  
3. Ketentuan ini untuk tipe artikel apa saja? **Text**  
   1. Photo dan Video menyusul  
4. Bagaimana editor menentukan artikel Timeless dan Trending? **Butuh guideline untuk redaksi**  
   1. Timeless:   
   2. Trending:  
5. Apakah tidak masalah jika harus menambah flow cara penulisan untuk bisa menentukan trending dan timeless? **Oke**  
6. Apakah Editor wajib mencantumkan Keyword Utama? **Wajib**  
7. Keyword Utama apakah free text atau auto complete? Jika auto, sumber data keyword ambil dari mana? **Free Text**  
8. Bagaimana dengan artikel yang dibuat di NAIS? Baik yg *generate* atau yg *auto publish* (ie: video) **Tetap ada validasi**  
9. **Main keyword tidak bisa diubah setelah publish**