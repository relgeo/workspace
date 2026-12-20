# Rencana 21 — Kontrak dan Konformansi Fungsi Ekspresi

**Status** Implementasi dan verifikasi lokal selesai untuk cakupan yang diuji. Bukti CI hosted dan publikasi mengikuti proses Rencana 15.

**Versi DSL** `0.5`

**Koordinasi** `relgeo/workspace`

**Terkait** [Indeks ekspresi](../../spec/id/syntax/12-expressions.md), [Query geometri](../../spec/id/geometry/20-geometry-queries.md), [Collection](../../spec/id/geometry/19-collections.md), [Matriks audit](../audits/21-expression-functions.md), [Rencana 15](./15-end-to-end-workflow-automation.md), [Rencana 20](./20-offset-and-sweep-2d.md).

## 1. Tujuan dan cakupan

Lengkapi kontrak seluruh fungsi ekspresi aktif, cocokkan spec dengan implementasi dari kedua arah, lalu buktikan perilakunya melalui fixture yang sama pada Core TypeScript dan Flutter. Indeks ekspresi harus menunjuk kontrak normatif yang lengkap. Nama yang tercantum di spec harus dapat digunakan sesuai kontrak, dan fungsi yang diterima runtime harus tercatat di spec atau diklasifikasikan secara eksplisit sebagai internal.

Audit mencakup parser dan evaluator, resolusi serta dependency graph, tipe dan satuan, diagnostik, dokumentasi, language service, snapshot Flutter, dan surface pengguna yang mengonsumsi hasilnya. Renderer dan editor diperiksa sesuai perannya sebagai konsumen, termasuk ketika hasil fungsi dipakai dalam geometri atau tampilan. Implementasi fungsi tetap berada pada evaluator yang digunakan masing-masing surface.

Rencana ini tidak menambah fungsi baru untuk memperluas DSL, tidak mengubah versi DSL, dan tidak melakukan publikasi npm. Perubahan perilaku yang diperlukan untuk memenuhi kontrak v0.5 dicatat beserta dampak kompatibilitasnya. Publikasi dan promosi capability mengikuti alur Rencana 15 setelah bukti tersedia.

## 2. Baseline audit awal

Audit dilakukan pada root `4c0ebb265f84cdcf9c4c451b2dbec0e43a6b956b`, spec `18b1615cff0fc5caa1a6d1ea4062cd8c2fcd7393`, Core `9f399b8e27cbbbdaceaf0e13d666b286907a06c8`, dan Flutter `142943b2c78c1a8bff3efe6b898d8b002e21fa00`. SHA ini mencatat bukti audit awal. Validasi selanjutnya menggunakan revisi yang sedang diuji.

### 2.1 Inventaris awal

Bab 12 menyatakan merangkum semua fungsi. Inventaris runtime awal berisi 43 nama, termasuk tiga fungsi collection yang dihubungkan melalui resolver. Sebagian kontrak sudah normatif di bab lain.

| Kelompok | Nama fungsi | Ada di bab 12 |
| --- | --- | --- |
| Matematika | `min`, `max`, `abs`, `clamp`, `round`, `floor`, `ceil`, `sqrt`, `sin`, `cos`, `tan` | Ya |
| Matematika | `pow` | Belum. Operator `^` sudah tercantum, kontrak fungsi `pow` belum ditemukan di spec aktif. |
| Geometri | `distance`, `length`, `perimeter`, `bbox`, `width`, `height`, `minX`, `maxX`, `minY`, `maxY`, `midpoint`, `polar`, `angleBetween`, `pointAt`, `project`, `reflect` | Ya |
| Geometri | `area`, `intersection`, `closestPoint`, `tangentAt`, `normalAt`, `frameAt`, `tAtLength`, `toWorld`, `toLocal` | Belum. Kontrak utama ada di bab 20. |
| String | `concat`, `format`, `charAt` | Ya |
| Collection | `count`, `first`, `last` | Belum. Kontrak utama ada di bab 19. |

Total awal 30 nama tercantum di bab 12 dan 13 belum tercantum. Nama `nearest` dan `farthest` adalah bentuk selector di dalam `intersection`, bukan fungsi global. `index` juga perlu diperiksa dalam konteks selector. Operator `^` dan `%` termasuk audit semantik ekspresi, terpisah dari hitungan nama fungsi.

Sumber implementasi utama ada di `core/src/evaluator.ts`, `core/src/resolver/eval-context.ts`, `core/src/constants.ts`, `flutter/lib/src/core/evaluator.dart`, `flutter/lib/src/core/resolver.dart`, dan `flutter/lib/src/core/graph.dart`. `language-service/src/completions.ts` memuat daftar completion matematika, geometri, dan collection. Kelengkapan semua registry dan konsumennya perlu diuji dari kedua arah pada Tahap 0.

### 2.2 Temuan yang direproduksi

Contoh berikut diuji melalui resolver dokumen TypeScript dan Dart secara lokal. Hasil menunjukkan perilaku saat audit, termasuk perbedaan yang belum dicakup tes yang sudah lulus. Contoh memakai `P = (5,7)`, garis `L` dari `(0,0)` ke `(10,0)`, lingkaran `C` berpusat `(5,0)` berjari-jari 5, dan persegi panjang `R` berukuran 10 × 20.

| ID | Bukti atau pengamatan | Tindak lanjut |
| --- | --- | --- |
| F01 | `tAtLength(E, 5)` pada elips `rx=10`, `ry=2` memberi `t≈0,157478` di Core dan `t≈0,118996` di Flutter. Integrasi independen dari sudut nol memberi panjang sekitar 5,00009 dan 3,13203. | Perbaiki panjang parsial elips dan uji inversi panjang terhadap parameter. `pointAt` elips memakai parameter sudut. |
| F02 | `closestPoint(L,P)` mengembalikan `P` pada kedua runtime, sedangkan contoh bab 20.14 menempatkan lintasan dahulu. `closestPoint(P,L)` memberi `(5,0)`. | Selaraskan urutan spec dengan pemanggilan yang menghasilkan proyeksi, dan tolak tipe argumen yang terbalik. |
| F03 | `toWorld(P,R)` dan `toLocal(P,R)` berhasil di Core. Flutter gagal mengekstrak `ResolvedPoint`. | Dukung referensi point dan ekspresi point pada kedua konversi, termasuk transformasi bertingkat. |
| F04 | `pointAt(L,-0.1)`, `tangentAt(L,-0.1)`, dan `normalAt(L,1.1)` ditolak Core tetapi dipotong ke ujung lintasan oleh Flutter. | Terapkan batas `[0,1]` sebelum query dan samakan diagnostik. `frameAt` juga perlu diuji pada batas yang sama. |
| F05 | `round(-1.5)` menghasilkan `-1` di Core dan `-2` di Flutter. `-5 % 3` menghasilkan `-2` dan `1`. | Tetapkan aturan pembulatan dan sisa yang sama untuk kedua host. |
| F06 | `format("R={}",7)` tidak mengganti placeholder di kedua runtime. `format("R={0}",7)` menghasilkan `R=7` di Core dan `R=7.0` di Flutter. Contoh bab 12 memakai `{}`. | Selaraskan sintaks placeholder dan konversi string, termasuk `concat`. |
| F07 | `true ? 1 : 2` dan `false` gagal sebagai identifier tak dikenal pada kedua runtime. Spec tipe memuat literal boolean. | Audit literal dan graph dependensi, lalu uji boolean melalui dokumen. |
| F08 | `abs()` dan `pow(2)` menghasilkan `0` dan `1` di Core, sementara Flutter melempar `RangeError`. `sqrt(-1)` menghasilkan NaN di kedua evaluator. | Validasi arity, tipe, domain dan hasil numerik sebelum nilai masuk ke geometri atau serialisasi. |
| F09 | `distance(L,C)` diterima kedua runtime walaupun bab 20.1 mensyaratkan dua point. | Cegah konversi implisit objek menjadi pusat untuk signature yang mensyaratkan point. Audit seluruh helper konversi. |
| F10 | `intersection(L,C,{index: 0})` diterima Core dan ditolak Flutter. `index(0)` ditolak keduanya, sementara bab 20.18.2 mencantumkannya. | Pilih dan uji bentuk selector DSL yang didukung, batas indeks, dan error lintas host. |
| F11 | Pada `derived: {result: "count(nums)"}` dengan `constants: {nums: [2,5,9]}`, Core gagal dengan `UNKNOWN_FUNCTION`. `first(nums)` dan `last(nums)` juga gagal. Flutter menghasilkan 3, 2, dan 9. Fungsi ini bekerja pada collection objek di pengujian Core yang ada. | Audit jalur evaluasi scalar awal di `core/src/resolver/values.ts` yang belum memasang hook `callFunction`. Uji array konstanta, collection objek, dan hasil fungsi bertingkat pada kedua jalur. |
| F12 | Daftar completion language service memuat matematika, geometri, dan collection. Pada `language-service/src/completions.ts`, daftar fungsi tersebut belum memuat `concat`, `format`, dan `charAt`. Registry graph Core dan Dart juga memiliki cakupan nama yang berbeda. | Lengkapi completion dan uji pengenalan nama fungsi pada graph. Periksa dampak pada identifier pengguna sebelum menyimpulkan adanya siklus palsu. |

Pemeriksaan awal yang lulus meliputi 157 tes Core pada tujuh berkas terkait, 22 tes Flutter pada dua berkas, 88 tes language service, `language-spec:check`, dan `spec:snapshot:check`. Probe dokumen menjalankan satu contoh untuk masing-masing dari 43 nama pada kedua host. Tujuh contoh berbeda hasil atau gagal pada salah satu host, termasuk konversi string, koordinat, dan collection. Probe batas mencakup 22 ekspresi tambahan per host dan kasus elips terpisah. Kesamaan hasil contoh awal belum membuktikan seluruh kontrak.

## 3. Kontrak yang harus dilengkapi

### 3.1 Inventaris normatif

Bab 12 menjadi indeks lengkap 43 nama di atas, dengan tautan ke kontrak rinci yang sudah normatif. Bab 19 tetap memiliki semantik collection dan bab 20 tetap memiliki semantik query geometri. Dokumentasikan `pow` secara eksplisit dan hubungannya dengan `^`. Hindari dua definisi yang dapat berbeda untuk fungsi yang sama.

Untuk setiap fungsi, catat nama peka huruf besar-kecil, signature, jumlah argumen, tipe dan satuan masukan, tipe hasil, domain, batas, urutan hasil, serta kondisi gagal. Cantumkan contoh valid dan tidak valid. Tetapkan apakah argumen menerima ekspresi, referensi objek, nilai turunan, collection, atau selector. Periksa pula bentuk akses field hasil seperti `bbox2d` dan `frame2d`.

| Kelompok | Kontrak yang harus dinyatakan |
| --- | --- |
| `min`, `max`, `abs`, `clamp`, `round`, `floor`, `ceil`, `sqrt`, `pow` | Arity tetap atau variadik, tipe numerik dan satuan yang sah, pembulatan, domain pangkat dan akar, serta nilai non-finite. |
| `sin`, `cos`, `tan` | Masukan angle, konversi unit sudut ke radian internal, hasil number, dan batas domain numerik. |
| `distance`, `midpoint`, `angleBetween`, `polar` | Point dan tipe unit yang diwajibkan, tipe hasil, titik berimpit, arah sudut dan orientasi. |
| `length`, `perimeter`, `area` | Jenis geometri yang sah, lintasan terbuka atau tertutup, hole, transformasi, satuan panjang atau luas, dan pendekatan deterministik. |
| `bbox`, `width`, `height`, `minX`, `maxX`, `minY`, `maxY` | World-space bounds, field `bbox2d`, satuan hasil, orientasi sumbu, serta objek tanpa bounds. |
| `pointAt`, `tangentAt`, `normalAt`, `frameAt`, `tAtLength` | Domain parameter, makna `t` per jenis kurva, arah dan normal, batas panjang, degenerasi, dan toleransi inversi. |
| `closestPoint`, `project`, `reflect`, `toWorld`, `toLocal` | Urutan argumen, tipe target, transformasi lokal/dunia, dan kasus target degenerat. |
| `intersection` | Pasangan yang didukung, hasil tunggal dan collection, urutan kanonik, selector, tie-break, serta kode error pada bab 20.18. |
| `concat`, `format`, `charAt` | Konversi deterministik, format placeholder, indeks karakter, Unicode, dan kegagalan input. |
| `count`, `first`, `last` | Array dan collection runtime, urutan stabil, collection kosong, arity, serta tipe hasil. |

### 3.1.1 Daftar signature untuk audit

Tabel berikut menjadi daftar kerja per fungsi. Signature mengikuti spec yang sudah ada sejauh ditentukan. Untuk rincian yang belum ditetapkan, gunakan usulan bagian 3.2 dan periksa kompatibilitas sebelum amendemen.

| Signature | Hasil dan batas utama |
| --- | --- |
| `min(a, b, ...)`, `max(a, b, ...)` | Nilai numerik terkecil atau terbesar. Usulan minimal satu argumen dengan tipe dan satuan yang kompatibel. |
| `abs(x)`, `round(x)`, `floor(x)`, `ceil(x)` | Nilai numerik; tetapkan tipe hasil dan satuan untuk masukan berdimensi. Pembulatan bekerja pada satuan yang telah dinormalisasi. |
| `clamp(x, min, max)` | Nilai dalam rentang inklusif. Usulan menolak batas terbalik dan tipe yang tidak kompatibel. |
| `sqrt(x)`, `pow(base, exponent)` | Hasil numerik finite. Usulan masukan number tanpa satuan, akar negatif dan pangkat di luar domain real ditolak. |
| `sin(angle)`, `cos(angle)`, `tan(angle)` | Number. Uji konversi angle, nilai batas, dan singularitas tangen. Tetapkan perlakuan number tanpa unit secara eksplisit. |
| `distance(A, B)`, `midpoint(A, B)`, `angleBetween(A, B)` | Dua point menghasilkan masing-masing length, point, dan angle. Arah untuk point berimpit perlu diagnostik. |
| `polar(center, radius, angle)` | Point dari center berupa point, radius berupa length, dan angle. |
| `length(path)`, `perimeter(shape)`, `area(shape)` | Length lintasan, length keliling ClosedShape, dan area ClosedShape. Uji hole serta transformasi. |
| `bbox(target)`, `width(target)`, `height(target)` | `bbox2d` world-space atau length ukuran bounds. `bbox2d` memuat enam field pada bab 20.4. |
| `minX(target)`, `maxX(target)`, `minY(target)`, `maxY(target)` | Length pada bounds world-space. Uji orientasi sumbu dan koordinat negatif. |
| `pointAt(path, t)`, `tangentAt(path, t)`, `normalAt(path, t)`, `frameAt(path, t)` | Point, vector, vector, atau `frame2d`. `t` finite dalam `[0,1]`; lintasan degenerat menghasilkan diagnostik sesuai query. |
| `tAtLength(path, distance)` | Number `t` dalam `[0,1]` untuk jarak sepanjang lintasan. Jarak finite dalam `[0,length(path)]`. |
| `closestPoint(P, path)`, `project(P, line)`, `reflect(P, target)` | Point. `P` berupa point, target refleksi berupa point atau line, dan proyeksi hanya untuk line. |
| `toWorld(P, object)`, `toLocal(P, object)` | Point dalam ruang tujuan. Gunakan transformasi objek dan induknya; inversi transformasi singular gagal. |
| `intersection(A, B[, selector])` | Point atau collection sesuai konteks bab 20.18. Uji pasangan, urutan, selector, serta konteks hasil kosong dan banyak. |
| `concat(values...)`, `format(template, values...)`, `charAt(text, index)` | String. `format` menerima template string; `charAt` memakai indeks zero-based. Tetapkan representasi scalar dan satuan indeks Unicode. |
| `count(items)`, `first(items)`, `last(items)` | Number atau elemen pertama/terakhir dari array atau collection. `count` pada input kosong bernilai 0, sedangkan `first` dan `last` gagal dengan diagnostik collection. |

### 3.2 Usulan untuk bagian yang belum tegas

Keputusan yang sudah tertulis di spec dipertahankan. Untuk bagian berikut, rencana menyediakan kebijakan awal agar implementasi bisa dikerjakan bertahap. Catat perubahan kompatibilitas dan verifikasi contoh existing sebelum membakukan amendemen.

| ID | Kebijakan yang disarankan |
| --- | --- |
| D01 | `closestPoint(P, target)` mengikuti urutan yang digunakan runtime. Target harus lintasan yang didukung. Tipe terbalik gagal secara terstruktur. Perbarui contoh 20.14. |
| D02 | `round` membulatkan kasus tepat setengah menuju positif tak hingga seperti Core. Sisa `%` mengikuti pembagian terpotong menuju nol seperti Core. Kanonisasi `-0` pada keluaran yang diserialisasi. |
| D03 | `format` menerima `{}` berurutan dan `{0}` berindeks. Pengulangan indeks mengganti semua kemunculan. `{{` dan `}}` menghasilkan kurung literal. Placeholder tanpa nilai dan campuran dua bentuk ditolak. Usulan konversi scalar memakai boolean `true`/`false`, angka finite dengan representasi desimal kanonik bebas locale, dan `-0` sebagai `0`. Periksa dampak pada penggunaan objek dan satuan. |
| D04 | Validasi arity dan tipe sebelum evaluasi fungsi. Tolak hasil non-finite dan domain numerik tidak sah dengan diagnostik terstruktur. Pembagian nol tetap gagal. Rinci aturan `sqrt`, `pow`, `%`, `clamp`, serta batas fungsi trigonometri di spec. |
| D05 | Pertahankan bentuk selector `first`, `last`, `nearest(P)`, `farthest(P)`, indeks numerik dan `{index: n}` yang sudah tercantum atau digunakan. Implementasikan juga `index(n)` yang dijanjikan 20.18.2 pada kedua host. Indeks negatif ditolak. Selector tidak menjadi fungsi global. |
| D06 | `tAtLength` mengembalikan parameter yang konsisten dengan `pointAt` dan panjang parsial lintasan, termasuk elips dan kurva. Usulan ujung lintasan menghasilkan `0` dan `1` untuk lintasan tidak degenerat. Gunakan batas galat panjang `1e-6 scene.unit + 1e-6 × length(path)` sebagai target awal, maksimum 64 iterasi inversi, dan integrasi independen untuk verifikasi. Tolak lintasan degenerat dan jarak di luar rentang. |
| D07 | Literal `true` dan `false` dikenali sebagai boolean. Audit prioritas operator dan evaluasi cabang ternary serta `&&`/`||`. Jika spec belum menetapkan short-circuit, sarankan evaluasi short-circuit dengan validasi sintaks kedua cabang. |
| D08 | Fungsi yang mensyaratkan point menerima point atau ekspresi point yang sah. Objek lain perlu referensi point yang eksplisit, misalnya `shape.center`. Tentukan dimensi nilai hasil dan konversi unit berdasarkan kontrak tipe yang berlaku. |

Untuk D01–D08, catat pilihan final pada amendemen spec bersama contoh batas. Bila ada penggunaan aktif yang bergantung pada perilaku lama, inventarisasi dan migrasikan contoh serta fixture secara eksplisit. Tambahkan kode diagnostik yang konsisten dengan kode yang sudah normatif. Gunakan `INVALID_EXPRESSION` untuk fungsi atau argumen yang melanggar kontrak umum dan pertahankan kode khusus yang diwajibkan spec, seperti `INVALID_COLLECTION_ACCESS` dan kode intersection.

### 3.3 Presisi dan ruang koordinat

`pointAt` pada elips memakai parameter sudut. `tAtLength` harus menginversi panjang busur terhadap parameter tersebut. Uji lingkaran, elips eksentrik, garis, arc, quadratic, cubic, path multi-segmen, dan hasil operasi geometri yang mendukung lintasan. Tetapkan toleransi pengujian terpisah dari toleransi geometri internal. Nyatakan satuan toleransi dan skala relatifnya dalam kontrak.

`toWorld` dan `toLocal` bekerja pada transformasi geometri objek, termasuk induk yang bertingkat. `scene.scale` dan `view.scale` hanya mengubah penyajian. Uji round-trip dalam model, termasuk translasi, rotasi, skala nonuniform yang dapat diinversi, dan transformasi singular dengan diagnostik yang jelas.

## 4. Audit dua arah

### 4.1 Spec menuju implementasi

Untuk setiap nama dan signature normatif, lacak parser, validasi, evaluator, resolusi nilai, graph dependensi, hasil terstruktur, dan fixture. Tandai dukungan Core, Flutter, serta language service. Jalankan contoh lewat dokumen lengkap agar resolusi parameter, referensi dan profil ikut diuji. Bedakan kontrak yang sudah lulus, belum diimplementasikan, dan gagal secara semantik.

### 4.2 Implementasi menuju spec

Inventarisasi nama di registry Core, evaluator dan hook resolver, evaluator dan graph Dart, serta completion language service. Cari cabang fungsi yang tidak terdaftar, nama terdaftar tanpa implementasi, alias, dan selector yang salah diperlakukan sebagai fungsi. Bedakan API internal dari surface DSL. Periksa collision dengan identifier pengguna dan referensi pada argumen, termasuk nama fungsi di dalam string literal.

Catat setiap selisih beserta lokasi, reproduksi, kontrak acuan, pemilik perbaikan, dan fixture penutup. Hasil akhir harus dapat ditelusuri dari spec ke kode dan dari kode kembali ke spec.

## 5. Tahapan pelaksanaan

### Tahap 0 — Inventaris dan reproduksi

- [x] Buat matriks 43 fungsi beserta signature, sumber normatif, lokasi implementasi, dan bukti tes. Perbarui jumlah jika audit menemukan nama lain.
- [x] Periksa registry, graph, completion, validator, dokumentasi, dan fungsi internal dari kedua arah.
- [x] Jadikan reproduksi F01–F11 fixture awal dan F12 pemeriksaan registry serta completion. Tandai mana yang sudah diuji lewat dokumen lengkap dan mana yang masih perlu diuji.
- [x] Catat contoh penggunaan yang terdampak kebijakan D01–D08 beserta strategi penyesuaiannya.

### Tahap 1 — Amendemen spec v0.5

- [x] Lengkapi indeks bab 12 dan signature normatif yang belum jelas. Selaraskan bab 19, 20, dan aturan tipe serta error yang terkait.
- [x] Bakukan kebijakan yang diperlukan dari bagian 3, termasuk contoh valid, tidak valid, satuan, dan batas numerik.
- [x] Perbarui indeks atau katalog spec yang relevan dan siapkan sinkronisasi snapshot Flutter.

### Tahap 2 — Core dan Flutter

- [x] Perbaiki F01–F11 sesuai kontrak final. Jalankan regresi pada kedua evaluator dan resolver.
- [x] Samakan validasi arity, tipe, nilai finite, literal, selector, urutan argumen, dan error. Pastikan hasil numerik tidak bocor sebagai NaN, Infinity, atau nilai default diam-diam.
- [x] Selaraskan dependency graph dan evaluasi referensi bertingkat, nilai parameter, profile/override, serta hasil query dan collection.
- [x] Uji transformasi, titik degenerat, empty collection, dan lintasan dengan panjang nol. Pastikan urutan evaluasi tidak memengaruhi hasil.

### Tahap 3 — Konsumen

- [x] Selaraskan completion, hover, signature dan diagnostik language service dengan daftar serta kontrak fungsi. Tambahkan completion string yang belum tersedia jika memang menjadi surface aktif.
- [x] Verifikasi CLI dan editor memakai evaluator yang benar melalui contoh valid dan invalid. Uji hasil yang digunakan dalam objek dan ekspor jika jalur tersebut relevan.
- [x] Sinkronkan snapshot spec Flutter. Periksa Playground, Flutter Workbench, MCP, dan dokumentasi sesuai dependensi aktual. Uji smoke pada konsumen yang terpengaruh.

### Tahap 4 — Konformansi dan bukti

- [x] Jalankan fixture bersama pada TypeScript dan Dart. Bandingkan tipe, nilai, satuan, struktur hasil, urutan, dan kode error.
- [x] Tambahkan pemeriksaan inventaris dua arah yang gagal jika fungsi spec hilang dari runtime atau fungsi publik runtime hilang dari spec. Periksa completion dan graph secara terpisah.
- [x] Uji bahwa perubahan nama, signature, atau penghapusan implementasi yang disengaja membuat pemeriksaan gagal.
- [x] Jalankan pemeriksaan integrasi yang relevan dan catat hasil berdasarkan revisi yang diuji. Tandai status per tahap setelah bukti tersedia.

## 6. Strategi pengujian

Gunakan fixture lintas host yang menyimpan dokumen DSL, ekspresi, hasil bertipe, toleransi, atau error yang diharapkan. Simpan di lokasi fixture workspace yang sesuai dengan konvensi yang ada. Hindari menyalin hasil salah satu runtime sebagai satu-satunya oracle.

| Area | Kasus minimum |
| --- | --- |
| Setiap fungsi | Kasus valid, kurang atau lebih argumen, tipe salah, dan batas domain yang relevan. Uji juga dalam dokumen dengan referensi objek atau parameter. |
| Numerik | Angka negatif dan pecahan, tie pembulatan, nol, domain invalid, satuan panjang dan sudut, serta hasil non-finite. |
| Geometri | Bentuk analitik dengan hasil diketahui, elips eksentrik, kurva dan path multi-segmen, hole, transformasi, serta target degenerat. |
| Inversi panjang | `t=0`, `t=1`, panjang di luar rentang, dan beberapa jarak interior. Bandingkan panjang parsial terhadap integrasi independen dan toleransi kontrak. |
| Intersection | Pasangan yang didukung, kosong, tunggal, banyak, singgung, selector tidak sah, indeks di luar rentang, dan urutan kanonik. |
| String | Placeholder kosong dan berindeks, pengulangan, escaping, tipe nilai, Unicode dan indeks di luar rentang. |
| Collection | Array dan collection kosong atau berisi, `count`, `first`, `last`, hasil indeks, dan identitas objek. |
| Integrasi | Parameter, profile dan override, query bertingkat, field hasil, graph tanpa siklus palsu, serta error dengan phase dan path bila tersedia. |

Gunakan perbandingan tepat untuk string, boolean, urutan, dan kode error. Gunakan toleransi yang dinyatakan pada fixture untuk nilai numerik dan geometri. Bandingkan terhadap rumus analitik atau integrasi independen pada kasus penting. Uji bahwa nilai `scene.scale` dan `view.scale` tidak mengubah query model.

## 7. Pemeriksaan dan kriteria selesai

Perintah workspace yang sudah ada meliputi `pnpm run language-spec:check`, `pnpm run language-spec:catalog:check`, `pnpm run spec:snapshot:check`, `pnpm run conformance:fixtures`, `pnpm run flutter:conformance`, serta `pnpm run integration:gate` sesuai kesiapan lingkungan. Jalankan tes Core, Flutter, dan language service pada berkas terkait serta suite lengkap sebelum penutupan. `spec:snapshot:sync` dijalankan setelah perubahan spec bila diperlukan.

Pemeriksaan inventaris fungsi khusus merupakan pekerjaan baru pada Tahap 4. Nama perintah dan lokasi skrip ditetapkan mengikuti konvensi workspace. Pemeriksaan harus mendeteksi selisih dua arah serta memberi nama fungsi dan lokasi yang perlu diperbaiki.

Rencana selesai setelah seluruh fungsi publik tercatat dengan signature dan kontrak normatif, semua temuan F01–F12 ditutup atau memiliki alasan pengecualian yang disetujui, fixture lintas host lulus, dan konsumen yang terdampak diverifikasi. Catat commit, perintah, hasil, dan batas bukti. Promosi capability atau publikasi tetap mengikuti Rencana 15 dan kebijakan release yang berlaku.

## 8. Bukti implementasi lokal

Matriks [audit dua arah](../audits/21-expression-functions.md) memetakan 43 fungsi publik ke kontrak, kode, dan fixture. Runner `pnpm run expression:conformance` memeriksa inventaris Core, Flutter, language service, dan matriks, termasuk deteksi penambahan atau penghapusan nama yang disengaja. Fixture yang sama dijalankan oleh tes Flutter melalui staging workspace.

- Spec dan snapshot diselaraskan. `language-spec:check`, `language-spec:catalog:check`, `spec:snapshot:check`, dan `spec:snapshot:test` lulus.
- Fixture ekspresi mencakup 269 kasus, termasuk tipe hasil, parameter dengan profil dan override, query bertingkat, transformasi, irisan konik, dan batas numerik.
- Core lulus 629 tes, language service 108 tes, dan Flutter 748 tes. `flutter analyze --no-pub` melaporkan tanpa masalah.
- Renderer SVG, CLI, geometry, plugin Markdown, Playground, MCP, dan docs-site diperiksa melalui tes atau build lokal yang relevan.
- `conformance:fixtures` lulus 1.250 pemeriksaan pada 54 fixture. Build serta pemeriksaan integritas docs-site juga lulus.

Baseline audit memakai revisi pada bagian 2. Spec diterima melalui [PR #4](https://github.com/relgeo/spec/pull/4) pada `e1b6484`. Snapshot Flutter sudah disinkronkan ke revisi tersebut. [PR Core #5](https://github.com/relgeo/core/pull/5), [PR Flutter #8](https://github.com/relgeo/flutter/pull/8), dan [PR language service #4](https://github.com/relgeo/language-service/pull/4) lulus CI dan tergabung. Gitlink serta manifest workspace diselaraskan ke commit hasil merge. Integrasi workspace dilacak melalui [PR #704](https://github.com/relgeo/workspace/pull/704). Promosi capability dan publikasi npm tetap mengikuti Rencana 15.

### Dampak kompatibilitas

- Argumen dan domain yang tidak sah kini ditolak secara konsisten, termasuk urutan point pada `closestPoint`, nilai non-finite, dan pencampuran tipe numerik yang tidak kompatibel.
- `round` pada nilai tepat setengah dan sisa bilangan negatif mengikuti aturan yang tercatat di spec. Format string memakai representasi scalar yang sama pada kedua runtime.
- Hasil query panjang dan parameter length mempertahankan tipe ketika dipakai dalam ekspresi lanjutan. `tAtLength`, panjang kurva, dan bounds hasil transformasi memakai perhitungan yang diselaraskan.
- Contoh penggunaan lama yang bergantung pada konversi implisit perlu menuliskan referensi point secara eksplisit, misalnya `shape.center`.

### Hasil tinjauan ulang

- [x] Perbaiki koordinat query dan anchor untuk objek serta grup bertingkat,
  termasuk urutan resolusi derived yang merujuk anak grup.
- [x] Selaraskan keliling hole dan intersection pada transformasi yang
  dapat direpresentasikan oleh engine saat ini. Tambahkan regresi lintas host.
- [x] Periksa tipe argumen numerik query dan kegagalan tanpa kode pada runner.
- [x] Lengkapi intersection batas melingkar dengan skala nonuniform berbeda,
  termasuk busur pada path. Fixture menguji empat titik, singgung, tanpa
  irisan, rotasi, refleksi, dan batas sudut. Lihat [audit](../audits/21-expression-functions.md).

CI hosted dan publikasi belum menjadi bagian bukti lokal.
