# Rencana 22 — Aritmetika numerik setelah normalisasi satuan

**Status** Implementasi dan perbaikan audit cakupan lulus CI hosted pada
revisi `bb3f89b`. Publikasi dan promosi capability
masih mengikuti keputusan rilis. Lihat [audit](../audits/22-normalized-numeric-arithmetic.md)
dan [keputusan kompatibilitas](../decisions/13-normalized-numeric-arithmetic-compatibility.md).

**Target DSL** `0.5`

**Koordinasi** `relgeo/workspace`

**Sumber masalah** Diskusi evaluasi vs satuan pada dokumen lokal `.internal/masalah/evaluasi-vs-satuan.md`. Ringkasan reproduksi tercatat pada bagian 2.

**Terkait** [Rencana 02](./02-contract-versioning.md), [Rencana 04](./04-shared-conformance-fixtures.md), [Rencana 15](./15-end-to-end-workflow-automation.md), [Rencana 21](./21-expression-functions-contract-and-conformance.md), [sistem tipe](../../spec/id/syntax/07-type-system.md), [ekspresi](../../spec/id/syntax/12-expressions.md).

## 1. Tujuan

Pengguna dapat menulis rumus ukuran langsung, termasuk `W * D` dan
`W * D * H`, dengan nilai panjang yang sudah dinormalisasi. Hasil ekspresi
numerik adalah `number`. Ketika angka tersebut digunakan pada field panjang
geometri, angka dibaca dalam satuan scene. Deklarasi parameter tetap mendukung
`length` untuk validasi input, konversi, dan kontrol editor.

RelGeo tidak menambahkan tipe `area`, `volume`, atau sistem dimensi turunan.
Pengguna menentukan makna hasil berdasarkan rumus dan konteks. Rencana ini
mencakup spec, kedua evaluator, resolver, konsumen, dan bukti kompatibilitas.

## 2. Baseline dan masalah yang direproduksi

Pada audit awal, Core dan Flutter sama-sama menolak `length * length` dan
`number / length`. Keduanya menerima `length * number` serta
`length / number` sebagai `length`, dan `length / length` sebagai
`number`. Penambahan panjang dan angka memakai angka dalam satuan scene.
Nilai `W ^ 2` diterima sebagai `number`, sedangkan `pow(W, 2)` ditolak.

Contoh yang diuji dengan `W = 10.8m`, `D = 8.8m` dan `scene.unit: mm`.

| Ekspresi | Saat audit | Hasil target |
| --- | --- | --- |
| `W * D` | Ditolak | `95040000` sebagai number |
| `W * D * H`, H = 3m | Ditolak | `285120000000` sebagai number |
| `W * 2` | `21600`, length | `21600`, number |
| `W / D` | `1.2272727…`, number | Nilai numerik tetap sama |
| `(W / 1m) * (D / 1m)` | `95.04`, number | Nilai numerik tetap sama |
| `n + 1 + 1m`, n = 10 | `1011`, length | `1011`, number |
| `min(W * 2, D)` | `8800`, length | `8800`, number |

Sumber utama adalah [evaluator Core](../../core/src/evaluator.ts),
[evaluator Flutter](../../flutter/lib/src/core/evaluator.dart),
[fungsi Core](../../core/src/expression-contract.ts) dan
[fungsi Flutter](../../flutter/lib/src/core/expression_contract.dart).
[Derived values](../../spec/id/syntax/10-derived.md) masih menjanjikan inferensi
length untuk `diameter / 2`. Perubahan tipe hasil perlu dicatat dan diuji,
termasuk bagi pemakai API bertipe.

Temuan tambahan yang perlu ditangani pada jalur normalisasi

- Literal persentase saat ini dapat terbaca sebagai length dan berubah mengikuti
  satuan scene. Parameter angle dan percent juga perlu diuji terpisah dari literal
  karena jalur normalisasinya berbeda. Pada probe scene mm, parameter
  `90deg` terbaca sekitar 0,4156 dan `50%` sekitar 0,1323. Nilai targetnya
  masing-masing π/2 dan 0,5. Perbaikan ini dapat mengubah hasil dokumen lama
  yang memakai nilai tersebut dan perlu dicatat dalam audit kompatibilitas.
- Literal `1in` diterima Dart, sementara tokenizer Core yang diperiksa menolaknya.
- `pow` dan operator `^` memiliki pemeriksaan tipe yang berbeda.

Audit awal berupa probe evaluator dan resolver. Cakupan tes lengkap serta
perbedaan lain harus diperiksa pada Tahap 0.

## 3. Kontrak target

### 3.1 Normalisasi dan hasil

1. Panjang eksplisit dikonversi ke satuan scene sebelum dipakai dalam ekspresi.
   Tanpa `scene.unit`, gunakan `px`. Opsi API `targetUnit` saat ini mengganti
   satuan resolusi. Pertahankan perilaku ini dan dokumentasikan bahwa seluruh
   angka hasil normalisasi mengikuti satuan resolusi efektif tersebut.
2. Bilangan tanpa satuan tetap angka biasa dalam aritmetika. Misalnya
   `10 * 2` menghasilkan `20`. Dalam scene mm, `10 + 1m` menghasilkan `1010`.
3. Hasil evaluasi numerik, termasuk literal panjang, referensi panjang, hasil
   aritmetika, fungsi matematika, dan query panjang, dinyatakan sebagai
   `number`. Tipe deklarasi parameter tetap dipertahankan untuk validasi dan
   antarmuka. Hasil nonnumerik seperti point, boolean, string, array, dan object
   mempertahankan tipenya.
4. Saat number dipakai di field panjang, nilainya dibaca dalam satuan resolusi
   efektif. Ukuran harus tetap memenuhi batas field, misalnya radius positif.
   Field jumlah, indeks, dan parameter lintasan tetap memeriksa domainnya.
5. Untuk perkalian atau pangkat panjang, angka hasil mengikuti pangkat satuan
   scene. Tidak ada pelacakan dimensi otomatis. `W * D` pada scene mm bermakna
   mm² dan `W * D * H` bermakna mm³ bila ketiganya panjang.
6. `scene.scale` dan `view.scale` tidak mengubah nilai model atau hasil
   evaluasi. Transformasi objek tetap berlaku sesuai kontrak query geometri.
7. Jika pemanggil secara eksplisit memberi `targetUnit`, gunakan satuan itu
   secara konsisten pada resolusi dan hasil. CLI saat ini memilih `px` jika
   `--unit` tidak diberikan. Pertahankan default CLI pada rencana ini dan
   jelaskan cara memilih `--unit mm` untuk hasil numerik dalam mm. Uji perilaku
   tanpa override, dengan override, dan dengan default CLI.

Contoh dalam scene mm

~~~yaml
scene:
  unit: mm
parameters:
  n: { type: number, default: 10 }
  W: { type: length, default: 10.8m }
  D: { type: length, default: 8.8m }
  H: { type: length, default: 3m }
derived:
  a: n + 1 + 1m
  luas: W * D
  volume: W * D * H
  keliling: 2 * (W + D)
objects:
  kotakA:
    type: rect
    size: [a, n]
~~~

`a` bernilai 1011. Kotak mempunyai lebar 1011mm dan tinggi 10mm.
Dalam scene cm, `a` bernilai 111 dan kotak berukuran 111cm × 10cm.
Angka tanpa satuan tidak otomatis dikonversi ketika `scene.unit` diganti.

### 3.2 Operator dan fungsi

| Operasi | Kontrak target |
| --- | --- |
| `+`, `-`, `*`, `/` | Terima operand numerik yang telah dinormalisasi. Hasil number. Pembagi nol ditolak. |
| `%` | Sisa dengan pembagian terpotong menuju nol. Hasil number, pembagi nol ditolak. Literal persentase tetap dikenali terpisah. |
| `^` dan `pow` | Semantik numerik yang sama, hasil real finite. Tolak domain tidak sah dan hasil non-finite. |
| `min`, `max`, `abs`, `clamp`, `round`, `floor`, `ceil` | Terima nilai numerik yang sudah dinormalisasi, hasil number. Pembulatan mengikuti satuan hasil normalisasi. Aturan tie dan batas clamp mengikuti kontrak v0.5. |
| `sqrt` | Akar numerik hasil normalisasi. Tolak masukan di luar domain real. |
| `sin`, `cos`, `tan` | Argumen numerik dibaca sebagai radian. Literal dan parameter sudut dinormalisasi ke radian. Pertahankan batas singularitas `tan`. |
| Perbandingan | Bandingkan nilai numerik yang sudah dinormalisasi. Pertahankan aturan boolean, string, dan short-circuit yang sudah berlaku. |

Gunakan kontrak arity fungsi yang ada. Semua hasil numerik harus finite sebelum
masuk ke resolver atau serialisasi. Nilai boolean, string, dan objek tidak
dikonversi diam-diam menjadi angka. Operasi string tetap memakai fungsi string
yang telah ditetapkan. Pertahankan presedensi, asosiasi, aturan pembulatan,
dan diagnostik yang tidak terdampak.

Persentase `50%` berarti `0.5`. Sudut `90deg` berarti `π/2` radian.
Normalisasi keduanya tidak bergantung pada satuan panjang scene. Terapkan
aturan yang sama pada literal, parameter, profile, override, dan derived.
Bedakan literal `50%` dari operator sisa `5 % 3`. Pertahankan sintaks sisa
tanpa spasi yang telah valid. Gunakan `50% * W` untuk literal dan
`5 % 3` untuk sisa. Jika tanda `%` langsung diikuti operand numerik
seperti `5%3`, baca sebagai sisa. Untuk sisa dengan operand bertanda
atau identifier gunakan pemisah, misalnya `5 % -3` dan `5 % n`. Uji
kasus batas token agar kedua runtime membaca ekspresi yang sama. Satuan panjang aktif
`px`, `mm`, `cm`, `m`,
dan `in` harus diterima konsisten oleh kedua tokenizer.

### 3.3 Batas konteks

- `parameters` dan `params` tetap mengikuti deklarasi tipe, profile, default,
  dan override. Validasi `number` tidak menerima suffix satuan pada input
  deklarasi yang memang mensyaratkan number. Nilai `length` tetap dapat
  memiliki unit eksplisit.
- `derived` global dan lokal component memakai aturan numerik yang sama.
  Referensi berantai, member, index, serta hasil query geometri harus konsisten
  pada jalur scalar awal dan jalur resolusi graph terpadu.
- `length(path)`, `distance`, `width`, dan query panjang lain menghasilkan
  number dalam satuan resolusi. `area` menghasilkan number dalam satuan
  kuadrat. Signature dan validasi jenis objek tetap berlaku.
- Argumen numerik query seperti `pointAt` dan `tAtLength` memakai nilai
  numerik hasil evaluasi. Domain `t`, jarak, batas lintasan, dan degenerasi
  tetap diperiksa. Kontrak ini memungkinkan angka yang berasal dari panjang
  dipakai sebagai `t` bila nilainya masuk domain. Dokumentasikan konsekuensinya.
- Angka hasil perkalian panjang yang dipakai sebagai radius akan dibaca sebagai
  panjang menurut konteks radius. Evaluator tidak memeriksa kesesuaian dimensi.
  Pengguna perlu menulis rumus yang sesuai. Jelaskan hal ini dalam contoh.
- Mode presentasi, renderer, export, dan skala tidak boleh mengubah rumus model.
  Surface yang mengonsumsi geometri memakai hasil resolver masing-masing.

## 4. Kompatibilitas dan batas perubahan

### 4.1 Nilai dan tipe

Nilai numerik ekspresi lama yang valid harus tetap sama dalam toleransi
floating-point yang disepakati. Tipe hasil evaluasi numerik berubah menjadi
`number`, termasuk ekspresi yang dahulu menghasilkan `length`. Perubahan ini
terlihat pada inferensi `derived`, API `evaluateExpressionTyped` dan
`Evaluator.evaluateTyped`, serta fungsi yang sebelumnya membedakan length dan
number. Periksa seluruh pemakai tag tipe sebelum mengubahnya.

Fungsi seperti `min(W * 2, D)` harus tetap menghasilkan nilai numerik yang sama.
`min(W, 2)` kini sah dan membandingkan angka dalam satuan resolusi efektif.
Validasi yang sebelumnya menolak operasi numerik boleh menerima hasil baru sesuai
kontrak ini. Penolakan boolean, string, object, domain salah, pembagi nol, dan
hasil non-finite tetap berlaku.

### 4.2 Pengukuran dan perubahan satuan

Hasil number luas dan volume berubah mengikuti pangkat satuan resolusi. Contoh
`W * D` menghasilkan `95040000` dalam mm² dan `95.04` dalam m². Untuk memperoleh
angka dalam m² pada scene mm, pengguna dapat menulis
`(W / 1m) * (D / 1m)`. Rasio `W / D` tetap sama saat satuan panjang berubah.

Angka hasil luas yang dimasukkan ke field radius akan ditafsirkan sebagai
panjang dalam satuan resolusi. RelGeo tidak dapat memeriksa kesesuaian dimensi
rumus tersebut. Dokumentasikan contoh pemakaian yang benar dan risiko ini.
Pembulatan mengikuti angka setelah normalisasi sehingga `round(10.5mm)`
dapat berbeda ketika satuan resolusi berubah.

### 4.3 Versi dan rilis

Targetnya DSL v0.5. Perubahan numerik hasil dari perbaikan percent/angle dan
perubahan tag API perlu diaudit terpisah dari perluasan operasi yang dahulu
gagal. Rekam hasil sebelum/sesudah pada fixture. Periksa kontrak v0.4 dan
consumer API eksternal. Pertahankan perilaku versi lama yang dijanjikan.
Jika tag API lama perlu dipertahankan, sediakan jalur kompatibilitas yang
teruji dan terdokumentasi untuk pemakai tag tersebut.

`evaluateExpressionTyped` diekspor oleh Core dan tag hasilnya adalah bagian
API yang dapat diamati. Perlakukan perubahan tag `length` menjadi `number`
sebagai perubahan API yang breaking bagi pemakai yang membaca tag. Pada Tahap
0 inventarisasi pemakai dan pada Tahap 5 uji dampaknya. Jika tag lama
dipertahankan melalui adapter kompatibilitas, uji kontrak adapter secara terpisah
dan dokumentasikan cara migrasinya. Hasil evaluator baru tetap `number`.

Klasifikasi rilis mengikuti Rencana 02 dan matriks kompatibilitas. Jangan
menandai `patch-compatible` hanya karena angka lama sama. Bila kontrak API
publik tetap berubah secara breaking, gunakan jalur keputusan dan versioning
yang berlaku sebelum publikasi. Target DSL rencana ini tetap v0.5. Rencana
ini tidak menerbitkan paket atau mengubah record rilis historis.

## 5. Matriks pengujian wajib

Semua angka berikut memakai toleransi relatif dan absolut yang dinyatakan pada
fixture. Nilai integer kecil dapat diperiksa tepat. Uji dengan scene mm dan m,
serta minimal satu scene cm atau in. Gunakan nilai yang setara secara fisik.

| Kelompok | Contoh dan hasil yang diharapkan |
| --- | --- |
| Normalisasi | Pada scene mm, `1m = 1000`, `1cm = 10`, `1in = 25.4`, dan `1px = 25.4/96`. Dalam m: `1mm = 0.001`. |
| Angka dan panjang | `n + 1 + 1m` dengan n=10 menghasilkan 1011 pada mm dan 12 pada m. Hasil keduanya bertipe number. |
| Operasi lama | `W * 2`, `2 * W`, `W / 2`, `W / D`, `W + D`, dan `W + 2` mempertahankan angka lama. |
| Luas dan volume | W=10.8m, D=8.8m, H=3m. Pada mm `W * D = 95040000` dan `W * D * H = 285120000000`. Uji permutasi, tanda kurung, dan derived perantara. |
| Campuran unit | `10m * 1mm` menghasilkan 10000 pada mm dan 0.01 pada m. `W * D / W` menghasilkan nilai numerik D ketika W bukan nol. |
| Fungsi | `W ^ 2` dan `pow(W, 2)` sama. Uji `sqrt(10mm * 10mm)`, min/max campuran, clamp, abs, round/floor/ceil, dan fungsi bertingkat. |
| Sudut dan persen | `50% = 0.5`, `50% * 10mm = 5` pada mm, `sin(90deg) ≈ 1`. Uji literal dan parameter typed, profile, override, serta scene berbeda. |
| Sisa dan domain | `-5 % 3 = -2`. Uji token persentase berdekatan dengan operator, pembagi nol, akar negatif, pangkat tak sah, overflow, dan tan pada singularitas. |
| Konteks geometri | `size: [a, n]` memakai angka sebagai panjang scene. Uji radius, koordinat, transform, constraint, sheet/view, dan batas positif atau finite yang relevan. |
| Referensi | Parameter, constant, derived global/lokal component, property objek, index/member, query `length`/`area`, rantai serta siklus dependency. |
| Validasi negatif | String, boolean, point, array dan object dalam aritmetika ditolak. Uji input parameter salah tipe, unit tak dikenal, literal rusak, dan diagnostik path/phase. |
| Kompatibilitas | Fixture lama, API typed, ekspresi query, output SVG/CLI, profil dan override. Uji tanpa targetUnit, dengan targetUnit, dan default CLI. Uji dokumen legacy yang masih didukung. |

Uji hasil numerik **dan** tag hasil. Bandingkan nilai semantik scene, bukan
sekadar keberhasilan parse. Gunakan toleransi yang sama di TypeScript dan Dart,
termasuk penanganan `-0`. Untuk jumlah besar, pakai toleransi relatif agar
galat konversi floating-point tidak menjadi kegagalan palsu.

## 6. Tahapan pelaksanaan

### Tahap 0 — Audit dan baseline

- [x] Catat revisi spec, Core, Flutter, dan consumer. Simpan hasil probe serta
  perintah reproduksi. Jangan mengubah source saat mengumpulkan baseline.
- [x] Inventarisasi semua operasi dan fungsi yang memeriksa tag length/number,
  termasuk `evaluateTyped`, query numerik, akses member/index, dan resolver
  derived global serta component.
- [x] Periksa normalisasi literal, deklarasi parameter, konstanta terstruktur,
  profile, override, `targetUnit`, dan default CLI pada kedua runtime.
- [x] Inventarisasi penggunaan API typed serta fixture yang mengunci tipe lama.
  Pisahkan perubahan angka, perubahan tag, dan operasi yang dahulu gagal.
- [x] Periksa jalur v0.4 dan kontrak yang masih didukung. Catat strategi
  kompatibilitas dan klasifikasi rilis sesuai bagian 4.

### Tahap 1 — Amendemen spec dan contoh normatif

- [x] Amendemen `spec/id/core/03-scene.md` serta bab 7 dan 12 pada
  `spec/id/syntax/`. Nyatakan aturan normalisasi, hasil number, operator,
  fungsi numerik, dan batas konteks.
- [x] Selaraskan bab 10 tentang inferensi derived serta bab query geometri
  dan dokumentasi parameter/konstanta yang menyebut tipe hasil. Pertahankan
  aturan deklarasi, struktur, dan validasi input.
- [x] Nyatakan unit angle/percent, pembulatan, sisa, domain fungsi, hasil
  non-finite, dan perilaku override unit. Periksa contoh dari bab lain yang
  masih menyatakan `length * length` invalid.
- [x] Tambahkan contoh positif dan negatif dengan hasil numerik eksplisit.
  Catat perubahan yang dapat diamati pada API typed dan dokumen lama.

### Tahap 2 — Fixture dan evaluator

- [x] Buat fixture aritmetika bersama di `fixtures/` dengan input, unit,
  hasil angka, tipe, serta error yang diharapkan. Perluas runner agar Core dan
  Flutter memakai kasus yang sama. Staging Flutter mengikuti
  `scripts/stage-flutter-fixtures.mjs`.
- [x] Ubah `core/src/evaluator.ts` dan
  `flutter/lib/src/core/evaluator.dart` agar operasi numerik menghasilkan
  number secara konsisten. Pertahankan prioritas, short-circuit, dan error
  terstruktur. Jangan mengubah boolean/string menjadi angka.
- [x] Selaraskan `expression-contract` TypeScript dan Dart untuk fungsi
  matematika, domain, finite checks, serta kesetaraan `pow` dan `^`.
- [x] Perbaiki tokenizer dan normalisasi satuan yang terkait. Bedakan unit
  panjang, sudut, persentase, dan operator sisa. Uji nilai literal dan nilai
  parameter pada beberapa satuan scene.

### Tahap 3 — Resolver dan validasi

- [x] Perbarui inferensi dan penyimpanan tipe pada
  `core/src/resolver/values.ts`, `core/src/resolver/eval-context.ts`,
  `core/src/resolver/index.ts` dan jalur setara
  `flutter/lib/src/core/resolver.dart`. Periksa juga derived lokal component.
- [x] Pastikan `parameters`/profile/override tetap divalidasi menurut deklarasi.
  Audit validator literal, array/object, member/index dan konversi nilai
  deklarasi agar satuan tidak hilang atau dikonversi dua kali.
- [x] Periksa semua field geometri yang membaca hasil evaluasi, termasuk
  placement, ukuran, radius, transform, constraint, sheet/view, repeat,
  offset/sweep, Boolean dan component target. Pertahankan batas domain field.
- [x] Periksa query numerik dan fungsi yang selama ini bergantung pada
  `length` dan `number`. Pertahankan validasi jenis geometri dan batas parameter
  `[0,1]` untuk query lintasan.
- [x] Tambahkan regresi untuk dokumen lama serta hasil derived bertingkat,
  termasuk referensi query dan deteksi siklus.

### Tahap 4 — Konsumen dan dokumentasi

- [x] Periksa schema, diagnostik, hover, dan completion Language Service.
  Hapus pesan yang menyatakan perkalian panjang tidak sah. Jangan menghapus
  validasi deklarasi input atau batas field.
- [x] Uji Playground melalui worker Core dan Flutter Workbench melalui evaluator
  Dart. Periksa kontrol input length, pembaruan nilai saat profile/override
  berubah, serta tampilan error. Tidak perlu evaluator aritmetika terpisah di UI.
- [x] Uji CLI dengan dan tanpa `--unit`, renderer SVG serta exporter Flutter
  pada geometri yang memakai derived. Periksa output terukur dan metadata
  semantik yang relevan. Audit Markdown/remark dan MCP sebagai konsumen Core
  atau corpus spec, dengan tes terarah bila jalurnya terdampak.
- [x] Perbarui contoh Playground, dokumentasi penggunaan, katalog bahasa dan
  snapshot spec Flutter melalui `pnpm run spec:snapshot:sync`, lalu periksa
  digest. Hindari mengedit snapshot hasil sinkronisasi secara manual.
- [x] Catat perubahan API typed dan semantik normalisasi pada catatan migrasi.
  Pertahankan contoh rumus konversi m²/m³ yang eksplisit.

### Tahap 5 — Verifikasi dan integrasi

- [x] Jalankan tes Core, Flutter, dan Language Service, termasuk regresi negatif
  dan fixture bersama. Perbarui expected lama hanya setelah perubahan
  dibandingkan dengan kontrak target.
- [x] Jalankan `pnpm run expression:conformance`,
  `pnpm run conformance:fixtures`, `pnpm run flutter:conformance`,
  `pnpm run spec:snapshot:check`, `pnpm run language-spec:check` dan
  pemeriksaan vocabulary/katalog yang relevan. Tambahkan runner aritmetika
  khusus ke gate integrasi bila runner yang ada belum mencakup matriks ini.
- [x] Jalankan build/lint package TypeScript, analisis Flutter, dan tes CLI,
  renderer, Playground serta consumer yang terdampak. Catat perintah, revisi,
  hasil, dan keterbatasan bukti.
- [~] Ikuti Rencana 15 untuk CI child, sinkronisasi gitlink, integrasi root,
  pemeriksaan registry publik, dan refresh consumer bila paket berubah.
  Gitlink dan gate lokal sudah diperiksa. Publikasi npm dan promosi capability
  menunggu kebijakan rilis dan bukti masing-masing.
- [~] Setelah seluruh bukti tersedia, tandai tahap yang selesai dan tautkan
  run/PR/record rilis yang relevan. Pisahkan bukti lokal, CI, registry, dan Pages.

#### Bukti verifikasi

- Audit kedua memperbaiki konstanta dengan field `value` dan urutan
  dependensi parameter component. Spec dan snapshot Flutter diperjelas.
  Regresi resolver lulus 54/54 per runtime, Core 630/630, dan Flutter 880/880.
  Kebijakan toleransi floating-point masih terpisah. [Workspace CI](https://github.com/relgeo/workspace/actions/runs/50760132101),
  [spec](https://github.com/relgeo/spec/actions/runs/50760114003),
  [Core](https://github.com/relgeo/core/actions/runs/50760121276), dan
  [Flutter](https://github.com/relgeo/flutter/actions/runs/50760123388) lulus.
  Commit berikutnya hanya mencatat bukti ini.

- Audit lanjutan memperbaiki konstanta terstruktur Flutter, index bertingkat
  Core, dan validasi tipe numerik component pada kedua runtime. Regresi
  resolver bersama lulus 50/50 pada masing-masing runtime. Core lulus 630 tes
  dan Flutter lulus 876 tes.
- Konversi panjang langsung menghindari pembulatan tambahan melalui piksel.
  Perbandingan tetap numerik, dengan keterbatasan floating-point umum yang
  dijelaskan dalam audit.
- Gate integrasi lokal lulus 43/43. [Workspace Integration](https://github.com/relgeo/workspace/actions/runs/50751552947)
  lulus pada `f3b55d5`, termasuk public registry dan Flutter Linux, macOS,
  serta Windows. [Core `3b61e07`](https://github.com/relgeo/core/actions/runs/50751545852)
  dan [Flutter `d861561`](https://github.com/relgeo/flutter/actions/runs/50751547884)
  juga lulus CI. Commit berikutnya hanya mencatat bukti ini.

- Gate awal lulus 42/42. Core 630 tes, Flutter 826 tes, dan 76 kasus
  aritmetika bersama lulus. Detail perintah ada di [audit](../audits/22-normalized-numeric-arithmetic.md).
- [Workspace Integration](https://github.com/relgeo/workspace/actions/runs/50744108918)
  lulus pada `b621d8b`, termasuk gate lokal, public registry, dan Flutter
  Linux, macOS, serta Windows. [PR workspace](https://github.com/relgeo/workspace/pull/747)
  masih draft.
- CI child lulus pada [spec `fa38cc6`](https://github.com/relgeo/spec/pull/5),
  [Core `e97aa79`](https://github.com/relgeo/core/pull/7),
  [Flutter `fc870e9`](https://github.com/relgeo/flutter/pull/9), dan
  [Playground `eed0895`](https://github.com/relgeo/playground/pull/15).
- Contoh Playground juga diuji dengan Core `0.5.7` yang sudah terbit.
  Gate public registry membuktikan kompatibilitas terhadap paket terbit saat
  pengujian. Perubahan API baru belum dipublikasikan ke npm. Pages tidak
  dipromosikan dari draft PR ini.

#### Audit integrasi lanjutan

- [x] Perbaiki graf dependensi, normalisasi terstruktur, tipe scalar,
  validasi profile, referensi konstanta, dan diagnostik pada Core serta Flutter.
- [x] Selaraskan default ekspresi component dan satuan `in` dengan spec.
- [x] Tambahkan [fixture regresi bersama](../../fixtures/normalized-arithmetic/resolver-audit-cases.json)
  dan catat cakupannya dalam [audit](../audits/22-normalized-numeric-arithmetic.md).
- [x] Catat hasil gate integrasi dan CI hosted pada revisi perubahan ini.
  Gate lokal lulus 43/43. [Workspace Integration](https://github.com/relgeo/workspace/actions/runs/50777651818)
  lulus pada `d64f866`, termasuk Flutter Linux, macOS, dan Windows.
  [Core](https://github.com/relgeo/core/actions/runs/50776132954),
  [Flutter](https://github.com/relgeo/flutter/actions/runs/50776135207), dan
  [spec](https://github.com/relgeo/spec/actions/runs/50773951671) juga lulus CI.
  Publikasi npm dan promosi capability tetap menunggu keputusan rilis.

#### Audit cakupan component

- [x] Perbaiki dependensi global dan prioritas nama lokal di Core dan Flutter.
- [x] Sertakan `point.move.x` dan `point.move.y` dalam graf serta perbaiki
  inferensi shorthand string Core.
- [x] Tambahkan regresi bersama dan catat [dua gap terpisah](../audits/path-join-and-point-attributes.md).
- [x] Catat hasil gate dan CI untuk revisi perbaikan ini. Gate lokal lulus
  43/43 dan resolver bersama 118/118 pada kedua runtime.
  [Workspace Integration](https://github.com/relgeo/workspace/actions/runs/50785357652/attempts/2)
  lulus setelah job macOS yang dibatalkan sebelum mulai dijalankan ulang.
  [Core](https://github.com/relgeo/core/actions/runs/50785280242) dan
  [Flutter](https://github.com/relgeo/flutter/actions/runs/50785286676) lulus CI.

## 7. Kriteria selesai

1. Pengguna dapat menulis `W * D`, `W * D * H`, dan `n + 1 + 1m` pada DSL
   v0.5 dengan hasil numerik sesuai satuan resolusi.
2. Semua hasil numerik evaluasi konsisten pada Core dan Flutter, termasuk
   tag number, literal unit, fungsi, referensi, dan kasus gagal.
3. Pemakaian hasil pada field panjang mengikuti satuan resolusi dan validasi
   field tetap berjalan. Perilaku versi lama serta perubahan API terukur.
4. Spec aktif, contoh, snapshot, dan diagnostik sinkron. Tes lintas surface
   lulus pada revisi yang tercatat.
5. Record kompatibilitas dan rilis mencerminkan dampak aktual. Status
   implementasi, CI, dan publikasi dicatat terpisah.

## 8. Di luar cakupan

- Tipe dimensional baru seperti `area`, `volume`, atau sistem inferensi
  eksponen satuan otomatis.
- Sintaks konversi baru seperti `toUnit`, editor formula baru, atau perubahan
  skala tampilan/export.
- Mengubah hasil historis atau mengklaim rilis yang belum dilakukan.
