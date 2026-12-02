# Instala o projeto Musica Contada numa máquina nova (Windows / PowerShell).
# Uso: git clone <repo> ; cd historias-com-ia ; powershell -ExecutionPolicy Bypass -File .\install.ps1
$ErrorActionPreference = "Stop"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js nao encontrado. Instale a versao LTS em https://nodejs.org e rode de novo." -ForegroundColor Red
  exit 1
}
Write-Host "Node $(node -v)"
Push-Location "$PSScriptRoot\templates"
npm install --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Write-Host "Baixando o navegador do Remotion (primeira vez)..."
npx remotion browser ensure
Write-Host "Conferindo composicoes..."
npx remotion compositions src/index.ts
Pop-Location
Write-Host "Pronto. Para abrir o estudio: cd templates ; npm run estudio" -ForegroundColor Green
