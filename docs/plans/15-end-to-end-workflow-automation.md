# Sub-Rencana 15 — Otomatisasi Workflow RelGeo End-to-End

**Status:** Implementasi bertahap sedang berjalan di working tree; belum dipush atau dibuktikan dengan provider run.
**Owner koordinasi:** `relgeo/workspace`
**Owner keputusan:** Agus Made
**Compatibility line:** RelGeo DSL `0.5.x`
**Ruang lingkup:** 12 repository/submodule, child CI, root integration, evidence,
capability-map, deployment readiness, release readiness, dan integrasi SuClos.
**Tinjauan implementasi:** 2026-11-29, root checkout `388d7fa43937b89cb9fe1ccd340b462de20caf7`.
**Graph dependency:** [RelGeo Repository Dependency Graph](../REPOSITORY-DEPENDENCY-GRAPH.md).
**Terkait:** [Master Plan](../MATURATION-MASTER-PLAN.md), [Sub-Rencana 01 —
Cross-Repo Integration Gate](./01-cross-repo-integration-gate.md), [Decision 07 —
Cross-Repo Open Decisions](../decisions/07-cross-repo-open-decisions.md), dan
[Decision 09 — Open Work Recommendations](../decisions/09-open-work-recommendations.md).

## 1. Ringkasan keputusan yang diminta

RelGeo sudah memiliki fondasi otomasi yang cukup besar: tiga child CI mengirim
dispatch tervalidasi untuk sinkronisasi gitlink, root membuka sync PR, root
menjalankan integration gate lokal/publik dan Flutter lintas platform, dan
release/deployment memiliki guard tersendiri. Alurnya belum menyambungkan semua
12 repository, provenance artifact jangka panjang, capability-map, dan SuClos
menjadi satu siklus yang dapat diaudit.

Tinjauan statis awal pada 2026-11-29 menemukan ketidakselarasan freshness:
`HEAD` root adalah
`388d7fa43937b89cb9fe1ccd340b462de20caf7`, sedangkan
[`docs/integration-baseline.json`](../integration-baseline.json) mencatat root
`492c19a875196140fd4a5f86e760153706704e9c` dan gitlink `relgeo.github.io`
`f5af58390b7033c0232a09521cc15a2d4e7f8376` berbeda dari revision manifest
`38ba57c12cb3421c06860c0e86e3a772cd2d8476`. Matrix orkestrasi dan closure report
yang disebut current masih terikat ke root
`296f6881896577bc27f711f27285a07f8dc3bac1`. Ini adalah hasil pembacaan
revision/gitlink, bukan hasil gate baru. Pada implementasi Phase 0, manifest
telah diregenerasi di working tree sehingga seluruh 12 entry child cocok dengan
gitlink dan `rootRevision` mencatat preparation-base revision yang tidak
self-referential. Perubahan ini belum di-commit atau dijalankan di provider;
matrix/closure report lama dan klaim Pages tetap perlu direkonsiliasi sebelum
status evidence dipromosikan.

Rencana ini mengusulkan automation bertahap berikut:

```mermaid
flowchart LR
  child[Eligible child CI succeeds]
  event[Validated dispatch and run provenance]
  pr[Reviewable root sync PR]
  gates[Existing root, public, and Flutter gates]
  ledger[Durable evidence ledger]
  map[Capability-map proposal]
  review[Maintainer review / merge]
  suclos[SuClos task and status adapter]

  child --> event --> pr --> gates --> ledger --> map --> review
  ledger --> suclos
  suclos --> review
```

Automation tidak boleh langsung mengubah status capability menjadi green hanya
karena sebuah job selesai. Setiap promosi harus tetap terikat pada revision,
scope, provenance, dan evidence yang sesuai.

Diagram tersebut menunjukkan target, bukan keadaan saat ini. Dispatch dan sync
PR sudah ada untuk Flutter, Playground, dan MCP; ledger durable serta generator
proposal capability belum ada.

## 1.1 Inventaris implementasi yang ditinjau

| Area | Status pada checkout yang ditinjau | Batas yang diketahui |
| --- | --- | --- |
| Child CI → root dispatch | **Pilot lokal diperbarui** — Flutter, Playground, MCP, dan website memakai workflow `workflow_run` terpisah untuk mengirim event setelah run selesai sukses. | Belum ada provider-run evidence; belum mencakup semua repo yang eligible, dan child artifact dengan digest/gate manifest belum menjadi kontrak standar. |
| Validasi event dan child run | **Sudah ada** — allowlist statis, SHA 40 karakter, branch/workflow/repository, exact run, conclusion, dan SHA checkout diverifikasi. | Belum ada validasi digest artifact child karena dispatch saat ini tidak membawa artifact manifest. Bukti provider live perlu dibedakan dari contract/failure-injection lokal. |
| Root synchronization PR | **Sudah ada, pilot diperluas secara lokal** — update gitlink/baseline, provenance artifact, dan PR reviewable memakai GitHub App. | Belum ada provider-run evidence; policy idempotency dan cakupan semua child masih perlu diselesaikan. PR trigger menjadi pemicu Integration tanpa dispatch duplikat. |
| Root integration | **Sudah ada** — strict/compatibility/conformance, local integration, public registry integration, serta Flutter Linux/macOS/Windows berada di job terpisah. | `public` bergantung pada `verify`, sehingga tidak berjalan mandiri bila `verify` gagal. Job yang tidak applicable belum memiliki satu status summary `not_applicable` lintas seluruh boundary. |
| Website/Pages | **Pilot lokal diperbarui** — build mengonsumsi Playground/spec dari integration baseline root; deploy dilakukan setelah root memicu workflow untuk exact accepted root SHA. | Belum ada provider-run evidence atau ledger deploy; push website hanya menjalankan candidate validation dan mengirim usulan sync setelah sukses. |
| Evidence | **Parsial** — schema report, evidence joiner, class/freshness checks, dan CI artifacts ada. | Artifact CI utama memiliki retention tujuh hari; belum ada ledger append-only tahan lama dengan digest, proof ID, dan `supersedes` untuk seluruh alur. |
| Capability-map | **Parsial** — katalog, audit, reconciliation, matrix, backlog, dan closure checks ada. | Dokumen/status masih dipelihara dan direkonsiliasi; belum ada proposal diff yang dihitung dari evidence ledger. |
| Retry/failure handling | **Sudah ada pada kontrak root** — blocker taxonomy dan retry terbatas diuji. | Ini bukan bukti bahwa SuClos native workflow sudah mengonsumsi atau menegakkan kontrak tersebut. |
| SuClos adapter | **Belum ada di workspace** sebagai adapter runtime. | Evidence dan kontrak terkait SuClos ada di dokumen; implementasi memerlukan owner dan interface pada boundary SuClos/native MCP. |
| Release/deployment | **Sebagian besar sudah ada** — preflight, tarball audit, registry verification, Pages build/smoke. | npm publish tetap manual sesuai kebijakan; evaluasi OIDC menunggu prasyarat release yang telah disetujui. |

Inventory ini adalah tinjauan source/workflow/dokumen pada revision yang
disebutkan, bukan konfirmasi bahwa semua workflow provider telah dijalankan pada
checkout tersebut.

## 1.2 Progress implementasi di working tree

Phase 0 sudah dimulai secara lokal:

- writer baseline kini mendefinisikan `rootRevision` sebagai preparation-base
  revision sebelum manifest ditulis, bukan commit yang memuat manifest;
- baseline synchronization dan cross-surface checker memvalidasi ancestry untuk
  revision tersebut;
- manifest telah diregenerasi dari 12 checkout yang bersih, sehingga setiap
  entry child cocok dengan root gitlink pada checkout ini;
- registry dependency machine-readable telah dibuat, dan gate Integration
  memanggil checker untuk menguji node terhadap `.gitmodules`, edge npm terhadap
  manifest, serta jalur bukti yang terdaftar;
- GitHub App dan Actions variable/secret disiapkan oleh owner; konfigurasi itu
  belum dapat diverifikasi dari checkout lokal atau dibuktikan lewat provider run.
- workflow child-to-root telah dimigrasikan secara lokal ke App token dan
  `workflow_run` completed-success, agar intake tidak mendahului hasil CI final;
- Flutter CI dan desktop release mengambil revisi MCP dari baseline workspace
  terkini, bukan literal child SHA;
- Pages mengambil revisi Playground/spec/site dari baseline workspace, menguji
  push website sebagai kandidat tanpa deploy, dan hanya deploy setelah root
  memicu refresh untuk accepted baseline; workflow Pages tidak lagi memakai
  literal child/root SHA;
- root `Integration` mengirim workflow dispatch Pages dengan exact root SHA
  setelah gate `verify` sukses;
- perubahan kode/workflow ini belum di-commit atau dijalankan di GitHub Actions.

Pekerjaan lokal tersebut menutup bagian utama pilot sinkronisasi child → root →
Pages, tetapi belum menyelesaikan semua tahap rencana. Tetap tersisa verifikasi
provider, konfigurasi protection/owner fast path, perluasan ke seluruh repo dan
consumer, downstream lockfile PR, evidence ledger durable, capability-map
proposal, dan batas integrasi SuClos.

Graph dependency kini memiliki registry machine-readable dan checker pada root
Integration. Workflow lokal sudah mulai memakai graph accepted root baseline;
validasi kontrak dan provider tetap harus dilakukan setelah perubahan tersedia
di setiap repository. Nilai secret tidak dibaca atau ditampilkan.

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
- auto-merge atau auto-promote capability tanpa review dan evidence yang cocok;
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
branch/PR pada root sesuai permission yang disetujui. Capability-map dan SuClos
menerima proposal/evidence, bukan perubahan status green tanpa policy dan
review yang sesuai.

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
root (Flutter, Playground, MCP); perluasan dilakukan berdasarkan dependency dan
nilai validasi, bukan dengan menyalin workflow identik ke seluruh 12 repository.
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
| Organization Actions secret | `RELGeo_AUTOMATION_PRIVATE_KEY` | Dipilih hanya untuk `workspace`, `flutter`, `playground`, dan `mcp` pada pilot; tambah `relgeo.github.io` saat site CI ikut mengirim validated dispatch. |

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

- perubahan tetap masuk melalui PR yang dibuat/ditautkan automation, sehingga
  diff, root revision, evidence, dan hasil gate tercatat;
- jika owner yang terautentikasi memulai atau menyetujui alur, tidak perlu
  meminta approval manusia kedua yang tidak ada pada repository solo-owner;
- auto-merge boleh diaktifkan setelah required CI, revision/provenance checks,
  dan seluruh gate yang berlaku lulus; merge tidak menunggu persetujuan
  tambahan yang redundant;
- status green, artifact/evidence, deployment/public smoke, dan no-drift checks
  tetap wajib sesuai scope. Identitas ditentukan dari aktor provider/API yang
  terautentikasi, bukan dari teks commit author atau payload bebas;
- berlaku hanya pada repository dan aksi yang eksplisit berada dalam owner
  allowlist. PR child/downstream tetap mengikuti owner repository target;
- exception darurat yang melewati required checks atau mem-push langsung ke
  protected branch merupakan tindakan break-glass terpisah, dengan pilihan
  eksplisit, alasan, audit event, dan rekonsiliasi evidence setelahnya; itu
  bukan jalur otomatis normal.

Konfigurasi GitHub dapat menerapkan kebijakan ini dengan bypass khusus PR untuk
rule review dan rule status-check yang tetap required tanpa bypass owner.
Hindari satu bypass administrator yang secara tidak sengaja melewati semua
rule. Opsi dan granularitas perlu diverifikasi pada ruleset/branch protection
tiap repo; GitHub rulesets mendukung bypass actor, termasuk pembatasan
“For pull requests only”, sedangkan aturan protected branch juga memiliki
opsi bypass untuk administrator. Lihat [GitHub ruleset bypass
configuration](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)
dan [protected branch rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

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
beserta boundary-nya. Review perlu menguji dependency `public.needs: verify`:
independent public evidence sebaiknya tetap terkumpul saat local verify gagal,
kecuali ada dependency teknis yang terdokumentasi. Pages deployment yang memakai
pin input terpisah harus menyebut graph/pin yang diuji dan ditautkan ke root
baseline sebelum dianggap bagian dari evidence sync PR.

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

Saat ini root memiliki report dan artifact, tetapi belum ledger durable bersama;
retention artifact CI yang terlihat pada integration workflow adalah tujuh hari.
Tahap ledger harus memilih storage/retention dan melakukan migrasi dari envelope
yang sudah ada. Record baru menggantikan klaim lama melalui `supersedes`;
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

### 6.7 SuClos adapter

Target ini berada di luar implementasi runtime workspace saat ini. SuClos hanya
menerima status/evidence setelah owner SuClos dan workspace menyepakati adapter
contract, permission, dan storage. Adapter harus menerapkan aturan berikut:

- task execution, validation, dan evidence record memiliki correlation ID;
- retry memakai retry budget dan backoff, bukan loop tanpa batas;
- blocker persisten dikonsolidasikan berdasarkan fingerprint;
- `waitingHuman` hanya digunakan untuk keputusan manusia yang konkret;
- `environment_unavailable` menyimpan remediasi dan execution boundary;
- record historis yang `superseded` atau `acceptedByOwner` tetap terlihat tetapi
  tidak dihitung sebagai blocker aktif oleh closure evaluator;
- status goal tidak boleh dipaksa `completed` oleh adapter jika acceptance
  criterion belum memiliki proof yang cocok.

## 7. Ownership dan perubahan repository

| Area | Owner | Perubahan yang direncanakan |
| --- | --- | --- |
| Child CI contract | Masing-masing submodule | Tiga child sudah mengirim dispatch; perluasan/migrasi menghasilkan scope dan artifact evidence yang kompatibel. |
| Event intake/sync | `relgeo/workspace` | Workflow, verifier, concurrency, sync PR, dan policy script sudah ada untuk allowlist terbatas; perlu tutup idempotensi/provider evidence. |
| Root gates | `relgeo/workspace` | Integration, compatibility, fixtures, provenance, release checks, dan local/public boundary sudah ada; perlu graph/freshness reconciliation serta status independent stages. |
| Flutter jobs | `relgeo/flutter` + root workflow | Gate lintas platform ada; Flutter CI dan desktop-release lokal mengambil MCP dari accepted workspace baseline dan memeriksa kesamaan dengan gitlink. Provider run belum dibuktikan. |
| Website/Pages | `relgeo.github.io` + root | Build/provenance/artifact/deployment evidence ada; Pages lokal memakai accepted root baseline, tanpa literal SHA dependency. Refresh dipicu setelah root `verify` sukses. Provider run belum dibuktikan. |
| Consumer lockfile PRs | Root coordinator + owner setiap consumer | Coordinator mengusulkan lockfile PR per repository memakai GitHub App/token berumur pendek dan scope per target; consumer owner mempertahankan review/merge/deploy boundary mereka. |
| Evidence ledger | `relgeo/workspace` | Penyimpanan durable, digest, proof identity, retention, dan supersession; saat ini report/artifact sudah ada tetapi ledger belum. |
| Capability-map | `relgeo/workspace` | Catalog/audit/reconciliation sudah ada; proposal generator dan reviewable diff masih direncanakan. |
| Release readiness | `relgeo/workspace` + `relgeo.github.io` | Preflight, registry verification, Pages provenance/smoke sudah ada; publish tetap manual pada fase ini. |
| SuClos integration | SuClos/native MCP boundary | Adapter runtime memerlukan owner/interface yang disetujui; kontrak retry dan evidence root bukan bukti adapter telah terpasang. |

Setiap perubahan tetap dibuat pada repository pemiliknya. Root hanya merekam
gitlink, manifest, evidence, dan orkestrasi lintas-repo.

## 8. Tahapan rollout

Urutan ini memisahkan fondasi yang sudah berjalan dari gap implementasi. Fase
tidak memberi status green otomatis; perubahan pada child tetap dikerjakan di
repository owner masing-masing.

### Urutan kerja lintas fase

Implementasi mengikuti dependensi berikut. Pada rollout ini owner telah
mengonfigurasi GitHub App serta Actions variable/secret yang tercantum; konfigurasi
itu tetap perlu dibuktikan oleh workflow provider sebelum dianggap operasional:

1. **Petakan kebutuhan per repository.** Turunkan dari graph machine-readable
   repo mana yang membutuhkan secret/variable, permission `GITHUB_TOKEN`,
   GitHub App installation, environment, branch protection, Pages setting,
   required check, dan owner. Catat juga kebutuhan Actions untuk mengakses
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
   melaporkan App dan Actions variable/secret sudah disiapkan; protection rules
   dan provider visibility belum diverifikasi.
4. **Perbarui workflow, gate, dan tooling secara bertahap.** Implementasikan
   kontrak pada satu pilot end-to-end, lalu perluas ke repo/consumer berikutnya
   setelah hasil provider pilot memenuhi acceptance criteria. **Status:** pilot
   child-to-root, Flutter/MCP resolver, dan root-to-Pages sedang diperbarui
   secara lokal; belum ada provider run.
5. **Validasi alur provider nyata dan perluas rollout.** Ikuti event sampai
   sync PR, root gate, downstream PR atau Pages refresh, required checks,
   deployment, serta evidence. Pastikan exact revision tuple dan permission
   tercatat sebelum menyatakan alur itu otomatis. **Status:** belum dilakukan.

Pemetaan kebutuhan adalah bagian Phase 0; keputusan autentikasi dan permission
menjadi prasyarat Phase 2/3; konfigurasi setting dilakukan sebelum workflow
yang bergantung padanya diaktifkan. Pilot dan validasi provider tidak dapat
digantikan oleh contract test lokal.

### Phase 0 — Rekonsiliasi current baseline dan status evidence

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

- pertahankan sync workflow dan sync PR yang sudah ada;
- pastikan setiap registered submodule dapat masuk ke jalur sync yang sama;
  perluas validated child CI saat tersedia, dan gunakan jalur maintainer-review
  untuk child yang belum memiliki workflow CI;
- uji event duplikat/stale, retry run, serta dua revision berbeda untuk child
  yang sama pada provider GitHub Actions;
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
- jangan auto-merge.

**Exit:** satu event/revision menghasilkan satu PR dengan perubahan terbatas;
event yang sama tidak menggandakan side effect; event stale/failed ditolak;
provider run membuktikan path dari child run sampai sync PR. Tidak ada
accepted root revision yang memiliki child gitlink berbeda dari entry
manifest-nya; candidate drift diperbaiki pada sync PR itu, bukan menjadi
failure downstream.

### Phase 3 — Selesaikan graph root gates dan agregasi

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
- putuskan apakah public gate benar-benar bergantung pada local `verify`;
  job independen harus tetap berjalan dan menghasilkan report saat job lain
  gagal;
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

- pilih storage serta retention untuk bukti provider dan artifact, menggantikan
  asumsi bahwa retention tujuh hari cukup;
- tetapkan proof ID, digest content, correlation ID, `supersedes`, owner, scope,
  dan freshness rules dengan kompatibilitas terhadap envelope yang ada;
- hubungkan child run, sync PR, root run, Pages deployment/public smoke,
  release record, dan limitation;
- tolak duplicate proof ID, digest mismatch, revision yatim, serta klaim
  current yang tidak cocok;
- pertahankan data sensitif dan credential di luar ledger/artifact publik.

**Exit:** clean replay dapat merekonstruksi evidence graph; record lama tetap
ada dan record baru hanya menggantikannya melalui supersession yang tervalidasi.

### Phase 5 — Capability-map proposal

- petakan evidence ledger ke capability ID dan acceptance criterion yang
  memiliki owner;
- hasilkan diff proposal pada branch/PR untuk review, bukan mutasi status
  langsung;
- validasi duplicate proof, stale revision, missing owner, status scope, dan
  unsupported promotion;
- jangan menurunkan angka summary atau menyembunyikan residual gap tanpa
  disposition yang diterima maintainer.

**Exit:** proposal dapat direproduksi dari ledger dan tidak mempromosikan status
di luar criterion, scope, atau revision evidence-nya.

### Phase 6 — Integrasi SuClos (bersyarat pada interface eksternal)

- sepakati owner, API/schema, permission, serta lifecycle task/evidence dengan
  owner SuClos/native MCP sebelum implementasi adapter;
- gunakan correlation ID, bounded retry, blocker fingerprint, dan
  supersession/adjudication yang sesuai kontrak yang disetujui;
- pertahankan record historis; jangan membuat task/decision duplikat ketika
  kondisi dan evidence belum berubah;
- closure evaluator membaca proof acceptance criterion, bukan sekadar status
  workflow hijau.

**Exit:** native SuClos dapat menautkan execution, validation, evidence, dan
goal tanpa orphan reference; blocker berulang tidak menghasilkan decision
baru tanpa perubahan kondisi. Jika interface/owner belum tersedia, fase tetap
tertahan sebagai dependency eksternal dan bukan kegagalan RelGeo.

### Phase 7 — Release/deployment readiness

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
| SuClos executor timeout | Simpan attempt dan fingerprint, hentikan retry setelah budget | Retry tanpa batas atau meminta approval berulang |

## 10. Security dan governance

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

Dashboard atau report periodik sebaiknya memuat:

- waktu dari child CI sukses sampai sync PR dibuat;
- jumlah event duplicate, stale, rejected, dan accepted;
- jumlah downstream refresh per accepted root SHA, waktu sampai PR, status
  permission/API, waktu sampai review/merge/deploy, dan consumer yang tertinggal;
- waktu PR sampai root gate selesai;
- pass/fail/unavailable per gate dan per execution boundary;
- jumlah capability proposal yang diterima, ditolak, atau menunggu evidence;
- retry count, blocker fingerprint, dan decision churn SuClos;
- jumlah release candidate nyata, partial publish, dan registry verification;
- freshness evidence per repository dan per capability surface.

Metrik tidak boleh menggantikan evidence. Angka “workflow hijau” tanpa
revision/provenance yang cocok tidak dianggap sebagai health signal yang valid.

## 12. Acceptance criteria rencana

Rencana ini dianggap berhasil diimplementasikan jika:

- root HEAD, seluruh 12 gitlink/checkout, dan baseline sudah direkonsiliasi;
  seluruh status `current` menunjuk pada revision yang sama;
- setiap child yang masuk allowlist menghasilkan evidence contract yang
  tervalidasi, sementara setiap child lain memiliki owner dan disposition
  validation yang eksplisit;
- sync root hanya menerima exact successful SHA dan menghasilkan perubahan
  yang terbatas, dapat direview, serta idempotent pada provider boundary;
- root gate dapat dijalankan dari clean checkout dengan graph yang sama dengan
  graph yang diusulkan dan status eksplisit untuk tiap stage;
- evidence local, canonical, public, unavailable, deferred, dan superseded
  dapat dibedakan tanpa inferensi diam-diam;
- integration/public/Pages/Flutter evidence tidak saling menggantikan secara
  tidak sah;
- perubahan package, spec, MCP, atau Playground tidak berhenti di CI sumbernya:
  seluruh consumer langsung/transitif yang terdaftar di graph memperoleh
  lockfile/pin refresh atau disposition eksplisit dan gate yang sesuai;
- impact closure dihitung dari graph machine-readable yang divalidasi terhadap
  manifest, gitlink, baseline, workflow, dan lockfile; setiap target fan-out
  dapat dijelaskan melalui edge dan gate yang memicunya;
- perubahan accepted graph menghasilkan PR reviewable pada setiap downstream
  consumer yang perlu mengubah lockfile/source config, dengan provenance yang
  mengikat PR tersebut ke root SHA dan tuple dependency accepted; status root
  tidak diklaim sebagai status consumer sebelum PR/check/deploy boundary selesai;
- workflow Pages, Flutter CI, dan Flutter `desktop-release.yml` tidak lagi
  memiliki literal child SHA; semuanya me-resolve exact revision dari accepted
  graph dan merekam hasilnya;
- cross-repository writes memakai identity/token berumur pendek yang dibatasi
  per target dan tidak bypass branch protection; kegagalan permission menjadi
  actionable manual handoff, bukan klaim sukses atau write dengan credential
  alternatif;
- tidak ada consumer workflow yang memelihara child commit SHA atau package
  version set secara manual; revision tepat selalu berasal dari accepted graph
  dan tersimpan pada provenance run;
- artifact yang menjadi dasar klaim memiliki digest, provenance, retention,
  dan supersession record yang dapat diaudit;
- capability-map hanya menerima proposal yang memiliki proof untuk criterion
  yang sesuai dan revision yang cocok;
- event duplicate, stale, failed, missing artifact, dan partial publish
  memiliki failure-injection test;
- jika interface SuClos disetujui dan tersedia, adapter memiliki retry budget,
  blocker fingerprint, correlation ID, dan jalur supersession/adjudication
  yang mempertahankan histori;
- publish npm dan keputusan pengecualian tetap berhenti pada human boundary yang
  eksplisit;
- workflow menyediakan fallback manual yang terdokumentasi dan tidak
  memerlukan reset atau penghapusan histori.

## 13. Keputusan yang masih perlu ditinjau maintainer

GitHub Actions adalah provider yang dipakai workflow canonical root dan child
saat ini; belum ada kebutuhan terverifikasi untuk adapter provider kedua.
Pertanyaan berikut masih memerlukan keputusan atau owner:

1. Berapa retention untuk workflow artifact dan evidence ledger, dan storage
   mana yang menjadi source of truth setelah retention CI berakhir?
2. Apakah capability-map proposal selalu berupa PR review maintainer? Draft ini
   merekomendasikan PR; auto-merge/auto-promotion tetap di luar scope.
3. Apa TTL dan retry budget provider untuk child event dan root gate, serta
   bagaimana aturan ini dipetakan ke kontrak retry root yang sudah ada?
4. Kapan `deferred` dapat diterima sebagai closure exception, dan siapa yang
   berwenang menyetujuinya?
5. Siapa owner/interface SuClos yang akan menyetujui contract adapter dan
   permission boundary? Tanpa itu, Phase 6 tetap dependency eksternal.
6. Di mana ringkasan periodik disimpan: root docs, CI artifact, atau layanan
   observability? Pilihan ini tidak boleh menggantikan ledger sebagai proof.
7. Siapa owner operasional GitHub App, siapa yang mengelola instalasi/rotasi,
   dan repository mana yang boleh dipasang? Rencana merekomendasikan App
   berumur pendek dan scope per target; nama owner serta batas instalasi perlu
   disepakati.
8. Apakah consumer downstream dapat menerima PR otomasi dari App tanpa
   mengubah CODEOWNERS/required-review policy mereka? Setiap repository owner
   harus menyatakan target branch, required checks, reviewer, dan jalur manual
   jika app PR tidak didukung.
9. Untuk Pages refresh, workflow event mana yang menjadi entry point yang
   diizinkan, dan bagaimana repo site memvalidasi bahwa root SHA pemicu memang
   accepted (misalnya lookup API root/baseline dengan credential read-only)?
   Payload SHA saja tidak cukup sebagai bukti accepted graph.
10. Edge non-package mana yang menjadi sumber registry graph machine-readable,
   dan siapa owner perubahan registry serta generator Mermaid/matriksnya?
11. Apakah GitHub menyediakan organization Actions secret yang dapat dibatasi
    ke child tepercaya pada allowlist dispatch? Jika tidak, rencana menggunakan
    repo secret per child dengan scope serupa; implementation owner memverifikasi
    ini saat Phase 0/2 tanpa meminta user memilih pola otomasi lain.
12. Apakah owner fast path berlaku untuk seluruh repository yang dimiliki,
    hanya root workspace, atau juga PR consumer/deployment? Rekomendasi draft:
    tanpa approval kedua untuk owner yang terautentikasi dan auto-merge hanya
    setelah seluruh required gates lulus; bypass gate tetap break-glass.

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
   sebagai evidence `current`; perbarui gitlink/baseline melalui PR root yang
   direview.
4. Jalankan root integration/public/Flutter gate sesuai scope.
5. Catat evidence dan capability proposal secara eksplisit.
6. Lakukan publish npm atau keputusan exception hanya setelah preflight dan
   approval manusia yang relevan.

Fallback ini bukan jalur yang berbeda secara semantik; ia adalah implementasi
manual dari kontrak yang nantinya akan dijalankan automation.

## 15. Langkah setelah review dokumen

Dokumen ini tidak dengan sendirinya membuat goal, task, commit, push, publish,
atau perubahan status capability. Setelah maintainer meninjau dan menyetujui
arah:

1. Bekukan keputusan pada bagian 13.
2. Buat goal implementasi induk dengan acceptance criteria tingkat goal.
3. Pecah pekerjaan berdasarkan phase dan repository owner, bukan per file.
4. Jalankan Phase 0: rekonsiliasi baseline/evidence, inventarisasi kebutuhan
   setting setiap repo, dan tetapkan graph machine-readable.
5. Putuskan pola autentikasi/permission sebelum membuat atau menyebarkan
   credential; dokumentasikan owner, scope, dan fallback.
6. Terapkan setting repo yang diperlukan sebelum mengaktifkan workflow yang
   memakainya.
7. Pilot satu alur end-to-end pada child yang sudah memiliki dispatch; perbarui
   workflow/gate, validasi provider path nyata, lalu perluas berdasarkan hasil.
8. Bangun ledger sebelum mengaktifkan generator proposal capability-map.
9. Mulai Phase 6 SuClos hanya setelah interface dan owner eksternal disepakati;
   ukur hasil pilot sebelum mengizinkan mutation ke status/goal.

