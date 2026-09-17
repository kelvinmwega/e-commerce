#!/usr/bin/env node
// Checks that every relative link in the repository's Markdown files points at
// a file that exists. External links, anchors and mailto links are ignored, as
// is anything inside a fenced code block. Exits non-zero on the first broken
// link so it can gate CI and the pre-commit hook.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  'dist',
  'build',
  'coverage',
  '.terraform'
]);

function* markdownFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* markdownFiles(join(dir, entry.name));
    } else if (entry.name.endsWith('.md')) {
      yield join(dir, entry.name);
    }
  }
}

// `](target)` covers plain links and the outer link of a badge; `src="target"`
// covers inline <img> tags.
const PATTERNS = [/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, /\bsrc="([^"]+)"/g];
const EXTERNAL = /^(https?:|mailto:|tel:|#|data:)/i;

const broken = [];
let checked = 0;

for (const file of markdownFiles(ROOT)) {
  const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const pattern of PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      const target = match[1];
      if (EXTERNAL.test(target)) continue;
      const path = decodeURIComponent(target.split('#')[0]);
      if (!path) continue;
      checked += 1;
      if (!existsSync(resolve(dirname(file), path))) {
        broken.push(`${relative(ROOT, file)} -> ${target}`);
      }
    }
  }
}

if (broken.length > 0) {
  console.error(`${broken.length} broken link(s) out of ${checked} checked:`);
  for (const line of broken) console.error(`  ${line}`);
  process.exit(1);
}
console.log(`docs links ok: ${checked} relative links resolve`);
