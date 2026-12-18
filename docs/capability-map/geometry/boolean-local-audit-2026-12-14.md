# Boolean Local Audit — 2026-12-14

**Status:** audit source dan bukti lokal diperbarui untuk Rencana 19. Ini bukan
promosi capability, bukti CI, atau bukti deployment.

## Pembaruan batas topology 2026-12-18

Uji tambahan menemukan celah dan tumpang tindih tipis di bawah tolerance
belum diperlakukan sebagai sentuhan. Geometry dan Flutter kini menyelaraskan
kontur yang berjarak hingga `1e-7` sebelum clipping. Kasus sisi sejajar,
sisi miring, dan sentuhan titik diuji dalam kedua urutan operand. Uji juga
memastikan irisan kecil di atas batas dapat dipakai kembali. Perhitungan luas
ring memakai origin lokal untuk mengurangi kehilangan presisi.

Canvas dan SVG Flutter kini memproyeksikan mirror `x`, `y`, dan `both` sesuai
transformasi geometri. Geometry **134/134** dan suite Flutter penuh **447/447**
lulus. Matriks 600 hasil, 100 kasus komposisi,
21 batas sentuhan, serta stress 288 kasus per engine lulus. Gate integrasi lokal
**38/39** dengan baseline strict tertahan oleh tujuh submodule yang berubah.
Lihat [rekonsiliasi lokal](./boolean-reconciliation-local-2026-12-18.md) untuk
batas bukti serta perbedaan urutan pipeline transformasi yang masih terbuka.

## Pembaruan bukti lokal 2026-12-18

- Suite Flutter lulus **420/420** non-golden dan **23/23** golden. Tujuh timeout
  lama terjadi karena contoh bawaan memakai `shapes` pada `subtract`. Contoh
  kini memakai `base`/`tools` dan kompilasi awal tidak menunggu preferensi.
- Matriks 600 hasil dan stress 288 kasus lulus pada TypeScript dan Flutter.
  Stress menjalankan dua proses baru per engine, membandingkan permutasi,
  topology, luas, dan batas kontur. Sebanyak 18 kasus per engine menghasilkan
  `HOLE_OUTSIDE_BOUNDARY` sesuai perbandingan lintas engine.
- XOR dengan hole yang bertemu pada junction menemukan perbedaan hasil antar
  engine. Pemisahan wajah terisi kini diuji pada enam permutasi. Batas hole
  tepat `1e-7` juga diuji bersama dengan jarak di bawah dan di atasnya.
- Geometry **126/126**, Core **598/598**, root conformance **1213/1213** pada 53
  fixture, analisis Dart terkait, snapshot spec, dan vocabulary check lulus.
- Adapter MCP diuji dengan resolver Flutter untuk 31 batas matriks dan 13
  fixture runtime Boolean. Handler disediakan oleh tes. CLI dan worker
  memeriksa code, path, dan fase sesuai batas normalisasi masing-masing.
- Benchmark TypeScript lokal tanpa beban pengujian paralel menghasilkan median
  13/65/644 ms untuk radius 10/1.000/10.000 mm. Waktu bergantung mesin.
- Gate lokal lulus **38/39 tahap**. Baseline strict menolak tujuh worktree
  submodule yang masih berubah. Seluruh gitlink cocok dengan manifest. Tes
  browser **34/34** lulus dengan satu worker setelah kegagalan peluncuran Chrome
  akibat validasi tanda tangan macOS pada percobaan paralel. Laporan tersedia di
  `.local/boolean-integration-local-2026-12-18.json`.

Catatan audit di bawah merekam status sebelumnya. CI lintas platform, host MCP
nyata, publikasi, dan promosi capability tetap memerlukan bukti terpisah.

**Workspace HEAD saat audit:** `e237a69`.
**Shared fixture baseline:** 46 fixtures; root conformance lulus **1.035/1.035**
pada 2026-12-14. Playground package test lulus **153/153** pada 22 test files.
Flutter full suite menyelesaikan 392 tes dan mencatat 7 timeout `pumpAndSettle`
di test UI/window. Boolean shared conformance dan diagnostic-specific tests
yang dijalankan terpisah lulus 14/14. Ini bukan bukti Boolean parity gagal,
tetapi full Flutter suite belum hijau.
Snapshot spec Flutter disinkronkan dari 35 dokumen dengan SHA-256
`ddfd98b4cbddb98beb56f37234aa0024a2c4d384a13a7ae79ff817289cca7297` setelah
amendemen keputusan curve/topology.

## Ruang lingkup bukti

Audit ini membedakan empat hal:

1. **Source/API:** perilaku yang tampak di source checkout saat audit.
2. **Local tests/fixtures:** perilaku yang benar-benar dijalankan oleh tes lokal
   atau shared fixture yang tercatat di atas.
3. **CI/public:** hasil workflow hosted, capability promotion, rilis, dan
   deployment. Semua ini sengaja ditunda ke thread lain sesuai arahan pemilik.
4. **Historical claims:** matriks atau audit lama yang masih menyebut batas
   rectangle-only. Dokumen tersebut tidak otomatis menjadi bukti untuk checkout
   saat ini; rekonsiliasinya dicatat sebagai pekerjaan Stage 6 Rencana 19.

Workspace memiliki perubahan lokal saat audit. Marker `m` menunjukkan submodule
yang worktree-nya berubah dari gitlink workspace; ia tidak menyatakan perubahan
tersebut sudah dipublikasikan.

| Submodule | Gitlink revision | Worktree berubah |
|---|---|---|
| `cli` | `27aead6df31c3650ccdd76c6b14e30b69b6a30ce` | tidak |
| `core` | `f1ca69c7f8616d5057940dc90ae41f57a3291642` | ya |
| `flutter` | `5defac8f51bb62d957912baf800090fd58962479` | ya |
| `geometry` | `09c83cc56d7f99c6525b5b4db521e82f9db2cdcc` | ya |
| `language-service` | `43b7b39b6853c5e5b7b2d01939f4ae3f804b677e` | ya |
| `mcp` | `9a96f8767de9fcc6f66faa78435198c81d64610b` | ya |
| `playground` | `625463993d8f6f3daf8a92e57e7b741031eb6f86` | ya |
| `relgeo.github.io` | `939585650f88c8074207a46e5dff838f9088626a` | tidak |
| `remark-relgeo` | `9e048b178f72aa6f2743efc79fda7a02f16b8c58` | tidak |
| `remark-relgeo-hl` | `a79dfbad546e29916cfcc3d5668838e89b2c2412` | tidak |
| `renderer-svg` | `5f6b4736561789a6dcaee1cc710d85c5361b631d` | tidak |
| `spec` | `85e0b0390686d50b311f23d1db3727a43b3da952` | ya |

## Dependency and responsibility map

| Surface | Boolean responsibility found in current source | Local evidence and boundary |
|---|---|---|
| `spec` | Geometry 16.4 defines accepted closed shapes, four operations, n-ary semantics, `multi`/`single`/`pick`, invalid/empty errors, self-intersection for every outer/hole ring, and canonical island ordering. | Normative source; Flutter snapshot was just synchronized. Spec changes themselves do not prove every consumer or published docs are current. |
| `geometry` | `normalizeClosedShape` converts rect/circle/ellipse/polygon/closed path/Boolean/clone into closed rings with holes; normalizes winding/order, validates topology, and feeds Clipper engine union/subtract/intersect/xor. | `geometry/src/boolean/`, `geometry/src/__tests__/boolean.test.ts`; fixture boundaries 34–46. Curve sampling and general numeric error bounds remain unsettled; fixture 38 is a tested point, not a general guarantee. |
| `core` | Validator validates Boolean shape/operation/references/holes/result selection. Resolver normalizes operands, executes geometry, maps diagnostics, and builds resolved collection/island output, bbox and anchors. | `core/src/validator.ts`, `core/src/resolver/primitives/shapes.ts`; core tests and shared fixtures. Acceptance coverage is broader than the old rectangle-only summary but is not the full operation × shape × role matrix. |
| `renderer-svg` | Serializes resolved Boolean output as closed SVG path and semantic projection; does not calculate Boolean geometry. | `renderer-svg/src/primitives.ts`, `renderer-svg/src/semantic.ts`; root fixtures check semantic output. No new renderer Boolean engine is needed. |
| `language-service` | Supplies structural schema, completion, highlighting/tokens and diagnostics for Boolean syntax; does not resolve geometry. | `language-service/src/schema.ts`, `completions.ts`, `tokens.ts`; shared fixtures check parse/semantic-token behavior. Runtime engine errors belong to Core/Flutter; the language service is not an independent geometry parity implementation. |
| `cli` | Delegates compile/validate to Core and emits renderer output; exposes resolver diagnostic codes. | `cli/src/index.ts`, CLI unit tests and root fixture runner. It is a consumer boundary, not a second Boolean engine. |
| `playground` | Uses the TypeScript authoring/worker path and preview renderer. Active Boolean CSG example now declares DSL v0.5 and demonstrates union, subtract, intersect, and xor. | `playground/src/examples.ts`, `playground/src/assets/examples/basics/v05_boolean_csg.yaml`, `worker.test.ts`; all 153 Playground package tests pass. This does not prove hosted doc-site has deployed the current Playground revision. |
| `flutter` | Has a native Clipper2 engine, operand normalizer, resolver validation/result selection and native rendering/SVG projection. It implements its own Boolean pipeline rather than consuming `renderer-svg`. | `flutter/lib/src/geometry/clipper_boolean.dart`, `flutter/lib/src/core/resolver.dart`, geometry and painter/export helpers; shared fixtures and Flutter tests are the parity boundary. Host CI and MCP-host end-to-end remain deferred. |
| `remark-relgeo` | Parses and renders documentation code previews using the TypeScript compiler/renderer path; maps Boolean errors to preview diagnostics. | `remark-relgeo/src/index.ts` and root fixture path. Does not own geometry. Public docs deployment is deferred. |
| `remark-relgeo-hl` | Recognizes `boolean` syntax as a language token only. | `remark-relgeo-hl/src/render.ts`; audit-only, no geometry resolver. |
| `relgeo.github.io` | Hosts docs/playground presentation; consumes built/documented artifacts, not a Boolean engine. | No implementation change indicated by this local audit. Actual published-page revision and live rendering are public/deployment evidence and deferred. |
| `mcp` | Does not compute Boolean geometry. Its authoring validation adapter forwards input to a validator host and preserves structured diagnostics/provenance. | `mcp/test/authoring_pipeline_test.dart` covers pipeline-level preservation; it is not an end-to-end invocation of the Flutter validator host. Host integration is deferred. |
| Workspace fixtures/gates | Owns canonical fixture manifest, adapters, semantic comparison, diagnostics checks and cross-surface local runner. | `fixtures/manifest.json`, `scripts/run-conformance-fixtures.mjs`, Flutter adapters, diagnostic contract check. Current local result: 1.035/1.035 across 46 fixtures; no claim about hosted CI. |

## Findings that constrain the claim

- Active spec now defines deterministic canonical island ordering, and fixture
  37 tests operand permutation parity for TypeScript and Flutter on
  `intersect`, `xor`, and `subtract.tools`.
- Fixtures 34–39 cover selected positive operation, shape, hole, curve, clone,
  scale, and topology cases; fixtures 40–46 cover selected error boundaries.
  They do **not** complete every `operation × shape type × operand role ×
  topology × result mode` combination.
- Local shared conformance currently exercises Core/CLI and declared adapters;
  passing this runner is not the same as hosted CI, published capability rows,
  or deployment evidence.
- Flutter implements geometry and projection independently. Passing shared
  fixtures is evidence only for their declared cases; it does not establish
  untested numeric tolerance or universal engine parity.
- `geometry`, `core`, `flutter`, `language-service`, `mcp`, `playground`, and
  `spec` worktrees are dirty relative to the recorded gitlinks. The audit records
  the workspace snapshot so it cannot be mistaken for published revisions.
- Several capability matrices and historical audits still state that only
  rectangle `intersect`/`subtract` is active. They are not silently rewritten
  here as a promotion. Stage 6 must reconcile those records against the approved
  fixture boundary and update the claims with reviewable evidence.
- Pemilik menyetujui dua amendemen normatif tambahan pada 2026-12-14:
  adaptive curve approximation dengan jarak Hausdorff maksimum `0.01 mm`, serta
  hole strict-inside dengan `booleanTopology = 1e-7` unit scene. Aturan sudah
  masuk Geometry 16.4/Core 5.5/error model; cross-engine implementation dan
  fixtures untuk boundary baru masih terbuka.

## Actions already completed locally

- Synchronized the Flutter bundled spec snapshot after the amendment to
  Geometry 16.4.
- Replaced the stale v0.4 Playground Boolean example with an active v0.5 example
  for all four operations and added a worker preview regression test.
- Confirmed local Playground package tests (153/153), root conformance
  (1.035/1.035 across 46 fixtures), Flutter diagnostic catalog integrity, and
  language-spec vocabulary checks. The snapshot check passed after sync.

## Deferred to a separate workflow thread

Hosted CI, CI evidence collection, capability promotion across canonical
matrices, submodule publication/gitlink advancement, release, doc-site build and
deployment are intentionally not part of this local audit completion.
Timeout `pumpAndSettle` yang tercatat pada audit awal telah ditelusuri dan
diperbaiki melalui contoh awal Workbench. Hasil suite terbaru tercantum pada
pembaruan bukti lokal di atas.
