// A safety net under the AI. The model decides what is risky, but it can miss a clause, so
// the most important risks for a first contract are also checked here with fixed rules.
// The same contract always gives the same result, with or without the model.
//
// A rule looks at one sentence at a time. `is` must match and `not` must not. The wording
// of the result is careful: a rule sees the text, not the whole situation.
import { matchQuotes } from './evidence.js';
import { clauses, contractType } from './lawSearch.js';
import { NOTED, RISK_COPY, SAY } from './riskCopy.js';

const NUMBER = { один: 1, одного: 1, два: 2, двух: 2, три: 3, трёх: 3, трех: 3, четыре: 4, четырёх: 4, четырех: 4, пять: 5, пяти: 5, шесть: 6, шести: 6, семь: 7, восемь: 8, девять: 9, десять: 10, двенадцать: 12, полгода: 6, 'пол года': 6, год: 12, две: 2 };
const num = value => NUMBER[value?.toLowerCase()] ?? Number(String(value).replace(',', '.'));
const N = '(\\d+(?:[.,]\\d+)?|один|одного|два|две|двух|тр[иёе]х?|четыр[её]х?|четыре|пять|пяти|шесть|шести|семь|восемь|девять|десять|двенадцать)';
const near = (a, b, gap = 80) => new RegExp(`(?:${a})[^.;]{0,${gap}}(?:${b})|(?:${b})[^.;]{0,${gap}}(?:${a})`, 'iu');

// "не вправе", "только с согласия", "не взимается": the clause protects the reader.
const CONSENT = /(?:только|лишь)[^.;]{0,40}(?:соглас|разрешен|закон|суд)|с (?:письменного |отдельного |его )*(?:согласия|разрешения)|по (?:письменному |взаимному )*(?:согласию|соглашению)|после (?:письменного |отдельного )*(?:согласия|разрешения)|согласуют|подписыва\S* обе/iu;
const NO_CONSENT = /без (?:\S+ ){0,3}(?:согласи|согласован|разрешен|уведомлен)/iu;
const FORBIDDEN = /не (?:вправе|может|могут|должн\S*|допускается|имеет права)|запрещ/iu;
const protects = text => FORBIDDEN.test(text) || (CONSENT.test(text) && !NO_CONSENT.test(text));

const LANDLORD = 'наймодател|арендодател|хозя|собственник|владел(?:ец|ьц)|администраци';
const RISE = 'дорожа|вырас|повы[шс]|увелич|подн(?:ять|им)|пересматрива|пересмотр|изменить|изменять|изменяет|поменять|меняет|менять';
const PAY = 'плат[ауые]|арендн\\S* плат|стоимост|цен[ауы]|аренд[ауы]';

const daily = /кажд\S* день|(?:в |за (?:кажд\S* )?)(?:день|дня)|ежедневн|в сутки/iu;
const PENALTY = /опоздан|пен[яюией]|неустойк|штраф|просроч/iu;
function dailyRate(text) {
  if (!PENALTY.test(text) || !daily.test(text)) return 0;
  // "но не больше 10% в год" is a cap, not a daily rate.
  const rate = text.replace(/не (?:более|больше|выше|свыше) (?:чем )?\d+(?:[.,]\d+)?\s*(?:%|процент\S*)[^.;]{0,60}(?:в|за) (?:\S+ )?год/giu, '');
  return Math.max(0, ...[...rate.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:\([^)]*\)\s*)?(?:%|процент)/giu)].map(m => num(m[1])));
}

const RULES = [
  { id: 'rent-increase', types: ['rent'], law: 'CCS-546', status: 'below_default', risk: 'medium',
    is: text => near(RISE, PAY, 70).test(text) && !/коммунал|ремонт\S* .{0,20}стоимост/iu.test(text), not: text => protects(text) || /не (?:меня|повыша|пересматрива|увеличива)|неизменн|раз\S* в год/iu.test(text) },
  { id: 'deposit-kept', pair: /депозит|залог/iu, types: ['rent', 'other'], law: 'CCS-561', status: 'unclear', risk: 'high',
    is: text => /депозит|залог|(?:гарантийн|обеспечительн)\S* (?:взнос|плат[её]ж)/iu.test(text)
      && /не (?:возвраща|верн|отда|подлежит возврат)|возврату не подлеж|оста[её]тся у|сгора|удерж\S*[^.;]{0,30}(?:полност|целиком|без объяснен)|полност\S*[^.;]{0,20}удержива|без возврата|при любом износ|за износ/iu.test(text),
    not: text => /не (?:оплачен|вносит)|за вычетом/iu.test(text) },
  { id: 'major-repairs', types: ['rent'], law: 'CCS-552', status: 'below_default', risk: 'high',
    is: text => /капитальн\S*[^.;]{0,20}ремонт|ремонт\S*[^.;]{0,30}капитальн|(?:труб|батаре|радиатор|сантехник|холодильник|стиральн|бытов\S* техник)/iu.test(text) && /возлага\S* на (?:нанимател|арендатор|жильц)|за (?:свои деньги|собственные деньги|сч[её]т (?:нанимател|арендатор|жильц))|(?:нанимател|арендатор|жил[её]ц)\S*[^.;]{0,30}за (?:свои деньги|свой|собственный) сч[её]т|(?:оплачива|нес[её]т)\S* (?:нанимател|арендатор|жил[её]ц)|(?:нанимател|арендатор|жил[её]ц)\S* (?:сам )?(?:оплачива|нес[её]т|выполня)/iu.test(text),
    not: text => /капитальн\S*[^.;]{0,40}(?:наймодател|арендодател|хозя)|(?:наймодател|арендодател|хозя)\S*[^.;]{0,60}капитальн|не по вине|(?:наймодател|арендодател|хозя|собственник|владел(?:ец|ьц))\S* (?:сам\S* )?(?:меня|чин|ремонтир|оплачива)/iu.test(text) },
  { id: 'eviction', types: ['rent'], law: 'CCS-556', status: 'unclear', risk: 'high',
    is: text => (new RegExp(`(?:${LANDLORD})\\S*[^.;]{0,90}(?:расторг|расторж|прекра|высел|освобо|отказаться от (?:исполнения )?договора)|(?:расторг|прекраща|освобо)\\S*[^.;]{0,60}(?:${LANDLORD})`, 'iu').test(text))
      && /односторонн|уведом|предупре|без (?:объяснен|указан|суда)|по (?:перв\S* )?(?:требованию|желанию)|в течение (?:суток|\d+ час)|в тот же день|в любое время/iu.test(text),
    not: text => /в судебном порядке|обраща\S* в суд|через суд|не вправе/iu.test(text) || Number((text.match(/за (\d+) (?:календарн\S* |рабоч\S* )?дн/iu) || [])[1]) >= 30 },
  { id: 'high-penalty', types: ['rent'], law: 'CCG-297', status: 'unclear', risk: 'high', is: text => dailyRate(text) >= 0.5, not: () => false },
  { id: 'high-penalty', types: ['loan'], law: 'MF-6', status: 'violates', risk: 'high', is: text => dailyRate(text) > 0.5, not: () => false },
  { id: 'high-penalty', types: ['other'], law: 'CCG-297', status: 'unclear', risk: 'high', is: text => dailyRate(text) >= 1, not: () => false },

  { id: 'long-probation', types: ['job'], law: 'LC-36', status: 'violates', risk: 'high',
    is: text => {
      if (!/испытательн|испытани/iu.test(text)) return false;
      const days = text.match(/(\d{2,3})\s*(?:\([^)]*\)\s*)?(?:календарн\S* )?дн/iu);
      if (days && num(days[1]) > 93) return true;
      const m = text.match(new RegExp(`${N}\\s*(?:\\([^)]*\\)\\s*)?месяц`, 'iu')) || text.match(/(полгода|пол года|год)(?!\p{L})/iu);
      return Boolean(m) && num(m[1]) > 3;
    },
    not: text => /руководител|главн\S* бухгалтер|не (?:может )?превыша/iu.test(text) },
  { id: 'long-week', types: ['job', 'other'], law: 'LC-68', status: 'violates', risk: 'high',
    is: text => {
      const shifts = text.match(/(\d)\s*\/\s*1[^.;]{0,25}?(\d{1,2})\s*час/iu);
      if (shifts && num(shifts[1]) * num(shifts[2]) > 40) return true;
      const week = text.match(/(\d{2})\s*час\S*\s*(?:в неделю|еженедельно)|недел\S*[^.;\d]{0,30}(\d{2})\s*час/iu);
      const shift = text.match(new RegExp(`${N}\\s*(?:рабоч\\S* )?дн\\S* в неделю[^.;]{0,20}?${N}\\s*час`, 'iu')) || text.match(new RegExp(`${N}\\s*час\\S*[^.;]{0,20}?${N}\\s*дн\\S* в неделю`, 'iu'));
      return (week && num(week[1] || week[2]) > 40) || Boolean(shift && num(shift[1]) * num(shift[2]) > 40);
    },
    not: text => /не (?:более|превыша|должн)|суммированн/iu.test(text) },
  { id: 'unpaid-overtime', types: ['job'], law: 'LC-77', status: 'violates', risk: 'high',
    is: text => /сверхурочн|выходн|суббот|воскресен|праздничн|задержива\S* (?:после|на работе)|после смены|остаётся после|переработ/iu.test(text)
      && /не (?:оплачива|предусмотрен|компенсир)|без (?:\S+ )?(?:оплаты|доплаты)|без (?:(?:его |е[её] |письменного )?согласия)|бесплатно|вход\S* в оклад|по (?:перв\S* )?требованию/iu.test(text),
    not: text => /только (?:с|по) \S*\s*соглас/iu.test(text) },
  { id: 'late-salary', types: ['job'], law: 'LC-113', status: 'violates', risk: 'high',
    is: text => {
      if (!/зар(?:аботн\S* )?плат|зарплат|оклад|расч[её]т/iu.test(text) || !/следующ|отработанн/iu.test(text)) return false;
      const m = text.match(/(\d{1,2})(?:-?го)?\s*числ/iu);
      return Boolean(m) && num(m[1]) > 10;
    },
    not: () => false },
  { id: 'deductions', types: ['job'], law: 'LC-115', status: 'violates', risk: 'high',
    is: text => /удерж(?:ив|ан)|вычита|вычет|теря\S* (?:часть|половин)|снима\S*|высчит|оплачива\S*[^.;]{0,30}из зар|из (?:его |е[её] )?зарплат/iu.test(text) && /зар(?:аботн\S* )?плат|зарплат|оклад/iu.test(text)
      && (NO_CONSENT.test(text) || /штраф|недостач|опоздан|ущерб|разбит|нарушен|(?<!\p{L})брак|порч|дресс/iu.test(text)),
    not: text => /налог|алимент|решени\S* суд|(?:только|лишь)[^.;]{0,30}(?:закон|соглас)|с (?:письменного )?согласия/iu.test(text) },
  { id: 'short-leave', types: ['job'], law: 'LC-88', status: 'violates', risk: 'high',
    is: text => {
      if (!/отпуск|отдыхать/iu.test(text) || /дополнительн|без сохранения|учебн/iu.test(text)) return false;
      const days = text.match(/(\d{1,2})\s*(?:\([^)]*\)\s*)?(?:календарн\S* |рабоч\S* )?(?:дн|день)/iu), weeks = text.match(new RegExp(`${N}\\s*недел`, 'iu'));
      return days ? num(days[1]) < 24 : Boolean(weeks) && num(weeks[1]) * 7 < 24;
    },
    not: text => /уведом|предупре|до начала|част[ьи]/iu.test(text) },
  { id: 'non-compete', types: ['job'], law: 'LC-29', status: 'unclear', risk: 'medium',
    is: text => /увол|ухода|прекращени\S* (?:трудов|договор)|расторжени/iu.test(text) && /не (?:вправе|имеет права|устраива|работать|может)[^.;]{0,60}(?:аналогичн|конкур|сфер|компани|работать)|не устраива\S*[^.;]{0,30}конкур|не работа\S*[^.;]{0,40}(?:год|месяц|лет)/iu.test(text),
    not: text => /расторг\S* договор с работник/iu.test(text) },
  { id: 'work-before-contract', types: ['job'], law: 'LC-33', status: 'violates', risk: 'high',
    is: text => /договор\S*[^.;]{0,40}(?:подписыва|выда[её]тся|заключа|оформля)\S*[^.;]{0,30}после (?:е[её] |его )?(?:стажировк|окончан|испытательн|обучен|пробн)|стажир\S*[^.;]{0,30}(?:без оплаты|бесплатн)/iu.test(text),
    not: () => false },

  { id: 'service-fee', types: ['loan'], law: 'MF-7', status: 'violates', risk: 'high',
    is: text => /(?:сбор|комисси)\S*|(?:плат[ауые]|тенге) за (?:оформл|рассмотр|выдач|обслужив|проверк)|за (?:оформл|рассмотр|выдач|обслужив)\S*[^.;]{0,40}(?:списыва|берут|плат[ия]т)[^.;]{0,20}\d/iu.test(text) && /\d|взима|удержива|уплачива|вычита|списыва/iu.test(text),
    not: text => /не (?:взима|удержива|уплачива|предусмотр|допуска)|без комисси|досрочн|раньше/iu.test(text) },
  { id: 'rate-change', types: ['loan'], law: 'MF-4', status: 'violates', risk: 'high',
    is: text => near(RISE, 'ставк|вознагражден|процент|услови', 60).test(text) && /вправе|право|может|односторонн|по своему/iu.test(text),
    not: text => protects(text) || /не (?:может быть )?(?:увелич|меня|повыша)|уменьш|сниз/iu.test(text) },
  { id: 'early-repayment', types: ['loan'], law: 'MF-7', status: 'violates', risk: 'high',
    is: text => /досрочн|раньше/iu.test(text) && /комисси|штраф|неустойк|пеня|плата|за весь срок|платит \d|пересч[её]ту не|не пересчит|доплач|доплат/iu.test(text),
    not: text => /без (?:\S+ ){0,2}(?:комисси|штраф|плат|неустойк)|не (?:взима|уплачива|начисля)|за фактическ/iu.test(text) },
  { id: 'rate-hidden', types: ['loan'], law: 'MF-5', status: 'violates', risk: 'high',
    is: text => /эффективн\S* ставк|гэсв|переплат/iu.test(text) && /после (?:получен|подписан|заключен|выдач)|по запросу|не указ/iu.test(text), not: () => false },
  { id: 'data-sharing', types: ['loan', 'other'], law: 'PD-15', status: 'unclear', risk: 'high',
    is: text => /задолженност|просроч|долг/iu.test(text) && /родствен|родител|начальник|коллег|работодател|контактн\S* лиц|контактам|друзь|знаком/iu.test(text) && /звон|сообща|пишет|рассказ|уведомля|переда|информир|согласие/iu.test(text),
    not: text => FORBIDDEN.test(text) },

  { id: 'no-refund', types: ['other'], law: 'CP-8-1', status: 'unclear', risk: 'high',
    is: text => /оплат|плат[аы]|деньг|стоимост|средств|предоплат|аванс|плат[её]ж|абонемент/iu.test(text) && /не возвраща|не верн|возврату не подлеж|не подлеж\S* возврат|предоплат\S* оста[её]тся|сгора(?:ет|ют)|удержива\S*[^.;]{0,20}(?:[4-9]\d|100)\s*%/iu.test(text),
    not: text => /не возвраща\S*, если .{0,40}(?:по вине|уже) (?:покупател|заказчик|клиент|оказан)/iu.test(text) },
  { id: 'no-liability', types: ['other'], law: 'CP-8-1', status: 'unclear', risk: 'high',
    is: text => /не отвеча|ответственност\S*[^.;]{0,60}не нес|не возмеща\S* (?:ущерб|вред)|не нес[её]т[^.;]{0,20}ответственн/iu.test(text) && /вред|травм|пострада|здоров|качеств|ущерб|безопасн|неисправн/iu.test(text),
    not: text => /непреодолим/iu.test(text) },
  { id: 'price-change', pair: /доплат/iu, types: ['other'], law: 'CP-8-1', status: 'unclear', risk: 'high',
    is: text => /потребовать доплат/iu.test(text) || near('повы[шс]|вырас|увелич|изменить|изменять|подн(?:ять|им)|потребовать доплат', 'цен[ауы]|стоимост|плат[ауы]|смет|е[её] ', 60).test(text) && /вправе|может|право|без (?:\S+ ){0,2}соглас/iu.test(text),
    not: protects },
  { id: 'auto-renewal', types: ['other'], law: 'CP-8-1', status: 'unclear', risk: 'high',
    is: text => /автоматическ|сам(?:а|и|о)?(?!\p{L})/iu.test(text) && /продл|пролонг/iu.test(text), not: text => /не продл|отключен|только (?:по|с)/iu.test(text) },
  { id: 'forced-insurance', types: ['other'], law: 'CP-8-1', status: 'unclear', risk: 'medium',
    is: text => /страхов/iu.test(text) && /обязан|обязательн|без не[её]|без покупки/iu.test(text), not: text => /не обязан|необязательн|по желанию|отказаться/iu.test(text) },
  { id: 'photo-use', types: ['other'], law: 'CCG-145', status: 'unclear', risk: 'medium',
    is: text => /фото|видео|изображен|снимать|снимк|съ[её]мк/iu.test(text) && (NO_CONSENT.test(text) || /отдельно (?:не )?спраш/iu.test(text)), not: text => FORBIDDEN.test(text) },
  { id: 'no-warranty', types: ['other'], law: 'CCS-428', status: 'unclear', risk: 'high',
    is: text => /товар|недостат|неисправн|претензи|гарант|брак/iu.test(text)
      && /(?:ремонт|обмен|возврат)\S*[^.;]{0,40}не (?:подлеж|предусмотр)|не подлеж\S*[^.;]{0,40}(?:обмен|ремонт|возврат)|претензи\S*[^.;]{0,30}не принима|гаранти\S*[^.;]{0,30}не предостав|не принимает обратно|отказыва\S* от (?:любых |всех )?претензи|не отвечает[^.;]{0,30}недостат/iu.test(text),
    not: () => false },
  { id: 'id-kept', types: ['other', 'rent', 'job'], law: '', status: 'none', risk: 'high',
    is: text => /удостоверени\S*|паспорт/iu.test(text) && /оста[её]тся|в залог|удержива|хранится|забира/iu.test(text), not: text => /копи|фотоснимок/iu.test(text) },
  { id: 'no-court', types: ['rent', 'job', 'loan', 'other'], law: 'CCG-8', status: 'unclear', risk: 'high',
    is: text => /(?:отказыва|теря|лиша)\S*[^.;]{0,70}(?:(?<!\p{L})суд|(?<!\p{L})иск)|не (?:вправе|может|имеет права)[^.;]{0,20}(?:обра|оспор|пода)[^.;]{0,40}(?<!\p{L})суд|в суд (?:\S+ )?не ид|(?:обязуется )?не (?:подава|обраща)\S*[^.;]{0,20}(?:иск|в суд)/iu.test(text), not: () => false },
  { id: 'unilateral-change', types: ['rent', 'other'], law: 'CCG-401', status: 'unclear', risk: 'high',
    is: text => near('измен|поменя|меня', 'услови', 40).test(text) && /односторонн|вправе|может|право/iu.test(text), not: protects },
  { id: 'unilateral-change', types: ['job'], law: 'LC-33', status: 'unclear', risk: 'high',
    is: text => near('измен|поменя|меня', 'услови', 40).test(text) && /односторонн|вправе|может|право/iu.test(text), not: protects },
  // ---------- Less common risks: no exact article, or an article that only helps ----------
  { id: 'entry', types: ['rent', 'other'], law: '', status: 'none', risk: 'medium',
    is: text => /(?:входить|заходить|посеща|осматрива|проверя|доступ)/iu.test(text) && /квартир|комнат|помещени|жиль[её]|е[её] по/iu.test(text) && /в любое время|без (?:\S+ ){0,2}(?:предупр|соглас|присутств|уведомл)|по сво\S* (?:желани|усмотрени)|в отсутствие/iu.test(text),
    not: text => FORBIDDEN.test(text) && !/не должен (?:этому )?препятств/iu.test(text) || /авари[ия]/iu.test(text) },
  { id: 'others-cost', types: ['rent', 'other'], law: '', status: 'none', risk: 'high',
    is: text => /(?:(?:друг|остальн)\S* жил|других прожива|сосед|все жильцы|прежн\S* (?:владел|собственник)|до (?:продажи|покупки|передачи)|поровну)/iu.test(text) && /оплачива|погаша|уплачива|плат[ия]т|переход|отвечает за/iu.test(text) && /долг|дол[юи]|ущерб|штраф|налог|задолженн/iu.test(text),
    not: text => /(?:оплачива|погаша)\S* продавец|продавец\S*[^.;]{0,60}(?:погаша|оплачива)|только свою/iu.test(text) },
  { id: 'new-roommates', types: ['rent'], law: '', status: 'none', risk: 'medium',
    is: text => /подсел|засел|вселить|новых жильц/iu.test(text) && /вправе|может|право/iu.test(text) && new RegExp(LANDLORD, 'iu').test(text), not: protects },
  { id: 'house-fine', types: ['rent', 'other'], law: 'CCG-297', status: 'unclear', risk: 'medium',
    is: text => /гост|друз|опоздани|задержк|час/iu.test(text) && /штраф|взыскива|плат\S*[^.;]{0,20}\d/iu.test(text) && /за (?:кажд|приход|опоздан|любо|наруш)/iu.test(text) && /\d\s*(?:тенге|тг|₸)/iu.test(text) && !/пен[яюи]|%/iu.test(text), not: text => /аренд\S* плат|стоимость проката/iu.test(text) },
  { id: 'improvements', types: ['rent'], law: 'CCS-555', status: 'below_default', risk: 'medium',
    is: text => /улучшени|сделанн\S*[^.;]{0,20}ремонт/iu.test(text) && /без (?:компенсац|возмещен|оплаты)|не (?:компенсир|возмеща)/iu.test(text), not: text => /без согласия/iu.test(text) },
  { id: 'eviction', types: ['other'], law: '', status: 'none', risk: 'high',
    is: text => /высел|освободить (?:комнат|мест)/iu.test(text) && /без|в течение (?:суток|\d+ час)|немедленно/iu.test(text), not: text => FORBIDDEN.test(text) },
  { id: 'transfer', types: ['job'], law: 'LC-38', status: 'violates', risk: 'high',
    is: text => /перев(?:од|ест)/iu.test(text) && /должност|город|филиал|местност|работу/iu.test(text) && (NO_CONSENT.test(text) || /в любой/iu.test(text)), not: text => FORBIDDEN.test(text) },
  { id: 'exit-cost', types: ['job', 'other'], law: '', status: 'none', risk: 'medium',
    is: text => /возмеща|возврат|выплачива|плат/iu.test(text) && /обучен/iu.test(text) && /увол|уход|раньше|до конца срока/iu.test(text) && /\d/.test(text), not: text => /пропорциональн|школ|ученик/iu.test(text) },
  { id: 'home-taken', types: ['loan', 'other'], law: 'CCG-319', status: 'unclear', risk: 'high',
    is: text => /жиль|квартир|дом|залог|имуществ/iu.test(text) && /переход\S* в собственность|становится собственност/iu.test(text) && /просроч|неуплат|невозврат|не (?:верн|возвра)/iu.test(text), not: () => false },
  { id: 'no-proof', types: ['loan', 'other'], law: 'CCS-724', status: 'unclear', risk: 'high',
    is: text => /за[её]мщик|должник/iu.test(text) && /даже если[^.;]{0,40}не (?:передан|получен)/iu.test(text), not: () => false },
  { id: 'sudden-return', types: ['loan', 'other'], law: '', status: 'none', risk: 'high',
    is: text => /за[йе]модател|кредитор|мфо/iu.test(text) && /потребовать|требовать/iu.test(text) && /вс(?:ю|ей) сумм|досрочн|весь (?:за[её]м|долг)/iu.test(text) && /без причин|в любое время|в течение (?:одного|суток|\d+ (?:час|дн))/iu.test(text), not: text => FORBIDDEN.test(text) },
  { id: 'encumbrance', types: ['other'], law: 'CCS-413', status: 'unclear', risk: 'high',
    is: text => /обременен|залог|арест|розыск|прав\S* третьих лиц/iu.test(text) && /не (?:отвеча|нес[её]т ответств|гарантир)|риск\S*[^.;]{0,60}(?:нес[её]т|на) покупател|со всеми обременен/iu.test(text), not: () => false },
  { id: 'residents', types: ['other'], law: '', status: 'none', risk: 'high',
    is: text => /зарегистрирован|прописан/iu.test(text) && /сохраня\S* право (?:прожив|пользован)|оста[её]тся прописан/iu.test(text), not: () => false },
  { id: 'mileage', pair: /пробег/iu, types: ['other'], law: '', status: 'none', risk: 'medium',
    is: text => /пробег/iu.test(text) && /не (?:отвеча|гарантир|нес[её]т)/iu.test(text), not: () => false },
  { id: 'no-date', types: ['other', 'job'], law: 'CCG-277', status: 'unclear', risk: 'medium',
    is: text => /срок\S*[^.;]{0,50}не (?:устанавлива|гарантир|ограничен|определ|указан)|когда соч[а-яё]+ |не обещает|неограниченное число раз|срок\S*[^.;]{0,40}определя\S* (?:\S+ )?самостоятельно|продл\S* без ограничен|задержка любой/iu.test(text), not: text => /правок|правки|ответственност/iu.test(text) },
  { id: 'transport-risk', types: ['other'], law: 'CCS-411', status: 'below_default', risk: 'medium',
    is: text => /риск\S* (?:случайн\S* )?(?:гибел|поврежден|утрат)/iu.test(text) && /с момента (?:оплат|подписан)|до (?:получен|передач)|на складе/iu.test(text), not: text => /риск\S*[^.;]{0,60}нес[её]т продавец/iu.test(text) },
  { id: 'scope-change', types: ['other'], law: '', status: 'none', risk: 'medium',
    is: text => /(?:сокраща|уменьш|меня|расшир|замен|перенос)\S*/iu.test(text) && /без (?:снижен|доплат|изменен|перерасч)\S*|цена остаётся|на сво[её] усмотрен|по своему усмотр/iu.test(text) && /объ[её]м|занят|урок|программ|задани|расписан|услуг|работ/iu.test(text), not: text => FORBIDDEN.test(text) },
  { id: 'any-task', types: ['job', 'other'], law: '', status: 'none', risk: 'medium',
    is: text => /любые (?:поручен|задан|работ)|не (?:связанн|относящ)\S*[^.;]{0,20}(?:направлен|должност)/iu.test(text), not: text => FORBIDDEN.test(text) },
  { id: 'auto-acceptance', types: ['other'], law: 'CCS-630', status: 'unclear', risk: 'high',
    is: text => /(?:работ|услуг|результат|товар|акт)\S*[^.;]{0,30}счита\S*[^.;]{0,20}(?:подписан|принят|сделан|оказан|надлежащ)/iu.test(text) && /без (?:осмотр|замечан|проверк)|до их оказан|с момента оплат|за один час|\d+ час|не (?:написал|направил)/iu.test(text), not: text => /(?:рабоч|календарн)\S* дн/iu.test(text) },
  { id: 'materials', types: ['other'], law: 'CCS-621', status: 'unclear', risk: 'medium',
    is: text => /материал/iu.test(text) && /без (?:чек|отч[её]т|подтвержд)/iu.test(text), not: text => FORBIDDEN.test(text) },
  { id: 'free-rights', types: ['other'], law: '', status: 'none', risk: 'high',
    is: text => (/прав\S*[^.;]{0,30}результат|все идеи|все (?:права|работы)/iu.test(text) && /даже если[^.;]{0,30}не опла|до (?:полной )?оплаты|вне (?:стажиров|работ)|сразу/iu.test(text)), not: text => /после (?:полной )?оплаты/iu.test(text) },
  { id: 'unpaid-work', types: ['other'], law: '', status: 'none', risk: 'high',
    is: text => /не (?:оплачива|плат)\S*[^.;]{0,40}если[^.;]{0,30}не (?:понрав|устро|довол)|плат\S*[^.;]{0,20}(?:только )?если[^.;]{0,40}(?:нрав|довол|устро)|если \S+ довольн|(?:правк|доработ|исправлен)\S*[^.;]{0,40}бесплатн|неограниченн\S* (?:количеств|числ)\S* правок/iu.test(text), not: text => /(?:один|два|две|три|\d+) (?:раунд|правк|кру)/iu.test(text) },
  { id: 'hidden-job', types: ['other'], law: 'LC-24', status: 'unclear', risk: 'high',
    is: text => /исполнител|стаж[её]р/iu.test(text) && /внутренн\S* распоряд|ежедневно[^.;]{0,30}офис|отпуск и больничн\S* не/iu.test(text), not: text => /не подчиня|сам(?:остоятельно)? (?:выбира|определя)/iu.test(text) },
  { id: 'certificate-fee', types: ['other'], law: '', status: 'none', risk: 'medium',
    is: text => /сертификат|отзыв|справк|диплом/iu.test(text) && /после оплаты|платно|за \d|доплат/iu.test(text), not: text => /бесплатн/iu.test(text) },
  { id: 'service-fee', types: ['other'], law: '', status: 'none', risk: 'high',
    is: text => /рассрочк|досрочн/iu.test(text) && /комисси|дополнительно плат|сбор/iu.test(text) && /\d/.test(text), not: text => /без комисси|не (?:взима|уплачива|плат)/iu.test(text) },
  { id: 'no-compensation', types: ['other'], law: 'CP-8-1', status: 'unclear', risk: 'medium',
    is: text => /(?:пропущ|болезн|закрыт)\S*/iu.test(text) && /не (?:компенсир|перенос|возмеща|продлева)/iu.test(text), not: () => false },
  { id: 'card-charge', types: ['other'], law: '', status: 'none', risk: 'high',
    is: text => /списа|списыва/iu.test(text) && /карт|сч[её]т/iu.test(text) && /любые суммы|без (?:\S+ ){0,2}(?:уведомл|объяснен|соглас)/iu.test(text), not: text => FORBIDDEN.test(text) },
  { id: 'any-damage', types: ['other', 'rent'], law: '', status: 'none', risk: 'high',
    is: text => /поврежден|царапин|поломк|повреждён/iu.test(text) && /независимо от вины|полн\S* (?:стоимост|цен)|счита\S* виной|вс[её] время простоя/iu.test(text), not: text => /не по вине/iu.test(text) },
];

const PRIVATE_LOAN = {
  'high-penalty': { law: 'CCS-725-1', status: 'unclear' },
  'rate-change': { law: 'CCG-401', status: 'unclear' },
  'rate-hidden': { law: 'CCS-725-1', status: 'unclear' },
};

export const sentences = clause => clause.split(/(?<=[.;!?])\s+(?=[\p{Lu}«"])/u);

// The microfinance law does not cover a loan from a bank or from another person.
export const isMicroloan = text => /микрокредит|микрофинанс|микроза[её]м|(?<!\p{L})мфо(?!\p{L})/iu.test(text);

// [{ id, law, status, risk, quote }], at most one per clause and risk.
export function findRisks(text, type = contractType(text)) {
  const found = [], seen = new Set();
  const outsideMf = type === 'loan' && !isMicroloan(text);
  for (const clause of clauses(text)) {
    const parts = sentences(clause);
    for (const [i, quote] of parts.entries()) {
      // "The tenant pays a deposit. The landlord keeps it": the subject is one sentence back.
      const context = i ? `${parts[i - 1]} ${quote}` : quote;
      for (const rule of RULES) {
        if (!rule.types.includes(type)) continue;
        // A sentence is joined with the one before it only by rules that need the subject.
        const text = rule.pair?.test(context) ? context : quote;
        if (!rule.is(text) || rule.not(text) || (text !== quote && rule.is(parts[i - 1]))) continue;
        const key = `${rule.id} ${quote}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const { law, status } = outsideMf && rule.law.startsWith('MF-') ? (PRIVATE_LOAN[rule.id] || { law: '', status: 'none' }) : rule;
        found.push({ id: rule.id, law, status, risk: rule.risk, quote });
      }
    }
  }
  return found;
}
// Adds the risks that the model did not mark. A clause that it already marked is left alone,
// so its own explanation always wins.
// If it named no article for the clause, the article of the rule is added.
export function addMissedRisks(text, given, lang = 'ru', type = undefined) {
  const flags = [...given], own = matchQuotes(text, flags), spans = own.filter(Boolean);
  const risks = findRisks(text, type), places = matchQuotes(text, risks);
  const added = [];
  risks.forEach((risk, i) => {
    const place = places[i];
    if (!place) return;
    const overlaps = span => span && span.start < place.end && place.start < span.end;
    const marked = own.findIndex(overlaps);
    if (marked >= 0 && !flags[marked].lawRefId && risk.law) flags[marked] = { ...flags[marked], lawRefId: risk.law, lawStatus: risk.status };
    if (spans.some(overlaps)) return;
    spans.push(place);
    const [title, explanation] = RISK_COPY[risk.id][lang] || RISK_COPY[risk.id].en;
    added.push({
      risk: risk.risk, title, explanation, quote: text.slice(place.start, place.end), lawRefId: risk.law,
      lawStatus: risk.law ? risk.status : 'none', whatToSay: SAY[lang] || SAY.en, replacement: '', source: 'rule',
    });
  });
  const order = { high: 0, medium: 1, low: 2 };
  return [...flags, ...added].sort((a, b) => order[a.risk] - order[b.risk]);
}

// The local model first lists every clause and says what is lost because of it. A clause that it
// marked there but left out of the findings is added, so that nothing it saw gets lost.
export function addMarked(text, given, marks, lang = 'ru') {
  const list = clauses(text), spans = matchQuotes(text, given).filter(Boolean), added = [];
  for (const { start, harm } of Array.isArray(marks) ? marks : []) {
    const title = typeof harm === 'string' ? harm.trim().replace(/\.$/, '') : '';
    const words = String(start || '').replace(/^\s*\d+(?:\.\d+)*[.)]\s*/, '').replace(/[\s.…]+$/, '');
    if (!title || words.length < 8) continue;
    const found = list.filter(clause => clause.startsWith(words));
    const [place] = found.length === 1 ? matchQuotes(text, [{ quote: found[0] }]) : [];
    if (!place || spans.some(span => span.start < place.end && place.start < span.end)) continue;
    spans.push(place);
    added.push({
      risk: 'medium', title, explanation: NOTED[lang] || NOTED.en, quote: text.slice(place.start, place.end), lawRefId: '',
      lawStatus: 'none', whatToSay: SAY[lang] || SAY.en, replacement: '', source: 'marked',
    });
  }
  return [...given, ...added];
}
export const RULE_LAWS = [...new Set([...RULES.map(rule => rule.law), ...Object.values(PRIVATE_LOAN).map(rule => rule.law)].filter(Boolean))];
export const RISK_IDS = [...new Set(RULES.map(rule => rule.id))];
