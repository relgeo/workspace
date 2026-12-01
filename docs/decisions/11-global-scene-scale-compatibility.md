# Decision Record 11 — Global Scene Scale Compatibility Boundary

**Status keputusan:** disetujui untuk kontrak normatif v0.5; implementasi runtime
dan consumer tetap merupakan task lanjutan.  
**Tanggal:** 2026-12-01  
**Owner:** relgeo/workspace + relgeo/spec  
**Terkait:** [Plan 16 — Global Scene Scale](../plans/16-global-scene-scale.md)

## 1. G8 audit

Audit terhadap [Sub-Rencana 02 — Contract Versioning](../plans/02-contract-versioning.md)
dan `docs/compatibility-matrix.json` memakai policy revision berikut:

```txt
g8-scene-scale-2026-12-01-r1
```

Keputusan: **`patch-compatible` pada compatibility line `0.5`**.

Alasannya:

- `scene.scale` bersifat opsional dan default `1:1`, sehingga dokumen yang
  belum memakainya mempertahankan perilaku presentasi sebelumnya;
- `scene.width`, `scene.height`, dan `scene.alignment` adalah field opsional
  baru dengan diagnostic contract yang terpisah;
- view yang sudah ada tetap memiliki `views.<id>.scale` mandiri;
- perubahan ini tidak mengubah world-space geometry, object/group transform,
  anchor, constraint, atau nilai dimension model;
- sheet tanpa view secara eksplisit tidak dipromosikan menjadi whole-scene mode.

Perubahan akan menjadi `breaking` hanya jika implementasi berikutnya mengubah
semantik dokumen lama tanpa field baru, mengubah arti `views.<id>.scale`, atau
menaikkan compatibility line secara eksplisit melalui decision record baru.

## 2. Release boundary

Perubahan pada record ini hanya membekukan source-of-truth spec dan contract
evidence. Ia **tidak** membuat release package, tidak menaikkan versi package,
tidak mengubah dependency range, tidak me-refresh lockfile, dan tidak memicu
production deployment.

| Artefak | Keputusan untuk perubahan ini |
| --- | --- |
| Compatibility line | tetap `0.5` |
| Package version | belum berubah; implementasi package belum menjadi bagian task ini |
| Internal dependency range | tetap `^0.5.0` |
| Lockfiles | tidak berubah; tidak ada dependency resolution baru |
| Release record | tidak dibuat sebagai release; spec-only freeze bukan no-op release |
| Production deployment | bukan dependency dan tidak dijalankan |
| Release berikutnya | jika implementasi package dirilis, klasifikasikan sebagai `patch-compatible` dan bump patch package yang terdampak; jangan republish versi yang sama |

Dengan demikian, tidak ada no-op release yang dipakai untuk “membawa” kontrak
ini. Release baru hanya boleh dibuat ketika ada perubahan package/consumer nyata
dan evidence implementation yang sesuai.

## 3. Provenance chain

Source normatif berada di `spec/id`. Setelah perubahan spec dikomit pada child
repository, provenance wajib tetap membentuk rantai berikut:

```txt
spec child commit
  = root spec gitlink
  = docs/integration-baseline.json submodule revision
  = docs/compatibility-matrix.json contract.specRevision
  = flutter/assets/relgeo_spec/v0.5/manifest.json revision
```

Snapshot Flutter adalah generated projection, bukan source of truth. Lockfile
dan package provenance tetap pada baseline yang sama karena task ini tidak
mengubah package graph.

## 4. Contract test boundary

`fixtures/diagnostics/scene-scale-contract.json` dan
`scripts/check-scene-scale-contract.mjs` memeriksa syntax, default, view
selection, non-double-scaling, diagnostics code/path, dan explicit sheet
non-goal. Test ini memeriksa kontrak dokumentasi secara deterministik; ia tidak
mengklaim bahwa parser, renderer, Flutter, browser, atau production runtime
sudah mengimplementasikan fitur.
