#!/usr/bin/env bash
# Descarga el modelo fuente (Z-Anatomy, CC BY-SA 4.0) a source/.
# Los fuentes NO van al repo (ver .gitignore); este script los reproduce.
# Fijado a un commit para que el pipeline sea reproducible.
set -euo pipefail

COMMIT="9a4ec0a5c449c1594404eb8cf37634cb29e43379"
BASE="https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/${COMMIT}"
DEST="$(cd "$(dirname "$0")/.." && pwd)/source"

mkdir -p "$DEST/z-anatomy"
cd "$DEST"

for f in Z-Anatomy.zip TA2.csv License.txt Readme.md; do
  if [ ! -s "$f" ]; then
    echo "Descargando $f..."
    curl -fL --retry 3 -o "$f" "$BASE/$f"
  fi
done

echo "Descomprimiendo..."
unzip -oq Z-Anatomy.zip -d z-anatomy
find z-anatomy -name '*.blend' -exec ls -lh {} \;
echo "Listo: $DEST"
