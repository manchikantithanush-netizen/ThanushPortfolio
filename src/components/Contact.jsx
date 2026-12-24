import { useState } from 'react';
import GlyphField from './GlyphField';
import Slate from './Slate';
import Heading from './Heading';
import Reveal from './Reveal';
import InViewGate from './InViewGate';
import ErrorBoundary from './ErrorBoundary';
import { useSmoothScroll } from '../context/SmoothScroll';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useTier, IS_PHONE } from '../device';
import { useTheme } from '../theme';
import { EMAIL, SOCIALS } from '../content';

export default function Contact() {
  const prefersReduced = usePrefersReducedMotion();
  const lite = useTier() === 'lite';
  const theme = useTheme();
  const reduced = prefersReduced || lite;
  const { scrollTo } = useSmoothScroll();
  const [copied, setCopied] = useState(false);
  const socials = SOCIALS.filter((s) => s.href && s.href !== '#');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked; the mailto link still works */
    }
  };

  return (
    <section id="contact" className="contact">
      <div className="contact__bg" aria-hidden="true">
        {!reduced && (
          <ErrorBoundary>
            <InViewGate className="contact__glitch" margin="200px">
              <GlyphField
                key={theme}
                colors={theme === 'light' ? ['#ddd5c4', '#2f2fd4', '#8a590c', '#15141d'] : ['#1b1a2c', '#4a4aff', '#e9c98f', '#f3eee3']}
                weights={[0.74, 0.16, 0.08, 0.02]}
                bg={theme === 'light' ? '#f1ece1' : '#05050b'} fps={IS_PHONE ? 12 : 24} rate={IS_PHONE ? 0.005 : 0.01} />
            </InViewGate>
          </ErrorBoundary>
        )}
        <div className="contact__shade" />
      </div>

      <div className="wrap contact__inner">
        <Slate scene="05" title="Contact" meta="say hi" />
        <Heading text="Contact" className="contact__head" />
        <Reveal as="p" className="contact__lead">
          <span className="tag">Email is the quickest way to reach me</span>
        </Reveal>

        <Reveal variant="clip" delay={0.1}>
          <a className="contact__email" href={`mailto:${EMAIL}`}>
            {EMAIL.split('@')[0]}@<wbr />
            {EMAIL.split('@')[1]}
          </a>
        </Reveal>
        <Reveal className="contact__actions" delay={0.2}>
          <button className="tag tag--btn" onClick={copy} data-sfx="copy">
            {copied ? 'copied ✓' : 'copy address'}
          </button>
          {socials.map((s) => (
            <a className="tag tag--btn" key={s.label} href={s.href} target="_blank" rel="noreferrer">
              {s.label} ↗
            </a>
          ))}
        </Reveal>

        <footer className="foot mono">
          <span>© 2026 Thanush Manchikanti</span>
          <span className="foot__links">
            <button onClick={() => window.dispatchEvent(new Event('replay-intro'))}>replay intro</button>
            <button onClick={() => scrollTo(0)}>back to top ↑</button>
          </span>
        </footer>
      </div>
    </section>
  );
}
