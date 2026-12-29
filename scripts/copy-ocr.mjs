// Puts the text reader into public/ocr, so photos are read in the browser and nothing is
// fetched from another site. Runs before every build. The folder is not in Git.
import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const from = file => fileURLToPath(new URL(`../node_modules/${file}`, import.meta.url));
const to = file => fileURLToPath(new URL(`../public/ocr/${file}`, import.meta.url));
mkdirSync(to('.'), { recursive: true });
copyFileSync(from('tesseract.js/dist/worker.min.js'), to('worker.min.js'));
for (const kind of ['', '-simd', '-relaxedsimd']) {
  const name = `tesseract-core${kind}-lstm.wasm.js`;
  copyFileSync(from(`tesseract.js-core/${name}`), to(name));
}
for (const lang of ['rus', 'kaz', 'eng']) {
  copyFileSync(from(`@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`), to(`${lang}.traineddata.gz`));
}
