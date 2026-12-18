# Bukti CI kandidat Boolean

**Batas bukti:** [CI integrasi kandidat, attempt 1](https://github.com/relgeo/workspace/actions/runs/50308434722/attempts/1), root `ca30f026c012ff6dd666b11080efaffe37ee3952`. Graph dibentuk dari head PR terbuka yang sejalan pada saat job dimulai. Gitlink dan baseline hanya diubah pada checkout runner. Artifact `coordinated-candidate-evidence` mencatat graph dan laporan gate.

| Pemeriksaan | Hasil |
| --- | --- |
| Gate integrasi sumber kandidat Linux | 40/40 lulus |
| Conformance bersama | 1.250 assertion pada 54 fixture lulus |
| Flutter Linux, tanpa golden | Lulus |
| Stress TypeScript dan Flutter | Masing-masing 288 kasus lulus |

Revisi kandidat pada run tersebut:

| PR | Revisi |
| --- | --- |
| [playground #10](https://github.com/relgeo/playground/pull/10) | `a9cf3dca336a3f64ea794d5eb3f4a02a7a7488ad` |
| [spec #2](https://github.com/relgeo/spec/pull/2) | `9f67dd0aecf6a85362f590dc986ed4c0da1f2ccf` |
| [core #1](https://github.com/relgeo/core/pull/1) | `e837b46a029177fad157cc581e5c4a9cd1fdc81f` |
| [geometry #1](https://github.com/relgeo/geometry/pull/1) | `af831cc8cb7aacdb827878f75586fad3b81ee3e8` |
| [language-service #1](https://github.com/relgeo/language-service/pull/1) | `8c6646f037fa6af034a86d1c270ccae6ca91f2af` |
| [renderer-svg #4](https://github.com/relgeo/renderer-svg/pull/4) | `53c04ea939db0a4d2f3546861e71329876cc4db4` |
| [flutter #5](https://github.com/relgeo/flutter/pull/5) | `e7141a986516548f93325c41eed2aab148539933` |
| [mcp #3](https://github.com/relgeo/mcp/pull/3) | `a6efb8083d1729b71094f6766a4a7af4d8ede89b` |

Setelah run ini, Core, Renderer, dan Playground menyesuaikan workflow CI. Geometry juga mempertahankan sampling lama saat toleransi tidak diberikan, dan contoh regresi Core dibuat mandiri selama fixture root bergulir. Simulasi Core lama dengan Geometry baru lulus 592/592; Core baru dengan fixture root lama lulus 602/602. Hasil pengujian head terbaru tersedia di [Checks PR root](https://github.com/relgeo/workspace/pull/574/checks).

[Gate root biasa](https://github.com/relgeo/workspace/actions/runs/50308434519) tetap gagal pada graph gitlink lama. Gate registry publik memerlukan rilis paket yang ditunda pemilik. Hasil kandidat belum membuktikan sinkronisasi `main`, publikasi npm, deployment, atau promosi capability.
