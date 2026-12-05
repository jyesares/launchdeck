import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const target = process.argv[2];
if (!['chrome','opera'].includes(target)) {
  console.error('Usage: node scripts/prepare-browser.mjs chrome|opera');
  process.exit(1);
}
const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root,'apps','browser-extension');
const dest = join(root,'dist',target);
await mkdir(dest,{recursive:true});
await cp(join(source,'src'),join(dest,'src'),{recursive:true});
await cp(join(source,'index.html'),join(dest,'index.html'));
const manifest = await readFile(join(source,target==='opera'?'manifest.opera.json':'manifest.json'),'utf8');
await writeFile(join(dest,'manifest.json'),manifest);
console.log('Load unpacked extension from: '+dest);
