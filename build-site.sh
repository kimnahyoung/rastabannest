#!/bin/sh
# Cloudflare 빌드: 홈페이지에 필요한 파일만 dist/ 폴더로 모아요.
#   SQL 파일(supabase/) · CLAUDE.md · 이 스크립트 같은 건 사이트 주소로 열리지 않게 빼요.
#   Cloudflare 설정: Build command = sh build-site.sh , 올릴 폴더(dist)는 wrangler.jsonc 에 적혀 있어요
# 홈페이지에 새 파일(그림·스크립트 등)을 더하면 아래 목록에도 꼭 더해요. 빠지면 사이트에서 안 보여요.
set -eu

rm -rf dist
mkdir dist

cp index.html html-block.html config.js store.js script.js faces.js style.css design.css _headers dist/
cp -R vendor dist/vendor

# 화면 파일에서 설명과 빈칸을 빼요 (하는 일은 그대로, 받는 크기만 줄어요)
#   · esbuild 는 wrangler 를 설치할 때 같이 들어와요 (package.json). 없거나 실패하면 원래 파일 그대로 올려요
for file in config.js store.js script.js style.css design.css; do
  if node_modules/.bin/esbuild "$file" --minify-whitespace --charset=utf8 --log-level=error --outfile="dist/small.tmp" && [ -s dist/small.tmp ]; then
    mv dist/small.tmp "dist/$file"
  else
    echo "$file: 줄이지 못해서 원래 파일을 올려요"
  fi
done
rm -f dist/small.tmp

# 글꼴과 도구(vendor)는 바뀌지 않는 파일이라, 한 번 받으면 1년 동안 다시 묻지 않게 해요.
#   · 파일을 새것으로 바꿀 땐 파일 이름도 꼭 바꿔요. 안 그러면 전에 온 손님은 옛 파일을 계속 써요
#   · _headers 에는 규칙을 100개까지만 적을 수 있어요. 글꼴은 천 개가 넘어서 글꼴 폴더마다 한 줄로 적고, 나머지는 파일마다 적어요
keep_for_a_year() { printf '\n%s\n  Cache-Control: public, max-age=31536000, immutable\n' "$1" >> dist/_headers; }
for dir in dist/vendor/fonts/*/; do keep_for_a_year "${dir#dist}*"; done
for file in dist/vendor/fonts/*.css dist/vendor/supabase/*.js dist/vendor/face/*.mjs dist/vendor/face/*.wasm dist/vendor/face/*.onnx; do
  keep_for_a_year "${file#dist}"
done

echo "dist 에 담은 파일 (글꼴 $(find dist/vendor/fonts -type f | wc -l)개는 빼고 보여요):"
find dist -type f -not -path "dist/vendor/fonts/*" | sort
