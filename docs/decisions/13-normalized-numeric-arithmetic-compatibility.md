# Decision 13 — Compatibility aritmetika numerik

**Status** Kontrak implementasi v0.5 disetujui melalui Rencana 22. Publikasi belum dilakukan.

## Dampak

Hasil evaluasi numerik sekarang memakai tag `number`, termasuk literal panjang,
referensi parameter length, query panjang, serta hasil fungsi dan aritmetika.
Pemanggil `evaluateExpressionTyped` dan `Evaluator.evaluateTyped` yang memeriksa
tag `length` perlu dimigrasikan. Tag deklarasi parameter `length` tetap berlaku.
Perbaikan normalisasi sudut dan persen juga dapat mengubah angka dokumen lama
yang sebelumnya bergantung pada konversi satuan panjang yang keliru.

## Klasifikasi dan batas rilis

Perubahan tag API publik diklasifikasikan `breaking`. Perbaikan nilai sudut dan
persen perlu diperiksa pada dokumen yang memakai hasil tersebut untuk geometri.
Ekspresi panjang yang dahulu ditolak kini dapat dievaluasi sebagai angka.

Rencana 22 menetapkan DSL aktif `0.5` untuk implementasi ini. Sebelum publikasi,
ikuti [Rencana 02](../plans/02-contract-versioning.md) untuk keputusan line
package yang terdampak dan dampak kontrak pengukuran. Perubahan breaking tidak
boleh diterbitkan sebagai patch kompatibel tanpa jalur kompatibilitas yang
disetujui dan diuji. Record ini tidak menaikkan versi package, menerbitkan npm,
atau mempromosikan capability.

## Migrasi pemanggil

Gunakan `number` untuk membaca hasil numerik evaluator. Untuk mengetahui apakah
input dideklarasikan sebagai panjang, baca deklarasi parameter atau metadata
schema. Gunakan `targetUnit` bila membutuhkan satuan resolusi tertentu. Uji
ulang dokumen yang memakai persen atau sudut pada scene dengan satuan berbeda.
Untuk hasil luas dalam m², misalnya, tulis `(W / 1m) * (D / 1m)`.

Matriks kasus dan bukti implementasi tercatat di
[audit Rencana 22](../audits/22-normalized-numeric-arithmetic.md).
