#!/usr/bin/env bash
# Builds the real app for the browser (react-native-web) with fake native modules: out dir = $1 (default /tmp/design-ref-web).
# Nothing is saved to package.json or package-lock.json; the web packages are installed with --no-save.
set -euo pipefail
OUT="${1:-/tmp/design-ref-web}"
cd "$(dirname "$0")/../.."
ROOT="$PWD"
[ -d node_modules/react-native-web ] || npm i --no-save react-native-web@~0.21.4 react-dom@19.3.1 @expo/metro-runtime@~58.0.17
cp package.json /tmp/design-ref-package.json
trap 'cp /tmp/design-ref-package.json "$ROOT/package.json"' EXIT
node -e "const p=require('./package.json');p.main='tools/design-ref/entry.ts';require('fs').writeFileSync('package.json',JSON.stringify(p,null,2)+'\n')"
CI=1 npx expo export -p web --output-dir "$OUT" --clear > /tmp/design-ref-build.log 2>&1 || { tail -30 /tmp/design-ref-build.log; exit 1; }
cp -r tools/design-ref/mock "$OUT/mock"
mkdir -p "$OUT/fonts" && cp android/app/src/main/assets/fonts/*.ttf "$OUT/fonts/"
python3 - "$OUT/index.html" <<'PY'
import sys
p=sys.argv[1]; s=open(p).read()
names=['Inter-Regular','Inter-Medium','Inter-SemiBold','Inter-Bold','Oswald-SemiBold','Lora-SemiBold','Kalam-Bold','Nunito-ExtraBold']
css=''.join("@font-face{font-family:'%s';src:url('/fonts/%s.ttf');}"%(n,n) for n in names)
s=s.replace('</head>','<style>*:focus{outline:none!important}'+css+'</style></head>',1); open(p,'w').write(s)
PY
echo "Built: $OUT  (serve: cd $OUT && python3 -m http.server 8099)"
