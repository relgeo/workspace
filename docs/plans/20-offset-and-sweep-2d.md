# Rencana 20 — Offset dan Sweep 2D

**Status** Implementasi kontrak v0.5, Geometry, Core, Flutter, language service, dan pengujian consumer telah tersedia di `main` masing-masing. Snapshot spec diselaraskan ke `2890909db35ba63646260053a03c1e331d95875c`. CI child lulus. Sinkronisasi root, publikasi npm 0.5.5, consumer, dan Pages telah diverifikasi. Promosi capability tetap mengikuti bukti Rencana 15.

**Koordinasi** `relgeo/workspace`

**Terkait** Rencana 18 — Perilaku Komponen pada Objek Target, [Rencana 19 — Perluasan Kontrak Boolean](./19-boolean-contract-expansion.md), [Rencana 15 — Otomatisasi Workflow](./15-end-to-end-workflow-automation.md), [Spec Geometry 14.12](../../spec/id/geometry/14-geometry-objects.md#1412-offset-dan-sweep-2d).

## 1. Tujuan

`offset` membentuk lintasan paralel pada jarak tertentu. `sweep` membentuk area 2D dari lintasan dan lebar geometris konstan. Keduanya bekerja dalam koordinat model. Ketebalan stroke dan skala penampilan tidak mengubah area geometris.

Contoh pemakaian mencakup dinding dari garis sumbu, jalur kabel, jalan, dan kontur gasket. Sweep membentuk geometri. Efek pemotongan objek target oleh komponen tetap menjadi cakupan Rencana 18.

## 2. Kontrak DSL v0.5

Tepat satu dari `of` dan `segments` wajib diberikan. `of` merujuk objek yang sudah di-resolve. `segments` mengikuti `path.segments` untuk garis, busur, quadratic, dan cubic. Segmen pertama memiliki `from`, segmen berikutnya melanjutkan titik sebelumnya. `closed` berlaku untuk segmen inline dan default `false`. Jika `true`, titik akhir harus berimpit dengan titik awal.

Sumber yang didukung mencakup line, arc, quadratic, cubic, path, polygon, rect, circle, ellipse, hasil Boolean, offset dan sweep tunggal, serta clone dan transformasi sumber tersebut. Pilih anak collection melalui indeks, misalnya `bands[0]`.

```yaml
version: 0.5
scene:
  unit: mm
objects:
  room:
    type: rect
    size: [4000mm, 3000mm]

  wall:
    type: sweep
    of: room
    width: 150mm
    side: center
    result: { mode: single }

  inset:
    type: offset
    of: room
    distance: 150mm
    side: inside

  axisWall:
    type: sweep
    segments:
      - line: { from: [0, 0], to: [3000, 0] }
      - line: { to: [3000, 2000] }
    width: 150mm
    side: center
    join: miter
```

Sintaks `path.offset` lama tetap didukung dengan kontraknya sendiri.

### Offset

`distance` wajib finite dan tidak negatif. `side` menerima `left`, `right`, `inside`, atau `outside` dan default `left`. Kiri dan kanan mengikuti arah lintasan. `inside` dan `outside` memerlukan kontur tertutup sederhana serta tidak bergantung pada winding.

Jarak nol mempertahankan lintasan yang valid. Penyusutan dapat memisahkan atau menghilangkan kontur. Semua bagian yang benar-benar terpisah dipertahankan tanpa sambungan buatan.

### Sweep

`width` wajib finite dan positif. `side` menerima `left`, `right`, atau `center` dan default `left`. Pada `center`, kedua batas bergeser sejauh `width / 2`.

Setiap batas luar dan hole diperlakukan sebagai lintasan. Status hole pada permukaan sumber tidak mengubah arah atau sisi lintasan. Sweep batas tertutup dapat menghasilkan area dengan hole.

Pita yang bertumpuk digabung menjadi proyeksi area 2D. Ini juga berlaku pada lintasan yang melintasi dirinya sendiri. Lintasan sumber tetap dipertahankan. Jalan layang, misalnya, menghasilkan jejak tampak atas tanpa informasi tingkat jalan.

### Arah dan transformasi

Bentuk bawaan seperti rect, circle, dan ellipse menggunakan arah `ccw` dalam koordinat model sebelum transformasi. Path buatan pengguna mempertahankan arah aslinya. Transformasi sumber diterapkan sebelum operasi, lalu transformasi hasil diterapkan sesudahnya.

Jika garis vertikal di-offset 10 mm lalu hasilnya diperbesar 2× pada sumbu x, jaraknya menjadi 20 mm. Jika sumber diperbesar dahulu dan kemudian di-offset 10 mm, jaraknya tetap 10 mm. `scene.scale` dan `view.scale` hanya memengaruhi penyajian.

### Join dan ujung

`join` menerima `miter` (default), `round`, dan `bevel`. Sudut dalam mengikuti perpotongan batas yang valid. Sudut luar memakai perpanjangan miter, busur round, atau garis penghubung bevel.

`miterLimit` berupa rasio finite minimal 1 dengan default 4. Rasio dihitung dari jarak titik sudut ke perpotongan miter dibagi jarak offset efektif. Miter memakai bevel saat rasio melampaui batas. Nilai ini tidak mengubah sambungan round atau bevel.

Pada sweep terbuka, `join` juga membentuk ujung.

| Join | Bentuk ujung |
| --- | --- |
| `miter` | Penampang diperpanjang sepanjang tangen keluar sejauh `width / 2`. Jika `miterLimit < √2`, gunakan bevel. |
| `round` | Setengah lingkaran beradius `width / 2`, berpusat pada titik tengah penampang. |
| `bevel` | Garis melintang tepat pada ujung lintasan. |

Sweep tertutup tidak memiliki ujung.

### Hasil dan presisi

`result.mode` menerima `multi` (default) atau `single`. Multi menghasilkan collection berisi semua hasil terpisah dan boleh kosong. Single memilih satu hasil. `result.pick` hanya berlaku untuk single, dengan default `first`, serta menerima `last` dan indeks integer. Indeks negatif dihitung dari akhir. Pilihan yang tidak tersedia menghasilkan error.

Hasil sweep dan hasil offset tertutup dapat dipakai sebagai operand Boolean. Hasil collection dipilih melalui indeks. Kontur tertutup mengikuti urutan kanonik Boolean, sedangkan offset terbuka mengikuti arah sumber.

Kurva diaproksimasi berdasarkan batas deviasi maksimum 0,01 mm dalam koordinat model. Transformasi sumber diperhitungkan saat memilih toleransi sampling. Input degenerat atau tidak valid menghasilkan diagnostik.

## 3. Keputusan O1–O9

| ID | Keputusan |
| --- | --- |
| O1 | Sumber geometri yang tercantum pada bagian 2 diproses sebagai lintasan, termasuk batas hole. |
| O2 | Hasil default berupa collection. Semua kontur yang benar-benar terpisah dipertahankan. Single memakai aturan pick. |
| O3 | `distance` wajib nonnegatif, `width` wajib positif, dan sisi default `left`. |
| O4 | `closed` hanya untuk sumber inline. Join menentukan ujung sweep terbuka. |
| O5 | Sweep menggabungkan area yang bertumpuk. Offset tertutup memerlukan kontur sederhana. |
| O6 | Sampling memakai batas deviasi 0,01 mm. Transformasi sumber sebelum operasi, transformasi hasil sesudah operasi. |
| O7 | Referensi mengikuti dependency graph. Hasil memiliki ID stabil dan anak collection berindeks. Siklus ditolak. |
| O8 | Field yang bertentangan, nilai tidak valid, sumber salah tipe, dan pick di luar rentang menghasilkan diagnostik. |
| O9 | Kontrak aktif tetap v0.5. Parser, schema, completion, dan snapshot spec diselaraskan. |

## 4. Tahapan dan bukti

### Tahap 0 — Audit dan keputusan

- [x] Periksa `path.offset`, path segments, clone, Boolean, dan transformasi pada Spec, Core, Geometry, serta Flutter.
- [x] Bakukan keputusan O1–O9 dan catat fitur yang ditunda.

### Tahap 1 — Kontrak dan fixture

- [x] Amendemen spec v0.5 pada `geometry/13-object-model.md` dan `geometry/14-geometry-objects.md`.
- [x] Sinkronkan snapshot Flutter dengan SHA spec lokal dan periksa digest.
- [x] Tambahkan fixture lintas engine di [fixtures/planar](../../fixtures/planar/cases.json). Cakupan meliputi arah, join, ujung, kontur pecah, kolaps, kurva, persilangan, dan hole.
- [x] Pertahankan pengujian kompatibilitas path dan Boolean yang sudah ada.

### Tahap 2 — Implementasi geometri

- [x] Implementasikan operasi pada `geometry/src/planar-offset-sweep.ts` dan `flutter/lib/src/geometry/planar_offset_sweep.dart`.
- [x] Integrasikan resolver, validasi, dependency graph, transformasi, dan hasil pada Core serta Flutter.
- [x] Uji perubahan sumber, siklus Core, hasil kosong, pemilihan anak, komposisi Boolean, dan lintasan terbuka panjang.
- [x] Jalankan perbandingan TypeScript dan Dart melalui `pnpm run planar:conformance`.

### Tahap 3 — Consumer dan bukti lokal

- [x] Selaraskan schema dan completion language service serta katalog kosakata.
- [x] Uji renderer SVG, CLI, Playground, dan ekspor Flutter untuk sweep dengan hole. Flutter mempertahankan hole pada path dan polygon.
- [x] Audit remark-relgeo, remark-relgeo-hl, MCP, dan doc-site. Surface tersebut memakai pemilik semantik atau corpus spec dan tidak memerlukan engine geometri terpisah.
- [x] Tambahkan pemeriksaan parity ke job Flutter pada workflow Integration.
- [x] Jalankan suite TypeScript, lint, suite Flutter, pemeriksaan vocabulary, dan snapshot lokal.
- [x] Jalankan gate integrasi sumber pada kandidat root dengan 40 tahap lulus.
- [x] Verifikasi CI child untuk revisi yang dipush.
- [x] Jalankan CI hosted kandidat sumber. Job verify, Flutter, Linux, Windows, dan macOS lulus pada [Integration #50453079370](https://github.com/relgeo/workspace/actions/runs/50453079370).
- [x] Merge lima PR submodule dan verifikasi CI pada revisi main yang dicatat di [record 0.5.5](../releases/0.5.5.json).
- [x] Terima PR root dan selaraskan evidence serta gitlink melalui Rencana 15. PR [#617](https://github.com/relgeo/workspace/pull/617), [#631](https://github.com/relgeo/workspace/pull/631), dan [#630](https://github.com/relgeo/workspace/pull/630) tergabung.
- [x] Verifikasi publikasi paket 0.5.5, consumer, dan Pages melalui [record rilis](../releases/0.5.5.md).
- [ ] Promosikan capability melalui jalur bukti Rencana 15 jika seluruh persyaratannya terpenuhi.

CI child pada `main` lulus untuk [Spec](https://github.com/relgeo/spec/actions/runs/50450816711), [Geometry](https://github.com/relgeo/geometry/actions/runs/50450819907), [Core](https://github.com/relgeo/core/actions/runs/50451528158), [Renderer](https://github.com/relgeo/renderer-svg/actions/runs/50451845292), [language service](https://github.com/relgeo/language-service/actions/runs/50451849102), [CLI](https://github.com/relgeo/cli/actions/runs/50452119209), [Playground](https://github.com/relgeo/playground/actions/runs/50452121989), dan [Flutter](https://github.com/relgeo/flutter/actions/runs/50451723577).

Gate registry publik pada kandidat lokal saat persiapan gagal karena API Geometry dan Core yang baru belum tersedia pada paket npm terbit. Rilis npm tetap mengikuti proses manual. Hasil gate sumber tidak menjadi bukti kelulusan gate registry.

Bukti lokal terakhir mencakup suite TypeScript seluruh workspace, suite Flutter, parity 19 kasus, `language-spec:check`, `spec:snapshot:check`, dan pemeriksaan kebijakan workflow. Snapshot memuat 35 dokumen dengan digest `sha256:63a38aae0519b53099469bffc2f238c2697f67877565577494f001554480f202`.

Untuk mengulang parity setelah memasang dependensi, jalankan `pnpm --dir geometry build`, `flutter pub get` dari direktori Flutter, lalu `pnpm run planar:conformance` dari root. Perintah memakai `dart` dari PATH atau lokasi yang diberikan melalui `DART`.

### Simulasi persiapan rilis npm

Gate publik pada CI root melaporkan 47/53 lulus. Paket terbit masih memakai API
Geometry/Core sebelum perubahan ini. Simulasi di salinan terpisah membangun dan
menguji lima paket, membuat tarball dengan `npm pack`, lalu memasangnya pada
proyek npm terisolasi. Smoke berhasil merender sweep berlubang dari paket
terpasang. Simulasi memakai tarball lokal dan belum membuktikan registry publik.

Pada tahap simulasi, versi kandidat disiapkan pada branch submodule dan dicatat
dalam [record 0.5.5](../releases/0.5.5.md). Publikasi kemudian diselesaikan owner
dan diverifikasi bersama consumer serta Pages. Tabel berikut mencatat rencana
perubahan versi saat persiapan.

| Paket | Terbit | Usulan | Alasan |
| --- | --- | --- | --- |
| `@relgeo/geometry` | 0.5.2 | 0.5.3 | API offset, sweep, dan topologi Boolean |
| `@relgeo/core` | 0.5.4 | 0.5.5 | Resolver dan validasi memakai API Geometry baru |
| `@relgeo/renderer-svg` | 0.5.3 | 0.5.4 | Identitas render untuk clone bertingkat |
| `@relgeo/language-service` | 0.5.2 | 0.5.3 | Schema, completion, dan diagnostik objek baru |
| `@relgeo/cli` | 0.5.2 | 0.5.3 | Dependensi minimum Core dan Renderer untuk fitur baru |

Urutan persiapan mengikuti matriks kompatibilitas. Core memerlukan
`@relgeo/geometry: ^0.5.3`. Renderer memerlukan Geometry yang sama.
Language Service memerlukan Core `^0.5.5`, dan CLI memerlukan Core
`^0.5.5` serta Renderer `^0.5.4`. Dependensi pengembangan Core
terhadap Renderer tetap memakai rentang lama agar instalasi mandiri Core tidak
menunggu publikasi Renderer. Renderer dapat menggunakan Core baru setelah
Core terbit. Matriks dan lockfile workspace telah diselaraskan dengan kandidat.

Setelah publikasi manual, jalankan verifikasi registry dan gate publik, lalu
ikuti refresh lockfile consumer serta bukti Pages melalui Rencana 15. Status
release dan capability tetap menunggu bukti tersebut.

## 5. Batas yang ditunda

- Lebar variabel dan interpolasinya sepanjang lintasan.
- Profil miring seperti ujung pena kaligrafi, termasuk orientasi terhadap lintasan atau koordinat model.
- Sweep profil arbitrer, sweep 3D, dan informasi tingkat jalan.
- Pembuktian lintas platform dan koordinat ekstrem melalui CI hosted serta pengujian lanjutan.

## 6. Kriteria penerimaan

- Sumber dan parameter mengikuti kontrak v0.5 serta menghasilkan diagnostik ketika tidak valid.
- Hasil memenuhi aturan sisi, join, ujung, topologi, dan transformasi.
- Hasil tertutup dapat digunakan oleh Boolean dan hasil berlubang tetap berlubang pada ekspor.
- Consumer yang menyatakan dukungan memiliki bukti pengujian pada revisi yang sama.
- CI, gitlink, promosi capability, dan rilis mengikuti batas bukti Rencana 15.
