// Best-effort masking for plain text before it reaches the AI. Keeps sums, dates and
// percentages intact; replaces personal identifiers with [•••].
const UP = 'А-ЯЁӘҒҚҢӨҰҮҺІA-Z';
const LO = 'а-яёәғқңөұүһіa-z';
const WORD = `[${UP}][${LO}]+(?:-[${UP}][${LO}]+)?`;
const NOT_L = '(?<![\\p{L}\\d])';
const END_L = '(?![\\p{L}\\d])';
const PATRONYMIC = `[${UP}][${LO}]+(?:(?:ович|евич|ьич)(?:а|у|ем|е)?|(?:ичн|овн|евн)(?:а|ы|е|у|ой|ою)|ұлы|улы|қызы|кызы)`;

const patterns = [
  // email
  /[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,
  // IBAN KZ
  /\bKZ\d{2}(?:[ -]?[A-Z\d]){16}\b/gi,
  // bank card
  /(?<!\d)\d{4}(?:[ -]?\d{4}){3}(?!\d)/g,
  // IIN / BIN (12 digits)
  /(?<!\d)\d{6}[ -]?\d{6}(?!\d)/g,
  // KZ mobile phone
  /(?<!\d)(?:\+7|8)[ (.-]*[67]\d{2}[ ).-]*\d{3}[ .-]*\d{2}[ .-]*\d{2}(?!\d)/g,
  // ID card / passport number after its label: "удостоверение личности № 012345678"
  new RegExp(`(?<=(?:удостоверени|паспорт|куәлі|куәлік|ID card|passport)\\D{0,40})(?:[A-ZА-Я]\\s?)?\\d{7,9}(?!\\d)`, 'giu'),
  // Full name with a patronymic: "Иванов Иван Иванович", "Иван Иванович Иванов", "Ахметов Ерлан Серикұлы"
  new RegExp(`${NOT_L}(?:${WORD}\\s+){0,2}${PATRONYMIC}(?:\\s+${WORD})?${END_L}`, 'gu'),
  // Surname with initials: "Иванов И.И.", "И. И. Иванов"
  new RegExp(`${NOT_L}${WORD}\\s+[${UP}]\\.(?:\\s?[${UP}]\\.)?`, 'gu'),
  new RegExp(`${NOT_L}[${UP}]\\.\\s?(?:[${UP}]\\.\\s?)?${WORD}${END_L}`, 'gu'),
  // Street addresses: "ул. Абая, д. 12, кв. 34", "пр. Достык 5", "мкр. Самал-2, 15"
  new RegExp(`${NOT_L}(?:ул\\.|улица|ул(?=\\s)|пр\\.|проспект|пр-т|мкр\\.?|микрорайон|бульвар|б-р|переулок|пер\\.)\\s*[${UP}\\d][^,;\\n]{0,40}`, 'gu'),
  // Kazakh street order: "Абай көшесі", "Достық даңғылы"
  new RegExp(`${NOT_L}${WORD}\\s+(?:көшесі|даңғылы|шағын ауданы|ш\\.а\\.)`, 'gu'),
  // House / flat numbers: "д. 12", "дом 12/1", "кв. 34", "12-үй", "34-пәтер"
  new RegExp(`${NOT_L}(?:д\\.|дом|кв\\.|квартира|корп\\.|корпус)\\s*\\d+[\\w/-]*`, 'giu'),
  /(?<!\d)\d+[а-яa-z]?\s?-?\s?(?:үй|пәтер)(?![\p{L}])/giu,
];

export function redact(text) {
  return patterns.reduce((str, pattern) => str.replace(pattern, '[•••]'), text);
}

// ---------- Text read from a photo ----------
// Reading a photo glues, splits or misspells names, so the patterns above miss some of them.
// Here a name is found by its place: before "(далее — Работник)" and on the signature line.
const ROLES = 'Наймодател|Нанимател|Арендодател|Арендатор|Работник|Работодател|За[её]мщик|Займодав|Заимодав|Кредитор|Покупател|Продав|Заказчик|Исполнител|Подрядчик|Жұмыскер|Қызметкер|Жұмыс беруші|Қарыз алушы|Қарыз беруші|Жалға алушы|Жалға беруші|Жалдаушы';
const COMPANY = /(?:ТОО|ЖШС|АО\b|АҚ|МФО|МҚҰ|ИП|ЖК|ОО\b|«|"|“)/u;
const HERE = '\\(\\s*(?:далее|бұдан әрі|именуем)';
const beforeRole = new RegExp(`(^|[\\s,;.-])([${UP}][\\p{L}.,'’-]*[\\s.,:]*(?:(?:[${UP}][\\p{L}.,'’-]*|\\p{Ll}[.,])[\\s.,:]*){0,4})(?=${HERE})`, 'gmu');
const signature = new RegExp(`^([^\\p{L}\\n]{0,4}(?:${ROLES})[\\p{L}]{0,3})(?=[^\\p{L}\\d]|[${UP}])([^\\n]{2,70})$`, 'gimu');
// "ИвановИ. И.", "Иванов. И. И.", "Иванов .И. И."
const glued = new RegExp(`${NOT_L}[${UP}][\\p{L}]{2,}(?:-[${UP}][${LO}]+)?[ .,:]{0,3}[${UP}][.,]\\s?[${UP}](?:[.,]|${END_L})`, 'gu');
const street = new RegExp(`${NOT_L}(?:(?:ул|пр|мкр|пер)[.,]?\\s*["'«“][^,;\\n]{0,40}|(?:ул|мкр)\\.\\s*[\\p{L}\\d-]{3,}(?:[ \\t]+[${UP}][\\p{L}-]+)?)`, 'giu');

// A clause also starts with "Работник обязан…" or "Работник - не вправе…". A signature has
// a capitalised name after the role and no ordinary words.
function isSignature(rest) {
  const words = rest.match(/\p{L}+/gu) || [];
  return !COMPANY.test(rest) && words.length > 0 && words.length <= 6
    && /^\p{Lu}/u.test(words[0]) && !words.some(word => /^\p{Ll}{3,}/u.test(word));
}
const besideRole = new RegExp(`${NOT_L}(?!және[ \\t])([\\p{L}-]{3,})[ \\t]+\\[•••\\](?=\\s*${HERE})`, 'giu');

export function redactScan(text) {
  const out = text
    .replace(beforeRole, (all, start, name) => (COMPANY.test(name) ? all : `${start}[•••] `))
    .replace(signature, (all, role, rest) => (isSignature(rest) ? `${role}: [•••]` : all))
    .replace(glued, '[•••]')
    .replace(street, '[•••]');
  // A surname read without its capital letter, next to initials that are already hidden.
  return redact(out).replace(besideRole, (all, name) => (COMPANY.test(name) ? all : '[•••]'));
}
