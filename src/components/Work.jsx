import { useState } from 'react';
import Media from './Media';
import Reveal from './Reveal';
import Heading from './Heading';
import Scramble from './Scramble';
import Upcoming from './Upcoming';
import Slate from './Slate';
import { FEATURED, PROJECTS, HEADING_MEDIA } from '../content';

const live = (links) => links.filter((l) => l.href && l.href !== '#');

function Featured() {
  const f = FEATURED;
  const links = live(f.links);
  const [lead, ...rest] = f.media;

  return (
    <Reveal as="article" variant="clip" className="feature frame">
      <span className="cross cross--tl" aria-hidden="true" />
      <span className="cross cross--tr" aria-hidden="true" />
      <span className="cross cross--bl" aria-hidden="true" />
      <span className="cross cross--br" aria-hidden="true" />
      <header className="feature__head">
        <Scramble as="h3" className="feature__title" text={f.title} duration={1100} />
        <p className="feature__kind">
          <span className="tag tag--ink">{f.kind}</span>
          <span className="tag tag--gold">{f.status}</span>
        </p>
      </header>

      <div className="feature__grid">
        <div className="feature__text">
          <Reveal as="p" className="feature__summary" delay={0.25}>
            {f.summary}
          </Reveal>

          <dl className="feature__list">
            {f.features.map(([name, desc], i) => (
              <Reveal key={name} delay={0.35 + i * 0.08}>
                <dt>{name}</dt>
                <dd>{desc}</dd>
              </Reveal>
            ))}
          </dl>

          <p className="stack mono">{f.stack.join(' · ')}</p>

          {links.length > 0 && (
            <p className="feature__links">
              {links.map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
                  {l.label} ↗
                </a>
              ))}
            </p>
          )}
        </div>

        <div className="feature__media">
          <Reveal variant="scene" delay={0.3}>
            <Media item={lead} className="media--tall" />
          </Reveal>
          <div className="feature__media-row">
            {rest.map((m, i) => (
              <Reveal key={i} variant="scene" delay={0.45 + i * 0.1}>
                <Media item={m} className="media--square" />
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </Reveal>
  );
}

function Row({ p, i, open, onToggle }) {
  return (
    <li className={`row ${open ? 'is-open' : ''}`} style={{ '--i': i }}>
      <button className="row__head" onClick={onToggle} aria-expanded={open} data-sfx={open ? 'close' : 'open'}>
        <span className="row__title">{p.title}</span>
        <span className="row__kind tag">{p.kind}</span>
        <span className="row__year mono">{p.year}</span>
        <span className="row__icon" aria-hidden="true">
          {open ? '−' : '+'}
        </span>
      </button>
      <div className="row__body">
        <div className="row__body-inner">
          <div>
            <p className="row__summary">{p.summary}</p>
            <p className="stack mono">{p.stack.join(' · ')}</p>
            {p.links?.some((l) => l.href !== '#') && (
              <p className="feature__links row__links">
                {p.links
                  .filter((l) => l.href !== '#')
                  .map((l) => (
                    <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
                      {l.label} ↗
                    </a>
                  ))}
              </p>
            )}
          </div>
          {p.media && <Media item={p.media} className="media--wide" />}
        </div>
      </div>
    </li>
  );
}

export default function Work() {
  const [open, setOpen] = useState(null);

  return (
    <section id="work" className="work">
      <div className="wrap">
        <Slate scene="02" title="Work" meta={`${PROJECTS.length + 2} projects`} />
        <Heading text="Work" className="big-head--inline">
          <Media item={HEADING_MEDIA.work} className="media--pill" />
          <sup className="big-head__count">({PROJECTS.length + 2})</sup>
        </Heading>
        <Featured />
        <Upcoming />

        <h3 className="work__more">
          <span className="tag tag--ink">Other things I've made</span>
        </h3>
        <Reveal as="ul" className="rows">
          {PROJECTS.map((p, i) => (
            <Row key={p.title} p={p} i={i} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}
