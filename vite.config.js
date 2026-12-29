import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const GOOGLE_FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com" />\n    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400..700&family=Onest:wght@300..800&family=Source+Serif+4:ital,opsz,wght@0,8..60,300..800;1,8..60,300..800&display=swap" />';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  return {
    plugins: [
      react(),
      env.VITE_STATIC === '1' && {
        name: 'static-fonts',
        transformIndexHtml: html => html.replace('</head>', `    ${GOOGLE_FONTS}\n  </head>`),
      },
    ].filter(Boolean),
    server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
    build: { outDir: 'dist', sourcemap: false, chunkSizeWarningLimit: 900 },
  };
});
