#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
WGPU_DIR="${ERIS_WGPU_DIR:-$(cd "$REPO_DIR/../eris-wgpu" && pwd)}"
ERIS_BIN="${ERIS_BIN:-eris}"
OUT="${1:-$REPO_DIR/web/showcase_app.wasm}"

cp "$WGPU_DIR/web/eris_wgpu_web.js" "$REPO_DIR/web/eris_wgpu_web.js"
cd "$REPO_DIR"
"$ERIS_BIN" build "$REPO_DIR/examples/web_showcase_app.ers" \
  --target wasm32 --release \
  -I "$WGPU_DIR/native" -I "$WGPU_DIR/native/vendor" \
  -o "$OUT"
echo "Built $OUT ($(wc -c < "$OUT") bytes)"
