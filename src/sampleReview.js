import { financialTerms } from '../shared/impact.js';

// Prepared terms reference the same visible clause numbers in each translation.
const clauses = {
  rent: [['rent','3.1','220 000'], ['deposit','4.1','220 000'], ['lateRent','6.1','2']],
  loan: [['principal','1','150 000'], ['withheld','3','4 500'], ['interest','2','0,3'], ['term','1','30'], ['lateLoan','4','1']],
  job: [['salary','5','280 000']],
};

export function sampleTerms(type, text, lang) {
  const lines = text.split('\n');
  const terms = clauses[type].map(([key, number, value]) => ({
    key,
    quote: lines.find(line => line.startsWith(number + '. ')),
    literal: lang === 'en' ? value.replace(',', '.').replace(' ', ',') : value,
  }));
  return financialTerms(type, terms, text);
}

export const sampleReplacements = {
  rent: [
    ['Either party may terminate with 30 days’ written notice, subject to applicable law. The deposit is settled under clause 4.2.',
      'Стороны вправе расторгнуть договор с письменным уведомлением за 30 дней с соблюдением требований закона. Расчёт по депозиту производится по п. 4.2.',
      'Тараптар заң талаптарын сақтай отырып, 30 күн бұрын жазбаша ескертіп шартты бұза алады. Депозит бойынша есеп 4.2-тармаққа сәйкес жүргізіледі.'],
    ['On return of the apartment, the deposit is refunded less documented unpaid rent and damage beyond normal wear.',
      'При возврате квартиры депозит возвращается за вычетом подтверждённой задолженности по найму и ущерба сверх нормального износа.',
      'Пәтер қайтарылғанда депозиттен құжатпен расталған жалдау берешегі мен табиғи тозудан тыс залал шегеріліп, қалдығы қайтарылады.'],
    ['The Tenant covers routine upkeep. The Landlord covers major repairs and appliance replacement unless the Tenant caused the damage.',
      'Наниматель оплачивает текущий ремонт. Наймодатель оплачивает капитальный ремонт и замену техники, если повреждение не вызвано действиями Нанимателя.',
      'Ағымдағы жөндеуді Жалға алушы төлейді. Залалды Жалға алушы келтірмесе, күрделі жөндеуді және техниканы ауыстыруды Жалға беруші төлейді.'],
    ['Rent may change only by written agreement of both parties.',
      'Плата за наём меняется только по письменному соглашению сторон.',
      'Жалдау ақысы тараптардың жазбаша келісімімен ғана өзгереді.'],
    ['A late fee of 0.1% of unpaid rent per day applies from the fourth day of delay, subject to statutory limits.',
      'С четвёртого дня просрочки начисляется пеня 0,1% от суммы задолженности за каждый день в пределах, установленных законом.',
      'Кешігудің төртінші күнінен бастап күн сайын берешектің 0,1% мөлшерінде заң шегінде өсімпұл есептеледі.'],
  ],
  loan: [
    ['The loan is disbursed in full without an application fee.', 'Сумма микрокредита выдаётся полностью без сбора за рассмотрение заявки.', 'Микрокредит өтінімді қарау алымынсыз толық беріледі.'],
    ['Any late charge is calculated only on overdue payments within statutory limits.', 'Неустойка начисляется только на просроченный платёж в пределах, установленных законом.', 'Тұрақсыздық айыбы тек мерзімі өткен төлемге заң шегінде есептеледі.'],
    ['Early repayment is free of charge. Interest accrues only for actual days of use.', 'Досрочное погашение производится без комиссии. Вознаграждение начисляется только за фактические дни пользования.', 'Мерзімінен бұрын өтеу комиссиясыз жүргізіледі. Сыйақы тек нақты пайдаланған күндерге есептеледі.'],
    ['The lender may unilaterally reduce the rate only.', 'Кредитор вправе в одностороннем порядке только снижать ставку.', 'Кредитор мөлшерлемені біржақты тәртіппен тек төмендете алады.'],
    ['Information may be shared only as required by law.', 'Сведения передаются только в случаях, предусмотренных законом.', 'Мәліметтер заңда көзделген жағдайларда ғана беріледі.'],
  ],
  job: [
    ['The probation period is three months.', 'Испытательный срок составляет три месяца.', 'Сынақ мерзімі үш айды құрайды.'],
    ['Overtime and weekend work require consent and compensation in accordance with applicable law.', 'Сверхурочная работа и работа в выходные оформляются и компенсируются в соответствии с трудовым законодательством.', 'Үстеме және демалыс күнгі жұмыс еңбек заңнамасына сәйкес рәсімделіп, өтеледі.'],
    ['Salary is paid by the tenth day of the following month.', 'Заработная плата выплачивается не позднее десятого числа следующего месяца.', 'Жалақы келесі айдың оныншы күнінен кешіктірілмей төленеді.'],
    ['Deductions require a lawful basis and must respect statutory limits.', 'Удержания допустимы только на законных основаниях и в установленных законом пределах.', 'Ұсталымдар тек заңды негіздер бойынша және заң шегінде жүргізіледі.'],
    ['The Employee must keep lawfully protected trade secrets confidential and remains free to work for other employers after termination.', 'Работник сохраняет охраняемую законом коммерческую тайну и после увольнения вправе работать у других работодателей.', 'Қызметкер заңмен қорғалатын коммерциялық құпияны сақтайды және жұмыстан шыққан соң басқа жұмыс берушілерде жұмыс істеуге құқылы.'],
  ],
};
