# Bukti CI kandidat Boolean

**Batas bukti:** [CI integrasi kandidat, attempt 2](https://github.com/relgeo/workspace/actions/runs/50311217723/attempts/2), root `48dee345b070c9f5129cfcb9bd230053e7fd7997`. Graph dibentuk dari head PR terbuka yang sejalan pada saat job dimulai. Gitlink dan baseline hanya diubah pada checkout runner. Artifact `coordinated-candidate-evidence` mencatat graph dan laporan gate.

| Pemeriksaan | Hasil |
| --- | --- |
| Gate integrasi sumber kandidat Linux | 40/40 lulus |
| Conformance bersama | 1.250 assertion pada 54 fixture lulus |
| Flutter Linux, tanpa golden | Lulus |
| Stress TypeScript dan Flutter | Masing-masing 288 kasus lulus |

Revisi kandidat pada run tersebut:

| PR | Revisi |
| --- | --- |
| [playground #10](https://github.com/relgeo/playground/pull/10) | `48f8a57b8de7a979408cab7f77e38d30d4334a83` |
| [spec #2](https://github.com/relgeo/spec/pull/2) | `9f67dd0aecf6a85362f590dc986ed4c0da1f2ccf` |
| [core #1](https://github.com/relgeo/core/pull/1) | `edbbe0bc25bd38d1b6c9910219b52f6406498ae5` |
| [geometry #1](https://github.com/relgeo/geometry/pull/1) | `70194f325b42da65631b070ce75dd8fc35ebb19e` |
| [language-service #1](https://github.com/relgeo/language-service/pull/1) | `8c6646f037fa6af034a86d1c270ccae6ca91f2af` |
| [renderer-svg #4](https://github.com/relgeo/renderer-svg/pull/4) | `6bc00ab5332a6ebc3600bea7c38dfdcd490262c1` |
| [flutter #5](https://github.com/relgeo/flutter/pull/5) | `e7141a986516548f93325c41eed2aab148539933` |
| [mcp #3](https://github.com/relgeo/mcp/pull/3) | `a6efb8083d1729b71094f6766a4a7af4d8ede89b` |

CI ini mencakup perbaikan kompatibilitas sampling Geometry, contoh regresi Core yang mandiri, dan workflow child yang menguji graph kandidat sejalan. Simulasi Core lama dengan Geometry baru lulus 592/592. Core baru dengan fixture root lama lulus 602/602.

[Gate root biasa](https://github.com/relgeo/workspace/actions/runs/50311217712) tetap gagal pada graph gitlink lama. Gate registry publik memerlukan rilis paket yang ditunda pemilik. Hasil kandidat belum membuktikan sinkronisasi `main`, publikasi npm, deployment, atau promosi capability.
