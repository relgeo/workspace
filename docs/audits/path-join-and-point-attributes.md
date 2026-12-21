# Temuan terpisah untuk path.join dan atribut point

Temuan ini muncul saat audit Rencana 22 dan sudah ada sebelum perubahan
aritmetika terakhir.

## Status tindak lanjut

Perbaikan tersedia di Core dan Flutter. Fixture bersama
[`path-join-point/cases.json`](../../fixtures/path-join-point/cases.json)
memeriksa urutan segmen, kurva, reverse, transformasi, penutupan, diagnostik,
serta bentuk dan warna point pada SVG. Pemeriksaan Core dijalankan oleh
`scripts/run-path-join-point.mjs` dalam integration gate lokal. Flutter memakai
fixture yang sama melalui staging dan juga memiliki tes mandiri.

Warna point authored mengikuti nama warna CSS dan urutan RGBA untuk hex
empat atau delapan digit. `meta.stroke` atau `meta.fill` eksplisit tetap
diprioritaskan. Hasil CI hosted dan publikasi paket perlu dicatat setelah
revisi ini diterima oleh pipeline terkait.

## Audit lanjutan

Core mempertahankan arah arc untuk `mirror` dengan `axis: both` dan membalik
arah untuk `x` atau `y`. Arah arc juga mengikuti determinan transformasi scale.
Flutter menolak target `reverse` di luar tipe traversal yang ditetapkan spec,
termasuk `clone`, operasi transformasi, dan hasil `reverse` lain. Hasil
`offset` atau `sweep` tunggal tetap dapat dipakai jika berupa path.

Fixture bersama mencakup ketiga sumbu mirror dan target reverse yang ditolak.
Timeout browser dari audit sebelumnya belum dapat direproduksi dalam tiga
pengulangan seluruh suite Playwright lokal. Penyebab timeout belum diketahui.

## Temuan awal — Flutter mengabaikan path.join

Reproduksi pada Flutter membentuk dua `line` dari `[0, 0]` ke `[5, 0]` dan
dari `[5, 0]` ke `[10, 0]`, lalu membuat `path` dengan `join: [a, b]`.
`length(p)` menghasilkan `0` di Flutter dan `10` di Core pada scene mm.

Saat audit, resolver Flutter belum membangun segmen dari `join`. Graf dependensinya
juga belum mencatat target join. Kriteria penerimaan mencakup panjang dan urutan
segmen, target yang dideklarasikan belakangan, penutupan dengan `closeWith`,
target terbalik atau terputus, dan kesetaraan diagnostik dengan Core. Uji juga
jenis segmen dan transformasi yang didukung kontrak join.

## Temuan awal — Atribut authored pada point

[Spec point](../../spec/id/geometry/14-geometry-objects.md) mencantumkan
`pointShape: cross` dan `color: red`. Parser Core menolaknya sebagai field
yang tidak dikenal. Resolver Flutter saat audit juga belum menyalin kedua field
tersebut ke metadata point.

Kriteria penerimaan mencakup contoh literal dari spec, referensi parameter
yang sudah didukung Core, warna hex, serta proyeksi metadata ke renderer.
Uji parser, resolver, dan hasil render pada kedua surface. Aturan precedence
terhadap metadata harus mengikuti kontrak presentasi yang berlaku.
