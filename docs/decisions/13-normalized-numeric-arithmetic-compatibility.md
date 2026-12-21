# Decision 13 — Compatibility aritmetika numerik

**Status** Kontrak implementasi v0.5 dan jalur rilis `0.5.x` disetujui pemilik melalui Rencana 22. Publikasi belum dilakukan.

## Dampak

Hasil evaluasi numerik sekarang memakai tag `number`, termasuk literal panjang,
referensi parameter length, query panjang, serta hasil fungsi dan aritmetika.
Pemanggil `evaluateExpressionTyped` dan `Evaluator.evaluateTyped` yang memeriksa
tag `length` perlu dimigrasikan. Tag deklarasi parameter `length` tetap berlaku.
Perbaikan normalisasi sudut dan persen juga dapat mengubah angka dokumen lama
yang sebelumnya bergantung pada konversi satuan panjang yang keliru.

## Klasifikasi dan batas rilis

Ekspresi panjang yang dahulu ditolak kini dapat dievaluasi sebagai angka.
Pemilik menerima perubahan tag hasil API `length` menjadi `number` sebagai
bagian dari pematangan kontrak numerik pada `0.5.x`. Pemanggil yang memeriksa
tag lama perlu menyesuaikan diri. Perubahan ini dicatat sebagai
`owner-approved-api-refinement` untuk Rencana 22.

Koreksi normalisasi sudut dan persen dapat mengubah hasil geometri dokumen
lama. Misalnya, parameter `50%` dikalikan 100 pada scene mm kini menghasilkan
50, sedangkan hasil lama sekitar 13,229 akibat konversi yang keliru. Pemilik
menerima koreksi tersebut sebagai perbaikan bug. Uji dokumen yang memakai
nilai tersebut untuk geometri dan catat perubahan hasilnya.

DSL tetap `0.5`. Pengecualian ini berlaku untuk perubahan numerik Rencana 22
yang dirinci di sini. Perubahan API atau kontrak lain tetap mengikuti
[Rencana 02](../plans/02-contract-versioning.md). Rilis patch memerlukan
record yang merujuk keputusan ini serta konformansi consumer terdampak.
Record ini tidak menaikkan versi package, menerbitkan npm, atau
mempromosikan capability.

## Migrasi pemanggil

Gunakan `number` untuk membaca hasil numerik evaluator. Untuk mengetahui apakah
input dideklarasikan sebagai panjang, baca deklarasi parameter atau metadata
schema. Gunakan `targetUnit` bila membutuhkan satuan resolusi tertentu. Uji
ulang dokumen yang memakai persen atau sudut pada scene dengan satuan berbeda.
Untuk hasil luas dalam m², misalnya, tulis `(W / 1m) * (D / 1m)`.

Matriks kasus dan bukti implementasi tercatat di
[audit Rencana 22](../audits/22-normalized-numeric-arithmetic.md).
