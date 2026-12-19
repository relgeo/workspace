# Sub-Rencana 15 — Otomatisasi Workflow RelGeo End-to-End

**Status:** Child CI/notifier sudah terpasang pada 12 child. Jalur provider
child → root sync PR → auto-merge setelah required checks terbukti untuk tujuh
repo package baru (geometry, core, renderer-svg, language-service, CLI, dan dua
remark plugin) serta pilot Flutter, Playground, MCP, dan website. Pages
build/deploy/public smoke terbaru sukses pada graph yang diterima. Jalur
`spec` kini memiliki coordinator: CI spec sukses memperbarui snapshot Flutter;
CI Flutter kemudian memicu satu root sync PR yang menyatukan gitlink spec,
gitlink Flutter, dan compatibility matrix. Replay manual Playground serta
event alami `spec` workflow-only telah sampai ke ledger melalui PR #60.
Audit provider 2026-12-01 juga mencocokkan push CI dan notifier `workflow_run`
pada SHA yang sama untuk seluruh 12 child (rinciannya di §1.2). Ini membuktikan
cakupan event CI→notifier; hal itu belum membuktikan perubahan konten normatif
`spec` selalu menghasilkan snapshot/relay yang benar, atau menutup seluruh
consumer transitive.
Root Integration kini memiliki empat scope: record ledger saja, file rencana
workflow saja, pointer Playground/doc-site saja (beserta baseline hasil
regenerasi yang menyertai perubahan pointer), dan full. Scope ledger sudah
terverifikasi provider
melalui PR evidence #64, #65, dan #69; implementasi scope Playground/doc-site
mempertahankan build dan provenance kandidat Pages sambil melewati Flutter
lintas platform, suite integrasi luas, audit tarball, serta registry publik.
Scope Pages tetap membangun package dependency yang diperlukan, menjalankan
browser checks Playground, dan memeriksa build, provenance, serta artifact
Pages kandidat. Perubahan baseline tanpa perubahan pointer tetap memilih scope
full.
Pada 2026-12-06, review kandidat Playground menemukan bahwa browser gate hanya
berjalan pada scope `pages`, sehingga perubahan gitlink dalam scope `full`
tidak memeriksa interaksi browser dengan dependency graph terbarunya. Workflow
kini menjalankan browser checks kandidat pada kedua scope `pages` dan `full`.
PR #447/run [#47549751371](https://github.com/relgeo/workspace/actions/runs/47549751371)
membuktikan full scope menjalankan dan meluluskan browser suite, build
Playground/doc-site candidate, provenance, dan artifact verification pada
gitlink Playground+Renderer+Flutter yang valid. Public-registry gate tetap
terpisah dan menunggu Renderer package source terbaru dipublish serta lockfile
consumer di-refresh.
Stimulus Renderer 0.5.3 kemudian membuktikan satu gap auto-sync lain:
repository-dispatch diterima, tetapi root sync berhenti di compatibility check
karena `docs/compatibility-matrix.json` masih menyimpan `renderer-svg@0.5.2`
sementara checkout source valid sudah `0.5.3` (run
[#47550668407](https://github.com/relgeo/workspace/actions/runs/47550668407)).
Root sync kini mengisi versi matrix dari `package.json` pada exact child SHA
yang telah lulus CI, hanya untuk paket publik yang terdaftar; guard menolak
compatibility line berbeda, downgrade, dan nama package yang tidak cocok.
Failure-injection lokal membuktikan update, idempotensi, dan penolakan tersebut.
Provider event sesudah workflow ini diterima masih diperlukan untuk menandai
gap ini tertutup. Kandidat PR #447/run
[#47552272443](https://github.com/relgeo/workspace/actions/runs/47552272443)
meluluskan integration verify termasuk failure-injection test sinkronisasi
versi matrix; run provider child→root yang memakai workflow baru di `main`
tetap menunggu setelah PR dan rilis Renderer melewati public gate.
Scope planning berlaku untuk `docs/plans/*.md`, `docs/decisions/*.md`, dan
indeks naratif ledger `docs/evidence/ledger/README.md`: ia tetap menjalankan validasi statis `verify`,
tetapi tidak membangun produk atau memicu Pages karena file tersebut bukan
bagian dari graph produk. Scope ini memungkinkan status rencana dan bukti
provider diperbarui tanpa memulai full gate. Classifier awal masuk melalui PR
[#79](https://github.com/relgeo/workspace/pull/79); bukti provider untuk PR
plan-only tercatat di PR [#80](https://github.com/relgeo/workspace/pull/80),
run PR [#46473554529](https://github.com/relgeo/workspace/actions/runs/46473554529),
dan run pascamerge [#46473701489](https://github.com/relgeo/workspace/actions/runs/46473701489).
Full `verify`, public, Flutter conformance, Linux, dan Windows lulus pada CI PR;
macOS masih queued saat owner memakai pengecualian merge yang sudah disetujui.
Run pascamerge [#46473043570](https://github.com/relgeo/workspace/actions/runs/46473043570)
menjalankan full scope karena commit tersebut juga mengubah workflow. PR plan-only
ini menguji classifier dan `verify`; push setelah merge menguji guard Pages.
Keduanya provider-terverifikasi: PR run memilih `planning` dan lulus `verify`,
sedangkan main run pascamerge juga memilih `planning`, melewati job Flutter dan
public, serta menyelesaikan refresh-pages dengan dispatch dilewati.
Siklus plan-only terbaru mengulang jalur tersebut: PR
[#193](https://github.com/relgeo/workspace/pull/193) merge pada root `778f4ac`;
Integration main
[#46773934792](https://github.com/relgeo/workspace/actions/runs/46773934792)
memilih `planning`, `verify` lulus, gate Flutter/public/platform dilewati, dan
Pages dispatch dilewati. Record run otomatis masuk melalui evidence PR
[#194](https://github.com/relgeo/workspace/pull/194), yang merge setelah
`verify`. Ini membuktikan ulang jalur dokumentasi → validasi → evidence
ingestion; karena scope-nya planning, ini tidak menguji independensi gate
`public` ketika `verify` gagal.
Kasus itu juga menunjukkan batas classifier: branch PR #195 dibuat sebelum
record evidence PR #194 masuk ke `main`; run awal
[#46774886439](https://github.com/relgeo/workspace/actions/runs/46774886439)
memasukkan file ledger yang hanya ada di base sebagai perubahan PR dan mulai
menjalankan scope `full`, lalu dibatalkan. Setelah branch di-rebase, run
[#46775363840](https://github.com/relgeo/workspace/actions/runs/46775363840)
memilih `planning`, `verify` lulus, dan gate produk dilewati. Perbaikan PR
[#197](https://github.com/relgeo/workspace/pull/197) menghitung diff PR dari
merge-base serta memasukkan kontrak scope ke `verify`. Provider test setelah
perbaikan kini lulus pada PR [#198](https://github.com/relgeo/workspace/pull/198):
branch dokumentasinya tetap berbasis sebelum PR #197, Integration
[#46777786053](https://github.com/relgeo/workspace/actions/runs/46777786053)
memilih scope `planning`, `verify` lulus, sedangkan Flutter, public, seluruh
platform, dan Pages dilewati; PR #198 lalu merge otomatis.
Perluasan agar `docs/decisions/*.md` ikut memakai scope ini terbukti lewat PR
[#118](https://github.com/relgeo/workspace/pull/118): verify lulus, sedangkan
Flutter, Linux, macOS, Windows, dan public dilewati. Main run
[#46527026021](https://github.com/relgeo/workspace/actions/runs/46527026021)
juga memilih `planning`, lulus `verify`, melewati gate produk/platform, dan
melewati token serta dispatch Pages. Evidence otomatis tergabung melalui
[PR #119](https://github.com/relgeo/workspace/pull/119).
Perluasan workflow untuk README ledger masuk melalui PR
[#82](https://github.com/relgeo/workspace/pull/82). Karena workflow ikut berubah,
PR tersebut memilih `full`; classifier, `verify`, public, Flutter conformance,
Linux, dan Windows lulus, sedangkan macOS tetap queued dan owner memakai jalur
bypass yang telah disetujui. Run main
[#46476145225](https://github.com/relgeo/workspace/actions/runs/46476145225)
memilih full scope; seluruh job selain macOS selesai sukses. Job refresh-pages
berhasil dispatch website, deployment
[#46476791619](https://github.com/relgeo/relgeo.github.io/actions/runs/46476791619)
dan public smoke lulus, lalu evidence otomatis masuk melalui
[PR #84](https://github.com/relgeo/workspace/pull/84). Path README bersama file
rencana sekarang provider-terverifikasi: PR [#85](https://github.com/relgeo/workspace/pull/85)
memilih `planning` pada run
[#46477858379](https://github.com/relgeo/workspace/actions/runs/46477858379),
`verify` lulus, dan gate produk/public dilewati. Run main
[#46478096348](https://github.com/relgeo/workspace/actions/runs/46478096348)
juga lulus dengan scope `planning`; token dan dispatch Pages dilewati. Run full
pascamerge PR #82 akhirnya selesai sukses setelah macOS runner tersedia. Run
tersebut di-ingest otomatis dan evidence-nya tergabung melalui
[PR #86](https://github.com/relgeo/workspace/pull/86); run intake
[#46479133271](https://github.com/relgeo/workspace/actions/runs/46479133271)
sukses.
Scope ini menargetkan jalur cepat untuk perubahan tampilan Playground. Jalur
produk alami kini terbukti oleh perubahan tombol `Wrap lines`: Playground CI
#46483192176 lulus dan evidence child masuk lewat PR #90; root sync PR #91
menerima gitlink `a26b7fd5267eda9ecbfbc7ce128b3d508599b9ce` setelah kandidat
Pages lulus; deployment #46484406077 dan public smoke sukses. Deployment
berikutnya #46487560971 mencatat Playground revision yang sama di accepted
root `b726296fddaef426345bf163f2eb2093abea3df4`, dengan public smoke sukses.
Ini membuktikan perubahan UI Playground yang valid dapat mencapai doc-site tanpa
pin SHA Playground yang dipilih manual.

Siklus itu juga mengungkap gap pada ingestion Root Integration untuk scope
Pages-only yang tidak menghasilkan artifact root. Writer evidence kini
mencatat outcome setiap gate dan menerima daftar artifact kosong sesuai schema
v3. Perbaikan masuk lewat PR #93; Root Integration penuh #46487045091 lulus
seluruh job dan evidence v3 otomatis dicatat melalui PR #95. Untuk menguji
scope tanpa artifact, run Pages-scope #46483962888 direplay pada accepted root
yang sama. Attempt 2 lulus; evidence `artifacts: []` beserta gate outcomes
tercatat dan merge melalui PR #98. Deployment replay #46495310314 dan public
smoke juga lulus. Rerun ingestion historis #46484428274 memakai definisi
workflow lama dan gagal karena argumennya belum diperbarui; run gagal tersebut
telah dihapus setelah jalur terkini terbukti. Workflow aktif tetap
dipertahankan.
Pada scope full, public-registry gate kini dapat berjalan paralel dengan
`verify`: hasil validasi package publik tidak menunggu atau hilang ketika gate
workspace lokal gagal. Kedua gate tetap independen dan kegagalan salah satunya
tetap membuat Integration gagal. Provider membuktikan keduanya mulai paralel
dan lulus pada PR [#74](https://github.com/relgeo/workspace/pull/74), run
[#46466495342](https://github.com/relgeo/workspace/actions/runs/46466495342).
Cabang ketika `verify` gagal secara alami belum teramati.
Coordinator refresh lockfile Playground/doc-site kini tersedia di source. Ia
hanya berjalan setelah release record completed dan versi tepat terverifikasi
di npm. Owner menyetujui record `0.5.2`; ketujuh versi target sudah tersedia di
npm dengan `gitHead` yang cocok dengan source record, dan smoke Playground
publik lulus. Record completed kini memicu refresh provider untuk Playground
dan doc-site; hasil PR downstream dicatat setelah workflow berjalan.
Root/Pages evidence ledger juga membuktikan ingestion deployment Pages. Child CI
evidence terbukti melalui replay Playground dan event alami `spec` hingga
ledger PR #60; audit terbaru membuktikan pasangan push CI→notifier untuk 12 child.
Release validation ingestion untuk record completed 0.5.2 kini
terbukti melalui run #46522335228, intake #46522398071, dan ledger PR #111.
Pengaman mencegah merge ledger memicu deployment Pages berulang. Perubahan
normatif `spec`, standardisasi toolchain, dan replay lintas stage yang menyeluruh masih merupakan
gap. Satu replay nyata ringkasan Root Integration→public→Pages→release sudah cocok dengan ledger; bukti pasangan CI→notifier child lain bukan bukti semua stage downstream.
Root Integration kini memilih scope berdasarkan seluruh path yang berubah.
PR yang hanya menambah record JSON ledger tetap menjalankan classifier dan
validasi statis (`verify`, termasuk integritas ledger), tetapi melewati build
Flutter lintas platform, gate integrasi lokal, audit tarball release yang
memerlukan hasil build, kandidat Pages, dan registry publik. Perubahan lain,
event tanpa rentang SHA yang dapat diverifikasi, serta `workflow_dispatch`
tetap menjalankan scope penuh. Bukti provider: evidence PR [#64](https://github.com/relgeo/workspace/pull/64),
[#65](https://github.com/relgeo/workspace/pull/65), dan [#69](https://github.com/relgeo/workspace/pull/69)
lulus `verify` masing-masing dalam 31, 40, dan 47 detik; seluruh gate berat
berstatus skipped. Run main [#46455831520](https://github.com/relgeo/workspace/actions/runs/46455831520)
juga sukses dengan verifier statis dan gate berat dilewati.
Concurrency root awalnya diubah agar update PR membatalkan run lama pada PR
yang sama, sedangkan `cancel-in-progress` untuk push `main` bernilai false.
Perubahan PR [#67](https://github.com/relgeo/workspace/pull/67) lulus seluruh
gate penuh; main run [#46454588277](https://github.com/relgeo/workspace/actions/runs/46454588277)
selesai sukses saat Pages evidence PR #68 di-merge. Namun run penuh
[#46464215383](https://github.com/relgeo/workspace/actions/runs/46464215383)
kemudian menunggu runner macOS, lalu berakhir dengan job macOS `cancelled`
setelah push ledger PR #73 masuk; run evidence
[#46465353544](https://github.com/relgeo/workspace/actions/runs/46465353544)
baru mulai sesudahnya. Ini menunjukkan bahwa satu concurrency group bersama
masih dapat mengganti run `main` yang tertahan sebagai pending walaupun
`cancel-in-progress` bernilai false. PR [#75](https://github.com/relgeo/workspace/pull/75)
memberi tiap push atau dispatch group unik berbasis run ID, sementara update
pada PR yang sama tetap berbagi group dan membatalkan run usangnya; full CI PR
#75 lulus. Provider membuktikan main run
[#46469435073](https://github.com/relgeo/workspace/actions/runs/46469435073)
dimulai saat run lama #46467495084 masih `queued`, lalu selesai sukses tanpa
membatalkan run lain. Evidence PR #77 kemudian memicu run ledger-only
[#46470547305](https://github.com/relgeo/workspace/actions/runs/46470547305),
yang juga sukses. Run #46467495084 akhirnya dibatalkan ketika run pending lama
#46468743284 dari konfigurasi concurrency sebelumnya mulai; run legacy tersebut
masih memakai shared group lama. Push setelah PR #75 memakai group unik.
**Owner koordinasi:** `relgeo/workspace`
**Owner keputusan:** Agus Made
**Compatibility line:** RelGeo DSL `0.5.x`
**Ruang lingkup:** 12 repository/submodule, child CI, root integration, evidence,
capability-map, deployment readiness, release readiness, serta opsional tautan
evidence ke SuClos.
**Tinjauan provider relay:** 2026-11-30, `spec` CI
[#46355271600](https://github.com/relgeo/spec/actions/runs/46355271600) →
coordinator snapshot [#46355384539](https://github.com/relgeo/spec/actions/runs/46355384539)
→ Flutter CI [#46355421197](https://github.com/relgeo/flutter/actions/runs/46355421197)
→ root sync [#46356006784](https://github.com/relgeo/workspace/actions/runs/46356006784)
→ [PR #31](https://github.com/relgeo/workspace/pull/31) auto-merge setelah
Integration [#46356099565](https://github.com/relgeo/workspace/actions/runs/46356099565)
→ post-merge Integration [#46356636638](https://github.com/relgeo/workspace/actions/runs/46356636638)
→ Pages [#46356974499](https://github.com/relgeo/relgeo.github.io/actions/runs/46356974499).
Root `d34c9753a23de4d9922e1ae32f1cd3b2f4c8c60c` diterima; PR #31 memuat hanya
gitlink `spec`, gitlink Flutter, compatibility matrix, dan baseline. Pages
mencatat website `7a147caa…`, Playground `8a50d2c…`, spec
`ad96e32028d8b919caafe274fc599fe9502f9421` sama dengan baseline
(`mismatches: []`), lalu deploy dan public smoke sukses.
Verifikasi terkini setelah dokumentasi diperbarui: root `7553cbb253de8b3a8bf1a920786dfce97e9602b1` lulus Integration [#46357676417](https://github.com/relgeo/workspace/actions/runs/46357676417), termasuk `verify`, `public`, dan build/test Flutter Linux, macOS, serta Windows. Push root memicu Pages [#46357919666](https://github.com/relgeo/relgeo.github.io/actions/runs/46357919666), yang lulus build, provenance, deploy, dan public smoke. Run ini menegaskan refresh untuk graph root yang diterima; ia tidak membuktikan trigger alami perubahan konten normatif `spec` maupun refresh lockfile consumer.
Pembaruan report impact pada commit `db909361672c6e9acdf1ebdf1ad196f07a986a55` lulus Integration [#46359553216](https://github.com/relgeo/workspace/actions/runs/46359553216). Artifact `relgeo-integration-gate-report` memuat `repository-impact-report.json`: changed node `workspace`, sepuluh consumer terdampak, dan graph check 287/287. Root mengirim SHA yang sama ke Pages; deploy [#46359864456](https://github.com/relgeo/relgeo.github.io/actions/runs/46359864456) lulus provenance, artifact, deployment, dan public smoke. Report ini kini punya bukti provider; consumer refresh PR masih belum dijalankan.
Coordinator consumer lockfile ditambahkan pada commit `1451baa462a87282307ada48c6224ad530b6d033`. Root Integration [#46367186862](https://github.com/relgeo/workspace/actions/runs/46367186862) lulus seluruh job; Pages [#46367632512](https://github.com/relgeo/relgeo.github.io/actions/runs/46367632512) membangun, memeriksa provenance/artifact, deploy, dan public smoke pada root SHA exact yang sama. Integration terbaru [#46369961812](https://github.com/relgeo/workspace/actions/runs/46369961812) lulus seluruh job, termasuk compatibility 301/0, conformance 677/0, local integration 38/0, release audit 106/0, dan public integration 53/0. Owner menyetujui release `0.5.2` dan smoke Playground; ketujuh npm versi cocok dengan source `gitHead`. Record selesai pada commit ini dan memicu fan-out provider.
Preview provider [#46368967651](https://github.com/relgeo/workspace/actions/runs/46368967651) juga sukses dan menghasilkan artifact plan untuk `relgeo/playground` serta `relgeo/relgeo.github.io`, mencakup tujuh package yang berubah; enam repository tanpa `pnpm-lock.yaml` tercatat dilewati. `state: preview` membuat matrix refresh tidak berjalan dan tidak membuka PR. Ini menguji parsing workflow, resolver graph, dan output plan di provider, tetapi belum menjalankan npm registry verification maupun update lockfile/PR.
**Graph dependency:** [RelGeo Repository Dependency Graph](../REPOSITORY-DEPENDENCY-GRAPH.md).
**Terkait:** [Master Plan](../MATURATION-MASTER-PLAN.md), [Sub-Rencana 01 —
Cross-Repo Integration Gate](./01-cross-repo-integration-gate.md), [Decision 07 —
Cross-Repo Open Decisions](../decisions/07-cross-repo-open-decisions.md), dan
[Decision 09 — Open Work Recommendations](../decisions/09-open-work-recommendations.md).

## 1. Ringkasan keputusan yang diminta

RelGeo sudah memiliki fondasi otomasi yang cukup besar: sebelas child mengirim
usulan sinkronisasi gitlink langsung setelah CI sukses; `spec` memakai relay
terkoordinasi melalui snapshot Flutter agar kontrak, asset offline, dan root
baseline dipromosikan bersama. Provider membuktikan tujuh package child
mengirim event, membuka sync PR, dan memperbarui accepted baseline; empat pilot
sebelumnya tetap berfungsi. Jalur relay `spec` juga diuji sampai merge dan
Pages. Root menjalankan integration gate lokal/publik serta Flutter lintas platform;
release/deployment juga memiliki guard tersendiri. Event alami `spec` untuk
perubahan workflow-only sudah terbukti lewat CI #46438892210, notifier
#46438950892, intake #46439000043, dan ledger PR #60. Perubahan normatif scene-scale juga memicu CI/notifier `spec`, snapshot Flutter
otomatis, Flutter CI/notifier, dan root sync exact-SHA #46651055062. Root sync
berakhir no-op karena accepted graph sudah berisi kedua revision; PR pointer
update dan deployment yang dipicu oleh relay `spec` tersebut masih menunggu
perubahan normatif berikutnya. Secara terpisah, perubahan workflow doc-site
membuktikan PR pointer root dan Pages deployment melalui #357/#359, Integration
#47405055210, serta Pages #47405596073.
Consumer transitive, provenance artifact jangka panjang, dan capability-map juga
masih perlu ditutup. Tautan otomatis ke
SuClos dapat mempermudah pengelolaan goal/task, tetapi bukan syarat
alur ini.

Tinjauan awal pada 2026-11-29 menemukan manifest/gitlink website tidak cocok
pada checkout lama. PR #4 memperbaiki bootstrap agar membaca kandidat gitlink
dari Git index setelah staging, lalu digabung ke `main` pada
`d7e73bf8229dc1451cfe1e56ebde9257496ef304`. Root provider run #21
(`46272332728`) kemudian sukses menggunakan Flutter CI run `46258611963` pada
SHA `ec36e23130e109e94b83e4bb84411305f53ca118`; alur memverifikasi run child,
menjalankan bootstrap/baseline validation, mengunggah provenance artifact, dan
membuka root sync PR #5. PR #5 kemudian lulus enam required checks dan merge
sebagai `0e2e2d221de65781cc35fbb58cd301695c14cd96`. Root Integration run #262
berhasil pada revision tersebut: root verification, public registry gate,
Flutter conformance dan build lintas platform lulus; job refresh memicu Pages
deployment run #49 yang berhasil. Ini membuktikan satu lintasan end-to-end untuk
Flutter → root → website/Pages, bukan seluruh workflow atau consumer lain.

Rencana ini mengusulkan automation bertahap berikut:

```mermaid
flowchart LR
  child[Eligible child CI succeeds]
  event[Validated dispatch and run provenance]
  pr[Reviewable root sync PR]
  gates[Root, public, Flutter, and Pages candidate gates]
  merge[Auto-merge accepted gitlink after required checks]
  deploy[Pages builds exact accepted root revision]
  ledger[Durable evidence ledger]
  map[Capability-map proposal]
  review[Maintainer review / merge]
  suclos[SuClos AI-agent orchestration]

  child --> event --> pr --> gates --> merge --> deploy
  gates --> ledger --> map --> review
  suclos -. coordinates development work .-> child
  ledger -. optional evidence link .-> suclos
```

Automation tidak boleh langsung mengubah status capability menjadi green hanya
karena sebuah job selesai. Setiap promosi harus tetap terikat pada revision,
scope, provenance, dan evidence yang sesuai.

Diagram tersebut menunjukkan target, bukan keadaan saat ini. SuClos mengatur
pekerjaan agent ketika digunakan; GitHub/repository workflow tetap dapat
dijalankan dan dilanjutkan secara mandiri. Dispatch dan sync PR sudah ada untuk
empat pilot serta tujuh package child; PR package #24–#30 sudah merge. Audit
terbaru membuktikan push CI→notifier alami pada semua 12 child. Jalur
`spec` → Flutter snapshot → root juga telah diimplementasikan dan provider-tested
pada replay workflow-only serta perubahan normatif scene-scale. Trigger alami
scene-scale mencapai root sync exact-SHA #46651055062, yang selesai no-op karena
accepted root sudah memuat pointer yang sama; trigger berikutnya perlu menguji
promosi pointer dan deployment setelah merge. Workflow notifier mengabaikan
commit workflow-only, sementara perubahan sumber memicu snapshot Flutter. Ledger lintas stage yang durable dan generator
proposal capability belum lengkap.

**Prioritas operasi saat ini adalah mengejar kelengkapan kapabilitas RelGeo
sebagai maintainer tunggal.** Otomasi harus mengurangi pekerjaan berulang,
bukan menjadi proyek prasyarat yang menahan implementasi kapabilitas baru.
Gunakan PR dan CI yang sudah tersedia untuk menjaga revision serta hasil
validasi; jangan mewajibkan approval manusia tambahan saat belum ada
kontributor luar. CI child mencatat hasil setelah push; required checks root
berlaku untuk sync PR otomatis. Full impact closure, evidence ledger, dan
konektor SuClos dapat berjalan bertahap sambil temuan kapabilitas baru
diprioritaskan dan dikerjakan.

### Status fase saat ini

Status di bawah memisahkan implementasi/source yang sudah tersedia dari bukti
provider dan pekerjaan lintas-repository yang belum selesai. `Selesai` berarti
ada bukti sesuai cakupan yang disebutkan; `Sebagian` berarti baru ada pada
subset repo atau baru terbukti di source/local; `Belum` berarti belum
diimplementasikan; `Menunggu keputusan` berarti memerlukan owner/interface atau
pilihan maintainer.

| Fase | Status | Yang sudah | Yang belum / syarat penutupan |
| --- | --- | --- | --- |
| 0 — Baseline dan graph | **Sebagian; accepted graph terbaru terverifikasi** | Full Root Integration [#46896013550](https://github.com/relgeo/workspace/actions/runs/46896013550) lulus pada accepted root `a4e140034986400217fc86e2a1c679de1ce2a569`; Pages deployment/public smoke [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133) mencatat root exact yang sama. Records tercatat melalui evidence PR [#262](https://github.com/relgeo/workspace/pull/262)/[#263](https://github.com/relgeo/workspace/pull/263). Audit read-only pada root `c58e6d3` mencocokkan `main` seluruh 12 child dengan gitlink root. Audit ulang GitHub API 2026-12-05 pada root `9a88d23885ee90143dca4da94c039755e0751323` juga cocok 12/12 dan tidak menemukan child `main` yang menunggu sync; `cross-surface:reconciliation` lokal lulus 24/24 dengan `stalePointers=0`, `staleContractReferences=0`, dan `gitlinkUpdateRequired=false`. Ini snapshot saat audit, bukan jaminan metadata selalu bebas drift. | Matriks dependency/consumer transitive tetap menjadi sumber penentuan fan-out. Uji scene-scale awal berakhir sebagai no-op karena root sudah memuat kedua SHA. Perubahan workflow doc-site di PR [#8](https://github.com/relgeo/relgeo.github.io/pull/8)/[#9](https://github.com/relgeo/relgeo.github.io/pull/9) kemudian membuktikan pointer promotion melalui root sync [#357](https://github.com/relgeo/workspace/pull/357)/[#359](https://github.com/relgeo/workspace/pull/359), Root Integration [#47405055210](https://github.com/relgeo/workspace/actions/runs/47405055210), dan Pages deployment/smoke [#47405596073](https://github.com/relgeo/relgeo.github.io/actions/runs/47405596073). Ini membuktikan jalur workflow doc-site sampai deployment, belum semua tipe perubahan/consumer. |
| 1 — Evidence child | **Sebagian** | Push CI dan notifier `workflow_run` berhasil dengan SHA yang sama pada seluruh 12 child; root mengonsumsi tujuh package candidate serta empat pilot langsung dan relay `spec`. Uji nyata Plan 16 menambahkan Core CI #46652198846 dan renderer-svg CI #46652214717; evidence PR #134/#135 otomatis lulus dan tergabung. | Kontrak evidence seragam (scope, toolchain, attempt, artifact digest); bukti CI/notifier bukan bukti semua downstream consumer selesai. |
| 2 — Root sync | **Sebagian; sync, consumer release 0.5.3, dan satu promosi workflow doc-site diterima** | PR #18–#21, #24–#30, #31 dan sync PR #147/#153 menunjukkan jalur child→root. Release 0.5.3 otomatis membuat consumer PR Playground #6 dan doc-site #7; keduanya lulus child CI dan merge, lalu root baseline accepted. Duplicate no-op dan stale rejection terbukti untuk Playground. Replay provider #46845474456 memvalidasi ulang run CI sukses #46672261683 untuk SHA Playground yang sudah accepted; sync sukses dan berhenti sebagai no-op. Dua replay bersamaan atas run yang sama, [#46850374847](https://github.com/relgeo/workspace/actions/runs/46850374847) dan [#46850381524](https://github.com/relgeo/workspace/actions/runs/46850381524), juga sukses dan tidak membuat PR. Dua SHA berbeda kemudian dikirim serentak: event lama [#46851327237](https://github.com/relgeo/workspace/actions/runs/46851327237) ditolak sebagai stale karena run #36 telah membuktikan SHA baru, sementara event SHA baru [#46851336073](https://github.com/relgeo/workspace/actions/runs/46851336073) sukses sebagai no-op karena pointer sudah accepted. Relay scene-scale `spec`→Flutter→root #46651055062 berakhir no-op karena pointer sudah cocok. | Uji kontrak retry deterministik sudah lulus: PR #325/run #47324849148 mencakup Git fetch 503, ref hilang tanpa retry, dan batas dua percobaan; PR #338/run #47379678257 mencakup API 503/koneksi reset, 403/404 tanpa retry, dan batas dua percobaan. Gangguan transient alami provider belum terjadi sebagai bukti runtime. Perlombaan dua SHA baru yang keduanya belum ada di root masih menunggu perubahan nyata yang mendorong gitlink hingga deployment; fan-out release lain ditentukan dari graph/impact report. |
| 3 — Root gates dan fan-out | **Sebagian; full-gate, Pages, failure-isolation, package consumers, serta summary lintas-stage v2 provider-terbukti** | Full Root Integration [#46896013550](https://github.com/relgeo/workspace/actions/runs/46896013550) dan Pages deployment/public smoke [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133) memakai accepted root exact `a4e140034986400217fc86e2a1c679de1ce2a569`. Public-registry artifact [#15611024299](https://github.com/relgeo/workspace/actions/runs/46896013550/artifacts/15611024299) mencatat 53/53 lulus pada graph exact itu: tujuh package repos (geometry, core, renderer-svg, language-service, kedua remark plugin, CLI), Playground, dan doc-site. Probe #46781111856 membuktikan public tetap lulus saat `verify` gagal. PR [#291](https://github.com/relgeo/workspace/pull/291) merge pada commit `c1e94a5`; Integration run [#47069365155](https://github.com/relgeo/workspace/actions/runs/47069365155) lulus seluruh required checks dan menghasilkan [summary artifact #15701597883](https://github.com/relgeo/workspace/actions/runs/47069365155/artifacts/15701597883) dengan kontrak `root-downstream-stage-summary-v2`. Artifact itu menampilkan Root Integration, public-registry beserta digest/artifact link, Pages yang dikorelasikan lewat accepted root exact, dan latest release secara terpisah; release 0.5.3 `pass` dengan `relationToSelectedIntegrationRoot: different_revision`. | Summary menghubungkan stage, tetapi tidak menggantikan report detail public 53 checks atau evidence ledger. Ia belum membuktikan causal fan-out dari tiap pemicu sampai deployment terbaru, retry/fallback lintas-stage, maupun klasifikasi unavailable universal. |
| 4 — Evidence ledger | **Root Integration, Pages-only, Pages deployment, child CI, dan release validation ingestion provider-terverifikasi; schema v3 dan anti-loop terverifikasi** | Selain bukti sebelumnya, release 0.5.3 divalidasi pada run #46704755502 dan evidence otomatis digabung melalui PR #163; Pages deployment/public smoke pada accepted root `1525fe3` dicatat dari run #46705504454 melalui PR #164. Root Integration #46896013550 dan Pages #46896968133 tercatat melalui PR #262/#263 pada accepted root exact `a4e140034986400217fc86e2a1c679de1ce2a569`; artifact ringkasan #46939149192 menghubungkan keduanya dengan `alignment: exact`. Record integration memuat hasil gate per job dan metadata artifact; Pages record memuat root, website, Playground, serta spec yang digunakan. PR #162 merekam konfirmasi smoke visual pemilik pada Playground publik. Perubahan scene-scale mencatat child CI `spec`/Flutter melalui PR #129/#133, dan root Integration #46651055062 sukses pada graph yang sudah memuat revision itu. Ringkasan artifact provider [#15912134711](https://github.com/relgeo/workspace/actions/runs/47472581851/artifacts/15912134711) dari run [#47472581851](https://github.com/relgeo/workspace/actions/runs/47472581851) juga berhasil direplay lokal dari ledger main `7d108c9`; semua field sama kecuali `generatedAt`. | Standardisasi toolchain evidence; pemeriksaan digest setelah masa simpan dan status expiry; replay lintas-stage untuk tipe evidence dan kondisi lain, termasuk supersession. |
| 5 — Capability proposal | **Sebagian; freshness classifier dan refresh proposal dari ledger provider-terverifikasi; trigger source-graph menunggu perubahan alami** | Binding dan generator deterministik menghasilkan satu PR stabil untuk `ORCH-EVID-004`. PR #405/run [#47445460781](https://github.com/relgeo/workspace/actions/runs/47445460781) menjalankan empat kasus freshness di provider: `current`, `historical`, `unaccepted-root`, dan `unverifiable`. Follow-up PR #411/run [#47447425237](https://github.com/relgeo/workspace/actions/runs/47447425237) menguji graph-path trigger, source-scope guard, serta batas auto-merge yang mensyaratkan satu file proposal dan `currentStatusChange: none`; full CI lulus. Jalur ledger alami kemudian menghasilkan proposal PR #413 yang auto-merge setelah verify #47449170304 lulus; output main menyatakan freshness `current` dan status change `none`. | Belum ada perubahan gitlink alami sejak trigger ditambahkan, jadi pemicuan refresh setelah pointer berubah belum provider-terbukti; binding capability lain belum ada, closure transitive belum dihitung, dan perubahan binding/policy/promosi status tetap memerlukan review maintainer. |
| Opsional — SuClos | **Digunakan dalam pengembangan; bukan prasyarat runtime RelGeo** | Goal/task dan validasi agent membantu mengorkestrasi pekerjaan. | Konektor evidence/status otomatis boleh ditambahkan jika mengurangi kerja manual; ketiadaannya tidak menghentikan CI, PR, deployment, atau kelanjutan proyek. |
| 7 — Release/deployment | **Sebagian; package fan-out dan Pages terbukti, intake release-consumer sudah tergabung; bukti provider menunggu release `planned` berikutnya** | Release 0.5.3 melewati package publication manual, consumer lockfile/CI, accepted root, Pages build/deploy/public smoke, release validation, dan evidence ingestion. Record release ada pada PR #162; release validation evidence pada PR #163; Pages deployment evidence pada PR #164. Preview provider [#46986540970](https://github.com/relgeo/workspace/actions/runs/46986540970) membentuk target lockfile PR untuk Playground dan doc-site. Enam repo package lain (core, renderer-svg, language-service, kedua remark plugin, CLI) memang tidak melacak lockfile; dependency RelGeo mereka memakai rentang `^0.5.0`. Itu alasan mereka tidak menerima lockfile PR, bukan alasan untuk melewati validasi: public-registry artifact [#15611024299](https://github.com/relgeo/workspace/actions/runs/46896013550/artifacts/15611024299) menjalankan install, lint/build/test, dan package-boundary checks untuk seluruh tujuh paket serta test/build consumer Playground dan doc-site, 53/53 lulus pada accepted root. Workflow intake evidence tergabung melalui [PR #489](https://github.com/relgeo/workspace/pull/489): ia menunggu Root Integration `main` dan job `public` sukses pada run yang sama, memakai package targets dari graph planner, memvalidasi registry, gitlink, lockfile, serta successful child CI pada revision exact, lalu membuka PR release-record root dengan App write token terbatas. Ketujuh required checks PR #489 lulus; Pages refresh dilewati karena tidak ada artifact Pages. Status Plan 15 diperbarui melalui [PR #490](https://github.com/relgeo/workspace/pull/490), yang auto-merge setelah verify dan delapan checks selesai. | Implementasi sudah merged, tetapi mutasi release record oleh intake belum provider-terbukti: release 0.5.4 sudah `completed`, sehingga bukti end-to-end memerlukan release berstatus `planned` berikutnya. npm publication tetap manual dengan 2FA. Freshness/recovery lintas-stage dan consumer di luar graph/semver policy yang diterima masih perlu ditutup. |

Pembaruan action sudah merge: [Workspace #6](https://github.com/relgeo/workspace/pull/6),
[Flutter #2](https://github.com/relgeo/flutter/pull/2),
[Playground #2](https://github.com/relgeo/playground/pull/2),
[MCP #2](https://github.com/relgeo/mcp/pull/2), dan
[website #2](https://github.com/relgeo/relgeo.github.io/pull/2). Required PR
checks dan post-merge CI lulus; empat sync PR #7–#10 juga merge setelah Integration
checks lulus. Detail bukti provider terbaru ada di §1.2.

## 1.1 Inventaris implementasi yang ditinjau

| Area | Status pada checkout yang ditinjau | Batas yang diketahui |
| --- | --- | --- |
| Child CI → root dispatch | **CI→notifier alami provider-tested untuk 12 child; relay scene-scale `spec`→Flutter→root juga terpicu alami** — PR #18–#21, #24–#30, #31, #129, #133 dan run #46649920324/#46649957009/#46649957052/#46649935719/#46651028708/#46651055062. | Rantai scene-scale memvalidasi exact revisions dan selesai sebagai root no-op karena accepted graph sudah memuat `spec` `ff14e93` dan Flutter `3fc4945`; pointer promotion dan deployment dari relay normatif itu masih menunggu perubahan berikutnya. Secara terpisah, workflow-only doc-site change provider-teruji sampai root sync #357/#359 dan Pages deployment #47405596073. Digest/gate manifest juga belum menjadi kontrak evidence standar. |
| Validasi event dan child run | **Terverifikasi pada empat pilot, tujuh package sync, serta relay `spec`** — root intake memverifikasi run Flutter dan CI `spec` exact sebelum menerima PR #31. | Payload belum membawa artifact manifest/digest dan schema evidence penuh. `spec` memang tidak diterima lewat sync satu-child; coordinator menggabungkan tiga pointer kontrak dalam satu PR. |
| Root synchronization PR | **Terbukti di provider untuk sebelas jalur langsung + relay `spec`; kontrak masuk verify** — App membuat dan auto-merge PR #7–#10, #18–#21, dan #24–#31 setelah checks. PR #212/run #46786642263 menambahkan `child-ci:contract:test` ke root `verify`; kontrak memastikan sync aktif per child tidak dibatalkan, sementara validasi menolak event stale. PR [#317](https://github.com/relgeo/workspace/pull/317) menambahkan satu retry setelah jeda 10 detik untuk Git fetch transient; full Integration [#47279128886](https://github.com/relgeo/workspace/actions/runs/47279128886) lulus. PR [#325](https://github.com/relgeo/workspace/pull/325)/run [#47324849148](https://github.com/relgeo/workspace/actions/runs/47324849148) menambahkan failure injection Git fetch. PR [#338](https://github.com/relgeo/workspace/pull/338)/run [#47379678257](https://github.com/relgeo/workspace/actions/runs/47379678257) menambahkan retry terbatas pada dua panggilan GitHub Actions API untuk membaca run child dan mendeteksi run lebih baru. | Fetch Git dan dua panggilan API tersebut diuji deterministik, tetapi recovery pada insiden provider alami belum terpicu. Dua SHA baru pada child yang sama yang keduanya memerlukan root promotion dan retry API/provider stage lain masih belum terbukti. Event child tidak memakai TTL wall-clock: validitas ditentukan oleh exact successful run, stale-run guard, serta duplicate no-op; retry per operasi dibatasi dua percobaan dalam job dengan timeout 30 menit. |
| Root integration | **Provider-terbukti pada accepted root, failure-isolation, dan summary v2** — Integration #46896013550 lulus seluruh gate pada root `a4e140034986400217fc86e2a1c679de1ce2a569`; Pages deployment #46896968133 memakai root exact yang sama. Probe #46781111856 menunjukkan public lulus 53/53, join dan upload report berjalan saat `verify` gagal terkontrol. Artifact summary #46939149192 menggabungkan pasangan Integration/Pages exact tersebut; record #46791589182 juga membedakan `success` dan job `skipped` dalam scope planning. PR #291 memperbarui kontrak summary; run #47069365155 lulus dan artifact #15701597883 menampilkan public-registry/artifact serta latest release dengan relasi revision eksplisit. | Ringkasan kini menyatukan status Root Integration, public-registry, Pages, dan release record terbaru serta menormalisasi skip yang berlaku menjadi `not_applicable`. Ia tetap berupa indeks ke evidence otoritatif; causal fan-out per trigger, retry/fallback, dan kelas unavailable universal belum tertutup. |
| Website/Pages | **Provider-terbukti pada graph accepted** — deployment #46416703071 memakai root `3e9ed65`; website/Playground/spec exact, deploy dan public smoke sukses, lalu dicatat lewat PR #50. Deployment #46417754616 juga dicatat lewat PR #51. | Consumer di luar graph Pages dan jalur package lain belum ditutup. |
| Evidence | **Parsial; Root Integration, Pages, child CI, release validation, satu replay ringkasan, dan validasi struktural supersession provider-terverifikasi.** Schema v3 mencatat attempt, outcome job, dan metadata artifact provider. Playground terbukti melalui replay; pasangan CI→notifier alami terbukti pada 12 child; `spec` workflow-only sampai PR #60; release 0.5.2 melalui run #46522335228, intake #46522398071, dan PR #111. Perubahan scene-scale menambah evidence CI `spec`/Flutter di PR #129/#133. Perubahan workflow doc-site menambahkan bukti pointer promotion/root Integration/Pages deployment melalui PR #357/#359, run #47405055210, dan #47405596073; relay normatif scene-scale sendiri tetap no-op. PR [#424](https://github.com/relgeo/workspace/pull/424), PR verify run [#47477558505](https://github.com/relgeo/workspace/actions/runs/47477558505), Root Integration [#47478176059](https://github.com/relgeo/workspace/actions/runs/47478176059), dan evidence intake PR [#427](https://github.com/relgeo/workspace/pull/427) membuktikan guard `supersedes` menolak self-link/siklus dan berjalan pada main. Artifact summary [#15912134711](https://github.com/relgeo/workspace/actions/runs/47472581851/artifacts/15912134711) cocok dengan replay lokal seluruh field kecuali `generatedAt`. | Standardisasi toolchain lintas repo, replay untuk tipe/keadaan evidence lain, aturan transisi valid untuk `supersedes` antartahap, dan expiry lifecycle masih belum lengkap. |
| Capability-map | **MVP evidence-only provider-terbukti untuk `ORCH-EVID-004`; freshness classifier dan proposal refresh ledger juga lulus di provider** — PR #405/run #47445460781 menjalankan empat kasus classifier yang membandingkan ancestry accepted-root dan related revisions dengan gitlink root. PR #411/run #47447425237 menguji source-scope guard. Proposal PR #413 auto-merge sesudah verify #47449170304 lulus; hasil main `currentStatusChange: none`, freshness `current`. | Pemicu refresh oleh perubahan gitlink alami belum teruji; binding capability lain, transitive closure, dan artifact-expiry freshness belum otomatis divalidasi; status capability tidak berubah otomatis. |
| Retry/failure handling | **Terbukti untuk local root-orchestration contract, Git fetch, dan dua GitHub Actions API lookup; bounded failure injection lulus di CI** — PR [#317](https://github.com/relgeo/workspace/pull/317) memasang satu retry setelah 10 detik untuk Git fetch transient; PR [#325](https://github.com/relgeo/workspace/pull/325)/run [#47324849148](https://github.com/relgeo/workspace/actions/runs/47324849148) menguji 503 lalu sukses, missing ref tanpa retry, serta exhaustion dua percobaan. PR [#338](https://github.com/relgeo/workspace/pull/338)/run [#47379678257](https://github.com/relgeo/workspace/actions/runs/47379678257) menguji GitHub API 503 dan koneksi reset pulih sekali; 403/404 fail-closed tanpa retry; 502 berulang berhenti pada dua percobaan. | Bukti ini simulasi deterministik, bukan recovery pada insiden provider nyata. Retry hanya mencakup Git fetch dan lookup GitHub Actions `getWorkflowRun`/`listWorkflowRuns`; tidak mengulang seluruh workflow atau API call/provider stage lain. Setiap operasi retry memiliki maksimum dua percobaan dengan jeda 10 detik, dibatasi lagi oleh timeout job 30 menit. Event child tidak memakai TTL wall-clock karena exact-run validation, stale-run guard, dan duplicate no-op menentukan keabsahan event. Retry untuk API/provider stage lain belum diterapkan. Integrasi SuClos tetap opsional dan tidak diperlukan untuk menjalankan atau melanjutkan workflow repository. |
| SuClos | **Dipakai sebagai orkestrator pengembangan** | SuClos mengelola alur AI Agent; evidence proyek dapat ditautkan ke validasi/goal SuClos. | Integrasi langsung dengan GitHub/repo adalah kemudahan tambahan, bukan syarat agar RelGeo tetap dapat dikembangkan atau dirilis. |
| Release/deployment | **Sebagian besar sudah ada** — preflight, tarball audit, registry verification, Pages build/smoke. | npm publish tetap manual sesuai kebijakan; evaluasi OIDC menunggu prasyarat release yang telah disetujui. |

Inventory ini menggabungkan tinjauan source/workflow dengan rollout delapan
child tambahan, tujuh package sync PR, relay `spec` yang provider-tested sampai
Pages, dan graph root terbaru. Validasi consumer transitive, pengujian trigger
alami konten `spec`, capability-map, serta lifecycle evidence ledger masih
memiliki pekerjaan tersisa. Integrasi SuClos opsional dan bukan blocker.

## 1.2 Progress implementasi dan bukti provider

Audit lanjutan 2026-12-03 membaca `origin/main` workspace pada
`444d29d1b248ef85e14e4cc0b812c4db49d26619` dan SHA branch `main` semua 12 repo
child melalui GitHub API. Seluruh SHA child sama dengan gitlink pada root itu;
tidak ada perubahan child baru yang membuka validasi dalam register tunggu.
Run Integration [#46901394679](https://github.com/relgeo/workspace/actions/runs/46901394679)
dan ringkasan tahap [artifact #15612459497](https://github.com/relgeo/workspace/actions/runs/46901394679/artifacts/15612459497)
berhasil pada commit dokumentasi tersebut. Ringkasan itu secara eksplisit
menggabungkan full Root Integration [#46896013550](https://github.com/relgeo/workspace/actions/runs/46896013550)
dan Pages deployment/public smoke [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133)
pada accepted root `a4e140034986400217fc86e2a1c679de1ce2a569`, dengan
`alignment: exact`. Run #469013 sendiri melewati verify dan pemeriksaan kontrak;
job Flutter/public yang tidak relevan terhadap perubahan dokumentasi dilewati,
dan Pages dispatch dilewati karena public surface tidak berubah. Jadi ini bukti
ringkasan dan penanganan scope terbaru, bukan klaim bahwa perubahan produk child
baru dipromosikan. PR evidence sebelumnya [#262](https://github.com/relgeo/workspace/pull/262)
dan [#263](https://github.com/relgeo/workspace/pull/263) telah mencatat run
full Integration serta Pages tersebut.

Setelah workflow audit read-only digabung melalui PR
[#276](https://github.com/relgeo/workspace/pull/276), manual audit
[#46957377372](https://github.com/relgeo/workspace/actions/runs/46957377372)
sukses. Job summary menunjukkan **PASS** dengan 13 repository expected dan
actual yang sama. Ini membuktikan secret key saat ini dapat dipakai untuk
membuat installation token dan allowlist App cocok dengan graph. Audit ini
tidak membuktikan bahwa scope organization secret dibatasi tepat ke target
dispatcher, dan belum menguji rotasi ke key baru.

Pada 2026-12-01, root commit `42fab1c` menyatukan 12 gitlink yang cocok dengan
child checkout dan baseline; checker cross-surface lulus **24/24** dan root
baseline sync lulus **101/101**. Rekonsiliasi berikutnya lulus **25/25**.
Accepted root `1525fe3555c66f641768cc35e1583d9a39c23342` menjalankan Integration
serta memicu Pages deployment untuk graph release 0.5.3; evidence deployment
dan release validation kemudian masuk melalui PR #163/#164. Bukti rekonsiliasi
current-head ada di
[`cross-repository-cross-surface-reconciliation-2026-12-01-current.json`](../evidence/cross-repository-cross-surface-reconciliation-2026-12-01-current.json).
Baseline lokal tersebut adalah snapshot historis, bukan current provider
acceptance; current provider acceptance berikutnya adalah root
`d819f1288419e3b8a09e1c5442d546ae7cf1e528`, yang lulus Integration
#46777720239 dan Pages deployment/public smoke #46778615194. Kedua record
tercatat lewat PR #205 dan #202. Rilis 0.5.3 membuktikan jalur nyata lintas package, consumer
Playground/doc-site, accepted root, Pages deploy, dan public smoke. Run root
Integration #46704755476 pada root sesudah pembaruan ledger lulus semua job
selain macOS yang dibatalkan setelah antrean; overall run tetap `failure` dan
dicatat demikian. Ini tidak membatalkan bukti deployment #46705504454, tetapi
menyisakan kebutuhan bukti runner macOS yang sehat pada root terbaru.

Pada kandidat perubahan normatif scene-scale, relay lokal dari `spec` `ff14e93`
ke snapshot Flutter `3fc4945`, lalu ke root sudah cocok. Provider kemudian
membuktikan push CI `spec` #46649920324, notifier #46649957009, snapshot otomatis
#46649957052, Flutter CI #46649935719, notifier #46651028708, dan root sync
#46651055062. Root sync sukses tanpa membuka PR karena gitlink `spec`/Flutter
sudah menunjuk ke SHA yang sama. Jadi trigger, snapshot, dan exact-SHA validation
alami sudah terbukti; relay scene-scale ini sendiri belum mempromosikan pointer
karena revision sudah accepted. Promosi pointer dan deployment telah terbukti
secara terpisah pada perubahan workflow doc-site melalui PR #357/#359 dan Pages
run #47405596073.
Audit gate dokumentasi juga menemukan bahwa checker lama mewajibkan dua
snapshot historis memakai SHA root saat ini. Itu mengubah makna bukti lama dan
menyebabkan fail palsu. Checker kini mempertahankan SHA masing-masing snapshot,
memvalidasi hubungan ancestry/revisi antarbukti, serta membandingkan matriks
aktif dengan disposition closure; `cross-repository:docs:check` lulus tanpa
menulis ulang histori.

Uji provider berikutnya memakai perubahan nyata Plan 16 pada child package
sebagai stimulus Plan 15. Core CI
[#46652198846](https://github.com/relgeo/core/actions/runs/46652198846) dan
renderer-svg CI
[#46652214717](https://github.com/relgeo/renderer-svg/actions/runs/46652214717)
berhasil setelah child CI membangun kandidat pada accepted workspace graph dan
membangun dependency internal `geometry` (serta `core` untuk renderer)
sebelum pemeriksaan paket. Run pertama #46651363559/#46651382082 menemukan
bahwa source package workspace memerlukan artifact `dist` dependency internal;
urutan build ditambahkan lalu run berhasil. Evidence CI otomatis diterima lewat root PR
[#134](https://github.com/relgeo/workspace/pull/134) dan
[#135](https://github.com/relgeo/workspace/pull/135).

Root sync otomatis membuka PR
[#136](https://github.com/relgeo/workspace/pull/136) untuk Core dan
[#137](https://github.com/relgeo/workspace/pull/137) untuk renderer-svg.
Integration PR #136
([run #46652491816](https://github.com/relgeo/workspace/actions/runs/46652491816))
dan PR #137
([run #46652559276](https://github.com/relgeo/workspace/actions/runs/46652559276))
meluluskan `verify` serta Flutter Linux/macOS/Windows, termasuk strict
baseline, graph candidate, dan candidate Pages build/provenance. Gate
`public` gagal pada kedua run (46/53): source Core/renderer yang belum
dirilis memakai API scene-scale dari Geometry, sedangkan public-registry gate
memasang package npm yang masih memuat API lama; tes CLI yang memakai package
lama juga gagal. Ini batas release registry yang memang terpisah dan manual
menurut Release Guard, bukan mismatch gitlink/baseline.

Karena required `public` check gagal, kedua sync PR belum auto-merge; Pages
deployment dan public smoke untuk graph Plan 16 belum terjadi. Tidak ada npm
publish. Ini bukti provider yang berguna: child CI → evidence intake otomatis
berjalan, sementara gate lintas-package menahan promosi sampai release package
manual disetujui dan diverifikasi, atau kontrak gate diubah secara sengaja.

- writer baseline kini mendefinisikan `rootRevision` sebagai preparation-base
  revision sebelum manifest ditulis, bukan commit yang memuat manifest;
- baseline synchronization dan cross-surface checker memvalidasi ancestry untuk
  revision tersebut;
- manifest telah diregenerasi dari 12 checkout yang bersih, sehingga setiap
  entry child cocok dengan root gitlink pada checkout ini;
- registry dependency machine-readable telah dibuat, dan gate Integration
  memanggil checker untuk menguji node terhadap `.gitmodules`, edge npm terhadap
  manifest, serta jalur bukti yang terdaftar;
- owner melaporkan GitHub App dan Actions variable/secret sudah disiapkan; scope
  variable/secret terverifikasi pada 13 repo dan run provider membuktikan
  installation token dapat memverifikasi child run serta membuka PR root.
  Metadata instalasi mengonfirmasi permission App, dan Integration main
  #46839486573 membandingkan allowlist App dengan dependency graph: 13/13 repo
  cocok. Aturan child `main` juga sudah diverifikasi;
- workflow child-to-root telah dimigrasikan ke App token dan
  `workflow_run` completed-success, agar intake tidak mendahului hasil CI final;
- Flutter CI dan desktop release mengambil revisi MCP dari baseline workspace
  terkini, bukan literal child SHA;
- Pages mengambil revisi Playground/spec/site dari baseline workspace, menguji
  push website sebagai kandidat tanpa deploy, dan hanya deploy setelah root
  memicu refresh untuk accepted baseline; workflow Pages tidak lagi memakai
  literal child/root SHA;
- root sync PR auto-merge hanya setelah seluruh required root checks lulus;
  root `push` ke `main` kemudian mengirim workflow dispatch Pages dengan exact
  root SHA setelah `verify` membangun ulang Playground dan doc-site dari graph
  yang diterima serta memeriksa output, provenance, dan Pages artifact. Gate
  public/Flutter tetap berjalan independen dan tidak menahan refresh website
  setelah graph yang sama diterima;
- root sync workflow meminta GitHub mengaktifkan auto-merge pada sync PR yang
  dibuat setelah CI child terverifikasi; GitHub baru menggabungkannya setelah
  seluruh required root checks lulus. Setting `allow_auto_merge` pada repo
  `workspace` sudah diaktifkan pada GitHub Settings;
- PR [#14](https://github.com/relgeo/workspace/pull/14) memvalidasi perubahan
  workflow dan di-auto-merge setelah enam required checks lulus. Run PR
  [#46298362256](https://github.com/relgeo/workspace/actions/runs/46298362256)
  membuktikan candidate Playground + doc-site; `verify` lulus dalam 2m43s.
- Perubahan dokumentasi Playground PR [#3](https://github.com/relgeo/playground/pull/3)
  merge ke child `main` sebagai `508be96dad18b490362de002497bbf84573a3097`.
  Child CI [#46301043975](https://github.com/relgeo/playground/actions/runs/46301043975)
  dan notifier [#46301087618](https://github.com/relgeo/playground/actions/runs/46301087618)
  sukses untuk SHA yang sama. Ini menguji revision child baru; perubahan README
  menjelaskan bahwa doc-site mengikuti revision yang diterima workspace.
- Intake child-sync [#46301098557](https://github.com/relgeo/workspace/actions/runs/46301098557)
  sukses memverifikasi run CI tersebut, menulis provenance, dan membuat
  [workspace sync PR #15](https://github.com/relgeo/workspace/pull/15).
  Output GraphQL menunjukkan `autoMergeRequest.enabledAt` terpasang dengan
  metode `MERGE`. Root Integration PR [#46301165407](https://github.com/relgeo/workspace/actions/runs/46301165407)
  meluluskan keenam required checks; GitHub lalu menggabungkan PR #15 secara
  otomatis sebagai root `8a8af452ca34d11529da39f00d3db9841e05c99e`.
- Post-merge root Integration
  [#46301647009](https://github.com/relgeo/workspace/actions/runs/46301647009)
  meluluskan `verify` untuk graph baru dan mendispatch Pages. Pages run
  [#46301891887](https://github.com/relgeo/relgeo.github.io/actions/runs/46301891887)
  membangun Playground dan website, menyatakan provenance exact untuk root
  `8a8af452ca34d11529da39f00d3db9841e05c99e` serta Playground
  `508be96dad18b490362de002497bbf84573a3097` (`mismatches: []`), lalu deploy
  dan public smoke test sukses. Ini membuktikan revisi Playground valid yang
  baru diterima root memperbarui artifact yang ditampilkan doc-site.
- post-merge Integration
  [#46298976767](https://github.com/relgeo/workspace/actions/runs/46298976767)
  sukses untuk root `256d225f6e496482f13bc8f77dfb7a16e11993dd`; Pages refresh
  didispatch dalam 7 detik setelah `verify`. Pages run
  [#46299252850](https://github.com/relgeo/relgeo.github.io/actions/runs/46299252850)
  membangun dalam 30 detik, deploy dalam 15 detik, dan public smoke lulus.
  Log provenance mencatat root `256d225f6e496482f13bc8f77dfb7a16e11993dd`
  dan Playground `776eac12cf54f77ddb4982d9af426d211c2f62fd`.
- Child-sync PR #15 membuktikan pemanggilan `enablePullRequestAutoMerge` oleh
  workflow App pada event Playground baru. Replay event yang sama pada run
  [#46303131337](https://github.com/relgeo/workspace/actions/runs/46303131337)
  sukses dan berhenti saat mendeteksi gitlink yang sudah cocok; tidak membuka
  PR duplikat. Setelah stale-run guard di PR #16 merge, replay run Playground
  lama `776eac12cf54f77ddb4982d9af426d211c2f62fd` ditolak pada
  [run #46304567340](https://github.com/relgeo/workspace/actions/runs/46304567340)
  karena run sukses lebih baru #25 memvalidasi `508be96…`; tidak ada sync PR
  terbuka baru. Replay ulang atas run CI Playground yang sama dan sudah accepted
  kini diuji pada provider [#46845474456](https://github.com/relgeo/workspace/actions/runs/46845474456):
  job validasi sukses, mendeteksi gitlink cocok, dan tidak membuka PR kedua.
  Dua replay serentak atas source run yang sama [#46850374847](https://github.com/relgeo/workspace/actions/runs/46850374847)
  dan [#46850381524](https://github.com/relgeo/workspace/actions/runs/46850381524)
  keduanya selesai sukses tanpa dibatalkan dan berhenti sebagai no-op. Ini
  membuktikan concurrent duplicate, bukan dua SHA berbeda yang sama-sama valid
  untuk dipromosikan. Retry bounded Git fetch kini diuji melalui failure
  injection di root `verify`, tetapi belum ada insiden provider alami yang
  menguji recovery. Uji dua SHA berbeda [#46851327237](https://github.com/relgeo/workspace/actions/runs/46851327237)
  dan [#46851336073](https://github.com/relgeo/workspace/actions/runs/46851336073)
  memverifikasi event lama ditolak oleh stale guard saat SHA lebih baru sudah
  memiliki CI sukses; event baru sukses tetapi no-op karena root sudah memuat
  SHA itu. Uji dua SHA valid yang sama-sama berlomba untuk memajukan root belum
  terjadi.
- Workspace [PR #16](https://github.com/relgeo/workspace/pull/16) mencegah
  regresi: intake menolak CI run yang lebih tua daripada successful `main` run
  terbaru; gitlink candidate harus fast-forward dari accepted SHA dan tetap
  reachable dari `origin/main`; event child baru menutup sync PR lama yang
  tersupersede. Keenam required checks lulus dan GitHub auto-merge PR #16
  sebagai `599af3c038a520b1553f1d9f63b1c82db4aca8be`.
- Playground [PR #4](https://github.com/relgeo/playground/pull/4) merge sebagai
  `99be27c085432d62363d6329872a6fd178d02a0f`; child CI
  [#46305039014](https://github.com/relgeo/playground/actions/runs/46305039014)
  dan notifier [#46305075269](https://github.com/relgeo/playground/actions/runs/46305075269)
  sukses. Intake [#46305088282](https://github.com/relgeo/workspace/actions/runs/46305088282)
  menerima revision baru, meluluskan fetch/main ancestry, dan membuat sync PR
  [#17](https://github.com/relgeo/workspace/pull/17); auto-merge aktif melalui
  App. Keenam required checks lulus pada
  [#46305148319](https://github.com/relgeo/workspace/actions/runs/46305148319),
  lalu GitHub merge sebagai root `fbb697e59c6add01b8761e84cdc2799b8a192ce8`.
- Post-merge root Integration
  [#46305673646](https://github.com/relgeo/workspace/actions/runs/46305673646)
  meluluskan `verify` dan mendispatch Pages. Pages
  [#46305929322](https://github.com/relgeo/relgeo.github.io/actions/runs/46305929322)
  membangun Playground dan doc-site dalam 35 detik, lalu deploy/smoke dalam 15
  detik. Provenance memverifikasi root `fbb697e59c6add01b8761e84cdc2799b8a192ce8`
  dan Playground `99be27c085432d62363d6329872a6fd178d02a0f` (`mismatches: []`).
- PR [#4](https://github.com/relgeo/workspace/pull/4) yang memperbaiki pembacaan staged gitlink telah merge ke `main` sebagai
  `d7e73bf8229dc1451cfe1e56ebde9257496ef304`;
- provider run [#21](https://github.com/relgeo/workspace/actions/runs/46272332728) sukses dalam 44 detik. Run ini memakai Flutter
  CI #`46258611963` untuk SHA `ec36e23130e109e94b83e4bb84411305f53ca118`,
  menyimpan artifact `validated-submodule-ci-provenance-flutter-*`, dan membuka
  sync PR #5;
- PR [#5](https://github.com/relgeo/workspace/pull/5) lolos enam required checks
  dan merge sebagai `0e2e2d221de65781cc35fbb58cd301695c14cd96`;
- root Integration run [#262](https://github.com/relgeo/workspace/actions/runs/46273075813)
  sukses pada merge revision tersebut, termasuk `verify`, `public`, Flutter
  conformance/build, dan job refresh Pages;
- job `Refresh Pages from accepted baseline` sukses dan men-dispatch workflow
  website; [Pages run #49](https://github.com/relgeo/relgeo.github.io/actions/runs/46273326048)
  menyelesaikan build dan deploy ke `https://relgeo.github.io/` dalam 47 detik.
- workflow `github-script` pada root intake/refresh dan empat child dispatcher
  memakai `actions/github-script@v8`; seluruh `checkout` pada Flutter CI dan
  desktop release memakai `actions/checkout@v7`. Perubahan ada di
  [Workspace #6](https://github.com/relgeo/workspace/pull/6) dan PR #2 pada
  [Flutter](https://github.com/relgeo/flutter/pull/2),
  [Playground](https://github.com/relgeo/playground/pull/2),
  [MCP](https://github.com/relgeo/mcp/pull/2), serta
  [website](https://github.com/relgeo/relgeo.github.io/pull/2); semuanya sudah
  merge. Child main CI membuktikan action baru berjalan sukses: [Flutter
  #46284356564](https://github.com/relgeo/flutter/actions/runs/46284356564),
  [Playground #46284762907](https://github.com/relgeo/playground/actions/runs/46284762907),
  [MCP #46284774192](https://github.com/relgeo/mcp/actions/runs/46284774192),
  dan [website #46284784212](https://github.com/relgeo/relgeo.github.io/actions/runs/46284784212).
- notifier ke root sukses untuk keempat child; App membuat
  [sync PR Playground #7](https://github.com/relgeo/workspace/pull/7),
  [MCP #8](https://github.com/relgeo/workspace/pull/8),
  [website #9](https://github.com/relgeo/workspace/pull/9), dan
  [Flutter #10](https://github.com/relgeo/workspace/pull/10). Semua merge
  setelah required Integration checks lulus. Dua sync PR Playground lama #1–#2
  ditutup karena targetnya telah superseded.
- accepted baseline saat ini mencatat Flutter
  `9e5aba3e125b4c2789686f5294549fcd951cfd41`, Playground
  `508be96dad18b490362de002497bbf84573a3097`, MCP
  `c0ee1d35150b6eb21ccf8145dc18a4f0e27f910f`, dan website
  `9c0e52aa3669cb0d11ae6a146c15d8f2fea38762`. `rootRevision` tetap menyimpan
  preparation-base sesuai definisi non-self-referential; Integration
  #46285732547 memvalidasi graph accepted setelah keempat sync PR merge.
- [Root Integration run #46285732547](https://github.com/relgeo/workspace/actions/runs/46285732547)
  pada merge #10 lulus `verify`, public registry, Flutter conformance, dan
  build Linux/macOS/Windows; job refresh sukses mengirim Pages workflow.
  [Pages deployment run #46286000234](https://github.com/relgeo/relgeo.github.io/actions/runs/46286000234)
  juga sukses. Percobaan pertama upload macOS artifact gagal `ENOTFOUND`; rerun
  berhasil, lalu run final pada baseline gabungan lulus semua job.
- seluruh `actions/checkout` pada Flutter CI dan desktop release telah
  diselaraskan dari v4 ke v7 agar sama dengan workflow root/current child.
  Perubahan ini merge melalui Flutter #2; CI main Flutter sukses setelah upgrade
  action. Validasi release workflow tetap perlu diperluas ke kombinasi baseline
  dan consumer lain di luar pilot.

Pilot provider sudah membuktikan alur end-to-end untuk Playground:
child CI → notifier → App memvalidasi run → sync PR → GraphQL auto-merge setelah
root required checks → root Integration → Pages build/provenance/deploy/public
smoke. Child awal Flutter, MCP, dan website juga sudah mengirim event dan
menghasilkan sync PR yang diterima. Tetap tersisa provider validation untuk
jalur auto-merge child lain, retry/concurrency, downstream lockfile PR,
ledger deploy/evidence durable, dan capability-map proposal. Tautan evidence
otomatis ke SuClos tetap pilihan ergonomi.

Graph dependency kini memiliki registry machine-readable dan checker pada root
Integration. Workflow lokal sudah mulai memakai graph accepted root baseline;
validasi kontrak dan provider tetap harus dilakukan setelah perubahan tersedia
di setiap repository. Nilai secret tidak dibaca atau ditampilkan.

Bukti provider menutup migrasi input GitHub App token ke `client-id` pada empat notifier child. Flutter commit `cb58f9c…`: CI [#46308399410](https://github.com/relgeo/flutter/actions/runs/46308399410), notifier [#46308953426](https://github.com/relgeo/flutter/actions/runs/46308953426); Playground `8a50d2c…`: CI [#46308403850](https://github.com/relgeo/playground/actions/runs/46308403850), notifier [#46308446141](https://github.com/relgeo/playground/actions/runs/46308446141); MCP `1d7700e…`: CI [#46308407378](https://github.com/relgeo/mcp/actions/runs/46308407378), notifier [#46308462742](https://github.com/relgeo/mcp/actions/runs/46308462742); website `7a147ca…`: CI [#46308411416](https://github.com/relgeo/relgeo.github.io/actions/runs/46308411416), notifier [#46308486113](https://github.com/relgeo/relgeo.github.io/actions/runs/46308486113). Intake [#46308461425](https://github.com/relgeo/workspace/actions/runs/46308461425), [#46308477069](https://github.com/relgeo/workspace/actions/runs/46308477069), [#46308502479](https://github.com/relgeo/workspace/actions/runs/46308502479), dan [#46308969858](https://github.com/relgeo/workspace/actions/runs/46308969858) membuat sync PR [#18](https://github.com/relgeo/workspace/pull/18), [#19](https://github.com/relgeo/workspace/pull/19), [#20](https://github.com/relgeo/workspace/pull/20), dan [#21](https://github.com/relgeo/workspace/pull/21); seluruh PR auto-merge setelah Integration masing-masing lulus. Root final `63565d0` lulus seluruh job pada #46309520010. Pages #46309821439 mencatat workspaceRevision exact, child baseline sama dengan observed revision, `mismatches: []`, deploy, dan public smoke sukses. Push root antara yang tersupersede membatalkan Integration lama; run untuk graph accepted terakhir tetap berjalan dan sukses.

Provider ingestion ledger kini terbukti untuk Root Integration: PR #39
menambahkan workflow connector dan merge sebagai `d079d251`; Root Integration
[#46399307619](https://github.com/relgeo/workspace/actions/runs/46399307619)
memicu ingestion
[#46400222540](https://github.com/relgeo/workspace/actions/runs/46400222540),
yang membuat PR evidence [#40](https://github.com/relgeo/workspace/pull/40).
Required checks lulus dan GitHub auto-merge PR #40 sebagai
`51d8fe520fb2d17714232b1f9a3bd245f5089399`. Record
[`integration-46399307619.json`](../evidence/ledger/integration-46399307619.json)
memuat lima artifact beserta digest dan expiry provider. Ingestion child,
deployment, dan replay lintas stage belum ditutup.

Audit event alami child pada 2026-12-01 memasangkan run push CI main yang
diaudit dengan notifier `workflow_run` yang dipicunya. Kedua run sukses dan memiliki SHA sama
untuk semua child berikut. Ini membuktikan cakupan CI→notifier alami; bukti
sync PR yang diterima root tetap dirujuk terpisah melalui PR #18–#21 dan
#24–#30 serta relay #31.

| Child | Push CI | Notifier alami | SHA yang sama |
| --- | --- | --- | --- |
| `cli` | [#46350652803](https://github.com/relgeo/cli/actions/runs/46350652803) | [#46350687667](https://github.com/relgeo/cli/actions/runs/46350687667) | `0534cb5` |
| `core` | [#46350630548](https://github.com/relgeo/core/actions/runs/46350630548) | [#46350694932](https://github.com/relgeo/core/actions/runs/46350694932) | `18c97a1` |
| `flutter` | [#46355421197](https://github.com/relgeo/flutter/actions/runs/46355421197) | [#46355993234](https://github.com/relgeo/flutter/actions/runs/46355993234) | `c2744c0` |
| `geometry` | [#46350625676](https://github.com/relgeo/geometry/actions/runs/46350625676) | [#46350671116](https://github.com/relgeo/geometry/actions/runs/46350671116) | `7f4339f` |
| `language-service` | [#46350639037](https://github.com/relgeo/language-service/actions/runs/46350639037) | [#46350686767](https://github.com/relgeo/language-service/actions/runs/46350686767) | `64e22ee` |
| `mcp` | [#46308407378](https://github.com/relgeo/mcp/actions/runs/46308407378) | [#46308462742](https://github.com/relgeo/mcp/actions/runs/46308462742) | `1d7700e` |
| `playground` | [#46483192176](https://github.com/relgeo/playground/actions/runs/46483192176) | [#46483286499](https://github.com/relgeo/playground/actions/runs/46483286499) | `a26b7fd` |
| `relgeo.github.io` | [#46413046991](https://github.com/relgeo/relgeo.github.io/actions/runs/46413046991) | [#46413149957](https://github.com/relgeo/relgeo.github.io/actions/runs/46413149957) | `f406556` |
| `remark-relgeo` | [#46350643537](https://github.com/relgeo/remark-relgeo/actions/runs/46350643537) | [#46350693458](https://github.com/relgeo/remark-relgeo/actions/runs/46350693458) | `22f88d4` |
| `remark-relgeo-hl` | [#46350649131](https://github.com/relgeo/remark-relgeo-hl/actions/runs/46350649131) | [#46350699601](https://github.com/relgeo/remark-relgeo-hl/actions/runs/46350699601) | `a79dfba` |
| `renderer-svg` | [#46350634673](https://github.com/relgeo/renderer-svg/actions/runs/46350634673) | [#46350685523](https://github.com/relgeo/renderer-svg/actions/runs/46350685523) | `4a2f4e4` |
| `spec` | [#46438892210](https://github.com/relgeo/spec/actions/runs/46438892210) | [#46438950892](https://github.com/relgeo/spec/actions/runs/46438950892) | `f59e70a` |

**Kriteria penutupan bukti relay normatif `spec`:** gunakan perubahan
spesifikasi yang memang diperlukan produk (bukan replay manual atau perubahan
workflow-only), lalu rekam rantai exact-SHA: push CI `spec` sukses → notifier
`workflow_run` sukses → snapshot Flutter dan manifest menunjuk revision serta
digest corpus yang sama → Flutter CI sukses → satu root sync PR menggabungkan
gitlink `spec`/Flutter, compatibility matrix, dan baseline → required checks,
post-merge Integration, serta Pages deployment/smoke pada graph accepted yang
sama. Simpan run, PR, dan SHA setiap tahap ke evidence ledger. Implementasi
notifier/coordinator sudah ada; kriteria ini hanya menutup gap bukti provider.

### Register validasi yang menunggu perubahan submodule

Daftar ini mengikat perubahan produk berikutnya dengan validasi downstream
yang relevan. **Menunggu perubahan** berarti jangan membuat commit buatan hanya
untuk menyalakan workflow; ketika perubahan nyata tiba, periksa impact report
dan jalankan baris yang cocok. CI→notifier alami pada 12 child serta root sync
langsung untuk 11 child dan relay `spec` sudah punya bukti terpisah di atas.
Pada kandidat scene-scale, perubahan `spec` memicu CI/notifier alami
#46649920324/#46649957009, snapshot Flutter otomatis #46649957052, Flutter CI
#46649935719, notifier #46651028708, lalu root sync #46651055062. Root saat itu
sudah menunjuk ke `spec` `ff14e93` dan Flutter `3fc4945`, sehingga workflow
sukses tanpa membuat PR. Yang masih menunggu stimulus adalah perubahan normatif
berikutnya yang belum ada di accepted root, agar relay `spec` tersebut benar-benar
memajukan pointer. Jalur workflow doc-site telah membuktikan promosi pointer dan
deployment secara terpisah (#357/#359 → #47405055210 → #47405596073). Daftar edge lengkap dan jenis
impact tetap mengacu ke [dependency graph](../REPOSITORY-DEPENDENCY-GRAPH.md#51-change-propagation-matrix).

| Submodule yang menunggu perubahan bermakna | Pengujian saat perubahan muncul | Status bukti khusus |
| --- | --- | --- |
| `spec` | Untuk kandidat scene-scale: local contract/conformance, snapshot+digest, Flutter snapshot/conformance/platform, integration gate, gitlink/matrix/baseline, dan Pages candidate build sudah dijalankan. Provider alami: push CI #46649920324 → notifier #46649957009 → snapshot Flutter #46649957052 → Flutter CI #46649935719 → notifier #46651028708 → root sync #46651055062. | **Relay trigger dan validasi exact-SHA provider terbukti.** Root sync scene-scale berakhir no-op karena graph sudah memuat `ff14e93`/`3fc4945`; relay ini masih menunggu perubahan normatif yang memajukan pointer. Promosi root dan Pages deployment sudah terbukti secara terpisah dari perubahan workflow doc-site (#357/#359, #47405055210, #47405596073). |
| Root sync — dua revision nyata pada child yang sama | Saat suatu child menghasilkan dua revision `main` bermakna dengan CI sukses ketika pemrosesan root sync masih berlangsung, biarkan notifier/root menangani keduanya secara alami. Catat urutan run dan sync PR; setelah event selesai, pastikan gitlink dan baseline accepted menunjuk revision successful terbaru, tidak ada PR sync lama tertinggal terbuka, dan replay tidak menggandakan PR. Jika tidak benar-benar overlap atau salah satu candidate menjadi no-op karena sudah accepted, jangan klaim race promotion teruji. | **Menunggu stimulus alami.** Duplicate serentak, stale rejection, dan bounded fetch-retry failure injection sudah terbukti; dua revision baru yang keduanya perlu promosi root belum terjadi. Jangan membuat commit child buatan hanya untuk menjalankan skenario ini. |
| `geometry` | CI package; impact ke `core` dan `renderer-svg`; consumer conformance untuk CLI, Markdown plugin, Playground, Flutter/shared fixtures; audit tarball/registry lalu lockfile dan CI consumer terdampak. | **Stimulus release 0.5.3 menguji child, root dan consumer yang berubah.** Menunggu perubahan fitur/kontrak berikutnya; cek edge baru dari impact report. |
| `core` | Parser/resolver/package gates; kompatibilitas peer `language-service`; CLI, `remark-relgeo`, dan Playground/browser checks; Flutter/shared-fixture conformance bila perilaku semantik berubah; lockfile/site fan-out setelah versi dirilis. | **Stimulus release 0.5.3 menguji perubahan versi dan consumer terpilih.** Menunggu perubahan fitur/kontrak berikutnya; belum mengklaim semua kemungkinan consumer diuji. |
| `renderer-svg` | Renderer/security/semantic fixture gates; CLI, `remark-relgeo`, Playground/browser checks; website build bila plugin/artifact terkait berubah; lockfile refresh setelah release relevan. | **Stimulus release 0.5.3 menguji child dan consumer terdampak.** Menunggu perubahan output/kontrak berikutnya; verifikasi mengikuti impact report. |
| `language-service` | Language-service gates; kompatibilitas peer `core`; `remark-relgeo-hl`, Playground/browser checks, dan website build bila dependency/artifact site ikut berubah; lockfile refresh setelah release terkait. | **Menunggu perubahan API/diagnostic berikutnya.** Child→root sudah terbukti; kombinasi consumer berikutnya belum dijalankan. |
| `remark-relgeo` | Plugin tests/content assertions; consumer website build, artifact/provenance, deployment, dan public smoke; lockfile refresh setelah package release yang relevan. | **Menunggu perubahan plugin berikutnya.** Child→root sudah terbukti; consumer site path yang dipicu perubahan baru ditinjau dari impact report. |
| `remark-relgeo-hl` | Plugin tests/highlighting assertions; kompatibilitas peer `language-service`; consumer website build, artifact/provenance, deployment, dan public smoke; lockfile refresh setelah release terkait. | **Menunggu perubahan plugin berikutnya.** Child→root sudah terbukti; consumer site path yang dipicu perubahan baru ditinjau dari impact report. |
| `cli` | CLI tests dan shared-fixture conformance; audit compatibility/package/tarball dan registry verification bila ada release. Jangan memicu site/Pages bila graph tidak menunjukkan consumer web. | **Stimulus release 0.5.3 menguji CLI package/release.** Menunggu perubahan CLI berikutnya; publish tetap pada boundary manual. |
| `playground` | Child CI dan browser checks; root candidate sync; Pages membangun artifact dari exact Playground SHA pada accepted root; provenance equality, deploy, dan public smoke. | **Stimulus release 0.5.3 menguji perubahan dan tampilan publik dengan/tanpa `scene.scale`.** Jalankan checks ini lagi untuk regression UI berikutnya. |
| `relgeo.github.io` | Site build/content assertions; exact accepted graph dan artifact provenance; Pages deployment serta public URL smoke. | **Stimulus release 0.5.3 membuktikan pembaruan embedded Playground dari revision valid terbaru**, provenance, deploy, dan public smoke; jalankan ulang untuk regression berikutnya. |
| `mcp` | MCP protocol/DTO/router tests; Flutter `../mcp` path consumer dan host bridge; shared conformance serta platform gates yang terdampak; root sync pada exact SHA. | **Tidak menunggu bukti dasar:** MCP→Flutter/root sudah provider-terbukti. Perubahan kontrak berikutnya harus menguji affected host path. |
| `flutter` | Pada snapshot kandidat `3fc4945`, `flutter test` lulus 366/366; snapshot/export lulus 10/10 dan canonical scene-scale conformance 9/9. Root integration gate juga lulus 38/38 dengan 677 shared fixture checks. Provider Flutter CI #46649935719 dan notifier #46651028708 lulus setelah snapshot otomatis `spec`. | **Relay provider exact-SHA terbukti pada graph yang sudah cocok;** PR root yang memajukan Flutter/spec bersama belum dibuat oleh trigger ini. Untuk perubahan berikutnya, pilih host/platform tests dari impact report. |

Jika satu perubahan tidak mengenai edge tertentu, tandai gate itu `not_applicable`
dengan alasan dan revision dalam report; jangan menjalankan matrix penuh tanpa
impact. Jika perubahan package belum dirilis, downstream lockfile refresh
menunggu release yang disetujui, sementara source/root validation tetap berjalan.

## 2. Tujuan

1. Menghilangkan pekerjaan manual berulang untuk sinkronisasi child CI, gitlink,
   baseline, integration graph, dan evidence.
2. Memastikan setiap root integration berjalan terhadap graph repository yang
   eksplisit dan dapat direproduksi.
3. Menghasilkan evidence yang dapat ditelusuri dari source revision sampai
   capability atau release decision yang menggunakannya.
4. Mengubah capability-map secara aman melalui proposal yang dapat direview,
   bukan melalui klaim green otomatis.
5. Menghentikan retry tak terbatas dan membedakan kegagalan source, kegagalan
   validation, keterbatasan environment, keputusan manusia, dan blocker
   orchestration.
6. Menjaga release npm, deployment Pages, smoke host native, dan keputusan
   maintainer pada boundary yang tepat.

## 3. Non-goal dan batasan

Rencana ini tidak mengotorisasi hal-hal berikut:

- npm publish otomatis sebagai bagian fase awal; publish tetap manual dengan
  2FA/passkey sampai policy release mengizinkan OIDC dan protected environment;
- auto-promote capability tanpa review dan evidence yang cocok. Auto-merge
  terbatas untuk generated root sync PR diperbolehkan sesudah provenance dan
  seluruh required checks lulus; perubahan produk oleh maintainer tetap dapat
  memakai jalur langsung yang sudah disepakati;
- remote MCP atau deployment production baru;
- penggunaan Docker Compose sebagai pengganti smoke test Ubuntu, Windows,
  macOS, atau accessibility native yang membutuhkan host sebenarnya;
- penyembunyian row `🌗`, `❌`, `⚠️`, `deferred`, atau `not_verified` dengan
  memindahkannya ke status yang tampak selesai;
- penghapusan histori execution, validation, decision, atau failed run;
- menjadikan Flutter, npm registry, deployment, atau host OS sebagai blocker
  bagi pekerjaan TypeScript yang independen;
- membuat satu workflow raksasa yang menggabungkan seluruh repository tanpa
  boundary ownership yang jelas.

## 4. Prinsip desain

### 4.1 Revision adalah identitas utama

Evidence selalu harus menyebut repository, commit SHA, branch/ref, dan graph
submodule yang diuji. Nama job atau branch saja tidak cukup. Root tidak boleh
memproses event child untuk SHA yang berbeda dari SHA yang sedang diusulkan.

### 4.2 Evidence memiliki kelas dan batas eksekusi

Setiap hasil diberi klasifikasi minimum:

| Kelas | Makna |
| --- | --- |
| `canonical` | Hasil dari CI/runner resmi yang scope dan revision-nya dapat diverifikasi. |
| `local` | Hasil manual atau mesin maintainer; berguna sebagai supporting evidence. |
| `public` | Hasil registry, deployed URL, atau consumer publik yang benar-benar diakses. |
| `environment_unavailable` | Gate tidak dapat berjalan karena boundary host, network, SDK, permission, atau service. |
| `not_verified` | Evidence yang diperlukan belum tersedia atau tidak cocok dengan revision. |
| `superseded` | Evidence lama dipertahankan untuk histori tetapi digantikan oleh record baru. |

`environment_unavailable` tidak boleh dipetakan menjadi source failure, dan
`local` tidak boleh dipromosikan menjadi `canonical` hanya karena output-nya
terlihat lulus.

### 4.3 Automation harus idempotent

Event yang sama, event retry, atau event yang datang dua kali harus menghasilkan
satu hasil yang sama. Sinkronisasi tidak boleh membuat PR duplikat, menggeser
gitlink secara diam-diam, atau menjalankan publish ulang.

### 4.4 Fail closed pada klaim, fail open pada pekerjaan independen

Jika provenance, revision, artifact digest, atau permission tidak dapat
diverifikasi, automation menahan klaim dan memberi alasan yang konkret. Namun
workflow lain yang tidak bergantung pada gate tersebut tetap boleh berjalan.

### 4.5 Write boundary eksplisit

Child CI hanya membuktikan child repository. Root sync workflow boleh membuat
branch/PR pada root sesuai permission yang disetujui. Capability-map menerima
proposal yang dapat direview. Bila evidence ditautkan ke SuClos, tautan itu
mendukung evaluasi task/goal dan tidak otomatis mengubah statusnya menjadi
selesai.

### 4.6 Consumer mengikuti graph tervalidasi terakhir

“Terakhir” berarti dependency graph terbaru yang sudah melewati validation,
review, dan promotion yang diwajibkan. Itu bukan branch `main` terbaru yang
belum divalidasi dan bukan juga versi semver terbaru yang kebetulan tersedia.

- Workflow consumer tidak menyimpan child commit SHA secara hardcoded.
- Root baseline yang diterima menjadi selector exact revision seluruh child;
  setiap run tetap mencatat SHA yang benar-benar dipakai.
- Consumer package lockfile tetap exact/frozen untuk reproducibility, tetapi
  diperbarui otomatis dari package set yang sudah dipromosikan dan diuji pada
  consumer tersebut.
- Kandidat yang gagal atau belum terverifikasi tidak mengubah graph produksi;
  update yang diterima memicu fan-out ke seluruh consumer yang terdaftar pada
  [dependency graph](../REPOSITORY-DEPENDENCY-GRAPH.md).
- Deployment/public evidence menunjuk pada root revision, child tuple,
  package versions, dan artifact digest yang sama.

### 4.7 Impact closure berasal dari graph yang dapat dibaca mesin

Mermaid dan tabel pada dokumen dependency graph adalah tampilan untuk manusia,
bukan input yang aman untuk menghitung fan-out. Sebelum otomasi memilih
consumer, repository harus memiliki sumber graph yang dapat divalidasi mesin:

- dependency package/path dibaca dari manifest milik repository (`package.json`,
  lockfile, `pubspec.yaml`, dan deklarasi build yang relevan);
- hubungan kontrak, fixture, snapshot, deployment, serta orkestrasi yang tidak
  tercermin pada manifest dicatat eksplisit pada satu registry ber-schema;
- graph efektif divalidasi terhadap `.gitmodules`, baseline, child manifest,
  serta workflow/lockfile aktual;
- Mermaid dan matriks change-propagation dihasilkan dari graph efektif atau
  diperiksa agar tidak menyimpang darinya;
- setiap edge memuat tipe, sumber bukti, consumer, gate/refresh yang diwajibkan,
  owner, dan apakah edge memerlukan perubahan kode, lockfile, deployment, atau
  hanya validasi.

Jangan menjalankan impact closure dari diagram Mermaid yang diedit manual atau
dari daftar fan-out yang diduplikasi pada banyak workflow. Edge yang belum
terdaftar membuat graph tidak lengkap dan harus menghasilkan status
`unknown_dependency`/blocker sampai owner menetapkan disposition.

## 5. Kontrak event child CI

Root saat ini memakai `repository_dispatch` dengan metadata child dan
memverifikasi run melalui GitHub Actions API. Integrasi berikutnya harus
memperluas kontrak tersebut secara kompatibel atau mencatat migrasi eksplisit;
jangan membuat schema evidence kedua yang tumpang tindih dengan
`validated-submodule-ci-provenance-v1`, evidence envelope root, dan
`orchestration-contract.mjs`.

Kontrak evidence child bersama dapat memakai nama `relgeo-ci-evidence/v1`
setelah inventory menentukan bahwa schema yang ada tidak cukup. Minimal field
yang diperlukan:

```json
{
  "schemaVersion": "relgeo-ci-evidence/v1",
  "repository": "relgeo/playground",
  "path": "playground",
  "commitSha": "<full sha>",
  "ref": "refs/heads/main",
  "workflow": ".github/workflows/playground-ci.yml",
  "runId": "<github run id>",
  "runAttempt": 1,
  "runUrl": "https://github.com/.../actions/runs/...",
  "conclusion": "success",
  "toolchain": { "node": "24.21.0", "pnpm": "10.33.3" },
  "artifactRefs": [
    { "name": "playground-evidence", "digest": "sha256:<digest>" }
  ],
  "contractRevision": "0.5",
  "generatedAt": "<ISO-8601 timestamp>"
}
```

Implementasi final boleh menambah field, tetapi tidak boleh menghilangkan:

- exact SHA dan repository/path;
- workflow, run ID, attempt, URL, dan conclusion;
- artifact name/digest atau alasan artifact tidak tersedia;
- toolchain dan compatibility line;
- daftar scope/gate yang benar-benar dijalankan;
- status evidence dan limitation boundary.

Root tetap memverifikasi run terhadap GitHub API atau provider canonical yang
disetujui. Payload dari child tidak dipercaya hanya karena dikirim oleh
workflow. Repo yang tidak memiliki CI relevan harus memiliki disposition
eksplisit (`not_applicable`, manual evidence, atau owner/remediation), bukan
dipaksa membuat workflow kosong hanya demi menyamakan bentuk.

## 6. Arsitektur target

### 6.1 Child CI adapter

Setiap repository yang masuk allowlist sinkronisasi memiliki workflow lokal
yang menjalankan gate milik repository tersebut dan menghasilkan evidence
contract yang seragam. Inventory awal menemukan tiga child dengan dispatch
root (Flutter, Playground, MCP); workflow website kini juga mengirim dispatch.
Perluasan dilakukan berdasarkan dependency dan nilai validasi, bukan dengan
menyalin workflow identik ke seluruh 12 repository.
Repository tanpa CI wajib tetap menyatakan owner, validation scope, dan
disposition evidence.

Owner: repository child masing-masing. Perubahan tidak boleh dipalsukan dari
root dengan menyalin source implementasi child.

### 6.2 Validated event intake

Event dapat berasal dari `workflow_run`, `repository_dispatch`, atau mekanisme
provider yang setara. Intake memeriksa:

1. repository dan path berada dalam allowlist `.gitmodules`;
2. branch/ref dan commit SHA cocok;
3. workflow yang selesai adalah workflow yang disetujui;
4. conclusion benar-benar `success` untuk evidence success;
5. run tidak berasal dari fork/untrusted context yang tidak diizinkan;
6. artifact dapat diambil dan digest cocok;
7. event belum pernah diproses atau dapat diulang secara idempotent.

### 6.3 Root synchronization PR

Workflow sync yang ada sudah memverifikasi exact successful child SHA,
memperbarui gitlink dan baseline, serta membuka PR reviewable. Pekerjaan
lanjutan menutup batas berikut. Controller hanya boleh mengubah:

- gitlink child ke SHA yang sudah diverifikasi;
- `docs/integration-baseline.json` atau manifest terkait;
- provenance/synchronization record;
- evidence reference yang diperlukan.

PR harus menyertakan ringkasan graph before/after, child run URL, artifact
digest bila artifact tersedia, serta policy checks. Saat ini provenance root
menautkan run dan revision, tetapi tidak membuktikan digest artifact child.
Tidak ada force-push ke `main` dan tidak ada penggabungan otomatis pada fase
awal. Pilih satu mekanisme pemicu Integration yang otoritatif untuk sync PR;
hindari menjalankan PR trigger dan dispatch manual untuk graph yang sama tanpa
deduplikasi run yang eksplisit.

### 6.3.1 Identitas, izin, dan PR consumer downstream

Cross-repository automation tidak boleh memakai satu token jangka panjang
dengan akses tulis ke seluruh organisasi. Target mekanisme adalah GitHub App
khusus automation, dipasang hanya pada source, root, dan consumer repository
yang memang terdaftar untuk operasi terkait, dengan installation token
berumur pendek dan repository scope dibatasi per operasi. Permission final diverifikasi terhadap endpoint GitHub
yang benar-benar dipakai ketika implementasi dimulai; minimum fungsional yang
direncanakan adalah:

| Operasi | Repository target | Izin yang dibutuhkan | Hasil yang diizinkan |
| --- | --- | --- | --- |
| Child mengirim hasil CI ke root | Root workspace | Permission minimum API untuk membuat `repository_dispatch` (rencanakan `Contents: write` pada root); credential disimpan sebagai secret child dan harus berumur pendek | Mengirim metadata run/SHA saja; root tetap mengambil dan memverifikasi bukti dari provider. Child tidak memperoleh hak untuk membuat branch/PR root. |
| Verifikasi child workflow run | Child sumber | `Actions: read` dan metadata/read yang diperlukan API | Membaca run, attempt, workflow, branch, SHA, conclusion, dan artifact metadata. |
| Sync baseline | Root workspace | `Contents: write`, `Pull requests: write`; `Actions: read` hanya jika verifier perlu membaca run | Branch + PR root yang hanya mengubah gitlink, manifest, provenance/evidence yang diizinkan. |
| Refresh lockfile consumer | Masing-masing consumer (`playground`, site, atau consumer terdaftar lain) | `Contents: write`, `Pull requests: write` | Branch otomasi dan PR terpisah di repo consumer; tidak menulis langsung ke `main`. |
| Memicu Pages refresh | `relgeo.github.io` | Permission API minimal untuk memicu workflow yang ditetapkan; rencanakan `Actions: write` bila memakai `workflow_dispatch` | Menjalankan satu workflow Pages untuk exact accepted root SHA; bukan mengubah deployment input secara bebas. |

**Default implementasi untuk mengurangi setup per repo:** pertahankan
`repository_dispatch` dari child CI yang sudah ada dan gunakan satu GitHub App
khusus automation. Simpan App credential sebagai organization Actions secret
yang dibatasi ke repository child pada allowlist dispatch; gunakan repo secret
dengan scope serupa bila organization secret tidak tersedia. Child hanya
mereferensikan credential di job dispatch setelah CI sukses pada ref tepercaya,
lalu membuat token berumur pendek dengan target root dan permission minimum.
Root memverifikasi run dan membuat sync PR dengan token yang di-scope terpisah.
Jangan menggunakan PAT atau membuat user memilih antara event dispatch dan
polling sebagai bagian setup rutin. Bila akses secret tidak dapat dibatasi pada
repo/ref tepercaya, hentikan aktivasi dan laporkan hambatan untuk keputusan;
jangan diam-diam mengganti mekanismenya.

Konfigurasi awal yang akan dipakai workflow:

| Setting | Nama | Scope |
| --- | --- | --- |
| Organization Actions variable | `RELGeo_AUTOMATION_APP_ID` | Child dispatcher yang diaktifkan dan root workspace. |
| Organization Actions secret | `RELGeo_AUTOMATION_PRIVATE_KEY` | Akses dibatasi ke 13 repository workspace dan child; status scope saat ini mencakup seluruh 13 repo. |

Pada 2026-11-30, halaman Actions organization menunjukkan variable dan secret
masing-masing tersedia untuk 13 repositori. Nilai private key tidak dibaca atau
dicatat. Child CI/notifier untuk 12 submodule sudah terpasang; tidak semua
notifier mengirim dispatch pada setiap perubahan (misalnya `spec` mengecualikan
perubahan yang hanya menyentuh workflow).

GitHub App dipasang pada root dan repository yang tercatat pada `.gitmodules`
agar coordinator dapat membaca child CI serta membuat PR/refresh pada consumer.
Token tetap dibatasi per request ke satu repository dan permission yang
diperlukan. Jika organization Actions secrets tidak tersedia, nama yang sama
digunakan sebagai repository secret hanya pada daftar dispatcher tersebut.

Urutan yang diwajibkan untuk lockfile/package consumer:

1. root baseline menerima revision source; impact closure membaca graph
   machine-readable dan membuat daftar consumer terdampak;
2. perubahan source yang memang dipublikasikan menunggu npm publish manual,
   registry verification, dan promosi versi package pada baseline; perubahan
   yang tidak memerlukan package release hanya membuat refresh bila edge
   menyatakan demikian;
3. coordinator membuat branch otomasi di setiap consumer terdampak, mengubah
   hanya package metadata/lockfile yang diperlukan, lalu membuka PR dengan
   root SHA, accepted child tuple, versi registry, alasan dampak, dan tautan
   evidence sebagai provenance;
4. CI dan required checks berjalan di repository consumer pada PR tersebut;
   maintainer consumer mereview dan merge sesuai branch protection masing-masing;
5. setelah merge, workflow consumer yang sudah ada menjalankan build/deploy.
   Coordinator merekonsiliasi status PR; ia tidak menganggap PR terbuka sebagai
   deployment atau sebagai graph yang sudah live.

Satu perubahan dapat menghasilkan beberapa PR consumer, masing-masing tetap
memiliki owner dan review boundary sendiri. Duplicate event harus menemukan PR
otomasi yang sama lewat idempotency key berbasis accepted root SHA, target repo,
dan jenis refresh; PR diperbarui hanya bila input accepted graph berubah.
Jika App tidak terpasang, permission ditolak, API/provider gagal, atau target
branch protection menolak jalur tersebut, coordinator membuat laporan
actionable berisi target, permission yang kurang, perubahan yang diperlukan,
dan owner. Kondisi ini berstatus `blocked_on_permission`/`manual_action`, bukan
`current`, bukan `pass`, dan tidak memicu write alternatif memakai PAT.

Child-to-root dispatch memakai satu secret terpusat yang dibatasi ke repository
child dalam allowlist. Pull request dari fork/untrusted context tidak boleh
menerima secret; credential hanya direferensikan pada job dispatch setelah CI
sukses pada branch/ref tepercaya. Secret repository dapat direferensikan oleh
workflow lain di repo yang sama, sehingga Phase 2 juga harus membatasi kondisi
job dan branch/environment untuk pemakaiannya. Scope token dibatasi ke root,
tidak memberikan hak membuat branch/PR, dan token dicabut atau dibiarkan
kedaluwarsa setelah dispatch. Provider run harus membuktikan batasan itu sebelum
aktivasi.

Automation App tidak mendapat bypass untuk required checks atau review rules.
Pengecualian terbatas bagi owner dijelaskan pada subbagian berikutnya.
Deployment Pages adalah jalur berbeda dari lockfile PR: setelah root graph
diterima, Pages workflow dipicu dengan exact root SHA dan mengambil child pins
dari baseline tersebut. Token pemicu dibatasi ke repository site dan workflow
itu; alur deploy mencatat root SHA dan hasil public smoke. Mekanisme maupun
permission tidak boleh menerima SHA child bebas dari payload caller.

### 6.3.2 Jalur cepat owner

Untuk repository yang memang dikelola langsung oleh owner, target UX adalah
minim langkah manual tanpa menghapus audit trail:

- perubahan produk oleh owner dapat diteruskan langsung ke `main` pada repo
  solo-owner yang mengizinkannya; CI/deployment tetap berjalan pada push.
  Perubahan gitlink/baseline hasil sinkronisasi child menggunakan PR otomatis
  agar diff dan gate root dapat dilacak tanpa menunggu merge manual;
- jika owner yang terautentikasi memulai atau menyetujui alur, tidak perlu
  meminta approval manusia kedua yang tidak ada pada repository solo-owner;
- generated sync PR boleh meminta auto-merge setelah required CI,
  revision/provenance checks, dan seluruh gate yang berlaku lulus; merge tidak
  menunggu persetujuan tambahan yang redundant. Ini tidak auto-promote status
  capability dan tidak menghapus evidence;
- status green, artifact/evidence, deployment/public smoke, dan no-drift checks
  tetap wajib sesuai scope. Identitas ditentukan dari aktor provider/API yang
  terautentikasi, bukan dari teks commit author atau payload bebas;
- berlaku hanya pada repository dan aksi yang eksplisit berada dalam owner
  allowlist. PR child/downstream tetap mengikuti owner repository target;
- admin repo dapat bypass ruleset required-check untuk direct push; GitHub App
  sync PR tidak memiliki bypass sehingga tetap wajib lulus checks. Force-push
  dan penghapusan branch `main` tetap dibatasi oleh ruleset terpisah.

Aturan branch harus mengikuti kebutuhan tiap repository; menambah PR wajib
secara global bukan prasyarat otomasi dan dapat memperlambat maintainer tunggal.
Pada `workspace`, admin repo boleh push langsung ke `main` dengan bypass
required-check; force-push dan penghapusan `main` tetap dilarang. GitHub App
sync PR tidak mendapat bypass, sehingga enam required checks harus lulus
sebelum auto-merge.

### 6.4 Root gate orchestrator

Workflow Integration yang ada sudah menjalankan gate pada PR root, termasuk
local/public integration dan Flutter lintas platform. Penyelesaian berikut
memastikan graph dan status stage dapat dibaca sebagai satu hasil:

1. checkout graph dari PR;
2. bootstrap/toolchain preflight;
3. strict baseline dan compatibility;
4. shared conformance fixtures;
5. package/consumer integration;
6. Playground/browser dan Pages artifact bila scope terdampak;
7. Flutter contract/conformance/build pada job terpisah;
8. public registry/deployment verification bila scope mengharuskannya;
9. evidence aggregation dan summary.

Job yang tidak relevan harus berstatus `not_applicable`, bukan diam-diam tidak
tercatat. Job yang tidak bisa berjalan harus menyatakan `environment_unavailable`
beserta boundary-nya. Workflow saat ini menjalankan `public` sejajar dengan
`verify` (`public.needs: scope`, bukan `verify`); run #46683361756 meluluskan
keduanya pada accepted root scene-scale. Isolasi saat `verify` gagal kini
provider-terbukti melalui run [#46781111856](https://github.com/relgeo/workspace/actions/runs/46781111856):
probe sementara menginjeksikan kegagalan terkontrol di `verify`; gate `public`
tetap selesai dengan 53/53 lulus, menghasilkan joined evidence, dan mengunggah
`relgeo-public-integration-report`. Empat job Flutter dilewati oleh kondisi
khusus branch probe, dan refresh Pages juga dilewati; probe tidak digabung ke
`main`. Karena kegagalan `verify` memang disengaja, kesimpulan run tetap
`failure`. Ini membuktikan pengumpulan report publik yang independen, bukan
keberhasilan keseluruhan integration run atau promosi evidence probe menjadi
baseline accepted. Pages deployment yang memakai pin input terpisah harus
menyebut graph/pin yang diuji dan ditautkan ke root baseline sebelum dianggap
bagian dari evidence sync PR.

### 6.5 Evidence ledger

Root menyimpan record immutable atau append-only yang menghubungkan:

```text
source revision
→ child run / root run
→ artifact digest
→ gate result
→ affected surface/capability
→ decision or release record
```

Root kini memiliki ledger durable awal, retention artifact 90 hari, serta
ingestion provider-terverifikasi untuk Root Integration dan deployment Pages.
Pages menyimpan metadata baseline dan public smoke sebagai artifact; root
memverifikasi provider run dan artifact, lalu membuka PR ledger deployment.
Karena schema v1 sudah immutable, detail deployment ditambahkan lewat schema v2
tanpa mengubah record lama. Jalur Pages dibuktikan oleh deployment
[#46416703071](https://github.com/relgeo/relgeo.github.io/actions/runs/46416703071),
notifier [#46416850598](https://github.com/relgeo/relgeo.github.io/actions/runs/46416850598),
ingestion [#46416893563](https://github.com/relgeo/workspace/actions/runs/46416893563),
dan PR #50 yang auto-merge setelah seluruh required checks lulus. Run
[#46399307619](https://github.com/relgeo/workspace/actions/runs/46399307619)
memicu ingestion [#46400222540](https://github.com/relgeo/workspace/actions/runs/46400222540)
dan evidence PR #40 yang auto-merge setelah seluruh required checks lulus.
Perubahan retention serta expiry provider dicatat di
[`root-retention-90d.json`](../evidence/ledger/root-retention-90d.json) dan
[`pages-retention-90d.json`](../evidence/ledger/pages-retention-90d.json).
Root juga melewati Pages refresh untuk commit yang hanya menambah JSON ledger,
agar evidence PR tidak memicu deployment dan evidence PR berikutnya tanpa
perubahan pada website. Guard ini provider-terverifikasi setelah PR #49
digabung: job Refresh Pages pada Integration
[#46417915626](https://github.com/relgeo/workspace/actions/runs/46417915626/job/141846782569)
mendeteksi perubahan ledger-only pada merge PR #50 dan melewati pembuatan App
token serta dispatch Pages. Satu Pages deployment tambahan,
[#46417754616](https://github.com/relgeo/relgeo.github.io/actions/runs/46417754616),
sudah terlanjur dimulai dari push sebelum guard #49 digabung. Notifier dan
ingestion [#46417955718](https://github.com/relgeo/workspace/actions/runs/46417955718)
membuat evidence PR #51 yang berbeda untuk run itu dan PR tersebut juga lulus
semua required checks lalu auto-merge. Pada push setelah PR #51, job Refresh
Pages di Integration
[#46419203858](https://github.com/relgeo/workspace/actions/runs/46419203858/job/141850936207)
kembali melewati token App dan dispatch; deployment Pages baru tidak dimulai.
Ingestion membuka PR append-only yang auto-merge setelah required checks
lulus. Uji pertama menemukan bahwa deteksi perubahan ledger belum menangani
merge commit: duplicate PR #41 ditutup sebelum merge dan guard diperbaiki untuk
membandingkan commit dengan first parent. Setelah PR #43 diterima, Root
Integration #46406065262 memicu ingestion #46407242381; guard mendeteksi record
JSON ledger, melewati record/PR steps, dan tidak membuat duplikat. Tahap ledger
memerlukan replay lintas stage, pemeriksaan kedaluwarsa artifact, dan migrasi
dari envelope yang sudah ada. Pages deployment
serta release validation ingestion kini provider-terverifikasi; ini belum sama
dengan ingestion seluruh workflow.
Record baru menggantikan klaim lama melalui `supersedes`;
histori tidak dihapus. Validator menolak duplicate proof ID dan referensi
revision yang tidak ada.

### 6.6 Capability-map proposal

Automation menghitung perubahan yang *diusulkan* dari evidence, misalnya:

- `candidate → implemented` jika contract, implementation, consumer, dan gate
  yang diwajibkan seluruhnya tersedia;
- tetap `partial` jika hanya unit test atau local evidence yang lulus;
- `deferred` hanya jika ada limitation eksternal yang eksplisit dan diterima;
- tidak mengubah status jika evidence scope atau revision tidak cocok.

Proposal masuk ke PR/record yang dapat direview. Tidak ada angka summary yang
boleh turun-naik hanya karena workflow selesai tanpa evidence baru.

### 6.7 SuClos dalam workflow pengembangan

SuClos adalah aplikasi milik maintainer yang digunakan untuk mengorkestrasi AI
Agent selama pekerjaan RelGeo. Perannya berada pada lapisan pengembangan:

- memecah goal menjadi task dan mengarahkan pekerjaan agent;
- menghubungkan task dengan attempt eksekusi, validasi, dan evidence;
- membantu mengevaluasi acceptance criteria sebelum goal ditutup.

SuClos bukan dependency runtime atau release RelGeo. Child CI, root integration,
sync PR, consumer refresh, Pages deployment, dan prosedur manual harus tetap
bisa dijalankan tanpa koneksi atau status SuClos. Source of truth untuk
perubahan produk tetap repository, pull request, provider run, dan evidence
yang terikat revision.

Jika otomasi langsung antara SuClos dan GitHub ditambahkan, perlakukan sebagai
peningkatan ergonomi. Konektor dapat menautkan goal/task ke PR, run, artifact,
dan hasil deployment; kegagalan atau ketiadaan konektor tidak boleh memblokir
pekerjaan repository. Status goal hanya berubah setelah acceptance criteria
memiliki evidence yang cocok; adapter tidak boleh menyamakan CI hijau dengan
goal selesai.

## 7. Ownership dan perubahan repository

| Area | Owner | Status | Pekerjaan berikutnya |
| --- | --- | --- | --- |
| Child CI contract | Masing-masing submodule | **Sebagian** — dispatch provider berhasil untuk Flutter, Playground, MCP, dan website. | Standarkan evidence scope/toolchain/artifact; validasi setiap child eligible lainnya. |
| Event intake/sync | `relgeo/workspace` | **Sebagian** — verifier, duplicate/stale guard, dan App sync PR berjalan; intake alami CI→notifier provider-tested untuk 12 child. | Tutup retry/concurrency serta bukti provider untuk beberapa SHA berlomba pada child yang sama. Allowlist App 13/13 repo sudah diverifikasi pada Integration main #46839486573. |
| Root gates | `relgeo/workspace` | **Sebagian** — final Integration #46285732547 dan seluruh boundary applicable lulus. | Rekonsiliasi freshness/impact closure untuk semua consumer dan status independent stages. |
| Flutter jobs | `relgeo/flutter` + root workflow | **Provider terverifikasi untuk update action dan baseline MCP** — checkout v7/dispatcher v8 lulus CI main; root conformance/build lintas platform lulus. | Validasi kombinasi child/consumer lain dan release workflow yang tidak tercakup di pilot. |
| Website/Pages | `relgeo.github.io` + root | **Provider terverifikasi pada baseline empat child** — Pages deployment #46286000234 sukses. | Tautkan hasil ke evidence ledger dan uji kombinasi dependency lainnya. |
| Consumer lockfile PRs | Root coordinator + owner setiap consumer | **Provider-terbukti untuk fan-out 0.5.2 ke Playground dan doc-site** — PR consumer lulus CI, merge, root sync, dan Pages deployment. | Perluas bukti ke target/versi berikut dan rekonsiliasi scope setiap consumer. |
| Evidence ledger | `relgeo/workspace` | **Root, Pages, child CI, dan release validation ingestion terimplementasi; bukti provider tersedia** — termasuk Playground replay, event alami workflow-only `spec`, scene-scale CI `spec`/Flutter, dan release 0.5.2/0.5.3. | Lengkapi replay lintas stage, pemeriksaan ulang artifact setelah expiry, dan evidence root pointer promotion dari relay normatif. |
| Capability-map | `relgeo/workspace` | **Sebagian** — catalog/audit/reconciliation ada. | Buat proposal generator berbasis ledger dan reviewable diff. |
| Release readiness | `relgeo/workspace` + `relgeo.github.io` | **Sebagian besar ada** — guard release serta Pages provenance/smoke tersedia; publish manual. | Satukan freshness dan evidence consumer; jaga batas publish manual. |
| SuClos orchestration | Agus Made / aplikasi SuClos | **Dipakai dalam pengembangan** — mengorkestrasi AI Agent dan task. | Bila berguna, tambahkan tautan evidence PR/run/deploy; jangan jadikan koneksi SuClos syarat CI atau kelanjutan RelGeo. |

Setiap perubahan tetap dibuat pada repository pemiliknya. Root hanya merekam
gitlink, manifest, evidence, dan orkestrasi lintas-repo.

## 8. Tahapan rollout

Urutan ini memisahkan fondasi yang sudah berjalan dari gap implementasi. Fase
tidak memberi status green otomatis; perubahan pada child tetap dikerjakan di
repository owner masing-masing.

**Cara membaca status:** tabel pada awal setiap fase adalah catatan progres
terkini. Daftar setelah tabel menjelaskan pekerjaan yang harus dipenuhi untuk
keluar dari fase; daftar itu bukan klaim bahwa semuanya sudah selesai.

### Urutan kerja lintas fase

Implementasi mengikuti dependensi berikut. Pada rollout ini owner telah
mengonfigurasi GitHub App serta Actions variable/secret yang tercantum; konfigurasi
itu tetap perlu dibuktikan oleh workflow provider sebelum dianggap operasional:

1. **Petakan kebutuhan per repository.** Turunkan dari graph machine-readable
   repo mana yang membutuhkan secret/variable, permission `GITHUB_TOKEN`,
   GitHub App installation, environment, branch rules, Pages setting, required
   check, pengaturan `Allow auto-merge`, dan owner. Catat juga kebutuhan Actions untuk mengakses
   submodule privat. **Status:** registry dan checker dependency tersedia di
   working tree; kebutuhan App/per-repo telah dicatat.
2. **Putuskan identitas dan autentikasi lintas repository.** Tentukan pola
   child-to-root intake, root sync PR, downstream consumer PR, dan Pages
   refresh; tetapkan scope, lifecycle credential, serta fallback manual.
   Keputusan ini menjadi input konfigurasi repo. **Status:** GitHub App dengan
   installation token berumur pendek dipilih; PAT fallback dihapus dari pilot.
3. **Siapkan setting repository yang diperlukan.** Terapkan secrets dan
   variables, instalasi App, workflow permissions, environment, serta aturan
   perlindungan/review pada repo pemiliknya. Catat hasil dan owner; jangan
   menaruh nilai credential dalam dokumen atau log. **Status:** owner
   melaporkan App dan Actions variable/secret sudah disiapkan; provider pilot
   membuktikan credential dapat memverifikasi child run dan membuka PR root.
   Branch rules workspace dan `Allow auto-merge` sudah disiapkan; owner/admin
   bypass hanya ruleset status-check, sementara force-push/delete tetap
   diblokir. Run Integration main #46839486573 membuktikan scope App tepat
   sama dengan 13 repository pada dependency graph. Input `client-id` dipakai
   pada workflow root pembuat token dan teramati pada run tersebut tanpa warning
   lama `app-id`. Default API lama pada Pages workflow-dispatch sudah ditangani
   di PR #254; checker audit scope App juga sudah dipindahkan dari header
   `2022-11-28` ke `2026-03-10` di PR #260. Keduanya dibuktikan kembali oleh
   Root Integration #46892996862 dan #46896013550.
   Audit read-only rutin berjalan pada push `main`. Workflow manual khusus
   menyediakan verifikasi rotasi key dengan token sementara `contents: read`
   tanpa menjalankan full Integration. Hasilnya dicatat pada job summary.
   Prosedur ada di
   [runbook rotasi GitHub App](../operations/github-app-key-rotation.md).
4. **Perbarui workflow, gate, dan tooling secara bertahap.** Implementasikan
   kontrak pada satu pilot end-to-end, lalu perluas ke repo/consumer berikutnya
   setelah hasil provider pilot memenuhi acceptance criteria. **Status:** action
   v8/v7 merge pada root dan empat child; provider CI child sukses, sync PR #7–#10
   merge, dan root Integration/Pages sukses pada accepted baseline gabungan.
5. **Validasi alur provider nyata dan perluas rollout.** Ikuti event sampai
   sync PR, root gate, downstream PR atau Pages refresh, required checks,
   deployment, serta evidence. Pastikan exact revision tuple dan permission
   tercatat sebelum menyatakan alur itu otomatis. **Status:** empat child
   mencapai root sync PR, accepted root, dan Pages deployment; downstream
   consumer lain, ledger, dan capability-map belum selesai; konektor evidence
   SuClos bersifat opsional.

Pemetaan kebutuhan adalah bagian Phase 0; keputusan autentikasi dan permission
menjadi prasyarat Phase 2/3; konfigurasi setting dilakukan sebelum workflow
yang bergantung padanya diaktifkan. Pilot dan validasi provider tidak dapat
digantikan oleh contract test lokal.

### Phase 0 — Rekonsiliasi current baseline dan status evidence

| Pekerjaan | Status | Bukti / sisa pekerjaan |
| --- | --- | --- |
| Definisi `rootRevision` non-self-referential dan ancestry check | **Selesai** | Writer/checker baseline diperbarui; jalur kandidat dipakai pada sync PR #5 dan Integration #262. |
| Gitlink dan manifest accepted cocok | **Selesai untuk baseline PR #5** | PR [#5](https://github.com/relgeo/workspace/pull/5) merge; Integration [#262](https://github.com/relgeo/workspace/actions/runs/46273075813) lulus. Jalankan lagi rekonsiliasi clean-checkout untuk baseline terkini saat rollout berikutnya. |
| Graph machine-readable dan checker | **Sebagian; workflow literal, notifier CI, dan complete Mermaid projection provider-terverifikasi** | [Registry](../repository-dependency-graph.json), [Mermaid dependency graph](../REPOSITORY-DEPENDENCY-GRAPH.md), dan [checker](../../scripts/check-repository-dependency-graph.mjs) lulus **472/472** pada Integration PR [#511](https://github.com/relgeo/workspace/actions/runs/47798780868); [PR #511](https://github.com/relgeo/workspace/pull/511) merge otomatis. Run yang sama lulus verify, public, dan Flutter Linux/macOS/Windows. PR [#506](https://github.com/relgeo/workspace/pull/506) sebelumnya menambahkan tiga relasi workflow dan lulus 360/360. Cross-surface graph sebelumnya lulus 24/24 dan baseline sync 101/101. Semua 12 notifier child→workspace kini tercatat dengan event serta source workflow dan diperiksa CI. Relasi yang dirakit dinamis atau di luar tiga pola literal, consumer transitive, dan diagram section-specific masih perlu audit/provider evidence. |
| Inventaris 12 repository: CI, artifact, permission, owner, disposition | **Snapshot operasional selesai (2026-12-08)** | Workflow dan artefak ditinjau dari checkout submodule; GitHub API memastikan Actions aktif dan `agusmade` memiliki role admin pada seluruh 12 repo. Rincian per repo ada pada tabel “Snapshot inventaris operasional”. Ini snapshot konfigurasi saat audit, bukan pemantauan drift berkelanjutan. |
| Historical matrix/closure report dan gate yang belum terbukti | **Validasi historis lulus; boundary tetap dipisahkan** | `cross-repository:docs:check` lulus dengan mempertahankan revision historical rebaseline/closure, memeriksa ancestry dan disposition terhadap matrix aktif. Tidak ada SHA historis yang ditulis ulang. Provider/host/registry/permission yang belum terbukti tetap ditandai sesuai boundary. |

Baris di bawah adalah checklist hasil akhir Phase 0, bukan klaim status. Tandai
selesai hanya setelah bukti memenuhi kolom “Bukti / sisa pekerjaan” di atas.

#### Snapshot inventaris operasional (2026-12-08)

Pemeriksaan baca-saja pada 12 checkout child menemukan CI dan notifier pada
setiap repo. Semua 12 repo mengaktifkan GitHub Actions; endpoint permission
`/collaborators/agusmade/permission` mengembalikan `admin` untuk semuanya.
Workflow CI/notifier menggunakan `contents: read`, kecuali job deployment atau
release yang secara khusus perlu menulis. Penelusuran workflow menemukan upload
artifact untuk Pages pada `relgeo.github.io` dan desktop release pada `flutter`;
workflow child lain tidak mengunggah artifact GitHub sendiri. Mereka tetap
memiliki disposition lewat graph: contract, package, application, website, atau
dart-package.

| Repo | Jenis / disposition di graph | CI dan relay | Artifact workflow | Akses maintainer dan Actions |
| --- | --- | --- | --- | --- |
| `spec` | Contract | `RelGeo Child CI`; notifier root; refresh snapshot Flutter | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `geometry` | Package | `RelGeo Child CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `core` | Package | `RelGeo Child CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `renderer-svg` | Package | `RelGeo Child CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `language-service` | Package | `RelGeo Child CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `remark-relgeo` | Package | `RelGeo Child CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `remark-relgeo-hl` | Package | `RelGeo Child CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `cli` | Package | `RelGeo Child CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `playground` | Application | `Playground CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `relgeo.github.io` | Website | `Deploy RelGeo website`; notifier root | Pages deployment artifact | `agusmade: admin`; Actions aktif |
| `mcp` | Dart package | `MCP CI`; notifier root | Tidak ada upload artifact | `agusmade: admin`; Actions aktif |
| `flutter` | Application | `Flutter CI`; notifier root; Desktop Release | Desktop release artifacts | `agusmade: admin`; Actions aktif |

Audit statis workflow dilakukan dari gitlink yang diterima workspace pada saat
ini. Ini melengkapi inventaris Phase 0, tetapi tidak menggantikan audit berkala
atas perubahan permission atau workflow di provider.

- verifikasi root HEAD, seluruh gitlink, checkout child, dan manifest secara
  bersamaan pada clean checkout;
- tetapkan semantics provenance root yang tidak self-referential: baseline
  menyimpan source/base revision untuk candidate (atau tidak menyimpan root
  SHA), sementara root SHA yang memuat dan menguji candidate dicatat oleh CI
  setelah commit;
- regenerasi baseline hanya melalui jalur sync yang valid setelah seluruh
  child checkout cocok dengan gitlink;
- tandai matrix/closure report lama sebagai historical atau regenerate pada
  revision yang sama;
- inventarisasi 12 child: CI/workflow, trigger, required gate, artifact,
  permission, owner, dan disposition jika tidak ada CI;
- tetapkan skema graph machine-readable untuk edge manifest-derived dan edge
  kontrak/build/deployment eksplisit; rekonsiliasi graph itu dengan dependency
  graph dokumen, `.gitmodules`, baseline, lockfile, workflow, serta owner;
- catat gate yang belum bisa dibuktikan karena provider, registry, SDK, host,
  atau permission.

**Exit:** seluruh 12 gitlink, checkout, dan manifest cocok; semua klaim
`current` menyebut exact graph yang sama; root provenance tidak membutuhkan
manifest berisi SHA commit yang memuat dirinya sendiri; tiap child memiliki
owner dan scope validation. Graph machine-readable memiliki schema, provenance
edge, owner, dan disposition untuk setiap repository/consumer; discrepancies
dengan dokumen/manifest dicatat dan tidak dipakai untuk auto-fan-out. Contract
test/failure injection yang sudah ada dipakai ulang.

### Phase 1 — Lengkapi kontrak evidence child yang eligible

| Pekerjaan | Status | Bukti / sisa pekerjaan |
| --- | --- | --- |
| Child dispatch dan validasi run sukses | **CI→notifier alami provider-tested untuk 12 child; relay normatif scene-scale `spec`→Flutter→root sukses sampai no-op** | Root menerima tujuh package candidate pada PR #24–#30; pilot Flutter/Playground/MCP/website pada #18–#21; PR #31 membuktikan relay spec→Flutter→root. PR spec #1 memicu CI #46438892210, notifier #46438950892, root intake #46439000043, dan ledger PR #60. Scene-scale memicu CI/notifier `spec` #46649920324/#46649957009, snapshot otomatis #46649957052, Flutter CI/notifier #46649935719/#46651028708, serta root sync #46651055062. Root sync scene-scale no-op karena pointer sudah cocok; perubahan workflow doc-site kemudian memajukan pointer lewat #357/#359 hingga Pages deployment #47405596073. |
| Exact repo/path/SHA/workflow/branch/conclusion diverifikasi dari API | **Terbukti pada empat pilot dan tujuh package sync** | Root intake menerima PR #24–#30 setelah validasi run child; schema evidence belum mencakup artifact digest dan seluruh metadata kontrak. |
| Attempt, scope gate, toolchain, compatibility, artifact name/digest | **Belum seragam** | Payload/provenance belum membawa kontrak evidence lengkap yang diwajibkan §5. |
| Allowlist dan disposition seluruh child | **Sebagian** | Seluruh 12 child memiliki workflow CI/notifier; relay `spec` menggabungkan pointer terkait secara atomik. Disposition/impact closure semua downstream consumer belum selesai. |
| Publish/deployment tetap pada human boundary | **Selesai sebagai kebijakan** | Guard dan keputusan release manual tercatat di [Release Guard](./03-npm-release-guard.md); ini tidak berarti consumer automation selesai. |

- pertahankan dispatch dan validasi API yang saat ini digunakan Flutter,
  Playground, dan MCP;
- inventarisasi gap payload/artifact: attempt, scope gate, toolchain, status,
  artifact digest atau alasan artifact tidak tersedia;
- pilih satu schema kompatibel dengan provenance dan evidence envelope saat
  ini; migrasi schema harus menjaga pembacaan historical records;
- perluas allowlist hanya untuk child dengan gate downstream yang berguna;
  child lain memperoleh disposition eksplisit, bukan workflow kosong;
- pertahankan publish dan deployment manual.

**Exit:** setiap child yang masuk allowlist dapat diverifikasi terhadap exact
repository, path, SHA, run, workflow, branch, conclusion, scope, toolchain, dan
artifact digest (atau alasan ketiadaan artifact); seluruh child lain memiliki
owner dan disposition yang tercatat.

### Phase 2 — Tutup idempotensi dan provider boundary root sync

| Pekerjaan | Status | Bukti / sisa pekerjaan |
| --- | --- | --- |
| Sync gitlink + baseline melalui PR reviewable | **Terbukti untuk 11 source paths** | Pilot #7–#10/#18–#21 serta package sync PR [#24](https://github.com/relgeo/workspace/pull/24), [#25](https://github.com/relgeo/workspace/pull/25), [#26](https://github.com/relgeo/workspace/pull/26), [#27](https://github.com/relgeo/workspace/pull/27), [#28](https://github.com/relgeo/workspace/pull/28), [#29](https://github.com/relgeo/workspace/pull/29), dan [#30](https://github.com/relgeo/workspace/pull/30) dibuat oleh App serta auto-merge setelah required checks. |
| Provider path child → root → accepted root | **Terbukti untuk empat pilot, tujuh package child, relay scene-scale sampai no-op, serta promosi workflow doc-site sampai deployment** | PR #18–#21 dan #24–#30 serta PR #31 auto-merge; root `d34c975` lulus Integration #46356636638 dan Pages #46356974499 deploy/smoke pada graph exact. Relay `spec` scene-scale memvalidasi SHA di root sync #46651055062 tetapi no-op karena pointer sudah accepted. Perubahan workflow doc-site memajukan pointer melalui root sync #357/#359, Integration #47405055210, dan Pages deployment/smoke #47405596073. Perubahan normatif `spec` yang belum accepted masih perlu membuktikan jalurnya sendiri. |
| Replay event duplikat | **Terbukti no-op pada provider** | Replay event Playground `508be96…` pada run #46303131337 memverifikasi CI, mengenali gitlink sudah sama, melewati penulisan baseline/provenance/PR, dan menghasilkan nol PR terbuka baru. |
| Event stale | **Terbukti ditolak pada provider** | Replay run lama `776eac…` ditolak oleh run #46304567340 karena workflow menemukan run successful main #25 untuk `508be96…`; PR list tetap kosong. |
| Multi-child events bersamaan | **Terbukti untuk empat child berbeda; tujuh package candidates diterima** | PR #18–#21 serta #24–#30 merge dan graph final lulus. Failure injection bounded retry Git fetch (PR #325/run #47324849148) dan GitHub Actions API lookup (PR #338/run #47379678257) lulus di root `verify`; dua SHA baru pada child yang sama yang sama-sama memerlukan root promotion serta recovery saat insiden provider alami masih belum terbukti. |
| Trigger Integration dan concurrency per event | **Per-run concurrency provider-terverifikasi; deduplikasi graph belum ada** | PR #75 memberi push/dispatch group unik dan PR-update group per nomor PR. Main run #46469435073 berjalan saat legacy run #46467495084 masih queued dan lulus; run ledger-only #46470547305 juga lulus. Push graph identik masih dapat membuat run baru; deduplikasi semantic belum dibuat. |
| App permission, credential scope, branch rules, owner fast path | **Sebagian; permission dan allowlist 13 repo provider-terverifikasi; owner bypass pernah digunakan** | API organisasi pada 2026-12-02 mengonfirmasi instalasi App `relgeo-automation` memakai `repository_selection: selected` dengan `Actions: write`, `Contents: write`, `Pull requests: write`, dan `Metadata: read`. Run main [#46839486573](https://github.com/relgeo/workspace/actions/runs/46839486573) membuktikan actual App scope sama persis dengan 13 repository pada dependency graph, menggunakan token audit sementara `contents: read`. Org variable/secret tersedia untuk 13 repo; admin `workspace` dapat direct-push, sementara App sync PR wajib checks. Pada PR [#254](https://github.com/relgeo/workspace/pull/254), `verify`, `public`, dan seluruh check selain macOS lulus; check macOS berulang kali antre lalu dibatalkan, sehingga owner memakai bypass Repository Admin yang sudah dikonfigurasi. PR [#260](https://github.com/relgeo/workspace/pull/260) merge melalui auto-merge normal setelah semua required checks lulus. Force-push/delete child tetap diblokir. Checker membuktikan installation allowlist; organization-secret repository scope tetap belum diaudit otomatis. |
| PR scope terbatas pada gitlink/baseline/provenance | **Selesai untuk PR #5, #7–#10, #15, #17, dan #18–#21** | Sync PR pilot #5/#7–#10/#15/#17/#18–#21 dan #24–#30 hanya mengubah gitlink, baseline, dan provenance yang diizinkan. Retry Git fetch serta dua GitHub Actions API lookup memiliki failure injection deterministik di root `verify` (PR #325/run #47324849148 dan PR #338/run #47379678257); promosi dua SHA baru pada child yang sama dan recovery ketika insiden provider alami terjadi masih menunggu bukti provider. |
| Version action yang diperbarui | **Selesai untuk lima repo pilot** | Workspace #6 dan child #2 pada Flutter, Playground, MCP, website sudah merge. Required PR checks, child main CI, final root Integration, dan Pages deployment lulus; repo lain belum diaudit. |
| Auto-merge sync PR setelah gate | **Terbukti untuk 11 source paths** | Child-sync workflow mengaktifkan App auto-merge; PR #18–#21 dan #24–#30 diterima setelah required checks. Tidak ada bypass checks untuk App. |

- pertahankan sync workflow dan sync PR yang sudah ada;
- pastikan setiap registered submodule dapat masuk ke jalur sync yang sama;
  perluas validated child CI saat tersedia, dan gunakan jalur maintainer-review
  untuk child yang belum memiliki workflow CI;
- uji retry run dan dua revision berbeda yang berlomba untuk child yang sama
  pada provider GitHub Actions; replay duplicate dan stale sudah terbukti;
- tulis gitlink dan semua entry baseline terdampak dalam satu sync PR; jangan
  izinkan pembaruan pointer atau manifest terpisah pada branch accepted;
- pilih satu trigger Integration untuk sync PR dan cegah run ganda atas graph
  yang sama;
- tetapkan GitHub App, installation scope, endpoint permission, lifecycle
  token, serta branch-protection behavior untuk root sync sebelum memberi
  workflow write access;
- validasi bahwa PR hanya mengubah gitlink, baseline, dan provenance/evidence
  yang diizinkan;
- rekam provider run/PR sebagai evidence terpisah dari contract test lokal;
- pilot #21 dan PR #5 membuktikan Flutter → root sync PR → accepted root;
  pembaruan action kemudian membuktikan kembali alur untuk empat child melalui
  PR #7–#10; Integration #46285732547 dan Pages deployment #46286000234 lulus;
- run #262 menghasilkan warning penggunaan input `app-id` yang deprecated dan
  runtime Node.js 20 dari `actions/github-script@v7`. Workflow root dan empat
  child dispatcher kini memakai `actions/github-script@v8` (runtime Node.js 24).
  Migrasi input GitHub App token ke `client-id` pada workflow root kemudian
  terbukti pada Integration main [#46839486573](https://github.com/relgeo/workspace/actions/runs/46839486573):
  kedua langkah pembuat token menggunakan `client-id` dan warning lama `app-id`
  tidak muncul. Log yang sama memuat warning berbeda untuk perubahan respons
  endpoint workflow-dispatch pada API default `2022-11-28` yang berakhir pada
  10 Maret 2028 ([GitHub REST API versions](https://docs.github.com/en/rest/about-the-rest-api/api-versions)). PR [#254](https://github.com/relgeo/workspace/pull/254)
  mematok header `X-GitHub-Api-Version: 2026-03-10` dan mencatat ID/URL run
  Pages dari respons dispatch. Root Integration main [#46892996862](https://github.com/relgeo/workspace/actions/runs/46892996862)
  lulus seluruh job; dispatch job #143503912355 mengirim root
  `204a9648e0eff52dc92f33b9100aa18098ee3717` ke Pages run
  [#46893631825](https://github.com/relgeo/relgeo.github.io/actions/runs/46893631825),
  yang lulus build, provenance, artifact, deploy, dan public smoke.
  PR [#260](https://github.com/relgeo/workspace/pull/260) memindahkan audit
  scope App yang masih memakai header `2022-11-28` ke `2026-03-10` dan
  menambahkan assertion kontrak. Root Integration [#46896013550](https://github.com/relgeo/workspace/actions/runs/46896013550)
  lulus seluruh job termasuk audit scope; dispatch job #143515697176 mengirim
  root `a4e140034986400217fc86e2a1c679de1ce2a569` ke Pages
  [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133),
  yang juga lulus build, provenance, artifact, deploy, dan public smoke. Log
  dispatch dan audit scope tidak lagi menunjukkan warning versi API lama.
  Root #6 dan PR child
  #2 sudah merge. CI main empat child dan final root Integration berhasil;
  Flutter CI dan desktop release menyelaraskan `actions/checkout` v4 ke v7
  melalui Flutter #2;
- auto-merge hanya pada sync PR yang dibuat workflow setelah seluruh required
  root checks lulus; GitHub App token tidak memiliki bypass;
- `Allow auto-merge` workspace aktif dan terkonfirmasi setelah reload.
  Required-check ruleset memiliki bypass `Repository Admin`; guardrail
  force-push/delete terpisah tetap tanpa bypass;
- candidate `verify` sudah lulus pada PR #14 dan membuktikan build Playground,
  doc-site, provenance, serta Pages artifact;
- root `push` ke `main` memicu Pages setelah `verify` lulus pada exact graph.
  Post-merge #46298976767 mengirim dispatch dalam 7 detik; Pages #46299252850
  membuktikan build/deploy/smoke pada root dan Playground revision yang tepat;
- sync workflow mengaktifkan auto-merge pada event Playground baru; PR #15 dan
  #17 membuktikan mutation GraphQL, required checks, dan merge oleh GitHub.
  Duplicate no-op dan stale rejection terbukti pada provider. Kontrak retry
  deterministik untuk Git fetch dan lookup GitHub Actions API kini diuji melalui
  PR #325/#338 dan dijalankan oleh root `verify` melalui PR #344. Gangguan
  transient alami provider belum terjadi; perlombaan dua SHA baru yang
  bersamaan masih menunggu perubahan nyata.

**Exit:** satu event/revision menghasilkan satu PR dengan perubahan terbatas;
event yang sama tidak menggandakan side effect; event stale/failed ditolak;
provider run membuktikan path dari child run sampai sync PR. Tidak ada
accepted root revision yang memiliki child gitlink berbeda dari entry
manifest-nya; candidate drift diperbaiki pada sync PR itu, bukan menjadi
failure downstream.

### Phase 3 — Selesaikan graph root gates dan agregasi

| Pekerjaan | Status | Bukti / sisa pekerjaan |
| --- | --- | --- |
| Root integration, public, Flutter conformance/build | **Provider-terbukti; summary lintas-stage v2 sudah tersedia** | Root Integration [#46777720239](https://github.com/relgeo/workspace/actions/runs/46777720239) lulus `verify`, `public`, Flutter conformance, dan job platform pada accepted root `d819f1288419e3b8a09e1c5442d546ae7cf1e528`; Pages deployment [#46778615194](https://github.com/relgeo/relgeo.github.io/actions/runs/46778615194) untuk root yang sama sukses beserta public smoke. Run probe [#46781111856](https://github.com/relgeo/workspace/actions/runs/46781111856) membuktikan `public` tetap lulus 53/53 dan report terunggah ketika `verify` gagal terkontrol. Implementasi summary v2 merge lewat PR #291 dan provider-tested pada #47069365155; artifact #15701597883 menghubungkan accepted root, public-registry artifact, Pages, dan release 0.5.3 (`different_revision`). Gap yang tersisa adalah causal fan-out, retry/fallback, dan klasifikasi unavailable universal. |
| Semua job menggunakan graph/revision yang sama | **Sebagian** | Baseline exact dipakai pilot; status tuple dan konsistensi seluruh job/child belum menjadi satu kontrak summary. |
| Transitive impact closure dan alasan fan-out per edge | **Sebagian; report dan summary provider-tested** | Integration menghasilkan `repository-impact-report.json` dan menyertakannya dalam artifact; #46359553216 memetakan node `workspace`, sepuluh consumer, actions, dan graph edge dengan checker 287/287 lulus. PR #105 memisahkan path otomasi/rencana/evidence dari graph produk. Pada Root Integration penuh [#46517936242](https://github.com/relgeo/workspace/actions/runs/46517936242), artifact menunjukkan `.github/workflows/integration.yml` dan file rencana sebagai `metadataPaths`, sedangkan perubahan report script tetap mengidentifikasi `workspace`, sepuluh consumer terdampak, dan actions graf. Evidence masuk lewat PR #107. Pages deploy [#46518507802](https://github.com/relgeo/relgeo.github.io/actions/runs/46518507802) dengan public smoke lulus dan dicatat lewat PR #106. Ringkasan run menyebut bahwa graph actions adalah rencana, bukan bukti stage downstream; workflow belum menjalankan downstream consumer refresh/PR langsung dari report. |
| Stage status `not_applicable` / unavailable / fail / pass | **Sebagian; root→Pages dinormalisasi pada laporan turunan** | Evidence Integration menyimpan conclusion per job. Generator mengubah skip yang memang tidak berlaku menjadi `not_applicable` dan menggabungkan hasil root dengan Pages lewat exact accepted root. Artifact provider-tested pada [Integration #46835427449](https://github.com/relgeo/workspace/actions/runs/46835427449), yang mengikat Root #46790437561 dan Pages #46791101271 ke accepted root yang sama. Belum ada klasifikasi universal untuk kegagalan/unavailable, consumer PR, release, dan capability. |
| Public gate tetap mengumpulkan hasil bila `verify` gagal | **Provider-terbukti dengan failure injection** | Run [#46781111856](https://github.com/relgeo/workspace/actions/runs/46781111856) sengaja menggagalkan satu step `verify`; job `public` tetap berjalan, lulus 53/53, menjalankan join evidence, dan mengunggah report. Kegagalan `verify` adalah injeksi pada branch sementara yang kemudian dihapus; run tidak digabung dan tidak dianggap baseline sukses. |
| Candidate Playground + doc-site sebelum menerima root gitlink | **Terbukti pada PR #14, #15, dan #17** | `verify` membangun Playground + doc-site dari graph kandidat dan provenance/artifact lulus pada #46298362256, #46301165407, dan #46305148319. |
| Auto-merge sync PR setelah seluruh required checks | **Terbukti pada event child Playground** | Workflow child-sync mengaktifkan GraphQL auto-merge pada PR #15 dan #17; enam checks lulus dan GitHub merge otomatis. Tidak ada bypass required checks untuk App. |
| Accepted root → Pages refresh dan deployment | **Terbukti pada accepted root terbaru** | Root Integration [#46790437561](https://github.com/relgeo/workspace/actions/runs/46790437561) lulus pada `a4b228c9ec9d081b2f1f061204ae0e58d882ee36`; Pages deployment [#46791101271](https://github.com/relgeo/relgeo.github.io/actions/runs/46791101271) mencatat accepted root exact yang sama, membangun provenance/artifact, deploy, dan lulus public smoke. Pembaruan dispatch API PR #254 diverifikasi pada root `204a9648e0eff52dc92f33b9100aa18098ee3717`: Root Integration #46892996862 dan Pages [#46893631825](https://github.com/relgeo/relgeo.github.io/actions/runs/46893631825) sukses. Pembaruan audit scope App PR #260 juga lulus pada Root Integration #46896013550 dan Pages [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133). |
| Versi GitHub REST API untuk Pages dispatch dan audit scope App | **Selesai dan provider-terbukti** | PR [#254](https://github.com/relgeo/workspace/pull/254) memakai `2026-03-10` untuk Pages dispatch, mengembalikan serta mencatat run ID/URL; Root Integration #46892996862 dan Pages [#46893631825](https://github.com/relgeo/relgeo.github.io/actions/runs/46893631825) sukses pada root `204a9648e0eff52dc92f33b9100aa18098ee3717`. PR [#260](https://github.com/relgeo/workspace/pull/260) memigrasikan checker scope App dan mengunci versi pada kontrak test; Root Integration [#46896013550](https://github.com/relgeo/workspace/actions/runs/46896013550) lulus termasuk audit scope, lalu job dispatch #143515697176 mencatat Pages [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133) untuk root `a4e140034986400217fc86e2a1c679de1ce2a569`. Pages kedua run lulus build, provenance, artifact, deploy, dan public smoke; log yang diperiksa tidak menunjukkan warning versi API lama. |
| Pages/Flutter memilih child revision dari accepted root, tanpa SHA literal | **Terverifikasi pada graph terakhir; kombinasi lain masih parsial** | Pages #46356974499 membangun website `7a147c…`, Playground `8a50d2…`, spec `ad96e32…` dari root `d34c975`; Integration #46356636638 menguji Flutter pada root yang sama. Belum semua trigger/perubahan child dicakup provider. |
| Downstream lockfile PRs dan refresh consumer | **Selesai untuk release 0.5.2; cakupan umum masih parsial** | Preview [#46368967651](https://github.com/relgeo/workspace/actions/runs/46368967651) dan fan-out [#46377086889](https://github.com/relgeo/workspace/actions/runs/46377086889) menghasilkan target Playground dan doc-site. [Playground PR #5](https://github.com/relgeo/playground/pull/5) dan [doc-site PR #3](https://github.com/relgeo/relgeo.github.io/pull/3) lulus CI dan tergabung; root sync PR #32/#33 juga lulus checks. [Pages #46379482289](https://github.com/relgeo/relgeo.github.io/actions/runs/46379482289) lulus build, deployment, dan public smoke. Enam consumer tanpa lockfile tetap dilewati oleh desain. |
| Target permission, summary, tautan artifact per stage | **Sebagian; summary root/public/Pages/release dan tautan artifact provider-terbukti** | Integration mengunggah artifact per-run 90 hari; [artifact kanonis #46835427449](https://github.com/relgeo/workspace/actions/runs/46835427449/artifacts/15581447706) merujuk run Root #46790437561 dan Pages #46791101271 yang terikat ke root exact yang sama. PR #291 dan artifact summary [#15701597883](https://github.com/relgeo/workspace/actions/runs/47069365155/artifacts/15701597883) menambahkan stage public-registry dengan digest/link, Pages exact-root, serta release record dengan consumer PR dan root-sync PR. Audit permission target lintas seluruh fan-out belum digabung; report public terperinci tetap artifact terpisah. |

- pertahankan integration gate, local/public gate, serta Flutter Linux/macOS/
  Windows yang sudah ada;
- pastikan semua job checkout graph PR yang sama dan report exact revision;
- tentukan downstream consumer dari graph dependency untuk setiap perubahan,
  bukan hanya repository yang memicu CI;
- hitung transitive impact closure dari graph dependency yang diterima dan
  jalankan refresh/gate minimum untuk seluruh consumer terdampak;
- gunakan graph registry tervalidasi sebagai input closure dan hasilkan report
  explainable: edge mana yang menyebabkan setiap consumer/gate masuk fan-out;
  edge unknown menghentikan klaim closure lengkap;
- public-registry gate berjalan sejajar dengan local `verify` melalui dependency
  `scope` bersama; simpan report publik meski local gate gagal, dan biarkan
  status keseluruhan Integration tetap gagal bila salah satu required gate gagal.
  Provider run #46683361756 membuktikan kedua job lulus bersama; failure-isolation
  kini juga terbukti lewat probe #46781111856: `verify` gagal terkontrol, public
  lulus 53/53, dan report diunggah. Probe tidak digabung ke `main`;
- catat `not_applicable`, `environment_unavailable`, `deferred`, `fail`, dan
  `pass` secara eksplisit per stage;
- hubungkan Pages pin/provenance dan deployment smoke ke graph root yang
  dinyatakan, tanpa mengklaim pin yang berbeda sebagai evidence graph PR;
- setelah root baseline PR diterima, kirim Pages refresh event yang membawa
  exact root SHA; Pages membaca revision Playground/spec dari baseline itu,
  membangun Playground artifact, deploy, lalu mencatat public smoke untuk URL
  hasil deployment;
- hapus pemeliharaan manual SHA child dari `pages.yml`, `flutter-ci.yml`, dan
  `desktop-release.yml`; semuanya me-resolve exact revisions dari accepted
  root baseline yang dipilih, termasuk MCP pada kedua workflow Flutter;
- provision GitHub App hanya pada target yang perlu menerima refresh/deployment
  event; pastikan run context hanya dapat membuat PR terpisah dan tidak bypass
  protected branch atau required checks;
- hasilkan satu summary dengan link ke artifact tiap stage.

**Exit:** gate yang dideklarasikan memiliki status; evidence yang digabung
menyebut graph, root revision, baseline, child revisions, dan scope yang sama;
gagalnya satu stage independen tidak menghapus bukti stage lain. Perubahan
Playground yang lolos validasi dan diterima pada root baseline memicu Pages
build/deployment untuk exact revision tersebut; status child CI atau root PR
yang belum diterima tidak boleh mengklaim bahwa tampilan publik sudah berubah.
Perubahan lain juga menghasilkan fan-out berdasarkan transitive impact closure,
termasuk lockfile consumer, Flutter/MCP, spec snapshot, serta package/fixture
conformance yang relevan.

### Phase 4 — Evidence ledger dan retention

| Pekerjaan | Status | Bukti / sisa pekerjaan |
| --- | --- | --- |
| Report dan CI artifact | **Provider metadata audit terverifikasi pada main** | PR [#382](https://github.com/relgeo/workspace/pull/382) menambahkan report v2 dan pemeriksaan metadata API Actions hanya pada push main; report PR tetap offline. Root Integration [#47436147328](https://github.com/relgeo/workspace/actions/runs/47436147328) lulus seluruh job dan mengunggah report [#15895867794](https://github.com/relgeo/workspace/actions/runs/47436147328/artifacts/15895867794), digest sha256:656992027d5c802f0335b6cb773a1ce423137e207da0a3ea17a9eb6e170c02b9, expiry 2027-03-04T22:13:32Z. Report mengaudit 201 record dan 375 referensi: 349 terdaftar aktif, 26 github-pages dari Pages tidak ditemukan sebelum expiry ledger, 0 listed expired, 0 digest/expiry mismatch, 50 record tanpa artifact. Kedua repository berhasil dikueri. Temuan ini hanya metadata daftar provider; unduhan bytes dan penyebab ketiadaan belum diketahui. PR [#383](https://github.com/relgeo/workspace/pull/383) membuat token audit fail-open dan semua check lulus sebelum merge.
| Storage/retention ledger durable | **Implementasi awal** | Ledger JSON dan schema ada di `docs/evidence/ledger/`; root Integration menjalankan checker. Root dan Pages retention 90 hari sudah diterapkan serta dibuktikan melalui metadata provider. |
| Proof ID, digest, correlation, supersedes, replay | **Validator struktural supersession provider-terverifikasi; lifecycle/replay masih terbuka** | Checker menghitung proof ID deterministik, menolak ID duplikat, referensi supersedes yatim, self-link, dan siklus; root CI juga menolak edit/delete record JSON lama. Tes ini berjalan sebagai bagian `evidence:ledger:check`. PR [#424](https://github.com/relgeo/workspace/pull/424) dan PR verify run [#47477558505](https://github.com/relgeo/workspace/actions/runs/47477558505) lulus seluruh required checks; Root Integration pada main [#47478176059](https://github.com/relgeo/workspace/actions/runs/47478176059) dan evidence intake PR [#427](https://github.com/relgeo/workspace/pull/427) juga lulus/tergabung. Bukti historis mencakup root PR #40, Pages PR #50/#51, Playground PR #56, spec PR #60, dan release PR #111. Release run [#46522335228](https://github.com/relgeo/workspace/actions/runs/46522335228) memvalidasi record 0.5.2 dan versi npm; intake [#46522398071](https://github.com/relgeo/workspace/actions/runs/46522398071) menulis evidence yang lolos root verify. Report provider v2 pada Root Integration [#47436147328](https://github.com/relgeo/workspace/actions/runs/47436147328) mencakup 201 record/375 artifact refs dan mengamati 26 metadata Pages github-pages yang tidak terdaftar sebelum declared expiry. PR #382 dan fail-open PR #383 lulus full CI; observasi tidak menguji byte download maupun menjelaskan ketiadaan. Replay clean yang merekonstruksi graph bukti lintas-stage dan aturan validitas transisi supersession masih belum ada.
| Record sensitif/credential di luar artifact publik | **Deteksi pola credential umum dan regresinya provider-terverifikasi; audit redaksi menyeluruh tetap terbuka** | Checker ledger menolak private key, token GitHub/npm/Slack/GitLab, AWS key ID, Google API key, bearer token, secret query parameter, dan credential URL userinfo. PR [#567](https://github.com/relgeo/workspace/pull/567) menjalankan tes positif/negatif pada `verify`; Integration PR penuh dan Integration main [#48018996700](https://github.com/relgeo/workspace/actions/runs/48018996700) lulus. Scanner pola tidak dapat mengenali seluruh format token atau data pribadi yang tidak berbentuk credential. |

- lengkapi storage/retention di [Decision 10](../decisions/10-evidence-ledger.md)
  dengan pemeriksaan ketersediaan provider berkala bila API/permission tersedia;
  expiry report berbasis metadata sudah ada, tetapi tidak mendeteksi
  penghapusan dini;
- lengkapi proof ID, artifact content digest, correlation ID, `supersedes`,
  owner, scope, dan freshness rules dari kontrak yang ditetapkan;
- perluas ingestion untuk menghubungkan child run, sync PR, root run, Pages
  deployment/public smoke, release record, dan limitation;
- tolak duplicate proof ID, digest mismatch, revision yatim, serta klaim
  current yang tidak cocok;
- pertahankan data sensitif dan credential di luar ledger/artifact publik.

**Exit:** clean replay dapat merekonstruksi evidence graph; record lama tetap
ada dan record baru hanya menggantikannya melalui supersession yang tervalidasi.

### Phase 5 — Capability-map proposal

| Pekerjaan | Status | Bukti / sisa pekerjaan |
| --- | --- | --- |
| Catalog, audit, reconciliation, matrix, backlog, closure | **Sebagian tersedia** | Tooling status/capability ada dan digunakan untuk rekonsiliasi. |
| Binding evidence → capability/acceptance criterion/owner | **MVP tersedia untuk `ORCH-EVID-004`** | Registry [`evidence-bindings.json`](../capability-map/cross-repository/evidence-bindings.json) menetapkan selector Pages, owner, acceptance criterion, dan kebijakan memilih record valid terbaru. |
| Proposal deterministik tanpa mutasi status | **MVP tersedia** | [`generate-capability-evidence-proposal.mjs`](../../scripts/generate-capability-evidence-proposal.mjs) menghasilkan [`cross-repository-evidence-proposal.json`](../capability-map/proposals/cross-repository-evidence-proposal.json); command `capability:evidence:proposal:check` memeriksa reproduksibilitas. Proposal provider-terbaru pada PR #185 memilih Pages record #46745724259 dari ledger yang tervalidasi; `currentStatusChange` tetap `none`. |
| Review PR otomatis | **Workflow provider-terbukti membuka, memperbarui, dan auto-merge proposal evidence-only** | Pages run #46713868976 → PR evidence #168 → proposal PR #169; Pages #46719620990 melalui PR #172 dan Pages #46728799214 melalui PR #179 memperbarui PR stabil yang sama. Setelah owner merge PR #169 sebagai baseline, Pages #46745724259 melalui PR #184 menghasilkan proposal PR #185. Proposal run #46746241250 mengklasifikasikan sumber `ledger-only`, mengaktifkan auto-merge, dan Integration `verify` #46746306688 lulus; App lalu menggabungkan PR #185. PR itu hanya mengubah proposal JSON dan mempertahankan `currentStatusChange: none`. |
| Validasi status/freshness/closure lengkap | **Belum** | Status matrix, expiry, stale accepted graph, transitive closure, dan promosi tetap memerlukan validator/review tambahan. |
| Scope validasi PR proposal | **Planning-only; verify proposal ikut menjadi gate** | Proposal JSON/binding menjalankan pemeriksaan reproduksibilitas pada `verify`; perubahan panduan saja tetap `planning` dan tidak menjalankan generator proposal. Proposal PR #169 lulus pada #46729470707; Flutter, public, dan Pages refresh dilewati untuk scope itu. |

- petakan evidence ledger ke capability ID dan acceptance criterion yang
  memiliki owner;
- hasilkan diff proposal pada branch/PR untuk review, bukan mutasi status
  langsung;
- validasi duplicate proof, stale revision, missing owner, status scope, dan
  unsupported promotion;
- jangan menurunkan angka summary atau menyembunyikan residual gap tanpa
  disposition yang diterima maintainer.
- perluas binding hanya dengan acceptance criterion, owner, selector revision,
  dan claim limit yang eksplisit; default tetap evidence-only.

**Exit:** proposal dapat direproduksi dari ledger dan tidak mempromosikan status
di luar criterion, scope, atau revision evidence-nya.

### Phase 6 — Integrasi SuClos (opsional, tidak memblokir RelGeo)

| Pekerjaan | Status | Bukti / sisa pekerjaan |
| --- | --- | --- |
| SuClos digunakan untuk orkestrasi agent | **Sudah digunakan dalam pengembangan** | Maintainer menggunakan SuClos untuk mengelola goal/task RelGeo; ini tidak mengubah syarat eksekusi CI/repository. |
| Evidence RelGeo ditautkan otomatis ke SuClos | **Belum; opsional** | Bisa menambahkan korelasi goal/task ke PR, provider run, artifact, dan deployment jika alur native SuClos mendukung dan manfaatnya jelas. |
| Kelanjutan RelGeo tanpa SuClos | **Wajib dipertahankan** | Repo, GitHub Actions, PR, evidence, dan fallback manual tetap menjadi jalur yang dapat digunakan sendiri. |

Fase ini tidak memiliki exit gate untuk Phase 0–5 atau Phase 7. Jika konektor
ditambahkan, ia hanya boleh membantu navigasi/evaluasi evidence dan tidak boleh
menjadi single point of failure bagi workflow RelGeo.

### Phase 7 — Release/deployment readiness

| Pekerjaan | Status | Bukti / sisa pekerjaan |
| --- | --- | --- |
| Release preflight, tarball audit, registry verification, Pages build/smoke | **Sebagian besar sudah ada** | Source dan workflow tersedia; Pages deployment #46286000234 memberi bukti pada baseline empat child. |
| Root/package/deployment freshness dan provenance bersama | **Sebagian** | Exact root→Pages deployment #46416703071 dan ingestion record untuk root `3e9ed65`, site, Playground, spec, deployment URL, public smoke, serta artifact digest sudah terbukti; deployment lanjutan #46417754616 juga tercatat lewat PR #51. Rekonsiliasi freshness untuk seluruh package/consumer dan lifecycle artifact masih belum ada. |
| Package impact ke consumer dan lockfile PR | **Coordinator provider aktif; retry registry terjadwal diimplementasikan; intake perubahan release record menunggu bukti provider berikutnya** | `.github/workflows/refresh-published-consumer-lockfiles.yml` menghasilkan plan dari graph saat release record berubah, memeriksa registry, lalu membuka PR Playground/doc-site; auto-merge diminta setelah workflow PR target selesai tanpa kegagalan. Workflow kini mengulang pemeriksaan release `planned` tiap 15 menit, memilih planned terbaru, dan tetap idempoten; setelah tidak ada planned release, cron menjadi no-op. GitHub tetap menegakkan required checks/review repo itu. Workflow `.github/workflows/ingest-release-consumer-refresh-evidence.yml` dapat mengubah status consumer dan `downstreamRefresh` dari bukti root run yang sama; implementasinya merged melalui PR #489 dan menunggu stimulus release `planned` berikutnya untuk bukti provider. Preview provider menetapkan dua target; run fan-out setelah record completed dibuktikan dalam release record 0.5.2. |
| Playground/spec/MCP propagation ke seluruh consumer | **Sebagian** | Pages baseline dan Flutter/MCP resolver tersedia di source; seluruh jalur provider belum terbukti. |
| npm publish/OIDC/protected environment | **Publish manual; OIDC belum** | Sesuai batas keputusan; evaluasi OIDC menunggu prasyarat release yang telah ditetapkan. |
| Rekonsiliasi deploy consumer setelah merge | **Belum menyeluruh** | Perlu status PR/check/deploy per repo dan bukti public smoke yang terikat ke accepted graph. |

- gunakan release preflight, tarball audit, registry verification, Pages
  provenance, dan public smoke yang sudah ada;
- tutup gap freshness dan satukan revision/evidence antar root, package, dan
  deployment artifact;
- gunakan root commit baseline yang diterima untuk memilih child revisions;
  workflow tidak boleh membaca floating branch atau hardcoded child SHA;
- petakan package release ke seluruh consumer; refresh lockfile consumer yang
  memakai package tersebut, lalu jalankan frozen install, build, dan artifact
  check di repository consumer;
- implementasikan consumer refresh coordinator memakai installation token
  GitHub App berumur pendek yang dibatasi pada satu target repo per operasi;
  buat branch dan PR di setiap consumer, jangan commit/push ke branch protected;
- pastikan setiap PR consumer membawa root baseline SHA, accepted package
  version/revision tuple, evidence link, idempotency key, dan daftar gate yang
  diwajibkan; jalankan CI milik consumer dan tunggu hasil required checks;
- pertahankan merge pada owner/branch protection consumer; setelah merge,
  observasi deploy consumer dan kaitkan artifact/public smoke dengan PR dan
  accepted graph. Jika izin gagal, keluarkan action report dan biarkan jalur
  manual menggunakan kontrak evidence yang sama;
- sediakan rekonsiliasi berkala/event-driven bagi PR downstream: update bila
  accepted graph berubah sebelum merge, tandai stale bila sudah tidak mewakili
  graph terbaru, dan jangan merge PR stale otomatis;
- untuk Playground, gunakan exact revision yang sudah diterima di root baseline
  sebagai input Pages, bangun ulang `dist/playground`, deploy setelah checks,
  dan catat smoke test URL publik;
- untuk `spec`, propagasikan revision yang diterima ke snapshot Flutter dan
  input website docs, lalu jalankan snapshot/conformance/site gates;
- untuk MCP, pastikan Flutter standalone CI memakai MCP revision yang sama
  dengan root baseline sebelum menjalankan path-dependency gate;
- npm publish tetap manual dengan 2FA/passkey; evaluasi OIDC/protected
  environment hanya setelah prasyarat policy dan dua siklus release manual
  yang telah disetujui terpenuhi;
- pastikan partial publish memakai forward-fix dan tidak mengulang versi.

**Exit:** candidate nyata dapat diaudit end-to-end; automation menolak no-op
version, versi yang sudah terbit, dan klaim deploy yang tidak memiliki public
verification. Publish tetap berhenti pada human boundary sampai keputusan baru
disetujui.

## 9. Failure handling dan guardrail

Tabel berikut adalah perilaku target. Implementasi yang sudah ada dan skenario
yang belum diuji dicatat per fase di §8; keberadaan aturan di tabel tidak
berarti semua jalur sudah menegakkannya.

| Kondisi | Respons automation | Klaim yang dilarang |
| --- | --- | --- |
| Child CI gagal pada assertion | Tandai source/child failure, hentikan sync promotion | “Root integration gagal” tanpa menjalankan root gate |
| Registry/DNS/SDK/host unavailable | Tandai environment boundary, simpan remediation, lanjutkan graph independen | “Source rusak” atau “gate lulus” |
| SHA/gitlink mismatch pada candidate | Perbarui gitlink dan entry manifest bersama melalui sync PR; tahan merge sampai seluruh 12 child cocok | Membiarkan candidate mismatch masuk ke accepted baseline lalu baru gagal pada downstream gate |
| Artifact hilang/digest mismatch | Fail closed pada evidence | Menggunakan log ringkas sebagai artifact tepercaya |
| Event duplikat/stale | Deduplicate atau reject dengan alasan | Membuat PR, task, atau decision baru tanpa perubahan |
| Downstream App permission/API tidak tersedia | Tandai `blocked_on_permission` atau `manual_action`; beri repository, permission/endpoint, owner, dan langkah PR yang belum dilakukan | Menulis langsung ke branch protected, memakai token lain secara diam-diam, atau mengklaim consumer sudah diperbarui |
| Consumer PR terbuka, gagal, ditolak, atau stale | Lacak per target; refresh/update atau tandai stale; tunggu owner/review dan required checks | Menganggap root merge sama dengan consumer merge, deploy, atau public freshness |
| Partial publish | Hentikan urutan, catat package yang sudah terbit, buat forward-fix | Mengulang versi yang sama atau rollback destruktif |
| Host OS tidak tersedia | Tandai deferred/environment-unavailable per host | Mengklaim runtime smoke semua OS dari satu Mac |
| SuClos tidak tersedia | Lanjutkan pekerjaan lewat repository, GitHub Actions, PR, dan fallback manual; simpan task/evidence di jalur yang tersedia | Menahan CI, merge yang memenuhi policy, deployment, atau pekerjaan RelGeo |
| SuClos executor timeout saat digunakan | Simpan attempt dan fingerprint, hentikan retry setelah budget | Retry tanpa batas atau meminta approval berulang |

## 10. Security dan governance

Ini adalah persyaratan keamanan rollout. Bukti konfigurasi aktual masih dibatasi
pada pilot App; audit per repository tercatat pada Phase 2 dan butir 7/11 §13.

- Gunakan GitHub App atau token dengan least privilege; hindari token jangka
  panjang di repository.
- Untuk operasi lintas repository, utamakan GitHub App installation token
  berumur pendek dengan repository allowlist dan permission minimum per
  operasi; jangan gunakan PAT organisasi sebagai fallback tersembunyi.
- Workflow child tidak boleh memiliki hak tulis ke `main` root kecuali melalui
  jalur sync yang dibatasi.
- Workflow coordinator boleh membuat branch dan PR hanya pada target yang
  terdaftar; branch protection, required checks, CODEOWNERS, dan review milik
  tiap consumer tetap berlaku. Token tidak boleh melewati aturan tersebut.
- Verifikasi actor, repository, workflow, branch, SHA, artifact digest, dan
  permission sebelum menerima event.
- Semua script menerima input melalui environment/argument yang tervalidasi;
  jangan menjalankan shell fragment dari payload event.
- Redact token, URL OTP, personal data, dan log credential dari artifact.
- Simpan audit trail untuk siapa/apa yang membuat PR, menerima exception,
  mempromosikan capability, atau mengesahkan release.
- Required checks harus mengikat ke workflow file pada revision yang diuji,
  bukan hanya nama check yang dapat dipalsukan.

## 11. Observability dan metrik

Dashboard dan metrik di bawah adalah target observability; dashboard lintas
workflow belum dihitung selesai selama ledger dan consumer coordinator belum
ada.

Dashboard atau report periodik sebaiknya memuat:

- waktu dari child CI sukses sampai sync PR dibuat;
- jumlah event duplicate, stale, rejected, dan accepted;
- jumlah downstream refresh per accepted root SHA, waktu sampai PR, status
  permission/API, waktu sampai review/merge/deploy, dan consumer yang tertinggal;
- waktu PR sampai root gate selesai;
- pass/fail/unavailable per gate dan per execution boundary;
- jumlah capability proposal yang diterima, ditolak, atau menunggu evidence;
- retry count dan blocker fingerprint; metrik SuClos hanya bila tautan evidence
  otomatis digunakan;
- jumlah release candidate nyata, partial publish, dan registry verification;
- freshness evidence per repository dan per capability surface.

Metrik tidak boleh menggantikan evidence. Angka “workflow hijau” tanpa
revision/provenance yang cocok tidak dianggap sebagai health signal yang valid.

## 12. Acceptance criteria rencana

| Kriteria | Status saat ini | Bukti / pekerjaan tersisa |
| --- | --- | --- |
| Rekonsiliasi root HEAD, 12 gitlink/checkout, dan baseline | **Sebagian; accepted graph provider-terverifikasi, rekonsiliasi penuh root terbaru belum diulang** | Root accepted `a4e140034986400217fc86e2a1c679de1ce2a569` lulus full Integration [#46896013550](https://github.com/relgeo/workspace/actions/runs/46896013550) dan Pages [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133) pada graph exact. Audit baca-saja GitHub API 2026-12-05 pada root `9a88d23885ee90143dca4da94c039755e0751323` mencocokkan 12/12 SHA child `main` dengan gitlink; tidak ada child drift pada snapshot tersebut. Report lokal historis [`cross-repository-cross-surface-reconciliation-2026-12-01-current.json`](../evidence/cross-repository-cross-surface-reconciliation-2026-12-01-current.json) mencatat 24/24 checks; strict baseline 87/87 dan baseline sync 101/101 berlaku pada snapshot tersebut, bukan fresh-clone validation untuk main saat ini. |
| Sync root exact SHA, perubahan terbatas, idempotent | **Sebagian; replay duplikat, stale ordering dua SHA berbeda, retry Git fetch/API teruji dengan failure injection** | Exact SHA, perubahan terbatas, duplicate no-op, dan stale rejection terbukti. `child-ci:contract:test` kini bagian dari root `verify` (PR #212, run #46786642263), memastikan active sync tidak dibatalkan dan stale-event guard tetap ada. Replay provider #46845474456 serta dua replay identik bersamaan [#46850374847](https://github.com/relgeo/workspace/actions/runs/46850374847)/[#46850381524](https://github.com/relgeo/workspace/actions/runs/46850381524) sukses tanpa PR duplikat atau pembatalan. Uji dua SHA berbeda [#46851327237](https://github.com/relgeo/workspace/actions/runs/46851327237)/[#46851336073](https://github.com/relgeo/workspace/actions/runs/46851336073) menolak event lama dan menerima event baru sebagai no-op. Git fetch transient teruji pada PR #325/run #47324849148; GitHub Actions API `getWorkflowRun`/`listWorkflowRuns` teruji pada PR #338/run #47379678257 untuk 503 dan koneksi reset, error 403/404 fail-closed, serta exhaustion dua percobaan. Perlombaan dua SHA baru yang sama-sama memerlukan root promotion dan recovery pada insiden alami masih belum diuji. |
| Root gate pada clean checkout dengan stage status eksplisit | **Sebagian; summary lintas-stage v2 provider-terbukti** | Root Integration [#46896013550](https://github.com/relgeo/workspace/actions/runs/46896013550) dan Pages deployment [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133) terikat ke root exact `a4e140034986400217fc86e2a1c679de1ce2a569`. Stage summary lama [artifact #15639806121](https://github.com/relgeo/workspace/actions/runs/46939149192/artifacts/15639806121) menghubungkan pasangan itu. PR #291 merge dan CI #47069365155 menghasilkan [artifact #15701597883](https://github.com/relgeo/workspace/actions/runs/47069365155/artifacts/15701597883) dengan root/public-registry/Pages/latest-release stage; artifact membedakan release 0.5.3 dari selected root sebagai `different_revision`, bukan mengklaim release sebagai bukti root terbaru. Failure-isolation public saat verify gagal tetap terbukti pada #46781111856. |
| Kelas evidence local/canonical/public/unavailable/deferred/superseded | **Sebagian; ledger dan freshness evidence tersedia, replay lifecycle masih terbuka** | Evidence ledger, proposal freshness, dan klasifikasi `current`, `historical`, `unaccepted-root`, serta `unverifiable` sudah tersedia dan diuji provider melalui PR #405/run [#47445460781](https://github.com/relgeo/workspace/actions/runs/47445460781). Root `verify` pada main terbaru juga lulus pemeriksaan ledger (221 record) dan proposal deterministik; run #47450193446 dilewati oleh intake karena commit accepted tersebut sudah memuat ledger. Satu replay artifact ringkasan lintas-stage sudah cocok; replay tipe evidence/keadaan lain, supersession lintas-stage, dan pemeriksaan ulang setelah masa retensi tetap belum tersedia. |
| Integration/public/Pages/Flutter evidence tetap terpisah | **Sebagian; summary root/public/Pages/release provider-terbukti** | Root Integration [#46896013550](https://github.com/relgeo/workspace/actions/runs/46896013550) dan Pages [#46896968133](https://github.com/relgeo/relgeo.github.io/actions/runs/46896968133) terikat pada accepted root exact yang sama. Summary v2 PR #291 provider-tested pada #47069365155; [artifact #15701597883](https://github.com/relgeo/workspace/actions/runs/47069365155/artifacts/15701597883) menunjukkan stage Root Integration, public-registry, Pages exact-root, dan release 0.5.3 secara terpisah, termasuk revision relation. Probe [#46781111856](https://github.com/relgeo/workspace/actions/runs/46781111856) membuktikan public tetap terkumpul saat verify gagal. Flutter external runtime dan capability promotion tetap di luar cakupan summary; ledger dan artifact per-stage tetap sumber bukti. |
| Perubahan package/spec/MCP/Playground mencapai semua consumer | **Sebagian** | Playground dan doc-site menerima versi npm 0.5.2 melalui lockfile PR otomatis. Scene-scale memicu relay provider alami `spec`→Flutter→root, tetapi berakhir no-op karena graph sudah berisi revision yang sama. Secara terpisah, perubahan workflow doc-site membuktikan child CI→root sync PR #357/#359→Root Integration #47405055210→Pages deployment/public smoke #47405596073 pada accepted root exact. Fan-out MCP dan seluruh kombinasi capability/perubahan produk yang mengubah pointer masih perlu diuji end-to-end. |
| Impact closure dari graph tervalidasi dan explainable | **Sebagian** | Checker menghitung closure transitif; Integration #46359553216 mengunggah report berbasis path perubahan yang mencatat changed nodes, consumer, actions, dan edge penyebabnya, dengan 287/287 checks lulus. Release 0.5.2 membuktikan closure graph memetakan target lockfile consumer Playground dan doc-site. |
| PR downstream dengan provenance dan gate consumer | **Selesai untuk release 0.5.2** | Coordinator #46377086889 membuat [Playground PR #5](https://github.com/relgeo/playground/pull/5) dan [doc-site PR #3](https://github.com/relgeo/relgeo.github.io/pull/3); CI keduanya lulus dan PR tergabung. Root gitlink tersinkron lewat [PR #33](https://github.com/relgeo/workspace/pull/33) dan [PR #32](https://github.com/relgeo/workspace/pull/32). [Pages #46379482289](https://github.com/relgeo/relgeo.github.io/actions/runs/46379482289) memakai root `4554246` dan build, deploy, serta smoke test publik lulus. |
| Pages/Flutter memilih exact revision dari accepted graph | **Sebagian; guard accepted-root Pages dan deployment provider-terbukti, Flutter tetap parsial** | PR doc-site [#8](https://github.com/relgeo/relgeo.github.io/pull/8)/[#9](https://github.com/relgeo/relgeo.github.io/pull/9) membuat workflow checkout seluruh history workspace dan menolak root yang bukan ancestor `main`, lalu tetap memeriksa gitlink/baseline. Kandidat Pages PR #9 lulus build penuh pada run [#47404205762](https://github.com/relgeo/relgeo.github.io/actions/runs/47404205762). PR doc-site [#10](https://github.com/relgeo/relgeo.github.io/pull/10) menambahkan regression test terisolasi: accepted ancestor diterima dan revision unmerged ditolak; test dan kandidat build penuh lulus pada [run #47407327534](https://github.com/relgeo/relgeo.github.io/actions/runs/47407327534). PR #10 merge menjadi website revision `f5c6535292597045cde43eea872c3fc45b5e1ef0`; child CI [#47407532588](https://github.com/relgeo/relgeo.github.io/actions/runs/47407532588) lulus. Root sync PR [#369](https://github.com/relgeo/workspace/pull/369) kemudian lulus `verify` pada [#47407865347](https://github.com/relgeo/workspace/actions/runs/47407865347) dan tergabung ke root `ecce091`. Root Integration pascamerge [#47408367833](https://github.com/relgeo/workspace/actions/runs/47408367833) lulus; Pages refresh dilewati karena perubahan workflow/test tidak mengubah public surface. Deployment/smoke untuk graph sebelumnya tetap tercatat pada [#47405596073](https://github.com/relgeo/relgeo.github.io/actions/runs/47405596073), dengan accepted root `c7fca54efcbc28854044a493dff5673ddac099bb`, website `7fa37f769019296018d12cf3480dc2721ec8de07`, Playground `a3c0aa33015645df8e048bd2c263bbfb4aa64900`, dan spec `ff14e939c3a88eca779d20084b7698eb127ab4b0`; public smoke lulus. Jalur pemilihan Flutter dan kombinasi trigger/consumer lain masih perlu dibuktikan. |
| Cross-repo token least privilege tanpa bypass; permission failure actionable | **Sebagian; permission App dan allowlist 13 repo provider-terverifikasi** | API organisasi pada 2026-12-02 mengonfirmasi instalasi `relgeo-automation` memakai `repository_selection: selected` dengan `Actions: write`, `Contents: write`, `Pull requests: write`, dan `Metadata: read`. Provider membuktikan token bekerja pada workspace, Flutter, tujuh package child, dan jalur consumer yang diuji. Audit read-only Integration main [#46839486573](https://github.com/relgeo/workspace/actions/runs/46839486573) membandingkan daftar aktual App installation dengan dependency graph; seluruh 13 repo sama persis. Setelah workflow audit manual digabung lewat PR #276, run [#46957377372](https://github.com/relgeo/workspace/actions/runs/46957377372) sukses dengan 13/13 expected dan actual. Ini membuktikan secret key saat ini dapat dipakai workflow dan installation allowlist cocok dengan graph; bukan audit scope secret organization atau bukti rotasi key baru. Pemeriksaan ini memakai token sementara `contents: read`, tanpa menambah scope login user. Scope organization secret/variable pernah dikonfirmasi lewat pengaturan organisasi, tetapi belum diaudit otomatis. Endpoint daftar repo terpilih untuk secret dan variable memerlukan permission organisasi GitHub App `Secrets: read` dan `Variables: read` ([endpoint secrets](https://docs.github.com/en/rest/actions/secrets#list-selected-repositories-for-an-organization-secret), [endpoint variables](https://docs.github.com/en/rest/actions/variables#list-selected-repositories-for-an-organization-variable)); permission tambahan itu belum diberikan dan bukan prasyarat runtime workflow saat ini. |
| Tidak ada pin SHA/package set manual di consumer | **Sebagian; workflow dan skrip revision-driven provider-terverifikasi** | PR [#282](https://github.com/relgeo/workspace/pull/282) menambahkan pemeriksaan workflow root dan seluruh child berdasarkan accepted baseline: SHA commit literal untuk dependency RelGeo ditolak, pin SHA action pihak ketiga tetap diizinkan, dan validator evidence historis tidak dijalankan sebagai gate live. PR [#298](https://github.com/relgeo/workspace/pull/298) menghapus seluruh SHA commit literal dari `scripts/**/*.mjs`, mengganti checker artifact Playground agar memastikan Pages checkout memakai `steps.baseline.outputs.*_revision`, dan menjaga validasi evidence historis dengan membaca revision dari record/freeze yang dibandingkan. Regression guard itu lulus pada Integration PR run [#47074103601](https://github.com/relgeo/workspace/actions/runs/47074103601), bersama public dan Flutter Linux/macOS/Windows. Sesudah merge, Root Integration main [#47075299248](https://github.com/relgeo/workspace/actions/runs/47075299248) pada commit `b678b8c` kembali lulus `verify` (termasuk security/revision contract), public, Flutter conformance, macOS/Linux/Windows, dan pembangunan kandidat Pages; dispatch deployment dilewati karena public surface tidak berubah. Ini membuktikan guard dan alur kandidat Pages pascamerge, bukan perubahan visual/deployment situs. PR [#307](https://github.com/relgeo/workspace/pull/307) memperluas guard SHA agar memindai `.mjs` di seluruh revision submodule accepted, bukan hanya `workspace/scripts`; audit baca-saja pada graph yang diuji menemukan 12 file child `.mjs` di Playground, doc-site, dan dua remark plugin tanpa pin SHA 40 karakter. Full CI [#47276650985](https://github.com/relgeo/workspace/actions/runs/47276650985) lulus `verify`, public, Flutter conformance, dan build/test Linux/macOS/Windows; Pages dispatch dilewati karena perubahan tidak mengubah surface situs. Audit baca-saja pada accepted root `7e6feb6` tidak menemukan dependency `@relgeo` berbasis Git/GitHub dalam `package.json` maupun lockfile; tautan GitHub yang tampak di `package.json` adalah metadata repository. SHA pada Flutter spec snapshot manifest adalah provenance yang dihasilkan dari `SPEC_SHA` keluaran snapshot tervalidasi: coordinator mencocokkan gitlink, memastikan revision reachable dari `spec/main`, lalu menjalankan generator manifest, bukan membaca konstanta SHA dari script. Regression guard PR [#431](https://github.com/relgeo/workspace/pull/431) kini memajukan HEAD repo spec tanpa mengubah `spec/id`; check harus menolak manifest revision lama dan menerima manifest yang diperbarui. PR verify [#47479562255](https://github.com/relgeo/workspace/actions/runs/47479562255), Root Integration main [#47480112413](https://github.com/relgeo/workspace/actions/runs/47480112413), dan intake evidence PR [#433](https://github.com/relgeo/workspace/pull/433) lulus/tergabung. Ini menutup gap regression guard manifest, sedangkan seluruh kombinasi fan-out masih belum ditutup. |
| Artifact memiliki digest, provenance, retention, supersession | **Sebagian; expiry dan metadata listing provider terbukti, replay/supersession lintas-stage masih terbuka** | Root Integration dan Pages menyimpan digest/retention metadata; record Pages #46416703071 dan #46417754616 menautkan deployment ke provider artifact. Audit Root Integration [#47442068348](https://github.com/relgeo/workspace/actions/runs/47442068348), report [#15898376609](https://github.com/relgeo/workspace/actions/runs/47442068348/artifacts/15898376609), memeriksa snapshot 211 record/410 referensi: 381 terdaftar aktif, 29 artifact `github-pages` tidak ditemukan sebelum expiry ledger, 0 listed expired, dan 0 mismatch digest/expiry. Snapshot terbaru di main setelah PR #417 memiliki 221 record dan lolos `evidence:ledger:check`; hitungan ini tidak mengubah temuan audit historis. Untuk contoh [run Pages #46671819048](https://github.com/relgeo/relgeo.github.io/actions/runs/46671819048), run tetap tersedia dan sukses tetapi artifact ID `15501448717` tidak tercantum pada daftar artifact run; tidak ada cleanup eksplisit di workflow repository. Ini membuktikan metadata artifact hilang sebelum expiry yang tercatat, tetapi tidak membuktikan bytes tak dapat diunduh atau penyebab penghapusan. Sebagai bukti replay, artifact ringkasan [#15912134711](https://github.com/relgeo/workspace/actions/runs/47472581851/artifacts/15912134711) diregenerasi dari ledger pada main `7d108c9`; seluruh report cocok setelah field volatil `generatedAt` diabaikan. Ini membuktikan satu replay ringkasan Root Integration→public→Pages→release pada graph yang sama, bukan semua tipe evidence atau kondisi expired/unavailable. Replay supersession lintas-stage dan pemeriksaan digest/bytes setelah masa retensi masih belum selesai.
| Capability-map hanya berubah melalui proposal dengan proof cocok | **MVP; auto-merge evidence-only dan freshness classifier provider-terbukti; status capability tetap tidak dipromosikan** | Owner menggabungkan PR #169 sebagai baseline evidence. Pages record #46745724259 → PR #184 memperbarui proposal PR #185; workflow hanya mengaktifkan auto-merge karena PR memuat satu file proposal dan `currentStatusChange: none`. Required verify #46746306688 lulus sebelum App merge PR #185. Freshness classifier empat keadaan lulus di PR #405/run [#47445460781](https://github.com/relgeo/workspace/actions/runs/47445460781); ledger evidence alami memicu PR #413, lalu auto-merge setelah verify #47449170304 lulus dengan freshness `current` dan status `none`. Pemeriksaan pada main terbaru tetap menunjukkan satu proposal yang cocok dengan ledger; trigger source-graph belum memiliki perubahan gitlink alami sebagai bukti provider. | Validasi provider setelah gitlink berubah alami, closure transitive, artifact-expiry freshness, dan binding untuk capability lain belum selesai. |
| Failure injection duplicate/stale/failed/missing artifact/partial publish | **Sebagian; retry Git fetch/API, missing-evidence join, dan partial-release recovery kini diuji di root verify** | Duplicate no-op dan stale rejection terbukti di provider untuk Playground; public gate tetap mengumpulkan report saat `verify` gagal terkontrol pada run #46781111856. Replay ulang CI sukses yang sama #46845474456 dan dua replay serentak [#46850374847](https://github.com/relgeo/workspace/actions/runs/46850374847)/[#46850381524](https://github.com/relgeo/workspace/actions/runs/46850381524) selesai sebagai no-op tanpa PR duplikat atau pembatalan. Uji dua SHA berbeda #46851327237/#46851336073 membuktikan stale rejection dan penerimaan event current, tetapi bukan dua SHA baru yang berlomba memajukan root. PR #325/run #47324849148 menguji Git fetch 503 recovery, missing ref tanpa retry, dan exhaustion dua percobaan. PR #338/run #47379678257 menguji API 503/koneksi reset recovery, 403/404 tanpa retry, dan exhaustion 502 pada dua percobaan. PR #344/run #47382316131 menambahkan ke root `verify` `integration:evidence:test` (stale/historical evidence, missing provenance/artifact/source diagnostics) serta `release:record:failure` (versi forward-fix yang aman, urutan package, planner read-only); kedua step lulus. PR #344 di-merge dengan owner bypass karena macOS tetap queued sekitar tujuh menit; `verify`, public, Flutter, Linux, dan Windows sudah lulus. Failure injection tetap deterministik dan tidak menghapus artifact provider atau melakukan partial npm publish sungguhan. Observasi langsung Pages evidence intake run [#47438560288](https://github.com/relgeo/workspace/actions/runs/47438560288) gagal saat push branch PR karena GitHub mengembalikan Internal Server Error. Rerun idempotent berhasil, membuka Pages ledger PR [#391](https://github.com/relgeo/workspace/pull/391), lalu auto-merge setelah verify lulus. PR [#394](https://github.com/relgeo/workspace/pull/394) menambahkan satu retry otomatis untuk pembukaan PR pada intake Root Integration, Pages, child CI, dan release; full CI lulus. Jalur retry otomatis belum diuji dengan fault injection live, dan kegagalan kedua tetap membuat intake gagal. Audit terbaru Root Integration [#47442068348](https://github.com/relgeo/workspace/actions/runs/47442068348) mencatat 29 metadata artifact Pages `github-pages` tidak ditemukan sebelum expiry; satu run sukses masih ada tetapi artifact-nya tak tercantum. Report tidak mengunduh bytes dan penyebabnya belum diketahui, sehingga ini temuan observabilitas yang belum terjelaskan, bukan bukti kegagalan deployment. Perlombaan dua SHA baru serta recovery saat insiden alami masih belum terbukti; publish tetap manual. Kontrak concurrency root-sync masuk `verify` melalui PR #212/run #46786642263. |
| RelGeo dapat berlanjut tanpa SuClos | **Batas wajib** | GitHub/repository workflow dan fallback manual harus tetap berfungsi sendiri. Integrasi evidence otomatis ke SuClos adalah opsional dan tidak masuk acceptance gate inti. |
| Publish npm dan exception tetap pada human boundary | **Selesai sebagai kebijakan** | Publish manual dan batas exception terdokumentasi; OIDC/auto-publish tidak termasuk rollout saat ini. |
| Fallback manual terdokumentasi tanpa menghapus histori | **Selesai sebagai prosedur** | §14 menjelaskan alur manual; evaluasi ulang setelah ledger tersedia. |

Rencana baru dapat ditandai selesai jika seluruh baris berstatus **Selesai**
atau memiliki disposition/pengecualian yang disetujui dan evidence yang
ditautkan. Status `Sebagian` pada satu baris tidak dapat ditutup hanya oleh
keberhasilan workflow lain.

## 13. Keputusan: status dan tindak lanjut

GitHub Actions adalah provider yang dipakai workflow canonical root dan child
saat ini; belum ada kebutuhan terverifikasi untuk adapter provider kedua.
Status pada setiap butir menunjukkan apakah hal itu menghalangi fase saat ini
atau baru dibutuhkan pada fase berikutnya.

1. **Diputuskan dan diterapkan sebagian untuk Phase 4.** Decision 10 menetapkan
   root repository sebagai ledger summary versioned yang tahan lama dengan
   retention artifact 90 hari. Provider mengonfirmasi expiry 90 hari pada root
   dan Pages; checker ledger sudah ada. Append-only dan Root Integration
   ingestion sudah diterapkan. Ingestion lintas stage dan replay otomatis
   masih menjadi pekerjaan Phase 4.
2. **Kebijakan MVP Phase 5 diputuskan dan auto-merge evidence-only sudah provider-terbukti.** PR #185 menunjukkan workflow hanya mengaktifkan auto-merge pada penambahan record ledger, PR satu file proposal, dan setiap item `currentStatusChange: none`; GitHub menunggu required checks sebelum merge. Perubahan binding/policy, dispatch manual, file PR tambahan, atau klaim promosi tetap memerlukan review maintainer. PR #169 menjadi baseline yang diterima owner; tidak ada status capability yang dipromosikan.
3. **Diputuskan dan diterapkan untuk root sync.** Event child tidak memiliki TTL berbasis umur: workflow menerima hanya run sukses exact dari repo/workflow/branch yang tervalidasi, menolak event stale jika ada run `main` sukses yang lebih baru, dan membuat replay duplikat sebagai no-op. Ini menghindari expiry arbitrer saat runner/provider antre. Git fetch (PR #317) dan dua lookup GitHub Actions API (PR #338) hanya mencoba ulang pola transient yang dikenali satu kali setelah 10 detik; maksimum dua percobaan per operasi dan keseluruhan job dibatasi 30 menit. 401/403/404 serta kegagalan deterministik tidak diulang. Retry untuk API/provider stage lain tetap belum diterapkan.
4. **Belum diputuskan.** Kapan `deferred` dapat diterima sebagai closure exception, dan siapa yang
   berwenang menyetujuinya?
5. **Tidak memblokir rollout.** SuClos sudah digunakan owner untuk orkestrasi AI
   Agent. Keputusan yang tersisa hanya apakah tautan evidence RelGeo ke goal/task
   SuClos perlu diotomatisasi; jika belum, pengembangan tetap berjalan melalui
   GitHub, repository, CI, PR, dan fallback manual.
6. **Diputuskan untuk ringkasan per-run root→Pages; periodik lintas-workflow masih terbuka.** Root Integration menghasilkan artifact CI 90 hari untuk korelasi root→Pages. Artifact ini turunan, bukan pengganti ledger. Pilihan penyimpanan ringkasan periodik yang mencakup consumer/release masih belum diputuskan.
7. **Sebagian; permission App, allowlist, aturan repo, dan prosedur owner terdokumentasi.** Audit GitHub API 2026-12-02 mengonfirmasi App `relgeo-automation`, `repository_selection: selected`, permission `Actions: write`, `Contents: write`, `Pull requests: write`, dan `Metadata: read`. Run main [#46839486573](https://github.com/relgeo/workspace/actions/runs/46839486573) membuktikan 13 repo App terpilih tepat sama dengan dependency graph. Workflow audit khusus yang ditambahkan melalui PR #276 lulus pada [run #46957377372](https://github.com/relgeo/workspace/actions/runs/46957377372) dengan hasil 13/13. Ini menguji current key dan installation allowlist; rotasi key baru belum dijalankan. Aturan branch/ruleset aktif telah diaudit pada workspace dan seluruh 12 child. [Runbook rotasi key](../operations/github-app-key-rotation.md) kini mendokumentasikan pemilik, langkah rotasi tanpa downtime, verifikasi read-only, dan jalur pemulihan. Rekonsiliasi otomatis scope organization secret terhadap dispatcher tetap belum dilakukan karena permission `Secrets: read`/`Variables: read` belum diberikan.
8. **Selesai untuk fan-out release 0.5.2; rollout umum sebagian.** Jalur App PR
   consumer ber-lockfile berjalan dengan scope satu repo. PR Playground/doc-site
   lulus CI dan ter-merge; doc-site deployment/public smoke lulus. GitHub
   menolak permintaan auto-merge ketika PR sudah `clean`, sehingga workflow kini
   mencoba merge hanya setelah CI sukses dan head PR dicek ulang. Perubahan ini
   lulus root Integration [#46379010761](https://github.com/relgeo/workspace/actions/runs/46379010761);
   fallback tersebut belum dieksekusi oleh fan-out consumer provider. Aturan
   branch/required check target tetap ditegakkan GitHub dan tidak diubah
   coordinator.
9. **Guard diterapkan dan jalur accepted-root provider-terbukti.** PR doc-site
   [#8](https://github.com/relgeo/relgeo.github.io/pull/8)/[#9](https://github.com/relgeo/relgeo.github.io/pull/9) mengambil history workspace penuh dan mensyaratkan root checkout menjadi ancestor `origin/main`; workflow tetap memvalidasi gitlink terhadap manifest. Ini menerima revision yang pernah masuk main dan menolak commit yang belum diterima. Regression test terisolasi untuk kedua kasus ditambahkan lewat PR [#10](https://github.com/relgeo/relgeo.github.io/pull/10) dan lulus bersama kandidat build pada [run #47407327534](https://github.com/relgeo/relgeo.github.io/actions/runs/47407327534); child CI [#47407532588](https://github.com/relgeo/relgeo.github.io/actions/runs/47407532588) dan root sync `verify` PR [#47407865347](https://github.com/relgeo/workspace/actions/runs/47407865347) juga lulus. PR #10 sudah masuk root melalui PR [#369](https://github.com/relgeo/workspace/pull/369). Deployment/public smoke sebelumnya lulus pada Pages #47405596073 untuk root exact `c7fca54efcbc28854044a493dff5673ddac099bb`. Root Integration pascamerge #47408367833 lulus dan Pages refresh dilewati karena perubahan ini hanya workflow/test dan tidak mengubah public surface. Uji negatif diuji pada fixture Git terisolasi, bukan dengan memicu deployment produksi memakai revision yang tidak accepted. Jalur pemilihan Flutter dan kombinasi trigger/consumer lain masih perlu dibuktikan.
10. **Sebagian; projection lengkap digate dan rujukan workflow lintas-repo kini diperiksa.**
   [`docs/repository-dependency-graph.json`](../repository-dependency-graph.json)
   adalah registry kanonis: node child harus cocok dengan `.gitmodules`, edge
   package diperiksa terhadap manifest, dan edge non-package mencatat sumber
   faktualnya melalui `evidence` (misalnya workflow, `pubspec.yaml`, atau
   runner fixture) serta dampaknya melalui `onChange`. Root workspace memiliki
   schema, checker, dan proyeksi Mermaid di
   [`docs/REPOSITORY-DEPENDENCY-GRAPH.md`](../REPOSITORY-DEPENDENCY-GRAPH.md);
   pemilik tiap repository bertanggung jawab atas ketepatan fakta di sumber
   repositorinya. `pnpm run dependency:graph:render` membangun complete Mermaid
   projection dari registry dan `dependency:graph:check` menggagalkan CI bila
   proyeksi drift. Audit workflow kemudian menemukan tiga relasi yang
   terlewat: workspace tooling→spec, workspace fixtures→MCP, dan artefak
   deployment Pages→workspace evidence intake. Checker menuntut setiap
   rujukan repo literal di `actions/checkout`/`actions/download-artifact`
   memiliki edge dan evidence workflow yang sesuai; artifact download juga
   harus mengarah dari producer ke consumer. Pemeriksaan tersebut lulus
   **360/360** pada Integration PR [#506](https://github.com/relgeo/workspace/actions/runs/47795928333)
   dan merge otomatis melalui [PR #506](https://github.com/relgeo/workspace/pull/506).
   Audit menemukan 12 notifier CI child→workspace. Graph kini merekam event
   dan source workflow tiap route; checker memvalidasi target repo, arah,
   event, serta evidence. Pemeriksaan lengkap lulus **472/472** pada Integration
   PR [#511](https://github.com/relgeo/workspace/actions/runs/47798780868),
   lalu merge otomatis melalui [PR #511](https://github.com/relgeo/workspace/pull/511).
   Rujukan yang dirakit dinamis atau di luar tiga pola literal, semua consumer
   transitive, serta diagram section-specific tetap perlu audit tersendiri.
11. **Sebagian; setting credential, permission, dan allowlist App terverifikasi.** Organization Actions variable/secret tersedia untuk 13 repo dan token berhasil dipakai provider. Permission App dibaca melalui metadata instalasi; run Integration [#46839486573](https://github.com/relgeo/workspace/actions/runs/46839486573) membuktikan allowlist App sama dengan 13 repo dependency graph. Rekonsiliasi otomatis scope organization secret versus dispatcher masih perlu; nilai credential tidak boleh masuk dokumen.
12. **Preferensi solo-owner sudah ditetapkan; rollout parsial.** `workspace`
    mengizinkan push langsung owner, melarang force-push/penghapusan branch,
    dan menjalankan required checks pada PR. Generated sync PR boleh
    auto-merge sesudah semua required checks lulus; perubahan produk owner
    tidak perlu menunggu PR/review tambahan. Terapkan aturan tiap target hanya
    saat workflow masing-masing siap.

Keputusan manual npm dan prasyarat dua siklus release sudah tercatat pada
[Decision 07](../decisions/07-cross-repo-open-decisions.md),
[Decision 09](../decisions/09-open-work-recommendations.md), dan
[Release Guard](./03-npm-release-guard.md); bagian ini tidak membuka ulang
keputusan tersebut.

## 14. Fallback manual selama rollout

Selama rollout, alur manual yang tetap sah adalah:

1. Jalankan child CI dan simpan URL run/artifact.
2. Verifikasi exact SHA dan toolchain.
3. Pastikan root baseline dan checkout saat ini cocok sebelum memakai hasil
   sebagai evidence `current`; sinkronkan gitlink/baseline lewat jalur root
   yang diwajibkan ruleset target.
4. Jalankan root integration/public/Flutter gate sesuai scope.
5. Catat evidence dan capability proposal secara eksplisit.
6. Lakukan publish npm atau keputusan exception hanya setelah preflight dan
   approval manusia yang relevan.

Fallback ini bukan jalur yang berbeda secara semantik; ia adalah implementasi
manual dari kontrak yang nantinya akan dijalankan automation.

## 15. Urutan implementasi dan status

Implementasi sudah dimulai. Daftar ini mencatat urutan yang telah disepakati,
bukan meminta persetujuan ulang. Setting credential tidak dicatat nilainya;
status merujuk pada konfigurasi dan bukti provider yang tersedia.

1. **Petakan kebutuhan repo — Sebagian.** Registry/checker tersedia dan
   kebutuhan App awal dicatat; lengkapi tabel owner, setting, permission,
   branch protection, dan disposition seluruh 12 repo.
2. **Pilih autentikasi — Selesai untuk pilot.** GitHub App dan installation
   token berumur pendek digunakan; PAT fallback tidak dipakai.
3. **Siapkan setting repo — Setting repository terverifikasi; permission App sebagian.**
   Owner melaporkan App serta Actions variable/secret sudah dibuat dan token
   terbukti bekerja pada Flutter → root.
   Audit awal baca-saja 2026-11-30 menemukan seluruh 13 branch `main` tidak
   protected dan tidak memiliki repository ruleset. Setelah audit, satu
   guardrail `PR optional` aktif diterapkan pada 12 child: hanya mencegah
   deletion dan force-push pada `main`, tanpa mewajibkan PR, approval, atau
   checks. Push fast-forward biasa tetap diperbolehkan. Workspace mengizinkan
   admin direct-push dengan bypass status-check, membatasi force-push/
   penghapusan, dan mewajibkan enam checks untuk GitHub App sync PR.
   Audit read-only GitHub API pada 2026-12-02 mengonfirmasi App
   `relgeo-automation` terpasang pada organisasi dengan `repository_selection:
   selected` dan permission `Actions: write`, `Contents: write`,
   `Pull requests: write`, serta `Metadata: read`. Token provider terbukti
   bekerja pada pilot, tujuh package child, dan jalur consumer yang diuji.
   Endpoint metadata user yang dicoba secara langsung meminta scope
   `read:user`; scope user tidak ditambahkan. Sebagai gantinya, Integration
   main [#46839486573](https://github.com/relgeo/workspace/actions/runs/46839486573)
   memakai token App sementara dengan `contents: read` dan membandingkan daftar
   instalasi aktual terhadap dependency graph: seluruh 13 repo cocok. Pada
   2026-11-30, owner memperluas cakupan
   `RELGEO_AUTOMATION_APP_ID` dan
   `RELGEO_AUTOMATION_PRIVATE_KEY` dari lima repo pilot ke seluruh 13 repo;
   visibility keduanya diverifikasi di pengaturan organisasi. `Allow auto-merge`
   pada workspace telah diaktifkan pada 2026-11-30.
   Fitur yang sama kini aktif pada `playground` dan `relgeo.github.io`;
   coordinator lockfile menunggu semua check PR berhasil sebelum meminta
   auto-merge. Scope App token setiap job dibatasi ke satu repo consumer.
   Audit ulang baca-saja melalui GitHub API pada 2026-12-02 mengonfirmasi
   ruleset aktif di workspace dan seluruh 12 child: child tetap PR-optional,
   hanya melarang deletion/non-fast-forward; workspace tetap mewajibkan enam
   checks untuk sync PR dan memberi Repository Admin bypass untuk owner fast
   path. Tidak ada setting repo yang perlu diubah. Permission App diverifikasi
   lewat metadata instalasi; allowlist terpilih diverifikasi 13/13 lewat run
   #46839486573. Audit otomatis scope Organization Actions secret terhadap
   kebutuhan dispatcher masih merupakan pekerjaan terpisah. Runbook
   [rotasi key GitHub App](../operations/github-app-key-rotation.md) menjelaskan
   proses manual serta cara menjalankan audit khusus yang dibatasi ke `main`.
4. **Perbarui workflow/gate — Sebagian besar selesai untuk source-to-root dan siklus Playground-to-website.**
   Workspace dan empat pilot awal sudah merge; CI/notifier kemudian dipasang
   pada delapan child tambahan. Tujuh package sync PR #24–#30 auto-merge
   setelah required checks; coordinator `spec` juga melewati replay provider,
   lalu PR #31 dan Pages #46356974499 berhasil pada graph terbaru. Scene-scale
   membuktikan trigger alami `spec`→Flutter snapshot/CI→root sync; root sync no-op
   karena pointer sudah sama. Update pointer dan deployment dari perubahan baru
   masih perlu dibuktikan. Perubahan icon `Wrap lines`
   membuktikan Playground → root sync PR #91 → Pages deployment
   #46484406077/#46487560971 dengan public smoke sukses. Release 0.5.2 juga
   membuktikan fan-out lockfile ke Playground dan doc-site, sync gitlink root,
   serta deployment Pages. PR #212 memasukkan tes kontrak child-sync ke setiap
   root `verify`; full Integration, public, Flutter conformance, dan Linux,
   macOS, Windows lulus pada run #46786642263.
5. **Perluas validasi provider — Sebagian.** Jalur child→root→Pages,
   duplicate no-op, stale-event rejection, dan package release→consumer lockfile
   PR→CI→merge→deployment terbukti. GitHub menolak auto-merge consumer ketika PR
   sudah `clean`; owner menyelesaikan dua PR setelah CI hijau, lalu fallback
   merge dengan head recheck ditambahkan pada `de2b794`. Kontrak retry terbatas kini sudah diuji dan masuk root `verify`. Gangguan
   transient alami provider, beberapa SHA baru yang bersamaan untuk child yang
   sama, dan uji fallback merge itu di provider masih menunggu pemicu nyata.
   Perubahan normatif `spec` berikutnya yang benar-benar memajukan pointer root
   dan memicu deployment juga masih perlu dibuktikan; scene-scale sudah
   membuktikan trigger alami dan
   root exact-SHA no-op saat pointer telah cocok. Kontrak `workflow:security:test`
   kini juga memeriksa bahwa fallback hanya dipakai untuk respons `clean status`,
   memvalidasi ulang head PR yang sama, dan mengirim SHA itu ke operasi merge;
   ini menjaga syarat keselamatan di verify, tetapi belum menggantikan uji fallback
   provider.
6. **Bangun evidence ledger — ingestion inti provider-terbukti, lifecycle belum lengkap.** Schema, checker, append-only gate, record otomatis Root Integration, Pages, child CI, release validation 0.5.2/0.5.3, serta bukti retention 90 hari ada di [`docs/evidence/ledger/`](../evidence/ledger/). Root Integration penuh #46487045091 dicatat lewat PR #95; Pages-scope run #46483962888 attempt 2 dicatat lewat PR #98; Pages deployment #46487560971 masuk lewat PR #94; child CI Playground masuk lewat PR #90; release 0.5.2 melalui PR #111 dan release 0.5.3 melalui run #46704755502/PR #163; deployment 0.5.3 melalui run #46705504454/PR #164. Gate metadata terkait ke run attempt/head commit. Batas yang tersisa: standardisasi toolchain lintas child, pemeriksaan ulang artifact yang kedaluwarsa, replay lintas-stage untuk jenis/kondisi evidence lain, supersession, dan pencatatan root pointer promotion/deployment dari relay normatif alami. Satu replay lokal artifact ringkasan Root Integration→public→Pages→release dari ledger main sudah cocok kecuali timestamp generasi.
7. **Capability proposal — freshness classifier dan refresh ledger provider-terbukti; refresh dari source-graph menunggu perubahan alami.** Binding `ORCH-EVID-004`, generator deterministik, pemeriksaan reproduksibilitas, dan pembaruan PR stabil sudah berjalan. PR #405/run #47445460781 membuktikan empat klasifikasi freshness. Follow-up PR #411/run #47447425237 menguji source-scope guard dan full CI lulus. Ledger evidence terbaru memicu proposal PR #413 yang auto-merge sesudah verify #47449170304 lulus; output main membuktikan freshness `current` dan `currentStatusChange: none`. Belum ada perubahan gitlink alami sejak trigger graph ditambahkan. Binding capability lain, transitive closure, artifact-expiry freshness, dan fallback/ineligible trigger masih terbuka. Perubahan binding/policy atau promosi status tetap untuk maintainer.
8. **SuClos — Opsional.** Pertahankan sebagai orkestrator agent saat tersedia;
   integrasi evidence otomatis boleh dikerjakan jika mengurangi kerja manual.
   Ketiadaan atau gangguan SuClos tidak boleh menahan fase RelGeo lainnya.

Goal, commit, push, publish, dan perubahan status capability memiliki lifecycle
terpisah. Status di dokumen ini menunjukkan progress rencana dan bukan promosi
otomatis pada capability-map.

### Audit setting branch dan aturan target

Audit GitHub pada 2026-11-30 memakai akun `agusmade` dengan hak admin pada 13
repo. Kondisi awal semua `main` melaporkan `protected=false` dan endpoint repo
rulesets tidak menemukan ruleset aktif. Setelah itu, aturan per-repo di bawah
dibuat dan diverifikasi aktif pada setiap `main`. API organization rulesets
tidak dapat dibaca oleh token saat ini karena scope `admin:org` tidak tersedia;
karena itu, audit ini mencatat konfigurasi tingkat repository yang bisa
diverifikasi dan tidak menyimpulkan ketiadaan aturan tingkat organisasi.

Audit ulang baca-saja pada 2026-12-02 mengonfirmasi ulang semua ruleset di
bawah masih `active` dan menargetkan `refs/heads/main`; aturan dan bypass
tidak berubah sejak pemeriksaan awal.

Workspace pilot sudah aktif:

| Ruleset | Cakupan | Aturan | Bypass |
| --- | --- | --- | --- |
| [RelGeo main guardrails (PR optional)](https://github.com/relgeo/workspace/rules/28343759) | `workspace:main` | PR opsional; larang deletion dan force-push. | Tidak ada bypass. |
| [RelGeo main requires CI checks](https://github.com/relgeo/workspace/rules/28343761) | `workspace:main` | `verify`, `public`, `flutter`, `flutter-linux`, `flutter-macos`, `flutter-windows`; semua dari GitHub Actions. | Repository Admin dapat bypass status checks; GitHub App sync PR tidak. |

Guardrail child berikut diverifikasi lewat endpoint rulesets masing-masing pada
2026-11-30. Semua aktif untuk `refs/heads/main`, tanpa bypass actor, dan hanya
memuat `deletion` serta `non_fast_forward`; aturan ini tidak mewajibkan PR,
approval, atau status check.

| Repository | Ruleset aktif |
| --- | --- |
| `flutter` | [28353138](https://github.com/relgeo/flutter/rules/28353138) |
| `playground` | [28353140](https://github.com/relgeo/playground/rules/28353140) |
| `mcp` | [28353142](https://github.com/relgeo/mcp/rules/28353142) |
| `relgeo.github.io` | [28353144](https://github.com/relgeo/relgeo.github.io/rules/28353144) |
| `spec` | [28353147](https://github.com/relgeo/spec/rules/28353147) |
| `geometry` | [28353149](https://github.com/relgeo/geometry/rules/28353149) |
| `core` | [28353151](https://github.com/relgeo/core/rules/28353151) |
| `renderer-svg` | [28353152](https://github.com/relgeo/renderer-svg/rules/28353152) |
| `language-service` | [28353154](https://github.com/relgeo/language-service/rules/28353154) |
| `remark-relgeo` | [28353158](https://github.com/relgeo/remark-relgeo/rules/28353158) |
| `remark-relgeo-hl` | [28353161](https://github.com/relgeo/remark-relgeo-hl/rules/28353161) |
| `cli` | [28353162](https://github.com/relgeo/cli/rules/28353162) |

Matriks setting yang perlu dipakai saat rollout lanjutan:

| Repository | Status `main` setelah audit | Checks yang sudah teridentifikasi | Setting target |
| --- | --- | --- | --- |
| `workspace` | **Rulesets aktif; pilot** | `verify`, `public`, `flutter`, `flutter-linux`, `flutter-macos`, `flutter-windows` | Admin boleh direct-push dengan bypass checks; sync PR App tetap wajib lulus enam checks dan auto-merge; force-push/delete tetap diblokir. |
| `flutter` | **Guardrail aktif; push normal diizinkan** | `Format, analyze, and test`; `Test and build Windows`; `Test and build Linux`; `Test and build macOS` | PR/check tidak wajib. CI memberi bukti setelah push; sync PR otomatis tetap dinilai oleh checks root. |
| `playground` | **Guardrail aktif; push normal diizinkan** | `Lint, build, and test` | PR/check tidak wajib. CI memberi bukti setelah push; sinkronisasi valid ke website mengikuti root graph terbaru. |
| `mcp` | **Guardrail aktif; push normal diizinkan** | `Format, analyze, test, and protocol conformance` | PR/check tidak wajib. CI memberi bukti setelah push; sync PR otomatis tetap dinilai oleh checks root. |
| `relgeo.github.io` | **Guardrail aktif; push normal diizinkan** | `build` (deploy diskip untuk PR) | PR/check tidak wajib. Build/deploy mengikuti graph root yang diterima. |
| `spec`, `geometry`, `core`, `renderer-svg`, `language-service`, `remark-relgeo`, `remark-relgeo-hl`, `cli` | **Guardrail aktif; push normal diizinkan; CI/notifier tersedia** | Audit provider mencocokkan push CI→notifier pada SHA yang sama untuk seluruh repo ini; root `Integration` menjadi gate sync; `spec` juga memperbarui snapshot Flutter | PR/check/approval child tidak wajib. Relay scene-scale normatif sudah membuktikan CI/notifier dan snapshot otomatis; perubahan berikutnya masih perlu memajukan pointer root serta memicu deployment. |

Target untuk maintainer tunggal adalah tidak menambah merge ceremony yang tidak
diperlukan: owner boleh meneruskan perubahan produk langsung ke `main`, dan CI
tetap memberi bukti setelah push. Generated sync PR mengikuti required checks
dan dapat auto-merge sesudahnya. Jangan menerapkan PR wajib ke seluruh repo
tanpa kebutuhan contributor/protection yang jelas. CI child memberi bukti setelah push tanpa mengubah alur owner menjadi PR wajib;
required checks root tetap berlaku pada sync PR yang dibuat otomatis.

Pemeriksaan visibilitas registry pascapublish pada release runner kini
mem-poll `npm view` tiap 30 detik hingga 12 percobaan (sekitar 5,5 menit), agar
propagasi/validasi npm yang terlambat tidak langsung dianggap gagal. Mode tunggu
hanya dipakai oleh siklus publish manual; gate public biasa tetap one-shot supaya
release yang belum dipublikasikan gagal cepat. Batas waktu ini belum punya bukti
provider dari publish nyata.



## Release 0.5.3 sebagai stimulus perubahan lintas-submodule

Implementasi Global Scene Scale menyediakan perubahan nyata pada geometry, core,
renderer-svg, dan CLI untuk membuktikan bahwa pipeline lintas-repo dapat mengikuti
perubahan kompatibel: child CI → root gitlink/baseline → verifikasi kandidat →
publikasi package manual → registry verification → refresh lockfile Playground
dan doc-site → CI consumer → public integration → Pages deployment dan smoke.

Kandidat `docs/releases/0.5.3.json` telah berstatus `completed` setelah validasi
release dan consumer/deployment evidence tergabung. Bump package
`geometry@0.5.2`, `core@0.5.4`, `renderer-svg@0.5.2`, dan `cli@0.5.2` telah
dipush ke repo package masing-masing. Child CI lulus pada run #46658348532,
#46658369738, #46658369752, dan #46658370253; notifier mengirim evidence yang
digabung melalui workspace PR #139–#142. Baseline kandidat lulus 89/89 dan
compatibility check lokal lulus 301/301; local integration gate lulus 38/38,
conformance 677/677 pada 33 fixture, dan release audit 106/106.

Provider juga membuktikan batas yang masih perlu diselesaikan: root auto-sync
pernah menjalankan verifikasi terhadap matrix/baseline lama dan gagal pada mismatch
versi package untuk commit candidate; misalnya run #46658594833 melaporkan
renderer-svg matrix/baseline masih `0.5.1` saat checkout sudah `0.5.2`. PR sync
#136/#137 telah ditutup sebagai stale dan digantikan kandidat root PR #143; run
#46652491816 dan #46652559276 pada SHA lama menunjukkan public gate gagal pada
registry versi lama. Setelah empat versi dipublish owner, `gitHead` semuanya cocok
dengan source dan public gate root run #46661959881 lulus 53/53; verify dan tiga
platform Flutter juga lulus. Kandidat root release PR #143 menyatukan gitlink,
matrix, baseline, dan release record; Integration lulus dan PR merged sebagai
`97e7beb71e4b5aca65ed3ddb8e7beffbfdbde8eb`. Setelah package diverifikasi di
registry, coordinator membuka Playground PR #6 dan doc-site PR #7; CI keduanya
lulus dan keduanya merged. Root sync PR #147 dan #153 membawa gitlink serta
baseline ke revision yang diterima; verify #153 lulus. Sync workflow kini
checkout root `main` terbaru (dispatch replay tetap memakai workflow definition
asal, sehingga intake doc-site dijalankan sekali melalui `workflow_dispatch`).
Pages boundary menunggu kedua consumer berstatus `verified`, bukan record
`completed`, sehingga deployment dapat berjalan sebelum release ditutup. Root
Integration #46777720239 pada accepted root
`d819f1288419e3b8a09e1c5442d546ae7cf1e528` otomatis men-dispatch Pages run
[#46778615194](https://github.com/relgeo/relgeo.github.io/actions/runs/46778615194).
Build, provenance, deploy, dan public smoke lulus untuk doc-site
`bc1652e6a40dbfe736f0bcfa122283109502a9db`, Playground
`a3c0aa33015645df8e048bd2c263bbfb4aa64900`, dan spec
`ff14e939c3a88eca779d20084b7698eb127ab4b0`. Evidence root Integration dan Pages
terbaru tercatat masing-masing pada PR #205 dan #202. Sebelumnya Workspace PR
[#157](https://github.com/relgeo/workspace/pull/157) juga mencatat provider
artifact sebagai [`pages-deployment-46683879167.json`](../evidence/ledger/pages-deployment-46683879167.json).
Dengan demikian rantai package → consumer lockfile/CI → root baseline → Pages
deployment dan provider smoke kini terbukti pada perubahan nyata. Pemilik juga
mengonfirmasi smoke visual pada Playground publik dengan membandingkan gambar
yang sama tanpa scale dan dengan `scene.scale: "1:4"`; perbedaannya terlihat.
Smoke tersebut memverifikasi perubahan nyata pada consumer publik, dan record
release 0.5.3 kini `completed`. Rincian command package tercatat di
[Rencana 16](./16-global-scene-scale.md#release-publication-commands).

## Perubahan nyata berikutnya: RenderedView dan ekspor (2026-12-07)

Perubahan RenderedView di Rencana 17 sekarang menjadi stimulus berikutnya untuk
menguji alur source → CI child → root integration → release/consumer:

| Repo | Commit branch | Bukti terbaru | Tahap berikutnya |
| --- | --- | --- | --- |
| `renderer-svg` | `7f477dc9fd688b05ae0dbb5f79493d64afb802a9` | Child CI run [47750159554](https://github.com/relgeo/renderer-svg/actions/runs/47750159554) lulus setelah assertion lama yang mengharapkan stroke tanpa unit diperbarui agar menguji `mm`. | Root gitlink/integration, merge ke `main`, dan publish npm manual. |
| `playground` | `900bcbdb77aafb0dfc8d86256edf638d87ca6a1c` | CI child [run 47754037535](https://github.com/relgeo/playground/actions/runs/47754037535) lulus (lint, build, 33 E2E), termasuk nama ekspor setelah rename dan ukuran font SVG bersatuan. | Root Integration pada pointer terbaru; setelah paket tersedia, refresh consumer/deployment. |
| `flutter` | `5defac8f51bb62d957912baf800090fd58962479` | Full suite lokal `387/387`, `flutter analyze` bersih; seluruh job PR [#4](https://github.com/relgeo/flutter/pull/4) dan dispatch [run 47753092734](https://github.com/relgeo/flutter/actions/runs/47753092734) lulus di Linux, Windows, dan macOS. | Root Integration pada pointer terbaru; inspeksi visual Flutter masih oleh pemilik. |

Pemilik produk telah menyatakan preview dan ekspor RenderedView di Playground
benar secara visual di Chrome. Ini bukan uji cetak 100%. Perubahan hanya berada
pada branch sumber dan belum dipromosikan ke `main`; karena itu jangan klaim
relay child-CI main → root intake selesai untuk stimulus ini sebelum source
digabung ke main dan intake root untuk commit yang sama lulus. Release record
[`0.5.4`](../releases/0.5.4.md) menetapkan satu-satunya package yang perlu
diterbitkan: `@relgeo/renderer-svg@0.5.3`. Owner melakukan preflight dan publish
npm dengan 2FA secara manual; setelah publikasi, coordinator dapat menguji
registry, menyegarkan lockfile consumer, menjalankan public gate, dan memicu
deployment Pages.

### Audit lanjutan setelah CI kandidat pertama

Root candidate lama [run 47750714559](https://github.com/relgeo/workspace/actions/runs/47750714559)
menguji baseline dan gitlink lama: verifier gagal pada empat pointer drift dan
job Flutter memakai commit sebelum koreksi test/golden. Temuan itu sudah
ditangani dengan generator resmi `node scripts/verify-baseline.mjs --write`;
strict baseline kini lulus `89/89`. Local conformance fixture suite lulus
`677/677` pada workspace kandidat. Playground commit
`900bcbdb77aafb0dfc8d86256edf638d87ca6a1c` dan Flutter commit
`5defac8f51bb62d957912baf800090fd58962479` kini menjadi gitlink root; CI child
terbaru keduanya lulus.

Root PR [#447](https://github.com/relgeo/workspace/pull/447) telah diperbarui
dengan baseline dan pointer itu; hasil root CI untuk kandidat baru masih perlu
ditunggu sebelum dihitung sebagai bukti lintas-repo. `public` tetap menunggu
owner menerbitkan `@relgeo/renderer-svg@0.5.3` secara manual; registry masih
menyediakan `0.5.2`. Source PR renderer, Playground, dan Flutter belum digabung
ke `main`, sehingga relay alami `main` → root/Pages untuk stimulus ini belum
terbukti. Uji cetak fisik pada actual size/100% juga belum dilakukan.

### Validasi ulang setelah koreksi renderer dan fixture (2026-12-07)

Root Integration candidate [run #47755074582](https://github.com/relgeo/workspace/actions/runs/47755074582)
masih mereferensikan gitlink Playground `900bcbdb`; run itu gagal pada verify
karena E2E belum menerima suffix fisik `mm` dan pembanding Markdown belum
memakai seluruh konfigurasi preview plugin. Perbaikannya sekarang ada pada
branch: assertion ekspor menerima bentuk lama unitless dan bentuk baru `mm`,
serta fixture runner menyamakan target unit CLI dan konfigurasi `screenSpace`/
visibility Markdown. Snapshot SVG baseline kini mencatat stroke fisik eksplisit.

Bukti setelah koreksi: Playground commit
`45e3a7576880b54382a8daedd9288bb002cf6db2` lulus child CI
[#47757231876](https://github.com/relgeo/playground/actions/runs/47757231876)
(lint, build, dan 33 E2E). Root workspace local Integration gate lulus `38/38`
setelah dependencies pulih, shared fixtures lulus `677/677`, strict baseline
lulus `87/87`, release audit `106/106`, compatibility check `301/301`, dan
release record `0.5.4` `20/20`. Cross-surface reconciliation lulus `24/24`,
baseline sync `101/101`, dependency graph `286/286`, dan evidence ledger memuat
246 record valid. Flutter Linux/macOS/Windows lulus di root run
#47755074582; perubahan Flutter child CI juga lulus pada #47753193299.

Root PR [#447](https://github.com/relgeo/workspace/pull/447) telah menjalankan
provider candidate terbaru [#47760675287](https://github.com/relgeo/workspace/actions/runs/47760675287)
pada pointer dan fixture yang telah dikoreksi. `verify` lulus; Flutter Linux,
macOS, dan Windows juga lulus. `public` gagal dengan 25/30 stage lulus karena
kelima instalasi consumer tidak menemukan `@relgeo/renderer-svg@0.5.3`; npm
masih menyediakan `0.5.2`. Pages sengaja diskip sampai public dependency ada.
Source PR Renderer [#3](https://github.com/relgeo/renderer-svg/pull/3), Flutter
[#4](https://github.com/relgeo/flutter/pull/4), dan Playground
[#8](https://github.com/relgeo/playground/pull/8) masih terbuka dan CI child
masing-masing lulus. Langkah manual tersisa untuk menutup rantai:
maintainer menggabungkan source PR tersebut, menjalankan preflight rilis dari
workspace bersih, lalu owner mempublish satu package `@relgeo/renderer-svg@0.5.3`
dengan npm 2FA. Gate `public` memang belum dapat lulus sebelum versi package
tersedia; ia bukan prasyarat untuk memulai preflight/publish. Setelah registry
memverifikasinya, coordinator dapat melanjutkan refresh consumer, public gate,
dan Pages. Uji cetak aktual 100% masih belum dilakukan.

### Bukti pascapublikasi Renderer 0.5.3 (2026-12-07)

Owner menyelesaikan merge Renderer PR [#3](https://github.com/relgeo/renderer-svg/pull/3)
dan memublikasikan `@relgeo/renderer-svg@0.5.3` dengan npm 2FA. Pemeriksaan
registry mengembalikan `gitHead` `7f477dc9fd688b05ae0dbb5f79493d64afb802a9`,
sesuai source change pada release record, dan integrity
`sha512-F1JdwtkkJlLoWzzmFVgG3Nr4THJkYTC5FaJKRcKYMN/Qv31vZOoNtvXUYhdPybMpZHVst3t8eCvm2t8TPm9jRw==`.
Owner kemudian melaporkan gate publik pascapublikasi `53/53` lulus. Output
mencakup provenance Pages melalui public registry dan assertion artifact untuk
tiga aset Playground. Ini menutup bukti bahwa package yang dipublikasikan dapat
dikonsumsi oleh full public integration graph dan artifact site dapat dibangun.

Provider candidate [#47760675287](https://github.com/relgeo/workspace/actions/runs/47760675287)
berjalan sebelum publikasi; kegagalan public di sana adalah hasil historis yang
benar untuk registry saat itu, bukan hasil gate pascapublikasi. Setelah package
terbit, root provider Integration [#47770743530](https://github.com/relgeo/workspace/actions/runs/47770743530)
lulus pada revision `e16b4a2e6aa37615dd15ab3645e498fe4521ef6a`: `verify`,
`public`, Flutter conformance, serta build Flutter Linux/macOS/Windows. Pages
refresh dilewati karena run ini berasal dari PR. Sesudah pemilik meninjau dan
menggabungkan root PR #447, consumer lockfile refresh/CI, Pages deployment, dan
smoke publik tetap perlu dikonfirmasi.
Release record `0.5.4` diperbarui dengan bukti publikasi, registry, dan gate;
status release tetap belum selesai sampai fan-out consumer dan deployment
terbukti. Pengalaman EOTP juga memperbaiki script release: `npm publish` kini
berjalan langsung di terminal agar prompt OTP/2FA tidak tertutup oleh `tee`.

### Evidence release 0.5.4 sampai Pages (2026-12-07)

Rantai nyata pascapublikasi `@relgeo/renderer-svg@0.5.3` kini selesai sampai
deployment. Coordinator run `47773073376` membuat consumer PR Playground
[#9](https://github.com/relgeo/playground/pull/9) dan doc-site
[#11](https://github.com/relgeo/relgeo.github.io/pull/11); keduanya lulus CI,
merge, dan website revision `939585650f88c8074207a46e5dff838f9088626a`
diterima sebagai gitlink root.

Pada siklus 0.5.4, maintainer masih harus mengubah consumer dan
`downstreamRefresh` pada release record lewat root PR
[#478](https://github.com/relgeo/workspace/pull/478) agar gate Pages terbuka.
Langkah manual historis itu menjadi gap yang mendorong intake otomatis pada PR
[#489](https://github.com/relgeo/workspace/pull/489). Sesudah PR #478 masuk,
Root Integration
[#47776238225](https://github.com/relgeo/workspace/actions/runs/47776238225)
lulus pada root `52e0c07c21e24e25512d11aad718a90d1433ee4d` dan memicu Pages.
Deployment [#47776824015](https://github.com/relgeo/relgeo.github.io/actions/runs/47776824015)
lulus beserta canonical public smoke. Root intake otomatis memvalidasi provider
run/artifact dan mencatat ledger
[`pages-deployment-47776824015.json`](../evidence/ledger/pages-deployment-47776824015.json);
PR evidence [#480](https://github.com/relgeo/workspace/pull/480) auto-merge
setelah 8/8 checks. Browser smoke langsung juga mengamati Playground publik
mencapai `READY` dan memuat contoh `scene.scale: 1:4`.

Rantai source/package → consumer lockfile dan CI → root gate → Pages deployment
dan smoke memiliki bukti provider untuk stimulus rilis 0.5.4, dengan pembaruan
release record secara manual melalui PR #478. Pengotomatisasian perubahan status
consumer dan `downstreamRefresh` dari hasil coordinator/consumer PR kini sudah
diimplementasikan pada PR #489, lalu evidence implementasinya dicatat lewat PR
#490. Yang masih menunggu adalah bukti provider dari intake otomatis itu pada
release berstatus `planned` berikutnya; siklus 0.5.4 tidak dapat menjadi bukti
runtime karena record-nya sudah ditutup secara manual sebelum workflow baru
tersedia. Manual npm publication dengan 2FA tetap kebijakan yang disengaja. Uji
cetak fisik actual-size tidak dilakukan dan bukan klaim workflow ini.

### Otomatisasi intake release-consumer evidence (2026-12-07)

Kesenjangan yang terlihat pada PR #478 kini ditangani di source branch
`codex/auto-release-consumer-evidence`, dan implementasinya telah tergabung
melalui PR [#489](https://github.com/relgeo/workspace/pull/489) pada merge
commit `20cb3816c68ed5b86359beb18f79f736cc39c70c`. Workflow
`.github/workflows/ingest-release-consumer-refresh-evidence.yml` hanya bereaksi
setelah Root Integration sukses dari push `main` dan job `public` pada run yang
sama lulus, memilih release berstatus `planned`, lalu meminta consumer planner
normal menghitung target dari dependency graph, memeriksa matrix, dan memastikan
versi package sudah tersedia di registry. Workflow hanya melanjutkan bila ada
target package consumer. Token read-only dibatasi ke repo consumer terdampak. Sebelum status berubah,
workflow mencocokkan accepted root SHA, gitlink dan baseline child, versi di
lockfile, serta successful canonical child CI pada SHA persis itu. Updater lalu
memperbarui planned release record dan membuka root PR; App write token hanya
untuk repository workspace, dan auto-merge menunggu required checks.

Ringkasan downstream kini menerima evidence provider-backed selain format PR
consumer lama, dan mengikat setiap consumer CI ke root Integration run serta
accepted revision yang sama. Test lokal menguji idempotensi, penolakan package
target/path record yang salah, pengikatan run, dan fail-closed bila root run
tidak cocok. Integration PR run
[47784417395](https://github.com/relgeo/workspace/actions/runs/47784417395)
meluluskan seluruh 7 required checks; job Refresh Pages dilewati karena PR ini
tidak menghasilkan Pages artifact. CI dan merge membuktikan workflow root,
namun belum membuktikan intake provider yang mengubah release record: record
0.5.4 sudah selesai, sehingga stimulus end-to-end berikutnya baru ada pada
release berstatus `planned` berikutnya. Dengan demikian PR manual #478 adalah
bukti historis untuk 0.5.4, sedangkan intake otomatis kini menjadi jalur aktif
untuk release berikutnya. npm publication tetap manual dengan 2FA.

### Replay Renderer sync sampai Pages (2026-12-07)

Dispatch Renderer pertama (#47764328516) gagal pada dua assertion yang
membandingkan versi package source dengan compatibility matrix dan integration
baseline: source sudah `0.5.3`, sedangkan matrix belum. Setelah package tersedia
di registry dan `main` menyatakan `0.5.3`, replay manual berhasil memvalidasi
ulang child CI untuk SHA `5f6b4736561789a6dcaee1cc710d85c5361b631d` dan
meregenerasi baseline. Replay
tersebut membuka sync PR [#520](https://github.com/relgeo/workspace/pull/520);
required checks lulus pada [Integration PR #47802721581](https://github.com/relgeo/workspace/actions/runs/47802721581),
lalu PR auto-merge. Workflow menutup PR Renderer lama #465 karena SHA-nya sudah
tersupersesi.

Pascamerge, Root Integration pada `main`
[#47803824685](https://github.com/relgeo/workspace/actions/runs/47803824685)
lulus semua job, termasuk public-registry, verify, dan seluruh target Flutter.
Pages deploy dan canonical public smoke lulus pada
[#47804469368](https://github.com/relgeo/relgeo.github.io/actions/runs/47804469368)
untuk accepted root exact `3438d4ad60721a21f01e033188a1a66fa632bccf`;
evidence intake tercatat otomatis melalui PR [#521](https://github.com/relgeo/workspace/pull/521)
dan [#522](https://github.com/relgeo/workspace/pull/522), keduanya auto-merge.

Ini membuktikan pemulihan dispatch setelah versi source, registry, dan matrix
selaras serta jalur child → root → full Integration → Pages. Pada saat replay,
pemulihan kondisi registry belum memiliki retry otomatis. Perbaikan terjadwal
untuk registry visibility dicatat pada bagian “Retry registry untuk consumer
release terencana” di bawah. Matrix yang belum diperbarui tetap membutuhkan
perbaikan source/baseline yang benar; retry tidak mempromosikan versi atau
melewati compatibility check. Siklus 0.5.4 juga tetap bukan bukti provider bagi
intake release-consumer otomatis, yang menunggu release berstatus `planned`
berikutnya.

Audit PR sinkronisasi lama setelah replay menemukan tiga PR yang masih terbuka:
Flutter [#467](https://github.com/relgeo/workspace/pull/467), Playground
[#463](https://github.com/relgeo/workspace/pull/463), dan remark-relgeo
[#442](https://github.com/relgeo/workspace/pull/442). GitHub compare memastikan
masing-masing SHA yang diajukan merupakan leluhur dari gitlink yang kini
diterima di `main`; baseline PR tersebut juga sudah digantikan snapshot terbaru.
Ketiganya ditutup sebagai superseded. Pada saat audit, workflow hanya menutup
sync PR lama ketika ada kandidat baru untuk child yang sama; pembersihan setelah
gitlink diterima lewat jalur lain masih manual. Perbaikan untuk gap ini dicatat
di bagian “Pembersihan otomatis sync PR yang sudah diterima” di bawah.

### Perbaikan point sizing Playground dan refresh Pages otomatis (2026-12-07)

Playground publik semula memilih authored point berdasarkan
`data-role="point"`. Atribut tersebut adalah semantic role (`final`, `guide`,
dan seterusnya), bukan geometry type; akibatnya authored point dengan role
lain tidak menerima kompensasi ukuran layar dan ukurannya berubah saat zoom.
Playground memperbaiki seleksi dengan mencocokkan ID SVG dengan object bertipe
`point` pada resolved scene/view, serta menambah regresi E2E untuk point
ber-role `final`. PR [#8](https://github.com/relgeo/playground/pull/8) merge
pada `625463993d8f6f3daf8a92e57e7b741031eb6f86`; child CI
[#47822484548](https://github.com/relgeo/playground/actions/runs/47822484548)
dan CI main [#47822864336](https://github.com/relgeo/playground/actions/runs/47822864336)
lulus.

Notifier Playground mengirim event alami ke workspace. Workflow
`Sync validated submodule baseline` memverifikasi run child, membuat root sync
PR [#542](https://github.com/relgeo/workspace/pull/542), dan mengaktifkan
auto-merge setelah required checks. PR itu merge sebagai root
`0db0bde45395686f044dba605d790b15a837f2a3`. Root Integration pascamerge
[#47823604644](https://github.com/relgeo/workspace/actions/runs/47823604644)
lulus, termasuk build Playground kandidat, browser checks, build doc-site,
provenance, dan artifact Pages. Tahap `Refresh Pages from accepted baseline`
mendispatch deployment otomatis; Pages run
[#47824006114](https://github.com/relgeo/relgeo.github.io/actions/runs/47824006114)
lulus build, deploy, dan canonical smoke test. Browser publik kemudian berhasil
dimuat dengan status `READY`.

Rantai perubahan Playground main → child CI/notifier → gitlink root baru →
root integration → build/deploy doc-site kini terbukti lagi dengan stimulus
perilaku nyata dan tanpa mengedit pin SHA di `.mjs` atau workflow. E2E regresi
menetapkan point dengan semantic role berbeda tetap mengikuti konfigurasi dan
zoom. E2E lokal tidak dapat dijalankan pada mesin ini karena binding native
Rolldown gagal dimuat akibat ketidakcocokan Team ID macOS; validasi regresi
berjalan di CI Playground dan browser checks kandidat Pages di GitHub Actions.

### Pembersihan otomatis sync PR yang sudah diterima (2026-12-07)

Root Integration kini menyapu PR sync terbuka setelah setiap push yang diterima
ke `main`. Penyapu hanya memproses PR bot dengan branch, judul, repo head, dan
daftar file yang cocok dengan format sync kanonis. Untuk setiap kandidat, ia
membandingkan SHA child yang diajukan dengan gitlink pada root SHA yang memicu
workflow. PR hanya ditutup bila API membuktikan kandidat `behind` atau
`identical` terhadap gitlink accepted dengan SHA respons yang tepat. PR yang
lebih baru, divergen, tidak cocok formatnya, atau tidak dapat diverifikasi tetap
terbuka. Write token GitHub App dibatasi pada Pull Requests di repository
workspace; token default workflow tetap read-only.

Policy branch parsing, identitas PR bot/change set, serta hasil compare
fail-closed diuji melalui `child-ci:contract:test`; cakupan token dan timeout
diuji melalui `workflow:security:test`. Kedua pemeriksaan lokal lulus. PR
[#551](https://github.com/relgeo/workspace/pull/551) merge sebagai root
`e347c12fda6a07ace58f691581b2dbf220601d32` setelah seluruh required checks pada
[Integration PR run #47827768571](https://github.com/relgeo/workspace/actions/runs/47827768571)
lulus, termasuk Flutter seluruh platform, public integration, verify, dan
candidate Pages browser/build checks.

Job cleanup berjalan pada Integration `main`
[#47829200979](https://github.com/relgeo/workspace/actions/runs/47829200979),
selesai sukses dalam 5 detik, dan melaporkan `0 closed, 0 retained`: saat itu
memang tidak ada kandidat stale. Ini membuktikan pemicu, token, pembacaan gitlink,
dan pencarian PR berjalan di provider, tetapi aksi penutupan terhadap PR stale
nyata belum mendapat stimulus. Perilaku positif dan fail-closed untuk kandidat
telah dicakup oleh kontrak lokal/CI; PR stale berikutnya akan memberi bukti
provider atas penutupan aktual.

### Retry registry untuk consumer release terencana (2026-12-08)

Workflow `refresh-published-consumer-lockfiles.yml` kini dijadwalkan berjalan
setiap 15 menit selain trigger perubahan release record. Pada retry terjadwal,
planner memilih release `planned` terbaru; bila tidak ada, workflow no-op dan
tidak memilih record `completed` lama. Setelah package target terlihat di npm,
planner menghitung ulang consumer dari dependency graph dan melanjutkan jalur
lockfile PR idempoten yang sudah ada. Retry tidak mengubah status release,
compatibility matrix, atau versi package; semua gate validasi tetap berlaku.

Tes record-selection mencakup planned terbaru, fallback event non-terjadwal,
dan no-op terjadwal tanpa release planned. `workflow:security:test` memeriksa
cadence, serialisasi run, dan pemilihan planned record. Provider proof bahwa
cron menyambung kembali workflow setelah npm publication akan tersedia pada
siklus release `planned` berikutnya; penerbitan npm dengan 2FA tetap tindakan
manual maintainer.

Pemeriksaan provider 2026-12-08 pukul 15:28 WIB mengonfirmasi workflow
berstatus `active`, tetapi daftar run belum menunjukkan event `schedule` sejak
perubahan digabung. Karena itu, trigger cron pertama pun belum provider-tested;
status tersebut tidak boleh dianggap sebagai bukti bahwa jadwal sudah berjalan.

Implementasi tergabung melalui PR
[#558](https://github.com/relgeo/workspace/pull/558), merge commit
`c7de07c020d1fa73d22d366a1462d3f39ca26662`. Required checks PR lulus untuk
`verify`, `public`, serta Flutter conformance dan build Linux/macOS/Windows.
Integration pascamerge pada root tersebut juga lulus di
[#48011736588](https://github.com/relgeo/workspace/actions/runs/48011736588);
Pages tidak perlu dibangun ulang karena permukaan publik tidak berubah.

### Bukti rilis 0.5.5 dan isolasi fixture consumer (2026-12-19)

Rilis Plan 20 memberi stimulus nyata untuk alur lintas repo. Owner menerbitkan
lima paket dengan npm 2FA. Verifikasi registry lulus 12/12, termasuk kecocokan
`gitHead`. PR consumer Playground dan website #12 masing-masing tergabung setelah
CI, lalu gitlink root disinkronkan melalui PR #631 dan #630.

PR #633 mengisolasi tes intake bukti consumer dari lockfile aktif. Kegagalan
sebelumnya muncul saat tes historis mengharapkan versi renderer lama setelah
lockfile maju. Tes baru memakai fixture Git sementara dan memeriksa penolakan
lockfile yang salah. PR #642 mencatat kedua consumer dan bukti registry. Root
Integration [50489192765](https://github.com/relgeo/workspace/actions/runs/50489192765)
lulus, lalu Pages [50489605219](https://github.com/relgeo/relgeo.github.io/actions/runs/50489605219)
lulus beserta smoke publik. Ledger deployment masuk melalui PR #644. Rincian
rilis tercatat di [0.5.5](../releases/0.5.5.md).

Publikasi npm dengan 2FA tetap dilakukan owner. Metadata publikasi dan penutupan
record rilis dicatat secara manual pada siklus ini. Intake bukti consumer,
sinkronisasi gitlink, dan deployment berjalan melalui workflow yang tercatat.
