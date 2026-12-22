import { useEffect, useState } from 'react';
import { SmoothScrollProvider } from './context/SmoothScroll';
import Intro, { shouldPlayIntro } from './components/Intro';
import Nav from './components/Nav';
import Hero from './components/Hero';
import Work from './components/Work';
import About from './components/About';
import Ticker from './components/Ticker';
import Contact from './components/Contact';
import Cinema from './components/Cinema';
import { useTier, watchFrameRate } from './device';
import { sfx, primeOnFirstGesture } from './sound';

primeOnFirstGesture();

export default function App() {
  const tier = useTier();
  const [intro, setIntro] = useState(shouldPlayIntro);
  const showIntro = intro && tier !== 'lite';

  // Once the site itself is showing, make sure it runs smoothly here;
  // if not, drop to the simple version.
  useEffect(() => {
    if (showIntro) return undefined;
    return watchFrameRate({ seconds: 4, minFps: 28 });
  }, [showIntro]);

  useEffect(() => {
    const replay = () => setIntro(true);
    window.addEventListener('replay-intro', replay);
    return () => window.removeEventListener('replay-intro', replay);
  }, []);

  // UI sounds by delegation: a blip on hover and click for every link and
  // button. data-sfx="name" plays a specific effect, data-sfx="none" skips.
  useEffect(() => {
    const over = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const el = e.target.closest?.('a, button');
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
      if (el.dataset.sfx !== 'none') sfx.hover();
    };
    const click = (e) => {
      const el = e.target.closest?.('a, button');
      if (!el) return;
      const name = el.dataset.sfx;
      if (name === 'none') return;
      (sfx[name] || sfx.click)();
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('click', click);
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('click', click);
    };
  }, []);

  return (
    <SmoothScrollProvider>
      {showIntro && <Intro onDone={() => setIntro(false)} />}
      {tier !== 'lite' && <Cinema />}
      <Nav />
      <main>
        <Hero ready={!showIntro} />
        <Work />
        <Ticker />
        <About />
        <Contact />
      </main>
    </SmoothScrollProvider>
  );
}
