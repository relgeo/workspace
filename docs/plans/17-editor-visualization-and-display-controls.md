# Rencana 17 — Penataan Mode Tampilan dan Kontrol Hasil

**Status:** keputusan produk dan amendemen normatif selesai. Pemilik produk menerima pengelolaan Linework/ShadedView pada Flutter sebagai cukup untuk tahap ini karena dialog per-mode dan konfigurasi keduanya sudah tersedia seperti di Playground; Flutter belum diperiksa manual. Playground dan Flutter meneruskan style RenderedView yang sama ke preview dan ekspor: fallback geometry/helper stroke, Point size untuk semua bentuk point, Arrowhead size, Marker size untuk marker non-point, dan font; ukuran fisik memakai mm, font memakai pt, dan DSL eksplisit tetap menang. Pemilik produk memeriksa preview pada zoom 100% dan hasil ekspor di Chrome dan menyatakan keduanya benar. SVG ekspor memakai suffix unit fisik eksplisit untuk stroke (mis. `2mm`, bukan angka scene-unit), latar default transparan, dan ukuran root fisik. Ukuran cetak melalui printer pada actual size/100% belum diverifikasi. Source Renderer dan Playground terbaru sudah dipush dan CI keduanya lulus. CI Flutter branch kandidat sedang berjalan, sedangkan root integration terbaru, conformance lintas-platform penuh, rilis npm, consumer refresh, dan deployment masih terbuka. Riwayat bukti terdahulu tetap dicatat pada bagian terkait.

**Tanggal:** 2026-12-03
**Diperbarui:** 2026-12-07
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

**Status:** selesai. Keputusan produk dan amendemen normatif ada di Decision 12 serta evidence Tahap 0.2. Impact map dan keputusan konfigurasi minimum dirangkum pada Tahap 0.1 di bawah.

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
- [x] Perilaku warna dasar **Linework** disetujui pemilik produk dan dicatat di
  Decision 12: garis serta teks gambar kerja mengikuti warna foreground theme;
  kontrol warna manual dihapus. Fill hanya diwarnai bila DSL memang
  menentukan fill, memakai opacity Linework default 50% yang dikalikan
  `meta.opacity`; `fill` yang tidak ditentukan tetap tidak ada. Overlay editor
  mempertahankan palet tersendiri dan ekspor tidak berubah.
- [x] Kerangka prioritas nilai disepakati: konfigurasi memilih dan menentukan
  ukuran gambar kerja; Relative boleh membaca authored/dependency satu arah
  sebagai input presentasi, tanpa menulis balik atau mengubah hasil downstream.
  Pada gambar hasil, DSL eksplisit menang, lalu konfigurasi mengisi nilai yang
  tidak ditulis sebelum default spec/renderer.
- [x] Untuk gambar kerja, konfigurasi mengatur ukuran simbol point (bukan
  bentuknya), arrowhead, marker lain, font text non-object, dan ketebalan garis
  secara terpisah; semua ukuran tetap terhadap zoom, `scene.scale`, dan
  `view.scale`. Nilai default tiap setting boleh ditentukan kemudian.
- [x] Tetapkan perilaku **ShadedView**: warna authored eksplisit dan pola garis
  mengikuti DSL; stroke yang tidak ditentukan memakai foreground theme yang
  sama dengan Linework. Ukuran screen-space dan visibility sama dengan Linework.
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
- [x] Catat alias/perubahan nama role `hidden` sebagai opsional dan di luar
  amendment minimum. Rencana ini mempertahankan satu role `hidden` dengan makna
  hidden-line; tidak menambah alias atau rename karena audit consumer tidak
  menemukan ambiguitas pada kontrak yang disetujui.
- [x] Putuskan bahwa ukuran gambar kerja dikonfigurasi terpisah dan tetap di
  screen-space terhadap zoom, `scene.scale`, serta `view.scale`; Relative dapat
  membaca authored/dependency hanya satu arah. Unit kontrol screen-space dan
  rumus Relative masih harus dirancang.
- [x] Putuskan bahwa stroke authored fisik tidak mengikuti `scene.scale` atau
  `view.scale`, dan angka `meta.strokeWidth` tanpa unit memakai `scene.unit`.
  Konversi dan conformance renderer/export masih harus diimplementasikan serta
  dibuktikan.
- [x] Rinci kontrak ExportConfig untuk scope saat ini (target, frame, scale,
  visibility, gaya, background, metadata, dan format) mengikuti precedence
  DSL → ExportConfig → default spec. Sisakan extension point untuk standar
  role eksternal; keputusan interaksi profil standar dengan ExportConfig
  ditunda sampai profil itu masuk scope. Kontrak produk berada di Decision 12
  §9.8; field API yang tersedia berada di `renderer-svg/src/policy.ts` dan
  `flutter/lib/src/ui/render_policy.dart`. UI ekspor dan parity implementasi
  tetap merupakan pekerjaan Tahap 4.
- [x] Catat keputusan produk di Decision 12; migration/compatibility impact,
  mekanisme standar role, unit screen-space, rumus Relative, dan detail
  ExportConfig tetap terbuka untuk tahap desain terkait.

#### Tahap 0.1 — Impact map dan paket amendment

**Status:** selesai pada batas desain/impact. Source anchors, fixture bersama,
consumer, dan batas evidence tercatat di
[`plan-17-cross-surface-2026-12-05.json`](../evidence/plan-17-cross-surface-2026-12-05.json).
Implementasi runtime tetap mengikuti Tahap 1–5.

- [x] Petakan producer/consumer: spec, geometry/core, SVG Renderer, Playground,
  Flutter painter/exporter, CLI, `remark-relgeo`, doc-site, Markdown/MCP bila
  memakai jalur yang sama, serta API publik terkait. Renderer/CLI mengonsumsi
  request eksplisit; Playground owns preference/overlay browser; Flutter
  memakai painter dan exporter native; `remark-relgeo` dan doc-site memakai
  jalur preview renderer; MCP mengonsumsi contract/fixture dengan batas
  runtime yang ditulis pada evidence lintas-surface.
- [x] Petakan tiap opsi yang ada (`hairlineWidth`, `nonScalingStroke`, roles,
  `pointShape`, anchors, labels, dimensions, frame, target selection) ke fungsi
  produk. Opsi renderer lama dipertahankan untuk compatibility/output; opsi
  presentasi viewport dikelompokkan di PreviewConfig; filter role dibedakan
  dari object layer dan overlay editor.
- [x] Cocokkan vocabulary `pointShape` pada geometry spec dengan bentuk yang
  benar-benar dirender SVG/Flutter; jangan menganggap properti objek point
  sebagai overlay anchor/handle.
- [x] Pastikan seluruh nilai `pointShape` normatif dirender secara konsisten
  oleh SVG Renderer dan Flutter, atau selesaikan perubahan vocabulary lewat
  proses spec yang disetujui sebelum menutup conformance. SVG Renderer
  membedakan enam bentuk; Flutter painter dan exporter kini membedakan keenam
  bentuk; seluruh suite Flutter lulus, dengan test exporter untuk enam shape.
- [x] Audit kontrak visibility terkait pada spec 24 (roles), 26 (metadata
  `visible`), 25 (view role filters), 14 (`point`), 22 (dimension), dan 23
  (annotation); bawa keputusan produk yang sudah disetujui ke amendemen
  normatif dan catat consumer, fixture, serta contoh yang terdampak.
- [x] Catat dampak pada consumer, versi kontrak, migration, serta test/fixture
  yang harus berubah. Jangan meminta konfirmasi untuk keputusan yang sudah ada
  dalam Decision 12. Dampak dan line `0.5` dicatat di Decision 12, compatibility
  matrix, fixture, dan evidence amendment spec.
- [x] Perubahan normative pada visibility spec diperlukan. Konfigurasi viewport
  tetap berada di luar DSL; revisi hanya menambahkan/memperjelas visibility
  default dan prioritas konfigurasi hasil yang memang perlu portabel.

#### Tahap 0.2 — Amendemen spec dan bukti normatif

**Status:** selesai pada batas normatif. Amendemen, fixture, katalog, compatibility disposition line `0.5`, dan gate spec/conformance tercatat pada [evidence amendment spec](../evidence/plan-17-spec-amendment-2026-12-05.json). Ini tidak menutup validasi runtime consumer.

- [x] Revisi spec 24.3–24.4 agar role tetap menyatakan kategori/style dan
  visibility default menyatakan apa yang masuk gambar hasil. Terapkan matriks
  role yang sudah disetujui di Decision 12: objek utama tampil; point dan
  elemen pendukung tersembunyi secara default.
- [x] Pertahankan perbedaan yang telah diputuskan: role `hidden` berarti
  hidden-line yang tetap digambar (misalnya dashed); `meta.visible: false`
  berarti tidak dirender. Perubahan default role tidak boleh menyamakan kedua
  makna ini.
- [x] Normalkan precedence visibility yang telah diputuskan: dalam target
  scene/view/sheet terpilih, `visible: true` memaksa tampil dan `visible: false`
  mengecualikan objek, keduanya mengungguli filter role view serta konfigurasi
  RenderedView/ExportConfig. Tanpa nilai eksplisit, filter role view dan
  konfigurasi global/per kategori berlaku, lalu default role. Target terpilih
  tetap membatasi himpunan objek.
- [x] Revisi §14 untuk menyatakan bahwa `point` adalah elemen dokumen yang
  ukurannya dapat dikonfigurasi pada gambar kerja, bentuknya mengikuti
  `pointShape`, dan ia tersembunyi pada hasil default kecuali visibility DSL
  atau konfigurasi hasil meminta tampil.
- [x] Selaraskan §26 dan §03 dengan keputusan bahwa stroke authored `1 mm`
  tetap `1 mm` pada output ketika `scene.scale: "1:4"`; angka tanpa unit
  memakai `scene.unit`. Pastikan fallback renderer tidak mengubah nilai
  authored eksplisit.
- [x] Selaraskan §25 agar stroke fisik authored tetap invariant terhadap
  `view.scale` sebagaimana terhadap `scene.scale`; perilaku produk sudah
  diputuskan, konversi dan conformance tiap renderer masih perlu dibuktikan.
- [x] Nyatakan batas normatif: spec mendefinisikan perilaku dokumen dan default
  hasil; PreviewConfig adalah konfigurasi consumer dan tidak ditulis ke DSL.
  PreviewConfig/ExportConfig sebagai bentuk API bersama dirancang pada Tahap 1.
  Mekanisme standar role eksternal tetap menjadi extension point, bukan
  prasyarat amendemen minimum.
- [x] Pertahankan aturan authored font/arrow/dimension/annotation untuk hasil
  pada §§22–23. Perubahan ukuran screen-space hanya berlaku pada gambar kerja
  melalui konfigurasi; jangan mengubah kontrak geometri atau measurement.
- [x] Tambahkan fixture normatif untuk matriks role target, point,
  `visible: true`/`false`, view role filter, hidden-line, stroke unit/scale,
  dan precedence ExportConfig.
- [x] Perbarui contoh, katalog spec, referensi silang, dan seluruh consumer
  yang mengunci asumsi lama.
- [x] Pilih jalur kompatibilitas dan versi spec/schema sesuai kebijakan repo;
  tulis dampak migrasi pada Decision 12 dan changelog yang relevan. Jangan
  mengubah kontrak aktif diam-diam.
- [x] Terapkan amendemen, fixture normatif, contoh, katalog, dan referensi silang
  sebagai keluaran Tahap 0.2. Setelah gate spec lulus, Tahap 1 dapat berjalan
  tanpa menunggu keputusan ulang produk.

### Tahap 1 — Kontrak bersama dan capability renderer

**Status:** implementasi kontrak bersama dan SVG Renderer selesai pada source; typecheck/lint lulus. Gate build dan unit renderer dicoba ulang setelah `pnpm install --frozen-lockfile`, tetapi proses test berhenti karena `@rolldown/binding-wasm32-wasi` tidak tersedia dan build karena binding Rollup Darwin tidak dapat dimuat oleh toolchain. Catatan run terbaru ada di evidence follow-up; validasi lintas permukaan lainnya tercatat di Tahap 5.

- [x] Terapkan seluruh mode gambar dan konfigurasi render/output yang
  dibakukan pada SVG Renderer; jangan membatasi renderer pada subset yang
  digunakan satu consumer.
- [x] Dukung mode visual, stroke policy, overlay/role visibility, style
  override, serta ExportConfig sebagai request eksplisit.
- [x] Pertahankan pembagian antara geometry/model values dan screen-space style.
- [x] Renderer harus menerima semua opsi secara eksplisit dan memberikan hasil
  deterministik; tidak membaca preference Playground/Flutter.
- [x] Berikan capability map untuk mendeskripsikan dukungan backend dan
  validasi request; jangan menjadikannya alasan untuk membatasi capability
  renderer atau meniadakan implementasi overlay pada editor.
- [x] Pastikan caller dapat mematikan overlay renderer dan menggambar overlay
  browser/native sendiri tanpa kehilangan dukungan overlay renderer untuk
  consumer lain.
- [x] Pastikan aturan final-output tetap cocok dengan spec dan kebijakan
  `scene.scale` Rencana 16.

### Tahap 2 — Playground

**Status:** implementasi source selesai; CI resmi Playground membuktikan lint, UX audit, build Vite, dan unit test lulus. Pada 2026-12-07 unit policy `12/12` dan E2E display controls `7/7` lulus; E2E terbaru memverifikasi nilai RenderedView terisi, dipakai preview, serta tercakup dalam SVG hasil ekspor. Root Integration run 47549751371 menjalankan browser suite pada source dan dependency graph yang diselaraskan; browser checks, build Playground, build doc-site, provenance, dan artifact candidate lulus. Full suite browser sementara lama yang menghasilkan 20 pass/8 timeout tidak dipakai sebagai bukti green; run CI root menjadi bukti full suite terkini. Kegagalan candidate awal terjadi karena hanya gitlink Playground yang diperbarui, sementara Renderer masih lama dan tidak mengeluarkan `data-role="point"`; sinkronisasi dependency tuple memperbaiki kegagalan tersebut. Pada 2026-12-06, default Linework/ShadedView diperbarui sesuai tabel Decision 12 §6.3.1 (semua role tampil; dimensions/annotations/grid aktif; ukuran Static 2/1/8/8/6 px dan teks 8 pt). Default ShadedView `remark-relgeo` memakai konfigurasi SVG statis yang relevan tanpa grid/editor overlays. Perubahan default Linework/ShadedView dan wiring RenderedView terbaru masih menunggu CI baru. Rincian bukti sebelumnya ada di [evidence Playground follow-up](../evidence/plan-17-playground-followup-2026-12-05.json).

Overlay **Indices** menampilkan nomor segmen `path`/`polygon`; saat diaktifkan,
teks dan badge indeks kini dipertahankan di screen-space dan teksnya memakai
ukuran font yang sama dengan labels. Flutter belum menyediakan overlay ini.

- [x] Pisahkan selector target (scene/view/sheet) dari selector gaya tampilan.
- [x] Ganti konstanta Static 2 px dengan setting screen-space yang disetujui;
  dukung Static dan Relative sebagai kebijakan konfigurasi. Relative boleh
  membaca lebar authored/dependency satu arah tetapi tidak berubah karena zoom
  atau skala presentasi untuk input yang sama.
- [x] Kelompokkan kontrol visibility menjadi role/isi dokumen dan overlay
  editor; beri label yang sesuai dengan semantik sebenarnya. Objek point
  authored dikelola sebagai konten dokumen, sedangkan anchor/control marker
  dikelola sebagai overlay.
- [x] Tambahkan pengaturan ukuran marker, garis bantu, teks bantu, grid, dan
  tema Linework sesuai daftar yang disetujui.
- [x] Simpan preference sebagai state editor/browser, terpisah dari DSL.
- [x] Bangun preview dari PreviewConfig eksplisit dan jangan membawa preference
  viewport ke export otomatis.
- [x] Pastikan seluruh mode gambar yang dibakukan tersedia di Playground;
  overlay browser boleh menimpa atau menggantikan overlay renderer per request.

### Tahap 3 — Flutter Workbench

**Status:** sebagian selesai. Flutter kini memiliki dialog display settings tiga-tab per mode, konfigurasi tersendiri untuk tiap mode, warna foreground theme untuk Linework dan fallback stroke ShadedView, tanpa pemilih warna Linework tetap, serta tanpa fill baru jika DSL tidak menentukannya. Default Linework/ShadedView telah diselaraskan dengan Decision 12 §6.3.1, termasuk role visibility, overlay per mode, dan ukuran. Indices belum didukung Flutter dan tetap mati. Tab awal mengikuti mode preview aktif; memilih tab tidak mengganti mode preview dan reset hanya mengatur tab aktif. RenderedView tidak memakai overlay editor; style RenderedView diteruskan ke preview dan ekspor. Pemilik produk menerima pengelolaan Linework/ShadedView Flutter sebagai cukup untuk tahap ini, tanpa pemeriksaan manual Flutter. Suite Flutter policy/preferences/dialog sebelumnya lulus `13/13`; suite exporter + render policy yang lebih baru lulus gabungan `46/46`, dan `flutter analyze` bersih. Pemilik produk sudah memeriksa preview dan ekspor Playground, tetapi Flutter belum diperiksa manual. CI pascaperubahan, fixture-conformance lintas consumer, verifikasi runtime visual Flutter, serta cetak fisik 100% masih terbuka.

- [x] Selaraskan dialog Flutter dengan pola dialog Playground: tiga tab
  per-mode, tab awal mengikuti mode aktif, mengganti tab tidak mengganti mode
  preview, dan reset hanya untuk tab terpilih. Setiap mode menyimpan role dan
  preferensinya sendiri; dimensi/anotasi/grid menjadi overlay dua mode kerja.
- [x] Hapus pemilih warna Linework tetap; gunakan foreground theme untuk
  Linework dan sebagai fallback stroke ShadedView, serta jangan membuat fill
  jika DSL tidak menentukannya. RenderedView tidak memakai overlay editor.
- [x] Jalankan `flutter analyze` dan dua suite tertarget dialog/render policy;
  keduanya lulus pada 2026-12-06 (8 test).
- [ ] Periksa runtime visual Flutter dan parity visual terhadap Playground;
  validasi manual ini belum dilakukan.

- [x] Terapkan selector mode visual yang sama dengan Playground, terpisah dari
  target Model/View/Sheet.
- [x] Sediakan setting garis geometri layar, garis bantu, marker, teks, grid,
  role/overlay visibility, dan tema sesuai kontrak bersama. Pisahkan tampilan
  objek point authored dari anchor/control-point marker native. Authored point
  terpisah dari marker anchor; kontrol role/overlay dan tema disediakan oleh
  toolbar Workbench.
- [x] Pertahankan penyimpanan sebagai preference workbench; jangan menulis
  preference ke dokumen. Konfigurasi disimpan per-mode pada key
  `relgeo.workbench.displayPreferences.v1`.
- [ ] Uji kompensasi garis pada zoom, `scene.scale`, dan `view.scaleFactor`;
  selaraskan hasil native painter dengan semantik request bersama.
- [ ] Pastikan selection/hover/handles serta diagnostic overlay hanya masuk
  output bila pengguna memilih diagnostic export secara eksplisit.
- [ ] Pastikan seluruh mode gambar yang dibakukan tersedia melalui backend
  native Flutter; overlay native boleh menggantikan overlay renderer per request.
- [ ] Rancang/modularisasi backend native berdasarkan tanggung jawab: config
  dan resolusi style, primitive geometri, dimension/annotation, overlay,
  transform viewport/screen-space, serta integrasi exporter.
- [x] Gunakan helper yang sudah ada (`RenderStyle`, `RenderHierarchy`,
  `RenderPresentational`, `RenderTypography`, `GridPainter`) sebagai seam awal;
  hindari rewrite besar dan ekstrak modul ketika implementasi capability memang
  membutuhkannya. Helper yang disebut sudah menjadi seam yang digunakan; sisa
  modularisasi tanggung jawab renderer dicatat pada butir berikutnya.
- [x] Pastikan painter dan exporter memakai kontrak output/presentasi bersama.
  Keduanya menerima `RenderRequest`; pengaturan RenderedView dibagi antara
  PreviewConfig dan ExportConfig, sedangkan pengaturan Linework/ShadedView serta
  overlay editor tidak menjadi state ekspor.

### Tahap 3a — `remark-relgeo`

**Status:** implementasi dasar serta bukti sebelumnya selesai. Default screen-space/visibility baru sudah ditulis di source, tetapi build, lint, dan test untuk perubahan itu belum dijalankan; lihat checklist terakhir. Bukti baseline ada di [evidence remark-relgeo](../evidence/plan-17-remark-relgeo-2026-12-05.json).

- [x] Jadikan ShadedView mode default untuk preview Markdown.
- [x] Sediakan konfigurasi plugin dan, bila sesuai, metadata code fence untuk
  memilih setiap mode gambar yang didukung.
- [x] Implementasikan ShadedView: warna authored dan pola garis hasil resolusi
  DSL/standar/spec tetap dipakai; ukuran screen-space serta visibility sama
  dengan Linework. Beri diagnostic jelas bila capability belum tersedia.
- [x] Pertahankan sifat preview-only dan jangan menambahkan state editor seperti
  zoom, selection, atau overlay interaktif.
- [x] Terapkan default screen-space dan role visibility ShadedView dari
  Decision 12 §6.3.1 untuk SVG statis; grid serta overlay editor tetap mati.
- [ ] Build, lint, dan uji ulang implementasi default/config baru pada
  `remark-relgeo` setelah perubahan terbaru.

### Tahap 4 — Ekspor terpisah dan eksplisit

**Status:** sebagian selesai. Playground membangun RenderedView `ExportConfig` baru dan memanggil `renderer-svg`; tombol ekspor adalah command eksplisit, bukan serialisasi SVG preview. Style dan visibility RenderedView dari display settings diteruskan ke preview dan ekspor. Jalur `ExportConfig` menghasilkan ukuran fisik SVG sesuai frame final; stroke fisik diserialisasi dengan suffix unit eksplisit (`mm`), latar default transparan, dan fill hanya ditambahkan bila diminta eksplisit. Pemilik produk telah memeriksa ekspor di Chrome dan menyatakan hasilnya benar. Suite Flutter exporter + render policy tertarget lulus `46/46`, `flutter analyze` bersih, dan Renderer lolos `tsc --noEmit`. Vitest/Playwright terbaru tidak dapat dimulai karena binding native Rolldown tidak tersedia/tidak dapat dimuat. CI terbaru, fixture-conformance penuh Flutter ↔ Renderer, dan verifikasi cetak fisik actual size/100% masih terbuka. UI ekspor belum menawarkan seluruh field ExportConfig.

- [x] Jadikan ekspor sebagai kontrak hasil yang harus lengkap dan benar sebelum
  fitur dianggap selesai; jangan menerima output best-effort atau opsi yang
  diabaikan diam-diam. Format/opsi tak didukung ditolak oleh resolver policy;
  unit tests menguji format SVG dan penolakan format PDF.
- [x] Playground membentuk ExportConfig eksplisit dan mendelegasikan serialisasi
  SVG langsung ke `renderer-svg`, bukan mengekspor SVG viewport aktif atau
  menggandakan serializer.
- [x] Command ekspor membentuk RenderedView dan ExportConfig baru; ia tidak
  memakai SVG viewport aktif, zoom, pan, mode kerja, atau overlay editor.
- [x] Default target, frame, scale, role visibility, output style, background,
  metadata, dan format harus terlihat atau mengikuti precedence yang
  disepakati: DSL eksplisit menang, ExportConfig mengisi nilai yang tidak
  ditulis, lalu berlaku standar role terpilih/spec/renderer sesuai field.
  ExportConfig berisi format, target, visibility RenderedView, style, serta
  metadata eksplisit; frame/scale memakai nilai DSL bila ada dan default bila
  tidak ada. UI pengaturan field tambahan masih menjadi pekerjaan terbuka.
- [x] Aksi eksplisit “gunakan visibility preview saat ini” tidak diperlukan:
  ekspor memakai setelan mode RenderedView yang tersimpan terpisah dari mode
  preview aktif dan membangun visibility ExportConfig sendiri.
- [x] Verifikasi `meta.visible`, role filters, dimension/annotation, authored
  stroke/fill, dan exclusion overlay editor pada hasil. Covered by renderer
  shared fixtures, Flutter exporter tests, dan `toExportConfig` mapping tests;
  parity penuh kedua serializer masih tercatat pada butir berikut.
- [ ] Pastikan export Flutter dan SVG Renderer mengikuti semantik sama meskipun
  implementasi paint berbeda.
- [ ] Pastikan `SvgExporter` Flutter mengimplementasikan seluruh kontrak output
  yang disetujui dan lulus conformance penuh terhadap fixture/config yang sama
  dengan SVG Renderer.
- [x] Tolak konfigurasi/format yang tidak dapat didukung secara eksplisit;
  jangan menghasilkan artefak parsial yang tampak sukses. Renderer menolak
  format selain SVG; Flutter policy memvalidasi format, scale, frame, dan
  alignment sebelum serialisasi.

### Tahap 5 — Conformance, usability, dan integrasi

**Status:** sebagian selesai. Fixture lintas-surface dan consumer renderer/CLI/Markdown/MCP lulus sesuai [evidence lintas-surface](../evidence/plan-17-cross-surface-2026-12-05.json); setiap bentuk point diuji di SVG Renderer dan Flutter termasuk ekspor. Flutter analyzer dan 378 tes penuh lulus; lima Playground `display-controls` E2E lulus pada bundle sementara, termasuk konfigurasi point lintas skala. Screenshot/accessibility review terbaru, matriks visual keseluruhan, gate renderer unit/build via Vite, full Playground E2E tanpa kegagalan, serta conformance runtime Flutter/Playground lengkap masih terbuka.

- [x] Tambahkan fixture kontrak untuk metadata author, role, visibility,
  `pointShape`, stroke-width, fill, dimensions/annotations, serta overlay
  anchor/control-point terpisah. Fixture bersama yang dirujuk evidence mencakup
  role, visibility, pointShape, authored stroke, preview policy, dan ekspor;
  marker overlay diuji terpisah dari authored point.
- [x] Uji setiap bentuk point yang dinyatakan geometry spec di SVG Renderer dan
  Flutter, termasuk ekspor; jangan menganggap fallback visual setara dengan
  bentuk yang diminta. SVG Renderer dan Flutter menguji `dot`, `cross`, `plus`,
  `circle`, `square`, dan `diamond`.
- [ ] Tambahkan test lintas mode dan skala: zoom in/out, `scene.scale` berbeda,
  view scale berbeda, frame auto/fixed, dan overflow sesuai kebijakan.
- [ ] Tambahkan bukti visual untuk light/dark, garis tipis/tebal, marker, teks,
  dan scene besar yang di-fit.
- [x] Pastikan perubahan viewport tidak mengubah semantic projection atau file
  export default. Preference display dipisahkan dari source; test Playground
  dan unit mapping memastikan ExportConfig tidak mengandung mode/zoom/overlay
  preview. Shared semantic fixture membandingkan isi model dan hasil output.
- [x] Audit CLI, doc-site, Markdown/MCP, dan integrasi lain; consumer mengikuti
  behavior baru hanya lewat dependency/contract yang diterima, tidak dengan
  copy-paste default sendiri. Bukti audit/consumer gates ada di [cross-surface
  evidence](../evidence/plan-17-cross-surface-2026-12-05.json); runtime visual
  browser penuh masih dibatasi item verifikasi lain.
- [ ] Jalankan gate repo terdampak dan catat bukti per repo/submodule. Gunakan
  workflow Rencana 15 yang sudah tersedia bila perubahan mengaktifkan jalur
  lintas-repo relevan.

### Tahap 6 — Release dan penutupan

**Status:** sebagian dimulai. Package lokal `@relgeo/renderer-svg` sudah bernomor
`0.5.3`; registry masih menyajikan `0.5.2`. Perubahan tambahan untuk fallback
fisik dan serialisasi stroke RenderedView berada pada branch sumber renderer
setelah baseline `main` `2bedb57`; perubahan tersebut belum boleh dianggap
tergabung atau terbit sampai PR/CI dan registry membuktikannya. Ini patch
release dalam compatibility line 0.5 dan mempertahankan sintaks DSL. Root PR
#447 menjalankan full Integration pada graph sebelumnya: verify dan build/test
Flutter lulus, sementara public gate gagal karena npm masih menyajikan Renderer
0.5.2. CI itu bukan bukti untuk perubahan source terbaru.
Kandidat aggregate berikutnya disiapkan sebagai `docs/releases/0.5.4.json` dan
hanya memuat Renderer 0.5.3; release 0.5.3 yang sudah selesai tetap immutable.
Publish manual, registry verification, lockfile refresh consumer, public gate,
Pages deployment, dan owner smoke setelah deploy belum selesai.

- [x] Tentukan package versioning dan dependency refresh berdasarkan impact
  report serta aturan kompatibilitas: Renderer memakai patch 0.5.3, dependency
  consumer tetap pada rentang compatibility line `^0.5.0`, lalu lockfile
  consumer disegarkan setelah npm publish. Planned release record 0.5.4 hanya
  menargetkan Renderer; package versi lainnya tetap.
- [ ] Rilis/publish hanya package yang benar-benar berubah; verifikasi registry
  dan provenance sesuai workflow proyek.
- [ ] Perbarui doc-site/consumer, bukti deployment, dan smoke test visual jika
  perubahan tersebut mengubah surface publik.
- [ ] Tutup semua checklist dan catat keterbatasan backend yang masih berlaku.

## 6. Kriteria penerimaan

- [x] Decision 12 dan amendemen normatif yang dirujuknya memiliki status
  penerimaan, versi kontrak, dan perubahan kompatibilitas yang jelas. Keputusan
  diterima, dicatat untuk lini kompatibilitas `0.5`, dan dipautkan pada evidence
  amendemen spec.
- [x] DSL values memengaruhi preview/output sesuai tabel precedence; UI override
  tidak merusak atau menulis ulang DSL. Test PlayGround membuktikan target/mode
  tidak mengubah source; fixture dan serializer tests membuktikan precedence.
- [ ] Screen-space line width dapat dikonfigurasi, berbeda dari helper-line
  width, dan tidak berubah karena zoom/`scene.scale` pada work preview.
- [ ] Work image config controls point symbol size (not shape), arrowhead size,
  non-object text size, and visible stroke thickness; size remains stable under
  zoom, `scene.scale`, and `view.scale`.
- [x] Relative line mode reads authored/dependency values one-way for the
  display calculation; its screen-space result does not write back to or change
  its inputs, geometry, dependencies, or downstream results. With unchanged
  inputs and configuration it remains stable across viewport zoom and
  presentation scale.
- [x] For final output, explicit DSL values win field-by-field; ExportConfig
  supplies omitted values before spec/renderer defaults. Unit/conformance tests
  cover authored stroke, style fallback, scale, and frame precedence.
- [x] ShadedView mempertahankan warna authored eksplisit dan pola garis; stroke
  tanpa warna authored memakai foreground theme yang sama dengan Linework.
  Ukuran screen-space dan visibility sama dengan Linework.
- [x] Visibility output sesuai revisi spec yang disetujui: objek utama tampil
  secara default; point dan elemen pendukung tersembunyi kecuali diminta oleh
  konfigurasi hasil; `visible` eksplisit di DSL mengungguli konfigurasi
  RenderedView/ExportConfig; grid dan overlay editor dikecualikan dari output
  normal.
- [x] Mode kerja, filter role/overlay, fill/shading, dan tema memiliki nama serta
  perilaku yang dapat dibedakan pengguna. Playground dan Flutter memiliki mode
  selector, role/overlay controls, fill/shading policy, dan tema.
- [x] Pengaturan Linework/ShadedView dan overlay editor tidak bocor ke output.
  Pengaturan style/visibility RenderedView memang dipakai bersama oleh preview
  hasil dan ekspor; ExportConfig membawa pengaturan itu pada command ekspor.
- [x] Ekspor dari Playground memakai `renderer-svg` dengan ExportConfig
  tersendiri; Flutter exporter menerima kontrak ExportConfig dan menguji frame,
  scale, visibility, style, unit, metadata, serta point shapes. Flutter parity
  penuh masih menjadi butir terbuka berikutnya.
- [x] Tidak ada opsi ekspor yang diabaikan diam-diam atau hasil ekspor parsial;
  opsi/format yang tidak didukung menghasilkan kegagalan yang jelas.
- [ ] Playground dan Flutter lulus conformance untuk request yang setara; gap
  backend dinyatakan dan tidak disamarkan.
- [ ] Semua surface memenuhi seluruh capability dalam tanggung jawabnya tanpa
  larangan tumpang-tindih. Renderer overlay dapat dinonaktifkan ketika editor
  menggambar overlay sendiri.
- [ ] Backend Flutter tersusun dari modul rendering dengan tanggung jawab
  jelas; painter mengorkestrasi modul dan exporter memakai kontrak output
  bersama.
- [x] `remark-relgeo` memakai ShadedView sebagai default dan dapat
  dikonfigurasi untuk mode yang didukung.
- [x] Gambar hasil mempertahankan stroke authored `1 mm` saat
  `scene.scale: "1:4"` maupun saat `view.scale` berubah; nilai numerik tanpa
  unit mengikuti `scene.unit`. Ini terpisah dari kompensasi stroke gambar kerja.
- [x] SVG Renderer/CLI dan consumer terkait mengikuti kontrak yang disetujui;
  conformance fixture dan build/consumer evidence dicatat di Tahap 5.
- [ ] Seluruh gate dan bukti deployment yang relevan tercatat; tidak ada
  perubahan pada makna koordinat, measurement, atau `scene.scale`.

## 7. Matriks verifikasi minimum

| Kasus | Preview editor | Ekspor default | Yang harus dibuktikan |
| --- | --- | --- | --- |
| Garis tanpa `meta.strokeWidth` | screen width sesuai preference | fallback spec/renderer | Preview override tidak masuk file. |
| Garis dengan `meta.strokeWidth` eksplisit | Static memakai config tetap; Relative menghitung dari authored width secara satu arah, stabil terhadap zoom/skala view | Nilai authored menang | Konfigurasi gambar kerja tidak mengubah DSL dan tidak bocor ke ekspor. |
| Zoom berubah | screen-space line/overlay tetap terbaca | tidak berubah | Zoom viewport tidak masuk ExportConfig. |
| `scene.scale` berubah | geometri mengikuti scene contract; screen line/helper/point/arrowhead/non-object text tetap sesuai config | geometri/frame mengikuti scene contract; stroke authored `1 mm` tetap `1 mm` | measurement/geometry semantic konsisten dan ukuran screen-space maupun ketebalan output mengikuti ruang masing-masing. |
| Hasil SVG dicetak pada 100% | bukan ukuran kerja | lebar/tinggi root memakai unit fisik ukuran frame final; skala scene mengubah geometri/frame auto-size, bukan unit cetak | ukuran cetak dapat diverifikasi dari atribut `width`/`height`; opsi printer “fit to page” dapat mengubahnya. |
| Latar ekspor | kertas preview putih | latar SVG transparan secara default; fill eksplisit hanya dari ExportConfig | latar tidak mengikuti tema dan tidak menambahkan blok warna pada hasil cetak. |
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
| Tahap 0: impact map dan amendemen normatif spec | Selesai pada batas normatif; runtime consumer tercatat di Tahap 5 | Bukti di `docs/evidence/plan-17-spec-amendment-2026-12-05.json` dan `docs/evidence/plan-17-cross-surface-2026-12-05.json`; klasifikasi kompatibilitas tetap line `0.5`. |
| Kebijakan tanggung jawab/precedence | Keputusan produk dan amendemen normatif selesai | Dicatat di Decision 12 dan amendemen spec; implementasi lintas-consumer serta conformance masih perlu dikerjakan. |
| Kontrak bersama/API renderer | Source berubah; CI terbaru menunggu | Renderer menerima request preview/export eksplisit dan capability map. Source terbaru typecheck dengan `tsc --noEmit`; runtime suite belum dapat dimulai karena binding native Rolldown. CI child setelah push diperlukan sebelum menyatakan branch tervalidasi. |
| Playground | Source berubah; CI terbaru menunggu | Graph terdahulu lulus root browser/build/doc-site/provenance/Pages candidate (run 47549751371). Source terbaru menambah pemakaian nama file lokal yang sudah di-rename sebagai nama unduhan SVG, dengan unit/E2E regression; runtime lokal terhalang binding Rolldown. Public registry dan consumer refresh menunggu release Renderer. |
| Flutter Workbench | Source berubah; verifikasi lokal sebagian lulus | Dialog per-mode dan default Linework/ShadedView sudah diselaraskan. Suite Flutter exporter + render policy terbaru `46/46` dan `flutter analyze` lulus. Pemeriksaan visual manual Flutter, CI pascaperubahan, fixture-conformance lintas consumer, dan verifikasi cetak 100% masih terbuka. |
| Export separation | Perilaku preview/ekspor diterima manual; validasi otomatis terbaru sebagian terhalang | Pemilik produk memeriksa preview dan ekspor Playground di Chrome. Flutter tests `46/46`, analyzer bersih, renderer `tsc --noEmit` lulus; Vitest/Playwright runtime belum jalan karena binding native Rolldown. CI terbaru, fixture-conformance penuh, dan uji printer actual size/100% masih terbuka. UI ekspor belum menawarkan seluruh field ExportConfig. |
| Cross-consumer gates dan evidence | Sebagian selesai | Evidence lintas-surface/consumer, CI child, dan root candidate/browser gates tercatat; Flutter scale conformance, full visual/runtime matrix, public registry, dan deployment masih terbuka. |
| Release/deployment | Belum dimulai | Hanya jika perubahan package/public surface memerlukannya. |

### 9.1 Pembaruan kontrol style RenderedView (2026-12-07)

Playground dan Flutter kini menyediakan fallback style RenderedView untuk
geometry stroke, helper stroke, Point size, Arrowhead size, Marker size, dan
font. Ukuran fisik diterima dalam `mm`; font size ditampilkan dalam `pt` lalu
diubah ke unit font renderer. Nilai DSL eksplisit tetap menang. Pengaturan yang
sama diteruskan ke preview RenderedView dan ekspor SVG. Satu Point size berlaku
untuk semua bentuk point (`dot`, `circle`, `square`, `diamond`, `plus`, dan
`cross`). Marker size mengatur marker non-point seperti titik pangkal leader
annotation; Arrowhead size mengatur kepala berbentuk panah. Keduanya tidak
mengubah ukuran objek point.

Nilai awal terisi: opacity `1`, geometry stroke `0.529 mm`, helper stroke
`0.265 mm`, Point size `2.117 mm`, Arrowhead size `2.117 mm`, Marker size
`1.588 mm`, dan font `8 pt`. Ukuran fisik dipetakan dari default gambar kerja `2/1/8/8/6 px`
pada 96 CSS px/in. Stroke, fill, dan dash tidak diberi fallback global sehingga
nilai authored dan default per-role tetap berlaku.

Verifikasi lokal yang tercatat pada tahap implementasi: unit Renderer `16/16`,
unit policy Playground `12/12`, E2E preview terarah `1/1`, dan Flutter
policy/preferences/dialog `13/13` lulus; `flutter analyze` bersih. E2E
memeriksa Point size pada bentuk bulat serta glyph, dan Marker size pada titik
pangkal leader annotation. Itu adalah bukti tahap sebelumnya, bukan hasil
verifikasi perubahan ekspor terbaru. CI terbaru dan conformance lintas consumer
masih harus dibuktikan.

Tindak lanjut dari laporan pemeriksaan manual: hairline fallback renderer
sebelumnya menimpa `RenderedView Stroke width` pada geometri final tanpa paint.
Prioritas tersebut sudah diperbaiki. Uji unit renderer `13/13` dan satu E2E
preview terisolasi lulus; E2E tersebut memastikan geometri polos berubah dan
Point size berlaku konsisten pada point bulat serta glyph. Marker size kini
diuji terpisah pada titik pangkal leader annotation, sedangkan kepala panah
mengikuti Arrowhead size. Ekspor belum diuji ulang setelah perbaikan ini.

Pada 2026-12-07, latar kertas preview RenderedView ditetapkan putih tetap
(`#fff`) di Playground dan Flutter, terlepas dari tema sistem. Pemilik produk
telah memeriksa preview RenderedView dan hasil ekspor di Chrome, dan menyatakan
keduanya benar. Uji cetak aktual 100% tetap terbuka.

### 9.2 Ukuran cetak dan latar ekspor SVG (2026-12-07)

Pemilik produk menetapkan latar ekspor transparan. `ExportConfig` tanpa
`background` tidak menambahkan persegi latar; latar eksplisit tetap dapat
diberikan lewat konfigurasi. Aturan ini berlaku untuk ekspor scene dan sheet;
komponen title block sheet yang memang digambar sebagai isi tetap dipertahankan.

Ekspor Playground yang memakai `ExportConfig` kini meminta output fisik dari
`renderer-svg`. Atribut root `width`/`height` berisi ukuran frame final dan unit
fisik, termasuk `px` sebagai unit absolut SVG/CSS dan konversi scene `m` ke
`mm`. Flutter menulis unit `m` sebagai `mm`, menggunakan latar transparan
secara default, dan menerapkan `Arrowhead size` pada leader annotation.

Bukti lokal terbaru sebelum perubahan koreksi suffix fisik: suite Flutter
exporter `37/37` dan `flutter analyze` lulus; Renderer `51/51`, build Playground,
dan E2E ekspor RenderedView `1/1` lulus pada revisi sebelumnya. Sesudahnya,
suite Flutter exporter + render policy tertarget lulus gabungan `46/46` dan
`flutter analyze` bersih; TypeScript renderer lolos `tsc --noEmit`. Runtime
Vitest/Playwright renderer dan Playground tidak dapat dimulai karena binding
native Rolldown tidak tersedia/tidak dapat dimuat pada lingkungan ini. Pemilik
produk telah memeriksa hasil ekspor di Chrome dan menyatakan benar. Uji printer
fisik pada skala 100%, CI pascaperubahan, dan fixture-conformance penuh Flutter
↔ Renderer belum dilakukan. Opsi printer “fit to page” dapat mengubah ukuran;
gunakan “actual size”/100% untuk mempertahankan ukuran fisik.

Audit ukuran fallback RenderedView menemukan dua detail tambahan. Pertama,
empat ekspor manual pemilik produk memperlihatkan bahwa setting stroke `10 mm`
tidak menghasilkan garis mendekati 1 cm pada skala `1:4` maupun `1:1`. Akar
masalahnya adalah ekspor memakai `non-scaling-stroke`, sedangkan lebar dikirim
dalam unit scene. Ekspor kini menyatakan satuan fisik secara langsung: `2 mm` menjadi
`stroke-width="2mm"`, `10 mm` menjadi `stroke-width="10mm"`. Preview Playground memakai unit scene karena preview
mematikan `non-scaling-stroke`; misalnya `1 mm` menjadi `0.1` pada scene `cm`.
Tes memeriksa kedua kontrak itu dan kestabilan ekspor pada
skala `1:4` serta `1:1`.

Fallback Font size untuk objek `text` biasa sebelumnya berpotensi
diserialisasi sebagai unit koordinat, padahal kontrak `ExportConfig.style.fontSize`
adalah CSS px. Source kini menandai fallback itu sebagai CSS px dan
mengompensasi `scene.scale`; tes regresi sudah ditambahkan. Flutter exporter suite `37/37`, policy conformance `9/9`, dan
`flutter analyze` lulus setelah pemisahan preview/ekspor dan serialisasi satuan
fisik eksplisit. TypeScript Renderer lolos
`tsc --noEmit`, tetapi suite runtime 54 tes gagal mulai karena binding native
Rolldown tidak dapat dimuat di lingkungan eksekusi ini. E2E lintas-consumer,
CI setelah perubahan, dan uji cetak aktual 100% belum dilakukan.

Verifikasi manual pemilik produk pada 2026-12-07 menyatakan preview RenderedView
di zoom 100% dengan Stroke width `1 mm` kini tampil benar, dan hasil ekspor juga
tampak benar di Chrome. Serialisasi ekspor kemudian disederhanakan dari nilai
CSS px ekuivalen ke suffix fisik `mm`; ukuran fisik yang dihasilkan tetap sama.
Pemeriksaan visual browser dinyatakan lulus oleh pemilik produk; verifikasi hasil
cetak fisik pada ukuran actual size/100% tetap terbuka.

### Audit pembaruan lintas-repo (2026-12-07)

Sesudah pemeriksaan manual tersebut, renderer menambahkan serializer unit fisik
eksplisit (`mm`) untuk stroke ekspor dan mempertahankan unit scene pada preview;
Flutter menerapkan pembagian preview/export yang sama. Playground kini memakai
nama dokumen lokal aktif—termasuk nama setelah rename—sebagai stem nama file
SVG unduhan, bukan hanya slug contoh bawaan. Regression tests unit dan E2E
ditambahkan. Flutter tests tertarget terbaru lulus `46/46`, analyzer bersih,
dan renderer lolos typecheck. Tes runtime JS belum dapat berjalan karena native
Rolldown binding tidak tersedia/tidak dapat dimuat. Source pada branch terkait
belum memiliki CI terbaru saat audit ini dibuat; public npm masih `0.5.2`, jadi
`@relgeo/renderer-svg@0.5.3` harus dipublish owner setelah source tergabung dan
release preflight lulus. Consumer lockfile, public gate, deployment, dan
verifikasi cetak fisik 100% tetap merupakan tahap berikutnya.

Nama file unduhan SVG Playground kini diturunkan dari nama dokumen lokal aktif
(setelah rename), bukan hanya dari key contoh bawaan. Regresi unit dan E2E telah
ditambahkan; hasil runtime lokal E2E belum diperoleh karena binding Rolldown
gagal dimuat. Jalur ini perlu masuk CI child Playground setelah perubahan
dipush.

### 12.8 Audit Flutter dan CI kandidat terbaru (2026-12-07)

Audit ulang menemukan ekspektasi Flutter yang tertinggal dari model lama:
sejumlah widget test masih mengukur hidden-role global dan sinkronisasi profile,
meski display preferences kini tersimpan per mode. Tes tersebut kini memeriksa
`RenderRequest.preview.visibility` per mode. Tujuh golden shell/layout
diperbarui untuk UI yang sekarang. Full Flutter test suite lulus `387/387` dan
`flutter analyze` bersih.

Perbaikan tes/golden dipush pada Flutter `5defac8f51bb62d957912baf800090fd58962479`;
seluruh job PR [Flutter #4](https://github.com/relgeo/flutter/pull/4) dan workflow
dispatch [run #47753092734](https://github.com/relgeo/flutter/actions/runs/47753092734)
lulus di Linux, Windows, dan macOS. Playground E2E juga lulus pada CI child
[run #47754037535](https://github.com/relgeo/playground/actions/runs/47754037535).
Root candidate sebelumnya [#47750714559](https://github.com/relgeo/workspace/actions/runs/47750714559)
memakai pointer lama; baseline kemudian digenerasikan ulang dengan script resmi
dan strict check lokal lulus `89/89`. Fixture conformance lokal lulus `677/677`.
Root PR #447 kini memakai gitlink terbaru, tetapi CI root untuk kandidat baru
masih perlu lulus. Public gate menunggu publikasi manual
`@relgeo/renderer-svg@0.5.3` (npm masih `0.5.2`). Pemilik belum melakukan inspeksi
manual Flutter; penerimaan visual/export Playground tidak menggantikannya.
Uji cetak fisik 100% belum dilakukan.

### 12.9 Validasi ulang lintas-surface (2026-12-07)

Playground memperbarui assertion E2E agar menerima serialisasi ekspor stroke
fisik `mm` dari Renderer 0.5.3 sekaligus tetap menerima output registry 0.5.2
yang masih unitless. Commit Playground
`45e3a7576880b54382a8daedd9288bb002cf6db2` lulus child CI
[#47757231876](https://github.com/relgeo/playground/actions/runs/47757231876),
termasuk suite 33 E2E. Root workspace local Integration gate kemudian lulus
`38/38`; di dalamnya build provenance dan Pages artifact menggunakan revision
Playground yang sama, dan shared fixture suite lulus `677/677`. Strict baseline
`87/87`, release audit `106/106`, compatibility `301/301`, dan release record
`0.5.4` `20/20` juga lulus. Cross-surface reconciliation lulus `24/24`, baseline
sync `101/101`, dependency graph `286/286`, dan evidence ledger memiliki 246
record valid. Ini menggantikan catatan di atas bahwa E2E terbaru belum tersedia
karena binding Rolldown.

Root provider candidate terbaru [#47760675287](https://github.com/relgeo/workspace/actions/runs/47760675287)
menggunakan pointer dan fixture terbaru: `verify` serta Flutter Linux/macOS/Windows
lulus. `public` masih gagal karena npm belum menyajikan
`@relgeo/renderer-svg@0.5.3`; Pages belum dijalankan. Source PR Renderer #3,
Flutter #4, dan Playground #8 masih terbuka; child CI masing-masing lulus.
Preview dan ekspor Playground telah diterima pemilik secara visual, tetapi
pemilik belum melakukan inspeksi visual Flutter. Tidak ada bukti cetak kertas
actual size/100%.

## 10. Hubungan dengan Rencana 15

Rencana 17 menghasilkan perubahan kapabilitas nyata yang dapat memberi bukti
untuk workflow automation lintas repo. Otomasi Rencana 15 digunakan untuk
mengirim, memeriksa, dan mempromosikan perubahan sesuai dependency graph serta
aturan accepted gate. Ia tidak menentukan semantik mode tampilan atau
menggantikan keputusan produk dalam kebijakan ini.

### 10.1 Renderer terbit dan gate publik pascapublish (2026-12-07)

Renderer PR #3 telah digabung dan owner menerbitkan
`@relgeo/renderer-svg@0.5.3` dengan npm 2FA. Registry memverifikasi versi,
`gitHead` yang cocok dengan source `7f477dc9fd688b05ae0dbb5f79493d64afb802a9`,
dan tarball integrity; detail tercatat di release record
[`0.5.4.json`](../releases/0.5.4.json). Owner melaporkan public Integration
pascapublish lulus `53/53`, termasuk pemeriksaan provenance Pages dan tiga
Playground assets. Root provider run [#47770743530](https://github.com/relgeo/workspace/actions/runs/47770743530)
setelah publish juga lulus `verify`, `public`, Flutter conformance, dan build
Flutter di tiga platform. Pages refresh dilewati pada PR dan masih menunggu
root PR #447 diterima. Consumer refresh, Pages deployment, inspeksi visual
Flutter, dan print aktual 100% masih belum dikonfirmasi.
