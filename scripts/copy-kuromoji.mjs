import { cpSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'node_modules/@sglkc/kuromoji/dict');
const target = join(root, 'public/kuromoji');

function same() {
  if (!existsSync(target)) return false;
  return readdirSync(source).every((name) => {
    const file = join(target, name);
    return existsSync(file)
      && statSync(join(source, name)).size === statSync(file).size;
  });
}

if (same()) {
  console.log('kuromoji dictionary already copied to public/kuromoji/');
} else {
  cpSync(source, target, { recursive: true });
  console.log('copied kuromoji dictionary to public/kuromoji/');
}
