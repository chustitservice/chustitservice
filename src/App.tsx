import { Suspense, useEffect } from 'react';
import { Route, Routes } from 'react-router';
import { Nav } from './components/Nav';
import { Footer } from './components/Footer';
import { ArchBand } from './components/ArchBand';
import { TransitionProvider } from './lib/transition';
import { initSmoothScroll } from './lib/scroll';
import { ScrollTrigger } from './lib/gsap';
import { pages, NotFound, preloadAll } from './lib/routes';
import Home from './pages/Home';

const VerifyPage = pages['/sertifikat'];

export default function App() {
  useEffect(() => {
    const stop = initSmoothScroll();
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    preloadAll();
    return stop;
  }, []);

  return (
    <TransitionProvider>
      <a className="skip" href="#asosiy">Asosiy qismga oʻtish</a>
      <Nav />
      <main id="asosiy">
        <Suspense fallback={<div className="page-loading" aria-busy="true" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            {Object.entries(pages).map(([path, Page]) => (
              <Route key={path} path={path} element={<Page />} />
            ))}
            {/* QR-kod ochadigan manzil: /sertifikat/CIT-26T-0001?k=… */}
            <Route path="/sertifikat/:number" element={<VerifyPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <ArchBand reverse tone="paper" />
      <Footer />
    </TransitionProvider>
  );
}
