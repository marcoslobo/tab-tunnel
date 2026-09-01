#!/usr/bin/env bash
# Tab Tunnel — gera os pacotes de publicação para cada loja.
#
#   ./build.sh
#
# Saída (em dist/):
#   tab-tunnel-<versao>-chrome.zip   -> Chrome Web Store e Edge Add-ons
#   tab-tunnel-<versao>-firefox.zip  -> Mozilla AMO (manifest com gecko settings)
#
# O manifest do Firefox é derivado do manifest.json base, injetando o bloco
# browser_specific_settings exigido pelo AMO (Chrome/Edge ignoram esse campo,
# mas geramos pacotes separados para não arriscar o review).

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

# --- config do Firefox -------------------------------------------------------
GECKO_ID="tab-tunnel@marcos.lobo"
GECKO_MIN_VERSION="128.0"   # world:"MAIN" exige Firefox 128+

# Arquivos que entram no pacote (manifest é tratado à parte).
SRC_FILES=(src icons)

# -----------------------------------------------------------------------------
command -v zip >/dev/null 2>&1 || { echo "erro: 'zip' não encontrado (apt install zip)"; exit 1; }
command -v node >/dev/null 2>&1 || { echo "erro: 'node' não encontrado"; exit 1; }

VERSION="$(node -p "require('./manifest.json').version")"
DIST="$ROOT/dist"
STAGE="$DIST/.stage"

echo "Tab Tunnel v$VERSION"
rm -rf "$DIST"
mkdir -p "$DIST"

package() {
  local platform="$1"        # chrome | firefox
  local manifest_src="$2"    # caminho do manifest a usar
  local out="$DIST/tab-tunnel-$VERSION-$platform.zip"
  local dir="$STAGE/$platform"

  rm -rf "$dir"
  mkdir -p "$dir"
  cp "$manifest_src" "$dir/manifest.json"
  cp -r "${SRC_FILES[@]}" "$dir/"

  # Remove lixo que possa ter vindo junto.
  find "$dir" -name '.DS_Store' -delete

  ( cd "$dir" && zip -qr "$out" . )
  echo "  ✓ $(basename "$out")  ($(du -h "$out" | cut -f1))"
}

# --- Chrome / Edge: manifest base, sem alterações ----------------------------
echo "empacotando chrome/edge…"
package "chrome" "$ROOT/manifest.json"

# --- Firefox: injeta browser_specific_settings -------------------------------
echo "empacotando firefox…"
FF_MANIFEST="$STAGE/manifest.firefox.json"
mkdir -p "$STAGE"
node -e "
  const m = require('./manifest.json');
  m.browser_specific_settings = {
    gecko: { id: '$GECKO_ID', strict_min_version: '$GECKO_MIN_VERSION' }
  };
  require('fs').writeFileSync('$FF_MANIFEST', JSON.stringify(m, null, 2) + '\n');
"
package "firefox" "$FF_MANIFEST"

# --- limpeza -----------------------------------------------------------------
rm -rf "$STAGE"

echo ""
echo "Pronto. Pacotes em: dist/"
echo "  • Chrome Web Store  -> dist/tab-tunnel-$VERSION-chrome.zip"
echo "  • Edge Add-ons      -> dist/tab-tunnel-$VERSION-chrome.zip (mesmo pacote)"
echo "  • Mozilla AMO       -> dist/tab-tunnel-$VERSION-firefox.zip"
