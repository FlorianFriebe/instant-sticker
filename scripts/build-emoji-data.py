"""Builds src/data/emojis.json from emojibase-data (MIT, German CLDR names and tags).

Usage: npm pack emojibase-data@18 && tar xzf emojibase-data-*.tgz
       python3 scripts/build-emoji-data.py package/de/compact.json
Each entry: [emoji, group, "name|tag|tag…"]; groups follow GROUPS in src/components/EditorScreen/text/emojiSearch.ts.
Skin-tone variants and the "Komponenten" group are left out.
"""
import json
import sys

src = json.load(open(sys.argv[1], encoding='utf-8'))
out = []
for e in sorted((e for e in src if 'group' in e and e['group'] != 2), key=lambda e: e.get('order', 0)):
    words = [e['label']] + [t for t in e.get('tags', []) if t != e['label']]
    out.append([e['unicode'], e['group'], '|'.join(words)])
with open('src/data/emojis.json', 'w', encoding='utf-8') as f:
    f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out) + '\n]\n')
print(len(out), 'emojis')
