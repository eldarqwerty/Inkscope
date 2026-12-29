// Reads the text of photos inside the browser. The photo itself never leaves the device.
import { evenLight, fixPhotoText, readWell } from '../../shared/photoText.js';
import { redactScan } from '../../shared/privacy.js';

const MAX_SIDE = 2200;
const BASE = new URL(`${import.meta.env.BASE_URL}ocr/`, location.href).href.replace(/\/$/, '');
let worker, languages;

async function reader(lang) {
  // Contracts here are in Russian and Kazakh. English is added for the English version only.
  const wanted = lang === 'en' ? 'rus+kaz+eng' : 'rus+kaz';
  if (languages !== wanted) {
    const old = worker;
    languages = wanted;
    worker = (async () => {
      (await old?.catch(() => null))?.terminate();
      const { createWorker, OEM } = await import('tesseract.js');
      return createWorker(wanted.split('+'), OEM.LSTM_ONLY, { workerPath: `${BASE}/worker.min.js`, corePath: BASE, langPath: BASE, workerBlobURL: false });
    })();
    worker.catch(() => { languages = undefined; });
  }
  return worker;
}

async function pageOf(source) {
  const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  evenLight(pixels.data, canvas.width, canvas.height);
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/** Resolves to { text, ok }. The text already has personal data hidden, unless hide says otherwise. */
export async function readPhoto(source, lang, hide = redactScan) {
  const [engine, page] = await Promise.all([reader(lang), pageOf(source)]);
  const { data } = await engine.recognize(page);
  page.width = page.height = 0;
  const text = fixPhotoText(data.text);
  return { text: hide(text), ok: readWell(text, data.confidence) };
}

/** Frees about 100 MB once the files are ready. */
export function closeReader() {
  const old = worker;
  worker = languages = undefined;
  old?.then(engine => engine.terminate(), () => {});
}
