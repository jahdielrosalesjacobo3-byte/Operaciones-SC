import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const srcDir = join(root, 'src');

function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      if (fullPath.includes(`${join('src', 'legacy')}`)) {
        continue;
      }

      results.push(...walk(fullPath));
      continue;
    }

    if (!/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      continue;
    }

    results.push(fullPath);
  }

  return results;
}

function isEntryPoint(file) {
  return /(page|layout|route|loading|error|not-found|middleware|index)\.(ts|tsx|js|jsx)$/.test(
    file,
  );
}

function isIgnoredCandidate(file) {
  return (
    file.includes(
      `${join('src', 'features', 'concentrado', 'components', 'dialog-shell.tsx')}`,
    ) ||
    file.includes(
      `${join('src', 'features', 'concentrado', 'components', 'kpi-card.tsx')}`,
    ) ||
    file.includes(`${join('src', 'server', 'billing', 'rules.ts')}`)
  );
}

const files = walk(srcDir);
const contents = new Map(
  files.map((file) => [file, readFileSync(file, 'utf8')]),
);

const candidates = files.filter(
  (file) =>
    !file.includes(`${join('src', 'app')}`) &&
    !file.includes(`${join('src', 'legacy')}`) &&
    !/\.(test|spec)\.(ts|tsx|js|jsx)$/.test(file) &&
    !isEntryPoint(file) &&
    !isIgnoredCandidate(file),
);

const suspects = [];

for (const file of candidates) {
  const relFromSrc = relative(srcDir, file).replace(/\\/g, '/');
  const aliasPath = `@/${relFromSrc.replace(/\.(ts|tsx|js|jsx)$/, '')}`;
  const basename = relFromSrc.split('/').pop()?.replace(/\.(ts|tsx|js|jsx)$/, '');

  let refs = 0;

  for (const [otherFile, source] of contents) {
    if (otherFile === file) continue;

    if (source.includes(aliasPath) || (basename && source.includes(basename))) {
      refs += 1;
    }
  }

  if (refs === 0) {
    suspects.push(relative(root, file));
  }
}

if (suspects.length === 0) {
  console.log('No obvious dead-code suspects found.');
} else {
  console.log('Dead-code suspects (heuristic, review before deleting):');
  for (const suspect of suspects) {
    console.log(`- ${suspect}`);
  }
}
