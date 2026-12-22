import { useEffect } from 'react';
import { music, useMusic, useSound } from '../sound';

const SECTIONS = ['#top', '#work', '#about', '#contact'];

/**
 * Runs the background loop while the site is showing (not during the
 * intro) with both sound and music on, and tells it which section is in
 * the middle of the screen.
 */
export default function Soundtrack({ active }) {
  const sound = useSound();
  const musicOn = useMusic();
  const play = active && sound && musicOn;

  useEffect(() => {
    if (!play) {
      music.stop();
      return undefined;
    }
    // The audio context may still be waiting for a first click; start as
    // soon as it's running.
    let wait;
    const tryStart = () => {
      if (music.ready()) {
        music.start();
        clearInterval(wait);
      }
    };
    tryStart();
    wait = setInterval(tryStart, 400);

    const onScroll = () => {
      const mid = window.innerHeight * 0.5;
      let idx = 0;
      SECTIONS.forEach((sel, i) => {
        const el = document.querySelector(sel);
        if (el && el.getBoundingClientRect().top <= mid) idx = i;
      });
      music.setSection(idx);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      clearInterval(wait);
      window.removeEventListener('scroll', onScroll);
      music.stop();
    };
  }, [play]);

  return null;
}
