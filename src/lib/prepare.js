// Prepares files in the browser so that only text without personal data leaves the device:
// - a photo is read here (readPhoto.js);
// - a PDF with a text layer becomes plain text;
// - a scanned PDF becomes page images that are read like photos.
import { redact } from '../../shared/privacy.js';

/** Photos or scanned pages in one check. A PDF with selectable text has no page limit. */
export const MAX_PAGES = 30;
const MAX_SIDE = 2200;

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

// Returns { text } for a PDF with a usable text layer, otherwise { images: Blob[] }.
// hide: what to do with personal data. The comparison stays in the browser and keeps the text as it is.
export async function preparePdf(file, maxPages, hide = redact) {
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
    if (pages.every(page => page.length > 0) && readable(text)) return { text: hide(text) };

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
      images.push(await new Promise(done => canvas.toBlob(done, 'image/png')));
    }
    return { images, pages: doc.numPages };
  } finally {
    doc.destroy();
  }
}

/** PDFs and photos break a sentence into lines by width. Joins them, clauses and paragraphs stay apart. */
export const unwrap = text => text.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/([^\n.;:])\n(?!\n|\d+[.)])/g, '$1 ');
