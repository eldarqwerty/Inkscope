// Short explanations of 25 articles, written by us and compared with the official text on
// adilet.zan.kz. A lawyer has not reviewed them. The other articles that the search can find
// (server/law) have no explanation of ours: the report shows an extract of the official text.
// The model may cite only the ids it was given for this contract; the server drops the rest.

export const LAW_BASE_CHECKED_ON = '2026-12-08';

// What the site says about the base. test/lawSearch.test.js compares it with the real data.
export const LAW_COUNTS = { acts: 8, stored: 1757, searched: 792, explained: 25 };

export const ACTS = {
  LC: {
    doc: 'K1500000414',
    name: {
      en: 'Labor Code of the Republic of Kazakhstan',
      ru: 'Трудовой кодекс РК',
      kk: 'ҚР Еңбек кодексі',
    },
    short: { en: 'Labor Code', ru: 'ТК РК', kk: 'ҚР ЕК' },
  },
  CCG: {
    doc: 'K940001000_',
    name: {
      en: 'Civil Code of Kazakhstan (General Part)',
      ru: 'Гражданский кодекс РК (Общая часть)',
      kk: 'ҚР Азаматтық кодексі (Жалпы бөлім)',
    },
    short: { en: 'Civil Code', ru: 'ГК РК', kk: 'ҚР АК' },
  },
  CCS: {
    doc: 'K990000409_',
    name: {
      en: 'Civil Code of Kazakhstan (Special Part)',
      ru: 'Гражданский кодекс РК (Особенная часть)',
      kk: 'ҚР Азаматтық кодексі (Ерекше бөлім)',
    },
    short: { en: 'Civil Code', ru: 'ГК РК', kk: 'ҚР АК' },
  },
  MF: {
    doc: 'Z1200000056',
    name: {
      en: 'Law of Kazakhstan "On Microfinance Activity"',
      ru: 'Закон РК «О микрофинансовой деятельности»',
      kk: '«Микроқаржы қызметі туралы» ҚР Заңы',
    },
    short: { en: 'Microfinance Law', ru: 'Закон о МФО', kk: 'МҚҰ туралы заң' },
  },
  CP: {
    doc: 'Z100000274_',
    name: { en: 'Law of Kazakhstan "On Consumer Protection"', ru: 'Закон РК «О защите прав потребителей»', kk: '«Тұтынушылардың құқықтарын қорғау туралы» ҚР Заңы' },
    short: { en: 'Consumer Protection Law', ru: 'Закон о защите потребителей', kk: 'Тұтынушылар туралы заң' },
  },
  HO: {
    doc: 'Z970000094_',
    name: { en: 'Law of Kazakhstan "On Housing Relations"', ru: 'Закон РК «О жилищных отношениях»', kk: '«Тұрғын үй қатынастары туралы» ҚР Заңы' },
    short: { en: 'Housing Law', ru: 'Закон о жилищных отношениях', kk: 'Тұрғын үй туралы заң' },
  },
  ED: {
    doc: 'Z070000319_',
    name: { en: 'Law of Kazakhstan "On Education"', ru: 'Закон РК «Об образовании»', kk: '«Білім туралы» ҚР Заңы' },
    short: { en: 'Education Law', ru: 'Закон об образовании', kk: 'Білім туралы заң' },
  },
  PD: {
    doc: 'Z1300000094',
    name: { en: 'Law of Kazakhstan "On Personal Data and its Protection"', ru: 'Закон РК «О персональных данных и их защите»', kk: '«Дербес деректер және оларды қорғау туралы» ҚР Заңы' },
    short: { en: 'Personal Data Law', ru: 'Закон о персональных данных', kk: 'Дербес деректер туралы заң' },
  },
};

export const LAW_REFS = {
  // ---------- Employment (Labor Code, 23.11.2015 No. 414-V) ----------
  'LC-28': {
    act: 'LC', article: '28', topic: 'job',
    title: { en: 'What an employment contract must contain', ru: 'Содержание трудового договора', kk: 'Еңбек шартының мазмұны' },
    rule: {
      en: 'The contract must state the job, workplace, term, start date, working hours, pay and how it can be changed or ended.',
      ru: 'В договоре обязательно указываются трудовая функция, место работы, срок, дата начала, режим работы, оплата и порядок изменения и прекращения.',
      kk: 'Шартта еңбек функциясы, жұмыс орны, мерзімі, басталу күні, жұмыс режимі, еңбекақы және шартты өзгерту мен тоқтату тәртібі көрсетілуге тиіс.',
    },
  },
  'LC-29': {
    act: 'LC', article: '29', topic: 'job',
    title: { en: 'Non-compete condition', ru: 'Условие о неконкуренции', kk: 'Бәсекелеспеу шарты' },
    rule: {
      en: 'A non-compete is a separate agreement between the parties. It sets the limits and may set compensation for the period it applies; it is allowed only for positions listed by the employer.',
      ru: 'Неконкуренция оформляется отдельным договором по соглашению сторон. В нём устанавливаются ограничения и может устанавливаться компенсация; допускается только для должностей из перечня работодателя.',
      kk: 'Бәсекелеспеу тараптардың келісімімен жеке шартпен ресімделеді. Онда шектеулер белгіленеді және өтемақы белгіленуі мүмкін; тек жұмыс беруші бекіткен лауазымдар үшін рұқсат етіледі.',
    },
  },
  'LC-33': {
    act: 'LC', article: '33', topic: 'job',
    title: { en: 'Written contract before you start', ru: 'Письменная форма и допуск к работе', kk: 'Жазбаша нысан және жұмысқа жіберу' },
    rule: {
      en: 'The contract is signed in writing in at least two copies, one for you. You may only be allowed to work after it is signed; changes are made in writing.',
      ru: 'Договор заключается письменно минимум в двух экземплярах, один у работника. Допуск к работе только после заключения договора; изменения вносятся письменно.',
      kk: 'Шарт кемінде екі данада жазбаша жасалады, біреуі қызметкерде болады. Жұмысқа шарт жасалғаннан кейін ғана жіберіледі; өзгерістер жазбаша енгізіледі.',
    },
  },
  'LC-36': {
    act: 'LC', article: '36', topic: 'job',
    title: { en: 'Probation period limit', ru: 'Испытательный срок', kk: 'Сынақ мерзімі' },
    rule: {
      en: 'Probation may not exceed 3 months. Only heads of organizations, their deputies, chief accountants and branch heads can have up to 6 months.',
      ru: 'Испытательный срок не может превышать три месяца. До шести месяцев только для руководителей, их заместителей, главных бухгалтеров и руководителей филиалов.',
      kk: 'Сынақ мерзімі үш айдан аспауы тиіс. Алты айға дейін тек басшыларға, олардың орынбасарларына, бас бухгалтерлерге және филиал басшыларына рұқсат.',
    },
  },
  'LC-56': {
    act: 'LC', article: '56', topic: 'job',
    title: { en: 'Resigning at your own will', ru: 'Увольнение по инициативе работника', kk: 'Қызметкердің бастамасы бойынша шартты бұзу' },
    rule: {
      en: 'You can resign with at least one month of notice; a contract may set a longer notice. If the employer breaks the contract and does not fix it within 7 working days, 3 working days of notice are enough.',
      ru: 'Работник может уволиться, предупредив не менее чем за месяц; договором можно установить более длительный срок. Если работодатель нарушает договор и не исправляет это 7 рабочих дней, достаточно 3 рабочих дней.',
      kk: 'Қызметкер кемінде бір ай бұрын ескертіп, жұмыстан шыға алады; шартта ұзағырақ мерзім белгіленуі мүмкін. Жұмыс беруші шартты бұзып, 7 жұмыс күні ішінде түзетпесе, 3 жұмыс күні жеткілікті.',
    },
  },
  'LC-68': {
    act: 'LC', article: '68', topic: 'job',
    title: { en: '40-hour working week', ru: 'Нормальная продолжительность рабочего времени', kk: 'Жұмыс уақытының қалыпты ұзақтығы' },
    rule: {
      en: 'Normal working time may not exceed 40 hours per week.',
      ru: 'Нормальная продолжительность рабочего времени не должна превышать 40 часов в неделю.',
      kk: 'Жұмыс уақытының қалыпты ұзақтығы аптасына 40 сағаттан аспауы тиіс.',
    },
  },
  'LC-77': {
    act: 'LC', article: '77', topic: 'job',
    title: { en: 'Overtime needs your written consent', ru: 'Сверхурочная работа', kk: 'Үстеме жұмыс' },
    rule: {
      en: 'Overtime is allowed only with the employee\'s written consent, except emergencies listed in the Code. Workers under 18 may not work overtime.',
      ru: 'Сверхурочная работа допускается только с письменного согласия работника, кроме чрезвычайных случаев из Кодекса. Лица до 18 лет к ней не допускаются.',
      kk: 'Үстеме жұмысқа тек қызметкердің жазбаша келісімімен тартуға болады, Кодекстегі төтенше жағдайлардан басқа. 18 жасқа толмағандар жіберілмейді.',
    },
  },
  'LC-88': {
    act: 'LC', article: '88', topic: 'job',
    title: { en: 'Paid annual leave: 24 days', ru: 'Ежегодный оплачиваемый отпуск', kk: 'Жыл сайынғы ақылы еңбек демалысы' },
    rule: {
      en: 'Basic paid annual leave is 24 calendar days unless a longer one is set.',
      ru: 'Основной оплачиваемый ежегодный отпуск — 24 календарных дня, если не установлено больше.',
      kk: 'Негізгі ақылы жыл сайынғы демалыс — 24 күнтізбелік күн, егер көбірек белгіленбесе.',
    },
  },
  'LC-113': {
    act: 'LC', article: '113', topic: 'job',
    title: { en: 'When salary must be paid', ru: 'Сроки выплаты заработной платы', kk: 'Жалақы төлеу мерзімдері' },
    rule: {
      en: 'Salary is paid in tenge at least once a month, no later than the first ten days of the next month. Final pay is due within 3 working days after the contract ends; delays accrue a penalty.',
      ru: 'Зарплата выплачивается в тенге не реже раза в месяц, не позже первой декады следующего месяца. Расчёт при увольнении — не позднее 3 рабочих дней; за задержку начисляется пеня.',
      kk: 'Жалақы теңгемен айына кемінде бір рет, келесі айдың бірінші онкүндігінен кешіктірілмей төленеді. Шарт тоқтағанда есеп айырысу 3 жұмыс күнінен кешіктірілмейді; кешіктіргені үшін өсімпұл есептеледі.',
    },
  },
  'LC-115': {
    act: 'LC', article: '115', topic: 'job',
    title: { en: 'Deductions from salary', ru: 'Удержания из заработной платы', kk: 'Жалақыдан ұстап қалу' },
    rule: {
      en: 'Deductions are allowed only by court order, by law, in cases listed in the article, or with your written consent; the monthly total may not exceed 50% of salary.',
      ru: 'Удержания возможны только по решению суда, по закону, в случаях из статьи или с письменного согласия работника; в месяц не более 50% зарплаты.',
      kk: 'Ұстап қалу тек сот шешімімен, заң бойынша, бапта көрсетілген жағдайларда немесе қызметкердің жазбаша келісімімен мүмкін; айына жалақының 50%-ынан аспайды.',
    },
  },

  // ---------- Civil Code, General Part (27.12.1994) ----------
  'CCG-297': {
    act: 'CCG', article: '297', topic: 'any',
    title: { en: 'Court can cut an excessive penalty', ru: 'Уменьшение размера неустойки', kk: 'Тұрақсыздық айыбын азайту' },
    rule: {
      en: 'If a penalty is excessively large compared to the creditor\'s losses, a court may reduce it at the debtor\'s request.',
      ru: 'Если неустойка чрезмерно велика по сравнению с убытками кредитора, суд по требованию должника вправе её уменьшить.',
      kk: 'Егер тұрақсыздық айыбы кредитордың залалымен салыстырғанда тым көп болса, сот борышкердің талабы бойынша оны азайтуға құқылы.',
    },
  },
  'CCG-401': {
    act: 'CCG', article: '401', topic: 'any',
    title: { en: 'Changing or ending a contract', ru: 'Основания изменения и расторжения договора', kk: 'Шартты өзгерту және бұзу негіздері' },
    rule: {
      en: 'A contract is changed or ended by agreement. One side can force it only through court for a material breach or in cases set by law or the contract.',
      ru: 'Договор изменяется и расторгается по соглашению сторон. По требованию одной стороны только через суд при существенном нарушении или в случаях из закона или договора.',
      kk: 'Шарт тараптардың келісімімен өзгертіледі және бұзылады. Бір тараптың талабымен тек сот арқылы елеулі бұзушылықта немесе заңда не шартта көзделген жағдайларда.',
    },
  },

  // ---------- Civil Code, Special Part: lease & housing (01.07.1999 No. 409) ----------
  'CCS-545': {
    act: 'CCS', article: '545', topic: 'rent',
    title: { en: 'Lease term and notice', ru: 'Срок договора имущественного найма', kk: 'Мүліктік жалдау шартының мерзімі' },
    rule: {
      en: 'A lease without a set term is open-ended; either side may end it with 3 months\' notice for real estate, unless law or the contract says otherwise.',
      ru: 'Договор без указания срока считается бессрочным; каждая сторона может отказаться, предупредив за три месяца при найме недвижимости, если законом или договором не установлено иное.',
      kk: 'Мерзімі көрсетілмеген шарт мерзімсіз болып саналады; жылжымайтын мүлікті жалдағанда әр тарап үш ай бұрын ескертіп бас тарта алады, егер заңда не шартта өзгеше белгіленбесе.',
    },
  },
  'CCS-546': {
    act: 'CCS', article: '546', topic: 'rent',
    title: { en: 'Rent changes: once a year by default', ru: 'Плата по договору найма', kk: 'Жалдау ақысы' },
    rule: {
      en: 'Rent may change no more than once a year unless the parties agree otherwise. The tenant may demand lower rent if conditions get substantially worse through no fault of theirs.',
      ru: 'Размер платы может меняться не чаще раза в год, если стороны не договорились иначе. Наниматель вправе требовать снижения платы, если условия пользования существенно ухудшились не по его вине.',
      kk: 'Ақы мөлшері жылына бір реттен жиі өзгермейді, егер тараптар өзгеше келіспесе. Пайдалану жағдайы жалға алушының кінәсінсіз едәуір нашарласа, ол ақыны азайтуды талап ете алады.',
    },
  },
  'CCS-552': {
    act: 'CCS', article: '552', topic: 'rent',
    title: { en: 'Landlord pays for major and urgent repairs', ru: 'Капитальный и неотложный ремонт — за наймодателем', kk: 'Күрделі және кезек күттірмейтін жөндеу' },
    rule: {
      en: 'By default the landlord pays for major (capital) repairs and urgent repairs the tenant is not responsible for. If not done, the tenant may repair and deduct, ask for lower rent or end the lease.',
      ru: 'По общему правилу наймодатель за свой счёт делает капитальный ремонт и неотложный ремонт, за который наниматель не отвечает. Иначе наниматель может отремонтировать и зачесть, снизить плату или отказаться от договора.',
      kk: 'Жалпы ереже бойынша жалға беруші күрделі жөндеуді және жалға алушы жауап бермейтін кезек күттірмейтін жөндеуді өз есебінен жүргізеді. Әйтпесе жалға алушы өзі жөндеп, ақыдан шегере алады, ақыны азайтуды талап ете алады немесе шарттан бас тарта алады.',
    },
  },
  'CCS-553': {
    act: 'CCS', article: '553', topic: 'rent',
    title: { en: 'Tenant keeps things in working order', ru: 'Обязанности нанимателя по содержанию', kk: 'Жалға алушының міндеттері' },
    rule: {
      en: 'The tenant does routine (current) repairs and upkeep unless the law or contract says otherwise.',
      ru: 'Наниматель поддерживает имущество в исправном состоянии и делает текущий ремонт за свой счёт, если иное не установлено.',
      kk: 'Жалға алушы мүлікті жарамды күйде ұстайды және ағымдағы жөндеуді өз есебінен жүргізеді, егер өзгеше белгіленбесе.',
    },
  },
  'CCS-556': {
    act: 'CCS', article: '556', topic: 'rent',
    title: { en: 'Early termination of a lease', ru: 'Досрочное расторжение договора найма', kk: 'Жалдау шартын мерзімінен бұрын бұзу' },
    rule: {
      en: 'Early termination on one side\'s demand goes through court in listed cases (e.g. rent unpaid more than twice). The landlord must first give the tenant a reasonable chance to fix the problem.',
      ru: 'Досрочное расторжение по требованию одной стороны — в судебном порядке в указанных случаях (например, плата не внесена более двух раз). Наймодатель сначала обязан дать нанимателю разумный срок исправиться.',
      kk: 'Бір тараптың талабымен мерзімінен бұрын бұзу көрсетілген жағдайларда сот тәртібімен жүзеге асады (мысалы, ақы екі реттен көп төленбесе). Жалға беруші алдымен жалға алушыға түзетуге ақылға қонымды мерзім беруі тиіс.',
    },
  },
  'CCS-558': {
    act: 'CCS', article: '558', topic: 'rent',
    title: { en: 'Lease renews if you stay', ru: 'Возобновление договора найма', kk: 'Жалдау шартын жаңарту' },
    rule: {
      en: 'If you keep living there after the term ends and the landlord does not object, the lease renews on the same terms for an indefinite period; 3 months\' written notice to end it for real estate.',
      ru: 'Если наниматель продолжает пользоваться имуществом после срока без возражений наймодателя, договор возобновляется на тех же условиях на неопределённый срок; для недвижимости отказ — письменно за три месяца.',
      kk: 'Мерзім біткеннен кейін жалға беруші қарсы болмай, жалға алушы пайдалануды жалғастырса, шарт сол талаптармен мерзімсізге жаңартылады; жылжымайтын мүлік үшін бас тарту — үш ай бұрын жазбаша.',
    },
  },
  'CCS-561': {
    act: 'CCS', article: '561', topic: 'rent',
    title: { en: 'Normal wear and tear is not damage', ru: 'Возврат имущества с учётом нормального износа', kk: 'Мүлікті қалыпты тозуды ескеріп қайтару' },
    rule: {
      en: 'At the end of the lease the tenant returns the property in the condition received, taking normal wear and tear into account. Only real damage beyond that is compensated.',
      ru: 'По окончании договора наниматель возвращает имущество в том состоянии, в каком получил, с учётом нормального износа. Возмещается только ущерб сверх этого.',
      kk: 'Шарт аяқталғанда жалға алушы мүлікті алған күйінде, қалыпты тозуды ескере отырып қайтарады. Тек одан асатын залал өтеледі.',
    },
  },
  'CCS-601': {
    act: 'CCS', article: '601', topic: 'rent',
    title: { en: 'Housing lease must be written', ru: 'Договор найма жилища', kk: 'Тұрғын үй жалдау шарты' },
    rule: {
      en: 'A contract to rent housing must be concluded in writing.',
      ru: 'Договор найма жилища должен быть заключён в письменной форме.',
      kk: 'Тұрғын үйді жалдау шарты жазбаша нысанда жасалуы тиіс.',
    },
  },

  // ---------- Microfinance Law (26.11.2012 No. 56-V) ----------
  'MF-4': {
    act: 'MF', article: '4', topic: 'loan',
    title: { en: 'Disclosure, early repayment, no one-sided changes', ru: 'Минимальные требования к микрокредитованию', kk: 'Микрокредит берудің ең төменгі талаптары' },
    rule: {
      en: 'The lender must disclose the full terms including the effective annual rate, charge interest only for the days you actually used the money if you repay early, and may not change the contract one-sidedly unless it improves it for you.',
      ru: 'МФО обязана раскрыть все условия, включая ГЭСВ, начислять вознаграждение только за фактические дни пользования при досрочном погашении и не вправе менять договор в одностороннем порядке, кроме улучшения для заёмщика.',
      kk: 'МҚҰ барлық талаптарды, оның ішінде ЖТСМ-ны ашуға, мерзімінен бұрын өтегенде сыйақыны тек нақты пайдаланған күндерге есептеуге міндетті және шартты қарыз алушы үшін жақсартудан басқа жағдайда біржақты өзгерте алмайды.',
    },
  },
  'MF-5': {
    act: 'MF', article: '5', topic: 'loan',
    title: { en: 'Effective annual rate must be stated and capped', ru: 'Годовая эффективная ставка вознаграждения', kk: 'Жылдық тиімді сыйақы мөлшерлемесі' },
    rule: {
      en: 'The effective annual rate may not exceed the cap set by the regulator and the National Bank, and must be stated in the loan contract.',
      ru: 'ГЭСВ не должна превышать предельный размер, установленный уполномоченным органом и Нацбанком, и обязательно указывается в договоре.',
      kk: 'ЖТСМ уәкілетті орган мен Ұлттық Банк белгілеген шекті мөлшерден аспауы тиіс және шартта міндетті түрде көрсетіледі.',
    },
  },
  'MF-6': {
    act: 'MF', article: '6', topic: 'loan',
    title: { en: 'Late-payment penalty cap', ru: 'Предельный размер неустойки', kk: 'Тұрақсыздық айыбының шегі' },
    rule: {
      en: 'For a personal microloan the penalty may not exceed 0.5% of the overdue payment per day for the first 90 days, then 0.03% per day, and no more than 10% of the loan amount per year of the contract.',
      ru: 'По потребительскому микрокредиту неустойка не может превышать 0,5% от просроченного платежа в день первые 90 дней, затем 0,03% в день, и не более 10% от суммы микрокредита за каждый год действия договора.',
      kk: 'Тұтынушылық микрокредит бойынша тұрақсыздық айыбы алғашқы 90 күнде мерзімі өткен төлемнің күніне 0,5%-ынан, кейін күніне 0,03%-ынан және шарттың әр жылына микрокредит сомасының 10%-ынан аспайды.',
    },
  },
  'MF-7': {
    act: 'MF', article: '7', topic: 'loan',
    title: { en: 'What a microlender may not do', ru: 'Что МФО не вправе делать', kk: 'МҚҰ-ға тыйым салынған әрекеттер' },
    rule: {
      en: 'On a personal microloan the lender may not raise the rate one-sidedly, charge any payments other than interest and penalty, charge you for repaying early, or demand interest and penalties accrued after 90 days of overdue.',
      ru: 'По потребительскому микрокредиту МФО не вправе в одностороннем порядке повышать ставку, взимать любые платежи кроме вознаграждения и неустойки, брать плату за досрочное погашение и требовать вознаграждение и неустойку, начисленные после 90 дней просрочки.',
      kk: 'Тұтынушылық микрокредит бойынша МҚҰ мөлшерлемені біржақты көтеруге, сыйақы мен тұрақсыздық айыбынан басқа төлем алуға, мерзімінен бұрын өтегені үшін ақы алуға және 90 күн мерзімі өткеннен кейін есептелген сыйақы мен айыпты талап етуге құқылы емес.',
    },
  },
  'MF-9': {
    act: 'MF', article: '9', topic: 'loan',
    title: { en: 'You may repay early', ru: 'Права заёмщика', kk: 'Қарыз алушының құқықтары' },
    rule: {
      en: 'The borrower has the right to repay the microloan early, in full or in part.',
      ru: 'Заёмщик вправе досрочно полностью или частично вернуть микрокредит.',
      kk: 'Қарыз алушы микрокредитті мерзімінен бұрын толық немесе ішінара қайтаруға құқылы.',
    },
  },
};

// 'CP-8-1' is Article 8-1 of the act CP. Works for every article of the full law base too.
function lawParts(refId) {
  const [, act, article] = /^([A-Z]+)-(\d+(?:-\d+)*)$/.exec(refId || '') || [];
  return act && Object.hasOwn(ACTS, act) ? { act, article } : null;
}

export function lawUrl(refId, lang = 'ru') {
  const act = ACTS[lawParts(refId)?.act];
  if (!act) return null;
  return `https://adilet.zan.kz/${lang === 'kk' ? 'kaz' : 'rus'}/docs/${act.doc}`;
}

export function lawLabel(refId, lang = 'en') {
  const ref = lawParts(refId);
  if (!ref) return '';
  const act = ACTS[ref.act];
  const short = act.short[lang] || act.short.en;
  if (lang === 'kk') return `${short}, ${ref.article}-бап`;
  if (lang === 'ru') return `${short}, ст. ${ref.article}`;
  return `${short}, Art. ${ref.article}`;
}
