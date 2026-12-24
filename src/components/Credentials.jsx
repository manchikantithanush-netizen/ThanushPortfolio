import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Heading from './Heading';
import Slate from './Slate';
import { CERTIFICATES } from '../content';
import { useSmoothScroll } from '../context/SmoothScroll';

const AREAS = ['All', ...Array.from(new Set(CERTIFICATES.map((c) => c.area)))];

/** The certificate wall, with filters by area and an in-page viewer. */
export default function Credentials() {
  const [area, setArea] = useState('All');
  const [open, setOpen] = useState(null); // index into `shown`
  const [minH, setMinH] = useState(0);
  const wallRef = useRef(null);
  const shown = area === 'All' ? CERTIFICATES : CERTIFICATES.filter((c) => c.area === area);

  // The wall keeps the height of the full set while filtered, so the page
  // below doesn't jump (which would also throw the scroll arrow around).
  useLayoutEffect(() => {
    const measure = () => {
      if (area !== 'All' || !wallRef.current) return;
      setMinH(0);
      requestAnimationFrame(() => wallRef.current && setMinH(wallRef.current.offsetHeight));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [area]);

  return (
    <section id="certified" className="certified">
      <div className="wrap">
        <Slate scene="04" title="Certified" meta={`${CERTIFICATES.length} certificates`} />
        <Heading text="Certified" />

        <div className="certified__filters" role="group" aria-label="Filter certificates">
          {AREAS.map((a) => (
            <button
              key={a}
              className={`tag ${a === area ? 'tag--ink' : 'tag--ghost'} certified__filter`}
              aria-pressed={a === area}
              onClick={() => setArea(a)}
            >
              {a}
              <span className="certified__n">
                {a === 'All' ? CERTIFICATES.length : CERTIFICATES.filter((c) => c.area === a).length}
              </span>
            </button>
          ))}
        </div>

        <div className="wall-box" style={{ minHeight: area === 'All' ? undefined : minH }}>
          <ul className="wall" key={area} ref={wallRef}>
            {shown.map((c, i) => (
              <li key={c.name} style={{ '--i': i }}>
                <button className="cert" onClick={() => setOpen(i)} aria-label={`View certificate: ${c.name}, ${c.issuer}`}>
                  <span className="cert__issuer">{c.issuer}</span>
                  <span className="cert__name">{c.name}</span>
                  <span className="cert__meta mono">
                    <span>{c.area}</span>
                    <span className="cert__view">View ↗</span>
                    <span>{c.date}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {open !== null && <Viewer list={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Viewer({ list, index, onIndex, onClose }) {
  const c = list[index];
  const { lock } = useSmoothScroll();
  const closeRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const close = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 220);
  }, [onClose]);
  const step = useCallback(
    (d) => {
      setLoaded(false);
      onIndex((index + d + list.length) % list.length);
    },
    [index, list.length, onIndex]
  );

  useEffect(() => {
    const opener = document.activeElement;
    lock(true);
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      lock(false);
      opener?.focus?.({ preventScroll: true });
    };
  }, [lock]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close, step]);

  return createPortal(
    <div
      className={`viewer ${closing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${c.name}, ${c.issuer}`}
      data-lenis-prevent
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="viewer__frame">
        <span className="cross cross--tl" aria-hidden="true" />
        <span className="cross cross--tr" aria-hidden="true" />
        <span className="cross cross--bl" aria-hidden="true" />
        <span className="cross cross--br" aria-hidden="true" />

        <header className="viewer__bar mono">
          <span>
            {String(index + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}
          </span>
          <button ref={closeRef} className="tag tag--btn viewer__close" onClick={close} aria-label="Close">
            Close <span className="tag__chip">✕</span>
          </button>
        </header>

        <div className={`viewer__stage ${loaded ? 'is-loaded' : ''}`}>
          <img key={c.image} src={c.image} alt={`Certificate: ${c.name}, issued by ${c.issuer}`} onLoad={() => setLoaded(true)} />
        </div>

        <footer className="viewer__caption">
          <div>
            <p className="viewer__issuer">{c.issuer}</p>
            <p className="viewer__name">{c.name}</p>
          </div>
          <p className="mono viewer__date">{c.date}</p>
        </footer>

        {list.length > 1 && (
          <>
            <button className="viewer__nav viewer__nav--prev" onClick={() => step(-1)} aria-label="Previous certificate">
              ←
            </button>
            <button className="viewer__nav viewer__nav--next" onClick={() => step(1)} aria-label="Next certificate">
              →
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
