# Rencana 19 — Perluasan Kontrak Boolean dan Dukungan Lintas Surface

**Status:** arah produk dan semantik `result` disetujui untuk DSL v0.5.
Pemilik produk secara eksplisit memilih satu kali perluasan kontrak pra-adopsi
pada line `0.5.x`, walaupun default hasil berubah dan dapat memengaruhi consumer
yang ada. Tidak ada kenaikan compatibility line; perubahan harus dikonformasikan
dan dirilis bersama package/consumer terdampak. Kebijakan aproksimasi kurva dan
topology hole/near-tangent kini sudah diputuskan dan masuk spec; implementasi
serta parity lintas consumer masih harus ditutup. Implementasi lokal telah dimulai;
rencana belum selesai dan belum dipromosikan atau dirilis.

**Tanggal:** 2026-12-14

**Pemilik keputusan produk:** Agus Made

**Owner koordinasi:** `relgeo/workspace`
**Terkait:** [Rencana 02 — Contract Versioning](./02-contract-versioning.md),
[Rencana 04 — Shared Conformance Fixtures](./04-shared-conformance-fixtures.md),
[Rencana 07 — Flutter Capability Promotion dan SVG Parity](./07-flutter-capability-promotion-and-svg-parity.md),
[Rencana 13 — Generated Language Spec Catalog](./13-generated-language-spec-catalog.md),
[Rencana 15 — Otomatisasi Workflow End-to-End](./15-end-to-end-workflow-automation.md),
[Rencana 18 — Perilaku Komponen pada Objek Target](./18-component-target-behaviors.md),
[Audit History vs Spec Aktif](../capability-map/language-specification/history-vs-active-spec-audit.md)

## Catatan progres implementasi

**Pembaruan 2026-12-19.** Delapan PR implementasi telah ter-merge dan CI main masing-masing lulus. Gitlink kandidat workspace kini mengacu pada revisi main tervalidasi. [Bukti CI main](../capability-map/geometry/boolean-main-ci-2026-12-19.md) mencatat revisi dan run. Gate workspace serta registry publik tetap harus lulus sebelum PR workspace digabung. Publikasi npm dan promosi capability masih ditunda.

CI kandidat lintas repo tersedia melalui workflow
`coordinated-candidate-integration.yml`. Untuk PR same-repository dengan nama
branch `codex/` yang sama, workflow mengambil head PR terbuka dari repo RelGeo
terdaftar dan membangun graph sementara untuk pengujian. Revisi persis dicatat
di artifact kandidat. Gitlink dan baseline yang dibuat selama job bersifat
sementara. Gate normal, sinkronisasi gitlink setelah CI main, dan bukti rilis
publik tetap berlaku. PR fork memakai gate normal. Workflow tidak menerbitkan
paket atau mempromosikan capability.

Pembaruan terakhir: **2026-12-18**. Status di bawah membedakan bukti lokal dari
promosi pada revisi terbit. Matriks Boolean telah diselaraskan untuk batas
lokal. Rilis npm ditunda untuk dilakukan pemilik. CI hosted, gitlink, dan
deployment masih memerlukan penerimaan revisi kandidat.
[Bukti CI graph kandidat](../capability-map/geometry/boolean-candidate-ci-2026-12-18.md) mencatat hasil hosted secara terpisah dari baseline main dan rilis publik.

Urutan transformasi Geometry 15.5 kini diterapkan pada resolver Core dan
Flutter. Anchor sumber clone tetap berada pada objek asal, termasuk saat clone
bertingkat. Renderer-SVG dan Flutter memberi ID tersendiri pada instance.
Fixture 54 mengunci perilaku tersebut. Gate lokal lulus **38/39 tahap** dengan
baseline strict menolak delapan submodule yang memiliki perubahan lokal.
Conformance **1250/1250** pada 54 fixture, Core **602/602**, Flutter **451/451**,
dan Playwright **34/34** lulus. Laporan lokal tersedia di
`.local/boolean-integration-transform-local-2026-12-18.json`.

Pembaruan lanjutan 2026-12-18 menambah 100 kasus komposisi dengan rotasi,
skala nonuniform, mirror, clone bertingkat, dan chaining. Uji 21 batas
sentuhan sejajar/miring memeriksa kedua urutan operand pada TypeScript dan
Flutter. Kontur kecil hasil irisan dapat dipakai kembali. Gate lokal lulus
38/39 dan suite Flutter lulus 447/447. Proyeksi mirror Flutter pada canvas dan
SVG juga telah diselaraskan dengan geometri. Rekonsiliasi klaim lama dan temuan
urutan transformasi dicatat di
[audit rekonsiliasi lokal](../capability-map/geometry/boolean-reconciliation-local-2026-12-18.md).

| Area | Progres dan bukti lokal | Yang masih harus ditutup |
|---|---|---|
| Kontrak Boolean `result` | Core v0.5 kini memakai `multi` sebagai default; `single` memilih `first` (default), `last`, indeks positif/negatif; kosong pada `multi` sah, kosong pada `single` tetap error. Core package tests: 598 lulus. | Strict/tolerant diagnostics harus dicocokkan pada semua consumer dan shared negative fixtures. |
| Urutan island | Geometry TS dan Flutter canonicalize ring/island dengan kunci pengurutan numerik yang sama. Fixture 34 dan 37 mengunci permutation; matriks menambah kasus island simetris dan XOR n-ary yang membatalkan hole sementara. Stress 288 kasus lulus pada dua proses baru per engine. | Platform CI lintas OS masih terbuka. |
| Flutter | Fixtures 34–53 dan matriks bersama menguji scene, SVG, dan diagnostics. Engine memisahkan kontur pada junction, mempertahankan hole saat ekspor, serta mengikuti urutan island canonical. Contoh bawaan kini memakai `base`/`tools` untuk `subtract`. Suite Flutter lokal lulus **451/451**, termasuk HTTP MCP loopback. | Golden diuji terpisah. UI penuh dan CI lintas platform masih terbuka. |
| Spec dan language service | Chapter Geometry 16.4 kini mendefinisikan semantik n-ary empat operasi serta mewajibkan semua kontur outer/hole operand Boolean dari semua closed shape menjadi simple ring; error model menetapkan `SELF_INTERSECTING_PATH` dan path operand. | Audit index/catalog dan contoh publik; pastikan claim/per-surface capability matrices hanya mempromosikan kombinasi yang benar-benar diuji. |
| Shared fixtures dan consumer TS | Root conformance lulus **1250/1250 assertion pada 54 fixture**. CLI memeriksa code, path, dan fase hasil normalisasi. Worker Playground memeriksa 31 batas matriks dan fixture runtime Boolean. Matriks tambahan membuktikan 600 hasil pada Core, SVG, dan Flutter. | Consumer yang dipublikasikan masih memerlukan bukti tersendiri. |
| Sampling, presisi, topology | Adaptive subdivision membatasi deviasi `0.01 mm` setelah transformasi. Uji mencakup kurva terarah, multi-unit, hole, dan toleransi `1e-7` unit scene. Batas jarak memakai koreksi pembulatan binary64 yang dibatasi. Stress 288 kasus membandingkan permutasi dan hasil dari dua proses baru per engine. | Bukti mencakup sampel lokal. Kurva ekstrem dan platform CI lain masih perlu bukti. |
| Keputusan teknis kurva dan topology | Adaptive subdivision, deviasi maksimum `0.01 mm`, hole strictly inside, dan determinisme near-tangent sudah diterapkan pada normalizer TypeScript/Core dan Flutter; fixture serta tes terarah lulus. Exporter Flutter mempertahankan hole pada rect agar parity semantic SVG tetap benar. Benchmark lokal tersedia. | Performa pada kontur besar/kurva ekstrem dan hosted CI lintas platform masih perlu dikerjakan. |
| Promosi dan release | Matriks Boolean telah diselaraskan untuk batas bukti lokal. [Verifikasi Tahap 6](../capability-map/geometry/boolean-stage-6-local-2026-12-18.md) mencatat gate lokal dan registry. | CI kandidat, gitlink, package revisions dan deployment menunggu revisi terbit. Rilis npm ditunda untuk pemilik. |

Riwayat pemeriksaan sebelum fixture 46: `pnpm -r test` lulus di seluruh paket TypeScript
(Core 597, Geometry 98, renderer-SVG 138, language-service 105, CLI 40,
remark-relgeo 22, remark-relgeo-hl 15, Playground 152, dan doc-site assertions);
`pnpm -r lint`, `language-spec:check`, capability catalog, compatibility check
(301 assertions), spec snapshot sync/check/test, diagnostics-contract check,
root conformance (**1021/1021** assertion pada 45 fixture), serta `git diff
--check` lulus. Flutter shared v0.5 conformance lulus **12/12** dan Flutter
diagnostic-contract tests lulus **2/2**; `flutter analyze` bersih; tes unit
`clipper_test.dart`, `resolver_test.dart`, dan `svg_exporter_contract_test.dart`
juga lulus **67/67**. Full Flutter suite terakhir dijalankan sebelum tes shared
fixture 40–45 ditambahkan: 383 dari 390 lulus, sedangkan 7 timeout
`pumpAndSettle` pada tes UI/window umum. Setelah fixture 40–45, seluruh 14 tes
shared conformance dan diagnostic yang relevan lulus. Bukti ini lokal, belum
mewakili CI, release, atau promosi capability lintas repo.

Pemeriksaan lokal terbaru setelah fixture 46 dan contoh Playground v0.5:
root conformance **1035/1035** pada 46 fixture, seluruh 153 tes Playground pada
22 file, `language-spec:check`, Flutter diagnostic catalog, dan snapshot check
(35 dokumen; SHA-256 tercatat di audit lokal) lulus. Snapshot Flutter disinkronkan
setelah amendemen spec canonical island. Riwayat angka di paragraf sebelumnya
tetap dipertahankan agar tidak menyamarkan urutan pemeriksaan. Full Flutter
suite yang dijalankan ulang kemudian menyelesaikan **392 tes dan 7 gagal karena
timeout `pumpAndSettle` pada test UI/window**, bukan fixture Boolean; karena itu
suite Flutter penuh masih belum hijau. Rincian ada di audit lokal.

Pembaruan 2026-12-14 untuk aturan self-intersection: amendemen spec Geometry
16.4, Core 5.5, dan error model telah disinkronkan ke Flutter spec snapshot;
`language-spec:check`, snapshot check, diagnostics contract check, Geometry dan
Core `tsc --noEmit`, serta `git diff --check` lulus. Node bawaan Codex gagal
memuat binary Rollup akibat validasi code signature macOS; build berhasil saat
menggunakan Node `nvm` (`v24.21.0`) yang sudah terpasang. Root conformance lulus
**1035/1035 assertion pada 46 fixture**. Tes Geometry Boolean 16/16 dan Core
resolver 31/31 lulus. Flutter pub get, analyze, dan shared conformance +
diagnostics lulus **14/14**. Kegagalan awal pada test Flutter diagnostics
contract diperbaiki dengan menambahkan case baru ke expected count dan adapter
test; seluruh tes terfokus kemudian lulus. Bukti ini lokal; belum mencakup full
Flutter UI suite, CI, release, atau promosi capability lintas repo.

Pembaruan lokal 2026-12-14 setelah kebijakan deviasi kurva dan batas hole
diterapkan: root conformance **1153/1153** pada 52 fixture; Geometry Boolean
18/18; Core Boolean/path-hole tests **33/33** (Core full suite **598/598**);
Flutter shared conformance, resolver, dan exporter suite **80/80** setelah fixture
pick matrix ditambahkan. Setelah itu fixture 53 ditambahkan untuk hole
self-intersecting. Tes menemukan diagnostic Core kehilangan indeks hole; Core
kini mempertahankan `holes[0]` dan Flutter menampilkan path DSL lengkap
`objects.panel.holes[0]`.
`flutter analyze` pada resolver, Boolean
normalizer, dan SVG exporter bersih. Fixture 50 menemukan exporter Flutter
mengabaikan `holes` pada `ResolvedRect`; kedua jalur exporter kini menulis rect
berlubang sebagai path dengan subpath hole dan `fill-rule="evenodd"`.
Setelah fixture 53: root conformance **1167/1167** pada 53 fixture; Core full
suite **598/598**; Flutter shared conformance + diagnostics **17/17**; Flutter
analyze pada tiga test file terkait tidak menemukan issue; pemeriksaan
diagnostics-contract dan `git diff --check` lulus.
`git diff --check` untuk file yang diubah pada pekerjaan ini lulus. Pemeriksaan
seluruh worktree masih menemukan trailing whitespace pada
`fixtures/expected/31-v05-geometry-composition-placement-query.svg`, file lokal
lain di luar perbaikan ini. Bukti tetap lokal; belum mencakup full Flutter UI
suite, CI, release, atau promosi capability.

Pembaruan lokal 2026-12-18 menambahkan matriks bersama
[`fixtures/boolean-matrix`](../../fixtures/boolean-matrix/) untuk 600 hasil
Boolean pada lima keluarga bentuk, empat operasi, dan enam relasi geometri.
Core memeriksa identitas luas, proyeksi dan koordinat path SVG, serta pilihan
island. Flutter membandingkan jumlah island/hole, luas, dan sampel kontur dengan
baseline bersama. Pilihan default, `first`, dan `last` diuji untuk setiap hasil
nonkosong. Indeks numerik diuji pada pasangan representatif. Lima batas
tangensi internal dan 31 kasus diagnostik mengunci code, path, dan phase.

Matriks menemukan perbedaan pemisahan kontur yang bersentuhan pada Clipper
Flutter serta urutan island simetris akibat pembulatan. Flutter kini memisahkan
kontur pada titik kontak dan memvalidasi hole hasil. Geometry mempertahankan
empat titik ekstrem kurva penuh. Spec 16.4 menetapkan kunci pengurutan numerik
yang sama pada kedua engine. Fixture 35 dan snapshot terkait diselaraskan.
Perintah `pnpm boolean:matrix:check` masuk gate lokal. Jalankan setelah build
Geometry, Core, Renderer-SVG, Language Service, dan CLI. Flutter menjalankan
`test/shared_boolean_matrix_test.dart` dengan fixture workspace yang distage.
Matriks belum mencakup seluruh wrapper, transformasi, kurva, atau error melalui
semua adapter. CI hosted, promosi, dan release tetap dicatat terpisah.

Matriks komposisi menambah 20 kasus operasi dan keluarga bentuk untuk clone
yang ditranslasikan, hasil `single`, dan child `multi` sebagai operand lanjutan.
Sebanyak 31 kasus diagnostik juga memeriksa code, path, dan phase pada Core,
Language Service, serta CLI. Playground memeriksa code dan path melalui worker.
`flutter/test/boolean_mcp_pipeline_test.dart` memasok resolver Flutter nyata
ke adapter producer MCP untuk memeriksa code, path, phase, dan provenance.
Pada tahap ini tes memakai handler yang disediakan oleh tes. Resource diagnostik
host desktop kemudian diverifikasi melalui HTTP loopback pada tes terpisah.
Suite Flutter terfokus lulus **97/97**
dan tes adapter tersebut **1/1**. Analisis file Dart terkait, lint Playground,
audit UX, dan pemeriksaan snapshot spec lulus.

Uji deviasi tambahan lulus **24/24** pada masing-masing Geometry dan Flutter.
Setiap kasus mengambil 257 sampel analitik setelah skala nonuniform dan
memeriksa jarak ke kontur aproksimasi terhadap batas `0.01 mm`. Geometry
seluruhnya lulus **125/125** dan Playground **154/154**. Build Playground
berhasil dengan peringatan ukuran chunk Vite yang sudah menjadi batas build.

Audit lokal tambahan mencakup alert diagnostik dan pemulihan setelah edit
Boolean melalui Chrome pada
`playground/e2e/playground.spec.ts`. Tes tersebut lulus bersama pemeriksaan
`audit:ux`. Benchmark reproduksibel tersedia melalui `pnpm boolean:benchmark`
dan `dart --packages=.dart_tool/package_config.json tool/benchmark_boolean.dart`
dari direktori Flutter. Pada mesin ini, median tiga resolusi irisan setengah
lingkaran untuk radius 10, 1.000, dan 10.000 mm masing-masing 15/66/610 ms
di TypeScript dan 2/11/59 ms di Dart. Sampel memiliki 72/704/2.224 vertex.
Waktu ini bersifat lokal dan belum menjadi batas performa kontrak.

Pembaruan lokal 2026-12-18 setelah pengujian determinisme lintas proses.
`pnpm boolean:stress:flutter` menjalankan 288 kasus pada TypeScript dan Flutter,
masing-masing di dua proses baru. Uji membandingkan urutan operand, luas dan
batas kontur, serta kode error. Tetapkan `RELGEO_DART_BIN` bila `dart` belum ada
di `PATH`. Stress menemukan XOR dengan hole yang bertemu di junction. Kedua
engine kini memisahkan island sebelum validasi hole, dengan regresi bersama
untuk enam urutan operand.

Uji hole pada jarak tepat `1e-7` menemukan pembulatan koordinat dapat melewati
batas. Geometry, Core, dan Flutter kini memakai koreksi pembulatan terbatas
sesuai Geometry 16.4. Matriks bersama menguji jarak 0, `0.5e-7`, `1e-7`, dan
`2e-7`. Flutter Workbench memakai sintaks `subtract` yang sesuai pada contoh
awal dan mengompilasi dokumen awal tanpa menunggu preferensi pengguna.
Suite Flutter non-golden lulus **420/420**. Pengujian golden dan batas bukti
lain dicatat di audit lokal. CI hosted, release, dan promosi tetap Tahap 6.

Adapter MCP kini diuji dengan resolver Flutter nyata untuk 31 batas matriks dan
13 fixture runtime Boolean. Handler tetap disediakan oleh tes. CLI memeriksa
diagnostic terstruktur setelah normalisasi fase, sedangkan worker meneruskan
fase dari parser atau resolver. Language Service memvalidasi struktur dan
Renderer-SVG memproyeksikan hasil yang sudah di-resolve.

Gate integrasi lokal pada pembaruan sebelumnya lulus **38/39 tahap**. Baseline strict gagal
karena tujuh submodule masih memiliki perubahan lokal. Seluruh gitlink dan
revision manifest cocok. Tes browser lulus **34/34** dengan
`PLAYWRIGHT_WORKERS=1` setelah Chrome sesekali gagal memuat library akibat
validasi tanda tangan macOS saat peluncuran paralel. Laporan lokal tersimpan di
`.local/boolean-integration-local-2026-12-18.json` dan merujuk worktree yang
belum dipublikasikan.

## 1. Tujuan

Memperluas kontrak Boolean RelGeo sehingga operasi umum dapat digunakan pada
bentuk geometri nyata secara konsisten di semua consumer yang mengklaim
mendukung DSL v0.5. Rencana ini mencakup audit, perubahan spec, implementasi,
fixtures, dokumentasi, dan bukti lintas surface.

Pengguna harus dapat menggabungkan dan memotong kontur seperti lingkaran,
polygon, ellipse, dan path tertutup tanpa merakit semuanya sebagai rectangle.
Boolean tetap menjadi object geometri eksplisit; rencana ini tidak mengubahnya
menjadi perilaku implisit pada komponen. Kebutuhan efek komponen terhadap target
tetap dikerjakan melalui Rencana 18 dan dapat menggunakan Boolean yang
disediakan di sini.

## 2. Arah kontrak DSL v0.5 yang disetujui

Pemilik produk menyetujui arah perluasan berikut sebagai target rencana:

1. Keempat operasi tersedia pada kontrak aktif: `union`, `subtract`,
   `intersect`, dan `xor`.
2. Operand mencakup closed shape 2D yang dapat dinormalisasi lintas consumer:
   `rect`, `circle`, `ellipse`, `polygon`, `path` tertutup, hasil Boolean, dan
   `clone` yang merujuk ke closed shape. Lubang yang valid pada operand ikut
   menjadi bagian geometri Boolean. Hasil Boolean mode `single` dapat dipakai
   langsung sebagai satu operand. Hasil mode `multi` adalah collection, bukan
   satu closed shape; satu child dapat dipakai sebagai operand lewat collection
   indexing (`booleanResult[0]`). Negative index pada `result.pick` tidak
   mengubah aturan collection indexing umum; index di luar domain collection
   tetap error. Seluruh collection tidak otomatis di-flatten menjadi banyak
   operand.
3. `union`, `intersect`, dan `xor` menggunakan `shapes` dengan minimal dua
   referensi. `subtract` memakai satu `base` serta satu atau lebih `tools`.
4. Field `result` opsional. Jika `result` atau `result.mode` tidak ditulis,
   mode default adalah `multi`. `multi` selalu menghasilkan
   `collection<ClosedShape>`, termasuk collection kosong dan collection satu
   item. Collection kosong adalah hasil sah dan tidak menghasilkan
   `BOOLEAN_EMPTY_RESULT`; akses item yang tidak ada mengikuti error collection
   access umum. Satu island adalah satu outer ring yang terpisah secara
   topologis; hole adalah ring interior dan bukan island tambahan.
5. `single` menghasilkan satu resolved Boolean `ClosedShape` di bawah ID object
   Boolean yang sama; ia tidak mengubah operand asal atau mengadopsi tipe
   primitive operand. Jika ada beberapa island, resolver memilih satu menggunakan
   `result.pick`; default `pick` adalah `first`, jadi multipart tidak dengan
   sendirinya menghasilkan `BOOLEAN_MULTIPART_RESULT` setelah perubahan ini.
6. `result.pick` menerima `first`, `last`, atau nilai integer finite: indeks
   non-negatif berbasis nol (`0` item pertama, `1` item kedua); indeks negatif
   dihitung dari akhir (`-1` terakhir, `-2` kedua dari terakhir). Indeks
   negatif ini khusus `result.pick`; collection indexing umum tidak berubah.
   Tidak ada pembulatan atau truncation. Ekspresi numerik mengikuti grammar
   ekspresi RelGeo dan harus resolve ke integer finite. `pick` hanya berlaku untuk
   `mode: single`; jika `mode` tidak ditulis, default `multi` tetap berlaku,
   sehingga `pick` bersama default itu adalah kombinasi invalid. `pick` bersama
   `multi` ditolak.
7. `single` dengan nol hasil menghasilkan `BOOLEAN_EMPTY_RESULT` pada strict
   validate/compile boundary. Indeks di luar jumlah island menghasilkan
   `INVALID_COLLECTION_ACCESS`; nilai `pick` yang tidak dikenal/non-integer
   atau pemakaian `pick` bersama `multi` menghasilkan `INVALID_VALUE` pada path
   `objects.<id>.result.pick`. Editor tolerant melaporkan diagnostic yang sama
   tanpa menandai hasil parsial sebagai geometri valid. Mode dan bentuk `pick`
   divalidasi sebelum operasi dihitung; bila nilai pick valid tetapi tidak ada
   island, `BOOLEAN_EMPTY_RESULT` didahulukan dari error index. Jadi `pick: 0`
   pada hasil kosong menghasilkan `BOOLEAN_EMPTY_RESULT`, sedangkan pada satu
   hasil memilih island tersebut.
8. Hasil mempertahankan topology outer ring serta holes. Island wajib memiliki
   urutan canonical deterministic lintas TypeScript dan Flutter. Permutation
   `shapes` pada `union`/`intersect`/`xor`, atau permutation `tools` pada
   `subtract` dengan `base` tetap, harus memilih island yang sama.
9. Boolean beroperasi atas geometri model/world-space hasil resolve;
   `scene.scale` dan `view.scale` tidak boleh mengubah topology atau hasilnya.

Daftar dan semantik di atas adalah target yang disetujui. Amendemen normatif
untuk `result`, semantik n-ary, adaptive curve approximation, hole strict-inside,
near-tangent tolerance, dan canonical island ordering sudah dicatat pada spec
v0.5. Implementasi dan fixture dasar untuk kebijakan kurva/topology baru sudah
ada; penerimaan menyeluruh tetap menunggu matriks operasi/operand, stress, dan
pengukuran performa. Pemetaan error di atas menjadi baseline; code baru hanya diusulkan bila
catalog saat ini tidak dapat membedakan kondisi tersebut.
Keputusan produk yang dicatat sebagai target tidak perlu diminta ulang.

### Detail teknis yang sengaja ditutup pada Tahap 1

| Detail | Keputusan yang sudah ditetapkan | Cara menutup implementasi/bukti |
|---|---|---|
| Aproksimasi dan presisi | Deviasi kurva maksimum `0.01 mm`, adaptive subdivision, diukur setelah transformasi. | Normalizer TypeScript/Core dan Flutter sudah memakai subdivisi adaptif. Uji deviasi terarah mencakup circle, ellipse, arc, quadratic, dan cubic dengan skala nonuniform. Arc/quadratic/cubic juga diuji sebagai hole. Benchmark tersedia. Jumlah segmen tidak menjadi kontrak. |
| Topology input/output | Hole strict-inside; boundary distance `<= 1e-7` unit scene ditolak sebagai `HOLE_OUTSIDE_BOUNDARY`; near-tangent dalam tolerance mengikuti exact tangent; exact point-touch operand menghasilkan island terpisah. | Classifier TypeScript/Core/Flutter sudah konsisten untuk fixtures 47–50: exact touch, `0.5e-7`, dan `1e-7` ditolak; `2e-7` diterima. Fixture 36, 41–46 mencakup tangent/coincident, outside/crossing/overlap/nesting, zero-area, dan self-intersection. Matriks yang lebih luas tetap terbuka. |
| Urutan island | Comparator canonical sudah ditetapkan dalam Geometry 16.4 dan diuji pada fixture 37. | Tambahkan stress determinism berulang/platform CI dan buktikan `first`/`last`/indeks sama pada seluruh boundary yang dipromosikan. |
| Identity dan collection access | Parent/child identity serta operabilitas child hasil `multi` | Pertahankan aturan collection DSL; tentukan ID stabil dan buktikan child terpilih dapat dipakai sebagai operand Boolean berikutnya |
| Diagnostic projection | Phase/path/code untuk setiap invalid mode/pick/topology di setiap consumer | Gunakan error baseline pada poin 7; adapter mempertahankan code dan document path sesuai error model normatif |
| Fixture coverage | Matriks final per operation, operand type, topology, dan result mode | Cover seluruh kombinasi operand type pada role yang didukung; gunakan generator fixture bila enumerasi manual tidak praktis |

Agent menyelesaikan detail teknis ini dengan bukti source, fixture, dan rationale.
Jika parity membutuhkan perubahan pada semantik produk yang disetujui di atas,
tahan hanya keputusan/implementasi yang bergantung padanya dan laporkan pilihan
konkret beserta dampaknya untuk keputusan pemilik produk.

### Contoh hasil

```yaml
objects:
  # Default: semua island, termasuk hasil kosong, tetap collection.
  merged:
    type: boolean
    operation: union
    shapes: [shapeA, shapeB]

  # Minta satu island; tanpa pick eksplisit memilih island pertama.
  selected:
    type: boolean
    operation: subtract
    base: panel
    tools: [cutA, cutB]
    result:
      mode: single
      pick: first

  # Indeks negatif mengambil dari akhir hasil yang berurutan secara canonical.
  lastIsland:
    type: boolean
    operation: union
    shapes: [shapeA, shapeB]
    result:
      mode: single
      pick: -1
```

Contoh pertama juga berlaku bila operasi menghasilkan nol island: `merged`
menjadi collection kosong tanpa `BOOLEAN_EMPTY_RESULT`. Bila `selected` tidak
menghasilkan island, resolver memberi `BOOLEAN_EMPTY_RESULT`. Jika `pick`
berada di luar jumlah island, resolver memberi `INVALID_COLLECTION_ACCESS`,
bukan mengembalikan nilai kosong atau memilih item lain. Jika `pick` ada saat
mode efektif `multi`, resolver memberi `INVALID_VALUE`.

### Penyesuaian source dan fixture v0.5

Tidak ada migrasi ke compatibility line baru. Audit Tahap 0 harus menemukan
source, contoh, dan fixture v0.5 yang mengasumsikan hasil Boolean selalu tunggal.
Perbarui dokumen yang membutuhkan satu bentuk dengan `result.mode: single`;
gunakan `result.pick` bila pilihan island memang diinginkan, atau biarkan
`multi` untuk mempertahankan semua island. Perubahan ini dicatat sebagai
pengecualian pra-adopsi khusus Boolean pada Rencana 02 dan compatibility matrix.

`BOOLEAN_MULTIPART_RESULT` tidak lagi dipakai hanya karena hasil `single`
memiliki banyak island; island dipilih melalui `result.pick`.
`BOOLEAN_EMPTY_RESULT` tetap berlaku untuk hasil kosong pada `single`, bukan
pada `multi`.

## 3. Baseline implementasi dan batas klaim

Baseline audit awal yang ditulis sebelum perluasan implementasi kini
kedaluwarsa: ia menyebut rectangle-only, default hasil lama, serta parity
Flutter yang belum diperiksa setelah fixture baru. Jangan gunakan butir lama
itu sebagai gambaran checkout saat ini. Rujukan untuk kondisi terbaru adalah
[audit lokal lintas-surface 2026-12-14](../capability-map/geometry/boolean-local-audit-2026-12-14.md).

Audit terbaru menemukan engine Boolean independen di Geometry TypeScript dan
Flutter, dengan Core sebagai pemilik validasi/resolusi DSL serta Renderer-SVG
sebagai proyeksi resolved result. Fixtures 34–52 membuktikan sejumlah operasi,
closed shapes, hole, curve, transform, topology, ordering, result selection,
dan diagnostics. Itu adalah boundary bukti yang nyata, tetapi belum merupakan
matriks lengkap seluruh operation × operand type/role × topology × result mode.
Sampling curve, rentang presisi umum, dan beberapa kasus topology masih terbuka.
Matriks historis yang menyebut rectangle-only perlu direkonsiliasi; status
promosinya sengaja tidak diubah dalam audit lokal ini.

## 4. Prinsip pelaksanaan

1. Audit setiap repo/submodule sebelum mengubahnya. Catat revision, source path,
   API, tests, fixtures, consumer, dan status bukti.
2. Spec normatif menjadi pemilik kontrak; implementasi dan generated catalogs
   adalah projection yang harus mengikuti spec.
3. Engine boleh memiliki kemampuan internal lebih luas, tetapi klaim capability
   hanya boleh dinaikkan oleh boundary fixture yang aktif dan bukti consumer.
4. Jangan mengubah model Boolean menjadi mutation pada operand. Hasil Boolean
   tetap derived geometry dan tidak merusak identity atau source geometry.
5. Bandingkan topology secara semantik. Urutan atribut, whitespace SVG, dan
   detail engine tidak menjadi kontrak kecuali memang dibutuhkan API collection.
6. Jangan mengunci angka sampling internal sebagai kontrak tanpa menilai error
   geometri untuk skala/unit yang didukung.
7. Rencana 18 tetap owner untuk relasi komponen-target. Plan 19 menyediakan
   operasi closed-shape yang dapat dipakai oleh fitur tersebut.
8. Perubahan harus melewati workflow Rencana 15; jangan menambah gate baru bila
   gate yang ada sudah dapat membuktikan capability ini.

## 5. Peta surface dan tanggung jawab

Setiap surface di bawah wajib diaudit. “Audit-only bila tidak terdampak” adalah
hasil yang sah dan harus dicatat dengan alasan serta bukti.

| Repo / surface | Audit dan kemungkinan pekerjaan |
|---|---|
| `spec` | Tulis kontrak Boolean aktif, operand, kardinalitas, holes/island, invalid/empty/multipart, toleransi dan aproksimasi yang disepakati, contoh serta error. Sinkronkan Geometry 16, semantic guarantees, error model, ringkasan/index, dan compatibility notes. |
| `geometry` | Verifikasi normalizer, validasi closed shape/holes, empat operasi, winding, empty/multipart/topology, numerik dan deterministic output. Tambah/fix engine contract sesuai fixture. |
| `core` | Selaraskan schema/types, validator, resolver, error mapping, identity, bbox/anchors, dan `result.mode`. Pastikan hasil `multi` merupakan `collection<ClosedShape>` sesuai kontrak. |
| `renderer-svg` | Pertahankan seluruh island, outer ring, dan holes dari resolved output; audit bbox/view/export projection, SVG semantic comparator dan diagnostic. Renderer tidak menghitung ulang Boolean. |
| `language-service` | Selaraskan schema, completion, hover, validation diagnostics, version support dan dokumentasi operation/operand. |
| `cli` | Pastikan compile/validate menerima bentuk dan operasi baru sesuai spec, mempertahankan diagnostic strict dan menghasilkan SVG/semantic output yang benar. |
| `playground` | Audit editor experience, completion/diagnostic, preview berbagai operation, holes, multi-island, dan contoh pengguna; benahi surface yang tidak menampilkan output resolved dengan benar. |
| `flutter` | Selaraskan geometry normalizer/engine, precision policy, resolver validation/error, holes/island/collection result, identitas dan semantic projection. Workbench harus menggambar hasil multi/hole dengan benar melalui arsitektur native modular. |
| `remark-relgeo` | Audit code block compile/preview dan contoh Boolean; perbarui atau tambahkan bukti hanya jika plugin merender atau memvalidasi capability ini. |
| `remark-relgeo-hl` | Audit syntax highlighting untuk field `operation`, `shapes`, `base`, `tools`, dan result mode; tidak memproses geometri. Perubahan hanya bila lexer/highlighter tertinggal. |
| `relgeo.github.io` | Audit halaman spec, contoh, capability claims, serta sinkronisasi playground/doc-site. Update hanya output/claim yang terdampak dan gunakan revision consumer terbaru sesuai Rencana 15. |
| `mcp` | MCP tidak memiliki Boolean engine. Adapter producer diuji dengan resolver Flutter dan provenance. Host desktop menyediakan diagnostik dokumen aktif melalui resource HTTP; [tes loopback](../../flutter/test/boolean_mcp_http_test.dart) memeriksa code/path/phase dan revisi dengan resolver nyata. Tool `relgeo_validate_source` memerlukan handler tersendiri dan belum diekspos host desktop. |
| Workspace `fixtures` dan root gates | Memiliki canonical fixtures/manifest, adapters, conformance runners, dependency/gitlink alignment, integration assertions, capability maps, dan evidence handoff. |

## 6. Tahapan kerja

### Tahap 0 — Audit semua surface dan peta gap

- [x] Catat root HEAD dan gitlink revision semua 12 submodule; tandai worktree
  yang berubah agar revision lokal tidak disalahartikan sebagai terbit.
- [x] Petakan operation, operand, holes, curve sampling, precision, topology,
  result modes, diagnostics, identity/order untuk Geometry, Core TypeScript,
  Flutter, dan adapter utama.
- [x] Telusuri alur DSL ke preview/output pada Playground, CLI, Renderer-SVG,
  Flutter Workbench, `remark-relgeo`, doc-site, dan MCP; bedakan engine dari
  adapter/presenter.
- [x] Bedakan bukti source/API, fixture/local consumer, hosted CI, dan bukti
  publik/deployment.
- [x] Simpan audit lintas-surface beserta revision dan batas klaim di
  [`boolean-local-audit-2026-12-14.md`](../capability-map/geometry/boolean-local-audit-2026-12-14.md).
- [x] Tandai surface audit-only dan alasan tidak adanya perubahan implementasi.
- [x] Rekonsiliasi lokal capability matrices/backlogs dan audit historis lintas
  repo melalui [pemetaan bukti](../capability-map/geometry/boolean-reconciliation-local-2026-12-18.md).
  Promosi status resmi tetap pada Tahap 6.

**Exit lokal:** semua surface memiliki owner, source path, bukti lokal, dan
batas yang belum dibuktikan. Rekonsiliasi matrix resmi serta CI/public evidence
tetap di Stage 6.

### Tahap 1 — Tutup detail teknis contract dan fixture boundary

- [x] Putuskan kebijakan representasi circle/ellipse dan curved path:
  subdivisi adaptif deterministik dengan deviasi maksimum `0.01 mm` setelah
  transform, dikonversi ke unit scene; hasil Boolean didefinisikan pada polyline
  aproksimasi, bukan kurva analitik. `scene.scale`/`view.scale` tidak mengubahnya.
- [x] Implementasikan flattener adaptif pada TypeScript Geometry/Core dan
  Flutter. Masing-masing memiliki 24 uji deviasi untuk circle, ellipse, arc,
  quadratic, dan cubic dengan skala nonuniform pada tiga faktor satuan.
  Arc/quadratic/cubic diuji pada outer dan hole. Benchmark lokal tersedia.
- [x] Tetapkan validasi self-intersection pada kontur outer dan hole untuk semua
  jenis operand Boolean closed shape. Kontur simple-ring diperiksa setelah
  normalisasi dengan tolerance `modifier`; pelanggaran menghasilkan
  `SELF_INTERSECTING_PATH` dan path `objects.<operand-id>`. Fixture 46
  membuktikan outer polygon self-intersecting; fixture 53 membuktikan hole
  self-intersecting pada Core, CLI, dan Flutter.
- [x] Putuskan hole boundary-contact dan near-tangent: hole harus strictly
  inside; jarak kontur `<= 1e-7` unit koordinat scene dianggap sentuhan dan hole
  ditolak sebagai `HOLE_OUTSIDE_BOUNDARY`. Near-tangent operand dalam tolerance
  mengikuti exact tangent; fixture 36 menetapkan point-contact sebagai island
  terpisah.
- [x] Implementasikan klasifikasi `booleanTopology` konsisten di TypeScript dan
  Flutter. Fixtures 47–49 mengunci exact touch, gap `0.5e-7`, dan gap `1e-7`
  sebagai error; fixture 50 mengunci gap `2e-7` sebagai valid. Variasi degenerate
  lain dan duplicate operand tetap memerlukan fixture acceptance; hole di luar,
  melintasi boundary, overlap/nesting, exact tangent, coincident operands, dan
  ring zero-area sudah punya bukti.
- [x] Terapkan dan uji semantik result di Core dan Flutter: `multi` default/
  empty collection; `single` default `pick: first`; pilihan `first`/`last`/
  indeks nol-based/negatif; serta error untuk empty `single` dan pick invalid.
  Shared fixtures 20, 40, 51, dan 52 mengunci default/`first`, empty single,
  index OOB, pick pecahan, serta pilihan `last`, indeks positif, dan indeks
  negatif; fixture 52 membandingkan hasil semantic scene dan SVG. Root
  conformance lulus 1167/1167 assertion pada 53 fixture.
- [x] Tetapkan urutan canonical island yang deterministik lintas TypeScript dan
  Flutter; `first`, `last`, dan indeks mengikuti urutan ini, bukan urutan raw
  yang kebetulan dikembalikan engine. Geometry 16.4 memberi comparator eksplisit;
  fixture 37 membuktikan invariansi operand pada kasus yang dinyatakannya.
- [x] Tetapkan identity/collection shape, hole association, bbox/anchors, serta
  operasi chaining dari hasil Boolean. Unit tests dan fixture 34/36/37
  membuktikan child identity, holes, measurements, dan hasil Boolean yang dipakai
  kembali sebagai operand untuk kasus yang tercakup.
- [x] Terapkan baseline error pada Core/Flutter: `BOOLEAN_EMPTY_RESULT` hanya
  untuk empty `single`; `INVALID_COLLECTION_ACCESS` untuk pick index OOB;
  `INVALID_VALUE` untuk pick invalid atau pick bersama `multi`. Multipart
  `single` tidak lagi menghasilkan `BOOLEAN_MULTIPART_RESULT`. Fixtures 19, 20,
  40–51 memetakan sebagian code/path/phase lintas resolver dan adapter.
- [x] Lengkapi code/path/phase untuk batas pick dan topology yang terdaftar.
  Matriks 31 batas dan 13 fixture runtime diuji melalui Core, CLI, worker
  Playground, Flutter, serta adapter producer MCP dengan resolver Flutter uji.
  Language Service memeriksa struktur. Renderer-SVG memproyeksikan scene
  hasil resolusi. Resource diagnostik host desktop diuji melalui HTTP loopback
  pada tes terpisah.
- [x] Tetapkan tolerance comparator/evidence yang kompatibel dengan precision
  engine. Manifest fixture mengunci tolerance semantic SVG; nilai ini hanya
  membandingkan output yang ekuivalen, bukan tolerance topology yang boleh
  dinaikkan untuk menyamarkan perbedaan engine.
- [x] Buat uji matriks resolver Core dan Flutter untuk setiap operasi × setiap
  pasangan dari lima keluarga (`rect`, `circle`, `ellipse`, `polygon`, closed
  `path`), termasuk seluruh 25 pasangan terarah `base × tool` untuk `subtract`.
  Semua 100 hasil valid dan non-empty pada geometri overlap terkontrol. Replay
  10 kali membuktikan hasil semantic resolver identik di proses yang sama.
- [x] Lengkapi canonical shared fixtures untuk topology × result mode pada
  setiap pasangan operand, lalu jalankan parity pada Geometry/Core, Renderer-SVG,
  CLI, Flutter, dan adapter relevan. Matriks bersama 600 hasil kini membuktikan
  Core, SVG, dan Flutter untuk enam relasi serta `multi` dan `single`. Clone
  translasi dan chaining `single`/child `multi` diuji untuk 20 kasus. Wrapper,
  transformasi tunggal dan clone bertingkat tercakup dalam 100 kasus. CLI membandingkan SVG matriks
  dengan renderer. Sebanyak 66 hasil kosong pada `single` diuji di Core dan
  Flutter untuk code, path, dan phase yang sama. Urutan pipeline sesuai
  Geometry 15.5 kini diuji melalui fixture 54 serta uji primitive, group,
  clone bertingkat, anchor, dan irisan Boolean pada Core dan Flutter.
  [Audit lokal](../capability-map/geometry/boolean-reconciliation-local-2026-12-18.md)
  menjelaskan perbaikan referensi sumber clone dan ekspor SVG.

**Exit:** accepted boundary memiliki contoh positif/negatif dan bisa diuji
lintas consumer tanpa pertanyaan kontrak yang tersisa.

**Bukti yang menutup sebagian boundary Tahap 1:** fixture 36 membuktikan hole
hasil subtract, tangent point yang menghasilkan dua island, serta hasil operasi
atas operand coincident. Fixture 37 membuktikan polygon, closed quadratic path,
clone tertransformasi, operasi dengan tiga operand, dan permutation input untuk
`intersect`, `xor`, serta `subtract.tools`. Temuan fixture 37 juga memperbaiki
semantik n-ary Flutter dan dukungan `from` pada curve segment pertama. Kasus ini
ditambah fixture 38 yang membuktikan parity pada fitur `0.0004 mm` dan koordinat
`1,000,000 mm` dengan semantic tolerance `1e-6`; ini adalah titik bukti, bukan
jaminan rentang numerik umum. Fixture 39 menambah parity closed path arc/cubic
dan menemukan lalu memperbaiki perbedaan sweep serta hilangnya titik `through`
pada model path Flutter. Fixture 40 mengunci code/path
`INVALID_COLLECTION_ACCESS` untuk `single.pick` di luar jumlah island pada
Core, CLI, Flutter resolver, dan adapter diagnostics. Masih belum tercakup
degenerate input selain outer ring zero-area, self-intersection, atau seluruh
kombinasi `operation × operand type × role`.
Fixture
41–44 menambahkan kasus hole sepenuhnya di luar, melintasi boundary, overlap,
dan nested dengan `HOLE_OUTSIDE_BOUNDARY`/`HOLE_OVERLAP`; bukti ini mengunci
empat perilaku resolver Core dan Flutter serta pengenalan code adapter.
Fixture 45 mengunci penolakan ring Boolean berluas nol sebagai
`INVALID_CLOSED_SHAPE`; ia menemukan dan menutup gap normalisasi Flutter pada
boundary Boolean.
Fixture 46 mengunci larangan self-intersection pada closed-shape operand:
polygon bow-tie berluas signed non-zero gagal pada fase `resolve` dengan
`SELF_INTERSECTING_PATH` dan path `objects.bowtie`. Aturan normative Geometry
16.4 mencakup semua jenis closed shape serta setiap outer/hole contour; fixture
ini merupakan regression proof lintas surface, bukan klaim bahwa seluruh
matriks shape × operation telah selesai.
Fixtures 47–49 menetapkan klasifikasi hole pada exact boundary touch, gap
`0.5e-7`, dan gap tepat `1e-7` unit scene: ketiganya ditolak sebagai
`HOLE_OUTSIDE_BOUNDARY`. Fixture 50 membuktikan gap `2e-7` tetap valid pada Core,
renderer-SVG, CLI, remark preview/highlighting, dan Flutter semantic scene/SVG.
Fixture 51 mengunci `INVALID_VALUE` pada path `objects.picked.result.pick` untuk
pick pecahan, pada Core, language service, CLI, dan Flutter resolver. Fixture 52
membandingkan pilihan default/`first`, `last`, indeks `1`, dan `-1` lintas scene/SVG.
Tes geometri terarah juga mengukur deviasi sampling adaptif untuk circle, cubic,
dan circle tertransformasi terhadap batas `0.01 mm`.
Uji matriks resolver Core mengeksekusi 100 kombinasi valid: tiga operasi
komutatif pada setiap pasangan terarah dari lima family closed-shape dan
`subtract` pada seluruh pasangan `base × tool`. Sepuluh replay resolver
menghasilkan object map identik. Ini menguji coverage/type acceptance dan
determinisme dalam satu runtime; belum menguji seluruh topology, mode `single`,
lintas proses, atau lintas platform. Uji resolver Flutter mengulangi matriks 100
kombinasi yang sama dan 10 replay dengan semantic projection; uji file resolver
Flutter kini lulus 28/28.

**Keputusan 2026-12-14:** pemilik menyetujui adaptive curve approximation dengan
deviasi maksimum `0.01 mm`, diukur setelah transformasi, serta hole yang harus
strictly inside. Hole yang menyentuh batas ditolak sebagai
`HOLE_OUTSIDE_BOUNDARY`; klasifikasi boundary/near-tangent memakai
`booleanTopology = 1e-7` dalam unit koordinat scene. Exact point-touch antarkedua
operand tetap menghasilkan island terpisah. Aturan ini sudah ditulis dalam
Geometry 16.4, Core 5.5, dan error model; implementasi TypeScript/Core/Flutter,
fixture threshold, serta parity SVG kasus fixture sudah memiliki bukti lokal.
Performa, stress determinism, seluruh matriks kombinasi, dan hosted CI belum
ditutup.

### Tahap 2 — Amendemen spec dan projection kontrak

- [x] Terapkan amendemen normatif untuk kontrak `result`, empat operasi,
  semantik n-ary, adaptive curve approximation, dan hole/near-tangent policy:
  Geometry Boolean, semantic guarantees, error model, examples/summary, serta
  compatibility/version notes. Geometry 16.4 menyatakan semantik n-ary untuk
  keempat operasi dan detail presisi/topology yang disetujui. Implementasi serta
  bukti lokal threshold kini dicatat pada Tahap 1; exit tahap tetap menunggu
  acceptance matrix penuh.
- [x] Pastikan empat operasi dan operand yang disetujui menjadi language
  contract; bedakan eksplisit implementasi yang lebih luas dari jaminan DSL.
- [x] Perbarui schema/types/generated artifacts dan language-service catalog
  dari spec, bila ada projection yang terdampak. Snapshot Flutter 35 dokumen
  telah disinkronkan setelah amendemen Geometry 16.4 dan pemeriksaan digest lulus.
- [x] Audit contoh aktif, build spec website, autocomplete/help, dan
  compatibility claims secara lokal. Contoh Playground v0.5 memuat keempat
  operasi. Pemetaan klaim rectangle-only historis tersedia di
  [audit rekonsiliasi lokal](../capability-map/geometry/boolean-reconciliation-local-2026-12-18.md).
  Promosi matrix resmi dan website publik tetap pada Tahap 6.
- [x] Catat pengecualian pra-adopsi khusus Boolean yang disetujui pemilik pada
  Rencana 02 dan compatibility matrix: `currentCompatibilityLine` dan
  `targetCompatibilityLine` tetap `0.5`; package yang berubah tetap pada line
  `0.5.x` dan memakai release record/gate yang sudah ada.
- [x] Jangan menambah format versi DSL atau migrasi massal. Perbarui source,
  fixture, dan consumer yang mengasumsikan hasil tunggal; dokumen yang butuh
  satu shape menulis `result.mode: single` secara eksplisit.

**Exit:** satu kontrak normatif final konsisten setelah detail Tahap 1 ditutup;
seluruh projection menunjuk kembali ke spec; perubahan versioning tercatat
sebelum consumer dirilis. Exit ini belum tercapai.

### Tahap 3 — Geometry dan Core TypeScript

- [x] Implement/fix normalization dan engine untuk bentuk/topology dalam
  fixture aktif; determinisme dan semantik hole/island dibuktikan oleh fixture
  34–52 dan semantic comparison. Kombinasi di luar fixture belum dipromosikan.
- [x] Implement/fix Core validator dan resolver untuk operasi, referensi,
  strict/tolerant modes, error, collection result, metadata, bbox, anchors dan
  chaining Boolean pada boundary yang diuji. Core package tests: 598 lulus.
- [x] Geometry/Core unit tests untuk normalisasi, hole, invalid shapes, serta
  hasil empty/multipart; Geometry tests: 101 lulus, Core tests: 598 lulus.
- [x] Shared fixtures dijalankan pada workspace; root conformance **1167/1167**
  pada 53 fixture, termasuk code/path Core dan output CLI.

**Exit:** pekerjaan implementasi untuk boundary yang saat ini tercakup selesai.
Exit menyeluruh tahap ini tetap menunggu Tahap 1 menutup acceptance matrix,
termasuk topology dan kombinasi operand yang belum ditetapkan/diuji.

### Tahap 4 — Flutter parity dan workbench native

- [x] Terapkan normalization/precision/topology yang sama pada engine Flutter
  untuk kasus fixture aktif yang dibakukan saat ini.
  Limitation yang membuat sebuah kombinasi berbeda dari kontrak harus diperbaiki
  sebelum kombinasi itu dipromosikan; catatan limitation bukan pengganti parity.
- [x] Selaraskan strict validation, error codes, empty/multipart handling,
  result collection dan identity dengan Core TypeScript.
- [x] Tambahkan adapter dan jalankan canonical shared fixtures, termasuk
  semantic comparison untuk ring, holes, island count, bbox dan error.
- [x] Audit `CanvasPainter` dan helper modularnya agar hasil Boolean dapat
  digambar native dengan benar tanpa flattening yang menghilangkan island/hole.
- [x] Jika SvgExporter mengonsumsi resolved Boolean, buktikan proyeksi sama;
  jangan membuat implementasi operasi kedua di exporter.

**Exit:** seluruh fixture yang dipromosikan lulus di Flutter serta output
Workbench mempertahankan topology kontrak.

### Tahap 5 — Consumer TypeScript dan surface pendukung

- [x] Renderer-SVG memproyeksikan hasil Boolean pada seluruh fixture aktif yang
  diuji, termasuk hole dan hasil multi-island; bukti ada di root conformance
  1167/1167 pada 53 fixture. Ini belum mengklaim seluruh matriks
  operand/topology.
- [x] CLI validate/compile dan output SVG cocok dengan snapshot fixture aktif;
  root conformance membandingkan output CLI secara semantik/byte sesuai kontrak.
- [x] Language service memberi diagnostics dan semantic tokens yang sesuai pada
  fixture aktif; `pnpm -r test` juga lulus. Cakupan error boundary yang belum
  memiliki fixture tetap terbuka.
- [x] Playground dapat mem-preview contoh aktif v0.5 untuk union, subtract,
  intersect, dan xor; worker regression test dan seluruh 153 package tests lulus.
  Audit edit/diagnostic UX khusus Boolean masih dapat diperluas, tetapi contoh
  representatif dan preview seluruh operasi sudah tersedia.
- [x] Pipeline root membuktikan highlighter dan `remark-relgeo` dapat
  memproses/render fixture Boolean aktif; doc-site content/build assertions
  lulus. Claim capability publik lintas repo masih menunggu Tahap 6.
- [x] Tambahkan MCP pipeline-level proof bahwa hasil validator mempertahankan
  diagnostic structured Boolean dan versi spec yang diterima; MCP tetap tidak
  memiliki engine geometry sendiri. Test
  `mcp/test/authoring_pipeline_test.dart` dan tes producer Flutter lulus.
  [Tes HTTP desktop](../../flutter/test/boolean_mcp_http_test.dart) memakai
  server, bridge, resolver Flutter, dan proyeksi diagnostik nyata untuk dokumen
  aktif. Tes mencakup pemulihan ke dokumen valid dan revisi tanpa mutasi oleh
  pembacaan. UI workbench penuh dan tool standalone `relgeo_validate_source`
  memerlukan bukti atau integrasi tersendiri.
- [x] Tinjau aksesibilitas preview/error presentation dan performa untuk
  bentuk dengan banyak vertex. Alert dan pemulihan error Boolean lulus
  pengujian Chrome. Benchmark lokal dan batas pengukurannya dicatat di atas.

**Exit:** tidak ada consumer yang mengklaim kontrak baru dengan schema, output,
atau docs yang tertinggal.

### Tahap 6 — Promotion, release, dan workflow evidence

> Rilis npm ditunda untuk pemilik. Promosi lokal menyatakan batas yang diuji.
> Promosi revisi terbit dan deployment memerlukan bukti provider melalui
> Rencana 15. Tidak ada paket yang diterbitkan pada tahap ini.

- [x] Tandai fixture dan capability Boolean yang lulus pada batas lokal.
  Kombinasi di luar matriks dan bukti CI/publik tetap dibatasi.
- [x] Selaraskan matriks geometry, core-runtime, renderer, Flutter, Playground,
  CLI, language-service, spec, consumer pendukung, cross-repository, dan audit
  register dengan [rekonsiliasi lokal](../capability-map/geometry/boolean-reconciliation-local-2026-12-18.md).
- [x] Jalankan suite lokal, shared conformance, Flutter, SVG semantic parity,
  root integration/public gate, dan rekonsiliasi lintas surface. Hasil dan
  kegagalan dicatat di [laporan Tahap 6](../capability-map/geometry/boolean-stage-6-local-2026-12-18.md).
- [ ] Verifikasi strict baseline dan CI pada revisi kandidat yang bersih serta
  gate publik setelah paket dan consumer tersedia pada registry.
- [ ] Perbarui package/dependency pins, gitlinks dan release notes hanya setelah
  CI pada revisions yang akan dipromosikan lulus. Publikasi npm ditunda untuk
  pemilik.
- [ ] Catat evidence canonical yang dapat ditelusuri dan hasil deployment/docs
  yang relevan. Gunakan workflow Rencana 15 untuk meneruskan valid revision ke
  downstream consumer.

**Exit:** kontrak, semua implementasi active, consumer claims, CI/public evidence,
dan gitlinks merujuk ke set revision yang sama; residual scope dinyatakan per
kombinasi dan tidak disamarkan sebagai keseluruhan Boolean selesai.

## 7. Fixture acceptance matrix minimum

Fixture final ditentukan Tahap 1; minimum audit mencakup:

| Kategori | Contoh yang harus tercakup |
|---|---|
| Operation | `union`, `subtract`, `intersect`, `xor`; dua atau lebih operand sesuai bentuk operation |
| Shape type | `rect`, `circle`, `ellipse`, `polygon`, closed `path`; setiap type harus muncul pada setiap role operand yang dimungkinkan oleh operation |
| Mixed operands | Semua pasangan tak berurutan `shape type × shape type` termasuk pasangan tipe yang sama untuk `union`/`intersect`/`xor`; semua pasangan berurutan `base type × tool type` untuk `subtract`; gunakan generator bila matrix terlalu besar untuk fixtures manual |
| Wrappers | `clone` tertransformasi dan hasil Boolean single/collection child sebagai operand |
| Path forms | polygonal closed path; closed path dengan arc/curve yang diratakan adaptif mengikuti batas deviasi yang disetujui |
| Curve approximation | Setiap curve family pada outer/hole mencapai jarak Hausdorff `<= 0.01 mm` setelah transform; uji multi-unit serta bandingkan TypeScript/Flutter |
| Holes/topology | operand dengan hole, hole hasil operasi, island terpisah, containment; hole exact-touch ditolak; uji jarak boundary `0.5e-7`, `1e-7`, dan `2e-7` scene units |
| Relationships | tumpang tindih parsial, containment penuh, tidak beririsan, exact edge/point tangent, near-tangent di bawah/tepat/di atas `booleanTopology`, batas berhimpit |
| Result mode | default `multi`; empty/singleton/multipart collection; `single` memilih first/last/index; `BOOLEAN_EMPTY_RESULT` hanya untuk empty `single`; index OOB dan invalid pick memakai error yang ditetapkan; editor diagnostic vs strict failure |
| Composition | boolean output dipakai sebagai operand berikutnya; clone/transform bila masuk accepted boundary |
| Invalid | operand terbuka, unknown ref, non-finite/degenerate geometry, self-intersection, variasi hole invalid/overlap yang belum dicakup, operation/field/cardinality invalid |
| Determinism | operand-order cases yang secara geometri equivalent, ring canonicalization, repeat resolution lintas process/platform |

Fixture tidak boleh menggabungkan terlalu banyak assertion sehingga sumber
kegagalan tidak dapat diketahui. Manifest menyebut operation, input families,
expected topology, active/candidate status, owner, dan consumer adapter.

## 8. Dependency map

```mermaid
flowchart TD
  P0[Audit semua surface] --> P1[Contract + acceptance fixtures]
  P1 --> SPEC[Spec normatif + version policy]
  SPEC --> GEOM[Geometry TS engine]
  SPEC --> CORE[Core TS resolver/validation]
  GEOM --> CORE
  GEOM --> FL[Flutter geometry engine]
  CORE --> FIX[Shared fixtures]
  FL --> FIX
  FIX --> R[Renderer-SVG projection]
  FIX --> CLI[CLI validate/compile]
  FIX --> LS[Language service]
  R --> PG[Playground preview]
  LS --> PG
  CORE --> REM[remark-relgeo / docs-site]
  CORE --> MCP[MCP consumer audit]
  FL --> WB[Flutter Workbench]
  R --> PARITY[Cross-surface semantic parity]
  CLI --> PARITY
  PG --> PARITY
  WB --> PARITY
  REM --> PARITY
  MCP --> PARITY
  PARITY --> MATRIX[Capability/evidence matrices]
  MATRIX --> WF[Rencana 15 workflow]
  CORE --> C18[Rencana 18 component target effects]
```

## 9. Kriteria selesai

Rencana ini selesai bila:

1. spec normatif mendefinisikan boundary berguna untuk keempat operasi dan
   closed shape family yang disetujui;
2. semua 12 submodule dan root workspace memiliki audit disposition yang
   terdokumentasi;
3. Geometry/Core TypeScript dan Flutter memenuhi fixture active serta
   diagnostic/result semantics yang sama;
4. renderer, CLI, Playground, language-service, Flutter Workbench, remark/docs,
   dan MCP lulus pemeriksaan yang relevan atau tercatat audit-only dengan bukti;
5. tidak ada konflik unresolved antara fixture, spec, generated schema,
   compatibility metadata, capability matrix, workflow pins, dan public claims;
6. seluruh evidence menunjukkan revisions yang compatible dan tersimpan pada
   lokasi audit per-surface serta integration workflow.

Rencana tidak boleh ditutup hanya karena engine dapat menghitung operasi.
Pengguna DSL harus dapat memakai capability tersebut lewat setiap consumer yang
menyatakan dukungan, dan perbedaan yang belum aktif harus dinyatakan terang.
