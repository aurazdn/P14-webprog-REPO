# Panduan Git Singkat
```bash
git init
git add .
git commit -m "baseline: working product api"
git switch -c refactor/product-module
# lakukan perbaikan struktur
git add .
git commit -m "refactor: extract product routes and controllers"
git switch main
git merge refactor/product-module
```
Jika branch awal bernama `master`, gunakan nama yang sesuai; untuk membuat `main` gunakan `git branch -M main` sebelum membuat branch baru. Set nama/email Git jika diminta.
