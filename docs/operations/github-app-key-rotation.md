# Runbook rotasi key GitHub App

Runbook ini berlaku untuk GitHub App `relgeo-automation` yang dipakai oleh
workflow workspace dan child RelGeo.

Konfigurasi yang dirujuk:

- Organization Actions variable: `RELGeo_AUTOMATION_APP_ID`.
- Organization Actions secret: `RELGeo_AUTOMATION_PRIVATE_KEY`, saat ini
  tersedia pada 13 repository dalam graph dependency.
- Izin App tidak berubah saat rotasi key. Token untuk audit scope dibatasi ke
  `contents: read`; workflow tidak mengubah installation allowlist.

Jangan menaruh nilai variable atau private key dalam repository, issue, pull
request, terminal command, log, atau chat. GitHub hanya menyimpan public key;
file PEM yang baru diunduh harus disimpan di password manager atau secret
manager yang disetujui.

## Rotasi normal

1. Buka organisasi `relgeo` → **Settings** → **Developer settings** →
   **GitHub Apps** → `relgeo-automation` → **Credentials** → **Key pairs**.
2. Pilih **New key** dan simpan file PEM baru langsung ke lokasi aman. Biarkan
   key lama tetap aktif. GitHub App dapat memiliki beberapa key aktif sehingga
   penggantian secret dapat diverifikasi sebelum key lama dicabut.
3. Buka **Organization Settings** → **Secrets and variables** → **Actions**.
   Perbarui `RELGeo_AUTOMATION_PRIVATE_KEY` dengan PEM baru melalui UI. Jangan
   mengubah repository selection secret; pertahankan scope 13 repo yang sudah
   diverifikasi. `RELGeo_AUTOMATION_APP_ID` tidak berubah untuk rotasi key.
4. Jalankan audit read-only khusus dari terminal yang sudah login ke GitHub:

   ```sh
   gh workflow run audit-github-app-installation-scope.yml --repo relgeo/workspace --ref main
   ```

   Workflow ini hanya berjalan untuk ref `main`. Ia membuat installation token
   sementara dengan `contents: read`, lalu membandingkan repository yang dapat
   diakses App dengan dependency graph. Ia tidak menjalankan build, deployment,
   atau mutasi installation/secret.

5. Buka run yang baru dibuat dan pastikan job **audit** sukses serta job summary
   menyatakan **PASS** dengan 13 repository expected dan actual yang sama.
   Secret maupun token tidak ditampilkan.
6. Setelah audit sukses, kembali ke **Key pairs** dan cabut key lama. Jangan
   menyimpan file PEM lama di tempat kerja sementara.

Jika audit gagal, jangan cabut key lama. Pulihkan secret ke PEM lama melalui
UI, lalu cek App ID, scope secret, dan status key tanpa menambah permission
atau mengganti ke PAT. Setelah penyebab diperbaiki, ulangi rotasi.

## Jika key diduga bocor

Perlakukan sebagai insiden: buat key pengganti, perbarui Actions secret, lalu
segera cabut key yang bocor. Jangan mempertahankan key bocor demi menghindari
gangguan singkat. Jalankan audit di atas; jika ada workflow yang gagal sebelum
secret diperbarui, ulangi hanya setelah langkah App token berhasil.

## Rujukan

- [Managing private keys for GitHub Apps](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/managing-private-keys-for-github-apps)
- [Authenticating with a GitHub App in a GitHub Actions workflow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation)
