# Bukti CI main Boolean Plan 19

Bukti ini mencatat CI `push` pada `main` untuk revisi yang dipilih di gitlink kandidat workspace. CI root dan registry publik mempunyai gate terpisah.

| Repo | Revisi main | CI |
| --- | --- | --- |
| spec | `f1c4c961518f717dfe853c4baed996fb5026cf8c` | [Lulus](https://github.com/relgeo/spec/actions/runs/50353036479) |
| geometry | `4945b9d747d94c74c9cfb91ffb46427cd6999dc2` | [Lulus](https://github.com/relgeo/geometry/actions/runs/50352648897) |
| core | `ec9cc49cfaa5e3517b96e7c36af99c18e44a76b8` | [Lulus](https://github.com/relgeo/core/actions/runs/50357228595) |
| renderer-svg | `53f9c29ff0e9803c868cec9f551433586d6367d4` | [Lulus](https://github.com/relgeo/renderer-svg/actions/runs/50362838716) |
| language-service | `3fd71db10d2fbd299e21564c67a5a7e9439a5093` | [Lulus](https://github.com/relgeo/language-service/actions/runs/50353289544) |
| flutter | `09a76f36d112914fda67185fe0813e07d05fc27a` | [Lulus](https://github.com/relgeo/flutter/actions/runs/50357247970) |
| mcp | `e9c9181f4e9e1b80cf4efa90079bc31796a55ff6` | [Lulus](https://github.com/relgeo/mcp/actions/runs/50353306182) |
| playground | `0580a9fcd4f9f0abb96332d92980dfd91d12c477` | [Lulus](https://github.com/relgeo/playground/actions/runs/50364559610) |

Validasi lokal mencakup baseline ketat 87/87, compatibility 301/301, conformance 1.250/1.250, matriks Boolean, dan tes fixture Flutter. Hasil CI workspace untuk kombinasi ini perlu dibaca dari PR workspace.

Gate registry publik masih memerlukan paket Geometry yang memuat ekspor Boolean baru. Publikasi npm dan promosi capability tetap ditunda. [Kegagalan registry pada PR sinkronisasi](https://github.com/relgeo/workspace/actions/runs/50361293260) mencatat batas tersebut.
