# Rencana 19 — verifikasi Tahap 6 lokal

**Batas bukti:** checkout lokal 2026-12-18, Node 24.21.0 dan pnpm 10.33.3.
Perubahan Boolean masih berada di working tree. SHA root dan submodule mencatat
HEAD masing-masing, sehingga hasil ini belum menjadi bukti CI untuk perubahan
tersebut. Rilis npm ditunda untuk dilakukan pemilik.

| Pemeriksaan | Hasil | Batas |
| --- | --- | --- |
| Gate integrasi lokal | 38/39 | Baseline strict menolak delapan submodule dengan perubahan lokal. Tahap lain lulus. |
| Gate registry publik | 46/52 | Baseline strict gagal. Core lint/test, renderer test, serta Playground test dan satu tes browser gagal dengan paket registry yang tersedia. |
| Rekonsiliasi lintas surface | 16/24 | Delapan checkout kotor. SHA checkout, gitlink, dan baseline tetap sama; tidak ada stale reference spec pada pemeriksaan ini. |
| Rebaseline Flutter | Lulus, 8 tes regresi | Register historis diperiksa terhadap gitlink root pada revisi historisnya. Flutter, spec, dan snapshot saat ini diperiksa terhadap baseline dan gitlink saat ini. |
| Evidence proposal | Lulus | Proposal diregenerasi dari record Pages terbaru. Status capability dan ledger historis tidak diubah. |

Gate publik menemukan `sampleBooleanSegments` dan `booleanTopologyDistanceLimit`
belum tersedia pada dependency Geometry yang terpasang dari registry, serta
signature lama pada beberapa pemanggilan. Tes Core, SVG, dan Playground juga
menemukan perbedaan hasil dan diagnostik Boolean. Browser dengan dependency
registry lulus 33/34;
tes yang gagal menunggu `INVALID_COLLECTION_ACCESS`. Rilis manual dan refresh
consumer diperlukan sebelum hasil publik dapat diklaim untuk perubahan ini.

[CI Integration root pada `e237a69`](https://github.com/relgeo/workspace/actions/runs/48020172250)
berhasil untuk revisi yang sudah masuk GitHub. Perubahan lokal Rencana 19 belum
tercakup oleh run itu. Promosi status matriks di sini hanya untuk batas lokal
yang diuji. CI kandidat, gitlink baru, package pins, deployment, dan release
record menunggu revisi serta evidence yang sesuai.

Perintah reproduksi menggunakan Node 24 dan Chrome lokal tersedia di bawah.
Laporan JSON lokal disimpan di `.local/boolean-stage6-{local,public,cross-surface}-2026-12-18.json`.

```sh
pnpm run integration:gate -- --local --report=.local/boolean-stage6-local-2026-12-18.json
pnpm run integration:public -- --report=.local/boolean-stage6-public-2026-12-18.json
node scripts/check-cross-surface-reconciliation.mjs --report=.local/boolean-stage6-cross-surface-2026-12-18.json
pnpm run flutter:rebaseline:test
pnpm run flutter:rebaseline:check
```

Pada macOS pengujian browser memakai `PLAYWRIGHT_EXECUTABLE_PATH` ke Chrome
terpasang dan `PLAYWRIGHT_WORKERS=1`. Gate publik dijalankan tanpa `CI` agar
Playwright tidak mengulang tes yang gagal.
