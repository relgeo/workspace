# Rencana 18 — Perilaku Komponen pada Objek Target

**Status:** implementasi lokal tersedia untuk DSL v0.5, resolver TypeScript dan Dart, editor, serta ekspor SVG. Bukti dan pekerjaan yang tersisa tercatat di bagian 13.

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
agar relasi itu bekerja. Arah sintaks dicatat pada bagian 4. Bentuk hasil
geometri dan kontrak referensinya masih perlu dibakukan.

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

### Arah desain yang disepakati

- Efek dideklarasikan dalam definisi komponen melalui `effects`. Setiap efek
  menyebut `operation`, `target`, dan `tools`. Operasi awal adalah
  `subtract` dan `union` sesuai batas Boolean 2D.
- Target diberikan melalui parameter bernama bebas. `host` dalam contoh
  hanyalah nama parameter biasa, tanpa arti khusus dalam DSL. Instance
  mengikat referensi objek melalui `params`.
- Arah tipe referensi objek adalah `objectRef`. Referensi diteruskan sebagai
  referensi objek RelGeo. Operasi Boolean memeriksa kelayakan geometri
  operand sesuai kontrak ClosedShape yang sudah berlaku.
- `place` menentukan posisi komponen. Pengikatan target melalui `params`
  terpisah dari penempatan. Alat efek adalah geometri komponen yang mengikuti
transformasi instance.
- Penamaan tipe parameter kanonis menggunakan lower camelCase. `pathRef`
  adalah nama kanonis untuk tipe lintasan yang sebelumnya bernama
  `path-ref`. Ejaan lama tetap diterima sebagai alias kompatibilitas.
  `objectRef` tersedia sebagai amendemen DSL v0.5.
- **Sumber dan hasil.** Geometri sumber target tetap utuh untuk anchor
  placement. Efek menghasilkan geometri turunan. Pengukuran geometri seperti
  `area(plate)` membaca hasil, dan ekspor menampilkan hasil. Identity target
  tetap stabil.
- **Urutan efek.** Untuk target yang sama, gabungkan semua `union` dahulu,
  lalu terapkan semua `subtract`. Urutan penulisan YAML tidak menentukan hasil.
- **Banyak target.** Array atau collection referensi diproses per target secara
  independen. Referensi target duplikat ditolak dengan diagnostic yang jelas.
  Binding menerima array referensi atau identity collection berisi referensi.
- Fitur ditambahkan pada DSL v0.5 melalui amendemen kontrak aktif. Dokumen
  v0.5 yang sudah valid harus tetap kompatibel.

### Batas implementasi dan pengembangan berikutnya

- Parameter target tanpa default wajib diikat. Operasi Boolean memvalidasi
  kelayakan geometri referensi.
- Hasil mengikuti kontrak Boolean multi. Metadata dan visibility mengikuti
  target, sedangkan geometri component mempertahankan pengaturannya sendiri.
- Transformasi component bertingkat diterapkan sekali. Bounds placement untuk
  component berefek mencakup geometri internal yang tersembunyi.
- Pengembangan inspector dan bukti CI lintas-repo dapat dilanjutkan setelah
  verifikasi lokal. Status aktual dicatat pada bagian 13.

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

Brainstorming menilai kedua pendekatan berpotensi hidup berdampingan.
Arah desain bagian 4 memakai efek dalam komponen dengan parameter referensi.
API host semantik seperti `wall/openings` dapat dikaji kelak dan tidak menjadi
bagian wajib implementasi ini.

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
| Source geometry | Geometri asal target yang tetap menjadi acuan anchor dan placement. |
| Resolved result | Scene deterministik yang dikonsumsi renderer, editor, measurement, serta exporter. |

Nama `host` bebas dipilih oleh pembuat komponen. `target` pada efek
merujuk nama parameter itu. Sintaks berikut telah dimasukkan ke spec v0.5;
contoh yang dapat dijalankan tersedia di `fixtures/component-target-effects/`.

### 4.1 Contoh klem pada plat

```yaml
version: 0.5

scene:
  unit: mm
  autoSize: true
  padding: 5

components:
  clamp:
    parameters:
      holeDiameter:
        type: length
        default: 8mm
      host:
        type: objectRef

    objects:
      body:
        type: rect
        size: [holeDiameter + 10mm, holeDiameter + 10mm]
        place: { center: [0mm, 0mm] }
        meta: { fill: "none", stroke: "#334155" }

      holeObject:
        type: circle
        center: body.center
        radius: holeDiameter / 2

    effects:
      mountingHoles:
        operation: subtract
        target: host
        tools: [holeObject]

objects:
  plate:
    type: rect
    size: [120mm, 70mm]
    place: { topLeft: [0mm, 0mm] }
    meta: { fill: "none", stroke: "#64748b" }

  clamp1:
    type: component
    use: clamp
    params:
      holeDiameter: 8mm
      host: plate
    place: { center: plate.center }
```

Pada contoh ini `holeObject` menjadi alat pemotong plat. `body` digambar
sebagai outline. Jika badan klem sendiri harus memiliki lubang geometris,
definisi badan perlu menyatakannya sesuai kontrak `holes` atau operasi
geometri yang berlaku. Efek target tidak otomatis melubangi badan komponen.

`host: plate` mengikat target. `place.center` menempatkan komponen pada
pusat plat. Perubahan diameter atau posisi klem harus menghitung ulang
geometri alat dan hasil target. Penempatan pada suatu objek tanpa binding
target tidak menimbulkan efek.

Untuk `union`, bentuk efek mengikuti pola yang sama. Misalnya, di dalam
definisi komponen yang memiliki objek internal `reinforcementShape`

```yaml
effects:
  reinforcement:
    operation: union
    target: host
    tools: [reinforcementShape]
```

Geometri target dan alat harus memenuhi batas ClosedShape untuk Boolean.
Nama efek seperti `mountingHoles` dan `reinforcement` dipilih oleh pembuat
komponen. Satu komponen dapat mendeklarasikan beberapa efek bernama.

### 4.2 Tipe referensi dan validasi

| Kebutuhan | Arah sintaks | Status |
| --- | --- | --- |
| Satu referensi objek | `type: objectRef` | Diterapkan. |
| Array referensi | `type: array`, nilai berupa daftar referensi | Diterapkan; setiap referensi diproses independen. |
| Collection referensi | `type: collection`, identity collection dengan `children` | Diterapkan; tiap objek anggota menerima efek. |

`object` yang sudah ada tetap bermakna data terstruktur. `objectRef`
menyatakan referensi objek RelGeo. Tipe referensi tidak otomatis menjamin
semua objek sah untuk setiap operasi. `subtract` dan `union` memvalidasi
ClosedShape serta batas Boolean yang berlaku pada target dan alat.
Untuk target jamak, setiap target menerima efek secara independen.
Referensi duplikat ditolak. Collection menunjuk object anggota, sedangkan hasil
multipart mengikuti kontrak Boolean `multi`.

### 4.3 Hasil dan dependensi

Geometri sumber target dipertahankan untuk referensi anchor dan placement.
Efek menghasilkan geometri turunan dengan identity target yang stabil.
`plate.center` membaca sumber. `area(plate)` membaca hasil geometri. Diagram
berikut menggambarkan dependensi yang disepakati dan tidak menentukan
representasi internal.

```mermaid
flowchart LR
  P[Geometri sumber plate] --> I[Placement clamp]
  I --> H[Geometri holeObject]
  P --> B[Boolean subtract]
  H --> B
  B --> R[Hasil plate berlubang]
  I --> V[Presentasi komponen]
  R --> S[Resolved scene]
  V --> S
  S --> C[Preview, measurement, export]
```

Anchor sumber menghindari siklus ketika placement komponen merujuk target
yang dipengaruhi komponen tersebut. Untuk beberapa efek pada satu target,
hasil dihitung sebagai `(sumber ∪ semua union) − semua subtract`. Lubang tetap
terbuka jika bertemu geometri tambahan. Urutan deklarasi komponen tidak
memengaruhi hasil. Metadata dan referensi bagian hasil multipart masih perlu
dibakukan.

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

### Batas awal dan hal yang perlu diverifikasi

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
- Pertahankan source target untuk anchor dan placement. Hasil efek merupakan
  geometri turunan dengan identity target yang stabil.
- Hindari menjadikan contoh denah rumah sebagai satu-satunya vocabulary domain.

Batas Boolean 2D dan operasi `subtract` serta `union` sudah dikonfirmasi.
Detail representasi dan parity masih perlu diputuskan. Jangan memperluas ke 3D
solid modeling, BIM semantics, material/manufacturing behavior, atau constraint
solver penuh tanpa keputusan scope terpisah.

## 7. Daftar keputusan untuk mematangkan rencana

Tabel ini mencatat keputusan desain. Kontrak normatif terdapat pada
`spec/id/geometry/15-composition-objects.md` dan
`spec/id/syntax/07-type-system.md`. Status implementasi lokal ada di bagian 13.

| ID | Keputusan atau pertanyaan | Status |
| --- | --- | --- |
| D1 | Efek komponen memakai `effects`; scope awal Boolean `subtract` dan `union`. Bagaimana memperluas jenis efek kelak? | Arah dan scope disepakati. Batas ekstensi perlu dirinci. |
| D2 | Efek menyebut `operation`, `target`, dan `tools`. Setiap target jamak menerima efek secara independen. | Disepakati. |
| D3 | Definisi komponen mendeklarasikan parameter referensi dengan nama bebas. Instance mengikatnya melalui `params`. Array dan collection diproses per target, referensi duplikat ditolak. | Target tanpa default wajib diikat. Collection merujuk objek melalui children. |
| D4 | `place` dan pengikatan target independen. Apakah tersedia kemudahan penempatan pada anchor target? | Independensi diterapkan. Sintaks tambahan dapat dibahas terpisah. |
| D5 | `tools` dapat merujuk objek internal komponen. Apakah alat perlu diekspor untuk diakses dari luar? | Efek dapat memakai objek internal. Referensi publik tetap mengikuti `exports`. |
| D6 | Sumber target tetap utuh untuk anchor dan placement. Efek menghasilkan geometri turunan yang dibaca pengukuran dan ekspor. Identity target stabil. | Hasil mengikuti metadata target dan kontrak Boolean multi. |
| D7 | Alat mengikuti placement dan transform instance. Bagaimana ruang koordinat dan transform child ditetapkan? | Transform tiap instance dan alat diterapkan sekali, termasuk component bertingkat. |
| D8 | Pada tiap target, gabungkan semua `union` dahulu, lalu semua `subtract`. Urutan YAML tidak memengaruhi hasil. | Disepakati. |
| D9 | Operasi memvalidasi target dan alat sesuai batas Boolean ClosedShape. Bagaimana hasil kosong, multipart, atau invalid dipropagasikan? | Mengikuti Boolean multi dan diagnostics resolver. |
| D10 | Bagaimana kegagalan efek dilaporkan dan apa dampaknya pada hasil lain? | Kegagalan dilaporkan oleh validasi atau resolver. |
| D11 | Style, role, dan visibility apa yang berlaku pada target hasil serta geometri komponen? | Hasil mengikuti target. Visibility alat tidak menonaktifkan efek. |
| D12 | Identity target stabil. Anchor membaca sumber dan pengukuran geometri membaca hasil. Bagaimana undo dan referensi bagian multipart bekerja? | Identity dan pembacaan diterapkan. UX undo lanjutan dapat dikembangkan terpisah. |
| D13 | Surface dan parity apa yang wajib dibuktikan pada rilis pertama? | Resolver TS/Dart, SVG, editor, dan diagnostik diuji lokal. Bukti CI dan publikasi npm tersedia, tindak lanjut deployment masih terbuka. |
| D14 | Fitur masuk DSL v0.5 melalui amendemen kontrak aktif. | Versi disepakati. Uji regresi kompatibilitas dokumen lama tetap wajib. |

## 8. Urutan kerja setelah keputusan dibakukan

Tahapan berikut adalah kerangka eksekusi. Setiap tahap dapat dipecah agent
menjadi task kecil dengan artefak serta gate yang jelas.

### Tahap 0 — Use case dan audit dependency

- [x] Susun user journeys umum selain contoh pintu, termasuk klem dengan lubang
  pemasangan pada plat, lalu pilih demonstrator minimum yang paling banyak
  menguji semantics dan memastikan model tidak terikat pada `wall/openings`.
- [x] Rekonsiliasikan alternatif historis post-processing cutout dan
  smart-host/openings dengan arah desain bagian 4. Catat manfaat yang masih
  relevan dan konsekuensi identity/dependency; API host semantik ditunda.
- [x] Audit source contracts: component scope, exports, resolved child tree,
  transforms, dependency sorting, ClosedShape, Boolean, references/anchors,
  measurement, semantic projection, editor inspector, render/export.
- [x] Catat batas bukti saat ini dan pemilik source of truth tiap lapisan.

### Tahap 1 — Keputusan produk dan semantics

- [x] Gunakan keputusan D1–D9 yang sudah dicatat. Tutup detail
  D1–D14 yang terbuka atau tandai keputusan yang ditunda beserta alasannya.
- [x] Tetapkan invariants: deterministic order, source/result identity,
  transform spaces, error behavior, visibility/style, and compatibility.
- [x] Perbarui rencana ini atau buat Decision record dengan daftar keputusan
  yang diterima, alasan, alternatives rejected, serta deferred items.
- [x] Jangan menganggap contoh pintu menyetujui sintaks atau data model tertentu.

### Tahap 2 — Spec dan compatibility gate

- [x] Turunkan contoh bagian 4.1 menjadi DSL/schema normatif setelah semantik
  hasil, referensi, dan error dibakukan. Tambahkan `objectRef` ke katalog tipe,
  validator, schema editor, dan pengujian.
- [x] Amend spec geometry/composition dan reference/operation rules; tambahkan
  contoh umum dan contoh pintu/dinding.
- [x] Tetapkan kompatibilitas dokumen lama, version gating, validation dan error
  codes sebelum implementasi lintas-consumer.

### Tahap 3 — Resolver dan geometry engine

- [x] Bangun dependency graph yang mencakup binding parameter, sumber target,
  placement, alat, serta hasil efek tanpa siklus tersembunyi.
- [x] Proses tiap target secara independen, tolak referensi duplikat, dan
  pastikan `union` diterapkan sebelum `subtract` tanpa bergantung urutan YAML.
- [x] Resolve geometri lokal, parameter instance, placement, dan transform
  alat ke ruang koordinat efek yang disepakati.
- [x] Terapkan effect ke derived target/result sesuai semantics yang disetujui.
- [x] Tambahkan diagnostics untuk target tidak ditemukan/tidak didukung, shape
  tidak tertutup, topology invalid, dan dependency cycle. Tangani hasil kosong
  atau multipart sesuai kontrak Boolean yang ditetapkan.

### Tahap 4 — Conformance, consumer, dan editor

- [x] Tambahkan shared fixtures untuk `subtract` dan `union`, binding
  `objectRef`, anchor sumber dan pengukuran hasil, beberapa komponen pada
  target sama dengan urutan YAML berbeda, target jamak dan duplikat, perubahan
  parameter, transform, serta referensi atau tipe yang invalid.
- [x] Konformansikan core dan CLI/TypeScript consumer; integrasikan semantic
  scene/result ke SVG Renderer dan Exporter.
- [x] Integrasikan Playground dan Flutter dengan inspeksi relasi target/effect,
  pemilihan target, diagnostics, dan cara membedakan source dari result.
- [x] Tinjau alur authoring untuk pengguna denah/gambar teknik: contoh,
  penyelesaian tugas, inspector, visualisasi relasi, dan pesan error harus
  menjelaskan maksud serta status hubungan tanpa mewajibkan pemahaman awal
  tentang Boolean atau dependency graph.
- [x] Pertahankan hasil yang setara di semua surface tanpa mensyaratkan raw SVG
  equality jika kontrak parity hanya semantic.

### Tahap 5 — Bukti, release, dan dokumentasi

- [x] Jalankan gate sesuai dependency graph dan catat repo/commit/CI/artifact
  yang benar-benar menjadi bukti.
- [x] Verifikasi demonstrator terpasang end-to-end pada Playground dan Flutter
  di revisi hosted. Fixture, tes browser Playground, widget Flutter, dan
  pemeriksaan ekspor lulus. Contoh klem dan pintu diperiksa di situs publik.
- [x] Update capability catalog, examples, reference docs, README/release notes,
  migration, dan compatibility matrix.
- [x] Rilis hanya setelah spec, core, renderer/exporter, serta surface yang
  dinyatakan supported lulus gate dan versioning disetujui proses repo.

## 9. Kriteria penerimaan fitur

- [x] Ada sintaks/kontrak normatif yang membuat instance component menyatakan
  target dan effect dengan semantics terdefinisi.
- [x] Contoh pintu menunjukkan geometri pintu sekaligus opening pada target
  dinding tanpa operasi cutout terpisah yang harus dirakit pengguna.
- [x] Contoh mekanis menunjukkan `subtract` untuk lubang klem pada plat serta
  `union` untuk geometri komponen yang perlu menjadi outline area tersambung;
  masing-masing mempertahankan gambar komponen yang memang diperlukan.
- [x] Kontrak membatasi effect awal pada `subtract` dan `union` target-aware;
  jenis effect lain tidak tersirat sebagai didukung.
- [x] Kontrak mencakup perilaku komponen target-aware non-pintu atau menjelaskan
  extensibility boundary yang sengaja disimpan.
- [x] Mengubah parameter, posisi/orientasi, atau target menghasilkan update
  deterministic dan mempertahankan hubungan serta identity sesuai keputusan.
- [x] Dua atau lebih effects pada target yang sama memberi hasil deterministic
  atau diagnostic eksplisit sesuai policy.
- [x] Target yang tidak valid, effect yang gagal, dan cycles menghasilkan error
  yang actionable; tidak ada fallback visual diam-diam yang menyembunyikan
  kegagalan geometri.
- [x] Source geometry, result geometry, metadata/style/visibility, measurement,
  dan reference behavior jelas serta tercermin di DSL/spec.
- [x] Core/CLI, renderer/export, Playground, dan Flutter memenuhi scope parity
  yang ditetapkan; gap tidak disamarkan.
- [x] Fixture positif, negatif, perubahan parameter, transform, multi-effect,
  serta regression dokumen lama lulus pada setiap surface yang dinyatakan
  supported.
- [x] Dokumentasi menjelaskan kemampuan ini secara umum; pintu hanya menjadi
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
| Pembaruan desain | Mencatat arah `effects`, parameter `objectRef` bernama bebas, binding melalui `params`, pemisahan placement, contoh klem, penamaan tipe, dan keputusan yang masih terbuka. |
| Keputusan versi | Fitur masuk DSL v0.5. |
| Keputusan sumber, urutan, dan target jamak | Anchor membaca sumber, pengukuran membaca hasil, `union` mendahului `subtract`, dan setiap target diproses independen dengan penolakan duplikat. |

## 13. Status implementasi

| Bagian | Status | Bukti |
| --- | --- | --- |
| Spec v0.5 dan `objectRef` | Tergabung dan lulus | Spec `18b1615`, pemeriksaan vocabulary dan snapshot Flutter |
| Resolver TypeScript dan Dart | Tergabung dan lulus | `core/src/__tests__/target-effects.test.ts`, `flutter/test/target_effects_test.dart` |
| Target jamak, union/subtract, sumber anchor, component bertingkat | Tergabung dan lulus | `fixtures/component-target-effects/` dan tes kedua resolver |
| SVG dan ekspor Flutter | Tergabung dan lulus | `renderer-svg/src/__tests__/component-target-effects.test.ts`, tes ekspor Flutter |
| Schema, completion, inspector, contoh Playground | Tergabung dan lulus | Tes language-service, build Playground, contoh Clamp on Plate dan Door Opening, pemilihan target serta perbedaan source/resolved di inspector Playground dan Flutter |
| CI hosted dan publikasi npm | Lulus dan terverifikasi | CI workspace dan child lulus; registry 12/12, integrasi publik 53/53 |
| Merge, refresh consumer dan Pages | Selesai | [Workspace #653](https://github.com/relgeo/workspace/pull/653), [#670](https://github.com/relgeo/workspace/pull/670), [#678](https://github.com/relgeo/workspace/pull/678), [Pages](https://github.com/relgeo/relgeo.github.io/actions/runs/50586886311) dan [ledger](../evidence/ledger/pages-deployment-50586886311.json) |

Pengujian lokal mencakup perubahan parameter, penempatan, efek pada target
bertingkat, penolakan referensi duplikat, dan pemeriksaan lubang pada SVG.
Suite core lulus 623 tes. Suite Flutter penuh lulus 468 tes sebelum penambahan
dua tes fixture terarah; seluruh 9 tes efek komponen Flutter kemudian lulus.
Lint TypeScript, analisis Dart pada file yang diubah, pemeriksaan spec,
snapshot, dan graph dependensi juga lulus. Gate workspace dijalankan kembali
dengan Node 24.21.0 sesuai toolchain CI. Staging fixture Flutter mencakup
fixture efek komponen untuk pengujian pada checkout terpisah.

Inspector menampilkan relasi efek dan menawarkan target tertutup pada objek
tingkat dokumen. Pemilihan menulis binding parameter ke sumber YAML setelah
validasi. Placement tetap mengikuti deklarasi semula. Pengujian browser
memverifikasi perubahan target dan pelestarian komentar. Tes widget Flutter
memverifikasi alur pemilihan. Kandidat berada pada branch
`codex/plan-18-target-effects` di setiap repo terkait.

Gate integrasi lokal dengan Node 24.21.0 lulus 40/40 pada workspace
`235835a78626843778beafdbf3e8988e14e3ab11`. Konformansi Flutter penuh
lulus 476 tes. Audit release lulus 106/106 dan kelima tarball kandidat
lulus smoke di consumer terpisah.

Pada revisi workspace tersebut, [CI Integration](https://github.com/relgeo/workspace/actions/runs/50576532307)
meluluskan verify, konformansi Flutter, serta build dan tes native Linux,
Windows, dan macOS. [CI Flutter](https://github.com/relgeo/flutter/actions/runs/50576494687)
juga lulus. Setelah pemilik menerbitkan paket, verifikasi registry lulus
12/12 dan integrasi publik lokal lulus 53/53. [CI workspace pada percobaan
kedua](https://github.com/relgeo/workspace/actions/runs/50577340871) lulus
pada `b1908d003317c38698e16be33da0feacdf8eb611`, termasuk gate publik dan
build native. Setelah merge,
[Integration main](https://github.com/relgeo/workspace/actions/runs/50586512037)
lulus pada baseline `7431e21`.

PR kandidat tercatat di [workspace](https://github.com/relgeo/workspace/pull/653),
[spec](https://github.com/relgeo/spec/pull/3),
[geometry](https://github.com/relgeo/geometry/pull/3),
[core](https://github.com/relgeo/core/pull/3),
[renderer](https://github.com/relgeo/renderer-svg/pull/6),
[language service](https://github.com/relgeo/language-service/pull/3),
[CLI](https://github.com/relgeo/cli/pull/2),
[Playground](https://github.com/relgeo/playground/pull/13), dan
[Flutter](https://github.com/relgeo/flutter/pull/6). CI kandidat child lulus
pada revisi yang tercatat di baseline.

Versi paket kandidat dicatat di [rencana release 0.5.6](../releases/0.5.6.md).
Paket telah dipublikasikan dan SHA sumber terverifikasi. Pemilihan target
tersedia di inspector Playground dan Flutter. [Rilis 0.5.6](../releases/0.5.6.md)
mencatat CI consumer, deployment Pages, dan pemeriksaan contoh publik. Gate lokal
lulus 40/40, gate publik 53/53, dan conformance 1250/1250.
