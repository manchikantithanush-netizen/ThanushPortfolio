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
import Start from './components/Start';
import Soundtrack from './components/Soundtrack';
import ScrollProgress from './components/ScrollProgress';
import { useTier, watchFrameRate } from './device';
import { sfx, primeOnFirstGesture } from './sound';

primeOnFirstGesture();

export default function App() {
  const tier = useTier();
  // gate -> intro -> site. The Start screen shows whenever the intro is
  // about to play on load; replays skip it (the visitor already clicked).
  const [stage, setStage] = useState(() => (shouldPlayIntro() ? 'gate' : 'site'));
  const showGate = stage === 'gate' && tier !== 'lite';
  const showIntro = stage === 'intro' && tier !== 'lite';
  const onSite = !showGate && !showIntro;

  // Once the site itself is showing, make sure it runs smoothly here;
  // if not, drop to the simple version.
  useEffect(() => {
    if (!onSite) return undefined;
    return watchFrameRate({ seconds: 4, minFps: 28 });
  }, [onSite]);

  useEffect(() => {
    const replay = () => setStage('intro');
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
      {showGate && <Start onStart={() => setStage('intro')} />}
      {showIntro && <Intro onDone={() => setStage('site')} />}
      <Soundtrack active={onSite} />
      {tier !== 'lite' && <Cinema />}
      <ScrollProgress />
      <Nav />
      <main>
        <Hero ready={onSite} />
        <Work />
        <Ticker />
        <About />
        <Contact />
      </main>
    </SmoothScrollProvider>
  );
}
