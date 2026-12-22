import { useEffect, useRef, useState } from 'react';
import Reveal from './Reveal';
import Scramble from './Scramble';
import { UPCOMING } from '../content';
import { sfx } from '../sound';
import { useTier } from '../device';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const GLYPHS = '<>/\\{}[]=+*#01$&?!;:ABCDEFXZ░▒▓';
const garble = (n) => Array.from({ length: n }, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
// widths of the blacked-out lines, in characters
const REDACTED = [46, 38, 52, 29];

/**
 * An unreleased project as a classified file. "Read more" glitches the card
 * and reports the rest as corrupted; each retry gets a different error.
 */
export default function Upcoming() {
  const u = UPCOMING;
  const lite = useTier() === 'lite';
  const reduced = usePrefersReducedMotion() || lite;
  const [tries, setTries] = useState(0); // 0 = never clicked
  const [glitching, setGlitching] = useState(false);
  const [lines, setLines] = useState(null); // garbled text shown while glitching
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const readMore = () => {
    if (glitching) return;
    sfx.corrupt();
    if (reduced) {
      setTries((t) => t + 1);
      return;
    }
    setGlitching(true);
    // scramble the redacted lines for a moment, then show the error
    const iv = setInterval(() => setLines(REDACTED.map(garble)), 50);
    timers.current.push(
      setTimeout(() => {
        clearInterval(iv);
        setLines(null);
        setGlitching(false);
        setTries((t) => t + 1);
      }, 650)
    );
  };

  const [code, message] = tries > 0 ? u.errors[(tries - 1) % u.errors.length] : [];

  return (
    <Reveal
      as="article"
      variant="clip"
      className={`upcoming frame ${glitching ? 'is-glitching' : ''} ${tries > 0 ? 'is-corrupted' : ''}`}
    >
      <span className="cross cross--tl" aria-hidden="true" />
      <span className="cross cross--tr" aria-hidden="true" />
      <span className="cross cross--bl" aria-hidden="true" />
      <span className="cross cross--br" aria-hidden="true" />

      <header className="feature__head">
        <Scramble as="h3" className="feature__title" text={u.title} duration={1100} />
        <p className="feature__kind">
          <span className="tag tag--ink">{u.kind}</span>
          <span className="tag tag--line">{u.status}</span>
        </p>
      </header>

      <div className="upcoming__grid">
        <div>
          <p className="feature__summary">{u.summary}</p>
          <p className="stack mono">{u.stack.join(' · ')}</p>
        </div>

        <dl className="feature__list">
          {u.features.map(([name, desc]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{desc}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="upcoming__file">
        <p className="upcoming__label mono">
          <span>FILE · prepable_features.dat</span>
          <span>{tries > 0 ? 'unreadable' : 'classified'}</span>
        </p>

        {tries === 0 || glitching ? (
          <div className="upcoming__redacted mono" aria-label="Redacted details">
            {REDACTED.map((w, i) => (
              <span key={i} style={{ '--w': `${w}ch` }}>
                {lines ? lines[i] : ''}
              </span>
            ))}
          </div>
        ) : (
          <div className="upcoming__error mono" role="status" key={tries}>
            <p className="upcoming__code">
              ERR 0x{(0x392 + tries).toString(16).toUpperCase()} · {code}
            </p>
            <p>{message}</p>
          </div>
        )}

        <button className="tag tag--btn upcoming__btn" onClick={readMore} data-sfx="none" disabled={glitching}>
          {tries === 0 ? 'Read more' : 'Try again'} <span className="tag__chip">{tries === 0 ? '▸' : '↻'}</span>
        </button>
      </div>
    </Reveal>
  );
}
