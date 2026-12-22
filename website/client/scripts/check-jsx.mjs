// Syntax-check a JSX file with esbuild (shipped with Vite). Used by the Python agent
// to validate AI-generated code BEFORE it is written into the project.
// Usage: node scripts/check-jsx.mjs <file>   -> exit 0 if valid, 1 (+message on stderr) if not.
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';

const file = process.argv[2];
try {
  await transform(readFileSync(file, 'utf8'), { loader: 'jsx', jsx: 'automatic' });
} catch (err) {
  console.error((err.errors || [{ text: String(err) }]).map((e) => e.text + (e.location ? ` (line ${e.location.line})` : '')).join('\n'));
  process.exit(1);
}
