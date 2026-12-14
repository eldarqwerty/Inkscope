// Editable discussion drafts. Bracketed fields are filled locally.
const header = 'Место заключения [Город]                  Дата [Дата]\n\n';
const end = '\n\nИзменения оформляются письменно. К отношениям сторон применяется право Республики Казахстан. Споры разрешаются путём переговоров, затем в установленном законом порядке. Каждая сторона получает подписанный экземпляр.\n\nРеквизиты, контакты и подписи сторон\n1. ____________________________\n2. ____________________________';
export const templates = {
  work: ['Трудовой договор','Employment','Еңбек шарты',
    'ТРУДОВОЙ ДОГОВОР № [Номер]\n\n'+header+
    'Работодатель [Работодатель, БИН, адрес, представитель и основание полномочий] и работник [ФИО, адрес, ИИН и реквизиты удостоверения] согласовали следующие условия.\n\n'+
    '1. Работник лично выполняет работу по должности [Должность] в [Место работы]. Обязанности: [Функции]. Условия труда, вредные факторы, гарантии и льготы: [Условия труда].\n\n'+
    '2. Договор заключён на неопределённый срок. Начало работы [Дата начала]. Режим работы и отдыха [График и перерывы]. Ежегодный оплачиваемый отпуск [Количество календарных дней].\n\n'+
    '3. Месячный оклад до удержаний [Сумма] тенге. Выплата за прошедший месяц [День выплаты и способ]. Доплаты [Доплаты].\n\n'+
    '4. Работодатель предоставляет работу, обеспечивает безопасность и своевременно выплачивает зарплату. Работник вправе требовать этих условий, соблюдает распорядок и правила охраны труда. Работодатель вправе требовать исполнения обязанностей.\n\n'+
    '5. Права, ответственность сторон, изменение и прекращение договора регулируются Трудовым кодексом РК. Работодатель выполняет обязательные процедуры учёта договора.'+end],
  services: ['Оказание услуг','Services','Қызмет көрсету',
    'ДОГОВОР ВОЗМЕЗДНОГО ОКАЗАНИЯ УСЛУГ\n\n'+header+
    'Заказчик [Заказчик] и Исполнитель [Исполнитель] согласовали следующее.\n\n1. Исполнитель оказывает услуги [Вид и объём услуг] по адресу или дистанционно [Место] с [Начало] по [Окончание].\n\n2. Цена [Сумма] тенге, порядок и сроки оплаты [График]. Расходы сверх цены согласуются письменно.\n\n3. Исполнитель передаёт отчёт и акт. Заказчик в течение [Срок проверки] подписывает акт или письменно указывает замечания. Срок устранения [Срок исправления].\n\n4. При прекращении стороны документируют объём оказанных услуг и проводят взаиморасчёты в соответствии с законодательством.'+end],
  sale: ['Купля-продажа вещи','Personal property sale','Затты сатып алу-сату',
    'ДОГОВОР КУПЛИ-ПРОДАЖИ ДВИЖИМОЙ ВЕЩИ\n\n'+header+
    'Продавец [Продавец] передаёт Покупателю [Покупатель] в собственность [Описание вещи, модель, номер и количество]. Известные недостатки и комплектность [Описание состояния].\n\n1. Цена [Сумма] тенге. Покупатель оплачивает вещь [Срок и способ оплаты]. Получение денег подтверждается распиской или банковским документом.\n\n2. Продавец подтверждает право распоряжения вещью. Права третьих лиц [Обременения]. Передача вещи и документов производится [Дата и место передачи] по акту с указанием состояния.\n\n3. Права при выявлении недостатков и ответственность сторон определяются законодательством РК.'+end],
  freelance: ['Фриланс','Freelance','Фриланс',
    'ДОГОВОР НА ВЫПОЛНЕНИЕ ПРОЕКТА\n\n'+header+
    'Заказчик [Заказчик] поручает Исполнителю [Исполнитель] создать [Результат и формат]. Техническое задание прилагается.\n\n1. Этапы, сроки и способ передачи [Этапы]. Стоимость [Сумма] тенге. Аванс и окончательная оплата [График платежей].\n\n2. Критерии приёмки [Критерии]. Заказчик даёт мотивированный ответ в течение [Срок]. В цену включено [Число раундов правок]. Дополнительная работа согласуется отдельно.\n\n3. Условия использования результата оформляются письменно. Вид прав, конкретные способы использования, срок, территория и вознаграждение [Условия о правах]. Личные неимущественные права автора сохраняются. Материалы третьих лиц используются в пределах лицензий.\n\n4. Стороны не разглашают конфиденциальные материалы и согласуют публикацию проекта в портфолио.'+end],
  receipt: ['Расписка о займе','Loan receipt','Қарыз қолхаты',
    'РАСПИСКА О ПОЛУЧЕНИИ ДЕНЕГ В ЗАЁМ\n\n'+header+
    'Я, [Заёмщик и реквизиты], подтверждаю фактическое получение от [Заимодатель и реквизиты] денежных средств в размере [Цифрами и прописью] тенге способом [Способ передачи].\n\nЗаём беспроцентный. Обязуюсь вернуть полученную сумму до [Срок возврата] способом [Как вернуть]. При каждом возврате стороны письменно фиксируют сумму и остаток долга.\n\nРасписка подписывается после получения денег.\n\nЗаёмщик ____________________ Подпись __________'],
};

const place = 'Place [City]      Date [Date]';
const signatures = 'The parties will record amendments in writing. Kazakhstan law applies. The parties will negotiate disputes first and then use the procedures provided by law. Each party receives a signed copy.\n\nContact details and signatures\n1. ____________________________\n2. ____________________________';

export const englishDrafts = {
  work: `EMPLOYMENT AGREEMENT No. [Number]

${place}

Employer [Name, business ID, address, representative and authority] and Employee [Full name, address, personal ID and identity document details] agree as follows.

1. The Employee personally performs the duties of [Position] at [Workplace]. Duties include [Responsibilities]. Working conditions, hazards, guarantees and benefits are [Conditions].

2. Employment is indefinite and begins on [Start date]. Work and rest schedule [Schedule and breaks]. Annual paid leave [Number of calendar days].

3. Gross monthly salary is KZT [Amount]. Payment for the previous month is due [Day and payment method]. Supplements [Additional pay].

4. The Employer must provide work, safe conditions and timely pay. The Employee may require these conditions and must observe workplace and safety rules. The Employer may require performance of assigned duties.

5. The Kazakhstan Labour Code governs rights, liability, amendments and termination. The Employer completes mandatory registration procedures.

${signatures}`,
  services: `SERVICES AGREEMENT

${place}

[Client] and [Provider] agree as follows.

1. The Provider will deliver [Scope of services] at [Location or remote arrangement] from [Start] to [End].

2. The fee is KZT [Amount], payable according to [Payment schedule]. Additional expenses require written approval.

3. The Provider submits a report and acceptance certificate. Within [Review period], the Client signs or gives written objections. Corrections are due within [Correction period].

4. Upon termination, the parties record services performed and settle accounts under applicable law.

${signatures}`,
  sale: `SALE OF PERSONAL PROPERTY

${place}

[Seller] transfers ownership of [Item, model, serial number and quantity] to [Buyer]. Condition, known defects and accessories [Details].

1. The price is KZT [Amount], payable [Deadline and method]. A receipt or bank record confirms payment.

2. The Seller confirms authority to sell. Third-party rights [Encumbrances]. The parties will transfer the item and documents at [Time and place] and sign a record of condition.

3. Kazakhstan law governs liability and remedies for defects.

${signatures}`,
  freelance: `PROJECT AGREEMENT

${place}

[Client] commissions [Contractor] to produce [Deliverable and format]. Specifications are attached.

1. Milestones, deadlines and delivery method [Milestones]. Total fee KZT [Amount]. Advance and final payment [Payment schedule].

2. Acceptance criteria [Criteria]. The Client provides reasoned feedback within [Review period]. The fee includes [Number of revision rounds]. Extra work requires separate agreement.

3. The parties record usage rights in writing, including [Rights, permitted uses, duration, territory and compensation]. The author retains moral rights. Third-party materials remain subject to their licences.

4. The parties protect confidential material and agree on any portfolio publication.

${signatures}`,
  receipt: `LOAN RECEIPT

${place}

I, [Borrower and details], confirm receipt of KZT [Amount in figures and words] from [Lender and details] by [Transfer method].

This loan is interest-free. I will repay it by [Due date] via [Repayment method]. The parties will record each payment and remaining balance in writing.

Sign only after receiving the money.

Borrower ____________________ Signature __________`,
};
