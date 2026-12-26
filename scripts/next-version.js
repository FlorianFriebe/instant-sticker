/** Prints the next release tag (v1.0.0, v1.0.1 …) from the existing tags on stdin; used by release-apk.yml. */
'use strict';

/**
 * [lines] are "<sha>\t<ref>" of existing tags. Returns v<base>.<highest patch + 1>, starting at .0,
 * or the tag [sha] already has.
 */
function nextTag(base, sha, lines) {
  const prefix = `refs/tags/v${base}.`;
  const released = lines
    .map((line) => line.trim().split('\t'))
    .filter(([, ref]) => ref?.startsWith(prefix) && /^\d+$/.test(ref.slice(prefix.length)))
    .map(([tagSha, ref]) => ({ sha: tagSha, patch: Number(ref.slice(prefix.length)) }));
  const own = released.find((tag) => tag.sha === sha);
  const patch = own ? own.patch : Math.max(-1, ...released.map((tag) => tag.patch)) + 1;
  return `v${base}.${patch}`;
}

if (require.main === module) {
  const [base, sha] = process.argv.slice(2);
  if (!/^\d+\.\d+$/.test(base ?? '') || !sha) {
    console.error('Usage: next-version.js <major.minor> <sha> < tags.tsv');
    process.exit(1);
  }
  const input = require('fs').readFileSync(0, 'utf8');
  console.log(nextTag(base, sha, input.split('\n')));
}

module.exports = { nextTag };
