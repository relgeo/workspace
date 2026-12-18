# Audit Rekonsiliasi History dengan Spec Aktif v0.5

**Status:** rekonsiliasi spec selesai untuk kontrak yang punya dasar pada
keputusan aktif dan perilaku Core. Gap implementasi lintas consumer yang belum
selaras tetap dicatat terbuka.

**Tanggal audit:** 2026-12-14

**Spec aktif yang dibandingkan:** `spec/id/`, RelGeo DSL v0.5

**Sumber history:** `/Users/agusmade/projects/relgeo/docs/history/`

**Metode:** membaca baseline v0.1 dan delta v0.2–v0.5, memetakan fitur serta
kontraknya ke chapter aktif, lalu menandai item yang tidak tertulis, hanya
tersirat, bertentangan, atau memang ditunda.

## 1. Aturan pembacaan versi

Audit ini menggunakan model versi berikut:

1. v0.1 adalah baseline bahasa.
2. Setiap delta menambahkan, mengubah, atau mencabut kontrak relatif terhadap
   versi sebelumnya.
3. Spec aktif v0.5 mencakup baseline dan delta sampai v0.5, kecuali perubahan
   berikutnya secara eksplisit mencabut atau mengganti kontrak.
4. Delta yang lebih baru daripada versi aktif—misalnya v0.6 ketika v0.5 masih
   aktif—belum menjadi kontrak aktif.
5. Usulan, pertanyaan terbuka, dan item deferred di dalam dokumen delta tidak
   diperlakukan sebagai kontrak hanya karena tercantum di sana.

README history pada sumber legacy masih menyebut delta yang belum diserap ke
pohon spec tidak menjadi source of truth. README spec aktif workspace telah
diperjelas agar kalimat itu dibaca dengan cutoff versi: delta setelah versi
aktif belum berlaku, sementara delta sampai versi aktif diwariskan.

## 2. Temuan gap dan konflik

Bagian ini mencatat keadaan dokumen yang teramati dan status tindak lanjutnya.
Kontrak spec yang diperbarui dijelaskan di tiap temuan; gap implementasi
ditandai terpisah agar tidak disalahartikan sebagai gap spec.

### Status tindak lanjut

| ID | Status spec | Status implementasi |
|---|---|---|
| GAP-HIST-01 `path.offset` | **Spec dilengkapi** di Geometry 14.9 dengan sintaks, source, sisi, default, batas jarak, dan model aproksimasi | **Belum tuntas:** Core TypeScript dan Flutter berbeda default (`left` vs `outside`) serta validation/error handling; semantik `inside`/`outside` untuk source terbuka belum ditegakkan konsisten |
| GAP-HIST-02 `circle.through` | **Spec dilengkapi** di Geometry 14.4 berdasarkan validator/resolver Core | **Implementasi lokal terverifikasi:** regression resolver dan full Flutter suite lulus; conformance lintas surface masih menunggu |
| GAP-HIST-03 Boolean | **Konflik spec diselesaikan** sesuai boundary Decision 08/09 di Geometry 16.4 dan Semantic Guarantees 5.5 | **Tuntas pada batas yang diaudit:** implementasi lebih luas tidak memperluas kontrak aktif; parity untuk surface rectangle active tercatat pada Decision 08/09 |
| GAP-HIST-04 cutoff versi | **README spec aktif diperjelas** untuk delta kumulatif sampai versi aktif dan delta setelahnya | **Sumber legacy di luar workspace belum diubah:** README legacy masih perlu diselaraskan saat pemeliharaan repositori asal |

### GAP-HIST-01 — Sintaks dan semantik `path.offset` tidak lengkap di spec aktif

**Status spec: teratasi sebagian implementasi.** Kontraknya kini tertulis di
`spec/id/geometry/14-geometry-objects.md` §14.9 berdasarkan perilaku Core dan
syntax historis.

`v0.3-delta.md` §12 mendefinisikan bentuk dasar:

```yaml
kampuh:
  type: path
  offset:
    from: outline
    distance: 1.5cm
    side: outside # left, right, outside, inside
```

Delta v0.5 §12.4 juga menyebut `offset` path sebagai utility yang sudah
didukung versi sebelumnya. Tidak ditemukan pencabutan kontrak ini pada delta
v0.4 atau v0.5.

Sebelum tindak lanjut audit ini, spec aktif hanya menyebut sebagian konsekuensi
offset dan belum memberi kontrak normatif lengkap untuk author.

Kontrak spec memilih Core TypeScript sebagai rujukan canonical: source `path`
atau `polygon`, hasil `path`, default `left`, empat pilihan side, jarak
finite/non-negatif, dan deterministik flattening untuk sumber berkurva. Untuk
sumber tertutup, `inside`/`outside` bebas dari winding. Pada sumber terbuka,
hanya `left`/`right` terdefinisi.

Implementasi belum sepenuhnya memenuhi kontrak itu. Core memakai default
`left`; Flutter memakai `outside`. Resolver Flutter tidak menegakkan source
type/error boundary seketat Core. Kedua implementation saat ini menerima
`inside`/`outside` pada open path walau maknanya tidak didefinisikan oleh spec.
Core juga memeriksa self-intersection pada source dan hasil tertutup, sedangkan
jalur Flutter yang diaudit tidak menunjukkan validasi ekuivalen. Maka gap
dokumen ditutup, tetapi item parity implementasi tetap terbuka.

### GAP-HIST-02 — Mode `circle.through` hanya disebut, belum didefinisikan

**Status spec: teratasi sebagian implementasi.** Kontrak lengkap kini tercatat
di `spec/id/geometry/14-geometry-objects.md` §14.4.

Baseline `v0.1-language-spec.md` §12.2 memberi contoh:

```yaml
lingkaran:
  type: circle
  center: A
  through: B
```

Spec kini menyatakan rumus radius sebagai jarak `center` ke `through`, batas
eksklusivitas field, syarat positif/finite, serta diagnostic untuk circle
degenerate. Detail `place + through` mengikuti validator Core: kombinasi itu
belum didukung.

Flutter sebelumnya melakukan konstruksi radius `through`, tetapi tidak
memvalidasi pilihan eksklusif maupun radius positif. Perubahan lokal pada
`flutter/lib/src/core/resolver.dart` kini menerapkan aturan mode saat strict
resolve dan memeriksa center/radius finite serta radius positif; editor mode
tetap tolerant. Regression test khusus mode through lulus dalam
`flutter/test/resolver_test.dart` bersama suite file tersebut (25 test lulus),
dan full Flutter suite lulus (388 test). Conformance lintas surface belum
dijalankan. Ini adalah gap conformance Flutter, bukan alasan mengubah kontrak
spec.

### GAP-HIST-03 — Cakupan Boolean aktif dinyatakan tidak konsisten

**Status: teratasi.** Geometry 16.4 sekarang membedakan operation yang
diimplementasikan dari boundary kontrak aktif; Semantic Guarantees 5.5 merujuk
ke boundary yang sama.

Spec aktif `geometry/16-collection-objects.md` §16.4 mencantumkan empat
supported operation: `union`, `subtract`, `intersect`, dan `xor`. Namun
`core/05-semantic-guarantees.md` menyebut `union` dan `xor` sebagai operasi
yang belum dipromosikan.

Konflik ini sebelumnya telah dicatat dalam
[`docs/decisions/08-boolean-intersection-contract-review.md`](../../decisions/08-boolean-intersection-contract-review.md):
daftar operasi di spec lebih luas daripada boundary yang disetujui untuk
promotion awal. Implementasi yang mendukung suatu operasi tidak dengan
sendirinya menyelesaikan konflik kontrak tersebut.

### GAP-HIST-04 — Batas pewarisan delta belum dinyatakan secara eksplisit

**Status workspace: teratasi.** `spec/id/README.md` kini menetapkan versi aktif
sebagai akumulasi baseline dan delta sampai versi itu; delta setelah versi aktif
belum berlaku.

README history legacy dan README spec aktif sebelumnya dapat terbaca seolah
semua delta harus diserap satu per satu sebelum berlaku. README spec workspace
kini membedakan dengan tegas:

- delta sampai versi aktif, yang menjadi bagian kontrak versi tersebut;
- delta setelah versi aktif, yang belum berlaku.

Ini adalah gap penjelasan versioning, bukan gap fitur DSL.

## 3. Cakupan yang sudah ditemukan di spec aktif

Di luar gap dan konflik pada §2, audit section-by-section tidak menemukan
fitur normatif v0.1–v0.5 berikut hilang dari spec aktif:

| Delta | Area yang dibandingkan | Hasil ringkas |
| --- | --- | --- |
| v0.1 baseline | Document/scene, parameters, constants, derived, profiles, primitives, placement, constraints, expressions, references, units, metadata, evaluation order | Terwakili di chapter core, syntax, geometry, dan presentation; beberapa sintaks lama berevolusi ke bentuk yang lebih baru. `circle.through` adalah pengecualian pada GAP-HIST-02. |
| v0.2 | Polar movement, custom anchors, path dasar, intersection, text, clone, transform pipeline, validation-first constraints, resolver determinism, coordinate spaces, error/DX | Kontrak bahasa tercakup atau diperluas oleh chapter aktif. Dependency graph viewer dan hover documentation adalah kebutuhan tooling, bukan kontrak DSL. |
| v0.3 | Segmented paths, arc/Bezier/polygon, holes, tangent, intersection/query system, typed anchors, fillet/chamfer, offset, numerical semantics | Semua area ditemukan kecuali definisi lengkap `path.offset` (GAP-HIST-01). |
| v0.4 | Typed values, structured parameters/constants/profiles, components/exports, repeat/divide/collections, placement/frame, drawing objects/roles, views/sheets, metadata, holes/Boolean, expression surface, scene defaults, point presentation | Area normatif terwakili; cakupan Boolean perlu rekonsiliasi sesuai GAP-HIST-03. Tooling implications bukan kontrak DSL. |
| v0.5 keputusan | Ellipse, utility/query types, bbox/ClosedShape, path commands/composition, geometry operations, repeat fixed-distance, inherit/local derived, intent, dimension measurements/placeholders, metadata reuse, error/type boundaries | Keputusan yang ditandai diterima telah ditemukan dalam spec aktif. Open questions, kandidat, dan deferred ideas tidak dianggap fitur v0.5 yang hilang. |

## 4. Isi history yang memang belum menjadi kontrak v0.5

Item berikut tercantum sebagai terbuka, kandidat, ditahan, atau deferred di
history v0.5. Ketiadaannya dari spec aktif bukan gap adopsi v0.5 berdasarkan
status yang ditulis di sumber:

- `trim` dan `extend`;
- bentuk lebih luas dari split-by-object/intersection dan project geometry;
- advanced/generalized CAD healing;
- constraint-driven routing dan auto-route yang menghindari obstacle;
- sweep/loft, assembly system, package manager, dan geometri 3D;
- deep merge serta generic object-level `inherit`;
- dimension layout solver penuh, symbolic tolerance/GD&T penuh, dan placeholder
  dimension di luar empat bentuk inti;
- intent yang mengubah geometri atau styling secara otomatis;
- constraint solver umum.

Perlu dibedakan dari bentuk sempit yang sudah aktif. Contohnya, v0.5 menerima
`project(point, line)` tetapi belum menjanjikan projection untuk geometry umum;
`split` aktif memiliki input/boundary tertentu, bukan seluruh ide split yang
tercatat sebagai horizon.

History v0.2 juga memuat Dependency Graph Viewer dan hover documentation.
History v0.5 mengusulkan autocomplete, inspector, dan visual debugging. Itu
merupakan arah kapabilitas tooling/editor. Dokumen ini tidak mengaudit apakah
semua UI/tooling tersebut sudah terimplementasi; ia hanya membedakannya dari
kontrak bahasa normatif.

## 5. Pekerjaan tersisa

Bagian ini memisahkan gap yang masih nyata dari usulan untuk dibahas. Perubahan
spec yang sudah dilakukan tidak otomatis menandakan implementasi semua consumer
telah conformant.

### Gap yang masih terbuka

1. **Parity `path.offset`:** samakan default Flutter menjadi `left`; tegakkan
   jenis source, jarak valid, nilai side, batas open/closed path, serta error
   self-intersection yang dijanjikan.
2. **Selesaikan verifikasi lintas surface `circle.through`:** jalankan fixture
   konformansi untuk field eksklusif, syarat center, radius finite/positif,
   phase/path diagnostic, serta center dan through berimpit; tutup gap setelah
   bukti lintas consumer sesuai kontrak.
3. **README history legacy:** sinkronkan penjelasan cutoff versi pada
   `/Users/agusmade/projects/relgeo/docs/history/README.md` saat repositori
   legacy dapat diedit. Workspace audit ini tidak mengubah file di luar
   workspace.

### Tidak ada usulan perubahan kontrak tambahan

Untuk empat temuan audit ini, tidak ada perubahan bahasa baru yang perlu
diputuskan sebelum pekerjaan konformance implementasi. Batas open-path offset
ditetapkan secara eksplisit di spec sebagai `left`/`right` saja; implementation
yang menerima `inside`/`outside` pada konteks tersebut perlu diperbaiki.

## 6. Sumber yang diperiksa

History legacy (dibaca read-only):

- `/Users/agusmade/projects/relgeo/docs/history/README.md`
- `/Users/agusmade/projects/relgeo/docs/history/v0.1-language-spec.md`
- `/Users/agusmade/projects/relgeo/docs/history/v0.2-delta.md`
- `/Users/agusmade/projects/relgeo/docs/history/v0.3-delta.md`
- `/Users/agusmade/projects/relgeo/docs/history/v0.4-delta.md`
- `/Users/agusmade/projects/relgeo/docs/history/v0.5-delta.md`

Spec aktif workspace yang dibandingkan:

- `spec/id/README.md`
- `spec/id/core/03-scene.md`
- `spec/id/core/05-semantic-guarantees.md`
- `spec/id/core/06-error-model.md`
- `spec/id/geometry/13-object-model.md` hingga `21-constraints.md`
- `spec/id/syntax/07-type-system.md` hingga `12-expressions.md`
- `spec/id/presentation/22-dimension.md` hingga `26-metadata.md`

Dokumen keputusan lokal yang relevan:

- [`Decision 08 — Boolean/Intersection Contract Review`](../../decisions/08-boolean-intersection-contract-review.md)
- [`Decision 09 — Open Work Recommendations`](../../decisions/09-open-work-recommendations.md)

Dalam tindak lanjut audit ini, spec aktif workspace dan dokumen audit diperbarui.
Tidak ada kode, DSL, atau dokumen history legacy di luar workspace yang diubah.
Tidak ada tes atau gate implementasi yang dijalankan.
