# RelGeo release records

Folder ini menyimpan keputusan dan evidence release lintas repository. Record di sini bersifat publik: jangan masukkan token, credential, path komputer operator, atau data internal.

## Aturan penggunaan

1. Salin [`TEMPLATE.md`](./TEMPLATE.md) untuk setiap release candidate atau release yang selesai.
2. Tetapkan compatibility line, revision `spec`, release order, package status, consumer status, evidence, dan recovery decision.
3. Simpan snapshot machine-readable dengan nama versi, misalnya `0.5.0.json`. Untuk record `completed`, sertakan `matrixSnapshot.specRevision` agar revision yang benar-benar dirilis tetap immutable ketika matrix aktif maju.
4. Jalankan `pnpm run release:record:check <version>` sebelum review. Validator membandingkan candidate `planned`/`partial` dengan compatibility matrix aktif, sementara record `completed` diverifikasi terhadap snapshot matrix-nya sendiri dan hanya mencocokkan identitas package/consumer dengan matrix aktif. Status `planned` dan `partial` boleh divalidasi sebagai rencana, sedangkan preflight final hanya menerima status `completed`.
5. Jika publish berhenti setelah sebagian package berhasil, ubah status record menjadi `partial`, catat package terakhir yang berhasil, dan tulis forward-fix version. Jangan menghapus atau mencoba menerbitkan ulang versi npm yang sama.
6. Jalankan validator record setelah recovery diisi. Untuk status `partial`, validator memastikan package order konsisten, forward-fix lebih baru dan masih satu compatibility line, serta `noRepublishSameVersion` bernilai `true`.

Record tidak mengaktifkan publish otomatis. Ia menjadi bukti keputusan dan ledger yang dapat diaudit sebelum atau sesudah operator menjalankan publish manual.

## Baseline yang sudah dicatat

- [Kandidat 0.5.8](./0.5.8.md) dan [record](./0.5.8.json) menyiapkan normalisasi aritmetika dan pembaruan tampilan. Publikasi npm masih manual.

- [Kandidat 0.5.7](./0.5.7.md) dan [record](./0.5.7.json) menyiapkan patch kontrak fungsi ekspresi. Publikasi npm masih manual.

- [`0.5.6.json`](./0.5.6.json) dan [`0.5.6.md`](./0.5.6.md) — Rencana 18 selesai.
  Publikasi manual, verifikasi registry, consumer, dan deployment Pages tercatat.

- [`0.5.0.md`](./0.5.0.md) — baseline publik `0.5.0`, dipublish manual dan diverifikasi setelah publish.
- [`0.5.0.json`](./0.5.0.json) — snapshot machine-readable yang divalidasi oleh `release:record:check`.
- [`0.5.1.json`](./0.5.1.json) dan [`0.5.1.md`](./0.5.1.md) — patch release selesai; `core` dan `language-service` tersedia sebagai `0.5.1`, seluruh gate registry/CI dicatat, dan snapshot matrix disimpan untuk audit historis.
- [`0.5.2.json`](./0.5.2.json) dan [`0.5.2.md`](./0.5.2.md) — completed patch release; tujuh versi package tersedia di npm dan `gitHead` cocok dengan source revision yang dicatat. Owner menyetujui release, smoke Playground lulus, kedua consumer lockfile PR tergabung, gitlink root tersinkron, dan Pages deployment/public smoke lulus pada 2026-11-30. Package tidak dipublish ulang.
- [`0.5.3.json`](./0.5.3.json) dan [`0.5.3.md`](./0.5.3.md) — completed aggregate release untuk Global Scene Scale. Empat package dipublish manual dan diverifikasi; consumer, root baseline, Pages deployment, serta smoke `scene.scale` tercatat.
- [`0.5.4.json`](./0.5.4.json) dan [`0.5.4.md`](./0.5.4.md) — planned follow-up untuk display-controls. Hanya `@relgeo/renderer-svg@0.5.3` yang berubah; publish manual, consumer refresh, dan deployment masih menunggu.
- [`0.5.5.json`](./0.5.5.json) dan [`0.5.5.md`](./0.5.5.md) — kandidat Rencana 20; publikasi manual masih ditunda.

Status terkini pada 2026-12-06: release `0.5.3` menuntaskan **2 dari 2** siklus
manual tambahan yang disyaratkan sebelum evaluasi automated publishing/OIDC.
Publishing tetap manual sampai evaluasi dan keputusan OIDC diselesaikan. Kandidat
0.5.4 sedang menunggu satu publish Renderer dengan 2FA; setelah itu lockfile
consumer, gitlink root, dan deployment mengikuti coordinator.

## Evaluasi automation gate — 2026-10-08

Keputusan 2026-09-23 mensyaratkan dua release manual tambahan sebelum evaluasi
OIDC. Audit repository dan registry pada tanggal ini menghasilkan **0/2**
release pascakeputusan yang dapat dicatat sebagai `completed`: registry masih
menunjukkan `@relgeo/core@0.5.1`, belum ada record `0.5.2` atau sesudahnya,
dan `npm whoami` mengembalikan `401 Unauthorized`. Karena publish manual
dengan 2FA/passkey belum dapat dijalankan, automation tetap **disabled**.

Evidence lokal yang dapat diulang:

- `pnpm run compatibility:check`: `283 passed, 0 failed`;
- `NPM_CONFIG_CACHE=/private/tmp/relgeo-npm-cache pnpm run release:audit`:
  `106 passed, 0 failed`;
- `pnpm run release:record:check 0.5.0`: `35 passed, 0 failed`;
- `pnpm run release:record:check 0.5.1`: `35 passed, 0 failed`;
- `pnpm run release:record:failure`: failure-injection recovery guard lulus.

Audit default `release:audit` sempat gagal karena cache npm lokal tidak dapat
ditulis; penggunaan cache sementara di atas menutup masalah lingkungan tanpa
mengubah cache pengguna. Registry verification tidak dipromosikan menjadi
evidence baru karena probe serial registry dihentikan setelah timeout dan
tidak menghasilkan laporan lengkap.

Gate automation hanya boleh dibuka setelah dua record `completed` baru masing-
masing memuat preflight, compatibility/integration, tarball, manual publish
2FA/passkey, registry verification, dan public integration. Jika publish
berhenti setelah sebagian package, simpan record `partial` dan lakukan
forward-fix pada versi patch yang lebih baru; jangan republish versi yang sama.
