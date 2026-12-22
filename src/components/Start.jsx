import { useEffect, useRef, useState } from 'react';
import GlyphField from './GlyphField';
import Scramble from './Scramble';
import { setSound } from '../sound';
import { IS_PHONE } from '../device';

/**
 * The screen before the intro. Clicking Start counts as the visitor's first
 * interaction, so sound can play from the intro's first frame. It fades out
 * into the intro, which opens on the same dark background.
 */
export default function Start({ onStart }) {
  const [leaving, setLeaving] = useState(false);
  const btnRef = useRef(null);

  const go = (withSound) => {
    if (leaving) return;
    setLeaving(true);
    setSound(withSound);
    setTimeout(onStart, 650);
  };

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    btnRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = prev;
    };
  }, []);

  return (
    <div className={`start ${leaving ? 'is-leaving' : ''}`} data-theme="dark" data-lenis-prevent>
      <div className="start__field" aria-hidden="true">
        <GlyphField
          colors={['#14131f', '#2c2c66', '#e9c98f', '#f3eee3']}
          weights={[0.86, 0.1, 0.03, 0.01]}
          bg="#05050b"
          fps={IS_PHONE ? 12 : 20}
          rate={0.004}
          cursorRadius={IS_PHONE ? 90 : 160}
        />
        <div className="start__shade" />
      </div>

      <div className="start__inner">
        <span className="tag tag--ghost start__kicker">iamthanush.tech</span>
        <Scramble as="p" className="start__name" text="Thanush Manchikanti" duration={1400} play />

        <button ref={btnRef} className="start__btn" onClick={() => go(true)} data-sfx="none">
          Start
        </button>

        <p className="start__hint mono">Sound on · headphones recommended</p>
        <button className="start__mute mono" onClick={() => go(false)} data-sfx="none">
          start without sound
        </button>
      </div>
    </div>
  );
}
