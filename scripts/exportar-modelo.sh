#!/usr/bin/env bash
# Regenera public/modelo/*.glb y manifest.json desde el .blend fuente.
# Requiere Blender en el PATH (probado con 5.3) y haber corrido descargar-modelo.sh.
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
BLEND="$RAIZ/source/z-anatomy/Z-Anatomy/Startup.blend"
[ -f "$BLEND" ] || { echo "Falta el modelo fuente: corré scripts/descargar-modelo.sh"; exit 1; }
mkdir -p "$RAIZ/public/modelo"
# --disable-autoexec: no ejecutar los scripts embebidos en el .blend
blender -b --disable-autoexec "$BLEND" --python "$RAIZ/scripts/blender/exportar.py" \
  -- "$RAIZ/public/modelo" "$RAIZ/source/TA2.csv" 2>&1 | grep -E "^\[exportar\]|Error|Traceback|duplicado|truncado"
