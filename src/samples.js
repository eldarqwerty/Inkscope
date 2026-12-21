import { sampleReplacements, sampleTerms } from './sampleReview.js';
// Demo contracts. Fictional parties; clauses are modelled on typical problems
// in Kazakhstan rental, employment and microloan contracts. Results are precomputed,
// so the demo works offline and without an API key.

const RENT_TEXT = `ДОГОВОР НАЙМА ЖИЛОГО ПОМЕЩЕНИЯ № 14/26
г. Алматы, 25 августа 2026 г.

Сериков А. Б. (далее — Наймодатель) и Жумабекова Д. Е. (далее — Наниматель) заключили настоящий договор о нижеследующем.

1. ПРЕДМЕТ ДОГОВОРА
1.1. Наймодатель предоставляет Нанимателю во временное пользование двухкомнатную квартиру по адресу: г. Алматы, мкр. Аксай-4, д. 12, кв. 57 (далее — Квартира).

2. СРОК
2.1. Договор заключён на 11 (одиннадцать) месяцев: с 1 сентября 2026 г. по 31 июля 2027 г.

3. ОПЛАТА
3.1. Плата за наём составляет 220 000 (двести двадцать тысяч) тенге в месяц и вносится не позднее 1-го числа каждого месяца.
3.2. Наймодатель вправе в любое время изменить размер платы, уведомив Нанимателя за 10 дней.
3.3. Коммунальные услуги оплачиваются Нанимателем отдельно по квитанциям.

4. ДЕПОЗИТ
4.1. При подписании договора Наниматель вносит депозит в размере 220 000 тенге.
4.2. Депозит не возвращается, если Наниматель выезжает до окончания срока договора по любой причине.

5. РЕМОНТ
5.1. Все виды ремонта, включая капитальный, а также замена сантехники и бытовой техники производятся за счёт Нанимателя.

6. ОТВЕТСТВЕННОСТЬ
6.1. За просрочку оплаты Наниматель уплачивает пеню в размере 2% от месячной платы за каждый день просрочки.

7. РАСТОРЖЕНИЕ
7.1. Наймодатель вправе расторгнуть договор в одностороннем порядке, уведомив Нанимателя за 3 дня, без возврата депозита.

8. ПРОЧЕЕ
8.1. Договор составлен в двух экземплярах, по одному для каждой из сторон.

Наймодатель: ____________ Сериков А. Б.
Наниматель: ____________ Жумабекова Д. Е.`;

const JOB_TEXT = `ТРУДОВОЙ ДОГОВОР № 07-ТД
г. Астана, 2 сентября 2026 г.

ТОО «Demo Media» (далее — Работодатель) и Ахметова А. Н. (далее — Работник) заключили настоящий трудовой договор.

1. Работник принимается на должность младшего SMM-специалиста.
2. Дата начала работы — 15 сентября 2026 г. Договор заключён на неопределённый срок. Место работы: г. Астана, пр. Мангилик Ел, 55.
3. Работнику устанавливается испытательный срок продолжительностью 6 (шесть) месяцев.
4. Режим работы: пятидневная рабочая неделя с 9:00 до 18:00. Работник обязан при необходимости работать сверхурочно и в выходные дни; такая работа дополнительно не оплачивается.
5. Должностной оклад — 280 000 тенге в месяц. Заработная плата выплачивается до 25-го числа месяца, следующего за отработанным.
6. Работодатель вправе удерживать из заработной платы стоимость любого ущерба, причинённого Работником, в полном размере без согласия Работника.
7. Работнику предоставляется ежегодный оплачиваемый трудовой отпуск продолжительностью 24 календарных дня.
8. Работник обязан уведомить Работодателя о расторжении договора не менее чем за 1 (один) месяц.
9. В течение 2 (двух) лет после увольнения Работник не вправе работать в компаниях, оказывающих услуги в сфере маркетинга и SMM, на территории Республики Казахстан. Компенсация за данное ограничение не выплачивается.

Работодатель: ____________ ТОО «Demo Media»
Работник: ____________ Ахметова А. Н.`;

const LOAN_TEXT = `ДОГОВОР О ПРЕДОСТАВЛЕНИИ МИКРОКРЕДИТА № МК-458812
г. Шымкент, 3 сентября 2026 г.

ТОО «МФО Demo Finance» (далее — МФО) и Касымов Е. Т. (далее — Заёмщик) заключили настоящий договор.

1. МФО предоставляет Заёмщику микрокредит в размере 150 000 (сто пятьдесят тысяч) тенге на срок 30 календарных дней. Дата возврата — 3 октября 2026 г.
2. Вознаграждение составляет 0,3% от суммы микрокредита за каждый день пользования.
3. За рассмотрение заявки Заёмщик уплачивает сервисный сбор 4 500 тенге, который удерживается из суммы микрокредита при выдаче.
4. При просрочке платежа начисляется неустойка в размере 1% от суммы микрокредита за каждый день просрочки.
5. При досрочном погашении Заёмщик уплачивает комиссию в размере 5% от суммы досрочно погашаемого основного долга, а вознаграждение начисляется за весь срок микрокредита.
6. МФО вправе в одностороннем порядке изменять ставку вознаграждения, уведомив Заёмщика через SMS.
7. Заёмщик даёт согласие на передачу сведений о задолженности третьим лицам, включая работодателя и родственников, указанных в анкете.

МФО: ____________ ТОО «МФО Demo Finance»
Заёмщик: ____________ Касымов Е. Т.`;

const f = (risk, quote, lawRefId, lawStatus, t) => ({ risk, quote, lawRefId, lawStatus, t });
const m = (lawRefId, t) => ({ lawRefId, t });

export const SAMPLES = {
  rent: {
    id: 'rent',
    contractType: 'rent',
    text: RENT_TEXT,
    deadlineISO: '2027-06-30',
    summary: {
      en: {
        title: 'Apartment lease, Almaty',
        overview: 'An 11-month lease for a 2-room flat that lets the landlord raise rent or evict on 3 days\' notice while keeping your deposit.',
        parties: 'A. B. Serikov (landlord) and D. E. Zhumabekova (tenant)',
        money: '220,000 ₸/month + utilities; 220,000 ₸ deposit; 2% of monthly rent per day late',
        dates: 'Signed 25 Aug 2026; lease 1 Sep 2026 – 31 Jul 2027; rent due by the 1st',
        term: '11 months, fixed',
        deadlineLabel: 'Tell the landlord if you will move out or renew',
      },
      ru: {
        title: 'Аренда квартиры, Алматы',
        overview: 'Договор на 11 месяцев за двухкомнатную квартиру, по которому хозяин может поднять цену или выселить за 3 дня и оставить себе депозит.',
        parties: 'Сериков А. Б. (наймодатель) и Жумабекова Д. Е. (наниматель)',
        money: '220 000 ₸/мес + коммуналка; депозит 220 000 ₸; пеня 2% от месячной платы в день',
        dates: 'Подписан 25.08.2026; срок 01.09.2026 – 31.07.2027; оплата до 1-го числа',
        term: '11 месяцев, фиксированный',
        deadlineLabel: 'Сообщить хозяину о выезде или продлении',
      },
      kk: {
        title: 'Пәтер жалдау, Алматы',
        overview: 'Екі бөлмелі пәтерді 11 айға жалдау шарты: иесі бағаны көтеріп немесе 3 күнде шығарып жіберіп, депозитті өзінде қалдыра алады.',
        parties: 'Сериков А. Б. (жалға беруші) және Жумабекова Д. Е. (жалға алушы)',
        money: 'Айына 220 000 ₸ + коммуналдық; депозит 220 000 ₸; кешіктірсе күніне айлық ақының 2%-ы',
        dates: 'Қол қойылды 25.08.2026; мерзімі 01.09.2026 – 31.07.2027; ақы айдың 1-іне дейін',
        term: '11 ай, белгіленген',
        deadlineLabel: 'Иесіне шығатыныңызды не ұзартатыныңызды айту',
      },
    },
    flags: [
      f('high', 'Наймодатель вправе расторгнуть договор в одностороннем порядке, уведомив Нанимателя за 3 дня, без возврата депозита.', 'CCS-556', 'below_default', {
        en: { title: 'Eviction on 3 days\' notice', explanation: 'The landlord can end the lease for any reason with 3 days\' notice and keep your 220,000 ₸ deposit. By law, early termination by one side normally needs a reason and goes through court.', whatToSay: 'Could we change clause 7.1 so that either side can end the lease with 30 days\' written notice, and the deposit is returned if I am not at fault? Three days is not enough to find a new place.' },
        ru: { title: 'Выселение за 3 дня', explanation: 'Хозяин может расторгнуть договор без причины за 3 дня и оставить себе депозит 220 000 ₸. По закону досрочное расторжение по требованию одной стороны обычно требует основания и идёт через суд.', whatToSay: 'Давайте изменим п. 7.1: каждая сторона может расторгнуть договор, письменно предупредив за 30 дней, а депозит возвращается, если нет моей вины. За 3 дня невозможно найти новое жильё.' },
        kk: { title: '3 күнде шығарып жіберу', explanation: 'Үй иесі шартты себепсіз 3 күнде бұзып, 220 000 ₸ депозитті өзінде қалдыра алады. Заң бойынша бір тараптың талабымен мерзімінен бұрын бұзу әдетте негізді қажет етеді және сот арқылы өтеді.', whatToSay: '7.1-тармақты өзгертейік: әр тарап 30 күн бұрын жазбаша ескертіп, шартты бұза алады, ал менің кінәм болмаса депозит қайтарылады. 3 күнде жаңа үй табу мүмкін емес.' },
      }),
      f('high', 'Депозит не возвращается, если Наниматель выезжает до окончания срока договора по любой причине.', '', 'none', {
        en: { title: 'Deposit lost if you leave early', explanation: 'Moving out even one week early, for any reason, costs you the full 220,000 ₸ deposit. There is no notice option that lets you leave safely.', whatToSay: 'Could we agree that I can leave early with 30 days\' notice and get the deposit back minus any real damage or unpaid rent?' },
        ru: { title: 'Депозит сгорает при раннем выезде', explanation: 'Если выехать раньше даже на неделю, по любой причине, вы теряете все 220 000 ₸. Нет способа уйти, предупредив заранее.', whatToSay: 'Давайте договоримся: я могу выехать раньше, предупредив за 30 дней, и депозит возвращается за вычетом реального ущерба или долга по оплате.' },
        kk: { title: 'Ерте шықсаңыз депозит күйеді', explanation: 'Кез келген себеппен бір апта ерте шықсаңыз да, 220 000 ₸ толық жоғалады. Алдын ала ескертіп кетудің жолы жоқ.', whatToSay: 'Келісейік: 30 күн бұрын ескертіп, ерте шыға аламын, ал депозит нақты залал немесе төленбеген ақы шегеріліп қайтарылады.' },
      }),
      f('high', 'Все виды ремонта, включая капитальный, а также замена сантехники и бытовой техники производятся за счёт Нанимателя.', 'CCS-552', 'below_default', {
        en: { title: 'You pay for major repairs', explanation: 'A broken boiler, pipes or fridge would be your bill. By default the law puts major and urgent repairs on the landlord; this clause flips that.', whatToSay: 'By default the Civil Code (Art. 552) puts major and urgent repairs on the landlord. Could clause 5.1 say I cover routine upkeep, and major repairs and replacing appliances stay with you?' },
        ru: { title: 'Капремонт за ваш счёт', explanation: 'Сломается котёл, трубы или холодильник — платите вы. По общему правилу закона капитальный и неотложный ремонт делает наймодатель, а этот пункт переворачивает правило.', whatToSay: 'По ГК (ст. 552) капитальный и неотложный ремонт по общему правилу лежит на наймодателе. Предлагаю в п. 5.1 указать, что я делаю текущий ремонт, а капремонт и замена техники — за вами.' },
        kk: { title: 'Күрделі жөндеу сіздің есебіңізден', explanation: 'Қазан, құбыр не тоңазытқыш бұзылса — сіз төлейсіз. Заңның жалпы ережесі бойынша күрделі және кезек күттірмейтін жөндеуді жалға беруші жасайды, ал бұл тармақ оны керісінше етеді.', whatToSay: 'АК 552-бабы бойынша күрделі жөндеу жалпы ереже бойынша жалға берушіге жүктеледі. 5.1-тармақта ағымдағы жөндеу менде, ал күрделі жөндеу мен техниканы ауыстыру сізде деп жазайық.' },
      }),
      f('medium', 'Наймодатель вправе в любое время изменить размер платы, уведомив Нанимателя за 10 дней.', 'CCS-546', 'below_default', {
        en: { title: 'Rent can rise at any time', explanation: 'The landlord can raise the rent every month with 10 days\' notice. By default the law allows a change no more than once a year.', whatToSay: 'Could we fix the rent at 220,000 ₸ for the full 11 months, as the Civil Code default (Art. 546) allows changes no more than once a year?' },
        ru: { title: 'Цену могут поднять когда угодно', explanation: 'Хозяин может повышать плату хоть каждый месяц, предупредив за 10 дней. По общему правилу закона плата меняется не чаще раза в год.', whatToSay: 'Давайте зафиксируем плату 220 000 ₸ на все 11 месяцев: по общему правилу ГК (ст. 546) плата меняется не чаще раза в год.' },
        kk: { title: 'Бағаны кез келген уақытта көтеруге болады', explanation: 'Үй иесі 10 күн бұрын ескертіп, ақыны ай сайын көтере алады. Заңның жалпы ережесі бойынша ақы жылына бір реттен жиі өзгермейді.', whatToSay: 'АК 546-бабының жалпы ережесі бойынша ақы жылына бір рет қана өзгереді, сондықтан 220 000 ₸ бағаны барлық 11 айға бекітейік.' },
      }),
      f('medium', 'За просрочку оплаты Наниматель уплачивает пеню в размере 2% от месячной платы за каждый день просрочки.', 'CCG-297', 'unclear', {
        en: { title: '2% a day late fee', explanation: 'Ten days late costs 44,000 ₸ on top of rent: about 730% a year. A court can cut a penalty this large, but only if you go to court.', whatToSay: 'Could we lower the late fee in clause 6.1 to 0.1% per day and add a 3-day grace period? 2% a day is far above the landlord\'s real losses.' },
        ru: { title: 'Пеня 2% в день', explanation: 'Десять дней просрочки — это 44 000 ₸ сверху, около 730% годовых. Суд может уменьшить такую неустойку, но только если вы туда пойдёте.', whatToSay: 'Предлагаю снизить пеню в п. 6.1 до 0,1% в день и дать 3 дня отсрочки. 2% в день намного больше реальных убытков наймодателя.' },
        kk: { title: 'Күніне 2% өсімпұл', explanation: 'Он күн кешіктірсеңіз — үстіне 44 000 ₸, жылына шамамен 730%. Сот мұндай айыпты азайта алады, бірақ сотқа барсаңыз ғана.', whatToSay: '6.1-тармақтағы өсімпұлды күніне 0,1%-ға дейін азайтып, 3 күн жеңілдік берейік. Күніне 2% жалға берушінің нақты залалынан әлдеқайда көп.' },
      }),
    ],
    missing: [
      m('', {
        en: { title: 'When and how the deposit comes back', why: 'Without a date, the landlord can delay the refund indefinitely.', suggestedClause: 'The deposit is returned within 5 days after the keys are handed back, minus documented damage beyond normal wear and tear.' },
        ru: { title: 'Когда и как возвращается депозит', why: 'Без срока хозяин может тянуть с возвратом сколько угодно.', suggestedClause: 'Депозит возвращается в течение 5 дней после передачи ключей за вычетом подтверждённого ущерба сверх нормального износа.' },
        kk: { title: 'Депозит қашан және қалай қайтарылады', why: 'Мерзім болмаса, иесі қайтаруды шексіз созуы мүмкін.', suggestedClause: 'Депозит кілттер тапсырылғаннан кейін 5 күн ішінде, қалыпты тозудан асатын расталған залал шегеріліп қайтарылады.' },
      }),
      m('CCS-561', {
        en: { title: 'Move-in inventory with photos', why: 'Proves what was already worn or broken, so you are not charged for it when you leave.', suggestedClause: 'An inventory of furniture, appliances and their condition, with photos and meter readings, is signed on move-in and is an annex to this lease.' },
        ru: { title: 'Акт приёма-передачи с фото', why: 'Доказывает, что было изношено или сломано до вас, чтобы за это не удержали при выезде.', suggestedClause: 'При заселении стороны подписывают акт с описью мебели, техники и их состояния, фото и показаниями счётчиков; акт является приложением к договору.' },
        kk: { title: 'Фотосы бар қабылдау-тапсыру актісі', why: 'Сізге дейін не тозған не бұзылғанын дәлелдейді, шыққанда ол үшін ақы ұсталмайды.', suggestedClause: 'Кірген кезде тараптар жиһаз, техника және олардың жай-күйі, фото мен есептегіш көрсеткіштері бар актіге қол қояды; акт шарттың қосымшасы болып табылады.' },
      }),
    ],
  },

  job: {
    id: 'job',
    contractType: 'job',
    text: JOB_TEXT,
    deadlineISO: '2026-12-15',
    summary: {
      en: {
        title: 'First job: junior SMM specialist, Astana',
        overview: 'A permanent job contract with a probation twice the legal limit, unpaid overtime, late salary and a 2-year ban on working in marketing.',
        parties: 'Demo Media LLP (employer) and A. N. Akhmetova (employee)',
        money: '280,000 ₸/month salary; overtime unpaid; deductions for any damage',
        dates: 'Signed 2 Sep 2026; start 15 Sep 2026; salary by the 25th of the next month',
        term: 'Indefinite; 6-month probation; 1 month notice to resign',
        deadlineLabel: 'Legal probation limit (3 months) ends',
      },
      ru: {
        title: 'Первая работа: младший SMM-специалист, Астана',
        overview: 'Бессрочный трудовой договор: испытательный срок вдвое больше законного, бесплатные переработки, поздняя зарплата и запрет на 2 года работать в маркетинге.',
        parties: 'ТОО «Demo Media» (работодатель) и Ахметова А. Н. (работник)',
        money: 'Оклад 280 000 ₸/мес; переработки не оплачиваются; удержания за любой ущерб',
        dates: 'Подписан 02.09.2026; начало 15.09.2026; зарплата до 25-го числа следующего месяца',
        term: 'Бессрочный; испытательный срок 6 месяцев; уведомление об увольнении за 1 месяц',
        deadlineLabel: 'Конец законного испытательного срока (3 месяца)',
      },
      kk: {
        title: 'Алғашқы жұмыс: кіші SMM-маман, Астана',
        overview: 'Мерзімсіз еңбек шарты: сынақ мерзімі заңдағыдан екі есе ұзақ, үстеме жұмыс төленбейді, жалақы кешігеді және 2 жыл маркетингте жұмыс істеуге тыйым салынады.',
        parties: '«Demo Media» ЖШС (жұмыс беруші) және Ахметова А. Н. (қызметкер)',
        money: 'Айлық 280 000 ₸; үстеме жұмыс төленбейді; кез келген залал үшін ұстап қалу',
        dates: 'Қол қойылды 02.09.2026; басталуы 15.09.2026; жалақы келесі айдың 25-іне дейін',
        term: 'Мерзімсіз; сынақ мерзімі 6 ай; жұмыстан шығу туралы 1 ай бұрын ескерту',
        deadlineLabel: 'Заңды сынақ мерзімі (3 ай) аяқталады',
      },
    },
    flags: [
      f('high', 'Работнику устанавливается испытательный срок продолжительностью 6 (шесть) месяцев.', 'LC-36', 'violates', {
        en: { title: '6-month probation', explanation: 'For a junior role the law allows at most 3 months. During probation you can be let go much more easily.', whatToSay: 'Under Article 36 of the Labor Code, probation for my position can be at most 3 months. Could we correct clause 3 to 3 months?' },
        ru: { title: 'Испытательный срок 6 месяцев', explanation: 'Для обычной должности закон разрешает максимум 3 месяца. На испытательном сроке уволить гораздо проще.', whatToSay: 'По ст. 36 Трудового кодекса испытательный срок для моей должности не может превышать 3 месяца. Прошу исправить п. 3 на 3 месяца.' },
        kk: { title: '6 айлық сынақ мерзімі', explanation: 'Қарапайым лауазым үшін заң ең көбі 3 айға рұқсат береді. Сынақ мерзімінде жұмыстан шығару әлдеқайда оңай.', whatToSay: 'Еңбек кодексінің 36-бабы бойынша менің лауазымым үшін сынақ мерзімі 3 айдан аспауы тиіс. 3-тармақты 3 айға түзетуді сұраймын.' },
      }),
      f('high', 'Работник обязан при необходимости работать сверхурочно и в выходные дни; такая работа дополнительно не оплачивается.', 'LC-77', 'violates', {
        en: { title: 'Unpaid overtime on demand', explanation: 'You agree in advance to stay late and work weekends for free. The law requires your written consent for each overtime and it must be paid.', whatToSay: 'Overtime needs my written consent under Article 77 of the Labor Code and must be paid. Could clause 4 say overtime only by mutual written agreement and paid at the legal rate?' },
        ru: { title: 'Бесплатные переработки по требованию', explanation: 'Вы заранее соглашаетесь бесплатно задерживаться и работать в выходные. По закону на сверхурочную работу нужно ваше письменное согласие, и она оплачивается.', whatToSay: 'По ст. 77 ТК сверхурочная работа возможна только с моего письменного согласия и оплачивается. Предлагаю в п. 4 указать: переработки только по письменному соглашению и с оплатой по закону.' },
        kk: { title: 'Талап бойынша тегін үстеме жұмыс', explanation: 'Сіз кешке қалып, демалыста тегін жұмыс істеуге алдын ала келісесіз. Заң бойынша үстеме жұмысқа жазбаша келісіміңіз керек және ол төленеді.', whatToSay: 'ЕК 77-бабы бойынша үстеме жұмыс тек менің жазбаша келісіміммен және ақылы болады. 4-тармақта үстеме жұмыс тек жазбаша келісіммен және заң бойынша төленеді деп жазайық.' },
      }),
      f('high', 'Заработная плата выплачивается до 25-го числа месяца, следующего за отработанным.', 'LC-113', 'violates', {
        en: { title: 'Salary paid almost a month late', explanation: 'You would wait until the 25th of the next month. The law requires payment no later than the first ten days of the next month.', whatToSay: 'Article 113 of the Labor Code requires salary no later than the first ten days of the next month. Could we set the pay date in clause 5 to the 10th?' },
        ru: { title: 'Зарплата почти на месяц позже', explanation: 'Зарплату придётся ждать до 25-го числа следующего месяца. Закон требует платить не позже первой декады следующего месяца.', whatToSay: 'Ст. 113 ТК требует выплаты зарплаты не позднее первой декады следующего месяца. Прошу указать в п. 5 дату выплаты — до 10-го числа.' },
        kk: { title: 'Жалақы бір айға жуық кешігеді', explanation: 'Жалақыны келесі айдың 25-іне дейін күтуге тура келеді. Заң келесі айдың бірінші онкүндігінен кешіктірмей төлеуді талап етеді.', whatToSay: 'ЕК 113-бабы жалақыны келесі айдың бірінші онкүндігінен кешіктірмей төлеуді талап етеді. 5-тармақта төлем күнін 10-ына дейін деп көрсетуді сұраймын.' },
      }),
      f('high', 'Работодатель вправе удерживать из заработной платы стоимость любого ущерба, причинённого Работником, в полном размере без согласия Работника.', 'LC-115', 'violates', {
        en: { title: 'Salary deductions without consent', explanation: 'The employer could take your whole salary for a broken laptop. The law limits deductions to listed cases or your written consent, and to 50% of pay a month.', whatToSay: 'Under Article 115 of the Labor Code deductions need a legal basis or my written consent and cannot exceed 50% of salary. Could we remove clause 6 or bring it in line with the Code?' },
        ru: { title: 'Удержания из зарплаты без согласия', explanation: 'За сломанный ноутбук могут забрать всю зарплату. Закон допускает удержания только в перечисленных случаях или с письменного согласия и не больше 50% зарплаты в месяц.', whatToSay: 'По ст. 115 ТК удержания возможны только по основаниям закона или с моего письменного согласия и не более 50% зарплаты. Прошу исключить п. 6 или привести его в соответствие с Кодексом.' },
        kk: { title: 'Келісімсіз жалақыдан ұстап қалу', explanation: 'Сынған ноутбук үшін бүкіл жалақыңызды алуы мүмкін. Заң ұстап қалуға тек көрсетілген жағдайларда немесе жазбаша келісіммен және айына жалақының 50%-ынан аспайтын мөлшерде рұқсат береді.', whatToSay: 'ЕК 115-бабы бойынша ұстап қалу тек заң негізімен немесе менің жазбаша келісіммен және жалақының 50%-ынан аспай мүмкін. 6-тармақты алып тастауды не Кодекске сәйкестендіруді сұраймын.' },
      }),
      f('medium', 'В течение 2 (двух) лет после увольнения Работник не вправе работать в компаниях, оказывающих услуги в сфере маркетинга и SMM, на территории Республики Казахстан. Компенсация за данное ограничение не выплачивается.', 'LC-29', 'unclear', {
        en: { title: '2-year ban on marketing jobs', explanation: 'After leaving you could not work in marketing anywhere in Kazakhstan for 2 years, with no compensation. The Code expects a separate non-compete agreement for listed positions.', whatToSay: 'A 2-year ban without compensation would block my whole career start. Could we drop clause 9, or replace it with a confidentiality clause, as Article 29 expects a separate non-compete agreement?' },
        ru: { title: 'Запрет на работу в маркетинге на 2 года', explanation: 'После увольнения 2 года нельзя работать в маркетинге по всему Казахстану, без компенсации. Кодекс предполагает отдельный договор о неконкуренции для должностей из перечня.', whatToSay: 'Запрет на 2 года без компенсации закроет мне начало карьеры. Предлагаю исключить п. 9 или заменить его условием о конфиденциальности: ст. 29 ТК предполагает отдельный договор о неконкуренции.' },
        kk: { title: 'Маркетингте 2 жыл жұмыс істеуге тыйым', explanation: 'Жұмыстан кеткен соң 2 жыл бойы бүкіл Қазақстанда маркетингте өтемақысыз жұмыс істей алмайсыз. Кодекс тізімдегі лауазымдар үшін жеке бәсекелеспеу шартын көздейді.', whatToSay: 'Өтемақысыз 2 жылдық тыйым мансабымды бастауға кедергі болады. 9-тармақты алып тастауды не құпиялылық шартымен ауыстыруды ұсынамын: ЕК 29-бабы жеке бәсекелеспеу шартын көздейді.' },
      }),
    ],
    missing: [
      m('LC-28', {
        en: { title: 'Your duties and how you are evaluated', why: 'Without a list of duties anything can be added to your job, and passing probation has no clear criteria.', suggestedClause: 'Job duties are listed in Annex 1 (job description), which the employee receives before signing.' },
        ru: { title: 'Обязанности и критерии оценки', why: 'Без списка обязанностей в работу можно добавить что угодно, а прохождение испытательного срока не имеет критериев.', suggestedClause: 'Трудовые обязанности указаны в Приложении 1 (должностная инструкция), которое Работник получает до подписания договора.' },
        kk: { title: 'Міндеттеріңіз және бағалау критерийлері', why: 'Міндеттер тізімі болмаса, жұмысқа кез келген нәрсе қосылуы мүмкін, ал сынақ мерзімінен өтудің нақты критерийі жоқ.', suggestedClause: 'Еңбек міндеттері 1-қосымшада (лауазымдық нұсқаулық) көрсетілген, оны қызметкер шартқа қол қоймас бұрын алады.' },
      }),
      m('LC-33', {
        en: { title: 'A signed copy for you', why: 'The contract must be in at least two copies and one stays with you; without it you cannot prove your terms.', suggestedClause: 'This contract is made in two copies of equal force; one is handed to the Employee on the day of signing.' },
        ru: { title: 'Подписанный экземпляр у вас', why: 'Договор составляется минимум в двух экземплярах, один у вас; без него не доказать свои условия.', suggestedClause: 'Договор составлен в двух экземплярах, имеющих равную силу; один экземпляр передаётся Работнику в день подписания.' },
        kk: { title: 'Қол қойылған дана сізде болуы', why: 'Шарт кемінде екі данада жасалады, біреуі сізде; онсыз талаптарыңызды дәлелдей алмайсыз.', suggestedClause: 'Шарт бірдей күші бар екі данада жасалды; бір данасы қол қойылған күні Қызметкерге беріледі.' },
      }),
    ],
  },

  loan: {
    id: 'loan',
    contractType: 'loan',
    text: LOAN_TEXT,
    deadlineISO: '2026-10-03',
    summary: {
      en: {
        title: 'Microloan, 150,000 ₸ for 30 days',
        overview: 'A 30-day microloan with a banned service fee, a late penalty twice the legal cap, a fee for repaying early and the right to raise the rate by SMS.',
        parties: 'Demo Finance MFO LLP (lender) and E. T. Kassymov (borrower)',
        money: '150,000 ₸ loan; 0.3% a day interest (13,500 ₸ for 30 days); 4,500 ₸ "service fee"; 1% a day penalty; 5% early-repayment fee',
        dates: 'Signed 3 Sep 2026; repay by 3 Oct 2026',
        term: '30 days',
        deadlineLabel: 'Microloan repayment date',
      },
      ru: {
        title: 'Микрокредит 150 000 ₸ на 30 дней',
        overview: 'Микрокредит на 30 дней с запрещённым сервисным сбором, неустойкой вдвое выше законного предела, комиссией за досрочное погашение и правом поднять ставку через SMS.',
        parties: 'ТОО «МФО Demo Finance» (кредитор) и Касымов Е. Т. (заёмщик)',
        money: 'Кредит 150 000 ₸; 0,3% в день (13 500 ₸ за 30 дней); «сервисный сбор» 4 500 ₸; неустойка 1% в день; комиссия 5% за досрочное погашение',
        dates: 'Подписан 03.09.2026; вернуть до 03.10.2026',
        term: '30 дней',
        deadlineLabel: 'Дата возврата микрокредита',
      },
      kk: {
        title: 'Микрокредит, 30 күнге 150 000 ₸',
        overview: '30 күндік микрокредит: тыйым салынған сервистік алым, заңдағы шектен екі есе жоғары айып, мерзімінен бұрын өтегені үшін комиссия және мөлшерлемені SMS арқылы көтеру құқығы бар.',
        parties: '«МҚҰ Demo Finance» ЖШС (кредитор) және Касымов Е. Т. (қарыз алушы)',
        money: 'Кредит 150 000 ₸; күніне 0,3% (30 күнге 13 500 ₸); 4 500 ₸ «сервистік алым»; күніне 1% айып; мерзімінен бұрын өтегені үшін 5% комиссия',
        dates: 'Қол қойылды 03.09.2026; қайтару 03.10.2026 дейін',
        term: '30 күн',
        deadlineLabel: 'Микрокредитті қайтару күні',
      },
    },
    flags: [
      f('high', 'За рассмотрение заявки Заёмщик уплачивает сервисный сбор 4 500 тенге, который удерживается из суммы микрокредита при выдаче.', 'MF-7', 'violates', {
        en: { title: 'Banned "service fee"', explanation: 'You receive 145,500 ₸ but owe interest on 150,000 ₸. On a personal microloan the lender may charge only interest and a late penalty, nothing else.', whatToSay: 'Under Article 7 of the Law on Microfinance Activity an MFO may not charge any payments on a personal microloan other than interest and penalty. Please remove the 4,500 ₸ fee from clause 3.' },
        ru: { title: 'Запрещённый «сервисный сбор»', explanation: 'На руки вы получите 145 500 ₸, а проценты платите со 150 000 ₸. По потребительскому микрокредиту МФО может брать только вознаграждение и неустойку, больше ничего.', whatToSay: 'По ст. 7 Закона о микрофинансовой деятельности МФО не вправе взимать по потребительскому микрокредиту платежи, кроме вознаграждения и неустойки. Прошу исключить сбор 4 500 ₸ из п. 3.' },
        kk: { title: 'Тыйым салынған «сервистік алым»', explanation: 'Қолыңызға 145 500 ₸ аласыз, ал сыйақыны 150 000 ₸-ден төлейсіз. Тұтынушылық микрокредит бойынша МҚҰ тек сыйақы мен тұрақсыздық айыбын ала алады, басқа ештеңе емес.', whatToSay: 'Микроқаржы қызметі туралы заңның 7-бабы бойынша МҚҰ тұтынушылық микрокредит бойынша сыйақы мен айыптан басқа төлем ала алмайды. 3-тармақтағы 4 500 ₸ алымды алып тастауды сұраймын.' },
      }),
      f('high', 'При просрочке платежа начисляется неустойка в размере 1% от суммы микрокредита за каждый день просрочки.', 'MF-6', 'violates', {
        en: { title: 'Late penalty over the legal cap', explanation: '1% of the whole loan per day is 1,500 ₸ a day. The law caps it at 0.5% of the overdue payment per day for the first 90 days and 10% of the loan per year.', whatToSay: 'Article 6 of the Law on Microfinance Activity caps the penalty at 0.5% of the overdue payment per day for the first 90 days. Please correct clause 4 accordingly.' },
        ru: { title: 'Неустойка выше законного предела', explanation: '1% от всей суммы в день — это 1 500 ₸ ежедневно. Закон ограничивает неустойку 0,5% от просроченного платежа в день первые 90 дней и 10% от суммы кредита в год.', whatToSay: 'Ст. 6 Закона о микрофинансовой деятельности ограничивает неустойку 0,5% от просроченного платежа в день в первые 90 дней. Прошу привести п. 4 в соответствие.' },
        kk: { title: 'Заңдағы шектен жоғары айып', explanation: 'Бүкіл соманың күніне 1%-ы — күн сайын 1 500 ₸. Заң айыпты алғашқы 90 күнде мерзімі өткен төлемнің күніне 0,5%-ымен және жылына кредит сомасының 10%-ымен шектейді.', whatToSay: 'Микроқаржы қызметі туралы заңның 6-бабы айыпты алғашқы 90 күнде мерзімі өткен төлемнің күніне 0,5%-ымен шектейді. 4-тармақты сәйкестендіруді сұраймын.' },
      }),
      f('high', 'При досрочном погашении Заёмщик уплачивает комиссию в размере 5% от суммы досрочно погашаемого основного долга, а вознаграждение начисляется за весь срок микрокредита.', 'MF-7', 'violates', {
        en: { title: 'Fee for repaying early', explanation: 'Paying back early costs 5% extra and you still pay interest for all 30 days. The law forbids early-repayment fees and allows interest only for the days you actually used the money.', whatToSay: 'Articles 4 and 7 of the Law on Microfinance Activity forbid fees for early repayment and require interest only for the actual days of use. Please remove clause 5.' },
        ru: { title: 'Плата за досрочное погашение', explanation: 'Вернуть раньше стоит +5%, и проценты всё равно за все 30 дней. Закон запрещает плату за досрочное погашение и разрешает проценты только за фактические дни.', whatToSay: 'Ст. 4 и 7 Закона о микрофинансовой деятельности запрещают плату за досрочное погашение и требуют начислять вознаграждение только за фактические дни. Прошу исключить п. 5.' },
        kk: { title: 'Мерзімінен бұрын өтегені үшін ақы', explanation: 'Ерте қайтару +5% тұрады, сыйақы бәрібір 30 күнге есептеледі. Заң мерзімінен бұрын өтегені үшін ақы алуға тыйым салады және сыйақыны тек нақты күндерге есептеуге рұқсат береді.', whatToSay: 'Микроқаржы қызметі туралы заңның 4 және 7-баптары мерзімінен бұрын өтегені үшін ақы алуға тыйым салады және сыйақыны нақты күндерге ғана есептеуді талап етеді. 5-тармақты алып тастауды сұраймын.' },
      }),
      f('high', 'МФО вправе в одностороннем порядке изменять ставку вознаграждения, уведомив Заёмщика через SMS.', 'MF-7', 'violates', {
        en: { title: 'Rate can be raised by SMS', explanation: 'The lender could raise your interest after you sign. The law allows one-sided changes only if they improve terms for you.', whatToSay: 'Under Articles 4 and 7 of the Law on Microfinance Activity an MFO may not change the rate one-sidedly except to lower it. Please change clause 6 to allow only reductions.' },
        ru: { title: 'Ставку поднимут через SMS', explanation: 'После подписания МФО может повысить проценты. Закон разрешает односторонние изменения только в пользу заёмщика.', whatToSay: 'По ст. 4 и 7 Закона о микрофинансовой деятельности МФО не вправе менять ставку в одностороннем порядке, кроме снижения. Прошу изменить п. 6: только снижение ставки.' },
        kk: { title: 'Мөлшерлемені SMS арқылы көтереді', explanation: 'Қол қойғаннан кейін МҚҰ сыйақыны көтеруі мүмкін. Заң біржақты өзгертуге тек қарыз алушының пайдасына рұқсат береді.', whatToSay: 'Микроқаржы қызметі туралы заңның 4 және 7-баптары бойынша МҚҰ мөлшерлемені төмендетуден басқа жағдайда біржақты өзгерте алмайды. 6-тармақты тек төмендету деп өзгертуді сұраймын.' },
      }),
      f('medium', 'Заёмщик даёт согласие на передачу сведений о задолженности третьим лицам, включая работодателя и родственников, указанных в анкете.', '', 'none', {
        en: { title: 'Debt info shared with family and employer', explanation: 'If you are late, the lender may tell your boss and relatives about your debt. This is a common pressure tactic you do not have to accept.', whatToSay: 'I do not agree to my debt information being shared with my employer or relatives. Please remove clause 7 or limit it to credit bureaus required by law.' },
        ru: { title: 'Долг расскажут родным и работодателю', explanation: 'При просрочке МФО может сообщить о долге начальнику и родственникам. Это частый способ давления, на который не обязательно соглашаться.', whatToSay: 'Я не согласен на передачу сведений о долге работодателю и родственникам. Прошу исключить п. 7 или ограничить его кредитными бюро, как требует закон.' },
        kk: { title: 'Қарыз туралы туыстарға және жұмыс берушіге айтады', explanation: 'Кешіктірсеңіз, МҚҰ қарызыңыз туралы бастығыңызға және туыстарыңызға хабарлауы мүмкін. Бұл келісуге міндетті емес қысым тәсілі.', whatToSay: 'Қарызым туралы мәліметтердің жұмыс берушіге және туыстарға берілуіне келіспеймін. 7-тармақты алып тастауды не заң талап ететін кредиттік бюролармен шектеуді сұраймын.' },
      }),
    ],
    missing: [
      m('MF-5', {
        en: { title: 'Effective annual rate (GESV)', why: 'It is the real yearly cost of the loan and must be written in the contract; here it is missing. 0.3% a day is about 110% a year before fees.', suggestedClause: 'The effective annual rate of this microloan is __% and does not exceed the limit set by the regulator.' },
        ru: { title: 'ГЭСВ — годовая эффективная ставка', why: 'Это реальная цена кредита за год, и её обязаны указать в договоре; здесь её нет. 0,3% в день — это около 110% годовых без учёта сборов.', suggestedClause: 'Годовая эффективная ставка вознаграждения по микрокредиту составляет __% и не превышает предельного размера, установленного уполномоченным органом.' },
        kk: { title: 'ЖТСМ — жылдық тиімді мөлшерлеме', why: 'Бұл кредиттің жылдық нақты бағасы, оны шартта көрсету міндетті; мұнда жоқ. Күніне 0,3% — алымдарсыз жылына шамамен 110%.', suggestedClause: 'Микрокредит бойынша жылдық тиімді сыйақы мөлшерлемесі __% құрайды және уәкілетті орган белгілеген шектен аспайды.' },
      }),
      m('MF-4', {
        en: { title: 'Total amount to repay', why: 'You should see the full overpayment in tenge before signing, not only daily percentages.', suggestedClause: 'Total to repay on 3 Oct 2026: 163,500 ₸, of which interest 13,500 ₸. No other payments are charged.' },
        ru: { title: 'Итоговая сумма к возврату', why: 'До подписания вы должны видеть полную переплату в тенге, а не только проценты в день.', suggestedClause: 'Итого к возврату 03.10.2026: 163 500 ₸, из них вознаграждение 13 500 ₸. Иные платежи не взимаются.' },
        kk: { title: 'Қайтарылатын жалпы сома', why: 'Қол қоймас бұрын тек күндік пайызды емес, теңгедегі толық артық төлемді көруіңіз керек.', suggestedClause: '03.10.2026 қайтарылатын барлығы: 163 500 ₸, оның ішінде сыйақы 13 500 ₸. Басқа төлемдер алынбайды.' },
      }),
    ],
  },
};

import { localizedSample } from './samplesI18n.js';

// The sample's contract text in the interface language (Russian original otherwise).
export function sampleText(id, lang) {
  return localizedSample(id, lang)?.text ?? SAMPLES[id]?.text ?? '';
}

export const SAMPLE_ORDER = ['rent', 'job', 'loan'];

export function sampleAnalysis(id, lang) {
  const s = SAMPLES[id];
  if (!s) return null;
  const L = ['en', 'ru', 'kk'].includes(lang) ? lang : 'en';
  const loc = localizedSample(id, L);
  const sourceText = loc ? loc.text : s.text;
  return {
    sampleId: id,
    jurisdiction: 'KZ',
    lang: L,
    sourceText,
    financialTerms: sampleTerms(id, sourceText, L),
    summary: { contractType: s.contractType, deadlineISO: s.deadlineISO, ...s.summary[L] },
    flags: s.flags.map(({ t, ...rest }, i) => ({ ...rest, ...(loc ? { quote: loc.quotes[i] } : {}), ...t[L], replacement: sampleReplacements[id][i][['en','ru','kk'].indexOf(L)] })),
    missing: s.missing.map(({ t, ...rest }) => ({ ...rest, ...t[L] })),
  };
}
