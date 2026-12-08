import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css';
import './styles/landing.css';
import './styles/scan.css';
import App from './App.jsx';
import { I18nProvider } from './i18n.jsx';
import { RouterProvider } from './lib/router.jsx';

// Self-hosted fonts (work offline) on the real deploy; the static preview uses Google Fonts instead.
if (import.meta.env.VITE_STATIC !== '1') import('./fonts.js');

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider>
      <I18nProvider>
        <App />
      </I18nProvider>
    </RouterProvider>
  </StrictMode>,
);
