// A cue to check the context, never an automatic legal finding.
export function checkTerms(text) {
  const rules = [
    ['LC-68', [
      /(?:рабоч[а-я]+ недел[а-я]*|в неделю|work\s*week|weekly working hours)[^\d.\n]{0,40}(\d{1,3})\s*(?:час[а-я]*|hours?\b)|(?<![\d.,])(\d{1,3})\s*(?:час[а-я]*\s+в неделю|hours?\s+(?:per|a|each) week\b)/giu,
      /(?:жұмыс аптасы\p{L}*|аптасына|аптас\p{L}* жұмыс уақыты)[^\d.\n]{0,40}(\d{1,3})\s*сағат/giu,
    ], n => n > 40],
    ['LC-88', [
      /(?:(?:ежегодн[а-я]*|оплачиваем[а-я]*)[^\n.\d]{0,45}отпуск[а-я]*|annual (?:paid )?leave)[^\n.\d]{0,40}(\d{1,3})\s*(?:календарн[а-я]*\s+д[а-я]*|calendar days?\b)/giu,
      /(?:жыл сайынғы|жылдық|ақылы)[^\n.\d]{0,45}демалыс\p{L}*[^\n.\d]{0,40}(\d{1,3})\s*күнтізбелік\s+күн/giu,
    ], n => n < 24],
    ['LC-36', [
      /(?:испытательн[а-я]*\s+срок[а-я]*|probation(?:ary)?(?: period)?)[^\d.\n]{0,35}(\d{1,2})\s*(?:месяц[а-я]*|months?\b)/giu,
      /сына[қғ]\s+мерзім\p{L}*[^\d.\n]{0,35}(\d{1,2})\s*ай(?!\p{L}{3})/giu,
    ], n => n > 3],
  ];
  return rules.flatMap(([id,patterns,check]) => {
    const hit = patterns.flatMap(re => Array.from(text.matchAll(re))).find(m => check(Number(m[1] || m[2])));
    return hit ? [{ id, quote:hit[0] }] : [];
  });
}

export function costTotal(fee,deposit,base,percent,days) {
  const penalty = Math.round(base * percent * days / 100);
  return { penalty, total:fee + deposit + penalty };
}

// Compare explicit KZT figures only. A changed amount does not by itself imply a loss.
export function changedAmounts(before,after) {
  const amounts = text => {
    const normalized = text.replace(/\bKZT\s*(\d{1,3}(?:,\d{3})+|\d+(?:[ \u00a0\u202f]\d{3})*)([.,]\d{1,2})?(?!\d|[.,]\d)/giu,
      (_, whole, decimal) => whole.replaceAll(',', '') + (decimal || '') + ' ₸');
    return new Set(Array.from(normalized.matchAll(/(?<![\d.,])\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?\s*(?:₸|тенге|теңге|KZT)(?!\p{L})/giu),
      m => Number.parseFloat(m[0].replace(/\s/g,'').replace(',','.'))).filter(Number.isFinite));
  };
  const a = amounts(before), b = amounts(after);
  return [[...a].filter(v => !b.has(v)), [...b].filter(v => !a.has(v))];
}
