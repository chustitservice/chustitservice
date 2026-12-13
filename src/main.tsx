import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import App from './App';
import { ContentProvider, Splash } from './lib/content';
import { reloadOnStaleChunk } from './lib/routes';
import './styles/global.css';
import './styles/pages.css';
import './styles/mobile.css';

// Admin panel alohida yuklanadi — sayt tashrifchilari uning kodini yuklamaydi
const AdminApp = lazy(reloadOnStaleChunk(() => import('./admin/AdminApp')));

// Scroll holatini oʻzimiz boshqaramiz (Lenis + sahifa oʻtishlari)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<Splash />}><AdminApp /></Suspense>} />
        <Route path="*" element={<ContentProvider><App /></ContentProvider>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
