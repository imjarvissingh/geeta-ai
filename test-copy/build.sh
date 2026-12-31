#!/usr/bin/env bash
# Checks the merged drafts, then builds the test copy into test-copy/built/ with a list of file fingerprints.
set -euo pipefail
cd "$(dirname "$0")/.."
! git grep -nE "^(<<<<<<<|>>>>>>>) " || { echo "Unsettled clash"; exit 1; }
checks=()
for c in typecheck test eval check:docs; do npm run "$c" & checks+=($!); done
for c in "${checks[@]}"; do wait "$c"; done
rm -rf test-copy/built
npx vite build -c test-copy/vite.config.ts
npx esbuild test-copy/worker.ts --bundle --format=esm --target=es2022 --minify-syntax --minify-whitespace --outfile=test-copy/built/worker.js
# A trial of the opening of today's verse, on the copy only: /looks/close/.
mkdir -p test-copy/built/web/looks && cp -r test-copy/looks-close test-copy/built/web/looks/close
# Recorded samples of Krishna's voice (draft 17), on the copy only: /looks/voice/. It asks no AI.
cp -r test-copy/looks-voice test-copy/built/web/looks/voice
# Recorded samples of the plainer notices (draft 21), the same way: /looks/notices/.
cp -r test-copy/looks-notices test-copy/built/web/looks/notices
# The live design with the painting at its full height beside an answer on wide screens: /looks/wide/.
cp -r test-copy/looks-wide test-copy/built/web/looks/wide
# The next design while it is being made, with sample answers and no AI: /looks/draft/. And the page that shows any of these in phone-sized frames.
cp -r test-copy/looks-draft test-copy/built/web/looks/draft
# The new look (draft 26) for a try on a phone, with sample answers and no AI: /looks/motion/.
cp -r test-copy/looks-motion test-copy/built/web/looks/motion
# Draft 30, the golden lotus, the same way: /looks/lotus/.
cp -r test-copy/looks-lotus test-copy/built/web/looks/lotus
# The final look on Astra's design while it is being made, with sample answers and no AI: /looks/world/.
cp -r test-copy/looks-world test-copy/built/web/looks/world
# Draft 34, every page in the one place with the lotus, the same way: /looks/rooms/.
cp -r test-copy/looks-rooms test-copy/built/web/looks/rooms
# That draft joined with Astra's language, touch and next-step parts, the same way: /looks/next/.
cp -r test-copy/looks-next test-copy/built/web/looks/next
# Drafts 34 and 31 joined, with sample answers for a low mood, an addiction and an unclear message: /looks/answers/. Its words are samples, its helplines come from the app.
cp -r test-copy/looks-answers test-copy/built/web/looks/answers
# Draft 34 with five plain design rules (one hero, even spacing, few text sizes, glass, one glow), the same way: /looks/five/.
cp -r test-copy/looks-five test-copy/built/web/looks/five
cp test-copy/looks-phone/phone.js test-copy/built/web/looks/phone.js
mkdir test-copy/built/migrations && cp migrations/ops/*.sql test-copy/built/migrations/
sed -i 's/"name": "Man Ki Geeta"/"name": "Man Ki Geeta (test version)"/; s/"short_name": "Man Ki Geeta"/"short_name": "Geeta TEST"/' test-copy/built/web/manifest.webmanifest
grep -q "test version" test-copy/built/web/manifest.webmanifest && grep -q "Geeta TEST" test-copy/built/web/manifest.webmanifest || { echo "The app's name in the manifest changed"; exit 1; }
printf '  X-Robots-Tag: noindex, nofollow, noarchive, nosnippet\n' >> test-copy/built/web/_headers
node test-copy/pages.js
rm -f test-copy/built/web/fonts/README.md test-copy/built/web/art/README.md
# The collector drops a byte order mark, so take it off here.
sed -i "1s/^\xEF\xBB\xBF//" test-copy/built/web/fonts/*.txt
# The collector copies text, so typefaces and pictures travel as base64 and deploy.js turns them back.
for f in $(find test-copy/built/web -name '*.woff2' -o -name '*.avif' -o -name '*.webp' -o -name '*.png'); do base64 -w0 "$f" > "$f.b64" && rm "$f"; done
node - <<'JS'
const fs = require("fs"), path = require("path"), { createHash } = require("crypto");
const root = "test-copy/built", files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else { const b = fs.readFileSync(p); files.push({ path: path.relative(root, p), size: b.length, sha256: createHash("sha256").update(b).digest("hex") }); }
  }
})(root);
fs.writeFileSync(root + "/files.json", JSON.stringify(files.sort((a, b) => a.path.localeCompare(b.path)), null, 1) + "\n");
console.log(files);
JS
