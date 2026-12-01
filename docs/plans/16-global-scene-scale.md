# Rencana 16 — Skala Global Scene untuk Gambar dan Ekspor

**Status:** Implementasi dan publikasi empat package selesai; registry verification 7/7 lulus. Playground #6 dan doc-site #7 menerima lockfile package baru, CI consumer lulus, dan root sync PR #147/#153 menyelaraskan gitlinks/baseline. Pages deployment #46683879167 membangun serta menerbitkan website dari accepted root `72f96eaea663706ed0ec09b0fb765e95fa833ea7`, dengan Playground `a3c0aa33015645df8e048bd2c263bbfb4aa64900` dan spec `ff14e939c3a88eca779d20084b7698eb127ab4b0`; deployment-aware output, provenance, artifact, dan public smoke lulus. Evidence provider tercatat lewat workspace PR #157 (`0f1f9a1`). Pemilik mengonfirmasi smoke visual preview pada Playground publik: gambar yang sama dibandingkan tanpa scale dan dengan `scene.scale: "1:4"`, lalu perbedaannya terlihat. Smoke ini hanya mencakup preview, sesuai tujuan pengujian; pembahasan tindak lanjut export tetap terpisah. Release record 0.5.3 kini berstatus `completed`.
**Pemilik keputusan produk:** Agus Made
**Owner koordinasi diskusi:** `relgeo/workspace`
**Terkait:** [RelGeo Repository Dependency Graph](../REPOSITORY-DEPENDENCY-GRAPH.md), [Sub-Rencana 15 — Otomatisasi Workflow End-to-End](./15-end-to-end-workflow-automation.md)

Dokumen ini membahas satu fitur secara terpisah dari otomasi workflow. Dokumen
ini mencatat keputusan perilaku, batas kompatibilitas, implementasi, dan bukti
validasi terhadap kontrak normatif di `relgeo/spec`. Implementasi dikerjakan
terpisah; rencana ini menjadi checklist audit. Sub-Rencana 15 tidak dilanjutkan
sebagai akibat otomatis dari dokumen ini.

## 1. Permintaan dan motivasi

Pengguna ingin menyatakan skala global gambar menggunakan format yang serupa
dengan skala view, misalnya `"1:4"`. Kebutuhan ini berlaku untuk pola busana,
denah rumah, peta, dan gambar lain yang memakai satuan nyata lalu disajikan
pada ukuran lebih kecil.

### Konteks yang sudah dikonfirmasi pengguna

- `scene.scale` mengatur presentasi **seluruh gambar/scene**, bukan hanya
  geometri hasil resize pada object atau group.
- Pengguna dapat memakai skala seluruh scene tanpa membuat `view` atau `sheet`.
- Playground sudah menyediakan pilihan presentasi: sebuah view tertentu atau
  seluruh gambar. `scene.scale` berlaku untuk mode seluruh gambar.
- Jika `viewId` terdefinisi dan cocok, skala view itu yang berlaku. Jika
  `viewId` tidak diberikan atau tidak cocok dengan view yang tersedia, seluruh
  scene dirender dengan `scene.scale`. Skala keduanya tidak ditumpuk.
- Skala menerima faktor numerik seperti `0.25` dan rasio seperti `"1:4"`;
  default-nya `1:1`.
- Ukuran SVG yang ditentukan eksplisit tetap; `scene.scale` tidak mengubah
  frame `width`/`height`. `autoSize` menghitung bounds setelah skala.
- `origin` ikut skala; `padding` diterapkan setelah skala sehingga ukurannya
  tetap. Ukuran text, arrow, stroke, dan annotation dipertahankan agar terbaca.
- Contoh ekspor ke A4 adalah salah satu penggunaan; kebutuhan global scale
  tidak terbatas pada sheet atau ekspor ke kertas.

## 2. Kondisi implementasi yang ditemukan

- `scene:` saat ini memiliki `unit`, `origin`, `orientation`, `autoSize`, dan
  `padding`; belum ada field global `scene.scale`.
- `views.<id>.scale` sudah mengatur skala presentasi per view di sheet.
- Pada renderer sekarang, `RenderOptions` menyediakan `sheetId`, tetapi belum
  menyediakan pemilihan `viewId` langsung. Playground memilih Model Preview
  atau Physical Preview/sheet.
- `Scene` di Core belum memiliki `width` atau `height`; ukuran SVG standalone
  saat ini memakai `width="100%"` kecuali `physicalMode`, yang menurunkannya
  dari bounds. Jadi aturan frame eksplisit yang Anda jelaskan perlu dipetakan
  ke API/field yang tepat.
- Transform `scale` pada object/group mengubah geometri objek; itu berbeda dari
  skala gambar untuk ekspor.
- Sheet A4 dan placement view sudah tersedia. Perilaku sheet tanpa view berada
  di luar scope Rencana 16 dan tidak boleh disimpulkan dari `scene.scale`.

Bukti sumber saat ini:

- [`spec/id/core/03-scene.md`](../../spec/id/core/03-scene.md)
- [`spec/id/presentation/25-views-sheets.md`](../../spec/id/presentation/25-views-sheets.md)
- [`core/src/types.ts`](../../core/src/types.ts), `Scene` dan `ViewDefinition`
- [`core/src/resolver/index.ts`](../../core/src/resolver/index.ts), resolver
  `views.<id>.scale`
- [`renderer-svg/src/index.ts`](../../renderer-svg/src/index.ts), renderer
  sheet dan transform view

## 3. Tujuan

1. Menetapkan satu skala presentasi global untuk seluruh scene.
2. Menskalakan seluruh scene dalam mode presentasi/export penuh, meski dokumen
   tidak mendefinisikan `views` atau `sheets`.
3. Mempertahankan geometri dan ukuran model dalam satuan nyata.
4. Menjaga view eksplisit sebagai area presentasi mandiri dengan skala sendiri.
5. Menetapkan perilaku yang konsisten untuk TypeScript, Flutter, renderer, dan
   consumer yang membangun atau mengekspor dokumen.

## 4. Non-goal dan batas scope

- Mengubah satuan model, koordinat world-space, anchor, constraint, atau nilai
  hasil pengukuran.
- Mengganti skala view atau menjadikan `scene.scale` sebagai pengali tambahan
  bagi semua view eksplisit.
- Menciptakan auto-fit yang diam-diam mengubah rasio skala yang diminta.
- Mengubah transformasi geometri object/group yang sudah ada.
- Menentukan apakah sheet tanpa view menampilkan geometri scene atau halaman
  kosong; itu pertanyaan terpisah dari skala global.
- Mengubah aturan npm publish atau menjadikan pekerjaan ini prasyarat otomatis
  untuk pekerjaan kapabilitas lain.

## 5. Kontrak perilaku untuk implementasi

Keputusan di bagian ini disepakati untuk implementasi. Bagian ini belum
menggantikan source spec; implementor harus memindahkannya ke spec sebagai
bagian dari perubahan yang diaudit.

### 5.1 `scene.scale` adalah skala presentasi

`scene.scale` menerima rasio seperti `"1:4"` dan faktor numerik seperti `0.25`;
default-nya `1:1`. Faktor efektif harus finite dan positif. Skala memengaruhi
geometri pada proyeksi/render, tetapi tidak mengubah resolved geometry,
koordinat world-space, anchor, constraint, atau nilai dimension. Label
dimension tetap menyatakan ukuran sebenarnya.

### 5.2 Interaksi dengan view

Konteks pengguna menetapkan pemisahan scope: mode seluruh gambar memakai
`scene.scale`; mode view tertentu memakai `views.<id>.scale`. Skala keduanya
tidak dikalikan. `scene.scale` tetap tersedia pada dokumen yang juga
mendefinisikan views, sehingga pengguna dapat beralih antara presentasi scene
penuh dan view tanpa mengubah geometri model.

Renderer/API memilih view tertentu bila `viewId` cocok dengan view yang
didefinisikan; skala view tersebut berlaku. Jika `viewId` tidak diberikan atau
tidak ditemukan, renderer menampilkan seluruh scene dengan `scene.scale`.

Kontrak normatif ini sekarang dibekukan pada `spec/id/core/03-scene.md` dan
`spec/id/presentation/25-views-sheets.md`. Di checkout sekarang belum ada opsi
`viewId` pada `RenderOptions`; opsi yang tersedia adalah `sheetId`. Maka
implementasi perlu menambahkan atau memetakan pemilihan view langsung. ID view
yang tidak ditemukan jatuh ke mode seluruh scene, sesuai aturan pemilihan
presentasi pengguna.

### 5.3 Mode seluruh gambar dan ekspor

`scene.scale` berlaku pada mode seluruh gambar tanpa mensyaratkan deklarasi
view atau sheet. Keputusan pengguna tentang presentasi/export:

- `width`/`height` SVG yang ditentukan eksplisit tetap; `scene.scale` tidak
  mengubah ukuran frame itu. Skala mengubah ukuran gambar di dalam frame.
- `autoSize` menghitung bounds setelah skala diterapkan, hanya untuk dimensi
  yang tidak ditentukan secara eksplisit.
- Jika dimensi hasil bounds `autoSize` nol atau di bawah minimum, gunakan nilai
  `minAutoSize` dari opsi renderer. Default `0`, satuan mengikuti resolved
  scene, dan opsi berlaku pada setiap dimensi yang dihitung otomatis sebelum
  padding ditambahkan. Aplikasi seperti Playground dan Flutter dapat
  mengonfigurasinya. Opsi ini milik konfigurasi renderer, bukan DSL; dimensi
  eksplisit tidak diubah.
- Alignment gambar pada dimensi/frame yang ukurannya tetap menjadi field DSL
  tersendiri, `scene.alignment`, dengan default `center`. Nilainya memakai
  subset point anchor `place`: `center`, `topLeft`, `topRight`, `bottomLeft`,
  `bottomRight`, `topCenter`, `bottomCenter`, `centerLeft`, dan `centerRight`.
  Alignment mengatur posisi gambar di area dalam padding frame;
  `scene.orientation` tetap mengatur arah sumbu Y (`y-down`/`y-up`) dan sumbu X
  untuk saat ini selalu ke kanan.
- `origin` ikut skala.
- `padding` diterapkan sesudah skala sehingga ukuran padding tetap.
- ukuran text, arrow, stroke, dan annotation dipertahankan agar terbaca; nilai
  dimension tetap menyatakan ukuran model.

Aturan `autoSize` yang dikonfirmasi pengguna:

| `scene.width` | `scene.height` | Default `autoSize` | Nilai eksplisit yang valid | Perilaku |
| --- | --- | --- | --- | --- |
| tidak ada | tidak ada | `true` | hanya `true` | Lebar dan tinggi dihitung dari bounds setelah scale dan padding. |
| ada | tidak ada | `true` | hanya `true` | Lebar ditetapkan; tinggi dihitung otomatis. |
| tidak ada | ada | `true` | hanya `true` | Tinggi ditetapkan; lebar dihitung otomatis. |
| ada | ada | `false` | hanya `false` | Frame lebar dan tinggi ditetapkan; gambar di dalamnya mengikuti `scene.scale`. |

`scene.width` dan `scene.height` adalah field DSL bertipe length positif dan
finite. Satuan eksplisit dipakai jika ada; jika tidak, satuannya mengikuti
`scene.unit`.

Nilai eksplisit `autoSize` yang bertentangan dengan baris tabel harus menjadi
kesalahan constraint saat validasi, bukan dipilih diam-diam. Bila hanya satu
dimensi ditentukan, dimensi satunya diturunkan dari aspect ratio bounds scene
sesudah scale: dengan width eksplisit, `height = width × bounds.height /
bounds.width`; dengan height eksplisit, `width = height × bounds.width /
bounds.height`. Jika rasio tidak dapat dihitung karena bounds nol, dimensi auto
menggunakan `minAutoSize`. Setelah rasio dihitung, setiap dimensi auto yang nol
atau di bawah `minAutoSize` dinaikkan ke nilai minimum tersebut. Padding tetap
ditambahkan di sisi dalam frame dan tidak ikut skala.

Urutan presentasi: scale geometri dan origin, hitung bounds hasilnya untuk
`autoSize`, lalu tambahkan padding tetap. Aspect ratio dipertahankan. Alignment
adalah properti DSL tersendiri, bukan diturunkan dari `scene.orientation`;
anchor frame berada di area dalam padding, sehingga `topLeft` merujuk ke pojok
kiri atas area tersebut, bukan tepi kertas.
Konten yang melewati frame tetap dirender dan tidak dipotong; alignment hanya
menentukan anchor yang disejajarkan, bukan mengecilkan gambar agar muat.

`scene.width`/`scene.height` menentukan ukuran frame tanpa dipengaruhi
`scene.scale`. Saat renderer mengeluarkan physical SVG dimensions (misalnya
`physicalMode`), ukuran eksplisit dipakai; jika tidak ada, ukuran diturunkan
dari bounds pasca-scale ditambah padding. Dalam mode responsif tanpa atribut
ukuran fisik, frame pada `viewBox` tetap mengikuti dimensi DSL atau bounds
otomatis tersebut.

Ekspor ke halaman A4 tetap menjadi use case yang memotivasi fitur. Rencana ini
menetapkan skala global scene, tetapi tidak menentukan apa yang dirender sheet
ketika tidak memiliki view; sheet tanpa view memerlukan keputusan terpisah.

## 6. Status keputusan dan implementation gates

Kontrak perilaku fitur telah diputuskan. Hal berikut bukan pertanyaan produk
terbuka; ini adalah pekerjaan implementasi atau audit yang wajib dituntaskan.

| ID | Area | Ketentuan / tindakan | Status |
| --- | --- | --- | --- |
| G1 | Pemilihan view | `viewId` cocok memilih view dan memakai `views.<id>.scale`; hilang/tidak cocok memilih seluruh scene dengan `scene.scale`. Tidak ada perkalian kedua skala. | Implementasi Core/renderer/CLI/Flutter; shared conformance dan consumer gate lulus lokal |
| G2 | Bounds minimum | Implementasikan `minAutoSize?: number`, finite dan non-negative, default `0`, dalam satuan resolved scene. Terapkan per dimensi auto sebelum padding; dimensi eksplisit tidak berubah. | Implementasi dan validasi renderer/Flutter; fixture minimum dan suite Flutter lulus |
| G3 | Ukuran DSL | Tambahkan `scene.width`/`scene.height` sebagai length positif dan finite; satuan eksplisit menang, selain itu `scene.unit`. | Spec, Core, Flutter, metadata DSL, shared fixtures, dan strict baseline lulus lokal |
| G4 | Ukuran output | Untuk ukuran physical SVG tanpa nilai eksplisit, gunakan bounds pasca-scale ditambah padding. Pertahankan mode responsif yang sudah ada saat physical sizing tidak diminta. | Renderer/CLI/Flutter dan consumer Playground/doc-site lulus integration gate lokal |
| G5 | Padding dan alignment | Padding tetap setelah scale dan menginset area alignment. `scene.alignment` memakai sembilan point anchor `place`, default `center`; anchor gambar dicocokkan ke anchor area dalam. | Diimplementasikan dan diverifikasi oleh shared conformance serta test renderer/Flutter |
| G6 | Overflow | Jangan scale-to-fit atau clip; konten yang melewati frame tetap terlihat. | Diimplementasikan dan diverifikasi oleh shared conformance serta test renderer/Flutter |
| G7 | Provenance | Tidak menambah field provenance atau semantic-projection khusus untuk fitur ini. Skala efektif tercermin pada hasil render; metadata provenance tetap mengikuti mekanisme yang sudah ada. | Diputuskan untuk scope awal |
| G8 | Versi kompatibilitas | Audit `docs/plans/02-contract-versioning.md` dan `docs/compatibility-matrix.json` pada policy revision `g8-scene-scale-2026-12-01-r1` menetapkan perubahan additive ini `patch-compatible` pada line `0.5`; package release/lockfile/deployment ditunda sampai implementasi nyata. | Selesai; lihat Decision 11 |
| G9 | Parity Flutter | Exporter Flutter harus menerapkan padding, validasi kontrak scene, dan aturan frame yang sama. | Suite Flutter penuh, 366 test, lulus lokal; analyzer bersih |

## 7. Dampak dependency dan validasi implementasi

```mermaid
flowchart LR
  spec["spec: scene.scale contract"] --> core["Core parse / validate / resolve"]
  spec --> flutter["Flutter parser / renderer parity"]
  core --> svg["SVG renderer and sheet export"]
  core --> cli["CLI render/export"]
  svg --> plugins["Markdown preview plugins"]
  svg --> playground["Playground export"]
  plugins --> site["Docs site build"]
  flutter --> fixtures["Shared semantic fixtures"]
  core --> fixtures
```

Rencana validasi implementasi setelah handoff:

1. **Spec:** syntax, nilai default, ratio positif/finite, batas antara
   presentation scale dan model geometry, view independence, whole-scene
   presentation/export tanpa view/sheet, frame eksplisit, tabel `autoSize`,
   origin, padding, ukuran annotation yang tetap, serta examples. Sheet tanpa
   view tidak diuji sebagai implicit scene view dalam rencana ini.
2. **Core:** parser/schema/editor metadata mengenali field; invalid ratio
   menghasilkan error terstruktur; resolver menyimpan faktor dan tidak
   mengubah koordinat atau dimension values. Validasi harus menerima empat
   kombinasi width/height/autoSize pada tabel dan menolak setiap nilai
   `autoSize` eksplisit yang bertentangan sebagai over-constraint.
3. **Fixtures:** whole-scene pattern example; scene bounds sebelum/sesudah
   scale; view eksplisit dengan rasio berbeda; kombinasi width/height lengkap
   dan parsial; `minAutoSize` nol, positif, dan invalid; aspect ratio,
   alignment anchor dan overflow tanpa clipping, origin/padding,
   text/annotation sizing;
   negative cases untuk rasio invalid dan autoSize over-constraint.
4. **Renderer/CLI:** SVG physical dimensions dan semantic projection sesuai
   kontrak untuk whole-scene direct export and explicit views. Sheet tanpa view
   berada di luar cakupan pengujian ini.
5. **Flutter:** perilaku DSL dan hasil semantic/fixture setara pada workbench
   serta export yang berlaku. Exporter Flutter saat ini membingkai SVG langsung
   dari bounds tanpa menerima atau menerapkan padding; ini adalah gap yang harus
   diperbaiki untuk parity, bukan perilaku yang menjadi kontrak.
6. **Consumers:** Playground/browser, Markdown preview, dan website hanya
   diuji pada edge yang ditandai impact report. Site/Pages harus mengambil
   accepted child revisions dan menghasilkan artifact/smoke evidence yang
   menunjuk graph yang sama.
7. **Compatibility:** baseline, compatibility matrix, generated spec snapshot,
   lockfiles, provenance, dan release boundary diperiksa sebelum capability
   ditandai didukung. Tidak ada capability green hanya karena job berhasil.

### Checkpoint implementasi dan evidence — 2026-12-01

Implementasi Plan 16 telah melewati semantic TypeScript conformance pada
working tree ini: `pnpm run scene-scale:conformance` menghasilkan **52 passed,
0 failed across 14 fixtures**, dengan report di
[`docs/evidence/scene-scale-conformance-report.json`](../evidence/scene-scale-conformance-report.json).
Contract dan compatibility gate juga lulus melalui
`pnpm run scene-scale:contract:check` dan `pnpm run compatibility:check`;
compatibility gate mencatat **301 passed, 0 failed**.

Suite penuh Flutter kemudian berhasil dijalankan melalui toolchain host dengan
**366 test lulus**; kegagalan awal menulis `engine.stamp` hanya terjadi pada
managed sandbox. Suite MCP lulus **70/70**, Core **591/591**, renderer SVG
**117/117**, CLI **40/40**, dan Playground **135/135**. Dart analyzer
melaporkan `No issues found`.

Setelah child commits dan root gitlinks/baseline diselaraskan, strict baseline
lulus **87/87**, baseline sync lulus **101/101**, compatibility lulus
**301/301**, dan full integration gate lokal lulus **37/37**. Integration gate
mencakup package lint/build/test, E2E Playground, Astro check/build/test,
provenance, artifact Pages dengan Playground, serta **677/677 shared fixture
checks**. E2E Playground mencatat satu flaky test yang berhasil pada retry;
run command tetap berakhir sukses. Detail gate disimpan di
[`scene-scale-integration-gate-2026-12-01.json`](../evidence/scene-scale-integration-gate-2026-12-01.json).

Hasil awal yang gagal karena checkout belum selaras tetap disimpan sebagai
[`scene-scale-integration-2026-12-01-preaudit.json`](../evidence/scene-scale-integration-2026-12-01-preaudit.json), bukan bukti final.
Hasil pascaperbaikan dicatat terpisah. Child CI pertama
[#46651363559](https://github.com/relgeo/core/actions/runs/46651363559) dan
[#46651382082](https://github.com/relgeo/renderer-svg/actions/runs/46651382082)
menemukan dependency workspace yang belum dibangun. Workflow diperbaiki untuk
membangun dependency internal lebih dahulu. Setelah itu implementasi didorong
ke child `main`, dan provider CI Core
[#46652198846](https://github.com/relgeo/core/actions/runs/46652198846) dan
renderer-svg
[#46652214717](https://github.com/relgeo/renderer-svg/actions/runs/46652214717)
berhasil. Evidence otomatis diterima lewat root PR
[#134](https://github.com/relgeo/workspace/pull/134) dan
[#135](https://github.com/relgeo/workspace/pull/135).

Root sync PR [#136](https://github.com/relgeo/workspace/pull/136) dan
[#137](https://github.com/relgeo/workspace/pull/137) menjalankan Integration
penuh. Candidate `verify` serta Flutter Linux/macOS/Windows lulus, tetapi
required public-registry gate gagal karena source baru Core/renderer memerlukan
API Scene Scale dari Geometry yang belum ada pada versi npm terbit. Akibatnya
gitlink belum tergabung ke accepted root dan Pages deployment/public smoke
belum berjalan. Tidak ada npm/pub release; release tetap mengikuti persetujuan
manual di Release Guard. Rincian uji ini dicatat dari perspektif otomasi di
[Sub-Rencana 15](./15-end-to-end-workflow-automation.md).

### Perbaikan dan verifikasi audit — 2026-12-01

- Playground kini menghitung ukuran dan fit preview dari frame eksplisit meski
  `autoSize: false`, termasuk ukuran CSS untuk mode print.
- Flutter kini menolak skala/dimensi/alignment/`autoSize` scene yang invalid
  dengan diagnostic berkode, dan menolak `minAutoSize` non-finite atau negatif.
- Nilai default `ResolvedScene.autoSize` kini mengikuti kombinasi dimensi DSL:
  `false` hanya ketika `width` dan `height` keduanya ditentukan.
- Core dan Flutter hanya menyimpan dimensi frame yang ditulis eksplisit pada
  `ResolvedScene`; dimensi hasil bounds, padding, dan `minAutoSize` dihitung oleh
  renderer sehingga nilai resolved tidak menyamar sebagai ukuran frame final.
- TypeScript typecheck untuk Core dan Playground serta full test suites yang
  tercantum di atas lulus setelah perbaikan.
- Reconciliation historis bertanggal 2026-11-27 dipulihkan. Hasil lokal saat ini
  disimpan terpisah di
  [`cross-repository-cross-surface-reconciliation-2026-12-01-preaudit.json`](../evidence/cross-repository-cross-surface-reconciliation-2026-12-01-preaudit.json).
- Provider CI, registry, Pages deployment, dan public smoke untuk perubahan
  Plan 16 belum dijalankan. Perubahan lokal siap ditinjau/diintegrasikan; hasil
  provider perlu dicatat setelah graph ini diterima.

## 8. Handoff dan tahap kerja

1. Implementasi child, shared conformance, strict baseline, Flutter, dan full
   consumer integration gate sudah diverifikasi lokal pada toolchain kanonis.
2. Root gitlinks dan baseline sudah diselaraskan ke child commits yang diuji.
   Current-head cross-surface reconciliation pada root commit `5e27cdd` lulus
   **24/24 checks**, tanpa stale pointer atau contract reference. Report:
   [`cross-repository-cross-surface-reconciliation-2026-12-01-postfix.json`](../evidence/cross-repository-cross-surface-reconciliation-2026-12-01-postfix.json).
3. Child provider CI dan root candidate gate sudah dijalankan. Registry gate
   gagal karena package npm belum memuat perubahan ini; sync PR tetap terbuka.
   Pages deployment dan public smoke menunggu release boundary tersebut.
4. Setelah menutup rekonsiliasi lokal, pekerjaan kembali ke Sub-Rencana 15
   sesuai instruksi Agus; pekerjaan Plan 16 tidak menjadi dependency tersembunyi
   bagi capability lain.

### Handoff aktual

Rencana 16 berada pada tahap **implementasi dan verifikasi lokal selesai;
provider child CI serta intake evidence terbukti; root promotion tertahan pada
registry release boundary manual**. Pages deployment/public smoke belum
diklaim. Perubahan Plan 15 dan capability map adalah pekerjaan terpisah dan
tetap dipertahankan.

## 9. Catatan diskusi

| Tanggal | Topik | Hasil |
| --- | --- | --- |
| 2026-12-01 | Tujuan pengguna | Skala global format mirip view, contoh `"1:4"`, untuk pola busana, denah rumah, peta, dan gambar bersatuan nyata. Berlaku pada presentasi seluruh gambar di Playground meskipun tidak ada view atau sheet; view terpilih tetap memakai skalanya sendiri. Tidak mengubah resize object/group. |
| 2026-12-01 | Batas scope sheet | Sheet tanpa view dikeluarkan dari Rencana 16 karena perlu keputusan awal tersendiri tentang apakah sheet tersebut menampilkan gambar. `scene.scale` harus tetap berlaku untuk presentasi seluruh scene tanpa mensyaratkan sheet atau view. |
| 2026-12-01 | Semantik awal scale | Faktor numerik diterima, default `1:1`; view terpilih memakai scale-nya dan mode tanpa view memakai `scene.scale`; SVG width/height eksplisit tetap; autoSize menghitung bounds setelah skala; origin ikut skala, padding tidak; text/arrow/stroke/annotation dipertahankan. `autoSize` mengikuti keberadaan `scene.width`/`scene.height`: true bila satu atau keduanya belum ada, false bila keduanya ada; nilai eksplisit yang berlawanan invalid. |
| 2026-12-01 | Bounds, unit, padding, dan ukuran SVG | Dimensi auto mempertahankan aspect ratio; bounds nol/di bawah minimum memakai opsi renderer `minAutoSize` (default `0`, dalam satuan resolved scene), berlaku sebelum padding dan hanya untuk dimensi auto. Satuan `scene.width`/`scene.height` yang tidak ditulis eksplisit memakai `scene.unit`; ukuran SVG tanpa ukuran eksplisit berasal dari bounds pasca-scale ditambah padding. Alignment dilakukan di dalam padding, sehingga `topLeft` mengacu pojok kiri atas area inset. |
| 2026-12-01 | autoSize dan alignment frame | Dikonfirmasi: bounds `autoSize` dihitung setelah skala. Alignment frame tetap menjadi field DSL terpisah bernama `scene.alignment`, dengan subset point anchor `place` dan default `center`. Nilai: `center`, `topLeft`, `topRight`, `bottomLeft`, `bottomRight`, `topCenter`, `bottomCenter`, `centerLeft`, `centerRight`. `scene.orientation` tetap mengatur arah sumbu Y (`y-down`/`y-up`), sementara sumbu X dianggap selalu ke kanan. Anchor gambar dicocokkan dengan anchor frame. Konten yang melewati frame dibiarkan tampil tanpa dipotong. |
| 2026-12-01 | Handoff implementasi | Desain Rencana 16 dibakukan untuk handoff. Provenance khusus tidak ditambahkan; compatibility line harus ditentukan melalui gate G8 sebelum edit spec. Rencana ini menjadi acuan implementasi dan audit, bukan pengganti source spec. |

## Release publication commands

Kandidat aggregate `0.5.3` memerlukan publikasi manual empat package berikut,
dalam urutan dependency. Jalankan dari terminal dengan autentikasi npm aktif;
setelah tiap publish, verifikasi versi registry sebelum lanjut. Jangan jalankan
baris package berikutnya jika publish atau verifikasi saat ini gagal.

```sh
cd /Users/agusmade/projects/relgeo-workspace/geometry
npm publish --access public
npm view @relgeo/geometry@0.5.2 version --json

cd /Users/agusmade/projects/relgeo-workspace/core
npm publish --access public
npm view @relgeo/core@0.5.4 version --json

cd /Users/agusmade/projects/relgeo-workspace/renderer-svg
npm publish --access public
npm view @relgeo/renderer-svg@0.5.2 version --json

cd /Users/agusmade/projects/relgeo-workspace/cli
npm publish --access public
npm view @relgeo/cli@0.5.2 version --json
```

Publikasi tidak menuntaskan rilis. Sesudah empat versi terverifikasi, jalankan
refresh lockfile consumer lewat workflow release coordinator, periksa CI
Playground dan doc-site, lalu tunggu public integration, Pages deployment, dan
public smoke. Perbarui record release hanya dengan bukti aktual.

Registry verification on 2026-12-01 confirms geometry `0.5.2`, core `0.5.4`,
renderer-svg `0.5.2`, and CLI `0.5.2`, with npm `gitHead` matching all four source
commits. Public Integration run #46661959881 passes 53/53; root verify and all
Flutter platform jobs also pass. Stale root sync PRs #136/#137 are closed and
superseded by candidate PR #143. The coordinator change lets a published
`planned` release produce consumer lockfile PRs. Pages dispatch is deferred
until every release consumer is verified, then is allowed while the release
record remains `planned`; this avoids making deployment depend on a release
record that itself needs deployment evidence.

The final cross-repository path is now provider-verified: root Integration
`46683361756` on accepted root `72f96eaea663706ed0ec09b0fb765e95fa833ea7`
dispatched Pages run
[#46683879167](https://github.com/relgeo/relgeo.github.io/actions/runs/46683879167).
That run built/deployed the accepted doc-site, Playground, and spec revisions,
passed deployment-aware output and provenance checks, and passed the deployed
public smoke. Workspace PR
[#157](https://github.com/relgeo/workspace/pull/157) ingested the provider
artifact and appended
[`pages-deployment-46683879167.json`](../evidence/ledger/pages-deployment-46683879167.json)
to the evidence ledger. The release record remains `planned` only until its
separate manual UI smoke confirmation is recorded.
