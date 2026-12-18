# Rekonsiliasi Boolean lokal — 2026-12-18

Dokumen ini menghubungkan klaim lama dengan kontrak v0.5 dan bukti checkout
lokal Rencana 19. Status capability resmi, rilis, dan evidence hosted tetap
menunggu Tahap 6. Baris historis di bawah masih berguna untuk membaca hasil
audit pada tanggalnya.

| Surface | Klaim lama atau batas | Kontrak dan bukti lokal saat ini |
| --- | --- | --- |
| Geometry | [Matrix](./capability-matrix.md) dan [reconciliation](./reconciliation.md) menahan union/xor dan operand non-rect pada fixture 15. | [Geometry 16.4](../../../spec/id/geometry/16-collection-objects.md) mencakup empat operasi, lima keluarga closed shape, holes, dan hasil terpilih. [Matriks bersama](../../../fixtures/boolean-matrix/cases.json) mencakup 600 hasil dan batas topology. |
| Core | [Reconciliation](../core-runtime/reconciliation.md) merekam batas result dan fixture pada audit lama. | Resolver memetakan `multi` default, `single.pick`, error, dan identitas. [Runner](../../../scripts/run-boolean-matrix.mjs) menguji hasil serta 31 batas diagnostik. |
| Flutter | [Matrix](../flutter-workbench/capability-matrix.md) menyebut rectangle intersect/subtract. | Engine native dan resolver diuji dengan matriks yang sama, 100 kombinasi komposisi, serta batas sentuhan pada sisi dan titik. Canvas dan SVG mirror mengikuti koordinat geometri untuk `x`, `y`, dan `both`. Suite lokal 451 tes lulus. |
| Renderer-SVG | [Reconciliation](../renderer-svg/reconciliation.md) membatasi proyeksi pada fixture 15 dan error lama. | Renderer memproyeksikan hasil Core. Runner membandingkan semantic SVG untuk seluruh 600 hasil. Geometri tetap dimiliki engine. |
| CLI | Bukti fixture lama mencakup error multipart. | Runner membandingkan SVG CLI dengan renderer untuk setiap skenario matriks. Error `single` memilih hasil yang diminta dan menolak empty atau pick invalid sesuai kontrak. |
| Language Service | Katalog dan schema memiliki batas struktural. | [Completion](../../../language-service/src/completions.ts) memuat operasi dan opsi result. Tes batas struktur berjalan pada runner. Validasi geometri tetap dilakukan resolver. |
| Playground | Contoh aktif menggunakan circle/rect dan operasi CSG. | [Contoh](../../../playground/src/assets/examples/basics/v05_boolean_csg.yaml) memakai v0.5 dan empat operasi. Worker dan browser lulus pada gate lokal. |
| Markdown dan website | Halaman dapat merujuk hasil build atau revision yang berbeda. | Plugin memakai jalur Core/renderer. Build dan provenance doc-site lulus secara lokal. Deployment publik tetap memerlukan evidence revision terkait. |
| MCP | Adapter meneruskan validasi ke host. | Tes pipeline memakai resolver Flutter. [Tes HTTP loopback](../../../flutter/test/boolean_mcp_http_test.dart) memakai server desktop, bridge, resolver, dan proyeksi diagnostik nyata untuk dokumen aktif. Tool standalone `relgeo_validate_source` belum diekspos host desktop. UI penuh dan transport di luar loopback memerlukan bukti tersendiri. |
| Spec dan compatibility | [Katalog bahasa](../language-specification/reconciliation.md) serta [audit compatibility](../../compatibility-behavior-audit.md) mencatat batas lama. | Spec aktif menjelaskan operasi, pemilihan island, sentuhan, dan error. Compatibility line tetap 0.5 dengan pengecualian Rencana 19 yang disetujui. |

## Bukti dan batas

- Matriks mencakup enam relasi, empat operasi, dan 25 pasangan terarah.
  Uji tambahan mencakup 100 kombinasi operasi/family/transformasi dan chaining
  clone, hasil single, serta child collection. Kasus transformasi memakai
  satu operasi per pipeline atau clone bertingkat.
- Sentuhan sisi dan titik diuji pada koordinat sejajar serta miring, dalam
  kedua urutan operand dan enam permutasi tiga operand. Jarak hingga `1e-7`
  diperlakukan sebagai sentuhan.
  Irisan kecil di atas batas tetap dapat dipakai kembali sebagai operand.
- Stress menjalankan 288 kasus per engine dalam dua proses baru. Terdapat
  18 hasil `HOLE_OUTSIDE_BOUNDARY` per engine sesuai perbandingan.
- Gate lokal terbaru lulus 38/39. Baseline strict menolak delapan submodule dengan
  perubahan lokal. Gitlink tetap cocok dengan manifest. Lihat laporan
  `.local/boolean-integration-transform-local-2026-12-18.json`.
- Pemetaan ini tidak mengubah status promosi pada matriks resmi. Hosted CI,
  release, revision consumer, dan deployment tetap dicatat pada Tahap 6.

## Transformasi lintas fitur

[Geometry 15.5](../../../spec/id/geometry/15-composition-objects.md#155-post-geometry-transform-pipeline)
menetapkan eksekusi sesuai urutan penulisan. Resolver TypeScript dan Flutter
kini mengonversi urutan itu ke urutan matriks SVG pada batas resolusi. Titik
`(1, 0)` dengan translasi `(3, 0)` lalu skala `2` menjadi `(8, 0)`.
Urutan sebaliknya menghasilkan `(5, 0)`.

[Fixture 54](../../../fixtures/reference/54-v05-ordered-transforms.yaml)
menguji kedua urutan, clone bertingkat, dan anchor objek asli melalui Core,
Renderer-SVG, CLI, dan Flutter. Uji terarah juga mencakup primitive, group,
rotasi, anchor skalar, dan irisan Boolean. Clone tidak memindahkan sumbernya.
SVG Flutter memakai ID terpisah untuk setiap instance clone dan tetap memilih
root view sesuai koleksi view.

Core juga menjaga anchor target geometry operation pada posisi asal. Uji
terarah menemukan `translate` sebagai geometry operation tersendiri belum
didukung resolver Flutter. Dukungan operation tersebut memerlukan audit
terpisah sebelum diklaim lintas surface.
