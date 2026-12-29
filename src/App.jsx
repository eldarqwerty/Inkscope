import { countPage } from './lib/metrics.js';
import Account, { Pricing } from './pages/Account.jsx';
import Login from './pages/Login.jsx';
import { Compare, Templates } from './pages/Tools.jsx';
import Terms from './pages/Terms.jsx';
import './styles/suite.css';
import { useEffect } from 'react';
import Nav from './components/Nav.jsx';
import Footer from './components/Footer.jsx';
import Landing from './pages/Landing.jsx';
import Create from './pages/Create.jsx';
import Scan from './pages/Scan.jsx';
import Privacy from './pages/Privacy.jsx';
import { useRouter } from './lib/router.jsx';
import Snow from './components/Snow.jsx';
import Garland from './components/Garland.jsx';
import { isHolidaySeason } from './lib/season.js';

const HOLIDAY = isHolidaySeason();
if (HOLIDAY) document.documentElement.classList.add('holiday');
import { scrollTop, ScrollTrigger } from './lib/motion.js';

const EXTRAS = { '/pricing':Pricing, '/account':Account, '/login':Login, '/compare':Compare, '/templates':Templates, '/terms':Terms };
const TITLES = {
  ...Object.fromEntries(Object.keys(EXTRAS).map(path => [path, path.slice(1) + ' — inkscope'])),
  '/': 'inkscope — know what you\'re signing',
  '/create': 'Create a lease — inkscope',
  '/scan': 'Check a contract — inkscope',
  '/privacy': 'Privacy — inkscope',
};

export default function App() {
  const { path } = useRouter();
  useEffect(() => {
    if (import.meta.env.VITE_HASH_ROUTER === '1' || !window.location.hash) scrollTop();
    countPage(path);
    document.title = TITLES[path] || TITLES['/'];
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [path]);

  const Extra = EXTRAS[path];
  let page = Extra ? <Extra /> : <Landing />;
  if (path.startsWith('/scan')) page = <Scan />;
  else if (path === '/create') page = <Create />;
  else if (path.startsWith('/privacy')) page = <Privacy />;

  return (
    <>
      <Nav />
      {HOLIDAY && path === '/' && <Garland className="top-garland" />}
      {page}
      <Footer />
      {HOLIDAY && path === '/' && <Snow />}
    </>
  );
}
