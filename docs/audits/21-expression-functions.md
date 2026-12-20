# Audit fungsi ekspresi v0.5

Matriks ini menghubungkan kontrak publik, jalur implementasi, dan contoh fixture. Setiap nama diperiksa terhadap registry, arity, completion, dan pemanggilan runtime melalui dokumen lengkap. Fixture yang dirujuk berada di [cases.json](../../fixtures/expression-functions/cases.json).

Indeks normatif ada di [bab 12](../../spec/id/syntax/12-expressions.md). Query geometri dan selector mengikuti [bab 20](../../spec/id/geometry/20-geometry-queries.md). Collection mengikuti [bab 19](../../spec/id/geometry/19-collections.md).

## Jalur implementasi

| Kode | Core | Flutter |
| --- | --- | --- |
| N | [expression-contract.ts](../../core/src/expression-contract.ts) · `evaluateBuiltin` | [expression_contract.dart](../../flutter/lib/src/core/expression_contract.dart) · `evaluateBuiltin` |
| G | [evaluator.ts](../../core/src/evaluator.ts) · evaluator query | [evaluator.dart](../../flutter/lib/src/core/evaluator.dart) · evaluator query |
| C | [eval-context.ts](../../core/src/resolver/eval-context.ts) · `createCollectionFunction` | [resolver.dart](../../flutter/lib/src/core/resolver.dart) · `ResolverEvalContext.callFunction` |

Semua jalur memakai pemeriksaan arity pada evaluator. Nama fungsi juga diperiksa pada [registry Core](../../core/src/constants.ts), [graph Flutter](../../flutter/lib/src/core/graph.dart), dan [completion](../../language-service/src/completions.ts).

## Matriks

| Fungsi | Signature | Jalur | Contoh fixture |
| --- | --- | --- | --- |
| `min` | `min(a, ...)` | N | `min(1,2)` |
| `max` | `max(a, ...)` | N | `max(1,2)` |
| `abs` | `abs(x)` | N | `abs(-3)` |
| `clamp` | `clamp(x, min, max)` | N | `clamp(10,0,5)` |
| `round` | `round(x)` | N | `round(1.5)` |
| `floor` | `floor(x)` | N | `floor(1.5)` |
| `ceil` | `ceil(x)` | N | `ceil(1.5)` |
| `sqrt` | `sqrt(x)` | N | `sqrt(4)` |
| `pow` | `pow(base, exponent)` | N | `pow(2,3)` |
| `sin` | `sin(angle)` | N | `sin(90deg)` |
| `cos` | `cos(angle)` | N | `cos(0deg)` |
| `tan` | `tan(angle)` | N | `tan(45deg)` |
| `distance` | `distance(A, B)` | G | `distance(P,Q)` |
| `length` | `length(path)` | G | `length(L)` |
| `perimeter` | `perimeter(shape)` | G | `perimeter(C)` |
| `area` | `area(shape)` | G | `area(C)` |
| `bbox` | `bbox(target)` | G | `bbox(R).width` |
| `width` | `width(target)` | G | `width(R)` |
| `height` | `height(target)` | G | `height(R)` |
| `minX` | `minX(target)` | G | `minX(R)` |
| `maxX` | `maxX(target)` | G | `maxX(R)` |
| `minY` | `minY(target)` | G | `minY(R)` |
| `maxY` | `maxY(target)` | G | `maxY(R)` |
| `midpoint` | `midpoint(A, B)` | G | `midpoint(P,Q)` |
| `polar` | `polar(C, radius, angle)` | G | `polar(P,2,90deg)` |
| `angleBetween` | `angleBetween(A, B)` | G | `angleBetween(P,Q)` |
| `pointAt` | `pointAt(path, t)` | G | `pointAt(L,0.5)` |
| `tangentAt` | `tangentAt(path, t)` | G | `tangentAt(L,0.5)` |
| `normalAt` | `normalAt(path, t)` | G | `normalAt(L,0.5)` |
| `frameAt` | `frameAt(path, t)` | G | `frameAt(L,0.5).point` |
| `tAtLength` | `tAtLength(path, distance)` | G | `tAtLength(L,5)` |
| `closestPoint` | `closestPoint(P, path)` | G | `closestPoint(P,L)` |
| `project` | `project(P, line)` | G | `project(P,L)` |
| `reflect` | `reflect(P, target)` | G | `reflect(P,L)` |
| `toWorld` | `toWorld(P, object)` | G | `toWorld(P,R)` |
| `toLocal` | `toLocal(P, object)` | G | `toLocal(P,R)` |
| `intersection` | `intersection(A, B[, selector])` | G | `intersection(L,C,first)` |
| `concat` | `concat(values...)` | N | `concat("Part-",5)` |
| `format` | `format(template, values...)` | N | `format("R={0}",7)` |
| `charAt` | `charAt(text, index)` | N | `charAt("abc",1)` |
| `count` | `count(items)` | C | `count(nums)` |
| `first` | `first(items)` | C | `first(nums)` |
| `last` | `last(items)` | C | `last(nums)` |

## Temuan dan bukti

- F01 dan D06 ditutup melalui integrasi panjang elips dan Bézier, termasuk panjang parsial lintasan multi-segmen.
- F02, F03, dan D08 ditutup melalui urutan argumen point serta konversi transformasi bertingkat.
- F04, F05, F07, dan F08 ditutup melalui validasi parameter, aritmetika, boolean, short-circuit, dan validasi domain.
- F06 dan D03 ditutup melalui format scalar dan placeholder, serta indeks Unicode pada kedua runtime.
- F09 dan F10 ditutup melalui validasi point dan dukungan selector intersection.
- F11 dan F12 ditutup melalui hook collection pada tahap scalar serta penyelarasan registry dan completion.
- Bounds world-space mencakup transformasi objek dan induk. Fixture mencakup clone, skala nonuniform, hole, dan kurva.

### Tinjauan ulang transformasi

Regresi lintas runtime mencakup koordinat anchor grup bertingkat, urutan
resolusi derived, panjang dan keliling dengan hole, proyeksi, serta
intersection garis dan lingkaran yang ditransformasi. Parameter lintasan
harus berupa number tanpa satuan. Pemeriksaan konformansi juga menolak
exception tanpa kode ketika hasil sukses diharapkan.

Irisan dua batas melingkar dengan transformasi affine dihitung di ruang
lokal salah satu batas. Dua parametrasi rasional terbatas menghasilkan
polinomial derajat empat. Isolasi akar melalui turunan mencakup singgungan.
Kandidat disaring menurut sudut busur di ruang lokal masing-masing, lalu
dikembalikan ke ruang query dan diurutkan secara kanonik. Segmen busur dalam
path diproses dengan cara yang sama saat transformasi relatif nonuniform.
Fixture bersama mencakup empat titik, singgungan sumbu dan miring, tanpa
irisan, batas berimpit, rotasi, refleksi, serta busur pada path.

Jalankan `pnpm run expression:conformance` setelah membangun Core. Untuk Flutter, jalankan `pnpm run flutter:conformance` dengan SDK lokal. Runner Flutter menyalin fixture yang sama ke direktori sementara. Bukti lokal tidak mencakup CI hosted atau publikasi.
