import { useState } from 'react';
import { useLabels } from '../lib/labels.js';
import { useI18n } from '../i18n.jsx';
import { scenarios } from '../../shared/impact.js';

/** What the contract costs, laid out like a receipt. The sums come from shared/impact.js. */
export default function Receipt({ terms }) {
  const l = useLabels();
  const { lang } = useI18n();
  const fmt = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU', { maximumFractionDigits: 6 });
  const money = n => fmt.format(n) + '\u00a0₸';
  const [period, setPeriod] = useState(terms.salary ? 3 : Math.min(10, terms.term?.value ?? 10));
  const rows = scenarios(terms, period);
  const fixed = rows.filter(r => !r.variable);
  const changing = rows.filter(r => r.variable);
  const [selection, select] = useState(changing[0]?.key);
  const row = changing.find(r => r.key === selection) || changing[0];
  const months = row?.key === 'earnings';
  const interest = row?.key === 'accrual';
  const max = months ? 12 : interest ? Math.min(60, terms.term?.value ?? 60) : 60;
  const length = Math.min(period, max);
  const count = (n, unit) => (lang === 'kk'
    ? `${n} ${unit === 'day' ? 'күн' : 'ай'}`
    : new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU', { style: 'unit', unit, unitDisplay: 'long' }).format(n)).replace(' ', '\u00a0');
  const span = count(length, months ? 'month' : 'day');
  const days = terms.term && count(terms.term.value, 'day');

  // What the sums are made of. The salary is already part of the line with the slider.
  const parts = [
    ['rent', terms.deposit ? l('', 'Первый месяц', 'First month', 'Бірінші ай') : l('', 'Аренда в месяц', 'Monthly rent', 'Айлық жалдау ақысы')],
    ['deposit', l('', 'Депозит', 'Deposit', 'Депозит')],
    ['principal', l('', 'Сумма микрокредита', 'Loan amount', 'Микрокредит сомасы')],
    ['withheld', l('', 'Сбор, который удержат сразу', 'Fee withheld at once', 'Бірден ұсталатын алым')],
    ['salary', l('', 'Оклад в месяц', 'Monthly salary', 'Айлық жалақы')],
  ].filter(([key]) => terms[key]);
  const names = {
    moveIn: l('', 'Отдашь при въезде', 'You pay to move in', 'Кірерде төлейсің'),
    received: l('', 'Получишь на руки', 'You receive', 'Қолыңа тиеді'),
    repayment: l('', `Вернёшь через ${days}`, `You repay after ${days}`, `${days}нен кейін қайтарасың`),
    rentLate: l('', `Если опоздаешь на ${span}`, `If you are ${span} late`, `${span} кешіксең`),
    loanLate: l('', `Если опоздаешь на ${span}`, `If you are ${span} late`, `${span} кешіксең`),
    accrual: l('', `Проценты за ${span}`, `Interest for ${span}`, `${span} үшін сыйақы`),
    earnings: l('', `За ${span}, до удержаний`, `For ${span}, before deductions`, `${span} үшін, ұсталымға дейін`),
  };
  const formula = ({ key, inputs }) => {
    const [x, y, z] = inputs.map(k => terms[k].value);
    if (key === 'moveIn') return `${money(x)} + ${money(y)}`;
    if (key === 'received') return `${money(x)} − ${money(y)}`;
    if (key === 'repayment') return `${money(x)} × (1 + ${fmt.format(y)}% × ${z})`;
    if (key === 'earnings') return `${money(x)} × ${length}`;
    return `${money(x)} × ${fmt.format(y)}% × ${length}`;
  };
  const shown = [...fixed, ...(row ? [row] : [])];
  const quotes = [...new Set(shown.flatMap(r => r.inputs))].map(k => terms[k].quote);

  return (
    <section className="receipt" aria-label={l('', 'Суммы по договору', 'Sums in the contract', 'Шарттағы сомалар')}>
      <dl className="rc-parts">
        {parts.map(([key, name]) => (
          <div key={key}>
            <dt>{key === 'withheld' ? <mark className="marked">{name}</mark> : name}</dt>
            <dd>{key === 'withheld' && '−'}{money(terms[key].value)}</dd>
          </div>
        ))}
      </dl>
      {fixed.length > 0 && (
        <dl className="rc-totals">
          {fixed.map(r => <div key={r.key}><dt>{names[r.key]}</dt><dd>{money(r.amount)}</dd></div>)}
        </dl>
      )}
      {row && (
        <div className={`rc-if${fixed.length ? '' : ' is-main'}`}>
          {changing.length > 1 && (
            <div className="rc-tabs">
              {changing.map(r => (
                <button key={r.key} type="button" aria-pressed={r.key === row.key} onClick={() => {
                  select(r.key);
                  if (r.key === 'accrual') setPeriod(Math.min(period, terms.term?.value ?? 60));
                }}>
                  {r.key === 'accrual' ? l('', 'Проценты', 'Interest', 'Сыйақы') : l('', 'Просрочка', 'Late payment', 'Кешіктіру')}
                </button>
              ))}
            </div>
          )}
          <label>
            <span className="rc-line"><span>{names[row.key]}</span> <output>{months ? '' : '+'}{money(row.amount)}</output></span>
            <input type="range" min={months ? 1 : 0} max={max} value={length} aria-valuetext={span}
              style={{ '--at': `${((length - (months ? 1 : 0)) / (max - (months ? 1 : 0))) * 100}%` }}
              onChange={e => setPeriod(+e.target.value)} />
          </label>
        </div>
      )}
      <p className="rc-note">
        {Object.values(terms).some(v => !v.matched) && l('', 'Сверь распознанные цифры с оригиналом. ', 'Check extracted numbers against the original. ', 'Сандарды түпнұсқамен салыстырыңыз. ')}
        {l('', 'Оценка по пунктам договора. Закон и другие условия могут изменить сумму.',
          'An estimate from the quoted clauses. The law and other clauses may change the sum.',
          'Шарт тармақтары бойынша есеп. Заң мен өзге талаптар соманы өзгертуі мүмкін.')}
      </p>
      <details className="rc-how">
        <summary>{l('', 'Как посчитали', 'How we counted', 'Қалай есептедік')}</summary>
        <dl>
          {shown.map(r => <div key={r.key}><dt>{names[r.key]}</dt><dd>{formula(r)} = {money(r.amount)}</dd></div>)}
        </dl>
        <p>{l('', 'Цифры взяты из этих пунктов:', 'The numbers come from these clauses:', 'Сандар мына тармақтардан алынды:')}</p>
        {[...new Set(quotes)].map(q => <blockquote key={q}>{q}</blockquote>)}
      </details>
    </section>
  );
}
