import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });

const dist = resolve(root, 'dist');
let html = readFileSync(resolve(dist, 'index.html'), 'utf8');

const scriptTag = html.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/i);
if (!scriptTag) throw new Error('Собранный JS не найден в dist/index.html');

const jsPath = resolve(dist, scriptTag[1].replace(/^\/+/, ''));
const js = readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');
html = html.replace(scriptTag[0], () => `<script type="module">\n${js}\n</script>`);

html = html.replace(
  /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi,
  (_match, href) => {
    const css = readFileSync(resolve(dist, href.replace(/^\/+/, '')), 'utf8').replace(
      /<\/style/gi,
      '<\\/style',
    );
    return `<style>\n${css}\n</style>`;
  },
);

html = html.replace(/<link\b[^>]*rel="modulepreload"[^>]*>/gi, '');

writeFileSync(resolve(root, 'label-select.html'), html);
writeFileSync(resolve(dist, 'label-select.html'), html);

console.log(`label-select.html: ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
