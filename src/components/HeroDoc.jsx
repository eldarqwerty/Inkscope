import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion.js';
import { useI18n } from '../i18n.jsx';
import { lawLabel } from '../../shared/kzLaw.js';

// The sample contract in the hero speaks the interface language.
// Each clause: [text before the highlight, highlighted (illegal) part, text after].
const DOC = {
  en: {
    title: 'MICROLOAN AGREEMENT No. MK-458812',
    meta: 'Shymkent · 3 September 2026',
    clauses: [
      ['The lender grants the Borrower a microloan of KZT 150,000 for 30 calendar days.', '', ''],
      ['Interest is 0.3% of the loan amount for each day of use.', '', ''],
      ['', 'For reviewing the application, the Borrower pays a service fee of KZT 4,500', ', withheld from the loan amount.'],
      ['In case of late payment, ', 'a penalty of 1% of the loan amount is charged for each day', ' of delay.'],
      ['', 'On early repayment, the Borrower pays a fee of 5%', ' of the outstanding principal.'],
    ],
    sign: ['Lender', 'Borrower'],
  },
  ru: {
    title: 'ДОГОВОР О ПРЕДОСТАВЛЕНИИ МИКРОКРЕДИТА № МК-458812',
    meta: 'г. Шымкент · 3 сентября 2026 г.',
    clauses: [
      ['МФО предоставляет Заёмщику микрокредит в размере 150 000 тенге на срок 30 календарных дней.', '', ''],
      ['Вознаграждение составляет 0,3% от суммы микрокредита за каждый день пользования.', '', ''],
      ['', 'За рассмотрение заявки Заёмщик уплачивает сервисный сбор 4 500 тенге', ', который удерживается из суммы микрокредита.'],
      ['При просрочке начисляется ', 'неустойка в размере 1% от суммы микрокредита за каждый день', ' просрочки.'],
      ['', 'При досрочном погашении Заёмщик уплачивает комиссию в размере 5%', ' от суммы основного долга.'],
    ],
    sign: ['МФО', 'Заёмщик'],
  },
  kk: {
    title: 'МИКРОКРЕДИТ БЕРУ ТУРАЛЫ № МК-458812 ШАРТ',
    meta: 'Шымкент қ. · 2026 жылғы 3 қыркүйек',
    clauses: [
      ['МҚҰ Қарыз алушыға 30 күнтізбелік күн мерзімге 150 000 теңге микрокредит береді.', '', ''],
      ['Сыйақы микрокредитті пайдаланудың әр күні үшін оның сомасының 0,3%-ын құрайды.', '', ''],
      ['', 'Өтінімді қарағаны үшін Қарыз алушы 4 500 теңге сервистік алым төлейді', ', ол микрокредит сомасынан ұсталады.'],
      ['Мерзімі өткен жағдайда ', 'әр күн үшін микрокредит сомасының 1% мөлшерінде тұрақсыздық айыбы', ' есептеледі.'],
      ['', 'Мерзімінен бұрын өтегенде Қарыз алушы негізгі борыштың 5%-ы мөлшерінде комиссия төлейді', '.'],
    ],
    sign: ['МҚҰ', 'Қарыз алушы'],
  },
};

// Animated contract: a scan line passes, a marker highlights illegal clauses,
// margin notes cite the article, and a stamp lands.
export default function HeroDoc() {
  const { t, lang } = useI18n();
  const d = DOC[lang] || DOC.en;
  const root = useRef(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const marks = el.querySelectorAll('.hd-mark');
    const notes = el.querySelectorAll('.hd-note');
    if (reducedMotion()) {
      gsap.set(marks, { '--hl': '100%' });
      return;
    }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.35 });
      tl.from('.hd-paper', { y: 60, rotate: -4, autoAlpha: 0, duration: 1.1, ease: 'expo.out' })
        .from('.hd-line', { autoAlpha: 0, y: 6, stagger: 0.035, duration: 0.4, ease: 'power2.out' }, '-=0.6')
        .fromTo('.hd-scan', { top: '0%', autoAlpha: 1 }, { top: '100%', duration: 1.5, ease: 'power1.inOut' }, '-=0.2')
        .to('.hd-scan', { autoAlpha: 0, duration: 0.2 });
      marks.forEach((m, i) => {
        tl.fromTo(m, { '--hl': '0%' }, { '--hl': '100%', duration: 0.55, ease: 'power2.inOut' }, i === 0 ? '-=1.2' : '-=0.15')
          .from(notes[i], { autoAlpha: 0, x: 24, scale: 0.96, duration: 0.5, ease: 'back.out(1.6)' }, '-=0.25');
      });
      tl.from('.hd-stamp', { scale: 2.2, autoAlpha: 0, rotate: -28, duration: 0.45, ease: 'power4.in' }, '+=0.1')
        .to('.hd-paper', { x: 3, duration: 0.05, yoyo: true, repeat: 3 }, '<0.42');

      gsap.to('.hd-stage', {
        yPercent: -8, rotate: 1.5, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top+=80', end: 'bottom top', scrub: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div className="herodoc" ref={root} aria-hidden="true">
      <div className="hd-stage">
        <div className="hd-paper">
          <div className="hd-scan" />
          <p className="hd-line hd-title">{d.title}</p>
          <p className="hd-line hd-meta">{d.meta}</p>
          {d.clauses.map((c, i) => (
            <p className="hd-line" key={i}>{i + 1}. {c[0]}{c[1] && <span className="hd-mark">{c[1]}</span>}{c[2]}</p>
          ))}
          <div className="hd-line hd-bars"><i /><i /><i style={{ width: '62%' }} /></div>
          <div className="hd-line hd-sign"><span>{d.sign[0]} ________</span><span>{d.sign[1]} ________</span></div>
          <div className="hd-stamp">{t('hero.stamp')}</div>
        </div>
        <div className="hd-notes">
          <div className="hd-note"><b className="dot" />{t('hero.note2')}<em className="mono">{lawLabel('MF-7', lang)}</em></div>
          <div className="hd-note"><b className="dot" />{t('hero.note1')}<em className="mono">{lawLabel('MF-6', lang)}</em></div>
          <div className="hd-note"><b className="dot" />{t('hero.note3')}<em className="mono">{lawLabel('MF-7', lang)}</em></div>
        </div>
      </div>
    </div>
  );
}
