# Rencana 17 — Penataan Mode Tampilan dan Kontrol Hasil

**Status:** keputusan produk utama tercatat di Decision 12; amendemen normatif dan fixture bersama sudah disiapkan serta divalidasi secara lokal. Implementasi lintas-consumer belum ditutup; bukti saat ini menunjukkan renderer/CLI/Markdown/MCP lulus, Playground dan Flutter masih memiliki batas validasi runtime yang tercatat. Kebijakan kompatibilitasnya adalah pre-adoption default refinement pada line `0.5.x`.

**Tanggal:** 2026-12-03
**Diperbarui:** 2026-12-05
**Pemilik keputusan produk:** Agus Made
**Owner koordinasi:** `relgeo/workspace`
**Register keputusan:** [Decision 12 — Kebijakan Mode Tampilan, Elemen Bantu, dan Hasil Ekspor](../decisions/12-editor-visualization-display-policy.md)
**Terkait:** [Rencana 16 — Skala Global Scene](./16-global-scene-scale.md), [Rencana 15 — Otomatisasi Workflow End-to-End](./15-end-to-end-workflow-automation.md)

## 1. Tujuan

Mewujudkan perilaku tampilan gambar kerja, elemen bantu, dan hasil ekspor yang
jelas serta konsisten di RelGeo. Rencana ini mengatur urutan kerja untuk
mematangkan kebijakan, menyelaraskan kontrak yang diperlukan, menerapkannya
pada renderer dan consumer, lalu membuktikan perilakunya.

Dokumen aturan lintas-lapisan berada di Decision 12. Keputusan produk yang
sudah disetujui menjadi input pekerjaan; butir yang masih terbuka di Decision
12 tetap harus dirancang sebelum implementasi terkait. Kode dan spec normatif
tidak boleh mendahului keputusan yang mengubah makna DSL atau output.

### Kebijakan kompatibilitas untuk pematangan `0.5.x`

Pemilik proyek menetapkan bahwa RelGeo belum memiliki pengguna yang mengadopsi
default tampilan saat ini dan lini `0.5.x` harus menjadi lini yang layak dipakai.
Karena itu, perubahan default presentasi yang ditemukan saat uji manual
dipandang sebagai penyempurnaan pra-adopsi dan dapat dibundel dalam `0.5.x`.
Satu koreksi default tidak memicu kenaikan versi kompatibilitas; beberapa
penyempurnaan dapat dikumpulkan sebelum rilis.

Kebijakan ini tidak membolehkan perubahan diam-diam pada sintaks, nilai DSL
eksplisit, geometri, atau pengukuran. Sebelum rilis, fixture bersama dan semua
consumer yang terdampak tetap harus diperbarui dan lulus conformance. Jika
pengguna mulai mengandalkan default lama, dampaknya harus dinilai ulang.
Rinciannya dibakukan dalam [Plan 02](./02-contract-versioning.md) dan
[`compatibility-matrix.json`](../compatibility-matrix.json).

## 2. Kondisi awal yang sudah diaudit

Audit source pada 2026-12-03 dicatat lengkap di [Decision 12, bagian 12](../decisions/12-editor-visualization-display-policy.md#12-snapshot-audit-implementasi-saat-ini).

Ringkasan agar pekerjaan tidak menggandakan implementasi yang ada:

- Spec memiliki metadata tampilan, roles, `dimension`, `annotation`, dan aturan
  final-output stroke. Preview boleh menerapkan strategi keterbacaan sendiri.
- SVG Renderer memiliki role filters, hairline, non-scaling stroke, anchors,
  labels, bounding boxes, target view/sheet, dan opsi frame.
- Playground sudah memiliki Static/Relative line preview. Static saat ini
  memakai konstanta 2 CSS px; nilainya belum dapat diatur pengguna.
- Flutter sudah mengompensasi lebar stroke saat zoom pada model painter, punya
  profile/theme, role filters, anchors/labels/bounds; grid viewport belum punya
  toggle visibilitas.
- Backend Flutter sudah punya helper terpisah (`RenderStyle`, `RenderHierarchy`,
  `RenderPresentational`, `RenderTypography`, `GridPainter`), tetapi
  `CanvasPainter` masih mengorkestrasi banyak geometri, dimension, annotation,
  dan overlay; `SvgExporter` adalah jalur output terpisah. Rencana ini perlu
  memperluas modularitas tersebut tanpa rewrite besar.
- Model Preview/Physical Preview di Playground dan Model/Sheet target di Flutter
  memilih target presentasi; keduanya belum merupakan selector Linework/Shaded.
- Sejumlah filter role memengaruhi export saat ini. Pemisahan dari preference
  viewport harus dikerjakan dan dibuktikan, bukan diasumsikan sudah ada.

## 3. Hasil yang dituju

1. Tanggung jawab DSL, core, renderer, editor, dan export mengikuti kebijakan
   yang disetujui.
2. Pengguna dapat memilih mode kerja dan mengatur visibility elemen sesuai
   kontrak yang diputuskan.
3. Ketebalan garis geometri layar dapat diatur dan dibedakan dari garis bantu;
   pilihan screen-space tidak mengubah model atau hasil export.
4. Playground dan Flutter menerapkan semantik viewport yang sama.
5. Export menerima konfigurasi mandiri yang eksplisit dan tidak mengambil
   preference preview diam-diam.
6. Perbedaan kemampuan backend dinyatakan secara eksplisit.
7. Bukti kontrak, visual, dan export meliputi zoom, `scene.scale`, serta view/
   sheet scale yang relevan.
8. Setiap surface mendukung penuh capability yang menjadi tanggung jawabnya.
   Tumpang-tindih capability diperbolehkan: editor dapat menggunakan, mengubah,
   atau mematikan fitur renderer dan menggantinya dengan overlay native.
9. SVG Renderer mendukung semua mode gambar dan konfigurasi render/output yang
   dibakukan; `remark-relgeo` default ke ShadedView dan dapat memilih mode
   yang didukung melalui konfigurasi.
10. Flutter mengimplementasikan semantik yang sama secara native melalui modul
    rendering yang kohesif; `CanvasPainter` mengorkestrasi modul, bukan menjadi
    tempat semua mode, geometri, anotasi, dan overlay bertumpuk.

## 4. Batas pekerjaan

### Termasuk

- Menyelesaikan butir kebijakan yang memang masih terbuka di Decision 12.
- Menentukan tipe request/config untuk preview dan export serta batas DSL/API.
- Menyelaraskan kemampuan SVG Renderer, Playground, Flutter Workbench, CLI, dan
  consumer preview lain yang ditemukan saat impact assessment, termasuk
  `remark-relgeo`.
- Memisahkan preference editor dari configuration ekspor.
- Menambahkan fixture, test, dokumentasi, dan evidence sesuai permukaan yang
  berubah.

### Tidak termasuk

- Mengubah geometri, ukuran model, dependency, atau hasil pengukuran hanya demi
  tampilan.
- Mengubah perilaku `scene.scale` yang sudah dibakukan dalam Rencana 16.
- Mengubah format keluaran atau menambah backend tanpa keputusan produk.
- Membuat DSL menyimpan preference perangkat/editor yang tidak portabel.
- Mengubah scope workflow automation Rencana 15. Perubahan nyata pada consumer
  dapat menjadi input/evidence untuk workflow Rencana 15, tetapi Rencana 17
  bukan alasan untuk menambah gate lintas-repo yang tidak diperlukan.

## 5. Paket kerja dan urutan pelaksanaan

### Tahap 0 — Baseline keputusan dan amendemen normatif

**Status:** sebagian selesai; audit/impact evidence dan amendment normatif telah dikerjakan. Rincian checklist di bawah tetap menjadi sumber status per butir.

Agent menggunakan Decision 12 sebagai register keputusan yang telah disetujui,
bukan meminta persetujuan ulang untuk setiap keputusan. Pecah pekerjaan tahap
ini menjadi task mandiri: verifikasi baseline dan impact map, amendemen spec,
fixture/conformance, lalu pencatatan versi dan compatibility. Detail teknis
yang belum diputuskan tetapi diperlukan untuk melanjutkan harus diselesaikan
agent memakai konvensi spec/repo yang ada dan alasan yang tercatat di Decision
12. Hal yang secara eksplisit ditunda—misalnya katalog/profil standar eksternal
atau alias role opsional—tidak boleh menghambat cakupan yang sudah disetujui.
Jika ditemukan konflik nyata dengan keputusan produk yang tercatat, dokumentasi
dan task independen tetap dilanjutkan; hanya task yang terdampak yang ditandai
terblokir beserta bukti konflik dan opsi penyelesaiannya.

- [x] Tinjau Decision 12 dan tetapkan aturan tanggung jawab per lapisan.
- [x] Tegaskan bahwa tanggung jawab tidak membatasi capability atau melarang
  tumpang-tindih; pemanggil boleh mengaktifkan, menonaktifkan, atau mengganti
  overlay/rendering pada lapisan lain.
- [x] Nama dan perilaku warna dasar **Linework** disetujui pemilik produk dan
  dicatat di Decision 12: warna kontras, fill senada transparan default
  50%, `meta.opacity` tetap berpengaruh, annotation dokumen mengikuti warna
  mode, overlay editor mempertahankan palet tersendiri, ekspor tidak berubah.
- [x] Kerangka prioritas nilai disepakati: konfigurasi memilih dan menentukan
  ukuran gambar kerja; Relative boleh membaca authored/dependency satu arah
  sebagai input presentasi, tanpa menulis balik atau mengubah hasil downstream.
  Pada gambar hasil, DSL eksplisit menang, lalu konfigurasi mengisi nilai yang
  tidak ditulis sebelum default spec/renderer.
- [x] Untuk gambar kerja, konfigurasi mengatur ukuran simbol point (bukan
  bentuknya), arrowhead, marker lain, font text non-object, dan ketebalan garis
  secara terpisah; semua ukuran tetap terhadap zoom, `scene.scale`, dan
  `view.scale`. Nilai default tiap setting boleh ditentukan kemudian.
- [x] Tetapkan perilaku **ShadedView**: warna authored mengikuti DSL,
  sedangkan ukuran screen-space dan visibility sama dengan Linework.
- [x] Tetapkan **RenderedView** sebagai nama tampilan gambar hasil/akhir di
  layar, terpisah dari perintah dan konfigurasi ekspor.
- [x] Audit menemukan default visibility spec 24.4 yang aktif: objek tanpa
  role (termasuk `point`) default ke `final`, beberapa role pendukung tampil,
  dan `meta.visible: false` mengecualikan objek.
- [x] Putuskan revisi normatif: output default menampilkan objek utama dan
  menyembunyikan point serta elemen pendukung; konfigurasi RenderedView berlaku
  global/per kategori hanya untuk objek tanpa `visible` eksplisit. Spec aktif
  tetap berlaku sampai amendemen disetujui dan dirilis.
- [x] Setujui pemetaan default seluruh role/kategori pada matriks Decision 12,
  termasuk `guide`, `construction`, `dimension`, `annotation`, `point`, dan
  objek tanpa role.
- [x] Konfirmasi bahwa role `hidden` berarti hidden-line yang tetap dirender
  (umumnya dengan dash pattern), bukan `meta.visible: false`. Rencana revisi
  harus mempertahankan pembedaan semantik ini.
- [ ] Catat alias/perubahan nama role `hidden` sebagai opsional dan di luar
  amendment minimum kecuali audit consumer membuktikan bahwa tanpa klarifikasi
  spec tetap ambigu. Makna hidden-line tidak boleh berubah.
- [x] Putuskan bahwa ukuran gambar kerja dikonfigurasi terpisah dan tetap di
  screen-space terhadap zoom, `scene.scale`, serta `view.scale`; Relative dapat
  membaca authored/dependency hanya satu arah. Unit kontrol screen-space dan
  rumus Relative masih harus dirancang.
- [x] Putuskan bahwa stroke authored fisik tidak mengikuti `scene.scale` atau
  `view.scale`, dan angka `meta.strokeWidth` tanpa unit memakai `scene.unit`.
  Konversi dan conformance renderer/export masih harus diimplementasikan serta
  dibuktikan.
- [ ] Rinci kontrak ExportConfig untuk scope saat ini (target, frame, scale,
  visibility, gaya, background, metadata, dan format) mengikuti precedence
  DSL → ExportConfig → default spec. Sisakan extension point untuk standar
  role eksternal; keputusan interaksi profil standar dengan ExportConfig
  ditunda sampai profil itu masuk scope.
- [x] Catat keputusan produk di Decision 12; migration/compatibility impact,
  mekanisme standar role, unit screen-space, rumus Relative, dan detail
  ExportConfig tetap terbuka untuk tahap desain terkait.

#### Tahap 0.1 — Impact map dan paket amendment

**Status:** sebagian selesai; cross-surface impact audit tercatat di `docs/evidence/plan-17-cross-surface-2026-12-05.json`. Checklist yang belum terbukti tetap terbuka.

- [ ] Petakan producer/consumer: spec, geometry/core, SVG Renderer, Playground,
  Flutter painter/exporter, CLI, `remark-relgeo`, doc-site, Markdown/MCP bila
  memakai jalur yang sama, serta API publik terkait.
- [ ] Petakan tiap opsi yang ada (`hairlineWidth`, `nonScalingStroke`, roles,
  `pointShape`, anchors, labels, dimensions, frame, target selection) ke fungsi
  produk dan tentukan apakah dipertahankan, diganti nama, atau dikelompokkan.
- [ ] Cocokkan vocabulary `pointShape` pada geometry spec dengan bentuk yang
  benar-benar dirender SVG/Flutter; jangan menganggap properti objek point
  sebagai overlay anchor/handle.
- [ ] Pastikan seluruh nilai `pointShape` normatif dirender secara konsisten
  oleh SVG Renderer dan Flutter, atau selesaikan perubahan vocabulary lewat
  proses spec yang disetujui sebelum menutup conformance.
- [ ] Audit kontrak visibility terkait pada spec 24 (roles), 26 (metadata
  `visible`), 25 (view role filters), 14 (`point`), 22 (dimension), dan 23
  (annotation); bawa keputusan produk yang sudah disetujui ke amendemen
  normatif dan catat consumer, fixture, serta contoh yang terdampak.
- [ ] Catat dampak pada consumer, versi kontrak, migration, serta test/fixture
  yang harus berubah. Jangan meminta konfirmasi untuk keputusan yang sudah ada
  dalam Decision 12.
- [x] Perubahan normative pada visibility spec diperlukan. Konfigurasi viewport
  tetap berada di luar DSL; revisi hanya menambahkan/memperjelas visibility
  default dan prioritas konfigurasi hasil yang memang perlu portabel.

#### Tahap 0.2 — Amendemen spec dan bukti normatif

**Status:** amendment normatif dan fixture bersama telah disiapkan; gate spec/conformance lokal lulus pada evidence 2026-12-05. Status ini menutup persiapan spec, bukan adopsi atau validasi runtime seluruh consumer.

- [ ] Revisi spec 24.3–24.4 agar role tetap menyatakan kategori/style dan
  visibility default menyatakan apa yang masuk gambar hasil. Terapkan matriks
  role yang sudah disetujui di Decision 12: objek utama tampil; point dan
  elemen pendukung tersembunyi secara default.
- [ ] Pertahankan perbedaan yang telah diputuskan: role `hidden` berarti
  hidden-line yang tetap digambar (misalnya dashed); `meta.visible: false`
  berarti tidak dirender. Perubahan default role tidak boleh menyamakan kedua
  makna ini.
- [ ] Normalkan precedence visibility yang telah diputuskan: dalam target
  scene/view/sheet terpilih, `visible: true` memaksa tampil dan `visible: false`
  mengecualikan objek, keduanya mengungguli filter role view serta konfigurasi
  RenderedView/ExportConfig. Tanpa nilai eksplisit, filter role view dan
  konfigurasi global/per kategori berlaku, lalu default role. Target terpilih
  tetap membatasi himpunan objek.
- [ ] Revisi §14 untuk menyatakan bahwa `point` adalah elemen dokumen yang
  ukurannya dapat dikonfigurasi pada gambar kerja, bentuknya mengikuti
  `pointShape`, dan ia tersembunyi pada hasil default kecuali visibility DSL
  atau konfigurasi hasil meminta tampil.
- [ ] Selaraskan §26 dan §03 dengan keputusan bahwa stroke authored `1 mm`
  tetap `1 mm` pada output ketika `scene.scale: "1:4"`; angka tanpa unit
  memakai `scene.unit`. Pastikan fallback renderer tidak mengubah nilai
  authored eksplisit.
- [ ] Selaraskan §25 agar stroke fisik authored tetap invariant terhadap
  `view.scale` sebagaimana terhadap `scene.scale`; perilaku produk sudah
  diputuskan, konversi dan conformance tiap renderer masih perlu dibuktikan.
- [ ] Nyatakan batas normatif: spec mendefinisikan perilaku dokumen dan default
  hasil; PreviewConfig adalah konfigurasi consumer dan tidak ditulis ke DSL.
  PreviewConfig/ExportConfig sebagai bentuk API bersama dirancang pada Tahap 1.
  Mekanisme standar role eksternal tetap menjadi extension point, bukan
  prasyarat amendemen minimum.
- [ ] Pertahankan aturan authored font/arrow/dimension/annotation untuk hasil
  pada §§22–23. Perubahan ukuran screen-space hanya berlaku pada gambar kerja
  melalui konfigurasi; jangan mengubah kontrak geometri atau measurement.
- [ ] Tambahkan fixture normatif untuk matriks role target, point,
  `visible: true`/`false`, view role filter, hidden-line, stroke unit/scale,
  dan precedence ExportConfig.
- [ ] Perbarui contoh, katalog spec, referensi silang, dan seluruh consumer
  yang mengunci asumsi lama.
- [ ] Pilih jalur kompatibilitas dan versi spec/schema sesuai kebijakan repo;
  tulis dampak migrasi pada Decision 12 dan changelog yang relevan. Jangan
  mengubah kontrak aktif diam-diam.
- [ ] Terapkan amendemen, fixture normatif, contoh, katalog, dan referensi silang
  sebagai keluaran Tahap 0.2. Setelah gate spec lulus, Tahap 1 dapat berjalan
  tanpa menunggu keputusan ulang produk.

### Tahap 1 — Kontrak bersama dan capability renderer

**Status:** belum dimulai.

- [ ] Terapkan seluruh mode gambar dan konfigurasi render/output yang
  dibakukan pada SVG Renderer; jangan membatasi renderer pada subset yang
  digunakan satu consumer.
- [ ] Dukung mode visual, stroke policy, overlay/role visibility, style
  override, serta ExportConfig sebagai request eksplisit.
- [ ] Pertahankan pembagian antara geometry/model values dan screen-space style.
- [ ] Renderer harus menerima semua opsi secara eksplisit dan memberikan hasil
  deterministik; tidak membaca preference Playground/Flutter.
- [ ] Berikan capability map untuk mendeskripsikan dukungan backend dan
  validasi request; jangan menjadikannya alasan untuk membatasi capability
  renderer atau meniadakan implementasi overlay pada editor.
- [ ] Pastikan caller dapat mematikan overlay renderer dan menggambar overlay
  browser/native sendiri tanpa kehilangan dukungan overlay renderer untuk
  consumer lain.
- [ ] Pastikan aturan final-output tetap cocok dengan spec dan kebijakan
  `scene.scale` Rencana 16.

### Tahap 2 — Playground

**Status:** belum dimulai.

- [ ] Pisahkan selector target (scene/view/sheet) dari selector gaya tampilan.
- [ ] Ganti konstanta Static 2 px dengan setting screen-space yang disetujui;
  dukung Static dan Relative sebagai kebijakan konfigurasi. Relative boleh
  membaca lebar authored/dependency satu arah tetapi tidak berubah karena zoom
  atau skala presentasi untuk input yang sama.
- [ ] Kelompokkan kontrol visibility menjadi role/isi dokumen dan overlay
  editor; beri label yang sesuai dengan semantik sebenarnya. Objek point
  authored dikelola sebagai konten dokumen, sedangkan anchor/control marker
  dikelola sebagai overlay.
- [ ] Tambahkan pengaturan ukuran marker, garis bantu, teks bantu, grid, dan
  tema Linework sesuai daftar yang disetujui.
- [ ] Simpan preference sebagai state editor/browser, terpisah dari DSL.
- [ ] Bangun preview dari PreviewConfig eksplisit dan jangan membawa preference
  viewport ke export otomatis.
- [ ] Pastikan seluruh mode gambar yang dibakukan tersedia di Playground;
  overlay browser boleh menimpa atau menggantikan overlay renderer per request.

### Tahap 3 — Flutter Workbench

**Status:** belum dimulai.

- [ ] Terapkan selector mode visual yang sama dengan Playground, terpisah dari
  target Model/View/Sheet.
- [ ] Sediakan setting garis geometri layar, garis bantu, marker, teks, grid,
  role/overlay visibility, dan tema sesuai kontrak bersama. Pisahkan tampilan
  objek point authored dari anchor/control-point marker native.
- [ ] Pertahankan penyimpanan sebagai preference workbench; jangan menulis
  preference ke dokumen.
- [ ] Uji kompensasi garis pada zoom, `scene.scale`, dan `view.scaleFactor`;
  selaraskan hasil native painter dengan semantik request bersama.
- [ ] Pastikan selection/hover/handles serta diagnostic overlay hanya masuk
  output bila pengguna memilih diagnostic export secara eksplisit.
- [ ] Pastikan seluruh mode gambar yang dibakukan tersedia melalui backend
  native Flutter; overlay native boleh menggantikan overlay renderer per request.
- [ ] Rancang/modularisasi backend native berdasarkan tanggung jawab: config
  dan resolusi style, primitive geometri, dimension/annotation, overlay,
  transform viewport/screen-space, serta integrasi exporter.
- [ ] Gunakan helper yang sudah ada (`RenderStyle`, `RenderHierarchy`,
  `RenderPresentational`, `RenderTypography`, `GridPainter`) sebagai seam awal;
  hindari rewrite besar dan ekstrak modul ketika implementasi capability memang
  membutuhkannya.
- [ ] Pastikan painter dan exporter memakai kontrak output/presentasi bersama
  tanpa menjadikan preference viewport sebagai state ekspor.

### Tahap 3a — `remark-relgeo`

**Status:** belum dimulai.

- [ ] Jadikan ShadedView mode default untuk preview Markdown.
- [ ] Sediakan konfigurasi plugin dan, bila sesuai, metadata code fence untuk
  memilih setiap mode gambar yang didukung.
- [ ] Implementasikan ShadedView: warna authored dan pola garis hasil resolusi
  DSL/standar/spec tetap dipakai; ukuran screen-space serta visibility sama
  dengan Linework. Beri diagnostic jelas bila capability belum tersedia.
- [ ] Pertahankan sifat preview-only dan jangan menambahkan state editor seperti
  zoom, selection, atau overlay interaktif.

### Tahap 4 — Ekspor terpisah dan eksplisit

**Status:** belum dimulai.

- [ ] Jadikan ekspor sebagai kontrak hasil yang harus lengkap dan benar sebelum
  fitur dianggap selesai; jangan menerima output best-effort atau opsi yang
  diabaikan diam-diam.
- [ ] Playground membentuk ExportConfig eksplisit dan mendelegasikan serialisasi
  SVG langsung ke `renderer-svg`, bukan mengekspor SVG viewport aktif atau
  menggandakan serializer.
- [ ] Buat/configure dialog atau command ekspor dari ExportConfig, bukan dari
  snapshot SVG viewport aktif.
- [ ] Default target, frame, scale, role visibility, output style, background,
  metadata, dan format harus terlihat atau mengikuti precedence yang
  disepakati: DSL eksplisit menang, ExportConfig mengisi nilai yang tidak
  ditulis, lalu berlaku standar role terpilih/spec/renderer sesuai field.
- [ ] Beri aksi eksplisit “gunakan visibility preview saat ini” hanya jika
  memang diperlukan; tampilkan bahwa pilihan itu disalin ke ExportConfig.
- [ ] Verifikasi `meta.visible`, role filters, dimension/annotation, authored
  stroke/fill, dan exclusion overlay editor pada hasil.
- [ ] Pastikan export Flutter dan SVG Renderer mengikuti semantik sama meskipun
  implementasi paint berbeda.
- [ ] Pastikan `SvgExporter` Flutter mengimplementasikan seluruh kontrak output
  yang disetujui dan lulus conformance penuh terhadap fixture/config yang sama
  dengan SVG Renderer.
- [ ] Tolak konfigurasi/format yang tidak dapat didukung secara eksplisit;
  jangan menghasilkan artefak parsial yang tampak sukses.

### Tahap 5 — Conformance, usability, dan integrasi

**Status:** belum dimulai.

- [ ] Tambahkan fixture kontrak untuk metadata author, role, visibility,
  `pointShape`, stroke-width, fill, dimensions/annotations, serta overlay
  anchor/control-point terpisah.
- [ ] Uji setiap bentuk point yang dinyatakan geometry spec di SVG Renderer dan
  Flutter, termasuk ekspor; jangan menganggap fallback visual setara dengan
  bentuk yang diminta.
- [ ] Tambahkan test lintas mode dan skala: zoom in/out, `scene.scale` berbeda,
  view scale berbeda, frame auto/fixed, dan overflow sesuai kebijakan.
- [ ] Tambahkan bukti visual untuk light/dark, garis tipis/tebal, marker, teks,
  dan scene besar yang di-fit.
- [ ] Pastikan perubahan viewport tidak mengubah semantic projection atau file
  export default.
- [ ] Audit CLI, doc-site, Markdown/MCP, dan integrasi lain; consumer mengikuti
  behavior baru hanya lewat dependency/contract yang diterima, tidak dengan
  copy-paste default sendiri.
- [ ] Jalankan gate repo terdampak dan catat bukti per repo/submodule. Gunakan
  workflow Rencana 15 yang sudah tersedia bila perubahan mengaktifkan jalur
  lintas-repo relevan.

### Tahap 6 — Release dan penutupan

**Status:** belum dimulai.

- [ ] Tentukan package versioning dan dependency refresh berdasarkan impact
  report serta aturan kompatibilitas.
- [ ] Rilis/publish hanya package yang benar-benar berubah; verifikasi registry
  dan provenance sesuai workflow proyek.
- [ ] Perbarui doc-site/consumer, bukti deployment, dan smoke test visual jika
  perubahan tersebut mengubah surface publik.
- [ ] Tutup semua checklist dan catat keterbatasan backend yang masih berlaku.

## 6. Kriteria penerimaan

- [ ] Decision 12 dan amendemen normatif yang dirujuknya memiliki status
  penerimaan, versi kontrak, dan perubahan kompatibilitas yang jelas.
- [ ] DSL values memengaruhi preview/output sesuai tabel precedence; UI override
  tidak merusak atau menulis ulang DSL.
- [ ] Screen-space line width dapat dikonfigurasi, berbeda dari helper-line
  width, dan tidak berubah karena zoom/`scene.scale` pada work preview.
- [ ] Work image config controls point symbol size (not shape), arrowhead size,
  non-object text size, and visible stroke thickness; size remains stable under
  zoom, `scene.scale`, and `view.scale`.
- [ ] Relative line mode reads authored/dependency values one-way for the
  display calculation; its screen-space result does not write back to or change
  its inputs, geometry, dependencies, or downstream results. With unchanged
  inputs and configuration it remains stable across viewport zoom and
  presentation scale.
- [ ] For final output, explicit DSL values win field-by-field; ExportConfig
  supplies omitted values before spec/renderer defaults.
- [ ] ShadedView mengikuti warna dan pola garis hasil resolusi DSL/standar/spec,
  tetapi memakai ukuran screen-space dan visibility yang sama dengan Linework.
- [ ] Visibility output sesuai revisi spec yang disetujui: objek utama tampil
  secara default; point dan elemen pendukung tersembunyi kecuali diminta oleh
  konfigurasi hasil; `visible` eksplisit di DSL mengungguli konfigurasi
  RenderedView/ExportConfig; grid dan overlay editor dikecualikan dari output
  normal.
- [ ] Mode kerja, filter role/overlay, fill/shading, dan tema memiliki nama serta
  perilaku yang dapat dibedakan pengguna.
- [ ] Preview settings tidak bocor ke output default. ExportConfig memberi
  hasil deterministik dan override-nya eksplisit.
- [ ] Ekspor dari Playground memakai `renderer-svg` dengan ExportConfig
  tersendiri; ekspor Flutter mendukung kontrak output lengkap lewat exporter
  native dan lulus conformance penuh.
- [ ] Tidak ada opsi ekspor yang diabaikan diam-diam atau hasil ekspor parsial;
  opsi/format yang tidak didukung menghasilkan kegagalan yang jelas.
- [ ] Playground dan Flutter lulus conformance untuk request yang setara; gap
  backend dinyatakan dan tidak disamarkan.
- [ ] Semua surface memenuhi seluruh capability dalam tanggung jawabnya tanpa
  larangan tumpang-tindih. Renderer overlay dapat dinonaktifkan ketika editor
  menggambar overlay sendiri.
- [ ] Backend Flutter tersusun dari modul rendering dengan tanggung jawab
  jelas; painter mengorkestrasi modul dan exporter memakai kontrak output
  bersama.
- [ ] `remark-relgeo` memakai ShadedView sebagai default dan dapat
  dikonfigurasi untuk mode yang didukung.
- [ ] Gambar hasil mempertahankan stroke authored `1 mm` saat
  `scene.scale: "1:4"` maupun saat `view.scale` berubah; nilai numerik tanpa
  unit mengikuti `scene.unit`. Ini terpisah dari kompensasi stroke gambar kerja.
- [ ] SVG Renderer/CLI dan consumer terkait mengikuti kontrak yang disetujui.
- [ ] Seluruh gate dan bukti deployment yang relevan tercatat; tidak ada
  perubahan pada makna koordinat, measurement, atau `scene.scale`.

## 7. Matriks verifikasi minimum

| Kasus | Preview editor | Ekspor default | Yang harus dibuktikan |
| --- | --- | --- | --- |
| Garis tanpa `meta.strokeWidth` | screen width sesuai preference | fallback spec/renderer | Preview override tidak masuk file. |
| Garis dengan `meta.strokeWidth` eksplisit | Static memakai config tetap; Relative menghitung dari authored width secara satu arah, stabil terhadap zoom/skala view | Nilai authored menang | Konfigurasi gambar kerja tidak mengubah DSL dan tidak bocor ke ekspor. |
| Zoom berubah | screen-space line/overlay tetap terbaca | tidak berubah | Zoom viewport tidak masuk ExportConfig. |
| `scene.scale` berubah | geometri mengikuti scene contract; screen line/helper/point/arrowhead/non-object text tetap sesuai config | geometri/frame mengikuti scene contract; stroke authored `1 mm` tetap `1 mm` | measurement/geometry semantic konsisten dan ukuran screen-space maupun ketebalan output mengikuti ruang masing-masing. |
| `view.scale` berubah | view content mengikuti view contract; ukuran screen-space tetap sesuai config | output view sesuai contract; stroke authored fisik tetap sama dan nilai DSL menang atas ExportConfig bila field sama ditulis eksplisit | Tidak ada double scaling; ukuran kerja stabil dan output mengikuti precedence DSL → ExportConfig → standar terpilih/spec default. |
| Role/visibility berubah | preview mengikuti visibility kategori yang sama pada Linework dan ShadedView | mengikuti matriks role target Decision 12; `visible` eksplisit mengungguli role filter dan konfigurasi RenderedView/ExportConfig untuk objek dalam target | Overlay editor tetap terpisah; perubahan default berlaku setelah amendemen normatif dirilis. |
| DSL `point` | bentuk DSL, ukuran screen-space sesuai konfigurasi gambar kerja | tersembunyi secara default; tampil bila diaktifkan melalui konfigurasi output atau visibility DSL eksplisit | `point` adalah elemen dokumen pendukung, bukan anchor/marker overlay. |
| Dimension/annotation | dapat ditoggle sesuai kategori dokumen untuk kedua mode kerja | tampil menurut default role yang telah disetujui; konfigurasi kategori berlaku hanya jika DSL tidak menulis `visible` | Objek DSL tidak tertukar dengan transient overlay. |
| Anchor/grid/selection | dikontrol editor | dikecualikan kecuali diagnostic export | Tidak ada overlay viewport tak sengaja pada file. |
| Preview mode/theme/line width berubah | preview mengikuti konfigurasi editor | export default tetap sama kecuali ExportConfig eksplisit berubah | Preference preview tidak bocor ke file hasil. |
| Backend option/format tidak tersedia | UI memberi status yang tepat | ekspor gagal dengan diagnostic eksplisit; tidak ada fallback diam-diam | Tidak ada silent divergence atau artefak parsial. |
| Setiap field ExportConfig | tidak mengubah DSL atau state preview | output menerapkan target, frame, scale, visibility, style, dan metadata yang diminta | fixture yang sama menghasilkan makna keluaran yang setara. |

## 8. Bukti yang dicatat

Untuk setiap fase, simpan:

- commit dan status submodule yang menjadi source;
- fixture/test name serta hasilnya;
- screenshot atau artifact SVG untuk pembuktian visual/output;
- request/config yang digunakan agar hasil dapat direproduksi;
- perbedaan yang masih ada dan keputusan apakah gap diterima atau harus ditutup;
- dependency, release, dan deployment evidence jika consumer publik berubah.

## 9. Status tahapan

| Tahap | Status | Bukti/catatan |
| --- | --- | --- |
| Riset pola aplikasi CAD/3D | Selesai | Sumber resmi AutoCAD, Blender, SketchUp dicatat di Decision 12. |
| Audit source lintas-lapisan | Selesai | Snapshot audit 2026-12-03; root `1f5ae2955f15afefdc1ed42a7316a3ab7fad79e5`; detail dan submodule revisions di Decision 12. |
| Register keputusan produk | Selesai | Keputusan produk dan arah amendemen dicatat di Decision 12; detail teknis yang boleh diputuskan agent dan fitur yang sengaja ditunda dibedakan eksplisit. |
| Tahap 0: impact map dan amendemen normatif spec | Spec/fixture siap; impact audit sebagian | Bukti di `docs/evidence/plan-17-spec-amendment-2026-12-05.json` dan `docs/evidence/plan-17-cross-surface-2026-12-05.json`; validasi Playground interaktif dan Flutter native masih belum verified. Klasifikasi kompatibilitas tetap line `0.5`. |
| Kebijakan tanggung jawab/precedence | Keputusan produk dan amendemen normatif selesai | Dicatat di Decision 12 dan amendemen spec; implementasi lintas-consumer serta conformance masih perlu dikerjakan. |
| Kontrak bersama/API renderer | Belum dimulai | Menunggu desain kontrak dan resolusi butir terbuka yang memengaruhinya. |
| Playground | Belum dimulai | Menunggu kontrak bersama. |
| Flutter Workbench | Belum dimulai | Menunggu kontrak bersama. |
| Export separation | Belum dimulai | Rincian field dan resolusi standar role dalam ExportConfig masih perlu dirancang. |
| Cross-consumer gates dan evidence | Belum dimulai | Scope ditentukan lewat impact map. |
| Release/deployment | Belum dimulai | Hanya jika perubahan package/public surface memerlukannya. |

## 10. Hubungan dengan Rencana 15

Rencana 17 menghasilkan perubahan kapabilitas nyata yang dapat memberi bukti
untuk workflow automation lintas repo. Otomasi Rencana 15 digunakan untuk
mengirim, memeriksa, dan mempromosikan perubahan sesuai dependency graph serta
aturan accepted gate. Ia tidak menentukan semantik mode tampilan atau
menggantikan keputusan produk dalam kebijakan ini.
