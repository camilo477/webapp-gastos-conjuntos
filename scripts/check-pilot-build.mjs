import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const root = 'dist-private';
const entries = await readdir(root, { recursive: true, withFileTypes: true });
const files = entries.filter(entry => entry.isFile()).map(entry => path.relative(root, path.join(entry.parentPath, entry.name)));
for (const required of ['index.html', 'sw.js', 'manifest.webmanifest']) {
  if (!files.includes(required)) throw new Error(`Falta ${required} en el piloto.`);
}
for (const file of files) {
  if (!/^(?:index\.html|sw\.js|workbox-[\w-]+\.js|manifest\.webmanifest|icons\/(?:LUCIDE-LICENSE|app\.svg|(?:apple-touch-icon|maskable-512|pwa-192|pwa-512)\.png)|assets\/[\w.-]+-[\w-]{8}\.(?:js|css))$/.test(file)) {
    throw new Error(`Archivo inesperado en Hosting: ${file}`);
  }
  if (file.endsWith('.png')) continue;
  const content = await readFile(path.join(root, file), 'utf8');
  if (/https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):\d+|demo-gastos-compartidos|demo-not-a-real|VITE_FIREBASE_EMULATOR_HOST/.test(content)) {
    throw new Error(`Referencia al laboratorio en ${file}`);
  }
}
const html = await readFile(path.join(root, 'index.html'), 'utf8');
if (!html.includes('id="pilot-config"')) throw new Error('Falta la configuración del build de piloto.');
console.log('Contenido de Hosting y ausencia de endpoints del laboratorio comprobados.');
