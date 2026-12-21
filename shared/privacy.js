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
