import { useState } from 'react';
import Heading from './Heading';
import Slate from './Slate';
import { CERTIFICATES } from '../content';

const AREAS = ['All', ...Array.from(new Set(CERTIFICATES.map((c) => c.area)))];

/** The certificate wall, with filters by area. */
export default function Credentials() {
  const [area, setArea] = useState('All');
  const shown = area === 'All' ? CERTIFICATES : CERTIFICATES.filter((c) => c.area === area);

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

        <ul className="wall" key={area}>
          {shown.map((c, i) => (
            <li key={c.name} className="cert" style={{ '--i': i }}>
              <p className="cert__issuer">{c.issuer}</p>
              <p className="cert__name">{c.name}</p>
              <p className="cert__meta mono">
                <span>{c.area}</span>
                <span>{c.year}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
