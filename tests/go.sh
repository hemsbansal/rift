# build and photograph every world at once
cd "$(dirname "$0")/.." && node build.mjs && (for w in ${@:-0 1 2 3 4}; do timeout 58 node tests/shots.mjs $w 2>&1 | grep -v -e KHR_par -e ' ok' | cut -c1-600 & done; wait)
