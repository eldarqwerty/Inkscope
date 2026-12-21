// Prepares uploads in the browser so personal data can be removed before anything
// leaves the device:
// - images are re-encoded (drops EXIF metadata such as GPS location) and can get
//   black boxes drawn over names, IINs, addresses and signatures;
// - a PDF with a text layer becomes plain text and goes through redact();
// - a scanned PDF becomes page images that can be masked like photos.
import { redact } from '../../shared/privacy.js';

const MAX_SIDE = 2200;
const QUALITY = 0.85;

const baseName = name => name.replace(/\.[^.]+$/, '');

async function toBitmap(source) {
  return createImageBitmap(source, { imageOrientation: 'from-image' });
}

function canvasFor(w, h) {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  return canvas;
}

function toJpeg(canvas, name) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob
    ? resolve(new File([blob], baseName(name) + '.jpg', { type: 'image/jpeg' }))
    : reject(new Error('encode')), 'image/jpeg', QUALITY));
}

// Re-encode an image, optionally with black boxes. Boxes are fractions of width/height.
export async function cleanImage(file, boxes = []) {
  const bmp = await toBitmap(file);
  const canvas = canvasFor(bmp.width, bmp.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  ctx.fillStyle = '#000';
  for (const b of boxes) ctx.fillRect(b.x * canvas.width, b.y * canvas.height, b.w * canvas.width, b.h * canvas.height);
  return toJpeg(canvas, file.name);
}

let pdfjs;
async function loadPdfjs() {
  if (!pdfjs) {
    const [lib, worker] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    pdfjs = lib;
  }
  return pdfjs;
}

// Text that came out of a broken font encoding is mostly symbols, not letters.
function readable(text) {
  const compact = text.replace(/\s+/g, '');
  if (compact.length < 200) return false;
  const letters = (compact.match(/[\p{L}\d]/gu) || []).length;
  return letters / compact.length > 0.75;
}

// Returns { text } for a PDF with a usable text layer, otherwise { images: File[] }.
export async function preparePdf(file, maxPages) {
  const lib = await loadPdfjs();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  try {
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      let line = '';
      for (const item of content.items) line += item.str + (item.hasEOL ? '\n' : ' ');
      pages.push(line.replace(/[ \t]+\n/g, '\n').trim());
    }
    const text = pages.join('\n\n');
    if (pages.every(page => page.length > 0) && readable(text)) return { text: redact(text) };

    const images = [];
    for (let i = 1; i <= Math.min(doc.numPages, maxPages); i++) {
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(2.5, MAX_SIDE / Math.max(base.width, base.height));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, canvas, viewport }).promise;
      images.push(await toJpeg(canvas, `${baseName(file.name)}-${i}`));
    }
    return { images, pages: doc.numPages };
  } finally {
    doc.destroy();
  }
}

export function textFile(text, name) {
  return new File([text], baseName(name) + '.txt', { type: 'text/plain' });
}
