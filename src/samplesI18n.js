// English and Kazakh versions of the demo contracts, so the sample text follows the interface language.
// Each text is built from its flag quotes ({1}..{5}), so every highlight always matches the text exactly.
// The Russian originals live in samples.js.

const build = (tpl, quotes) => tpl.replace(/\{(\d)\}/g, (_, n) => quotes[n - 1]);

const RENT_Q = {
  en: [
    'The Landlord may terminate the agreement unilaterally by notifying the Tenant 3 days in advance, without refunding the deposit.',
    'The deposit is not refunded if the Tenant moves out before the end of the term for any reason.',
    'All repairs, including major repairs, as well as replacement of plumbing and household appliances, are made at the Tenant\'s expense.',
    'The Landlord may change the rent at any time by notifying the Tenant 10 days in advance.',
    'For late payment, the Tenant pays a penalty of 2% of the monthly rent for each day of delay.',
  ],
  kk: [
    'Жалға беруші Жалға алушыны 3 күн бұрын хабардар етіп, депозитті қайтармай, шартты біржақты тәртіппен бұзуға құқылы.',
    'Егер Жалға алушы кез келген себеппен шарт мерзімі аяқталғанға дейін шығып кетсе, депозит қайтарылмайды.',
    'Жөндеудің барлық түрлері, оның ішінде күрделі жөндеу, сондай-ақ сантехника мен тұрмыстық техниканы ауыстыру Жалға алушының есебінен жүргізіледі.',
    'Жалға беруші Жалға алушыны 10 күн бұрын хабардар етіп, ақы мөлшерін кез келген уақытта өзгертуге құқылы.',
    'Төлемді кешіктіргені үшін Жалға алушы кешіктірілген әр күн үшін айлық ақының 2% мөлшерінде өсімпұл төлейді.',
  ],
};

const RENT_T = {
  en: `RESIDENTIAL LEASE AGREEMENT No. 14/26
Almaty, 25 August 2026

A. B. Serikov (the "Landlord") and D. E. Zhumabekova (the "Tenant") have agreed as follows.

1. SUBJECT
1.1. The Landlord gives the Tenant temporary use of a two-room apartment at: Almaty, Aksai-4 microdistrict, bldg. 12, apt. 57 (the "Apartment").

2. TERM
2.1. The agreement is concluded for 11 (eleven) months: from 1 September 2026 to 31 July 2027.

3. PAYMENT
3.1. The rent is KZT 220,000 (two hundred and twenty thousand) per month, payable no later than the 1st of each month.
3.2. {4}
3.3. Utilities are paid by the Tenant separately, according to the bills.

4. DEPOSIT
4.1. On signing, the Tenant pays a deposit of KZT 220,000.
4.2. {2}

5. REPAIRS
5.1. {3}

6. LIABILITY
6.1. {5}

7. TERMINATION
7.1. {1}

8. OTHER
8.1. The agreement is made in two copies, one for each party.

Landlord: ____________ A. B. Serikov
Tenant: ____________ D. E. Zhumabekova`,
  kk: `ТҰРҒЫН ҮЙ-ЖАЙДЫ ЖАЛДАУ ШАРТЫ № 14/26
Алматы қ., 2026 жылғы 25 тамыз

Сериков А. Б. (бұдан әрі — Жалға беруші) және Жумабекова Д. Е. (бұдан әрі — Жалға алушы) төмендегілер туралы осы шартты жасасты.

1. ШАРТТЫҢ МӘНІ
1.1. Жалға беруші Жалға алушыға екі бөлмелі пәтерді уақытша пайдалануға береді, мекенжайы: Алматы қ., Ақсай-4 ш.а., 12-үй, 57-пәтер (бұдан әрі — Пәтер).

2. МЕРЗІМІ
2.1. Шарт 11 (он бір) айға жасалды: 2026 жылғы 1 қыркүйектен 2027 жылғы 31 шілдеге дейін.

3. ТӨЛЕМ
3.1. Жалдау ақысы айына 220 000 (екі жүз жиырма мың) теңге және әр айдың 1-күнінен кешіктірілмей төленеді.
3.2. {4}
3.3. Коммуналдық қызметтерді Жалға алушы түбіртектер бойынша бөлек төлейді.

4. ДЕПОЗИТ
4.1. Шартқа қол қойған кезде Жалға алушы 220 000 теңге мөлшерінде депозит енгізеді.
4.2. {2}

5. ЖӨНДЕУ
5.1. {3}

6. ЖАУАПКЕРШІЛІК
6.1. {5}

7. ШАРТТЫ БҰЗУ
7.1. {1}

8. ӨЗГЕ ЕРЕЖЕЛЕР
8.1. Шарт әр тарапқа бір данадан, екі данада жасалды.

Жалға беруші: ____________ Сериков А. Б.
Жалға алушы: ____________ Жумабекова Д. Е.`,
};

const JOB_Q = {
  en: [
    'The Employee is given a probation period of 6 (six) months.',
    'The Employee must work overtime and on weekends when required; such work is not paid extra.',
    'Salary is paid by the 25th of the month following the month worked.',
    'The Employer may deduct the full cost of any damage caused by the Employee from the salary, without the Employee\'s consent.',
    'For 2 (two) years after dismissal, the Employee may not work for companies providing marketing and SMM services in the Republic of Kazakhstan. No compensation is paid for this restriction.',
  ],
  kk: [
    'Қызметкерге 6 (алты) ай ұзақтығында сынақ мерзімі белгіленеді.',
    'Қызметкер қажет болған жағдайда үстеме уақытта және демалыс күндері жұмыс істеуге міндетті; мұндай жұмыс қосымша төленбейді.',
    'Жалақы жұмыс істелген айдан кейінгі айдың 25-күніне дейін төленеді.',
    'Жұмыс беруші Қызметкер келтірген кез келген залалдың құнын Қызметкердің келісімінсіз жалақыдан толық көлемде ұстап қалуға құқылы.',
    'Жұмыстан босатылғаннан кейін 2 (екі) жыл бойы Қызметкер Қазақстан Республикасының аумағында маркетинг және SMM саласында қызмет көрсететін компанияларда жұмыс істеуге құқылы емес. Бұл шектеу үшін өтемақы төленбейді.',
  ],
};

const JOB_T = {
  en: `EMPLOYMENT CONTRACT No. 07-TD
Astana, 2 September 2026

Demo Media LLP (the "Employer") and A. N. Akhmetova (the "Employee") have concluded this employment contract.

1. The Employee is hired as a junior SMM specialist.
2. Start date: 15 September 2026. The contract is concluded for an indefinite term. Place of work: Astana, 55 Mangilik El Ave.
3. {1}
4. Working hours: five-day week, 9:00 to 18:00. {2}
5. Base salary: KZT 280,000 per month. {3}
6. {4}
7. The Employee is granted annual paid leave of 24 calendar days.
8. The Employee must notify the Employer of resignation at least 1 (one) month in advance.
9. {5}

Employer: ____________ Demo Media LLP
Employee: ____________ A. N. Akhmetova`,
  kk: `№ 07-ЕШ ЕҢБЕК ШАРТЫ
Астана қ., 2026 жылғы 2 қыркүйек

«Demo Media» ЖШС (бұдан әрі — Жұмыс беруші) және Ахметова А. Н. (бұдан әрі — Қызметкер) осы еңбек шартын жасасты.

1. Қызметкер кіші SMM-маман лауазымына қабылданады.
2. Жұмысты бастау күні — 2026 жылғы 15 қыркүйек. Шарт белгісіз мерзімге жасалды. Жұмыс орны: Астана қ., Мәңгілік Ел даңғылы, 55.
3. {1}
4. Жұмыс режимі: бес күндік жұмыс аптасы, 9:00-ден 18:00-ге дейін. {2}
5. Лауазымдық айлықақы — айына 280 000 теңге. {3}
6. {4}
7. Қызметкерге 24 күнтізбелік күн ұзақтығында жыл сайынғы ақылы еңбек демалысы беріледі.
8. Қызметкер шартты бұзу туралы Жұмыс берушіні кемінде 1 (бір) ай бұрын хабардар етуге міндетті.
9. {5}

Жұмыс беруші: ____________ «Demo Media» ЖШС
Қызметкер: ____________ Ахметова А. Н.`,
};

const LOAN_Q = {
  en: [
    'For reviewing the application, the Borrower pays a service fee of KZT 4,500, withheld from the loan amount when it is issued.',
    'In case of late payment, a penalty of 1% of the loan amount is charged for each day of delay.',
    'On early repayment, the Borrower pays a fee of 5% of the principal repaid early, and interest is charged for the full term of the loan.',
    'The MFO may change the interest rate unilaterally by notifying the Borrower by SMS.',
    'The Borrower consents to the disclosure of debt information to third parties, including the employer and relatives listed in the application form.',
  ],
  kk: [
    'Өтінімді қарағаны үшін Қарыз алушы 4 500 теңге сервистік алым төлейді, ол микрокредит берілген кезде оның сомасынан ұсталады.',
    'Төлем мерзімі өткен жағдайда кешіктірілген әр күн үшін микрокредит сомасының 1% мөлшерінде тұрақсыздық айыбы есептеледі.',
    'Мерзімінен бұрын өтеген кезде Қарыз алушы мерзімінен бұрын өтелетін негізгі борыш сомасының 5% мөлшерінде комиссия төлейді, ал сыйақы микрокредиттің бүкіл мерзіміне есептеледі.',
    'МҚҰ Қарыз алушыны SMS арқылы хабардар етіп, сыйақы мөлшерлемесін біржақты тәртіппен өзгертуге құқылы.',
    'Қарыз алушы берешек туралы мәліметтерді үшінші тұлғаларға, оның ішінде сауалнамада көрсетілген жұмыс берушіге және туыстарына беруге келісім береді.',
  ],
};

const LOAN_T = {
  en: `MICROLOAN AGREEMENT No. MK-458812
Shymkent, 3 September 2026

Demo Finance MFO LLP (the "MFO") and E. T. Kassymov (the "Borrower") have concluded this agreement.

1. The MFO grants the Borrower a microloan of KZT 150,000 (one hundred and fifty thousand) for 30 calendar days. Repayment date: 3 October 2026.
2. Interest is 0.3% of the loan amount for each day of use.
3. {1}
4. {2}
5. {3}
6. {4}
7. {5}

MFO: ____________ Demo Finance MFO LLP
Borrower: ____________ E. T. Kassymov`,
  kk: `№ МК-458812 МИКРОКРЕДИТ БЕРУ ТУРАЛЫ ШАРТ
Шымкент қ., 2026 жылғы 3 қыркүйек

«МҚҰ Demo Finance» ЖШС (бұдан әрі — МҚҰ) және Қасымов Е. Т. (бұдан әрі — Қарыз алушы) осы шартты жасасты.

1. МҚҰ Қарыз алушыға 150 000 (жүз елу мың) теңге мөлшерінде 30 күнтізбелік күн мерзімге микрокредит береді. Қайтару күні — 2026 жылғы 3 қазан.
2. Сыйақы пайдаланудың әр күні үшін микрокредит сомасының 0,3%-ын құрайды.
3. {1}
4. {2}
5. {3}
6. {4}
7. {5}

МҚҰ: ____________ «МҚҰ Demo Finance» ЖШС
Қарыз алушы: ____________ Қасымов Е. Т.`,
};

const SETS = { rent: [RENT_T, RENT_Q], job: [JOB_T, JOB_Q], loan: [LOAN_T, LOAN_Q] };

// Returns { text, quotes } for a sample in 'en' or 'kk'; null for Russian (the original).
export function localizedSample(id, lang) {
  const set = SETS[id];
  if (!set || !set[0][lang]) return null;
  const quotes = set[1][lang];
  return { text: build(set[0][lang], quotes), quotes };
}
