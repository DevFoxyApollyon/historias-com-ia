#!/usr/bin/env bash
# Instala o projeto Música Contada (macOS / Linux / Git Bash).
set -e
command -v node >/dev/null || { echo "Instale o Node.js LTS: https://nodejs.org"; exit 1; }
cd "$(dirname "$0")/templates"
npm install --no-audit --no-fund
npx remotion browser ensure
npx remotion compositions src/index.ts
echo "Pronto. Estúdio: cd templates && npm run estudio"
