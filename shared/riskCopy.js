// Texts for the risks that shared/riskRules.js finds: [title, what it means] in ru, kk and en.
// They describe what the clause can lead to. They never say that the law is broken: the
// status next to the article does that, and only for clear cases.
export const RISK_COPY = {
  'rent-increase': {
    ru: ['Плату могут повысить', 'Хозяин может поднять плату, и заранее неизвестно, сколько придётся платить.'],
    kk: ['Төлем көтерілуі мүмкін', 'Иесі төлемді көтере алады, қанша төлейтініңіз алдын ала белгісіз.'],
    en: ['Rent can go up', 'The landlord can raise the rent, so you do not know what you will pay later.'] },
  'deposit-kept': {
    ru: ['Депозит могут не вернуть', 'По этому пункту депозит могут оставить себе, даже если всё в порядке.'],
    kk: ['Депозит қайтарылмауы мүмкін', 'Осы тармақ бойынша ештеңе бүлдірмесеңіз де, депозит қайтарылмауы мүмкін.'],
    en: ['Deposit may not be returned', 'Under this clause the deposit can be kept even if you damaged nothing.'] },
  'major-repairs': {
    ru: ['Крупный ремонт за твой счёт', 'Тебе могут выставить счёт за трубы, технику или капитальный ремонт чужого жилья.'],
    kk: ['Күрделі жөндеу сіздің есебіңізден', 'Бөтен үйдің құбырын, техникасын немесе күрделі жөндеуін сізге төлетуі мүмкін.'],
    en: ['Major repairs at your cost', 'You may be billed for pipes, appliances or major repairs of someone else’s home.'] },
  eviction: {
    ru: ['Могут быстро выселить', 'Тебя могут попросить уехать почти сразу, и времени найти жильё не будет.'],
    kk: ['Тез шығарып жіберуі мүмкін', 'Сізден бірден кетуді сұрауы мүмкін, басқа баспана табуға уақыт қалмайды.'],
    en: ['You can be moved out fast', 'You may be told to leave almost at once, with no time to find another place.'] },
  'high-penalty': {
    ru: ['Высокая пеня за просрочку', 'Пеня растёт каждый день и быстро становится большой суммой.'],
    kk: ['Кешіктіргені үшін жоғары өсімпұл', 'Өсімпұл күн сайын өсіп, тез арада үлкен сомаға айналады.'],
    en: ['High late penalty', 'The penalty grows every day and quickly becomes a large sum.'] },
  'long-probation': {
    ru: ['Долгий испытательный срок', 'Обычно испытательный срок не дольше трёх месяцев. В это время уволить проще.'],
    kk: ['Сынақ мерзімі ұзақ', 'Әдетте сынақ мерзімі үш айдан аспайды. Бұл кезде жұмыстан шығару оңайырақ.'],
    en: ['Long probation period', 'Probation is normally up to three months. Dismissal is easier during this time.'] },
  'long-week': {
    ru: ['Больше 40 часов в неделю', 'Часов выходит больше обычной рабочей недели. Уточни, как оплачиваются лишние.'],
    kk: ['Аптасына 40 сағаттан көп', 'Сағат саны қалыпты жұмыс аптасынан көп. Артық сағаттың төлемін нақтылаңыз.'],
    en: ['More than 40 hours a week', 'This is more than a normal working week. Ask how the extra hours are paid.'] },
  'unpaid-overtime': {
    ru: ['Переработка без оплаты или согласия', 'Тебя могут вызывать на лишние часы или в выходной без доплаты или без твоего согласия.'],
    kk: ['Үстеме жұмыс төлемсіз немесе келісімсіз', 'Сізді қосымша сағатқа немесе демалыс күні төлемсіз не келісіміңізсіз шақыруы мүмкін.'],
    en: ['Overtime without pay or consent', 'You may be called in for extra hours or on days off without pay or without your consent.'] },
  'late-salary': {
    ru: ['Зарплату платят поздно', 'Деньги приходят позже 10-го числа следующего месяца.'],
    kk: ['Жалақы кеш төленеді', 'Ақша келесі айдың 10-ынан кейін түседі.'],
    en: ['Salary is paid late', 'The money arrives after the 10th day of the next month.'] },
  deductions: {
    ru: ['Вычеты из зарплаты', 'Из зарплаты могут вычесть штраф или ущерб. Для этого обычно нужно твоё письменное согласие или решение суда.'],
    kk: ['Жалақыдан ұстап қалу', 'Жалақыдан айыппұл немесе залал ұсталуы мүмкін. Ол үшін әдетте жазбаша келісіміңіз немесе сот шешімі керек.'],
    en: ['Deductions from salary', 'Fines or damage can be taken from your pay. This usually needs your written consent or a court decision.'] },
  'short-leave': {
    ru: ['Короткий отпуск', 'Отпуск здесь меньше 24 календарных дней.'],
    kk: ['Демалыс қысқа', 'Мұнда демалыс күнтізбелік 24 күннен аз.'],
    en: ['Short annual leave', 'The leave here is under 24 calendar days.'] },
  'non-compete': {
    ru: ['Запрет работать у конкурентов', 'После ухода тебе могут запретить работать по специальности.'],
    kk: ['Бәсекелестерде жұмыс істеуге тыйым', 'Жұмыстан кеткен соң мамандығыңыз бойынша жұмыс істеуге тыйым салуы мүмкін.'],
    en: ['Ban on working for competitors', 'After you leave, you may be barred from working in your field.'] },
  'work-before-contract': {
    ru: ['Работа до договора', 'Ты начнёшь работать без подписанного договора. Доказать условия и оплату будет трудно.'],
    kk: ['Шартсыз жұмыс', 'Шартқа қол қойылмай жұмыс басталады. Талаптар мен төлемді дәлелдеу қиын болады.'],
    en: ['Work before a contract', 'You start work with no signed contract. It will be hard to prove the terms and pay.'] },
  'service-fee': {
    ru: ['Дополнительный сбор', 'Кроме процентов с тебя берут ещё один платёж. Займ выходит дороже, чем кажется.'],
    kk: ['Қосымша алым', 'Пайыздан бөлек тағы бір төлем алынады. Қарыз көрінгеннен қымбатқа түседі.'],
    en: ['Extra fee', 'You are charged another payment on top of interest. The deal costs more than it seems.'] },
  'rate-change': {
    ru: ['Условия займа могут изменить', 'Ставку или условия могут поменять без тебя, и долг вырастет.'],
    kk: ['Қарыз талаптары өзгеруі мүмкін', 'Мөлшерлеме немесе талаптар сізсіз өзгеріп, қарыз өсуі мүмкін.'],
    en: ['Loan terms can change', 'The rate or terms can be changed without you, and the debt will grow.'] },
  'early-repayment': {
    ru: ['Платёж за досрочный возврат', 'Если вернёшь деньги раньше, с тебя могут взять лишнее.'],
    kk: ['Мерзімінен бұрын қайтарғаны үшін төлем', 'Ақшаны ертерек қайтарсаңыз, артық төлетуі мүмкін.'],
    en: ['Charge for early repayment', 'If you repay early, you may be charged extra.'] },
  'rate-hidden': {
    ru: ['Реальная ставка не указана', 'Полную годовую ставку покажут слишком поздно. Без неё нельзя сравнить займы.'],
    kk: ['Нақты мөлшерлеме көрсетілмеген', 'Толық жылдық мөлшерлеме тым кеш көрсетіледі. Онсыз қарыздарды салыстыру мүмкін емес.'],
    en: ['Real rate is not shown', 'The full annual rate is shown too late. Without it you cannot compare loans.'] },
  'data-sharing': {
    ru: ['О долге расскажут другим', 'О долге могут сообщить родным, друзьям или на работу.'],
    kk: ['Қарыз туралы басқаларға айтады', 'Қарызыңызды туыстарға, достарға немесе жұмыс орнына хабарлауы мүмкін.'],
    en: ['Others may be told about your debt', 'Your family, friends or employer may be told about the debt.'] },
  'no-refund': {
    ru: ['Деньги не вернут', 'Если передумаешь или уйдёшь раньше, оплату могут не вернуть.'],
    kk: ['Ақша қайтарылмайды', 'Ойыңыздан қайтсаңыз немесе ерте кетсеңіз, төлем қайтарылмауы мүмкін.'],
    en: ['No refund', 'If you change your mind or leave early, your payment may not be returned.'] },
  'no-liability': {
    ru: ['Снимают с себя ответственность', 'Если тебе причинят вред или сделают плохо, компания заранее отказывается отвечать.'],
    kk: ['Жауапкершіліктен бас тартады', 'Сізге зиян келсе немесе қызмет нашар болса, компания алдын ала жауап беруден бас тартады.'],
    en: ['They refuse responsibility', 'If you are harmed or the service is poor, the company refuses to answer for it in advance.'] },
  'price-change': {
    ru: ['Цену могут поднять', 'Цена может вырасти, уже после оплаты или начала.'],
    kk: ['Баға көтерілуі мүмкін', 'Төлеп қойғаннан немесе бастағаннан кейін баға өсуі мүмкін.'],
    en: ['Price can go up', 'The price can rise after you have already paid or started.'] },
  'auto-renewal': {
    ru: ['Автоматическое продление', 'Договор продлится сам, и деньги могут списать снова.'],
    kk: ['Автоматты ұзарту', 'Шарт өздігінен ұзарады, ақша қайта алынуы мүмкін.'],
    en: ['Automatic renewal', 'The contract renews by itself and you may be charged again.'] },
  'forced-insurance': {
    ru: ['Обязательная страховка', 'Тебя заставляют купить дополнительную услугу, которая тебе может быть не нужна.'],
    kk: ['Міндетті сақтандыру', 'Қажет болмауы мүмкін қосымша қызметті сатып алуға мәжбүрлейді.'],
    en: ['Forced insurance', 'You have to buy an extra service that you may not need.'] },
  'photo-use': {
    ru: ['Фото и видео без спроса', 'Твои снимки могут использовать, например в рекламе, без отдельного согласия.'],
    kk: ['Фото мен видео рұқсатсыз', 'Суреттеріңізді, мысалы жарнамада, бөлек келісімсіз пайдалануы мүмкін.'],
    en: ['Photos used without asking', 'Your pictures can be used, for example in ads, without separate consent.'] },
  'no-warranty': {
    ru: ['Брак не примут', 'Если товар окажется плохим, вернуть или починить его могут отказаться.'],
    kk: ['Ақаулы тауарды қабылдамайды', 'Тауар ақаулы болса, қайтарудан немесе жөндеуден бас тартуы мүмкін.'],
    en: ['Faulty goods not accepted', 'If the product is faulty, they may refuse to take it back or repair it.'] },
  'id-kept': {
    ru: ['Забирают удостоверение', 'Не оставляй документ в залог: без него ты не сможешь подтвердить личность. Предложи показать его.'],
    kk: ['Жеке куәлікті алып қояды', 'Құжатты кепілге қалдырмаңыз: онсыз жеке басыңызды растай алмайсыз. Тек көрсетуді ұсыныңыз.'],
    en: ['They keep your ID', 'Do not leave your ID as a deposit: you cannot prove who you are without it. Offer to show it.'] },
  'no-court': {
    ru: ['Запрещают идти в суд', 'Тебя просят заранее отказаться от защиты своих прав.'],
    kk: ['Сотқа жүгінуге тыйым салады', 'Құқығыңызды қорғаудан алдын ала бас тартуды сұрайды.'],
    en: ['No right to go to court', 'You are asked to give up protecting your rights in advance.'] },
  'unilateral-change': {
    ru: ['Договор меняют без тебя', 'Условия могут изменить после подписания, даже если ты против.'],
    kk: ['Шартты сізсіз өзгертеді', 'Қарсы болсаңыз да, қол қойылған соң талаптарды өзгертуі мүмкін.'],
    en: ['Terms change without you', 'The terms can be changed after signing, even if you disagree.'] },
  entry: {
    ru: ['Заходят без предупреждения', 'К тебе могут зайти в любое время, даже когда тебя нет.'],
    kk: ['Ескертусіз кіреді', 'Сіз жоқта да кез келген уақытта кіруі мүмкін.'],
    en: ['Entry without warning', 'Someone can come in at any time, even when you are away.'] },
  'others-cost': {
    ru: ['Платишь за других', 'Тебе могут достаться чужие долги или ущерб.'],
    kk: ['Басқалар үшін төлейсіз', 'Бөтен біреудің қарызы немесе залалы сізге жүктелуі мүмкін.'],
    en: ['You pay for others', 'Someone else’s debt or damage can become yours.'] },
  'new-roommates': {
    ru: ['Могут подселить людей', 'К тебе могут заселить незнакомых людей без твоего согласия.'],
    kk: ['Бөтен адамдарды кіргізуі мүмкін', 'Келісіміңізсіз бейтаныс адамдарды қоныстандыруы мүмкін.'],
    en: ['Strangers can be moved in', 'People you do not know can be moved in without your consent.'] },
  'house-fine': {
    ru: ['Штраф за мелочь', 'За небольшое нарушение берут заранее заданный штраф. Уточни, можно ли его убрать или уменьшить.'],
    kk: ['Ұсақ нәрсе үшін айыппұл', 'Шағын бұзушылық үшін белгіленген айыппұл алынады. Оны алып тастауға не азайтуға бола ма, нақтылаңыз.'],
    en: ['Fine for small things', 'A fixed fine is charged for a small breach. Ask to remove or reduce it.'] },
  improvements: {
    ru: ['Твой ремонт не оплатят', 'Всё, что ты улучшишь за свои деньги, останется хозяину бесплатно.'],
    kk: ['Жөндеуіңіз өтелмейді', 'Өз ақшаңызға жақсартқан нәрсенің бәрі иесіне тегін қалады.'],
    en: ['Your improvements are not paid back', 'Everything you improve at your own cost stays with the owner for free.'] },
  transfer: {
    ru: ['Переведут без согласия', 'Тебя могут отправить на другую работу или в другое место, не спросив.'],
    kk: ['Келісімсіз ауыстырады', 'Сізді сұрамай басқа жұмысқа немесе басқа жерге ауыстыруы мүмкін.'],
    en: ['Transfer without consent', 'You can be moved to another job or place without being asked.'] },
  'exit-cost': {
    ru: ['Уйти будет дорого', 'Если уйдёшь раньше, с тебя могут потребовать деньги за обучение. Уточни, уменьшается ли сумма со временем.'],
    kk: ['Кету қымбатқа түседі', 'Ерте кетсеңіз, оқу ақысын талап етуі мүмкін. Сома уақыт өте азая ма, нақтылаңыз.'],
    en: ['Leaving is expensive', 'If you leave early, you may have to pay for training. Ask if the sum goes down over time.'] },
  'home-taken': {
    ru: ['Могут забрать имущество', 'За просрочку можно потерять жильё или вещь, которая стоит намного больше долга.'],
    kk: ['Мүлікті алып қоюы мүмкін', 'Төлем кешіксе, қарыздан әлдеқайда қымбат баспанаңыздан не затыңыздан айырылуыңыз мүмкін.'],
    en: ['Property can be taken', 'For a late payment you can lose a home or item worth much more than the debt.'] },
  'no-proof': {
    ru: ['Долг без полученных денег', 'Пункт подтверждает, что деньги у тебя, даже если их не дали.'],
    kk: ['Ақша алмай қарыз болу', 'Ақша берілмесе де, оны алғаныңызды растайсыз.'],
    en: ['Debt without the money', 'You confirm that you got the money even if it was not given.'] },
  'sudden-return': {
    ru: ['Долг потребуют в любой день', 'Всю сумму могут потребовать почти сразу и без причины.'],
    kk: ['Қарызды кез келген күні талап етеді', 'Бүкіл соманы бірден әрі себепсіз талап етуі мүмкін.'],
    en: ['Debt can be called any day', 'The whole sum can be demanded almost at once and without a reason.'] },
  encumbrance: {
    ru: ['Вещь может быть в залоге', 'Покупку могут забрать из-за залога, ареста или розыска, а продавец отвечать не хочет.'],
    kk: ['Зат кепілде болуы мүмкін', 'Кепілге, тыйымға не іздеуге байланысты сатып алғаныңызды алып қоюы мүмкін, ал сатушы жауап бергісі келмейді.'],
    en: ['It may be pledged', 'The purchase can be taken because of a pledge, seizure or search, and the seller refuses to answer.'] },
  residents: {
    ru: ['В квартире останутся жильцы', 'После покупки в квартире смогут жить чужие люди.'],
    kk: ['Пәтерде тұрғындар қалады', 'Сатып алғаннан кейін де пәтерде бөтен адамдар тұра береді.'],
    en: ['Residents stay in the home', 'Other people can keep living in the home after you buy it.'] },
  mileage: {
    ru: ['Пробег не гарантируют', 'Продавец заранее не отвечает, если пробег неверный. Проверь машину до оплаты.'],
    kk: ['Жүрісіне кепілдік жоқ', 'Жүрісі дұрыс болмаса, сатушы алдын ала жауап бермейді. Төлемес бұрын көлікті тексеріңіз.'],
    en: ['Mileage is not guaranteed', 'The seller will not answer for wrong mileage. Check the car before you pay.'] },
  'no-date': {
    ru: ['Нет точного срока', 'Другая сторона может тянуть сколько угодно. Попроси вписать дату.'],
    kk: ['Нақты мерзім жоқ', 'Екінші тарап қалағанынша соза алады. Күнін жазуды сұраңыз.'],
    en: ['No exact deadline', 'The other side can delay as long as it likes. Ask to write in a date.'] },
  'transport-risk': {
    ru: ['Отвечаешь за товар до получения', 'Если товар испортят до передачи, потеряешь деньги ты.'],
    kk: ['Тауарды алмай тұрып жауап бересіз', 'Тауар берілгенге дейін бүлінсе, ақшадан сіз айырыласыз.'],
    en: ['You carry the risk before delivery', 'If the goods are damaged before you get them, you lose the money.'] },
  'scope-change': {
    ru: ['Объём меняют, цену нет', 'Тебе могут дать меньше или попросить больше за те же деньги.'],
    kk: ['Көлемі өзгереді, бағасы өзгермейді', 'Сол ақшаға азырақ беруі немесе көбірек талап етуі мүмкін.'],
    en: ['Scope changes, price does not', 'You may get less, or be asked for more, for the same money.'] },
  'any-task': {
    ru: ['Любые поручения', 'Тебя могут загрузить работой, о которой вы не договаривались.'],
    kk: ['Кез келген тапсырма', 'Келіспеген жұмысты жүктеуі мүмкін.'],
    en: ['Any task at all', 'You can be given work that you did not agree to.'] },
  'auto-acceptance': {
    ru: ['Работу примут за тебя', 'Работа считается принятой, даже если на проверку не было времени.'],
    kk: ['Жұмыс сізсіз қабылданады', 'Тексеріп үлгермесеңіз де, жұмыс қабылданған болып саналады.'],
    en: ['Accepted without you', 'The work counts as accepted even if you had no time to check it.'] },
  materials: {
    ru: ['Расходы без чеков', 'Ты не сможешь проверить, на что ушли деньги.'],
    kk: ['Түбіртексіз шығын', 'Ақшаның неге жұмсалғанын тексере алмайсыз.'],
    en: ['Costs without receipts', 'You cannot check what the money was spent on.'] },
  'free-rights': {
    ru: ['Отдаёшь права до оплаты', 'Твою работу смогут использовать, даже если не заплатят.'],
    kk: ['Құқықты төлемге дейін бересіз', 'Ақы төлемесе де, жұмысыңызды пайдалана алады.'],
    en: ['Rights given before payment', 'Your work can be used even if you are not paid.'] },
  'unpaid-work': {
    ru: ['Работа может остаться без оплаты', 'Заплатят, только если понравится, или попросят переделывать бесплатно. Нужны чёткие правила приёмки.'],
    kk: ['Жұмыс ақысыз қалуы мүмкін', 'Ұнаса ғана төлейді немесе тегін қайта жасатады. Нақты қабылдау ережесі керек.'],
    en: ['Work may go unpaid', 'You are paid only if they like it, or must redo it for free. Ask for clear acceptance rules.'] },
  'hidden-job': {
    ru: ['Похоже на обычную работу', 'Условия как у сотрудника, но без отпуска и других прав по трудовому договору.'],
    kk: ['Кәдімгі жұмысқа ұқсайды', 'Талаптары қызметкердікіндей, бірақ демалыс пен еңбек шартындағы басқа құқықтар жоқ.'],
    en: ['Looks like a regular job', 'The terms are like an employee’s, but without leave and other employment rights.'] },
  'certificate-fee': {
    ru: ['Документ за деньги', 'За отзыв или сертификат попросят доплатить.'],
    kk: ['Құжат ақылы', 'Пікір немесе сертификат үшін қосымша ақы сұрайды.'],
    en: ['Paper for money', 'You will be asked to pay extra for a certificate or reference.'] },
  'no-compensation': {
    ru: ['Пропуски не вернут', 'Даже если заболеешь или закроются они, дни или деньги пропадут.'],
    kk: ['Жіберілген күндер өтелмейді', 'Ауырып қалсаңыз немесе олар жабылса да, күндер не ақша күйеді.'],
    en: ['Missed days are lost', 'Even if you are ill or they close, the days or money are gone.'] },
  'card-charge': {
    ru: ['Спишут с карты без спроса', 'С карты могут снять деньги, а ты узнаешь об этом позже.'],
    kk: ['Картадан сұрамай алады', 'Картаңыздан ақша алынып, оны кейін ғана білуіңіз мүмкін.'],
    en: ['Card charged without asking', 'Money can be taken from your card and you find out later.'] },
  'any-damage': {
    ru: ['Платишь за любую поломку', 'С тебя могут взять большую сумму, даже если это не твоя вина. Сними вещь на видео перед получением.'],
    kk: ['Кез келген ақау үшін төлейсіз', 'Кінәңіз болмаса да, үлкен сома талап етуі мүмкін. Затты алар алдында видеоға түсіріп алыңыз.'],
    en: ['You pay for any damage', 'You can be charged a lot even if it is not your fault. Film the item before you take it.'] },
};

export const SAY = {
  ru: 'Здравствуйте! У меня вопрос по договору: хочу уточнить этот пункт. Можем изменить его или убрать до подписания?',
  kk: 'Сәлеметсіз бе! Шартты оқып шықтым, осы тармақты нақтылағым келеді. Қол қойғанға дейін оны өзгертуге немесе алып тастауға бола ма?',
  en: 'Hello! I have read the contract and would like to discuss this clause. Could we change or remove it before signing?',
};

// For a clause that the model marked while reading but left out of the report.
export const NOTED = {
  ru: 'ИИ отметил этот пункт, когда читал договор, но подробно не разобрал. Перечитай его и уточни у другой стороны.',
  kk: 'ЖИ шартты оқығанда бұл тармақты белгіледі, бірақ толық талдамады. Оны қайта оқып, екінші тараптан нақтыла.',
  en: 'The AI marked this clause while reading but did not explain it. Read it again and ask the other side about it.',
};
