# Rencana 18 — Perilaku Komponen pada Objek Target

**Status:** rencana fitur; kebutuhan umum sudah dikonfirmasi, model DSL, semantics, dan scope implementasi masih perlu dirancang. Belum ada implementasi fitur target-aware yang diaudit.

**Tanggal:** 2026-12-13
**Pemilik keputusan produk:** Agus Made
**Owner koordinasi:** `relgeo/workspace`
**Terkait:** [Rencana 02 — Contract Versioning](./02-contract-versioning.md), [Rencana 04 — Shared Conformance Fixtures](./04-shared-conformance-fixtures.md), [Rencana 07 — Flutter Capability Promotion dan SVG Parity](./07-flutter-capability-promotion-and-svg-parity.md), [Rencana 12 — Flutter Workbench Capability Baseline](./12-flutter-workbench-capability-baseline.md), [Rencana 15 — End-to-End Workflow Automation](./15-end-to-end-workflow-automation.md)

## 1. Maksud rencana

Rencana ini membahas kemampuan komponen untuk menyumbang **perilaku terhadap
objek lain yang ditargetkan**, bukan hanya menghasilkan geometri untuk
ditampilkan atau menerima placement. “Pintu memotong dinding” adalah satu
contoh untuk menjelaskan kebutuhan, bukan batas domain atau satu-satunya
perilaku yang ingin didukung.

Target akhirnya adalah model komponen yang memungkinkan suatu instance:

- tetap memiliki geometri/presentasi komponennya sendiri;
- menyatakan hubungan dengan satu atau lebih objek target;
- memberi efek geometri atau perilaku yang dideklarasikan pada target itu;
- tetap parametrik dan diperbarui ketika input, placement, atau target berubah;
- menghasilkan scene yang deterministik dan dapat digunakan konsisten oleh
  resolver, renderer, editor, dan exporter.

Contoh pintu harus dapat digambarkan sebagai satu komponen yang punya tampilan
pintu dan efek bukaan pada dinding yang dipilih. Pengguna tidak seharusnya harus
menduplikasi geometri bukaan dan merakit Boolean terpisah secara manual hanya
agar relasi itu bekerja. Bentuk sintaks dan apakah hasil dimodelkan sebagai
geometri turunan, operasi, atau mekanisme lain belum diputuskan.

Kasus pembanding non-arsitektur adalah klem yang dipasang pada plat dan
memerlukan satu atau lebih lubang pemasangan pada plat. Ini membantu memastikan
model tidak hanya cocok untuk dinding dan bukaan memanjang, tetapi juga untuk
komponen mekanis yang efeknya berupa lubang lokal pada target lembaran.

### Tujuan produk

Tujuan yang lebih luas adalah membuat RelGeo nyaman dipakai untuk menggambar
denah, gambar teknik, dan gambar parametrik lain tanpa membuat alur umum terasa
menakutkan. Untuk hubungan komponen-target, pengguna seharusnya dapat
menyatakan maksud bidangnya—misalnya menempatkan pintu pada dinding dan
mendapatkan bukaan yang sesuai—tanpa harus lebih dulu merakit geometri pemotong,
operasi Boolean, dependency, serta geometri presentasi secara manual dan
berulang.

Model internal tetap boleh kuat dan eksplisit bagi pengguna tingkat lanjut.
Namun, alur umum harus mudah ditemukan, dipahami, dan diperbaiki. Keberhasilan
fitur karena itu mencakup kebenaran geometri sekaligus pengurangan pekerjaan
mekanis dan jumlah konsep internal yang perlu dipahami pengguna untuk
menyelesaikan tugas umum.

## 2. Konfirmasi kebutuhan dan batas istilah

### Yang telah dikonfirmasi

- Komponen yang dibahas boleh memiliki perilaku yang memengaruhi objek target,
  selain menggambar geometri dan mendukung placement.
- Efek harus terhubung ke target tertentu; contoh pintu yang ditempatkan pada
  dinding memperlihatkan hubungan tersebut.
- Contoh tambahan yang diajukan adalah klem pada plat yang memerlukan lubang
  pemasangan pada plat; ini menjadi kasus pembanding untuk domain mekanis.
- Batas jenis efek awal mencakup operasi Boolean `subtract` dan `union` pada
  object target. Jenis efek lain berada di luar batas awal.
- Model fitur harus umum. Ia tidak boleh dinamai atau dirancang sebagai fitur
  pintu saja.

### Yang belum diputuskan

- Daftar tipe efek yang menjadi scope awal.
- Apakah komponen mendeklarasikan efeknya pada definisi, pada instance, atau
  keduanya.
- Cara menyatakan target, anchor/kontak, dan ruang koordinat efek.
- Cara hasil efek bergabung dengan geometry target tanpa menghilangkan identity,
  metadata, referensi, dan kemampuan mengedit source.
- Aturan komposisi ketika banyak komponen memengaruhi target yang sama.

## 3. Audit kontrak dan implementasi sekarang

Audit baca source/spec untuk menyusun baseline awal:

1. Spec Component mendefinisikan komponen sebagai geometri reusable dengan
   `parameters`, `derived`, object internal, instance, dan `exports`. Komponen
   yang memiliki `exports` membatasi akses luar ke API yang dibuka.
2. Boolean `subtract` menerima `base` dan `tools` ClosedShape, lalu menghasilkan
   object geometri boolean baru. Kontrak saat ini tidak menyatakan bahwa operasi
   tersebut otomatis terhubung ke component instance atau memutasi `base`.
3. Contoh arsitektur memakai komponen `door` dan menempatkannya pada dinding.
   Contoh itu menggambar frame, daun, dan swing arc; geometri `exterior_walls`
   tetap persegi panjang tanpa bukaan.
4. Capability catalog sudah mencatat Boolean cutout dan composition/component
   sebagai kapabilitas terpisah. Ini belum menyatakan relasi target-aware di
   antara keduanya.
5. Plan 04 dan Plan 07 membahas fixture serta boundary/promotion operasi Boolean.
   Keduanya bukan rencana interaksi komponen dengan target.
6. Plan 12 menyebut component target bukan scope implisit untuk pemilihan
   sheet/view di Flutter. Itu batas UI workbench tersebut, bukan kontrak
   geometri target-aware.
7. Arsip brainstorming lokal 2026-05-26 membahas masalah yang sangat dekat dan
   memberi dua proposal yang dirinci di bawah. Proposal tersebut adalah bahan
   desain historis, bukan sintaks atau keputusan yang telah diterima.

Referensi baseline:

- [Spec 15 — Composition Objects](../../spec/id/geometry/15-composition-objects.md)
- [Spec 16 — Boolean dan collections](../../spec/id/geometry/16-collection-objects.md#164-boolean)
- [Contoh denah arsitektur](../../playground/src/assets/examples/architecture/v05_architectural_plan.yaml)
- [Capability catalog geometry](../capability-map/geometry/expected-capability-catalog.md#-boolean-operations-dan-closed-shape-results)
- [Plan 04 — Shared Conformance Fixtures](./04-shared-conformance-fixtures.md)
- [Plan 07 — Flutter Capability Promotion dan SVG Parity](./07-flutter-capability-promotion-and-svg-parity.md)
- [Plan 12 — Flutter Workbench Capability Baseline](./12-flutter-workbench-capability-baseline.md)

Dokumen historis pendukung yang ditemukan di luar workspace ini:
`/Users/agusmade/projects/relgeo/docs/archive/brainstorming/2026-05-26-smart-cutout-components.md`.
Isinya perlu dipakai sebagai bahan audit alternatif, bukan dianggap sebagai
kontrak aktif atau keputusan v0.6.

### Proposal historis yang berguna untuk mematangkan desain

Brainstorming tersebut memuat contoh bentuk DSL awal. Contoh berikut
dipertahankan sebagai bahan diskusi saja; nama field, struktur, dan semantics
belum divalidasi terhadap grammar maupun resolver RelGeo saat ini.

**A. Export cutout dari komponen dan turunkan geometri render host**

```yaml
exports:
  cutout: hole_shape

# pada instance, proposal mencontohkan relasi placement seperti:
on:
  path: wall_1
```

Gagasan intinya: komponen pintu mengekspor shape pemotong; placement dan
perhitungan relasional tetap mengacu pada dinding sumber yang belum dipotong;
sesudah resolve, tahap pemrosesan menerapkan cutout ke geometri host untuk
hasil visual/export sambil tetap memasukkan presentasi pintu. Brainstorming
juga menyebut kemungkinan flag instance seperti `apply_cutout`, tetapi belum
menentukan tempat, default, atau semantics flag tersebut.

Hal yang layak dipertahankan untuk kajian: pisahkan geometri sumber yang
menjaga referensi/placement dari geometri hasil turunan yang dipakai untuk
ditampilkan atau diekspor; jangan sampai cutout merusak parameter relasional
dinding; satu instance tetap dapat menyumbang presentasi dan efek target.

Pertanyaan yang masih harus dijawab: apakah operasi pasca-resolve dapat masuk
dependency graph secara deterministik; bagaimana hasil turunan mempertahankan
identity, metadata, measurement, editability, dan referensi; bagaimana target,
transform, banyak cutout, serta kegagalan operasi direpresentasikan. Proposal
ini juga perlu diuji terhadap consumer selain SVG/DXF yang disebut dalam arsip.

**B. Host semantik yang memiliki daftar bukaan**

```yaml
objects:
  my_wall:
    type: wall
    path: ...
    openings:
      - component: door_1
        at: t * 0.3
      - component: window_1
        at: t * 0.7
```

Gagasan intinya: host dinding mengetahui bukaan yang dimilikinya, termasuk
komponen dan lokasi sepanjang baseline; resolver host menghasilkan ruas dinding
yang terputus di lokasi bukaan. Brainstorming mengaitkannya dengan konsep
`holes` pada ClosedShape.

Hal yang layak dipertahankan untuk kajian: relasi host-bukaan terlihat langsung
dan mudah dipahami dalam konteks denah; pengelolaan beberapa bukaan dan
baseline dinding berada pada satu tempat; contoh ini dapat menjadi alur UX
yang konkret untuk menguji tujuan produk Rencana 18.

Batas/pertanyaan: `type: wall` memperkenalkan primitive atau vocabulary domain
khusus, sementara kebutuhan Rencana 18 lebih luas daripada arsitektur. Perlu
diputuskan apakah ini hanya sugar/domain API di atas semantics target-effect
umum, atau model inti tersendiri; bagaimana komponen pintu ditempatkan dan
ditampilkan; serta apakah relasi dapat dinyatakan dari sisi host, instance,
atau keduanya.

Brainstorming menilai kedua pendekatan berpotensi hidup berdampingan karena
melayani kebutuhan berbeda. Rencana ini belum mengadopsi kesimpulan tersebut:
Tahap 0 harus membandingkan apakah keduanya dapat berbagi model normatif,
apakah salah satunya cukup sebagai demonstrator, dan apakah salah satunya
sebaiknya tetap sebagai kemungkinan API tingkat tinggi di kemudian hari.

Audit ini bukan bukti bahwa bentuk komponen tertentu sebagai operand Boolean
sudah didukung end-to-end. Reference scope, validasi tipe, transform instance,
dependency order, dan representasi target perlu diuji sebagai satu alur ketika
fitur dirancang.

## 4. Konsep yang perlu dibedakan

Implementasi dan spec harus membedakan hal-hal berikut secara eksplisit:

| Konsep | Makna yang perlu dipertahankan |
| --- | --- |
| Definisi komponen | Template reusable, parameter, object internal, dan kontrak public-nya. |
| Instance komponen | Pemakaian definisi dengan parameter serta identity unik. |
| Placement/attachment | Cara menentukan posisi atau orientasi instance terhadap scene/anchor target. Placement sendiri tidak berarti target berubah. |
| Target | Object yang menerima efek dari instance. Target bukan sekadar geometri yang dipakai untuk menghitung posisi. |
| Effect | Perilaku deklaratif yang mengubah hasil geometri/presentasi/relasi target sesuai tipe effect yang disetujui. |
| Source geometry | Geometri asal target dan geometri pembentuk effect; perlu ada aturan jelas apakah disimpan tetap dan hasilnya diturunkan. |
| Resolved result | Scene deterministik yang dikonsumsi renderer, editor, measurement, serta exporter. |

Nama seperti `effect`, `host`, `target`, atau bentuk field lain di tabel ini
hanya istilah pembahasan. Rencana ini belum menetapkan sintaks DSL.

### Diagram alur konsep

```mermaid
flowchart LR
  D[Definisi komponen] --> I[Instance + parameter]
  I --> P[Placement / hubungan spasial]
  I --> E[Effect yang dideklarasikan]
  T[Objek target] --> E
  E --> R[Hasil target turunan]
  T --> R
  I --> V[Geometri dan presentasi komponen]
  R --> S[Resolved scene]
  V --> S
  S --> C[Preview, measurement, export]
```

Diagram ini menunjukkan konsep yang harus diselidiki; ia bukan keputusan bahwa
hasil mesti diimplementasikan dengan bentuk node atau tahapan internal itu.

## 5. Tujuan

1. Komponen dapat mengungkapkan perilaku target-aware dengan relasi eksplisit,
   dapat divalidasi, dan dapat ditelusuri.
2. Alur nyata membuktikan komponen dapat menerapkan `subtract` dan `union`
   pada target ClosedShape sambil tetap menampilkan geometri/presentasinya
   sendiri.
3. Geometri, operasi, dan relasi tetap parametrik; perubahan parameter,
   target, atau placement menghitung ulang hasil secara benar.
4. Resolver menolak referensi, tipe target, operasi, atau dependency cycle yang
   tidak valid dengan error yang menunjuk ke lokasi DSL.
5. Hasil tidak ambigu bila beberapa komponen memengaruhi satu target.
6. Dampak geometri dapat dikonsumsi measurement, semantic projection,
   Playground, Flutter, renderer, dan exporter sesuai capability tiap surface.
7. Perubahan mempertahankan kompatibilitas dokumen lama dan memiliki jalur
   versioning/migration yang tercatat.
8. Alur umum untuk denah dan gambar teknik dapat ditemukan dan dipahami tanpa
   pengguna harus merakit geometri tingkat rendah berulang kali; diagnostics
   menjelaskan relasi domain, target, dan tindakan perbaikan dengan jelas.

## 6. Cakupan rencana

### Termasuk dalam perencanaan

- Memilih batas semantics umum untuk component-to-target behavior.
- Memetakan interaksi dengan parameter, derived values, component scope,
  `exports`, references, placement, transforms, groups, collections, dan
  Boolean.
- Menentukan model target/effect/result serta dependency graph yang
  deterministik.
- Mendefinisikan tipe target/effect awal dan error contract.
- Menyiapkan perubahan spec, core resolver/validator, geometry operations,
  fixtures, consumer, editor, renderer/export, dokumentasi, versioning, serta
  bukti lintas-platform.

### Batas awal yang disarankan untuk dievaluasi

- Mulai dari geometri 2D dan ClosedShape karena Boolean aktif saat ini dibatasi
  pada ClosedShape 2D.
- Batasi efek target awal pada Boolean `subtract` dan `union`; transform,
  fillet, drill parameterik, atau perubahan target lain tidak otomatis termasuk.
- Demonstrasikan `subtract` dengan pintu pada dinding atau lubang pada plat,
  serta `union` dengan geometri yang perlu menjadi satu outline tersambung,
  misalnya sambungan pipa dengan sistem burner. Kasus union harus memakai
  geometri area yang sesuai dengan batas ClosedShape; sekadar garis yang
  bertemu belum tentu membentuk union area yang bermakna.
- Pastikan komponen tetap menyumbang geometri/presentasinya sendiri di samping
  hasil Boolean target, dengan aturan yang mencegah penggambaran ganda atau
  kehilangan bagian visual yang memang dimaksudkan.
- Pertahankan source target sebagai data yang dapat ditelusuri; nilai apakah
  hasil effect merupakan geometri turunan atau bentuk lain pada tahap keputusan.
- Hindari menjadikan contoh denah rumah sebagai satu-satunya vocabulary domain.

Ini batas perencanaan untuk dievaluasi, bukan keputusan scope final. Jangan
memperluas ke 3D solid modeling, BIM semantics, material/manufacturing behavior,
atau constraint solver penuh tanpa keputusan scope terpisah.

## 7. Daftar keputusan untuk mematangkan rencana

Implementor harus menemukan jawabannya di rencana/decision record sebelum
menulis kontrak normatif. Agen dapat membuat rekomendasi berbasis audit, tetapi
keputusan produk di bawah perlu dibakukan sebagai requirement yang jelas.

| ID | Pertanyaan keputusan | Bahan yang perlu dikaji | Status |
| --- | --- | --- | --- |
| D1 | Bagaimana mendefinisikan “behavior” component agar scope awal terbatas pada Boolean `subtract` dan `union`, tetapi tidak mengunci kemungkinan relasi/effect lanjutan? | Use case denah dan mekanis; boundary renderer/core. | Scope awal dikonfirmasi; kontrak umum terbuka |
| D2 | Bagaimana `subtract` dan `union` dinyatakan dan dikomposisikan untuk satu atau beberapa target serta object operand? Apakah semantics-nya mengikuti operasi Boolean yang ada atau memerlukan batas tambahan? | Boolean operands, ClosedShape, door/wall, clamp/plate, connected pipe outline. | Terbuka |
| D3 | Target ditentukan pada definisi component, pada setiap instance, atau dapat diwariskan/dioverride? Bagaimana satu component bekerja pada banyak target? | Reuse dan parameter contract. | Terbuka |
| D4 | Apakah placement dan target attachment satu konsep atau dua relasi terpisah? Apakah peletakan pada anchor memosisikan cutter otomatis? | Placement spec, anchors, coordinate frames. | Terbuka |
| D5 | Effect memakai object internal komponen, effect geometry khusus, atau keduanya? Bagaimana `exports` membuka shape sebagai operand tanpa mengekspos seluruh internals? | Component scope dan exported APIs. | Terbuka |
| D6 | Bagaimana target dipertahankan: source geometry relasional dengan render geometry turunan (seperti post-processing cutout), host-owned openings, object dengan geometry hasil, atau model lain? | Brainstorming 2026-05-26; identity, references, editor UX, compatibility. | Terbuka |
| D7 | Bagaimana transforms component/child diterapkan terhadap target, terutama transform instance yang saat ini berada pada wrapper component? | Resolver output tree dan boolean operand coordinates. | Terbuka |
| D8 | Bagaimana beberapa effects pada target yang sama diurutkan/digabung? Apakah order tidak bermakna, dependency-driven, atau dinyatakan eksplisit? | Graph semantics, deterministic resolution, failure cases. | Terbuka |
| D9 | Target apa yang boleh menerima effect dan bagaimana kontur terbuka, tertutup, sudah berlubang, multipart, atau invalid ditangani? | ClosedShape boundary, topology and errors. | Terbuka |
| D10 | Bagaimana efek gagal dilaporkan dan apakah satu kegagalan membatalkan seluruh dokumen atau hanya hasil target terkait? | Existing resolver error model dan editor diagnostics. | Terbuka |
| D11 | Style/metadata/role/visibility apa yang diwarisi oleh target hasil dan bagian geometri komponen? | Metadata resolution dan display policy Decision 12. | Terbuka |
| D12 | Bagaimana update parameter/target/placement menjaga ID, annotation references, dimensions, component exports, dan undo/editability? | Identity dan editor behavior. | Terbuka |
| D13 | Surface dan parity apa yang required pada rilis pertama: spec/core, TS renderer/CLI, Playground, Flutter, dan exporter? | Dependency graph dan repository owners. | Terbuka |
| D14 | Kontrak DSL/schema version apa yang diperlukan, dan apakah fitur dapat masuk compatibility line aktif? | Plan 02 dan compatibility matrix. | Terbuka |

## 8. Urutan kerja setelah keputusan dibakukan

Tahapan berikut adalah kerangka eksekusi. Setiap tahap dapat dipecah agent
menjadi task kecil dengan artefak serta gate yang jelas.

### Tahap 0 — Use case dan audit dependency

- [ ] Susun user journeys umum selain contoh pintu, termasuk klem dengan lubang
  pemasangan pada plat, lalu pilih demonstrator minimum yang paling banyak
  menguji semantics dan memastikan model tidak terikat pada `wall/openings`.
- [ ] Rekonsiliasikan alternatif historis post-processing cutout dan
  smart-host/openings dengan kebutuhan saat ini; petakan manfaat, batas,
  dependency/identity implications, serta kemungkinan hubungan keduanya.
  Tandai apa yang masih relevan, tidak dipilih, atau ditunda sebelum
  mengusulkan arsitektur baru.
- [ ] Audit source contracts: component scope, exports, resolved child tree,
  transforms, dependency sorting, ClosedShape, Boolean, references/anchors,
  measurement, semantic projection, editor inspector, render/export.
- [ ] Catat batas bukti saat ini dan pemilik source of truth tiap lapisan.

### Tahap 1 — Keputusan produk dan semantics

- [ ] Tutup D1–D14 atau tandai secara eksplisit mana yang tidak diperlukan pada
  demonstrator dan ditunda.
- [ ] Tetapkan invariants: deterministic order, source/result identity,
  transform spaces, error behavior, visibility/style, and compatibility.
- [ ] Perbarui rencana ini atau buat Decision record dengan daftar keputusan
  yang diterima, alasan, alternatives rejected, serta deferred items.
- [ ] Jangan menganggap contoh pintu menyetujui sintaks atau data model tertentu.

### Tahap 2 — Spec dan compatibility gate

- [ ] Rancang DSL/schema untuk relasi target dan effect setelah semantics
  dibakukan.
- [ ] Amend spec geometry/composition dan reference/operation rules; tambahkan
  contoh umum dan contoh pintu/dinding.
- [ ] Tetapkan kompatibilitas dokumen lama, version gating, validation dan error
  codes sebelum implementasi lintas-consumer.

### Tahap 3 — Resolver dan geometry engine

- [ ] Bangun dependency graph yang mencakup target serta effect tanpa siklus
  tersembunyi.
- [ ] Resolve component-local geometry, instance parameters, placement and
  transforms into the declared effect coordinate space.
- [ ] Terapkan effect ke derived target/result sesuai semantics yang disetujui.
- [ ] Tambahkan errors untuk target tidak ditemukan/tidak didukung, shape tidak
  tertutup, hasil kosong/multipart, topology invalid, dan dependency cycle.

### Tahap 4 — Conformance, consumer, dan editor

- [ ] Tambahkan shared fixtures untuk satu component effect, target unchanged
  atau derived sesuai keputusan, beberapa component pada target sama, parameter
  refresh, transform, and invalid cases.
- [ ] Konformansikan core dan CLI/TypeScript consumer; integrasikan semantic
  scene/result ke SVG Renderer dan Exporter.
- [ ] Integrasikan Playground dan Flutter dengan inspeksi relasi target/effect,
  pemilihan target, diagnostics, dan cara membedakan source dari result.
- [ ] Tinjau alur authoring untuk pengguna denah/gambar teknik: contoh,
  penyelesaian tugas, inspector, visualisasi relasi, dan pesan error harus
  menjelaskan maksud serta status hubungan tanpa mewajibkan pemahaman awal
  tentang Boolean atau dependency graph.
- [ ] Pertahankan hasil yang setara di semua surface tanpa mensyaratkan raw SVG
  equality jika kontrak parity hanya semantic.

### Tahap 5 — Bukti, release, dan dokumentasi

- [ ] Jalankan gate sesuai dependency graph dan catat repo/commit/CI/artifact
  yang benar-benar menjadi bukti.
- [ ] Verifikasi fixture dan tampilan demonstrator end-to-end pada Playground
  dan Flutter; verifikasi hasil ekspor secara terpisah.
- [ ] Update capability catalog, examples, reference docs, README/release notes,
  migration, dan compatibility matrix.
- [ ] Rilis hanya setelah spec, core, renderer/exporter, serta surface yang
  dinyatakan supported lulus gate dan versioning disetujui proses repo.

## 9. Kriteria penerimaan fitur

- [ ] Ada sintaks/kontrak normatif yang membuat instance component menyatakan
  target dan effect dengan semantics terdefinisi.
- [ ] Contoh pintu menunjukkan geometri pintu sekaligus opening pada target
  dinding tanpa operasi cutout terpisah yang harus dirakit pengguna.
- [ ] Contoh mekanis menunjukkan `subtract` untuk lubang klem pada plat serta
  `union` untuk geometri komponen yang perlu menjadi outline area tersambung;
  masing-masing mempertahankan gambar komponen yang memang diperlukan.
- [ ] Kontrak membatasi effect awal pada `subtract` dan `union` target-aware;
  jenis effect lain tidak tersirat sebagai didukung.
- [ ] Kontrak mencakup perilaku komponen target-aware non-pintu atau menjelaskan
  extensibility boundary yang sengaja disimpan.
- [ ] Mengubah parameter, posisi/orientasi, atau target menghasilkan update
  deterministic dan mempertahankan hubungan serta identity sesuai keputusan.
- [ ] Dua atau lebih effects pada target yang sama memberi hasil deterministic
  atau diagnostic eksplisit sesuai policy.
- [ ] Target yang tidak valid, effect yang gagal, dan cycles menghasilkan error
  yang actionable; tidak ada fallback visual diam-diam yang menyembunyikan
  kegagalan geometri.
- [ ] Source geometry, result geometry, metadata/style/visibility, measurement,
  dan reference behavior jelas serta tercermin di DSL/spec.
- [ ] Core/CLI, renderer/export, Playground, dan Flutter memenuhi scope parity
  yang ditetapkan; gap tidak disamarkan.
- [ ] Fixture positif, negatif, perubahan parameter, transform, multi-effect,
  serta regression dokumen lama lulus pada setiap surface yang dinyatakan
  supported.
- [ ] Dokumentasi menjelaskan kemampuan ini secara umum; pintu hanya menjadi
  salah satu contoh.

## 10. Batas dan risiko yang harus ditangani

- Jangan menyamakan penempatan komponen dengan efek pada target. Komponen dapat
  ditempatkan tanpa mengubah target, dan effect target harus eksplisit.
- Jangan mengubah source geometry diam-diam atau kehilangan original object
  identity tanpa keputusan yang tercatat.
- Hindari dependency cycles antara target dan effect, termasuk dependency yang
  melewati component internals, anchors, derived values, atau Boolean objects.
- Transform instance dan child harus memiliki satu coordinate-space contract;
  jangan biarkan gambar pintu tertransformasi sementara cutter-nya tertinggal.
- Jangan memperluas Boolean 2D aktif menjadi janji 3D atau topology yang belum
  didukung engine.
- Render preview yang tampak benar tidak membuktikan bahwa resolved geometry,
  measurements, atau exported result benar.
- Jangan jadikan Flutter atau Playground satu-satunya pemilik semantics;
  normative behavior berada pada spec/core contract.

## 11. Kaitan dengan Rencana 15

Rencana 18 dapat menghasilkan perubahan lintas-repo yang menjadi stimulus dan
bukti untuk otomasi Rencana 15. Rencana 15 mengatur alur perubahan, sync,
checks, serta evidence; ia tidak menentukan semantics component behavior dan
bukan prasyarat untuk menyusun atau mengimplementasikan keputusan produk ini.

## 12. Riwayat perubahan

| Tanggal | Perubahan |
| --- | --- |
| 2026-12-13 | Rencana awal dibuat setelah audit: Boolean subtract dan component/placement sudah tersedia terpisah; interaksi component-to-target yang deklaratif belum ditemukan dalam spec, contoh, atau rencana fitur. |
| 2026-12-13 | Scope awal diperjelas menjadi efek Boolean target-aware `subtract` dan `union`, dengan use case denah dan mekanis; semantics serta sintaksnya tetap perlu dirancang. |
