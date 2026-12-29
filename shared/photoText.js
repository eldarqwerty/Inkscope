// Cleans up text that was read from a photo, and evens out the light before reading.

// The reader has no ₸ sign: "170 000 ₸" comes out as "170 000 Т", "170 000 7" or "170 0007".
export function fixPhotoText(text) {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/(?<![\d.,])(\d{1,3}(?: \d{3})+) ?[7ТT](?![\p{L}\d])/gu, '$1 ₸')
    .replace(/(?<![\d.,])(\d{4,}) ?[ТT](?![\p{L}\d])/gu, '$1 ₸')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Below this the text has too many wrong words and numbers to check a contract with.
export const MIN_CONFIDENCE = 75;
export const readWell = (text, confidence) => confidence >= MIN_CONFIDENCE && (text.match(/\p{L}{3,}/gu) || []).length >= 8;

// Turns RGBA pixels into an even grey page: every pixel is compared with the paper around it,
// so shadows and yellow light disappear. Changes the array in place.
export function evenLight(data, width, height) {
  const size = 8, w = Math.ceil(width / size), h = Math.ceil(height / size);
  const grey = new Uint8Array(width * height);
  const paper = new Float32Array(w * h);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const g = (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;
    grey[i] = g;
    const cell = (y / size | 0) * w + (x / size | 0);
    if (g > paper[cell]) paper[cell] = g;
  }
  const spread = (from, reach, mix) => {
    const pass = (src, horizontal) => {
      const out = new Float32Array(src.length);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let value = 0, count = 0;
        for (let d = -reach; d <= reach; d++) {
          const X = horizontal ? x + d : x, Y = horizontal ? y : y + d;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          value = mix ? value + src[Y * w + X] : Math.max(value, src[Y * w + X]);
          count++;
        }
        out[y * w + x] = mix ? value / count : value;
      }
      return out;
    };
    return pass(pass(from, true), false);
  };
  const base = spread(spread(paper, 2, false), 5, true);
  const at = (x, y) => base[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0, i = 0; y < height; y++) {
    const fy = (y + 0.5) / size - 0.5, y0 = Math.floor(fy), ty = fy - y0;
    for (let x = 0; x < width; x++, i++) {
      const fx = (x + 0.5) / size - 0.5, x0 = Math.floor(fx), tx = fx - x0;
      const light = (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
      const value = Math.min(255, grey[i] / Math.max(30, light) * 265);
      data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = value;
      data[i * 4 + 3] = 255;
    }
  }
}
