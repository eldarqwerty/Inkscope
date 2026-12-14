import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { HASH, langFromUrl, langSlug, splitLang } from './lib/lang.js';
import { LAW_REFS } from '../shared/kzLaw.js';

const N = Object.keys(LAW_REFS).length;

const STR = {
  en: {
    'nav.create': 'Create contract',
    'nav.how': 'How it works',
    'nav.law': 'The law base',
    'nav.privacy': 'Privacy',
    'nav.cta': 'Check a contract',

    'hero.eyebrow': 'For your first lease, first job, first loan',
    'hero.h1a': "Spot risky terms",
    'hero.h1b': "before you sign.",
    'hero.sub': "Check a lease, job contract or microloan in Kazakhstan. See the clause, the relevant law and what to ask for in English or Russian.",
    'hero.cta': 'Check my contract',
    'hero.cta2': 'See a sample',
    'hero.micro': "Free · No sign-up · EN / RU",

    'traps.kicker': 'The problem',
    'traps.h2': 'Your first contracts are where the traps are.',
    'traps.sub': 'Young people sign leases, job offers and microloans without a lawyer and in a hurry. The clauses that cost the most are the ones nobody explains.',
    'traps.rent.tag': 'Rent',
    'traps.rent.h': 'The deposit you never see again',
    'traps.rent.p': 'Leave early and lose it. Pay for major repairs that are the landlord\'s job by default.',
    'traps.job.tag': 'First job',
    'traps.job.h': 'The 6-month "probation"',
    'traps.job.p': 'The law caps probation at 3 months for most jobs. Many first contracts quietly double it.',
    'traps.loan.tag': 'Microloan',
    'traps.loan.h': 'The fee that is not allowed',
    'traps.loan.p': 'On a personal microloan the lender may charge only interest and a late penalty. "Service fees" are banned.',

    'how.kicker': 'How it works',
    'how.h2': 'Three steps, one minute.',
    'how.1.h': 'Snap or upload',
    'how.1.p': 'Photos of a paper contract, a PDF or pasted text. Up to 8 pages.',
    'how.2.h': 'We read every clause',
    'how.2.p': 'AI finds risky terms and matches each one to a verified article of Kazakhstan law.',
    'how.3.h': 'Fix it before you sign',
    'how.3.p': 'See the risk, the exact quote, the article, and a ready message to send to the other side.',

    'law.kicker': 'Why trust it',
    'law.h2a': 'It cites the law,',
    'law.h2b': 'not guesses.',
    'law.p': `AI models can make up laws. inkscope may only cite from a base of ${N} articles of the Labor Code, Civil Code and Microfinance Law, each checked against the official text on adilet.zan.kz. If the model names anything else, the server throws it out.`,
    'law.stat1': 'verified articles',
    'law.stat2': 'languages',
    'law.stat3': 'contract types',
    'law.stat4': "files written to our disk",
    'law.checked': 'Base checked on adilet.zan.kz',
    'law.more': 'Show all {n} articles',
    'law.less': 'Show fewer',

    'feat.kicker': 'What you get',
    'feat.h2': 'More than a list of red flags.',
    'feat.missing.h': 'What\'s missing',
    'feat.missing.p': 'Protections that should be there but aren\'t: a deposit return date, the effective annual rate, your own signed copy.',
    'feat.lang.h': 'English · Русский',
    'feat.lang.p': 'Read the report in English or Russian, whichever you prefer.',
    'feat.ask.h': 'Ask the contract',
    'feat.ask.p': '"Can I move out early?" Answers come only from your document, with the quote.',
    'feat.say.h': 'A message to send',
    'feat.say.p': 'Polite, ready-made text to ask the landlord, employer or lender to change a clause.',
    'feat.cal.h': 'Deadline in your calendar',
    'feat.cal.p': 'One tap adds the notice or repayment date to your phone\'s calendar.',
    'feat.share.h': 'Ask someone you trust',
    'feat.share.p': 'A risk card without names or addresses to send to a parent or friend.',

    'samples.kicker': 'Try it now',
    'samples.h2': 'Three real-looking contracts. Zero uploads.',
    'samples.open': 'Open the check',

    'priv.kicker': 'Privacy',
    'priv.h2': "Where does your contract go?",
    'priv.1': 'Our server processes your document for the current request.',
    'priv.2': "Google Gemini processes the document. Remove personal details first.",
    'priv.3': 'Your history stays in this browser. Clear it any time.',
    'priv.4': 'No sign-up required, no ads, no tracking cookies.',
    'priv.more': 'Read the full privacy note',

    'faq.h2': 'Questions',
    'faq.side': 'Short answers to what people ask most. Still unsure? Open a sample check and see exactly what you would get.',
    'faq.sample': 'Open a sample',
    'ny.badge': 'Happy New Year 2027',
    'ny.title': 'New year, new contract?',
    'ny.text': 'January is when people move, change jobs and take loans after the holidays. Check the contract before you sign it.',
    'faq.q1': 'Is this legal advice?',
    'faq.a1': 'No. inkscope explains a contract and points to the law. For a dispute or a big decision, talk to a lawyer — and bring the inkscope report with you.',
    'faq.q2': 'How accurate is it?',
    'faq.a2': 'It is a prototype. Law references can only come from our verified base, but the AI can still miss or misread a clause. Always read the quote it shows.',
    'faq.q3': 'Which contracts work best?',
    'faq.a3': 'Housing rental, employment contracts and microloan agreements under Kazakhstan law. Other contracts get a general check without article references.',
    'faq.q4': 'Can I check a paper contract?',
    'faq.a4': 'Yes. Take a clear photo of each page, up to 8 pages per check.',
    'faq.q5': 'Does it cost anything?',
    'faq.a5': 'No, it is free while in prototype.',

    'footer.tag': 'Information, not legal advice.',
    'footer.made': 'Made in Kazakhstan',

    'scan.h1': 'Check a contract',
    'scan.sub': 'Rental, job or microloan contract. We check it against Kazakhstan law.',
    'scan.tab.file': 'Photos / PDF',
    'scan.tab.text': 'Paste text',
    'scan.drop.h': 'Drop a PDF or up to 8 page photos',
    'scan.drop.p': 'or tap to choose. PDF, JPG, PNG or HEIC',
    'scan.drop.btn': 'Choose files',
    'scan.paste.ph': 'Paste the full contract text here…',
    'scan.chars': 'characters',
    'scan.opt.lang': 'Explain in',
    'scan.opt.law': 'Law',
    'scan.opt.kz': 'Kazakhstan',
    'scan.opt.other': 'Other country',
    'scan.go': 'Check contract',
    'scan.privacy': "Google Gemini will receive the document. Remove personal details first.",
    'scan.remember': "Save this result and pasted text in this browser",
    'err.text_too_long': "Over 60,000 characters. Upload the full document as a file.",
    'res.evidence': "Quotes found in the text. A match does not verify the legal interpretation.",
    'res.unmatched': "No matching quote. Check this point against the original.",
    'res.fileQuote': "Check against the original file",
    'scan.samples': 'No contract at hand? Try a sample:',
    'scan.history': 'Recent checks on this device',
    'scan.history.clear': 'Clear',
    'scan.history.empty': "No saved checks in this browser.",
    'scan.remove': 'Remove',

    'sample.rent': 'Apartment lease',
    'sample.job': 'First job',
    'sample.loan': 'Microloan',
    'sample.rent.d': 'Almaty · 11 months · 220,000 ₸',
    'sample.job.d': 'Astana · junior SMM · 280,000 ₸',
    'sample.loan.d': 'Shymkent · 30 days · 150,000 ₸',

    'load.h': 'Reading the fine print…',
    'load.slow': 'Long contracts can take up to a minute.',
    'load.elapsed': 'Elapsed time',
    'load.tip': 'While you wait',
    'load.tip1': 'For most jobs, probation can last no more than 3 months.',
    'load.tip2': 'On a personal microloan the lender may charge only interest and a late penalty. "Service fees" are not allowed.',
    'load.tip3': 'Annual paid leave is at least 24 calendar days.',
    'load.tip4': 'By default, major repairs of a rented flat are the landlord\'s job, not yours.',
    'load.tip5': 'Keep your own signed copy of every contract. Without it, it is hard to prove what you agreed to.',
    'load.cancel': 'Cancel',

    'res.back': 'New check',
    'res.copy': 'Copy summary',
    'res.copied': 'Copied',
    'res.card': 'Risk card',
    'res.cal': 'Add to calendar',
    'res.disclaimer': 'Information, not legal advice. Always read the quoted clause.',
    'res.sampleNote': 'Sample contract with fictional parties. Results are precomputed so the demo works offline.',
    'res.violations': 'possible violations of Kazakhstan law',
    'res.violation1': 'possible violation of Kazakhstan law',
    'res.issues': 'issues to review',
    'res.noIssues': 'No serious issues found',
    'res.high': 'High',
    'res.medium': 'Medium',
    'res.low': 'Low',
    'res.parties': 'Parties',
    'res.money': 'Money',
    'res.dates': 'Dates',
    'res.term': 'Term',
    'res.flags': 'What to look at',
    'res.quote': 'In the contract',
    'res.show': 'Show in text',
    'res.law': 'What the law says',
    'res.say': 'What to say',
    'res.copyMsg': 'Copy message',
    'res.status.violates': 'Contradicts the law',
    'res.status.below_default': 'Legal, but worse than the law\'s default',
    'res.status.unclear': 'Check this wording',
    'res.missing': 'What\'s missing',
    'res.missing.sub': 'Protections that should be in this kind of contract.',
    'res.suggest': 'Ask to add',
    'res.doc': 'The contract',
    'res.doc.sub': 'Highlights match the flags. Tap a flag to jump to its clause.',
    'res.ask': 'Ask this contract',
    'res.ask.ph': 'e.g. Can I move out early?',
    'res.ask.btn': 'Ask',
    'res.ask.q1': 'Can I leave early?',
    'res.ask.q2': 'What happens if I pay late?',
    'res.ask.q3': 'How much will I pay in total?',
    'res.ask.offline': 'Answers need the server. Run with a GEMINI_API_KEY to try it.',
    'res.type.rent': 'Rental',
    'res.type.job': 'Employment',
    'res.type.loan': 'Microloan',
    'res.type.other': 'Contract',
    'res.verdict.high': "High-risk terms found",
    'res.verdict.medium': 'Negotiate before signing',
    'res.verdict.low': "No risks flagged by AI",
    'res.deadline': 'Key deadline',

    'err.no_input': 'Add a file or paste at least a few sentences of the contract.',
    'err.unsupported_file': 'This file type is not supported. Use PDF, JPG, PNG or HEIC.',
    'err.file_too_large': 'The files are too large. Send fewer pages, or photos instead of a scanned PDF.',
    'err.too_many_files': 'Maximum 8 files per check.',
    'err.rate_limited': 'Too many checks from this network. Wait a few minutes.',
    'err.ai_busy': 'Google AI is overloaded right now. Wait a minute and try again.',
    'err.timeout': 'That took too long. Try fewer pages or paste the text.',
    'err.unreadable': 'We could not read a contract in this file. Try a clearer photo or paste the text.',
    'err.ai_not_configured': 'The server has no AI key yet. Samples still work.',
    'err.ai_key_invalid': 'The server AI key is invalid. Samples still work.',
    'err.network': 'Could not reach the server. Check your connection; samples still work offline.',
    'err.ai_failed': 'The AI could not finish this check. Try again, or paste the text instead of the file.',
    'err.ai_model': 'The AI model on the server is unavailable. The team needs to update the model name.',
    'err.analysis_failed': 'The check failed on the server. Try again in a minute.',
    'err.server_error': 'The server is not responding properly. Try again in a minute.',
    'err.too_long': 'The contract is too long for one check. Send fewer pages.',
    'err.empty_response': 'The AI returned an empty answer. Try again.',
    'err.bad_response': 'The AI answer could not be read. Try again.',
    'err.empty_file': 'This file is empty. Choose another one.',
    'err.generic': 'Something went wrong. Try again.',
    'err.static': 'This preview has no server, so real checks are off. Open a sample to see how it works.',
    'scan.staticBanner': 'Preview version: try the three sample contracts. Checking your own file works on the full deployed version.',

    'privacy.h1': 'Privacy, in plain words',
    'privacy.updated': 'Last updated: 14 December 2026',
  },

  ru: {
    'nav.create': 'Создать договор',
    'nav.how': 'Как это работает',
    'nav.law': 'База законов',
    'nav.privacy': 'Приватность',
    'nav.cta': 'Проверить договор',

    'hero.eyebrow': 'Для первой аренды, первой работы, первого кредита',
    'hero.h1a': "Найди риски",
    'hero.h1b': "до подписи.",
    'hero.sub': "Проверь договор аренды, трудовой договор или микрокредит в Казахстане. Увидишь спорный пункт, ссылку на закон и готовую фразу для переговоров.",
    'hero.cta': 'Проверить договор',
    'hero.cta2': 'Посмотреть пример',
    'hero.micro': "Бесплатно · Без регистрации · EN / RU",

    'traps.kicker': 'Проблема',
    'traps.h2': 'Ловушки — в первых договорах.',
    'traps.sub': 'Молодые люди подписывают аренду, трудовой договор и микрокредит без юриста и в спешке. Дороже всего обходятся пункты, которые никто не объясняет.',
    'traps.rent.tag': 'Аренда',
    'traps.rent.h': 'Депозит, который не вернут',
    'traps.rent.p': 'Выехал раньше — потерял. Капремонт за твой счёт, хотя по общему правилу это обязанность хозяина.',
    'traps.job.tag': 'Первая работа',
    'traps.job.h': 'Испытательный срок 6 месяцев',
    'traps.job.p': 'Закон ограничивает испытательный срок тремя месяцами для большинства должностей. Многие договоры тихо удваивают его.',
    'traps.loan.tag': 'Микрокредит',
    'traps.loan.h': 'Сбор, который запрещён',
    'traps.loan.p': 'По потребительскому микрокредиту МФО может брать только вознаграждение и неустойку. «Сервисные сборы» запрещены.',

    'how.kicker': 'Как это работает',
    'how.h2': 'Три шага, одна минута.',
    'how.1.h': 'Сфотографируй или загрузи',
    'how.1.p': 'Фото бумажного договора, PDF или текст. До 8 страниц.',
    'how.2.h': 'Читаем каждый пункт',
    'how.2.p': 'AI находит рискованные условия и сопоставляет каждое с проверенной статьёй закона РК.',
    'how.3.h': 'Исправь до подписи',
    'how.3.p': 'Риск, точная цитата, статья закона и готовое сообщение второй стороне.',

    'law.kicker': 'Почему этому верить',
    'law.h2a': 'Ссылается на закон,',
    'law.h2b': 'а не на догадки.',
    'law.p': `AI-модели умеют выдумывать законы. inkscope может ссылаться только на базу из ${N} статей Трудового кодекса, Гражданского кодекса и Закона о микрофинансовой деятельности, каждая сверена с официальным текстом на adilet.zan.kz. Если модель назовёт что-то другое, сервер это отбросит.`,
    'law.stat1': 'проверенных статей',
    'law.stat2': 'языка',
    'law.stat3': 'типа договоров',
    'law.stat4': "файлов на нашем диске",
    'law.checked': 'База сверена с adilet.zan.kz',
    'law.more': 'Показать все {n} статей',
    'law.less': 'Свернуть',

    'feat.kicker': 'Что ты получаешь',
    'feat.h2': 'Больше, чем список рисков.',
    'feat.missing.h': 'Чего не хватает',
    'feat.missing.p': 'Защиты, которой нет в договоре: срок возврата депозита, ГЭСВ, твой экземпляр с подписью.',
    'feat.lang.h': 'English · Русский',
    'feat.lang.p': 'Выбирай язык отчёта — русский или английский.',
    'feat.ask.h': 'Спроси договор',
    'feat.ask.p': '«Можно выехать раньше?» Ответ только по твоему документу, с цитатой.',
    'feat.say.h': 'Что написать',
    'feat.say.p': 'Вежливое готовое сообщение хозяину, работодателю или МФО с просьбой изменить пункт.',
    'feat.cal.h': 'Срок в календаре',
    'feat.cal.p': 'Одно нажатие — и дата уведомления или возврата в календаре телефона.',
    'feat.share.h': 'Спроси того, кому доверяешь',
    'feat.share.p': 'Карточка рисков без имён и адресов — отправить родителям или другу.',

    'samples.kicker': 'Попробуй сейчас',
    'samples.h2': 'Три договора как настоящие. Ничего загружать не нужно.',
    'samples.open': 'Открыть проверку',

    'priv.kicker': 'Приватность',
    'priv.h2': "Кто увидит договор?",
    'priv.1': 'Сервер обрабатывает договор в рамках текущего запроса.',
    'priv.2': "Документ обрабатывает Google Gemini. Заранее убери личные данные.",
    'priv.3': 'История остаётся в этом браузере. Удалить можно в любой момент.',
    'priv.4': 'Без обязательной регистрации, рекламы и отслеживающих cookie.',
    'priv.more': 'Подробнее о приватности',

    'faq.h2': 'Вопросы',
    'faq.side': 'Короткие ответы на самые частые вопросы. Сомневаешься? Открой пример проверки и посмотри, что получишь.',
    'faq.sample': 'Открыть пример',
    'ny.badge': 'С Новым 2027 годом',
    'ny.title': 'Новый год — новый договор?',
    'ny.text': 'В январе переезжают, меняют работу и берут займы после праздников. Проверь договор до того, как подпишешь.',
    'faq.q1': 'Это юридическая консультация?',
    'faq.a1': 'Нет. inkscope объясняет договор и указывает на закон. При споре или крупной сделке обратись к юристу — и возьми с собой отчёт inkscope.',
    'faq.q2': 'Насколько это точно?',
    'faq.a2': 'Это прототип. Ссылки на законы берутся только из проверенной базы, но AI может пропустить или неверно понять пункт. Всегда читай цитату, которую он показывает.',
    'faq.q3': 'Какие договоры лучше всего?',
    'faq.a3': 'Наём жилья, трудовые договоры и микрокредиты по законам РК. Другие договоры проверяются в общем виде, без ссылок на статьи.',
    'faq.q4': 'Можно проверить бумажный договор?',
    'faq.a4': 'Да. Сфотографируй каждую страницу, до 8 страниц за проверку.',
    'faq.q5': 'Это платно?',
    'faq.a5': 'Нет, пока это прототип — бесплатно.',

    'footer.tag': 'Информация, а не юридическая консультация.',
    'footer.made': 'Сделано в Казахстане',

    'scan.h1': 'Проверить договор',
    'scan.sub': 'Аренда, работа или микрокредит. Сверяем с законами Казахстана.',
    'scan.tab.file': 'Фото / PDF',
    'scan.tab.text': 'Вставить текст',
    'scan.drop.h': 'Перетащи PDF или до 8 фото страниц',
    'scan.drop.p': 'или нажми, чтобы выбрать. PDF, JPG, PNG или HEIC',
    'scan.drop.btn': 'Выбрать файлы',
    'scan.paste.ph': 'Вставь сюда полный текст договора…',
    'scan.chars': 'символов',
    'scan.opt.lang': 'Объяснить на',
    'scan.opt.law': 'Закон',
    'scan.opt.kz': 'Казахстан',
    'scan.opt.other': 'Другая страна',
    'scan.go': 'Проверить',
    'scan.privacy': "Документ получит Google Gemini. Перед отправкой убери личные данные.",
    'scan.remember': "Сохранить результат и вставленный текст в этом браузере",
    'err.text_too_long': "Больше 60 000 символов. Загрузи договор целиком в виде файла.",
    'res.evidence': "Цитат найдено в тексте. Совпадение не подтверждает юридический вывод.",
    'res.unmatched': "Цитату найти не удалось. Сверь этот вывод с оригиналом.",
    'res.fileQuote': "Сверь с исходным файлом",
    'scan.samples': 'Нет договора под рукой? Возьми пример:',
    'scan.history': 'Недавние проверки на этом устройстве',
    'scan.history.clear': 'Очистить',
    'scan.history.empty': "В этом браузере нет сохранённых проверок.",
    'scan.remove': 'Удалить',

    'sample.rent': 'Аренда квартиры',
    'sample.job': 'Первая работа',
    'sample.loan': 'Микрокредит',
    'sample.rent.d': 'Алматы · 11 месяцев · 220 000 ₸',
    'sample.job.d': 'Астана · младший SMM · 280 000 ₸',
    'sample.loan.d': 'Шымкент · 30 дней · 150 000 ₸',

    'load.h': 'Читаем мелкий шрифт…',
    'load.slow': 'Длинный договор может занять до минуты.',
    'load.elapsed': 'Время проверки',
    'load.tip': 'Пока ждёшь',
    'load.tip1': 'Для большинства работ испытательный срок — не больше 3 месяцев.',
    'load.tip2': 'По потребительскому микрокредиту МФО может брать только вознаграждение и неустойку. «Сервисные сборы» запрещены.',
    'load.tip3': 'Ежегодный оплачиваемый отпуск — не меньше 24 календарных дней.',
    'load.tip4': 'По общему правилу капитальный ремонт съёмной квартиры делает хозяин, а не ты.',
    'load.tip5': 'Храни свой подписанный экземпляр договора. Без него трудно доказать, о чём вы договорились.',
    'load.cancel': 'Отменить',

    'res.back': 'Новая проверка',
    'res.copy': 'Скопировать итог',
    'res.copied': 'Скопировано',
    'res.card': 'Карточка рисков',
    'res.cal': 'В календарь',
    'res.disclaimer': 'Информация, а не юридическая консультация. Всегда читай цитируемый пункт.',
    'res.sampleNote': 'Пример договора с вымышленными сторонами. Результат подготовлен заранее, чтобы демо работало без интернета.',
    'res.violations': 'возможных нарушений закона РК',
    'res.violation1': 'возможное нарушение закона РК',
    'res.issues': 'пунктов на проверку',
    'res.noIssues': 'Серьёзных проблем не найдено',
    'res.high': 'Высокий',
    'res.medium': 'Средний',
    'res.low': 'Низкий',
    'res.parties': 'Стороны',
    'res.money': 'Деньги',
    'res.dates': 'Даты',
    'res.term': 'Срок',
    'res.flags': 'На что обратить внимание',
    'res.quote': 'В договоре',
    'res.show': 'Показать в тексте',
    'res.law': 'Что говорит закон',
    'res.say': 'Что написать',
    'res.copyMsg': 'Скопировать',
    'res.status.violates': 'Противоречит закону',
    'res.status.below_default': 'Законно, но хуже общего правила',
    'res.status.unclear': 'Проверь формулировку',
    'res.missing': 'Чего не хватает',
    'res.missing.sub': 'Защита, которая должна быть в таком договоре.',
    'res.suggest': 'Попроси добавить',
    'res.doc': 'Текст договора',
    'res.doc.sub': 'Выделения совпадают с рисками. Нажми на риск, чтобы перейти к пункту.',
    'res.ask': 'Спроси договор',
    'res.ask.ph': 'Например: можно выехать раньше?',
    'res.ask.btn': 'Спросить',
    'res.ask.q1': 'Можно уйти раньше срока?',
    'res.ask.q2': 'Что будет, если опоздать с оплатой?',
    'res.ask.q3': 'Сколько я заплачу всего?',
    'res.ask.offline': 'Для ответов нужен сервер с GEMINI_API_KEY.',
    'res.type.rent': 'Аренда',
    'res.type.job': 'Трудовой договор',
    'res.type.loan': 'Микрокредит',
    'res.type.other': 'Договор',
    'res.verdict.high': "Есть пункты высокого риска",
    'res.verdict.medium': 'Обсуди изменения до подписи',
    'res.verdict.low': "ИИ не отметил рисков",
    'res.deadline': 'Важный срок',

    'err.no_input': 'Добавь файл или вставь хотя бы несколько предложений договора.',
    'err.unsupported_file': 'Этот формат не поддерживается. Используй PDF, JPG, PNG или HEIC.',
    'err.file_too_large': 'Файлы слишком большие. Отправь меньше страниц или фото вместо скана в PDF.',
    'err.too_many_files': 'Максимум 8 файлов за проверку.',
    'err.rate_limited': 'Слишком много проверок из этой сети. Подожди несколько минут.',
    'err.ai_busy': 'Сервис Google AI сейчас перегружен. Подожди минуту и попробуй ещё раз.',
    'err.timeout': 'Слишком долго. Попробуй меньше страниц или вставь текст.',
    'err.unreadable': 'Не удалось прочитать договор. Попробуй чёткое фото или вставь текст.',
    'err.ai_not_configured': 'На сервере ещё нет ключа AI. Примеры работают.',
    'err.ai_key_invalid': 'Ключ AI на сервере недействителен. Примеры работают.',
    'err.network': 'Нет связи с сервером. Проверь интернет; примеры работают офлайн.',
    'err.ai_failed': 'AI не смог закончить проверку. Попробуй ещё раз или вставь текст вместо файла.',
    'err.ai_model': 'Модель AI на сервере недоступна. Команде нужно обновить название модели.',
    'err.analysis_failed': 'Проверка сломалась на сервере. Попробуй через минуту.',
    'err.server_error': 'Сервер отвечает с ошибкой. Попробуй через минуту.',
    'err.too_long': 'Договор слишком длинный для одной проверки. Отправь меньше страниц.',
    'err.empty_response': 'AI вернул пустой ответ. Попробуй ещё раз.',
    'err.bad_response': 'Не удалось прочитать ответ AI. Попробуй ещё раз.',
    'err.empty_file': 'Файл пустой. Выбери другой.',
    'err.generic': 'Что-то пошло не так. Попробуй ещё раз.',
    'err.static': 'В этой версии нет сервера, поэтому настоящая проверка выключена. Открой пример, чтобы посмотреть, как это работает.',
    'scan.staticBanner': 'Демо-версия: попробуй три примера договоров. Проверка своего файла работает в полной версии с сервером.',

    'privacy.h1': 'Приватность простыми словами',
    'privacy.updated': 'Обновлено: 14 декабря 2026',
  },

};

export const LANG_LABEL = { en: 'EN', ru: 'РУС' };
export const LANG_NAME = { en: 'English', ru: 'Русский' };

const I18nCtx = createContext(null);

function detect() {
  const fromUrl = langFromUrl();
  if (fromUrl && STR[fromUrl]) return fromUrl;
  let saved = null;
  try { saved = localStorage.getItem('inkscope.lang'); } catch { /* storage blocked */ }
  if (saved === 'en' || saved === 'ru') return saved;
  return 'en';
}

// The address for the same page in another language: /ru/scan -> /en/scan (or #ru/scan -> #en/scan).
function addressFor(lang) {
  const slug = langSlug(lang);
  if (HASH) {
    const rest = splitLang('/' + window.location.hash.replace(/^#\/?/, '')).rest;
    return `#${slug}${rest === '/' ? '' : rest}`;
  }
  const rest = splitLang(window.location.pathname).rest;
  return `/${slug}${rest === '/' ? '' : rest}${window.location.search}${window.location.hash}`;
}

export function I18nProvider({ children }) {
  const [lang] = useState(detect);
  useEffect(() => {
    try { localStorage.setItem('inkscope.lang', lang); } catch { /* storage blocked */ }
    document.documentElement.lang = lang;
    // Put the language into the address if it is not there yet (/ -> /en).
    if (langFromUrl() !== lang || /^(?:#\/?|\/)(?:kk|kz)(?:\/|$)/i.test(HASH ? location.hash : location.pathname)) {
      const to = addressFor(lang);
      try {
        if (HASH) window.history.replaceState(null, '', window.location.pathname + window.location.search + to);
        else window.history.replaceState(null, '', to);
      } catch { /* sandboxed frame */ }
    }
  }, [lang]);
  // Switching language loads the page again at the new address, like a classic multilingual site.
  const setLang = useCallback(next => {
    if (next === lang || !Object.hasOwn(STR, next)) return;
    try { localStorage.setItem('inkscope.lang', next); } catch { /* storage blocked */ }
    if (HASH) {
      window.location.hash = addressFor(next);
      window.location.reload();
    } else {
      window.location.assign(addressFor(next));
    }
  }, [lang]);
  const value = useMemo(() => ({
    lang,
    setLang,
    t: key => STR[lang][key] ?? STR.en[key] ?? key,
  }), [lang, setLang]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);
