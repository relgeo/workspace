# Audit aritmetika numerik ternormalisasi

## Kontrak dan implementasi

Rujukan normatif ada di [sistem tipe](../../spec/id/syntax/07-type-system.md),
[parameter](../../spec/id/syntax/08-parameters.md),
[derived](../../spec/id/syntax/10-derived.md), dan
[ekspresi](../../spec/id/syntax/12-expressions.md). Satuan resolusi dijelaskan
dalam [scene](../../spec/id/core/03-scene.md).

Baseline sebelum perubahan memakai workspace `792fbe2`, spec `e1b6484`,
Core `45e2e0b`, Flutter `5672a9d`, dan Playground `ae4d93d`. Gitlink revisi
implementasi tercatat di `docs/integration-baseline.json`.

| Jalur | Pemeriksaan dan hasil |
| --- | --- |
| [Core evaluator](../../core/src/evaluator.ts) dan [Flutter evaluator](../../flutter/lib/src/core/evaluator.dart) | Operasi numerik, literal, member, index, query, dan tag hasil memakai number. Domain fungsi dan batas query tetap diperiksa. |
| [Core fungsi](../../core/src/expression-contract.ts) dan [Flutter fungsi](../../flutter/lib/src/core/expression_contract.dart) | `pow` dan `^` setara, fungsi numerik menerima nilai ternormalisasi, hasil finite. |
| [Core unit](../../core/src/units.ts) dan [Flutter unit](../../flutter/lib/src/core/units.dart) | Panjang mengikuti target efektif, sudut memakai radian, persen memakai proporsi. `in` diterima di kedua runtime. |
| [Core parameter](../../core/src/resolver/values.ts) dan [Flutter resolver](../../flutter/lib/src/core/resolver.dart) | Default, profile, override, dan parameter lokal diperiksa pada jalur resolusi. Derived global dan lokal mengikuti hasil evaluator. |
| Language Service dan Playground | Diagnostic dan completion memakai kontrak bahasa, worker memakai Core. Suite consumer dan konformansi dijalankan lewat gate workspace. |
| CLI dan renderer SVG | [Tes consumer](../../scripts/check-normalized-arithmetic-consumers.mjs) memeriksa geometri derived, SVG, default `px`, dan `--unit mm`. |
| Flutter Workbench | [Tes ekspor](../../flutter/test/shared_normalized_arithmetic_test.dart) memeriksa ukuran geometri derived pada SVG. Snapshot spec disinkronkan dengan alat workspace. |
| Markdown dan MCP | Mengonsumsi Core atau corpus spec. Suite konsumen Markdown dan pemeriksaan workspace mencakup jalur integrasi yang tersedia. |

## Perubahan yang dapat diamati

Dengan `W = 10.8m` dan `D = 8.8m`, pada scene mm, `W * D` menghasilkan
`95040000` dan `W / 2` menghasilkan `5400`. Pada scene m, luas menjadi
`95.04`. Nilai tanpa unit mengikuti satuan resolusi efektif saat dipakai pada
field panjang. Untuk nilai luas m² yang stabil, gunakan
`(W / 1m) * (D / 1m)`. Scale presentasi tidak mengubah nilai model.

Sebelumnya perkalian dua length dan pembagian number dengan length ditolak.
Hasil yang dahulu bertag length sekarang bertag number. Normalisasi angle dan
percent sebelumnya dapat dipengaruhi satuan panjang scene. Pengaruh pada
pemanggil dan kebijakan rilis dicatat di
[Decision 13](../decisions/13-normalized-numeric-arithmetic-compatibility.md).
Pemilik menerima perubahan tag API dan koreksi normalisasi pada line `0.5.x`.
Uji langsung terhadap sumber Core terbit dan implementasi baru menunjukkan
`10mm * 2` berubah dari `length: 20` menjadi `number: 20`. Parameter
`percent: 50%` yang dikalikan 100 untuk lebar pada scene mm menghasilkan
sekitar 13,229 mm pada versi lama dan 50 mm pada versi baru.

Kontrak lama yang masih didukung diperiksa melalui fixture legacy dan suite
konformansi. API menerima tag `length` dari hook lama sebagai input numerik.
Pemanggil yang bergantung pada tag keluaran lama perlu menyesuaikan diri.

## Audit lanjutan resolver

Audit lanjutan menemukan tiga jalur yang belum tercakup oleh tes awal.

- Flutter kini menormalisasi konstanta object dan array secara rekursif,
  termasuk pembungkus `value`, sebelum member dan index dievaluasi.
- Core mempertahankan tipe nilai saat membaca member dan index. Array
  bertingkat dan boolean tetap memiliki tipe aslinya.
- Parameter numerik component memvalidasi literal sesuai tipe deklarasi,
  termasuk nilai yang tidak dipakai oleh geometri. `number` menolak suffix
  satuan, boolean, array, dan object pada input langsung. Hasil ekspresi
  numerik tetap dapat digunakan sesuai kontrak aritmetika.

Konversi panjang kini langsung melalui milimeter untuk menghindari pembulatan
tambahan pada perjalanan melalui piksel. Perbandingan tetap memakai nilai
numerik hasil normalisasi secara langsung. Aritmetika floating-point umum
masih memiliki keterbatasan presisi, misalnya `0.1 + 0.2 == 0.3`.

[Fixture resolver bersama](../../fixtures/normalized-arithmetic/resolver-cases.json)
mencakup 50 pemeriksaan per runtime, termasuk lima satuan scene, dan dijalankan
oleh [runner Core](../../scripts/run-normalized-resolver.mjs) serta tes Flutter.
Jalankan `pnpm run flutter:conformance` untuk menyiapkan fixture dan menguji
Flutter.

Gate integrasi lokal lulus 43/43. [Workspace Integration](https://github.com/relgeo/workspace/actions/runs/50751552947)
lulus pada `f3b55d5`, termasuk public registry dan Flutter Linux, macOS,
serta Windows. CI [Core](https://github.com/relgeo/core/actions/runs/50751545852)
dan [Flutter](https://github.com/relgeo/flutter/actions/runs/50751547884) lulus
masing-masing pada `3b61e07` dan `d861561`. Bukti ini mencakup revisi kode
tersebut. Publikasi npm dan promosi capability belum dilakukan untuk perbaikan.

### Audit lanjutan kedua

- Konstanta dengan beberapa field mempertahankan `value`, `type`, dan field
  lainnya. Pembungkus lama yang hanya memiliki `value` tetap didukung.
  [Spec constants](../../spec/id/syntax/09-constants.md) menjelaskan cara
  menulis object yang hanya memiliki field `value`.
- Dependensi parameter component kini membaca token ekspresi. Suffix unit,
  eksponen, nama member, dan string tidak dianggap referensi parameter.
  Siklus yang sesungguhnya tetap ditolak.
- Fixture resolver kini lulus 54/54 pada Core dan Flutter. Core lulus 630 tes
  dan Flutter lulus 880 tes. Snapshot spec dan analisis Flutter lulus.
- Kebijakan toleransi perbandingan belum diubah. Misalnya, kesetaraan
  `1.001m == 1001mm` dapat berbeda antar satuan scene akibat pembulatan
  floating-point. Kebijakan toleransi memerlukan keputusan tersendiri.
- [Workspace Integration](https://github.com/relgeo/workspace/actions/runs/50760132101)
  lulus pada `a65b938`. CI [spec](https://github.com/relgeo/spec/actions/runs/50760114003),
  [Core](https://github.com/relgeo/core/actions/runs/50760121276), dan
  [Flutter](https://github.com/relgeo/flutter/actions/runs/50760123388) juga lulus.
- Pemeriksaan mandiri lama `node scripts/check-flutter-platform-provenance.mjs`
  masih gagal pada tuple provenance historis. Pemeriksaan ini tidak dipanggil
  gate integrasi. Record historis tidak diubah dalam audit ini.

## Bukti lokal

- [Kasus bersama](../../fixtures/normalized-arithmetic/cases.json) memuat 76
  kasus nilai, tipe, unit, profile, override, component, dan error. Jalankan
  `pnpm run arithmetic:conformance` setelah build Core serta
  `pnpm run flutter:conformance` dengan SDK Flutter tersedia.
- Core lulus 630 tes. Pada audit lanjutan Flutter lulus 876 tes, termasuk
  50 pemeriksaan resolver baru, fixture bersama, dan ekspor. Suite Language
  Service sebelumnya lulus 108 tes.
- `pnpm run expression:conformance` lulus 269 pemeriksaan dan
  `pnpm run conformance:fixtures` lulus 1.250 pemeriksaan pada 54 fixture.
- `pnpm run spec:snapshot:check`, `pnpm run language-spec:check`, dan
  `pnpm run baseline:sync:check` memeriksa proyeksi spec dan baseline.
- `node scripts/check-normalized-arithmetic-consumers.mjs` memeriksa CLI dan
  SVG dalam dua mode unit setelah build package terkait.
- Gate integrasi lokal lulus 42/42 dengan Chrome lokal. Setelah itu contoh
  Playground ditambahkan dan lint, tes, serta build Playground lulus kembali.
- [Contoh Playground](../../playground/src/assets/examples/basics/06_normalized_arithmetic.yaml)
  diperiksa melalui CLI dan tes seluruh contoh pada worker.
- `dart analyze` dan `dart test` pada MCP lulus, termasuk 71 tes. MCP
  menggunakan kontrak dan adapter eksternal untuk semantik runtime.
- Flutter `dart format --output=none --set-exit-if-changed lib test` dan
  `flutter analyze --no-pub` lulus.

Bukti di atas adalah hasil lokal. CI hosted, registry npm, dan deployment
memerlukan bukti masing-masing. Hasil historis publikasi tetap berlaku untuk
revisi yang tercatat pada rilis tersebut.

## Audit integrasi lanjutan

Audit independen menemukan siklus palsu dalam graf, normalisasi parameter
terstruktur, pembacaan data sebagai geometri, tipe string dan boolean, validasi
profile Flutter, referensi konstanta, serta diagnostik yang belum konsisten.
Default numerik component dan satuan inci juga diselaraskan dengan kontrak.

- Graf memakai token ekspresi, mempertahankan referensi member dan ID turunan
  yang sah, serta mengabaikan literal dan metadata.
- Parameter object, point, dan array dinormalisasi secara rekursif. Override
  parsial memakai jalur seperti `dims.w` dan `pts[0][0]`.
- String bertipe dipertahankan, boolean string dikonversi, dan seluruh profile
  diperiksa dalam mode ketat.
- Deklarasi parameter lama dengan `default` dan metadata tetap didukung,
  termasuk di namespace bertingkat yang tidak memakai tipe eksplisit.
- Referensi konstanta tunggal diselesaikan menurut dependensi. Pembungkus
  `{value: p}` mempertahankan literal teks jika `p` adalah nama deklarasi.
- Diagnostik siklus dan ekspresi membawa kode, fase, serta jalur deklarasi.
  Default numerik component dapat berupa ekspresi. Sufiks DSL untuk inci adalah
  `in`, sedangkan `ip` tetap menjadi nama enum internal Flutter.

Reproduksi bersama ada di [fixture audit](../../fixtures/normalized-arithmetic/resolver-audit-cases.json).
Jalankan `node scripts/run-normalized-resolver.mjs` dan `pnpm run flutter:conformance`
untuk memeriksa kedua runtime. Kebijakan toleransi floating-point dan provenance
historis Flutter tetap berada di luar perubahan ini.

### Verifikasi perbaikan

- Core lulus 630/630 tes dan Flutter 912/912 tes. Resolver bersama lulus
  86/86 pemeriksaan, termasuk 32 pemeriksaan audit tambahan.
- Gate integrasi lokal lulus 43/43 dengan 35 tes browser dan 1.250
  pemeriksaan konformansi. Browser dijalankan dengan satu worker setelah
  pengujian paralel mengalami timeout.
- [Workspace Integration](https://github.com/relgeo/workspace/actions/runs/50777651818)
  lulus pada `d64f866`, termasuk pemeriksaan registry dan Flutter Linux,
  macOS, serta Windows. CI [Core](https://github.com/relgeo/core/actions/runs/50776132954),
  [Flutter](https://github.com/relgeo/flutter/actions/runs/50776135207), dan
  [spec](https://github.com/relgeo/spec/actions/runs/50773951671) lulus.
- Publikasi npm dan promosi capability untuk perubahan ini belum dilakukan.

### Audit cakupan component dan inferensi shorthand

Audit berikutnya menemukan dependensi global yang dipakai oleh `derived`,
default parameter, dan `exports` component belum masuk graf instance. Nama
lokal juga dapat keliru menjadi dependensi global. Graf Core dan Flutter kini
memisahkan cakupan tersebut, termasuk component bertingkat. Referensi pada
`point.move.x` dan `point.move.y` ikut dipindai. Core mengenali shorthand
string sebagai panjang atau sudut hanya jika seluruh nilainya merupakan
literal numerik bersatuan yang valid.

[Fixture audit bersama](../../fixtures/normalized-arithmetic/resolver-audit-cases.json)
mencakup urutan deklarasi, shadowing, default yang dioverride, siklus nyata,
dan shorthand. Dua temuan di luar aritmetika dicatat dalam
[audit terpisah](./path-join-and-point-attributes.md).

Pemindaian parameter component membedakan referensi parameter lokal dari
nama global dan mempertahankan teks di nilai object atau array sebagai literal.
Fixture mencakup default serta override dengan nama yang sama dengan objek
global untuk mencegah siklus palsu.

### Verifikasi cakupan component

- Core lulus 630/630 tes. Resolver bersama lulus 118/118 pada Core dan Flutter.
- Gate lokal lulus 43/43, termasuk 35 tes browser dan 1.250 pemeriksaan
  konformansi.
- [Workspace Integration](https://github.com/relgeo/workspace/actions/runs/50785357652/attempts/2)
  lulus pada `bb3f89b` setelah job macOS yang semula dibatalkan sebelum mulai
  dijalankan ulang. CI [Core](https://github.com/relgeo/core/actions/runs/50785280242)
  dan [Flutter](https://github.com/relgeo/flutter/actions/runs/50785286676) lulus.
