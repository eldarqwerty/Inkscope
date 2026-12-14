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

const TITLES = {
  '/': 'inkscope — know what you\'re signing',
  '/create': 'Create a lease — inkscope',
  '/scan': 'Check a contract — inkscope',
  '/privacy': 'Privacy — inkscope',
};

export default function App() {
  const { path } = useRouter();
  useEffect(() => {
    if (import.meta.env.VITE_HASH_ROUTER === '1' || !window.location.hash) scrollTop();
    document.title = TITLES[path] || TITLES['/'];
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [path]);

  let page = <Landing />;
  if (path.startsWith('/scan')) page = <Scan />;
  else if (path === '/create') page = <Create />;
  else if (path.startsWith('/privacy')) page = <Privacy />;

  return (
    <>
      <Nav />
      {HOLIDAY && path === '/' && <Garland className="top-garland" />}
      {page}
      <Footer />
      {HOLIDAY && path === '/' && <Snow color="92, 136, 196" />}
    </>
  );
}
