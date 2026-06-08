import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const srcDir = join(root, 'src');

function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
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

const files = walk(srcDir);

const byLines = files
  .map((file) => ({
    file: relative(root, file),
    lines: readFileSync(file, 'utf8').split('\n').length,
    size: statSync(file).size,
  }))
  .sort((a, b) => b.lines - a.lines)
  .slice(0, 15);

console.log('Top files by line count');
for (const entry of byLines) {
  console.log(`${entry.lines.toString().padStart(4)}  ${entry.file}`);
}

const featureDirs = readdirSync(join(srcDir, 'features'), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

console.log('\nFeatures');
for (const feature of featureDirs) {
  console.log(`- ${feature}`);
}
