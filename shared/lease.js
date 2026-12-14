// Only explicit, typed terms are accepted from the language model.
// Party details never need to leave the form.
export const requiredTerms = ['rent', 'deposit', 'start', 'end', 'day', 'utilities'];
export const leaseKeys = [...requiredTerms, 'pets'];
export const leaseLaws = ['CCS-601', 'CCS-546', 'CCS-552', 'CCS-553', 'CCS-561'];

function dateOK(v) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(v);
  return Number.isFinite(+date) && date.toISOString().startsWith(v);
}

export function leaseTerms(raw) {
  const terms = {};
  for (const k of leaseKeys) {
    const v = raw?.[k];
    if (typeof v !== 'string' || !v) continue;
    if (k === 'utilities' ? ['included','separate'].includes(v)
      : k === 'pets' ? ['yes','no'].includes(v)
      : k === 'start' || k === 'end' ? dateOK(v)
      : k === 'day' ? /^([1-9]|1\d|2[0-8])$/.test(v)
      : /^(0|[1-9]\d{0,9})$/.test(v) && (k === 'deposit' || v !== '0')) terms[k] = v;
  }
  return terms;
}

export function leaseReady(data) {
  const fields = leaseTerms(data);
  return requiredTerms.every(k => fields[k]) && fields.start < fields.end;
}

export function leaseDocument(d, lang = 'ru') {
  if (!leaseReady(d)) throw new Error('Incomplete lease');
  return leaseBlocks(d, lang).map(block => block.text).join('\n\n');
}

// The preview and export share one template. Only the preview allows gaps.
export function leaseBlocks(input, lang = 'ru') {
  const { owner, tenant, address, extra } = input;
  const d = { owner, tenant, address, extra, ...leaseTerms(input) };
  const money = v => !v ? '_____ тенге' : Number(v).toLocaleString('ru-RU') + ' тенге';
  const date = v => !v ? '__.__.____' : v.split('-').reverse().join('.');
  const blank = '________________________';
  const name = key => d[key]?.trim() || blank;
  if (lang === 'en') {
    const amount = value => value ? 'KZT ' + Number(value).toLocaleString('en-US') : 'KZT _____';
    return [
      { id: 'title', text: 'RESIDENTIAL LEASE AGREEMENT' },
      { id: 'place', text: 'Place ' + blank + '       Date ' + blank },
      { id: 'owner tenant', text: `${name('owner')} (Landlord) and ${name('tenant')} (Tenant) agree as follows.` },
      { id: 'h1', text: '1. Property and term' },
      { id: 'address start end', text: `The Landlord leases the apartment at ${name('address')} to the Tenant for residential use from ${date(d.start)} through ${date(d.end)} inclusive. The Landlord confirms the right to lease the apartment and provides proof before handing over the keys.` },
      { id: 'handover', text: 'At handover and return the parties sign records listing the inventory, defects, meter readings and number of keys.' },
      { id: 'h2', text: '2. Payments' },
      { id: 'rent day', text: `Monthly rent is ${amount(d.rent)}. The first payment is due at handover. Later payments are due by day ${d.day || '__'} of each current month. Partial months are prorated by days of occupancy. A bank record or receipt confirms payment. The parties agree rent changes in writing subject to applicable law.` },
      { id: 'utilities', text: !d.utilities ? 'Utilities ____________________' : d.utilities === 'included' ? 'Rent includes utilities. The Landlord pays the bills.' : 'The Tenant pays utility bills separately for the lease period upon presentation.' },
      { id: 'deposit', text: !d.deposit ? 'Deposit ____________________' : d.deposit === '0' ? 'No deposit is required.' : `The Tenant pays a deposit of ${amount(d.deposit)} at handover. The Landlord returns it within seven calendar days after the apartment is returned. Deductions require a written calculation and evidence of outstanding debt or damage caused by the Tenant. Normal wear is excluded.` },
      { id: 'h3', text: '3. Use and repairs' },
      { id: 'repairs', text: 'The Landlord keeps the apartment habitable and pays for major repairs and urgent repairs outside the responsibility of the Tenant. The Tenant takes care of the apartment, pays for routine repairs and reports emergencies immediately.' },
      { id: 'pets', text: d.pets === 'yes' ? 'Pets are allowed.' : d.pets === 'no' ? 'Pets are prohibited.' : '' },
      { id: 'h4', text: '4. Termination' },
      { id: 'termination', text: 'The parties may terminate early by agreement or on the grounds and under the procedures provided by Kazakhstan law. The Tenant returns the apartment and keys under a signed record allowing for normal wear.' },
      { id: 'law', text: 'Kazakhstan law applies. Each party receives one signed copy.' },
      { id: 'extra', text: d.extra?.trim() ? '5. Additional terms\n' + d.extra.trim() : '' },
      { id: 'sign', text: 'Contact details and signatures' },
      { id: 'landlord', text: 'Landlord   ' + name('owner') + '   Phone ______________   Signature __________' },
      { id: 'renter', text: 'Tenant   ' + name('tenant') + '   Phone ______________   Signature __________' },
    ].filter(block => block.text);
  }
  return [
    { id: 'title', text: 'ДОГОВОР НАЙМА ЖИЛИЩА' },
    { id: 'place', text: 'Место заключения ' + blank + '       Дата ' + blank },
    { id: 'owner tenant', text: name('owner') + ' (Наймодатель) и ' + name('tenant') + ' (Наниматель) заключили настоящий договор.' },
    { id: 'h1', text: '1. Жилище и срок' },
    { id: 'address start end', text: 'Наймодатель передаёт Нанимателю для проживания квартиру по адресу ' + name('address') + ' с ' + date(d.start) + ' по ' + date(d.end) + ' включительно. Наймодатель подтверждает право передать квартиру внаём и предъявляет подтверждающие документы до передачи ключей.' },
    { id: 'handover', text: 'Стороны оформляют передачу и возврат актами с описью имущества, дефектами, показаниями счётчиков и числом ключей.' },
    { id: 'h2', text: '2. Расчёты' },
    { id: 'rent day', text: 'Плата составляет ' + money(d.rent) + ' в месяц. За первый месяц Наниматель платит при передаче квартиры, далее не позднее ' + (d.day || '__') + '-го числа текущего месяца. За неполный месяц плата рассчитывается пропорционально дням найма. Оплата подтверждается банковским документом или распиской. Изменение платы оформляется письменным соглашением с учётом прав сторон по закону.' },
    { id: 'utilities', text: !d.utilities ? 'Коммунальные услуги ____________________' : d.utilities === 'included' ? 'Коммунальные услуги включены в плату. Счета оплачивает Наймодатель.' : 'Наниматель отдельно оплачивает коммунальные услуги за период найма по предъявленным счетам.' },
    { id: 'deposit', text: !d.deposit ? 'Обеспечительный платёж ____________________' : d.deposit === '0' ? 'Обеспечительный платёж не предусмотрен.' : 'При передаче ключей Наниматель вносит обеспечительный платёж ' + money(d.deposit) + '. Наймодатель возвращает его в течение 7 календарных дней после возврата квартиры. Допускается вычет подтверждённой задолженности и документально обоснованного ущерба по вине Нанимателя с предоставлением письменного расчёта. Нормальный износ не возмещается.' },
    { id: 'h3', text: '3. Пользование и ремонт' },
    { id: 'repairs', text: 'Наймодатель обеспечивает пригодность жилья для проживания, оплачивает капитальный ремонт и неотложный ремонт, за который не отвечает Наниматель. Наниматель бережно пользуется квартирой, выполняет текущий ремонт за свой счёт и незамедлительно сообщает об авариях.' },
    { id: 'pets', text: d.pets === 'yes' ? 'Проживание с домашними животными разрешено.' : d.pets === 'no' ? 'Содержание домашних животных в квартире не допускается.' : '' },
    { id: 'h4', text: '4. Прекращение договора' },
    { id: 'termination', text: 'Досрочное прекращение возможно по соглашению сторон или в порядке и по основаниям, установленным законодательством Республики Казахстан. При прекращении найма Наниматель возвращает квартиру и ключи по акту с учётом нормального износа.' },
    { id: 'law', text: 'К отношениям сторон применяется законодательство Республики Казахстан. Договор составлен в двух экземплярах, по одному для каждой стороны.' },
    { id: 'extra', text: d.extra?.trim() ? '5. Дополнительные условия\n' + d.extra.trim() : '' },
    { id: 'sign', text: 'Контакты и подписи сторон' },
    { id: 'landlord', text: 'Наймодатель   ' + name('owner') + '   Тел. ______________   Подпись __________' },
    { id: 'renter', text: 'Наниматель   ' + name('tenant') + '   Тел. ______________   Подпись __________' },
  ].filter(block => block.text);
}
