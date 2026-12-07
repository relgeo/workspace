# Decision 12 — Kebijakan Mode Tampilan, Elemen Bantu, dan Hasil Ekspor

**Status:** keputusan produk disetujui; amendemen kontrak normatif dan implementasinya dikerjakan melalui Rencana 17. Spec aktif tetap berlaku sampai amendemen diterapkan dan dirilis.

**Tanggal penyusunan:** 2026-12-03
**Diperbarui:** 2026-12-07
**Pemilik keputusan produk:** Agus Made

**Owner koordinasi:** `relgeo/workspace`
**Terkait:** [Rencana 16 — Skala Global Scene](../plans/16-global-scene-scale.md), [Rencana 17 — Implementasi Kebijakan Tampilan](../plans/17-editor-visualization-and-display-controls.md)

## 1. Ringkasan

Dokumen ini mengumpulkan kebutuhan, pola aplikasi CAD/3D, dan keputusan lintas
lapisan untuk cara RelGeo menyajikan gambar saat bekerja serta menghasilkan
keluaran. Kebijakan memisahkan:

1. **mode tampilan**, yaitu cara geometri digambar;
2. **elemen bantu dan anotasi**, yaitu informasi yang dapat ditampilkan atau
   disembunyikan secara terpisah; dan
3. **pengaturan hasil akhir**, yaitu aturan untuk keluaran yang disimpan,
   dicetak, atau diekspor.

Prinsip utamanya: **gambar kerja harus mudah dan jelas dilihat; gambar hasil
harus tepat dan benar.** Karena tujuan itu berbeda, gambar kerja boleh
menggunakan override presentasi demi keterbacaan, sedangkan gambar hasil harus
mengikuti makna dokumen, satuan, skala, dan konfigurasi output yang berlaku.
Override editor tidak boleh diam-diam mengubah gambar hasil.

Pemisahan itu mengambil pola dari AutoCAD, Blender, dan SketchUp, lalu
menyesuaikannya dengan implementasi RelGeo yang diaudit. Keputusan produk dalam
dokumen ini telah disetujui dan menjadi arahan untuk Rencana 17. Nilai default
teknis, detail API, dan mekanisme standar eksternal yang belum ditetapkan
ditandai terpisah agar agent dapat menyelesaikannya berdasarkan konvensi repo
atau menundanya bila tidak diperlukan untuk scope minimum. Audit menemukan
default visibility v0.5 di spec 24.4 bertentangan dengan keputusan visibility
output; Rencana 17 mengotorisasi agent untuk mengamendemen spec melalui tahapan
dan gate yang dicatat di rencana tersebut. Sampai amendemen diterapkan dan
dirilis, aturan spec aktif tetap berlaku.

## 2. Masalah yang ingin diselesaikan

Pengguna perlu melihat gambar dengan cara yang sesuai dengan pekerjaannya:

- melihat struktur garis dengan jelas;
- memeriksa preview yang memberi lebih banyak konteks daripada Linework;
- melihat penyajian akhir;
- menyalakan atau menyembunyikan titik, label, ukuran, grid, dan informasi
  bantu lain tanpa mengubah geometri;
- mengatur agar elemen bantu mudah dibaca saat zoom atau skala gambar berubah;
- memilih tampilan Linework dengan warna yang kontras terhadap tema terang atau
  gelap.

Kebutuhan ini berlaku untuk editor Playground dan Flutter Workbench. Kontrol
serupa di kedua editor akan mengurangi perbedaan perilaku dan memudahkan
pengguna berpindah antarpermukaan.

## 3. Istilah kerja

Istilah berikut dipakai untuk menjelaskan desain. Nama **Linework**,
**ShadedView**, dan **RenderedView** telah dipilih.

### 3.1 Gambar kerja

Gambar kerja adalah tampilan untuk membantu pengguna menyusun, memeriksa, dan
mengedit dokumen. Dua bentuk yang dibahas:

- **Linework:** mode kerja RelGeo yang mengutamakan struktur garis. Ia
  mengganti warna authored pada stroke dan fill yang memang ditentukan dengan
  warna foreground theme yang kontras terhadap latar, mempertahankan pola garis
  DSL/spec, dan memakai fill transparan hanya untuk fill authored. Objek tanpa
  fill tetap tidak memiliki fill; `fill: none` dan `stroke: none` dihormati.
  Pemilih warna Linework manual tidak disediakan agar warna mengikuti light/dark
  theme. Ini bukan wireframe murni yang hanya menampilkan edges.
- **ShadedView:** gambar kerja berwarna. Warna authored eksplisit pada fill,
  stroke, dan style lain serta pola/bentuk garis mengikuti DSL/spec. Stroke
  yang tidak ditentukan memakai foreground theme yang sama dengan Linework.
  Ukuran garis mengikuti konfigurasi screen-space gambar kerja yang sama
  dengan Linework agar tetap jelas saat mengedit. Nama ini tidak menjanjikan
  material atau shading kompleks.

Pengguna mengacu pada pemisahan mode kerja dan hasil yang dikenal dari aplikasi
CAD/3D. Nama **Linework** dan perilaku warna dasarnya sudah disetujui. Nama
**ShadedView** dipilih untuk mode kerja berwarna dengan perilaku di atas.

### 3.2 Gambar hasil

**RenderedView** adalah penyajian gambar hasil/akhir, ditujukan untuk dibaca,
dicetak, disimpan, atau diekspor. RenderedView juga dapat ditampilkan di layar
editor. Mode tampilan layar dan konfigurasi file keluaran tetap dua keputusan
berbeda; memilih RenderedView tidak dengan sendirinya memulai ekspor.

“Tepat dan benar” berarti bentuk serta ukuran geometri mengikuti kontrak DSL
dan konfigurasi keluaran. Ukuran gaya garis tidak otomatis ikut berubah hanya
karena geometri diberi skala presentasi: kebutuhan produk yang telah dinyatakan
adalah garis authored selebar `1 mm` tetap selebar `1 mm` pada output ketika
`scene.scale` bernilai `1:4`. Detail kontrak ini tetap harus diselaraskan dengan
spec dan seluruh jalur ekspor sebelum dianggap terimplementasi.

Spec aktif v0.5 saat ini menetapkan visibility hasil berdasarkan `meta.role`:
role default `final`; `construction` tersembunyi; sementara `guide`,
`dimension`, `annotation`, dan beberapa role lain tampil. Karena `point` tanpa
role eksplisit mewarisi `final`, ia juga tampil. Default ini bertentangan dengan
keputusan produk yang telah disetujui: amendemen Rencana 17 akan menampilkan
objek utama dan menyembunyikan elemen pendukung termasuk `point` pada hasil
default. Visibility eksplisit pada objek DSL mengungguli konfigurasi konsumen;
sampai amendemen diterapkan dan dirilis, implementasi tetap mengikuti spec aktif.

### Kebijakan kompatibilitas untuk default tampilan

Pemilik proyek menetapkan bahwa RelGeo belum memiliki pengguna yang mengadopsi
default tampilan yang lama, dan sasaran produk adalah membuat RelGeo layak
digunakan pada lini `0.5.x`. Maka perubahan default visibility pada keputusan
ini diperlakukan sebagai **pre-adoption default refinement** pada line `0.5`
(`plan-17-decision-12-2026-12-05-r2` di compatibility matrix),
bukan sebagai alasan otomatis untuk menaikkan compatibility line ke `0.6`.
Penyempurnaan yang ditemukan lewat uji manual dapat dikumpulkan dalam satu
siklus pematangan; tiap koreksi tidak dihitung sebagai breaking change baru.

Pengecualian ini terbatas pada default presentasi sebelum adopsi pengguna.
Sintaks, nilai eksplisit yang ditulis author, geometri, dan semantik pengukuran
tetap dilindungi. Semua fixture dan consumer terdampak harus dikonformansikan
sebelum rilis. Jika pengguna mulai mengandalkan default lama, klasifikasi harus
dinilai ulang berdasarkan dampak nyata. Policy machine-readable berada pada
[`docs/compatibility-matrix.json`](../compatibility-matrix.json).

### 3.3 Geometri, anotasi, dan overlay editor

- **Geometri** adalah objek nyata dalam model dan memakai koordinat serta
  satuan model. Objek DSL bertipe `point` termasuk geometri/dokumen, walaupun
  tampil dengan simbol titik dan dipakai sebagai acuan konstruksi.
- **Anotasi gambar** adalah elemen yang memiliki makna pada gambar, misalnya
  dimensi atau label yang memang harus menjadi bagian gambar hasil.
- **Overlay editor** adalah bantuan interaksi atau inspeksi, misalnya grid,
  sumbu, titik kontrol, selection handles, atau guide sementara. Overlay
  editor tidak otomatis menjadi bagian gambar hasil.

Dimensi dan label dapat termasuk anotasi gambar atau overlay editor, bergantung
pada maksud pengguna. Produk harus membantu membedakan keduanya. Objek DSL
`point` adalah objek dokumen; anchor/control point/handle yang dibuat editor
adalah marker overlay. Jangan menyatukan keduanya hanya karena tampil sebagai
titik.

## 4. Temuan dari aplikasi lain

### 4.1 AutoCAD: visual style, layer, dan annotation scale

AutoCAD memisahkan **visual style** dari **layer**. Visual style mengatur
bagaimana tepi, pencahayaan, dan shading ditampilkan dalam viewport. Pilihan
bawaan mencakup `2D Wireframe`, `Hidden`, `Realistic`, `Conceptual`, `Shaded`,
dan `Shaded with Edges`. Pengguna dapat mengubah properti style dan melihat
perubahan pada viewport.

Layer mengelompokkan objek berdasarkan fungsi dan dapat mengatur visibilitas,
warna, jenis garis, ketebalan garis, penguncian, serta apakah objek diplot.
Contoh Autodesk sendiri mencakup garis konstruksi, teks, dimensi, dan title
block pada layer terpisah. Dengan demikian, layer bukan sinonim untuk mode
Wireframe/Shaded dan bukan sekadar tombol “sembunyikan semua overlay”.

AutoCAD juga memiliki **annotation scale**. Objek annotative dapat mengubah
tinggi teks atau skala anotasinya berdasarkan skala gambar/viewport agar ukuran
output yang dimaksud tetap terjaga. Ini menunjukkan bahwa ukuran anotasi dapat
memiliki aturan tersendiri dari geometri. Namun, tujuan annotation scale
AutoCAD berhubungan dengan skala gambar dan hasil plot; itu tidak identik
dengan menjaga ukuran elemen bantu editor tetap konstan dalam piksel ketika
pengguna melakukan zoom.

### 4.2 Blender: viewport shading dan overlays

Blender menyediakan beberapa mode shading viewport, termasuk Wireframe, Solid,
Material Preview, dan Rendered. Mode itu memilih cara objek terlihat ketika
pengguna bekerja.

Blender mengatur **Viewport Overlays** secara terpisah. Pengguna dapat
mematikan atau menyalakan seluruh overlays, lalu mengatur detail overlay
melalui menu yang lebih lengkap. Ini memberi pola yang mudah dipahami:
peralihan cara menggambar geometri tidak harus ikut mengubah pilihan untuk
menampilkan grid, garis bantu, atau informasi inspeksi.

### 4.3 SketchUp: Tags, screen text, leader, dan dimensi

SketchUp memakai **Tags** untuk mengorganisasi objek dan mengontrol
visibilitasnya. Tag dapat dikelompokkan dan visibilitasnya dapat dinyalakan atau
dimatikan. Ini lebih dekat ke konsep layer/tag yang mengelola kelompok objek.

SketchUp membedakan beberapa jenis teks. **Screen text** tetap berada pada
layar saat model dimanipulasi; **leader text** menunjuk ke entitas model; dan
dimensi dapat terhubung ke geometri serta memperbarui nilai ukurannya. Aplikasi
juga menyediakan pengaturan font, ukuran, warna, alignment, dan bentuk ujung
dimensi. Pembedaan antara teks layar, anotasi terhubung, dan geometri nyata
relevan bagi RelGeo.

### 4.4 Pola bersama

Dari ketiga aplikasi tersebut, pola yang paling berguna bagi RelGeo adalah:

1. cara geometri ditampilkan dipilih pada kontrol **mode tampilan**;
2. visibilitas kelompok objek dan elemen bantu diatur terpisah;
3. ukuran anotasi dapat memiliki aturan yang berbeda dari ukuran geometri;
4. kontrol viewport/editor tidak otomatis menentukan isi file output;
5. pengelompokan objek pengguna (layer/tag) berbeda dari overlay sementara
   milik editor.

## 5. Kebutuhan yang telah dikonfirmasi pengguna

Bagian ini mencatat konteks dan preferensi yang telah dinyatakan pengguna
selama diskusi. Ini belum berarti seluruh butir sudah menjadi keputusan
kontrak.

1. Ada dua kebutuhan penyajian utama: gambar kerja dan gambar hasil.
2. Gambar kerja sekurangnya mencakup **Linework** dan preview/semi-render.
3. Semua jenis penyajian perlu dapat tampil di layar pengguna.
4. Di editor Playground dan Flutter, pengguna memerlukan pengaturan untuk
   menyalakan atau menyembunyikan kategori elemen.
5. Kontrol visibilitas terutama dibutuhkan untuk elemen yang bukan objek nyata,
   seperti anchor, control point, handle, selection marker, dan overlay
   inspeksi. Objek DSL `point` adalah objek dokumen dan tidak boleh disatukan
   dengan simbol marker lain hanya karena keduanya tampak seperti titik.
6. Pengguna perlu dapat mengatur ukuran atau jenis elemen editor tertentu,
   seperti marker/anchor, ketebalan garis bantu, dan teks overlay. Bila editor
   menyediakan pengaturan tampilan untuk objek `point` authored, kontrol itu
   harus dibedakan dari ukuran marker overlay dan tidak mengubah geometri.
7. Ukuran elemen bantu pada gambar kerja perlu konsisten dan tetap terbaca saat
   zoom maupun skala gambar berubah.
8. Ketebalan garis geometri pada gambar kerja juga merupakan masalah serius:
   garis yang mengikuti ukuran fisik model dapat menjadi terlalu tipis untuk
   dilihat setelah gambar besar di-fit ke layar. Karena itu, pengguna perlu
   dapat mengatur ketebalan tampilan garis geometri pada editor.
9. Nama mode **Linework** disetujui. Pada mode ini warna geometri, dimension,
   dan annotation mengikuti warna kontras terhadap latar; fill memakai warna
   senada dengan transparansi yang dapat diatur. Overlay editor seperti
   selection, anchor, dan handle memakai warna tersendiri. Mode hanya berlaku
   pada preview, bukan hasil ekspor.
10. Untuk gambar hasil, ukuran garis authored tidak ikut diskalakan oleh
    `scene.scale`: contoh garis `1 mm` harus tetap `1 mm` saat `scene.scale` adalah
    `1:4`. Ini adalah kebutuhan produk yang perlu diturunkan ke kontrak spec/API
    dan diverifikasi pada setiap jalur ekspor.
11. Tujuan kedua kategori berbeda: gambar kerja mengutamakan keterbacaan saat
    mengedit; gambar hasil mengutamakan ketepatan geometri, ukuran, dan makna.
12. Pada gambar kerja, konfigurasi editor menentukan ukuran simbol point
    (bukan bentuk `pointShape`), arrowhead, text yang bukan objek dokumen, dan
    ketebalan garis. Kebijakan Static memakai nilai konfigurasi secara langsung;
    kebijakan Relative tetap dipilih lewat konfigurasi dan boleh memakai nilai
    authored/dependency sebagai input untuk menghitung ukuran layar.
13. Ukuran gambar kerja tersebut berada di screen-space dan tidak berubah
    karena zoom, `scene.scale`, atau `view.scale`.
14. Static dan Relative sama-sama merupakan kebijakan konfigurasi gambar kerja.
    Relative boleh membaca ukuran authored/dependency sebagai input satu arah,
    tanpa mengubah input, geometri, dependency, atau output yang bergantung padanya.
15. Bila nilai yang sama didefinisikan eksplisit di DSL dan konfigurasi gambar
    hasil, DSL menang. Jika DSL tidak menetapkannya, konfigurasi berlaku sebelum
    default spec/renderer.
16. Pada kebijakan Relative, arah pengaruh hanya dari nilai authored/dependency
    menuju perhitungan presentasi. Perubahan ukuran layar hasil Relative tidak
    menulis balik ke nilai yang dibaca dan tidak mengubah geometri, dependency,
    atau hasil operasi yang memakai nilai tersebut. Ini setara dengan override
    warna Linework: tampilan boleh berbeda dari nilai authored tanpa mengubah
    dokumen atau hasil operasinya.
17. **ShadedView** adalah mode gambar kerja berwarna. Ia memakai pengaturan
    ukuran screen-space dan visibility yang sama dengan Linework; warna serta
    pola/bentuk garis mengikuti DSL/spec, sedangkan ukuran garis mengikuti
    konfigurasi screen-space editor.
18. Default target output menampilkan objek utama dan menyembunyikan grid serta
    elemen pendukung, termasuk DSL `point`. Tanpa `visible` eksplisit pada
    objek, konfigurasi RenderedView global/per kategori dapat mengubah
    visibility; tidak ada konfigurasi konsumen per objek. Permintaan ini
    bertentangan dengan default role aktif spec 24.4 dan perlu diterapkan lewat
    revisi spec terencana di Rencana 17; sampai revisi diterima, spec v0.5 tetap
    menjadi perilaku normatif.
19. Gambar kerja menyediakan konfigurasi terpisah untuk ketebalan garis,
    ukuran simbol point, ukuran arrowhead, ukuran marker lain, dan ukuran font
    teks non-object. Default keduanya ditetapkan pada tabel §6.3.1. Semua ukuran
    tersebut tetap di screen-space dan tidak berubah oleh zoom, `scene.scale`,
    atau `view.scale`.
20. Stroke authored `1 mm` tidak berubah oleh `scene.scale` maupun `view.scale`.
    Angka `meta.strokeWidth` tanpa unit menggunakan `scene.unit`; renderer dan
    exporter harus mengonversinya dengan benar ke satuan fisik output.
21. Role `hidden` berarti hidden-line drawing: geometri tersembunyi dari
    sudut pandang tetapi direpresentasikan sebagai garis yang tetap terlihat,
    misalnya dengan dash pattern. Ini berbeda dari `meta.visible: false`, yang
    berarti objek sama sekali tidak dirender.
22. **RenderedView** adalah mode tampilan gambar hasil/akhir di layar. Ia
    memakai precedence gambar hasil dan tidak sama dengan menjalankan perintah
    ekspor atau memakai state ekspor tersembunyi.
23. Untuk setiap objek pada `RenderedView`, nilai `visible` yang ditulis
    eksplisit di DSL harus diikuti dan tidak boleh dioverride oleh konfigurasi
    `RenderedView`/ExportConfig. Jika `visible` tidak ditulis, konfigurasi
    visibility berlaku.
24. Konfigurasi visibility `RenderedView` hanya tersedia secara global atau
    per kategori/role, bukan per objek. Pengguna dapat mereset override kategori
    atau seluruh konfigurasi agar default berlaku kembali. Reset hanya mengubah
    konfigurasi konsumen; reset tidak mengedit, menghapus, atau menulis ulang
    sintaks/isi DSL. Nilai `visible` eksplisit pada DSL tetap sama dan tetap
    berlaku setelah reset. Default target yang disetujui adalah objek utama
    tampil dan elemen pendukung tersembunyi; pemetaan role pada matriks di bawah
    disetujui sebagai keputusan produk.
25. State konfigurasi visibility kategori/global harus membedakan tiga keadaan:
    `null` berarti tidak diatur dan memakai default; `true` berarti override
    tampil; `false` berarti override tersembunyi. Reset menghapus override
    (menjadikan nilainya `null` atau menghilangkan entri). Di editor, keadaan
    Default boleh tampak lebih redup, tetapi harus tetap jelas sebagai pilihan
    Default yang aktif dan dapat diubah, bukan kontrol disabled. Ini mencegah
    `null` rancu dengan boolean `false`.
26. Gaya garis yang ditentukan oleh role DSL/spec—misalnya solid, dotted,
    dashed, warna role, dan ukuran hasil—tidak perlu kontrol konfigurasi ad hoc
    untuk mengganti jenis/pola garis. `RenderedView` mengikuti style DSL,
    standar terpilih, lalu fallback spec. `ShadedView` mempertahankan warna dan
    pola/bentuk garis dari resolusi DSL/standar/spec. `Linework` mengganti warna
    dengan warna kontras Linework tetapi mempertahankan pola/bentuk garis dari
    resolusi yang sama. Ukuran garis gambar kerja tetap mengikuti konfigurasi
    screen-space editor, bukan ukuran hasil role.
27. Ke depan, default style role yang disediakan spec harus dapat dioverride
    agar pengguna dapat memilih standar yang berlaku untuk bidang atau negara
    mereka. Override ini harus dapat mengubah default role yang berasal dari
    spec, seperti warna, pola garis, dan ukuran output. Nilai style yang ditulis
    eksplisit pada DSL tetap mengikuti aturan precedence DSL yang berlaku.
    Standar bidang/negara ditetapkan oleh otoritas eksternal; aplikasi hanya
    menerapkan standar yang dipilih dan tidak dapat mengubah isi atau daya
    berlakunya.
28. Untuk objek yang berada dalam target render terpilih, `visible` eksplisit
    adalah otoritatif terhadap filter role view, konfigurasi RenderedView, dan
    ExportConfig: `true` tetap ditampilkan, `false` tidak dirender. Jika
    `visible` tidak ditulis, filter role view dan konfigurasi global/per kategori
    berlaku. Pemilihan target scene/view/sheet tetap membatasi objek yang dapat
    dirender.
29. Stroke fisik hasil tidak mengikuti skala geometri dari `scene.scale` maupun
    `view.scale`. Stroke `1 mm` tetap `1 mm` pada kedua konteks; scale mengubah
    geometri/frame, bukan lebar stroke authored.

## 6. Model kebijakan RelGeo yang disetujui

### 6.1 Kontrol mode tampilan

Sediakan satu pemilih mode untuk cara geometri digambar. Kandidat konsep:

| Mode konsep | Tujuan |
| --- | --- |
| **Linework** | Memeriksa struktur garis dengan foreground theme aktif. Warna stroke authored diabaikan; hanya fill yang ditentukan DSL diwarnai dengan opacity khusus. |
| **ShadedView** | Gambar kerja berwarna. Warna authored eksplisit dan pola garis mengikuti DSL/spec; stroke tanpa warna authored memakai foreground theme aktif. Ukuran screen-space dan visibility sama dengan Linework. |
| **RenderedView** | Gambar hasil/akhir yang ditampilkan di layar; pengaturan RenderedView dipakai bersama oleh preview dan ekspor. Memilih mode ini sendiri tidak memulai ekspor. |

Penerapan style garis per mode:

| Properti style | `RenderedView` | `ShadedView` | `Linework` |
| --- | --- | --- | --- |
| Warna | Nilai DSL eksplisit, standar terpilih, lalu fallback spec | Pertahankan warna hasil resolusi DSL/standar/spec | Ganti dengan warna kontras Linework |
| Pola garis (solid, dotted, dashed, dan sejenisnya) | DSL eksplisit, standar terpilih, lalu fallback spec | Pertahankan pola hasil resolusi DSL/standar/spec | Pertahankan pola hasil resolusi DSL/standar/spec |
| Ukuran/ketebalan garis | Nilai DSL eksplisit, ExportConfig/standar terpilih, lalu fallback spec | Ikuti konfigurasi screen-space gambar kerja | Ikuti konfigurasi screen-space gambar kerja |
| Override standar role | Belum tersedia; standar terpilih kelak mengisi/mengubah fallback role spec | Belum tersedia; standar terpilih kelak memasok default warna/pola role | Belum tersedia; standar terpilih kelak memasok pola role, lalu Linework menerapkan warnanya sendiri |

Aturan ini membakukan pilihan presentasi gambar kerja yang diizinkan spec; ia
tidak mengharuskan gambar kerja sama dengan gambar hasil. Default warna dan
pola role dari spec nantinya harus dapat diganti melalui standar yang dipilih
pengguna. `ShadedView` mempertahankan warna authored eksplisit dan pola/bentuk
garis hasil resolusi DSL/spec; stroke tanpa warna authored menggunakan
foreground theme aktif. `Linework` memakai pola hasil resolusi yang sama,
mengganti warna stroke dengan foreground theme, dan hanya mewarnai fill yang
memang ditetapkan DSL.
Ukuran garis dan elemen lain pada kedua mode kerja tetap memakai konfigurasi
screen-space, dan visibility mengikuti kebijakan gambar kerja. Perbedaan mode
kerja hanya dibatasi sesuai properti yang tercantum pada tabel.

Konfigurasi gambar kerja boleh mengatur lebar garis agar terbaca, tetapi tidak
mengganti pola role seperti `fold` atau `hidden` dari dotted menjadi solid.
Pada Linework, recolor tidak menghapus perbedaan pola tersebut. Role `hidden`
tetap digambar sebagai hidden-line sesuai pola spec; visibility objek tetap
mengikuti matriks role dan `visible`.

Nama **Linework** dan perilaku warna dasarnya telah disetujui pengguna.
Konfigurasi opacity fill dapat diatur dengan default 50%. Nilai authored
`meta.opacity` tetap dipertahankan dan dikalikan dengan opacity fill Linework;
untuk stroke, `meta.opacity` tetap berlaku. **ShadedView** tidak menambah
shading/material di luar warna authored. Style pola garis dari DSL/spec tetap
berlaku pada Linework dan ShadedView; tidak ada kontrol mode untuk mengganti
pola role. **RenderedView** berarti tampilan gambar hasil di layar, bukan
keputusan bahwa file tertentu harus diekspor.

### 6.2 Panel elemen yang terlihat

Sediakan panel atau menu **Elemen Tampilan** yang berbeda dari pemilih mode.
Panel dapat memiliki kontrol global untuk semua elemen bantu dan kontrol per
kategori, misalnya:

| Kategori kandidat | Contoh isi | Aturan awal / pekerjaan pemetaan |
| --- | --- | --- |
| Objek utama/nyata | garis, kurva, bidang, dan bentuk yang merupakan isi utama gambar | Default terlihat pada hasil; klasifikasi mengikuti semantik DSL/role yang dibakukan. |
| Objek `point` authored | Titik DSL beserta simbol `pointShape`-nya | Current v0.5: default role `final` membuatnya tampil di hasil. Target revisi: diperlakukan sebagai elemen pendukung dan tersembunyi secara default; konfigurasi global/per kategori dapat mengubahnya bila `visible` tidak ditulis pada objek. Ukuran kerja berasal dari konfigurasi editor. |
| Marker overlay | anchor, control point, vertex marker, handle seleksi | Overlay editor, dapat diatur atau disembunyikan terpisah; tidak otomatis diekspor. |
| Ukuran/dimensi | nilai panjang, radius, sudut | Pemetaan ke kategori isi utama/pendukung mengikuti maksud DSL dan kontrak tiap objek. |
| Label/teks | label objek, nama, keterangan | Pemetaan dokumen vs overlay mengikuti apakah teks itu authored sebagai isi gambar atau dibuat editor. |
| Role `construction` | Geometri konstruksi/constraint yang memakai role tersebut | Tersembunyi pada output default menurut spec 24.4; renderer boleh menyediakan override eksplisit untuk inspection/debug/work mode. |
| Role `guide` | Guide atau garis bantu dengan role `guide` | Tampil pada output default menurut spec 24.4; filter/override render mengikuti kontrak target. Jangan menyamakan role `guide` dengan overlay grid editor. |
| Grid dan sumbu | grid kerja, axis indicator | Overlay kerja; default tidak diekspor. |
| Seleksi/interaksi | highlight, handles, hover state | Overlay editor; tidak termasuk hasil normal. |

Objek `point` authored dan marker non-point adalah kategori berbeda. Current v0.5
mengikuti default role normatif; target revisi menggolongkan `point` dan
elemen pendukung sebagai tersembunyi pada output default. Nilai `visible`
eksplisit di DSL bersifat otoritatif; untuk objek tanpa nilai itu, konfigurasi
RenderedView hanya dapat diatur global atau per kategori/role. Pengaruh
`views.<id>.filter.roles` dibakukan sebagai filter default untuk objek tanpa
`visible` eksplisit; nilai `visible` objek yang eksplisit mengalahkan filter
tersebut. Grid, selection, dan handles adalah overlay editor dan dikecualikan
dari hasil normal. Tombol “semua overlay editor” tidak menggantikan toggle per
kategori.

#### Matriks visibility per role — keputusan target

Tabel ini memisahkan perilaku normatif yang berlaku sekarang dari keputusan
target produk yang akan dibawa ke revisi spec. “Tampil” berarti role itu
disertakan sebagai isi render; untuk role `hidden`, garisnya tetap digambar
sebagai hidden-line (misalnya putus-putus). Ini tidak sama dengan
`meta.visible: false`, yang mengecualikan objek itu sendiri.

| Role/kategori DSL | Makna ringkas | Output spec aktif v0.5 | Arah target `RenderedView` | Status pemetaan target |
| --- | --- | --- | --- | --- |
| `final` | Objek utama yang dicetak/diekspor | Tampil | Tampil | Disetujui: isi utama hasil. |
| Objek `point` tanpa role | Objek titik DSL; role efektif saat ini `final` | Tampil | Tersembunyi secara default; konfigurasi global/per kategori dapat menampilkannya bila `visible` tidak ditulis pada objek | Disetujui: `point` adalah objek dokumen, tetapi elemen pendukung untuk default hasil. |
| `construction` | Geometri bantu/konstruksi | Tersembunyi | Tersembunyi | Disetujui: elemen pendukung. |
| `guide` | Garis panduan visual | Tampil | Tersembunyi | Disetujui: elemen pendukung; berbeda dari overlay grid editor. |
| `dimension` | Objek dimensi/ukuran | Tampil | Tampil | Disetujui: dimensi authored merupakan isi gambar hasil. |
| `annotation` | Teks anotasi | Tampil | Tampil | Disetujui: anotasi authored merupakan isi gambar hasil. |
| `centerline` | Garis sumbu | Tampil | Tampil | Disetujui: garis sumbu authored merupakan isi gambar hasil. |
| `hidden` | Hidden-line drawing | Tampil sebagai garis hidden-line | Tampil sebagai garis hidden-line | Disetujui: pertahankan hidden-line; bukan visibility-off. |
| `section` | Garis/penanda potongan | Tampil | Tampil | Disetujui: penanda potongan authored merupakan isi gambar hasil. |
| `cut` | Garis potong | Tampil | Tampil | Disetujui: garis potong authored merupakan isi gambar hasil. |
| `fold` | Garis lipatan | Tampil | Tampil | Disetujui: garis lipatan authored merupakan isi gambar hasil. |
| Objek tanpa role eksplisit (selain `point`) | Role efektif saat ini `final` | Tampil | Tampil sebagai isi utama default | Disetujui: mengikuti default objek utama. |

Untuk `Linework` dan `ShadedView`, visibility kategorinya harus sama satu sama
lain. Matriks ini menetapkan target `RenderedView`; kedua mode kerja memakai
aturan visibility kerja bersama dan kontrol editor terpisah. Overlay seperti
grid, seleksi, handle, anchor editor, dan bounding inspector tetap dikendalikan
sebagai kategori editor tersendiri, bukan role dokumen. `visible` eksplisit
mengalahkan `views.<id>.filter.roles` untuk objek yang termasuk target view;
target view tetap menentukan himpunan objek yang tersedia.

Pemetaan default role, precedence `visible`/config, dan kebutuhan override
standar role adalah keputusan produk. Kolom v0.5 merangkum spec aktif; kolom
target akan menjadi perilaku normatif setelah amendemen spec diselesaikan.

### 6.3 Aturan ukuran

Disarankan agar setiap elemen memiliki semantik ukuran yang jelas:

- **Ukuran model:** mengikuti koordinat dan satuan model, sehingga berubah
  secara visual ketika zoom atau `scene.scale` berubah. Cocok untuk geometri
  nyata dan anotasi yang memang menjadi bagian gambar berskala.
- **Ukuran layar:** dipertahankan dalam satuan layar seperti piksel/titik UI
  ketika zoom atau skala scene berubah. Cocok untuk marker, label inspeksi,
  handle, overlay editor, serta ketebalan tampilan garis geometri dalam gambar
  kerja yang harus tetap mudah dibaca.
- **Ukuran hasil:** ditentukan untuk gambar yang disimpan/dicetak/diekspor,
  mengikuti aturan keluaran yang akan diputuskan terpisah.

Dengan demikian, ketebalan **garis geometri di layar editor** dan ketebalan
**garis bantu** adalah dua kontrol yang berbeda. Garis geometri dapat memiliki
ketebalan sumber/model, tetapi gambar kerja perlu menyediakan pengaturan
ketebalan layar agar garis tidak lenyap saat gambar berukuran besar di-fit.
Override layar ini hanya mengubah presentasi editor; ia tidak mengubah geometri,
nilai DSL, atau ketebalan yang dipakai gambar hasil. Ketebalan garis bantu
seperti guide dan sumbu tetap diatur terpisah. Ukuran garis, simbol point,
arrowhead, marker lain, dan font teks non-object dapat dikonfigurasi masing-
masing; nilai defaultnya ditetapkan kemudian. Nilai screen-space ini sama untuk
Linework dan mode kerja berwarna, serta tidak berubah karena zoom,
`scene.scale`, atau `view.scale`.

Rekomendasi ini mengikuti pembedaan SketchUp antara screen text dan entitas
terhubung model serta pembedaan ukuran anotasi AutoCAD. Nilai default editor
yang disetujui ditetapkan pada §6.3.1.

### 6.3.1 Default gambar kerja

Default berikut berlaku terpisah tetapi bernilai sama untuk tab **Linework**
dan **ShadedView** pada editor Playground dan Flutter. Reset tab mengembalikan
nilai ini. Preferensi pengguna yang sudah tersimpan tetap dipertahankan.

| Pengaturan | Default |
| --- | --- |
| Object roles: `point`, `final`, `construction`, `guide`, `centerline`, `hidden`, `section`, `cut`, `fold` | Semua tampil |
| Indices | Mati |
| Anchor points | Mati |
| Labels | Mati |
| Bounding boxes | Mati |
| Dimensions | Tampil |
| Annotations | Tampil |
| Grid | Tampil |
| Line rendering | Static |
| Geometry stroke | 2 px |
| Helper stroke | 1 px |
| Point size | 8 px |
| Arrowhead size | 8 px |
| Marker size (marker non-point, termasuk anchor/control serta titik pangkal leader annotation) | 6 px |
| Auxiliary text size | 8 pt |
| Linework fill opacity | 50% (khusus Linework) |

`Indices` belum tersedia sebagai kontrol Flutter; karena itu Flutter tetap
menampilkan indeks dalam keadaan mati/default. `remark-relgeo` memakai
**ShadedView** sebagai default dan menerapkan seluruh nilai yang relevan untuk
SVG statis: semua object roles tampil, termasuk dimensions dan annotations;
screen-space memakai ukuran pada tabel. Editor overlays, termasuk anchors,
labels, bounding boxes, indices, dan grid, tidak dimasukkan. Skala teks 8 pt
dikonversi ke logical/CSS pixel (`8 × 96/72`) pada Flutter dan renderer SVG
karena jalur gambar tersebut mengonsumsi ukuran teks dalam pixel.

Saat **Indices** diaktifkan di Playground, nomor segmen memakai ukuran font
label dan ukuran badge yang tetap di screen-space terhadap zoom serta skala
presentasi. Indeks tetap overlay debug dan default-nya mati.

### 6.4 Tema Linework

Linework memakai foreground theme aktif sebagai warna garis, sehingga warna
berubah bersama light/dark theme dan profil kanvas. Tidak ada pemilih warna
manual di display settings. Warna authored pada stroke diabaikan untuk preview;
stroke eksplisit dan stroke default memakai foreground theme, kecuali DSL
menetapkan `stroke: none`. Fill authored diwarnai dengan foreground theme dan
opacity Linework default 50%, dikalikan `meta.opacity` bila ada. Jika DSL tidak
menetapkan fill, renderer tidak boleh menambahkan fill. `fill: none` dan
`stroke: none` tetap dihormati.

Warna kontras Linework berlaku juga untuk garis dan teks pada objek dokumen
`dimension` dan `annotation`, sehingga informasi ukur tetap terbaca dalam mode
ini. `meta.opacity`, ukuran, posisi, leader, arrow, dan nilai pengukuran tetap
mengikuti semantik dokumen dan kontrak renderer. Selection, anchors, bounding
box inspector, serta handle editor bukan objek dokumen; semuanya memakai warna
overlay tersendiri.

Aturan ini hanya mengganti warna/opacity presentasi dalam viewport Linework.
Ia tidak menulis ulang metadata dan tidak memengaruhi hasil ekspor. Ekspor
mengikuti nilai authored dan ExportConfig yang eksplisit. Pada ShadedView,
warna DSL eksplisit tetap dipakai; stroke tanpa warna DSL menggunakan
foreground theme aktif. Perubahan theme tidak mengubah warna authored atau
keluaran RenderedView. Kertas preview RenderedView selalu putih (`#fff`) dan
tidak mengikuti dark/light theme; tema tetap mengatur chrome editor dan area
viewport di luar kertas.

### 6.5 Batas kontrol editor dan gambar hasil

Kontrol **tampilan editor** dan **gambar hasil** terpisah. Output normal memakai
default role dari spec 24.4; grid dan overlay editor seperti selection serta
handles dikecualikan. `meta.visible` dan `views.<id>.filter.roles` mengikuti
semantik DSL yang berlaku. ExportConfig dapat meminta override yang memang
diizinkan renderer untuk inspection/debug, tanpa menulis ulang DSL. API harus
menyatakan secara eksplisit bagaimana filter output berinteraksi dengan filter
role view dan `meta.visible`.

## 7. Rekomendasi bentuk UI awal

Tanpa menetapkan desain visual final, susunan berikut mengikuti pola aplikasi
yang telah dikenal:

```text
Tampilan
  Mode: [Linework | ShadedView | RenderedView]

  Elemen dokumen
    [x] Geometri
    [x] Objek point
    [x] Dimensi
    [x] Label
    [x] Guide / konstruksi

  Overlay editor
    [x] Anchor dan control point
    [x] Grid dan sumbu
    [x] Seleksi dan handles

  Gaya elemen bantu
    Ukuran marker: ...
    Ketebalan garis bantu: ...
    Ukuran teks: ...
    Tema Linework: [Otomatis | Terang | Gelap]

  Gaya geometri pada gambar kerja
    Ketebalan garis di layar: ...

Gambar hasil
  Pengaturan keluaran tersendiri (belum ditetapkan di dokumen ini)
```

Contoh di atas membantu mendiskusikan pengelompokan kontrol; ia bukan wireframe
UI final dan bukan kontrak API.

## 8. Batas relasi dengan Rencana 16

Rencana 16 membahas `scene.scale` sebagai skala presentasi seluruh gambar.
Kebijakan ini membahas bagaimana editor menyajikan dan mengontrol visibilitas
berbagai elemen.

Implikasi yang perlu dijaga saat desain lanjutan:

- geometri mengikuti semantik `scene.scale` yang berlaku;
- overlay editor yang memakai ukuran layar tetap terbaca ketika `scene.scale`
  berubah;
- anotasi model yang memang mewakili ukuran nyata tidak boleh diam-diam diubah
  menjadi overlay layar;
- pemilihan mode tampilan tidak boleh mengubah koordinat, nilai ukur, atau
  geometri dokumen.

Dokumen kebijakan ini tidak mengubah, memperluas, atau menafsirkan ulang kontrak Rencana
16. Jika implementasi menemukan pertentangan, perilaku `scene.scale` yang telah
ditetapkan harus diaudit secara eksplisit sebelum perubahan kontrak apa pun.

## 9. Aturan lintas-lapisan yang disetujui

Aturan ini menjelaskan sumber nilai, pemilik tanggung jawab, dan batas antara
preview dengan output. Ia menjadi sasaran desain Rencana 17 setelah disetujui.

### 9.1 DSL dan metadata dokumen

DSL menyimpan **maksud gambar yang authored** dan atribut yang memang merupakan
bagian dokumen:

- geometri, transform, unit, `scene.scale`, `views.<id>.scale`, ukuran frame,
  padding, alignment, serta target presentasi;
- properti tampilan yang ditulis author, seperti `meta.stroke`, `meta.fill`,
  `meta.strokeWidth`, opacity, role, dash, dan tipografi pada objek yang
  mendukungnya;
- objek presentasi nyata seperti `dimension` dan `annotation`.

Nilai DSL menjadi sumber utama untuk renderer dan output. Pengaturan preview
tidak boleh menulis ulang source, metadata, atau resolved geometry. Renderer
tetap menerapkan semantik normatif spec, termasuk aturan `scene.scale` dan
`strokeWidth` final-output.

Interpretasi field:

| Nilai DSL | Pengaruh sesuai keputusan |
| --- | --- |
| `meta.stroke`, `meta.fill`, `meta.opacity` | Gaya authored untuk gambar hasil. Gambar kerja biasa mengikutinya; mode Linework boleh mengganti warna/fill pada tampilan saja tanpa menulis ulang DSL. |
| `meta.strokeWidth` | Nilai authored untuk gambar hasil. Pada gambar kerja, konfigurasi Static atau Relative menentukan lebar layar; Relative boleh membaca nilai ini sebagai input satu arah. |
| `meta.role` | Kategori presentasi/filter, misalnya `construction`, `dimension`, atau `annotation`. Nilai ini bukan mode tampilan. |
| `meta.visible` | Jika `false`, object tidak dirender sesuai metadata spec. Ini berbeda dari role default dan tidak mengubah default role visibility. |
| `views.<id>.filter.roles` | Bila view dipilih, hanya role yang dicantumkan yang disertakan; jika tidak ada filter, semua role diikutsertakan. Ini adalah kontrak spec untuk subset view. |
| `meta.label` | Metadata label/debug yang didukung renderer; bukan pengganti objek `annotation` yang ditujukan menjadi isi gambar. |
| `meta.layer` | Tidak boleh dianggap setara `role`. Perilaku pengelompokan/filter per layer harus lebih dulu dibakukan di spec; saat ini keberadaan field pada tipe belum cukup menjadi kontrak. |
| Properti DSL `pointShape` pada objek `point` | Pilihan bentuk tercantum di geometry spec; jika tidak diberikan, tampilannya bergantung pada renderer. Effective role default `final` membuat point terlihat pada output default. Gambar kerja mengatur ukurannya lewat konfigurasi editor. Ini berbeda dari marker overlay anchor/selection. |
| `dimension`/`annotation` | Default role `dimension` dan `annotation` tampil pada output sesuai spec; keduanya tetap dapat difilter berdasarkan target/view atau override renderer yang eksplisit. Linework dan mode kerja berwarna memakai aturan visibility gambar kerja yang sama. |

### 9.2 Core dan resolver

Core bertanggung jawab memvalidasi, menyelesaikan, dan meneruskan makna dokumen:

- validasi nilai DSL dan diagnostic yang stabil;
- menghitung geometri, dependency, bounds, scene/view/sheet, dan faktor
  presentasi sesuai kontrak;
- mempertahankan metadata authored agar renderer dapat menggunakannya;
- menyediakan resolved model yang deterministik dan netral terhadap UI.

Core tidak menyimpan mode viewport, tema aplikasi, preferensi zoom, pilihan
overlay sementara, atau state dialog ekspor. Core tidak boleh menerapkan
override tampilan editor pada geometri atau nilai pengukuran.

### 9.3 Renderer dan render request

Renderer adalah backend gambar tanpa state UI. Ia menerima resolved scene dan
request eksplisit, lalu mengubahnya menjadi output yang didukung backend. Untuk
SVG Renderer, itu berarti menyerialisasi geometri dan presentasi menjadi SVG;
renderer bukan editor, bukan pemilik preferensi pengguna, dan bukan penentu
mode viewport yang sedang dipilih.

**Kemampuan SVG Renderer yang ada sekarang** dirinci pada audit bagian 12. Secara
ringkas, API-nya sudah dapat memilih scene/view/sheet, memfilter technical role,
menerapkan opsi stroke seperti hairline dan non-scaling stroke, serta
menambahkan beberapa elemen diagnostik. Ia juga membingkai SVG dengan padding
dan dukungan ukuran minimum auto-size. API tersebut belum menyediakan satu
kontrak mode tampilan `Linework`/`Shaded`/`Rendered`, belum punya konfigurasi
umum untuk ketebalan garis layar yang dapat diatur pengguna, dan belum menerima
preferensi preview Playground/Flutter sebagai model yang tersatukan.

**Target kebijakan setelah keputusan ini diterapkan:** SVG Renderer harus
mendukung penuh seluruh mode gambar yang dibakukan dan seluruh konfigurasi
render/output yang termasuk kontraknya. Cakupan renderer tidak dibatasi hanya
pada fitur yang kebetulan dipakai satu editor atau satu jalur ekspor.

**Batas tanggung jawab renderer:**

- Menggambar geometri dan objek presentasi dokumen dari resolved scene.
- Menerapkan opsi eksplisit yang memang didukung format, seperti target,
  filter, stroke policy, frame, dan atribut aksesibilitas.
- Menyediakan API stabil serta deklarasi capability agar pemanggil dapat
  mengetahui mana yang didukung.
- Menghasilkan output deterministik; tidak membaca theme, zoom, pilihan UI
  terakhir, atau penyimpanan preferensi editor.

Pembagian tanggung jawab bukan pembatasan capability dan bukan larangan
tumpang-tindih. Renderer boleh mendukung mode gambar, konfigurasi, serta
diagnostic/overlay rendering secara lengkap; editor boleh mendukung kemampuan
serupa untuk tampilan native-nya. Pemanggil menentukan secara eksplisit mana
yang dipakai, di-override, atau dimatikan. Contohnya, Playground dapat meminta
renderer memakai Linework tetapi mematikan anchor/bounds milik renderer, lalu
menggambar selection dan handles sebagai overlay browser sendiri. Flutter dapat
menerapkan mode visual yang sama pada `CanvasPainter` dan mengelola overlay
native-nya sendiri.

SVG Renderer dan painter Flutter tetap backend yang berbeda. Kesamaan perilaku
berasal dari kontrak semantik/config bersama serta bukti conformance; ia tidak
mengharuskan kedua surface menggunakan implementasi internal yang sama. Pilihan
untuk merender overlay oleh renderer atau editor adalah keputusan per request,
bukan alasan untuk mengurangi dukungan renderer.

Untuk gambar hasil, renderer/exporter wajib mempertahankan ukuran garis
authored sesuai satuan output. `scene.scale` mengubah geometri/frame menurut
kontrak scene, tetapi tidak boleh mengubah garis authored `1 mm` menjadi
`0.25 mm`. Perilaku ini perlu dibuktikan lintas opsi `physicalMode`, view, SVG
Renderer, dan Flutter exporter sebelum dinyatakan terpenuhi.

### 9.4 Playground

Playground adalah pemilik **pengalaman gambar kerja di browser**, bukan pemilik
semantik dokumen atau aturan output. Tanggung jawabnya:

- pemilih mode tampilan dan target preview;
- kontrol visibility kategori dan overlay editor;
- ukuran layar garis geometri, marker, teks/label bantu, serta tema preview;
- zoom, pan, fit, interaksi seleksi, dan penyimpanan preferensi browser;
- pemetaan kontrol UI ke render request preview yang eksplisit;
- menampilkan pilihan target (scene/model atau view/sheet) terpisah dari mode
  visual; target memilih bagian gambar, sedangkan mode visual memilih cara
  menyajikannya;
- mengatur elemen HTML/SVG yang memang overlay browser, termasuk toolbar,
  zoom/pan, seleksi, dan state interaksi.

Playground boleh meminta SVG Renderer menggambar scene, lalu menerapkan
presentasi layar yang spesifik browser. Implementasi saat ini memang mengubah
lebar stroke SVG di komponen preview untuk mode Static/Relative; pada source
sekarang ini dilakukan oleh editor, sedangkan target kebijakan juga mewajibkan
renderer mendukung policy gambar yang dibakukan. Playground juga saat ini
menggunakan worker/rendered SVG aktif sebagai sumber ekspor dan mengirim sebagian
filter/flag preview ke sana. Itu adalah coupling yang ditemukan dalam audit dan
harus dipisahkan agar tujuan akhir “gambar hasil tepat/benar” tidak bergantung
pada state gambar kerja.

Preference Playground berlaku pada viewport dan tidak mengubah DSL. Preference
tidak boleh masuk ke ekspor diam-diam. Jika ekspor ingin memakai pilihan
visibility tertentu, Playground harus menyalinnya ke ExportConfig yang eksplisit
dan dapat ditinjau. Preferensi browser boleh disimpan pada scope aplikasi.

### 9.5 Flutter Workbench

Flutter Workbench adalah pemilik **pengalaman gambar kerja pada aplikasi
Flutter**. Ia tidak memakai SVG Renderer untuk menggambar viewport: ia
menyelesaikan dokumen melalui jalur Flutter lalu menggambar dengan `CanvasPainter`
dan painter khusus. Karena itu, Flutter harus menerapkan sendiri kontrak
presentasi bersama pada backend native-nya.

Tanggung jawab Workbench:

- menyediakan kontrol mode tampilan, target model/view/sheet, role visibility,
  overlay editor, ukuran layar, tema/profil, dan interaksi viewport;
- menyimpan preference Workbench pada scope aplikasi/pengguna, bukan sebagai
  field DSL;
- menerjemahkan pilihan editor menjadi konfigurasi painter yang eksplisit;
- memisahkan filter konten dokumen dari overlay interaksi editor saat paint,
  hit testing, maupun ekspor.

Kemampuan saat ini lebih sempit dari target kebijakan: Workbench mempunyai
theme/profil, filter technical role, toggle anchors/labels/bounds, dan
kompensasi ketebalan stroke terhadap zoom; belum ada kontrol pengguna untuk
mode Linework, ketebalan garis layar, atau ukuran elemen bantu secara umum.
Grid viewport juga digambar terpisah oleh `GridPainter`. Ekspor SVG Flutter
merupakan jalur tersendiri melalui `SvgExporter`, bukan snapshot dari
`CanvasPainter` dan bukan pemanggilan SVG Renderer. Maka parity preview dan
output harus diuji secara eksplisit di kedua jalur Flutter tersebut.

Profile CAD/Blueprint/Paper dan tema terang/gelap mengatur appearance aplikasi.
Mereka bukan mode Linework dan tidak boleh mengubah metadata dokumen atau
gambar hasil kecuali pilihan output yang eksplisit memang meminta override.

### 9.5.1 Modularitas backend Flutter

Karena Flutter Workbench tidak menggunakan package TypeScript
`renderer-svg` untuk menggambar viewport, Flutter memiliki tanggung jawab nyata
untuk mengimplementasikan semantik presentasi yang sama pada backend native.
Kebebasan memilih `Canvas` memberi integrasi dan performa native, tetapi juga
berarti mode, ukuran, filter, dan aturan overlay tidak otomatis diwarisi dari
SVG Renderer. Karena itu, modularitas Flutter adalah syarat arsitektur untuk
mencegah implementasi mode baru menambah tanggung jawab yang tak terkelola pada
satu painter besar.

Targetnya adalah modul yang kohesif dan dapat dikonformansikan secara terpisah,
sekurangnya untuk:

- request/config gambar kerja dan output serta resolver style/policy;
- rendering primitive geometri menurut mode visual;
- objek presentasi dokumen seperti dimension dan annotation;
- overlay editor native seperti grid, selection, anchor, handle, dan bounds;
- pemetaan viewport, zoom, skala presentasi, dan ukuran screen-space;
- ekspor SVG yang memakai kontrak/config output yang sama, tetapi tidak
  mengambil state viewport secara implisit.

Daftar ini menetapkan batas tanggung jawab, bukan nama file/class wajib.
`CanvasPainter` sebaiknya mengorkestrasi modul, bukan menjadi tempat semua
aturan mode, geometry dispatch, anotasi, overlay, dan ukuran berkembang bersama.
Exporter juga tetap jalur berbeda dari painter; kesamaan harus datang dari
kontrak dan fungsi presentasi yang dapat digunakan bersama, bukan dari
menganggap painter dapat diekspor langsung.

**Kondisi saat ini:** Flutter sudah memiliki helper terpisah seperti
`RenderStyle`, `RenderHierarchy`, `RenderPresentational`,
`RenderTypography`, dan `GridPainter`. Namun `CanvasPainter` masih menangani
banyak jenis geometri, dimension, annotation, serta overlay dalam satu file
besar; `SvgExporter` juga merupakan implementasi output tersendiri. Jadi
arsitektur tidak sepenuhnya monolitik, tetapi belum menyediakan modul mode dan
konfigurasi gambar kerja lintas-backend yang lengkap. Implementasi Rencana 17
sebaiknya mengembangkan seam yang ada dan menambah modul sesuai kebutuhan,
bukan melakukan rewrite besar tanpa bukti.

### 9.5.2 Target kemampuan dan tanggung jawab per surface

Tabel ini menyatakan target setelah kebijakan diimplementasikan, bukan status
source saat ini. Kondisi aktual tetap dicatat terpisah pada bagian 12.

| Kemampuan target | SVG Renderer | Playground | Flutter Workbench |
| --- | --- | --- | --- |
| Semua mode gambar yang dibakukan | Mengimplementasikan setiap mode dan konfigurasi render/output yang masuk kontrak. | Menyediakan pemilih mode untuk gambar kerja dan mengirim request yang sesuai. | Menyediakan mode semantik yang sama lewat backend native-nya. |
| Target scene/view/sheet | Mendukung target render yang ditetapkan API dan output SVG-nya. | Memilih target secara terpisah dari mode gambar. | Memilih target secara terpisah dari mode gambar dan menggambarnya pada viewport native. |
| Gaya garis dan ukuran | Mendukung policy ukuran/stroke yang dibakukan, termasuk preview dan output. | Mengelola pengaturan keterbacaan layar, zoom, dan preferensi browser; dapat mengirim override eksplisit ke renderer. | Mengelola pengaturan keterbacaan layar, zoom, dan preference Workbench dengan hasil semantik setara. |
| Overlay dan diagnostic | Menyediakan opsi render overlay/diagnostic yang memang menjadi capability backend. | Mengelola overlay browser sendiri; boleh mematikan opsi overlay renderer dan menggambar overlay editor sendiri. | Mengelola overlay native sendiri; boleh mematikan opsi overlay renderer dan menggambar overlay Workbench sendiri. |
| Filter kategori | Mendukung filter kategori/role dalam render request. | Menyediakan kontrol kategori yang relevan bagi editor; preview filter tidak otomatis menjadi export filter. | Menyediakan kontrol kategori yang relevan bagi editor; preview filter tidak otomatis menjadi export filter. |
| Tema dan preference | Tidak memiliki theme atau penyimpanan preference aplikasi; menerima nilai style eksplisit. | Memiliki theme dan preference browser; menerjemahkannya menjadi request tampilan. | Memiliki theme/profile dan preference Workbench; menerjemahkannya ke backend native. |
| Gambar hasil/ExportConfig | Menerapkan kontrak output penuh pada SVG, termasuk ukuran garis fisik authored. | Menyediakan alur ekspor mandiri dari state preview dan membentuk ExportConfig eksplisit. | Menyediakan alur ekspor mandiri dari state preview dan menerapkan kontrak output yang sama melalui exporter-nya. |
| Dukungan tumpang-tindih | Boleh mendukung fitur yang juga dimiliki editor, termasuk diagnostic overlay. | Boleh memilih kemampuan renderer atau menggantinya dengan implementasi overlay browser. | Boleh memilih kemampuan renderer atau menggantinya dengan implementasi overlay native. |

Matriks ini membedakan target kemampuan setiap surface dan membolehkan
kemampuan yang saling tumpang-tindih. “Didukung renderer” tidak otomatis berarti
editor wajib memakai implementasinya; editor dapat mengaktifkan, menonaktifkan,
atau menggantinya sesuai kebutuhan. “Tersedia di editor” juga tidak otomatis
berarti preference preview masuk ke output akhir.

### 9.5.3 `remark-relgeo` sebagai konsumen preview

`remark-relgeo` bukan editor interaktif. Tugasnya menyajikan blok RelGeo di
dalam dokumen Markdown sebagai gambar preview yang mudah dibaca. Karena itu,
default yang disetujui adalah **ShadedView**, bukan mode yang berorientasi
inspeksi seperti Linework. Ini adalah pilihan presentasi default untuk consumer
tersebut; ia tidak mengubah DSL atau menetapkan bahwa ekspor final harus
menggunakan tampilan yang sama.

Consumer dapat memilih mode yang tersedia dan mengonfigurasinya, paling tidak
melalui konfigurasi plugin dan bila berguna melalui metadata per code fence.
Prioritas yang disetujui:

1. konfigurasi eksplisit pada blok Markdown;
2. konfigurasi default plugin/site;
3. default consumer `ShadedView`.

Pilihan hanya boleh ditawarkan bila jalur render yang dipakai mendukungnya.
Jika suatu mode belum tersedia, consumer perlu memberi diagnostic yang jelas
atau memakai fallback terdokumentasi; ia tidak boleh diam-diam menyebut output
authored saat ini sebagai mode ShadedView. Config ini milik integrasi Markdown,
bukan preference viewport Playground atau Flutter.

**Implementasi sekarang:** `remark-relgeo` memanggil `compileRelGeo` lalu
`renderToSVG`; jalur built-in hanya meneruskan `padding` dan `sheet` ke renderer.
Fence dapat menentukan `profile`, `unit`, `padding`, dan `sheet`, tetapi tidak
punya pilihan mode visual. Plugin juga menyediakan hook `renderPreview` untuk
consumer yang ingin memasok SVG sendiri, dengan validasi keamanan. Jadi default
ShadedView dan pemilihan mode belum terimplementasi; output authored default
saat ini hanyalah preview SVG renderer.

**Target dukungan:** `remark-relgeo` dapat meminta setiap mode yang didukung
renderer melalui konfigurasi consumer, dengan ShadedView sebagai default.
Ini tidak menjadikannya editor: tidak ada zoom, selection, atau overlay
interaktif yang harus disediakan plugin Markdown.

### 9.6 Batas objek dokumen dan overlay editor

- Viewport grid, axes, selection, hover, handles, anchor/control-point markers,
  bounding-box inspector, serta guide sementara adalah overlay editor secara
  default.
- Objek DSL seperti `point`, garis konstruksi, dimension, dan
  annotation adalah isi dokumen walaupun memiliki role non-final.
- Tampilan dapat menyediakan satu toggle global overlay dan toggle per
  kategori; kategori objek dokumen difilter melalui role/layer policy.
- Nama “Layers” hanya boleh digunakan untuk kontrol yang benar-benar mengelola
  grouping/layer. Kontrol role saat ini sebaiknya diberi label “Roles” atau
  “Kategori gambar” agar tidak mengklaim semantik layer.
- Overlay editor tidak ikut ekspor kecuali pengguna secara eksplisit memilih
  opsi diagnostic output.

### 9.7 Aturan ukuran dan skala

Gunakan tiga ruang ukuran yang berbeda:

1. **Model/document space:** geometri dan makna objek berasal dari DSL/core.
2. **Viewport/screen space:** ukuran tampilan gambar kerja berasal dari
   konfigurasi editor dan ditampilkan dalam logical pixels.
3. **Output space:** ukuran hasil ditentukan DSL bila DSL mengatur nilai itu;
   konfigurasi ekspor mengisi nilai yang tidak ditentukan DSL dan menangani
   pilihan berkas/output yang tidak memiliki padanan DSL.

Kebijakan gambar kerja yang telah disepakati:

- konfigurasi gambar kerja mengatur ukuran simbol objek `point` (tetapi bentuk
  `pointShape` tetap dari DSL), ukuran arrowhead, ukuran text yang bukan objek
  dokumen, dan ketebalan stroke yang terlihat, termasuk stroke geometri;
- konfigurasi editor menentukan kebijakan dan hasil ukuran kerja. **Static**
  memakai nilai screen-space dari konfigurasi secara langsung; nilai ukuran
  authored tidak menentukan ukuran tampilan dalam mode ini. **Relative** juga
  dipilih dan dikonfigurasi oleh editor, tetapi boleh membaca ukuran authored
  atau dependency dokumen sebagai input satu arah dalam perhitungan ukuran
  screen-space;
- Relative tidak menulis balik ke nilai yang dibacanya, DSL/meta, geometri,
  dependency, atau hasil operasi yang bergantung pada nilai tersebut. Nilai
  authored/dependency boleh memengaruhi lebar tampilan Relative, tetapi lebar
  tampilan itu tidak memengaruhi kembali sumbernya atau hasil downstream;
- untuk input dan konfigurasi yang sama, ukuran screen-space pada Static maupun
  Relative tidak berubah akibat zoom, `scene.scale`, atau `view.scale`;
- Linework memakai foreground theme untuk stroke dan teks objek dokumen,
  termasuk dimension dan annotation; fill hanya diwarnai bila DSL menentukan
  fill. Opacity fill adalah nilai Linework (default 50%) dikalikan
  `meta.opacity` bila ada. Pola garis DSL/spec tetap dipertahankan;
- ShadedView mempertahankan warna DSL eksplisit serta pola garis DSL/spec.
  Stroke tanpa warna DSL memakai foreground theme yang sama dengan Linework.
  Ukuran screen-space dan visibility kedua mode tetap sama;
- `fill: none` dan `stroke: none` tetap berlaku. Selection, anchor, handles, dan
  overlay editor lain memakai palet overlay tersendiri;
- perubahan style Linework hanya berlaku pada preview dan tidak mengubah DSL,
  nilai model, `meta.strokeWidth`, atau export default;
- kontrol ketebalan garis geometri, garis bantu, ukuran point, arrowhead, dan
  text non-object merupakan nilai konfigurasi presentasi tersendiri; jangan
  menyamakan objek dokumen dengan overlay editor;
- pilihan gambar kerja tidak menulis ulang DSL atau mengubah geometri, ukuran
  dokumen, maupun hasil ekspor.

`scene.scale` tetap mengikuti Rencana 16 untuk transformasi geometri dan frame.
Pada gambar kerja, renderer/editor menerapkan konfigurasi screen-space di atas.
Pada gambar hasil, geometri mengikuti skala scene/view tetapi ukuran stroke
authored tetap sesuai satuan output: `1 mm` tidak menjadi `0.25 mm` pada
`scene.scale: "1:4"` atau karena view diskalakan. Ukuran text, arrowhead, dan
annotation pada output tetap mengikuti nilai DSL yang eksplisit, atau
konfigurasi RenderedView yang sama untuk preview dan ekspor bila DSL tidak
menentukannya. Preference Linework/ShadedView tidak menjadi input output.
Angka `meta.strokeWidth` tanpa unit mengikuti
`scene.unit`, lalu dikonversi renderer ke satuan fisik output.

### 9.8 Konfigurasi ekspor

Perintah ekspor memakai **ExportConfig** untuk target, frame, skala, metadata,
dan format. Pengaturan style dan visibility RenderedView digunakan bersama
oleh preview RenderedView serta ekspor; pengaturan Linework/ShadedView dan
overlay editor tidak masuk ke output. Kelompok opsi yang dapat ditawarkan:

| Kelompok | Opsi yang termasuk |
| --- | --- |
| Target | ExportConfig memilih target scene/view/sheet yang sudah didefinisikan DSL; pemilihan target tidak menulis ulang definisi view/sheet. |
| Format | Format file yang didukung backend (saat ini SVG pada jalur utama yang diaudit); format lain hanya muncul bila tersedia. |
| Frame | Width/height, unit, padding, alignment, dan ukuran lain yang ditetapkan eksplisit dalam DSL menang. Jika tidak ditetapkan dalam DSL, ExportConfig berlaku sebelum default spec/renderer. |
| Skala | Nilai `scene.scale`/`view.scale` yang ditulis eksplisit di DSL menang; jika DSL tidak menuliskannya, ExportConfig berlaku sebelum default skala spec. |
| Ukuran cetak SVG | Atribut root `width`/`height` mencerminkan ukuran fisik frame final. Auto-size menghitung frame dari geometri sesudah `scene.scale`/`view.scale` dan menambahkan padding di luar skala; dimensi frame eksplisit tetap berukuran sesuai nilainya. `m` diserialisasi sebagai `mm`, `px` dipertahankan sebagai unit absolut CSS/SVG. Cetak pada actual size/100% untuk mempertahankan skala; “fit to page” dapat mengubahnya. |
| Latar SVG | Transparan jika `ExportConfig.background` tidak diisi. Latar hanya ditambahkan jika diminta eksplisit; tema aplikasi tidak menjadi latar output. Komponen isi sheet seperti title block tetap dapat memiliki fill sendiri. |
| Visibilitas | Baseline v0.5 mengikuti default role spec 24.4. Target keputusan: `visible` eksplisit pada objek DSL mengalahkan filter role view dan konfigurasi konsumen; bila tidak ada, filter view dan konfigurasi `RenderedView`/ExportConfig global atau per kategori berlaku, lalu default objek utama tampil dan elemen pendukung tersembunyi. Config state memakai `null` (default), `true` (tampil), atau `false` (tersembunyi); reset menghapus override ke `null`. Tidak ada konfigurasi konsumen per objek. Grid/overlay editor tidak termasuk output normal. |
| Gaya output | Nilai authored seperti stroke, fill, opacity, stroke width, font, arrowhead, ukuran point, dan `pointShape` menang bila didefinisikan. Jika DSL tidak mendefinisikannya, pengaturan style RenderedView yang sama untuk preview dan ekspor berlaku sebelum default spec/renderer; aplikasi meneruskannya melalui ExportConfig. Lebar stroke geometry/helper, Point size, Arrowhead size, dan Marker size memakai `mm`; font size memakai `pt`. Satu Point size berlaku untuk semua bentuk `pointShape`; Marker size mengatur titik pangkal leader annotation, sementara Arrowhead size mengatur kepala berbentuk panah. Pada SVG dengan `vector-effect="non-scaling-stroke"`, serialisasikan lebar dengan satuan fisik eksplisit (misalnya `stroke-width="1mm"` atau nilai ekuivalen `0.1cm`) agar hasil tidak bergantung pada skala scene/view. Ekspor menormalisasi lebar ke `mm`; unit scene tanpa suffix, seperti `0.1` pada scene `cm`, bukan representasi kontrak fisik yang diinginkan. Overlay editor seperti anchor/control handles tidak menjadi bagian dari RenderedView/export normal. Transformasi seperti monochrome memerlukan keputusan terpisah. |
| Anotasi dan diagnostic | Default visibility dimension/annotation/point mengikuti role spec 24.4 (`dimension` dan `annotation` terlihat; point tanpa role efektif `final`). Grid, anchor/control-point handles, bounding inspector, selection, dan debug labels dikecualikan dari output normal. Override role untuk inspection/debug/work mode harus eksplisit. |
| Metadata file | Title/description aksesibilitas, nama file, dan format-specific metadata. |

Aturan prioritas output umum: nilai yang ditulis eksplisit di DSL menang atas
nilai konfigurasi yang berbeda untuk field yang sama. Jika DSL tidak menulis
field itu, pengaturan RenderedView berlaku sebelum default spec/renderer dan
diteruskan ke ExportConfig oleh aplikasi. ExportConfig juga mengatur pilihan
output yang tidak memiliki padanan di DSL, seperti format berkas atau nama
berkas. Khusus visibility `RenderedView`, `visible` eksplisit
pada objek bersifat otoritatif dan tidak dapat dioverride oleh konfigurasi
konsumen. Jika `visible` tidak ditulis, konfigurasi global atau per kategori
berlaku, lalu default per kategori. Konfigurasi per objek tidak disediakan.
State konfigurasi global/per kategori bersifat tri-state: `null` berarti
default/inherit, `true` berarti tampil, dan `false` berarti tersembunyi. Reset
menghapus override atau menetapkan state ke `null` agar default kembali
berlaku; reset tidak mengubah atau menulis ulang DSL, termasuk nilai `visible`
eksplisit. UI harus membedakan keadaan Default dari `false`; tampilan lebih
redup boleh dipakai, tetapi kontrol Default tetap aktif dan dapat dipilih.
Grid serta overlay editor tidak masuk hasil normal. Objek di luar target
scene/view/sheet terpilih tidak ditambahkan hanya karena `visible: true`.
Untuk objek yang termasuk target tersebut, `visible` eksplisit juga mengalahkan
`views.<id>.filter.roles`.
Preferensi viewport tidak menjadi input ekspor. Jika produk kelak menginginkan
transformasi output seperti monochrome atau override authored, hal itu harus
dinamai dan disetujui sebagai operasi output tersendiri; bukan precedence
konfigurasi yang diam-diam mengalahkan DSL.

Preview RenderedView memakai kertas putih untuk membantu pemeriksaan visual,
tetapi SVG ekspor default berlatar transparan. Warna tema maupun warna kertas
preview tidak disalin ke output. Ukuran root SVG ekspor harus berupa ukuran
fisik frame final agar aplikasi cetak dapat menghormati skala gambar; pengguna
perlu memilih actual size/100% dan bukan fit-to-page bila ukuran harus tepat.

Ekspor adalah jalur hasil yang wajib **lengkap dan benar sebelum fitur dianggap
selesai**. Setiap opsi ExportConfig yang masuk kontrak harus diterapkan dengan
benar oleh jalur ekspor yang menyatakannya didukung. Implementasi tidak boleh
diam-diam mengabaikan opsi, mengeluarkan hasil parsial, atau mengandalkan
kemiripan tampilan preview sebagai bukti kebenaran output. Bila format memang
tidak dapat mewakili suatu opsi, kegagalan harus eksplisit dan dapat ditindak;
surface tetap belum memenuhi kontrak sampai ada keputusan format/fallback yang
diterima.

Playground dapat mendelegasikan pembuatan SVG hasil langsung ke `renderer-svg`
dengan ExportConfig eksplisit. Ini jalur yang disarankan agar ekspor tidak
menyalin SVG viewport aktif atau menduplikasi serializer. Flutter tidak memakai
package TypeScript itu; `SvgExporter` native Flutter tetap harus menghasilkan
output yang sama maknanya dan lulus conformance penuh terhadap fixture/config
bersama.

### 9.9 Urutan prioritas nilai

| Konteks | Prioritas tertinggi → terendah |
| --- | --- |
| Geometri dan makna dokumen | Nilai DSL tervalidasi → hasil resolver. UI tidak boleh mengubahnya. |
| Gambar kerja: ukuran keterbacaan | Konfigurasi mode/editor → ukuran screen-space. Static memakai nilai layar secara langsung; Relative boleh membaca ukuran authored/dependency sebagai input satu arah. Input yang sama menghasilkan ukuran tetap terhadap zoom atau `scene.scale`/`view.scale`. Hasil tampilan tidak menulis balik atau mengubah dependency/downstream. |
| Gambar kerja: properti lain | Linework memakai foreground theme untuk stroke dan fill authored, tanpa menambah fill yang tidak ditentukan DSL; pola garis DSL/spec dipertahankan. ShadedView mempertahankan warna DSL eksplisit dan pola garis; stroke yang tidak ditentukan memakai foreground theme yang sama. Ukuran garis mengikuti konfigurasi screen-space editor pada kedua mode. Tidak ada konfigurasi untuk mengganti pola role. Visibility keduanya sama. |
| Gambar hasil | Nilai DSL eksplisit → pengaturan RenderedView bersama untuk preview/ekspor jika DSL tidak menuliskannya → default spec/renderer. ExportConfig membawa pengaturan itu dan tidak mengalahkan nilai DSL yang ada. `scene.scale` dan `view.scale` mengubah geometri/frame, bukan ukuran fisik stroke authored. |
| Tema/palette aplikasi | Pilihan theme/profile editor → palette default aplikasi; tidak mengubah DSL atau output authored kecuali diminta lewat ExportConfig. |
| Visibility | Current v0.5: default role spec + `meta.visible` + filter role view. Target: `visible` eksplisit per objek dari DSL mengalahkan filter role view dan konfigurasi konsumen; tanpa nilai itu, filter role view dan konfigurasi RenderedView global/per kategori berlaku, lalu default objek utama tampil dan elemen pendukung tersembunyi. Tidak ada config konsumen per objek. Reset menghapus override konfigurasi. Grid/selection/handle editor tidak diekspor pada output normal; objek di luar target terpilih tidak ditambahkan oleh `visible: true`. |

### 9.10 Kesamaan lintas platform dan bukti

- Render request dan konsep visibility/line policy memiliki nama serta semantik
  yang konsisten, walau kontrol UI native berbeda.
- Conformance fixture menggunakan dokumen dan request yang sama untuk renderer
  SVG, Playground, Flutter preview, dan exporter yang relevan.
- Verifikasi bahwa setiap surface mendukung semua capability yang menjadi
  tanggung jawabnya; capability bersama boleh diimplementasikan pada lebih dari
  satu surface tanpa pembatasan tumpang-tindih.
- Verifikasi request ketika renderer diminta menggambar mode tertentu tetapi
  overlay renderer dimatikan dan overlay editor digambar oleh Playground atau
  Flutter sendiri.
- Bukti visual memeriksa screen-space thickness pada zoom berbeda, scene scale
  berbeda, serta view scale; bukti output membandingkan hasil ekspor dengan
  ExportConfig, memastikan style/visibility RenderedView cocok dengan preview,
  dan memastikan pengaturan Linework/ShadedView serta overlay editor tidak bocor.
- Setiap opsi harus menyatakan apakah didukung, diabaikan, atau tidak tersedia
  oleh backend; ketidaksamaan tidak boleh tersembunyi di default implisit.
- Ekspor baru dianggap lengkap bila seluruh opsi ExportConfig yang diterima
  benar-benar diterapkan; konfigurasi di luar dukungan format gagal dengan
  diagnostic eksplisit, tidak menghasilkan output parsial.

## 10. Arahan untuk detail yang belum ditetapkan

Keputusan produk yang menjadi persyaratan Rencana 17 sudah dicatat pada bagian
5–9 dan tidak perlu diminta ulang. Agent boleh memecah pekerjaan dan
menyelesaikan detail teknis berikut tanpa menunggu keputusan percakapan baru:

1. Unit kontrol screen-space, nilai default teknis, serta rumus Static/Relative.
   Ikuti konvensi unit dan opsi renderer yang sudah ada; catat alasan dan
   dampaknya pada API/compatibility sebelum implementasi.
2. Field lengkap ExportConfig dan validasinya. Terapkan DSL eksplisit sebagai
   nilai otoritatif; konfigurasi ekspor mengisi field yang tidak ditulis DSL;
   default role/spec menjadi fallback. Jangan membangun registry standar
   eksternal sebagai bagian dari scope minimum.
3. Pilihan teknis palette kontras Linework dan resolusi style fallback yang
   konsisten dengan prinsip mode di bagian 6. Pilihan ini boleh mengikuti
   kebutuhan tiap backend selama output semantiknya setara.
4. Penamaan alias untuk role `hidden` bersifat opsional. Pertahankan nama dan
   makna sekarang kecuali audit membuktikan ada ambiguitas normatif yang
   menghalangi implementasi; klarifikasi tidak boleh mengubah makna hidden-line.

Hal yang memang ditunda, bukan blocker: katalog/profil standar bidang atau
negara, pemilihan cakupan dan versi standar, serta mekanisme override standar
role. Simpan extension point dan dokumentasikan sebagai pekerjaan lanjutan.
Jika keputusan yang sudah disetujui ternyata saling bertentangan saat
diterapkan, agent harus mencatat bukti konflik dan dampaknya; task yang tidak
terdampak tetap berjalan.

Butir conformance yang bukan lagi keputusan produk: semua bentuk `pointShape`
yang sudah normatif di geometry spec harus didukung konsisten oleh seluruh
surface terkait. Paritas semantik antara Playground dan Flutter juga sudah
menjadi target; tata letak kontrol, tooltip, keyboard access, dan persistence
dapat dirancang mengikuti pola tiap platform. Gap yang ditemukan harus
ditangani sesuai acceptance criteria Rencana 17, bukan dipakai untuk membuka
ulang keputusan produk.

### 10.1 Daftar keputusan produk untuk amendemen spec

Spec aktif v0.5 adalah baseline sampai revisi disetujui dan dirilis; keberadaan
aturan lama tidak membatalkan keputusan produk yang dicatat di sini. Agent
melaksanakan amendemen berikut sebagai Tahap 0 Rencana 17, termasuk fixtures,
contoh, referensi silang, versioning, dan compatibility evidence:

- output default menampilkan objek utama dan menyembunyikan point serta elemen
  pendukung; `visible` eksplisit pada objek DSL mengungguli konfigurasi
  RenderedView/ExportConfig; konfigurasi konsumen hanya global atau per
  kategori, tidak per objek; reset menghapus override agar default berlaku;
- role `hidden` tetap berarti hidden-line yang digambar, sedangkan
  `meta.visible: false` berarti tidak dirender;
- ukuran gambar kerja untuk stroke, point, arrowhead, marker, dan teks non-object
  ditentukan konfigurasi screen-space, terpisah dari gambar hasil dan tetap
  terhadap zoom, `scene.scale`, serta `view.scale`;
- pola garis dan style role DSL/spec tidak dapat diganti lewat konfigurasi
  ad hoc; RenderedView mengikuti DSL, standar terpilih, lalu fallback spec;
  ShadedView mempertahankan warna/pola hasil resolusi itu, sedangkan Linework
  hanya mengganti warna dan mempertahankan pola. Ukuran stroke pada dua mode
  kerja tetap dari config screen-space;
- spec harus menyisakan ruang agar standar eksternal kelak dapat mengoverride
  default role; registry, profil, dan mekanisme pemilihannya ditunda;
- pada output, DSL eksplisit menang atas ExportConfig; ExportConfig mengisi
  nilai yang tidak ditetapkan DSL sebelum default spec/renderer;
- nilai numerik `meta.strokeWidth` tanpa unit mengikuti `scene.unit` dan harus
  dikonversi renderer ke satuan fisik output;
- stroke authored `1 mm` tidak mengecil menjadi `0.25 mm` karena
  `scene.scale: "1:4"` maupun `view.scale`; geometri dan measurement tetap
  mengikuti kontrak skala scene/view.

Unit screen-space dan rumus Relative adalah detail teknis yang harus ditetapkan
agent berdasarkan arahan pada §10 dan direkam sebagai bagian dari kontrak
Rencana 17. Konformansi implementasi terhadap konversi `meta.strokeWidth`
berbasis `scene.unit` dan invariansi stroke di bawah `scene.scale` serta
`view.scale` harus diverifikasi dengan fixture.

## 11. Bukan cakupan dokumen ini

- Mengubah DSL atau kontrak normatif RelGeo secara langsung dari dokumen
  keputusan ini. Perubahan tersebut termasuk scope Rencana 17 dan dilaksanakan
  agent melalui gate spec/versioning serta proses repo yang berlaku.
- Menentukan algoritme internal renderer/export secara rinci; dokumen ini
  menetapkan batas tanggung jawab dan hasil yang harus dikonformansikan.
- Memutuskan ukuran kertas, auto-size, padding, alignment, atau aturan output
  lainnya dari Rencana 16.
- Menetapkan desain final Playground atau Flutter.
- Menyamakan begitu saja seluruh elemen bantu dengan layer/tag.
- Mengklaim bahwa implementasi fitur-fitur di atas sudah ada atau telah diuji.

## 12. Snapshot audit implementasi saat ini

Audit source dilakukan pada **2026-12-03** terhadap workspace root
`1f5ae2955f15afefdc1ed42a7316a3ab7fad79e5` dan gitlink submodule yang aktif
saat itu. Ini adalah pembacaan kode dan kontrak, bukan hasil uji visual/runtime
baru. Tidak ada test dijalankan untuk audit ini. Temuan merekam perilaku yang
terlihat pada source; status “sudah ada” tidak berarti perilakunya sudah sesuai
dengan kebutuhan produk.

### 12.1 Status per lapisan

| Lapisan | Perilaku yang ditemukan | Batas atau hal yang perlu ditata |
| --- | --- | --- |
| **Spec/DSL** | Metadata objek mencakup `stroke`, `fill`, `strokeWidth`, `visible`, `label`, `role`, serta field tampilan lain. `dimension` dan `annotation` adalah objek presentasi dalam dokumen. Spec menetapkan default stroke final-output `0.5`, mempertahankan nilai `strokeWidth` eksplisit, dan secara eksplisit mengizinkan preview/editor memakai strategi keterbacaan berbeda. | Belum ditemukan kontrak mode visual editor seperti Linework/ShadedView/RenderedView atau preferensi editor untuk ukuran layar. `scene` mendefinisikan ukuran/skala presentasi, bukan pilihan gaya viewport. |
| **Geometry/Core** | Tipe metadata dan hasil resolusi membawa informasi seperti role, stroke, fill, stroke width, layer, serta bentuk titik. Core menyelesaikan geometri, scene, view, dan skala presentasi. | Tidak ditemukan state preferensi viewport/editor atau satu model bersama untuk mode visual dan ukuran elemen bantu. Adanya field `layer` pada metadata tidak dengan sendirinya memberi filter visibilitas per layer. |
| **SVG Renderer** | `RenderOptions` menyediakan target `viewId`/`sheetId`, filter role, anchors, labels, bounding box, padding/minAutoSize, hairline, `hairlineWidth`, `nonScalingStroke`, `physicalMode`, dan `pointShape`. Default `nonScalingStroke` menjadi true kecuali `physicalMode` aktif; lebar hairline API default `0.5`. | Belum ada mode Linework/ShadedView/RenderedView terpadu atau argumen untuk lebar garis layar editor yang dapat diatur pengguna. Dalam `physicalMode`, default non-scaling dimatikan sehingga stroke eksplisit dapat ikut transformasi; ini perlu dibuktikan dan diselaraskan dengan kebutuhan output `1 mm` tetap `1 mm`. |
| **Playground** | Memiliki target **Model Preview** dan **Physical Preview**, filter role, toggle anchors/labels/bounds, toggle presentasi tertentu, serta pilihan garis **Static** dan **Relative**. Mode Static mengatur stroke SVG yang terlihat ke **2 CSS px** dan mempertahankan lebar layar. Mode Relative memakai lebar eksplisit untuk menghitung ukuran layar berdasarkan ukuran scene pada zoom acuan. | Lebar Static adalah konstanta, belum dapat diatur pengguna. Relative hanya memakai lebar fisik untuk stroke eksplisit; stroke default tetap memakai lebar statis. Model/Physical Preview memilih target presentasi, bukan mode Linework/ShadedView. Tipe `PreviewLineMode` juga memuat `adaptive`, tetapi tidak ditemukan kontrol UI atau cabang perilaku khusus untuk mode tersebut. |
| **Flutter Workbench** | Memiliki target Model Preview dan sheet/view, filter technical role, toggle anchors/labels/bounding boxes, pilihan profil kanvas, serta tema terang/gelap. Pada jalur painter biasa, stroke dibagi dengan zoom untuk mempertahankan lebar layar saat pengguna zoom. Overlay dan filter role dapat disimpan sebagai preferensi workbench. | Belum ditemukan kontrol pengguna untuk ketebalan garis layar atau ukuran elemen bantu. Grid viewport digambar oleh `GridPainter` tanpa toggle visibilitas. Pada sheet, objek juga berada di dalam transformasi `view.scaleFactor`, sedangkan kompensasi stroke memakai `zoomScale`; kestabilan visual terhadap skala view perlu diuji pada runtime. |
| **remark-relgeo** | Mengompilasi blok RelGeo lalu membuat SVG preview; consumer dapat memilih profile, unit, padding, sheet melalui metadata fence, atau mengganti renderer lewat hook SVG aman. | Belum ada opsi mode Linework/ShadedView/RenderedView. Default target yang telah disetujui untuk consumer Markdown adalah ShadedView dan pemilihan mode yang didukung; itu belum tersedia saat ini. |
| **CLI dan output** | CLI memilih view/sheet lalu memanggil SVG Renderer dengan opsi render yang sesuai target. Flutter mempunyai jalur ekspor SVG sendiri. | Tidak ditemukan panel editor atau model preferensi visual lintas CLI/editor. Masing-masing jalur output dan preview memiliki batas opsi sendiri yang perlu dipetakan sebelum disatukan. |

### 12.2 Detail penting dari audit

1. **Ketebalan layar statis sudah ada di Playground.** Kontrol Static/Relative
   dan konstanta `DEFAULT_STATIC_PREVIEW_STROKE_PX = 2` membuat kebutuhan ini
   bukan fitur yang sepenuhnya baru. Pekerjaan lanjutan perlu menilai kontrol
   ukuran untuk pengguna, semantik Relative, serta paritas dengan Flutter.
2. **Mode visual belum sama dengan target preview.** Model Preview dan Physical
   Preview mengatur scene penuh versus target sheet/print-oriented. Keduanya
   tidak menyediakan pilihan khusus Linework, ShadedView, dan RenderedView. Fill yang
   ditentukan author dapat dirender, tetapi itu tidak sama dengan mode shaded
   yang dapat dipilih pengguna.
3. **SVG Renderer bukan pemilik seluruh tampilan kerja.** Playground memanggil
   SVG Renderer untuk mendapatkan SVG geometri, kemudian komponen preview
   mengubah lebar stroke untuk Static/Relative. Flutter menggambar viewport
   melalui `CanvasPainter` native dan memakai `SvgExporter` terpisah untuk file;
   ia tidak memanggil SVG Renderer pada jalur tersebut. Kesamaan perilaku perlu
   ditetapkan sebagai semantik bersama dan diuji pada masing-masing backend.
4. **Filter saat ini berorientasi pada role.** Panel Playground bernama Layers
   dan filter Flutter mengatur technical roles seperti `construction`,
   `guide`, `dimension`, atau `annotation`. Ini berbeda dari layer objek yang
   dapat dikelompokkan oleh pengguna, dan berbeda juga dari overlay editor
   sementara.
5. **Sebagian state tampilan memengaruhi hasil ekspor.** Playground
   mengekspor SVG hasil render aktif; worker menerima filter role dan beberapa
   flag tampilan untuk membentuk SVG itu. Flutter memanggil `SvgExporter`
   dengan `hiddenRoles`. Maka filter role dapat mengubah isi SVG yang diekspor.
   Overlay painter Flutter seperti anchors/labels/bounds tidak diberikan sebagai
   argumen ekspor. Batas ini perlu dibuat eksplisit sebelum merancang pemisahan
   kontrol tampilan editor dan hasil akhir.
6. **Tema aplikasi bukan mode Linework.** Playground memiliki tema aplikasi
   terang/gelap. Flutter memiliki tema dan profil kanvas (misalnya CAD,
   Blueprint, Paper). Audit ini tidak menemukan pemilih Linework tersendiri
   yang mengatur palet dan ketebalan sebagai satu style mode.
7. **Ukuran beberapa overlay ditentukan di kode.** Ada kompensasi skala/zoom
   serta nilai default internal untuk elemen bantu dan anotasi, tetapi belum
   ditemukan satu panel bersama untuk mengatur ukuran marker, garis bantu,
   garis geometri layar, dan teks bantu.
8. **Objek point dan marker non-point merupakan hal yang berbeda.** Field
   `pointShape` memang didukung oleh spec, tetapi letaknya sebagai properti
   objek `point` pada geometry spec 14, bukan metadata umum pada spec 26.
   Vocabulary-nya mencakup `dot`, `cross`, `plus`, `circle`, `square`, dan
   `diamond`. Renderer SVG dan Flutter saat ini
   hanya membedakan `circle` dari bentuk garis default (plus/cross); bentuk
   lain belum memiliki rendering distinct yang terbukti. Implementasi membaca
   `pointSize` dari metadata tambahan, tetapi field itu tidak ditemukan dalam
   spec normatif. Jadi bentuk simbol point authored memang merupakan bagian
   bahasa, sementara pilihan lengkapnya belum didukung konsisten semua renderer.

### 12.3 Bukti source utama

- Spec metadata dan stroke: [`spec/id/presentation/26-metadata.md`](../../spec/id/presentation/26-metadata.md)
- Pemisahan final-output dan preview: [`spec/id/presentation/24-drawing-roles.md`](../../spec/id/presentation/24-drawing-roles.md)
- Kontrak dimensi dan annotation: [`spec/id/presentation/22-dimension.md`](../../spec/id/presentation/22-dimension.md), [`23-annotation.md`](../../spec/id/presentation/23-annotation.md)
- Geometri dan properti simbol objek point: [`spec/id/geometry/14-geometry-objects.md`](../../spec/id/geometry/14-geometry-objects.md)
- Model data scene dan metadata: [`core/src/types.ts`](../../core/src/types.ts), [`geometry/src/types.ts`](../../geometry/src/types.ts)
- Opsi dan kebijakan stroke renderer: [`renderer-svg/src/types.ts`](../../renderer-svg/src/types.ts), [`renderer-svg/src/utils.ts`](../../renderer-svg/src/utils.ts)
- Preview, line mode, dan ekspor Playground: [`playground/src/App.tsx`](../../playground/src/App.tsx), [`playground/src/worker.ts`](../../playground/src/worker.ts), [`playground/src/components/Preview.tsx`](../../playground/src/components/Preview.tsx)
- Overlay, grid, stroke painter, dan ekspor Flutter: [`flutter/lib/src/features/preview/workbench_overlay_toolbar.dart`](../../flutter/lib/src/features/preview/workbench_overlay_toolbar.dart), [`flutter/lib/src/features/preview/workbench_viewport_panel.dart`](../../flutter/lib/src/features/preview/workbench_viewport_panel.dart), [`flutter/lib/src/ui/grid_painter.dart`](../../flutter/lib/src/ui/grid_painter.dart), [`flutter/lib/src/ui/render_style.dart`](../../flutter/lib/src/ui/render_style.dart), [`flutter/lib/src/ui/svg_exporter.dart`](../../flutter/lib/src/ui/svg_exporter.dart)
- Jalur target CLI: [`cli/src/index.ts`](../../cli/src/index.ts)

Audit ini membaca source dan kontrak yang ada, tetapi tidak menjalankan test
atau pemeriksaan visual/runtime baru. Bagian 9 menyatakan batas tanggung jawab
yang disetujui; bagian 12 mencatat implementasi aktual, termasuk gap terhadap
kebijakan tersebut. Sebelum menyatakan perilaku benar secara visual, buat kasus
uji konkret untuk skala scene, zoom, target model, target view/sheet, serta SVG
hasil pada setiap jalur ekspor.

### 12.4 Tindak lanjut setelah tinjauan manual (2026-12-06)

Pemilik produk menyatakan Linework dan ShadedView pada Playground sudah cukup
baik untuk tahap ini; RenderedView tetap memerlukan peninjauan tersendiri.
Keputusan warna kerja kini dibakukan: Linework memakai foreground theme aktif,
tidak menyediakan pemilih warna tetap, dan tidak menambah fill yang tidak
ditulis di DSL. ShadedView mempertahankan warna DSL eksplisit; stroke yang
warnanya tidak ditentukan memakai foreground theme yang sama. `fill: none` dan
`stroke: none` tetap dihormati.

Flutter Workbench harus memakai keputusan yang sama dan dialog display settings
dengan tiga tab Linework, ShadedView, dan RenderedView. Tab awal mengikuti mode
preview aktif; berpindah tab hanya memilih konfigurasi yang diedit, bukan
mengganti mode preview. Reset berlaku untuk tab terpilih. Anchor points, labels,
bounding boxes, dimensions, annotations, dan grid tersimpan per mode kerja;
RenderedView tidak menggunakan overlay editor. Nilai default gambar kerja dan
konfigurasi statis `remark-relgeo` ditetapkan pada §6.3.1. `remark-relgeo`
tidak menyertakan grid atau overlay editor karena outputnya SVG statis.
Pemilik produk menerima bahwa pengelolaan Linework/ShadedView pada Flutter
sudah cukup untuk tahap ini karena kedua mode memiliki dialog/config terpisah
seperti Playground. Flutter belum ditinjau manual, jadi penerimaan ini bukan
bukti validasi visual. RenderedView tetap terbuka untuk tinjauan dan parity
export.

Implementasi Flutter terbaru mengubah fallback warna sesuai tema, memisahkan
setting per mode, dan mengisolasi overlay editor dari RenderedView. Pada
2026-12-06, `flutter analyze` lulus dan dua suite tertarget untuk dialog serta
render policy lulus (8 test) sebelum default RenderedView ditambahkan. Pada
2026-12-07, suite targeted Flutter untuk preferences/dialog lulus (5 test),
unit policy Playground lulus (12 test), dan E2E display controls lulus (7
test), termasuk verifikasi nilai RenderedView di preview dan SVG export.
Flutter belum diperiksa manual; Playground telah diperiksa manual untuk
Linework dan ShadedView. CI/conformance terbaru serta pemeriksaan manual
RenderedView masih menunggu. Bagian 12.1–12.3 di atas tetap merupakan audit
historis per 2026-12-03, bukan gambaran implementasi terbaru.

### 12.5 Fallback ukuran RenderedView (2026-12-07)

Jika DSL tidak menetapkan nilai style, display settings RenderedView dapat
memberi fallback geometry stroke, helper stroke, Point size, Arrowhead size,
Marker size, dan font size. Ukuran fisik menggunakan `mm`, sedangkan
font size menggunakan `pt` pada UI dan dikonversi oleh consumer ke unit font
renderer. Nilai style yang ditulis eksplisit di DSL tetap lebih diutamakan.
Settings yang sama berlaku pada preview RenderedView dan SVG export; pengaturan
ini bukan editor preview overlay.

Satu `Point size` mengatur semua bentuk point, termasuk bentuk bulat, `plus`,
dan `cross`. Nama dan perilaku ini menyamakan RenderedView dengan gambar kerja.
`Marker size` adalah kontrol terpisah untuk marker non-point. Pada gambar kerja
ia mengatur marker anchor/control dan titik pangkal leader annotation; pada
RenderedView ia mengatur titik pangkal leader annotation. Marker size tidak
mengubah simbol objek `point`, dan tidak mengubah kepala panah. Kepala berbentuk
panah mengikuti `Arrowhead size`. Kontrol tersedia pada Playground dan Flutter.
Unit Renderer (16/16), unit policy Playground (12/12), E2E preview Playground
(1/1), dan tes Flutter policy/preferences/dialog (13/13) lulus; `flutter analyze` juga
bersih. E2E tersebut memeriksa Point size pada bentuk bulat/glyph dan Marker
size pada titik pangkal leader annotation. Export sengaja belum diuji karena
pemeriksaan manual Anda masih berfokus pada penampilan. Conformance lintas
consumer, pemeriksaan manual Flutter, dan CI terbaru masih diperlukan sebelum
menyatakan parity penuh. Catatan “Export sengaja belum diuji” di atas berlaku
pada saat audit penampilan tersebut; status ekspor berikutnya ada di §12.6.

### 12.6 Ukuran fisik ekspor RenderedView (2026-12-07)

Fallback RenderedView memakai ukuran fisik yang sama pada preview dan ekspor, tetapi serializer mengikuti ruang gambar masing-masing. Preview Playground mematikan `non-scaling-stroke`, sehingga lebarnya diserialisasi dalam unit scene dan ikut transformasi zoom. Ekspor memakai `vector-effect="non-scaling-stroke"`, sehingga lebar diserialisasi dengan satuan fisik eksplisit dan dinormalisasi ke `mm`: `2 mm` menjadi `stroke-width="2mm"`, sedangkan `10 mm` menjadi `stroke-width="10mm"`. Nilai tersebut menjaga lebar fisik yang diminta ketika geometri scene/view diskalakan. Serialisasi lama yang mengubah `2 mm` menjadi
`stroke-width="0.2"` pada scene `cm` terbukti salah untuk jalur ini: angka itu
ditafsirkan pada ruang viewport stroke dan menghasilkan garis yang jauh lebih
tipis. Empat ekspor manual pemilik produk menunjukkan bahwa setting `10 mm`
belum tampil mendekati 1 cm; bukti itu membantah hipotesis lama bahwa
`non-scaling-stroke` dengan unit scene sudah cukup.

Pemeriksaan fallback lain menemukan bahwa ukuran Point, Arrowhead, dan marker
non-point dikonversi dari `mm` ke unit scene dan dikompensasi terhadap skala
presentasi. Preview stroke memakai unit scene; ekspor stroke memakai satuan fisik eksplisit
(`mm`) dan `non-scaling-stroke`. Font size untuk
dimension/annotation memakai CSS `px`; fallback Font size untuk objek `text`
biasa kini juga ditandai sebagai `px` dan dikompensasi terhadap `scene.scale`.

Flutter exporter suite `37/37`, policy conformance `9/9`, dan `flutter analyze`
lulus setelah pemisahan preview/ekspor dan serialisasi fisik eksplisit; tes
mencakup stroke `2 mm`/`10 mm` dengan suffix fisik yang sama pada skala scene
`1:4` dan `1:1`, font fallback teks pada skala `1:4`, meter ke milimeter, inch ke `in`,
transparansi, dan ukuran panah annotation. TypeScript Renderer lolos
`tsc --noEmit`; suite runtime saat ini berisi 54 tes, tetapi Vitest gagal mulai
karena binding native Rolldown tidak dapat dimuat di lingkungan eksekusi ini.
Tes regresi serialisasi stroke/font sudah ditambahkan dan belum memperoleh
hasil runtime. Pemeriksaan E2E/CI lintas-consumer serta uji cetak aktual pada
100% tetap terbuka.

Nilai awal numerik yang ditampilkan dan dikirim sebagai konfigurasi adalah:
opacity `1`, geometry stroke `0.529 mm`, helper stroke `0.265 mm`, point size
`2.117 mm`, Arrowhead size `2.117 mm`, Marker size `1.588 mm`, dan font
`8 pt`. Nilai ukuran fisik adalah
padanan pembulatan dari default gambar kerja `2 px`, `1 px`, `8 px`, dan `8 px`
pada 96 CSS px/in. Marker size gambar kerja `6 px` tetap mengatur marker
non-point yang tampil pada gambar kerja.
Stroke, fill, dan dash
tetap mengikuti nilai DSL atau default role/renderer agar warna khusus role
dan fill objek tidak tertimpa satu nilai global.

Pemeriksaan manual Playground pada 2026-12-07 menemukan fallback `Stroke
width` tertimpa hairline bawaan pada geometri final tanpa paint. Renderer
diperbaiki agar hairline hanya berlaku jika tidak ada lebar stroke authored
maupun configured. E2E preview terarah membuktikan geometri polos ikut berubah.
Perubahan Point size selanjutnya membuat satu nilai berlaku pada semua bentuk
point. Marker size tetap terpisah dari point dan arrowhead; ia mengatur marker
non-point, termasuk titik pangkal leader annotation. Pada snapshot ini E2E export
belum diulang setelah perubahan tersebut; hasil verifikasi yang lebih baru
dicatat pada §12.7.

### 12.7 Verifikasi preview dan ekspor serta penamaan unduhan (2026-12-07)

Pemilik produk menguji RenderedView pada Playground di zoom 100% dengan
`Stroke width: 1 mm`, lalu menyatakan tampilan preview benar. Hasil SVG yang
diekspor dan dibuka di Chrome juga dinyatakan benar. Untuk menjaga kontrak
fisiknya, SVG ekspor menulis stroke dengan suffix unit eksplisit—misalnya
`stroke-width="2mm"` atau `stroke-width="10mm"`—sementara preview memakai nilai
setara pada unit scene dan tidak menskalakan stroke saat zoom. Latar ekspor
default transparan. Penerimaan ini adalah pemeriksaan visual di browser; uji
cetak fisik pada actual size/100% belum dilakukan.

Audit juga menemukan nama unduhan Playground dihitung dari key contoh, sehingga
rename dokumen lokal tidak mengubah nama ekspor. Implementasi terbaru memakai
nama dokumen aktif yang sudah di-rename dan menambahkan unit serta E2E regression
test. CI child Playground [run 47754037535](https://github.com/relgeo/playground/actions/runs/47754037535)
lulus lint, build, dan 33 E2E.

Audit lanjutan: full Flutter test suite kini lulus `387/387`, analyzer bersih,
dan tujuh golden shell/layout diperbarui. Tes role visibility yang sebelumnya
mengamati hidden-role global telah dipindahkan ke assertion atas
`RenderRequest.preview.visibility`, sesuai kontrak display settings per-mode.
Perubahannya ada di commit Flutter
`5defac8f51bb62d957912baf800090fd58962479`; seluruh job PR #4 dan workflow
dispatch [run 47753092734](https://github.com/relgeo/flutter/actions/runs/47753092734)
lulus di Linux, Windows, dan macOS. Ini belum menggantikan inspeksi visual
Flutter oleh pemilik produk. Root candidate lama memakai gitlink sebelum
koreksi ini; manifest kini diperbarui lewat generator resmi dan strict baseline
lokal lulus `89/89`. Root PR #447 memakai pointer baru, dengan CI kandidat
terbarunya masih menunggu. Gate publik tetap menunggu owner menerbitkan
`@relgeo/renderer-svg@0.5.3` secara manual karena registry belum menyediakan
versi tersebut.

### 12.9 Hasil validasi terpadu terbaru (2026-12-07)

Assertion export Playground kini menerima stroke fisik bersatuan `mm` dari
Renderer 0.5.3 tanpa membuat CI child yang masih memakai 0.5.2 rapuh. Child CI
Playground commit `45e3a7576880b54382a8daedd9288bb002cf6db2` lulus pada
[#47757231876](https://github.com/relgeo/playground/actions/runs/47757231876).
Root workspace local Integration gate lulus `38/38`, fixture lintas-surface
`677/677`, strict baseline `87/87`, compatibility `301/301`, release audit
`106/106`, dan release record `0.5.4` `20/20`. Cross-surface reconciliation
lulus `24/24`, baseline sync `101/101`, dependency graph `286/286`, dan evidence
ledger memiliki 246 record valid. Root provider candidate terbaru
[#47760675287](https://github.com/relgeo/workspace/actions/runs/47760675287)
menggunakan pointer dan fixture terkoreksi: `verify` dan Flutter Linux/macOS/
Windows lulus. Gate `public` gagal pada 25/30 stage karena lima consumer tidak
menemukan `@relgeo/renderer-svg@0.5.3` di npm (registry masih menyediakan
`0.5.2`), sehingga Pages dilewati. Ini batas publikasi package, bukan kegagalan
source atau verifikasi root.

Registry masih belum menyajikan `@relgeo/renderer-svg@0.5.3`; pemilik perlu
menjalankan preflight lalu npm publish dengan 2FA setelah source diterima.
Preview dan ekspor Playground sudah ditinjau manual oleh pemilik, tetapi belum
ada uji cetak fisik actual size/100% maupun inspeksi visual Flutter.

### 12.10 Status publikasi dan gate pascapublish (2026-12-07)

Renderer PR #3 telah digabung dan owner menerbitkan
`@relgeo/renderer-svg@0.5.3` dengan npm 2FA. Registry mengonfirmasi source
`gitHead` `7f477dc9fd688b05ae0dbb5f79493d64afb802a9` dan integrity tarball.
Owner melaporkan public Integration pascapublish lulus `53/53`, termasuk
provenance Pages dan assertion tiga aset Playground. Root provider run
[#47770743530](https://github.com/relgeo/workspace/actions/runs/47770743530)
setelah publish juga lulus `verify`, `public`, Flutter conformance, dan build
Flutter di tiga platform. Pages refresh dilewati pada PR; consumer refresh dan
Pages deployment tetap belum dibuktikan. Release record terperinci ada di
[`0.5.4.json`](../releases/0.5.4.json).

## 13. Referensi

Semua referensi berikut adalah dokumentasi resmi vendor, diperiksa pada
2026-12-03. Dokumentasi dipakai untuk membandingkan pola konsep, bukan untuk
mengimpor seluruh perilaku produk tersebut ke RelGeo.

1. Autodesk, [About Using Visual Styles — AutoCAD 2026 Help](https://help.autodesk.com/view/ACD/2026/ENU/?caas=caas%2Fdocumentation%2FACD%2F2014%2FENU%2Ffiles%2FGUID-F9113233-6798-4F5C-9A9F-7BA41CFA2533-htm.html).
2. Autodesk, [About Layers — AutoCAD Help](https://help.autodesk.com/view/ACD/2026/ENU/?caas=caas%2Fdocumentation%2FACDLT%2F2014%2FENU%2Ffiles%2FGUID-6B3E3B5D-3AE2-4162-A5FE-CFE42AB0743B-htm.html).
3. Autodesk, [About Annotation Scale — AutoCAD 2026 Help](https://help.autodesk.com/view/ACD/2026/ENU/?caas=caas%2Fdocumentation%2FCIV3D%2F2014%2FENU%2FfilesACD%2FGUID-4F448A62-A99E-4AB5-AE50-9EAAC0485283-htm.html).
4. Blender, [Viewport Shading — Blender Manual](https://docs.blender.org/manual/en/3.0/editors/3dview/display/shading.html).
5. Blender, [Viewport Overlays — Blender Manual](https://docs.blender.org/manual/en/dev/editors/3dview/display/overlays.html).
6. SketchUp, [Controlling Visibility with Tags](https://help.sketchup.com/en/sketchup/controlling-visibility-tags).
7. SketchUp, [Adding Text, Labels, and Dimensions to a Model](https://help.sketchup.com/en/sketchup/adding-text-labels-and-dimensions-model).
