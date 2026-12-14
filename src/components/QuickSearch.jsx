import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n.jsx';
import { useLabels } from '../lib/labels.js';
import { Link } from '../lib/router.jsx';
import { LAW_REFS, lawLabel, lawUrl } from '../../shared/kzLaw.js';
import { SAMPLE_ORDER } from '../samples.js';
import { templates } from '../lib/templates.js';

function normalize(value) {
  return value.toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\d]+/gu,' ').trim();
}

export default function QuickSearch() {
  const { t, lang } = useI18n();
  const l = useLabels();
  const dialog = useRef(null);
  const input = useRef(null);
  const [query, setQuery] = useState('');
  const label = l('', 'Поиск по сайту','Search Inkscope','Сайттан іздеу');
  const hint = l('', 'Инструменты, примеры и статьи закона','Tools, examples and law articles','Құралдар, мысалдар және заң баптары');
  function open() {
    if (document.querySelector('dialog[open]')) return;
    dialog.current.showModal();
    input.current.focus();
  }
  function close() { dialog.current.close(); }

  useEffect(() => {
    function shortcut(e) {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK' && !e.altKey) {
        e.preventDefault();
        open();
      }
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);

  const tools = [
    ['/scan',t('nav.cta'),'PDF TXT фото photo AI'],
    ['/create',t('nav.create'),t('sample.rent')],
    ['/compare',l('compare'),l('costs')],
    ['/templates',l('templates'),Object.values(templates).flatMap(row=>row.slice(0,3)).join(' ')],
    ['/pricing',l('pricing'),'Pro Business Free'],
    ['/account',l('account'), l('files')+' '+t('scan.history')],
    ['/privacy',t('nav.privacy'),'ИИН ЖСН IIN'],
    ['/terms',l('terms'),''],
  ].map(([to,title,keywords]) => ({to,title,keywords}));
  const demos = SAMPLE_ORDER.map(id => ({to:'/scan?sample='+id, title:t('sample.'+id),keywords:t('sample.'+id+'.d')}));
  const laws = Object.entries(LAW_REFS).map(([id,ref]) => ({
    to:lawUrl(id,lang), title:ref.title[lang], subtitle:lawLabel(id,lang),
    keywords:[id, ...Object.values(ref.title), ref.rule[lang]].join(' '),
  }));
  const words = normalize(query).split(' ').filter(Boolean);
  const groups = [[l('tools'),tools],[t('scan.samples'),demos],[t('nav.law'),laws]].map(([name,items]) => [
    name, items.filter(item => {
      const key = normalize([item.title,item.subtitle,item.keywords].join(' '));
      return words.every(word => key.includes(word));
    }),
  ]);

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    const links = Array.from(dialog.current.querySelectorAll('a'));
    if (!links.length || e.target.tagName === 'BUTTON') return;
    if (e.key === 'Enter' && e.target === input.current) {
      e.preventDefault();
      links[0].click();
    }
    if (['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const list = [input.current,...links];
      const step = e.key === 'ArrowDown' ? 1 : -1;
      list[(list.indexOf(e.target)+step+list.length)%list.length].focus();
    }
  }

  return <>
    <button type="button" className="quick-open" aria-label={label} title={label+' (⌘ / Ctrl + K)'} aria-haspopup="dialog" onClick={open}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6" strokeLinecap="round"/></svg>
    </button>
    <dialog ref={dialog} className="quick" aria-label={label} onKeyDown={onKey}
      onClose={() => setQuery('')} onClick={e=>{if(e.target===dialog.current) close();}}>
      <div className="quick-line">
        <input type="search" ref={input} aria-label={label} placeholder={hint} autoComplete="off" maxLength={100}
          value={query} onChange={e=>{setQuery(e.target.value);dialog.current.querySelector('.quick-list').scrollTop=0;}}/>
        <button type="button" className="iconbtn" aria-label={l('close')} onClick={close}>×</button>
      </div>
      <div className="quick-list">
        {groups.every(([,items])=>!items.length) && <p role="status">{l('','Совпадений нет. Попробуй «аренда» или «36».','No matches. Try “lease” or “36”.','Нәтиже жоқ. «Жалдау» немесе «36» деп көріңіз.')}</p>}
        {groups.map(([name,items])=>items.length>0 && <section key={name}>
          <h2 className="mono">{name}</h2>
          {items.map(item=>item.subtitle ?
            <a key={item.subtitle} href={item.to} onClick={close} target="_blank" rel="noreferrer">
              <span>{item.title}<small>{item.subtitle} · adilet.zan.kz</small></span> ↗
            </a> :
            <Link key={item.to} to={item.to} onClick={close}>{item.title}<span aria-hidden="true">→</span></Link>
          )}
        </section>)}
      </div>
      <div className="quick-foot mono">↑ ↓ &nbsp; Enter &nbsp; Esc <span>⌘ K / Ctrl K</span></div>
    </dialog>
  </>;
}
