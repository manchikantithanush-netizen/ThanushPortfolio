import { useSmoothScroll } from '../context/SmoothScroll';
import { useActiveSection } from '../hooks/useActiveSection';
import SoundToggle from './SoundToggle';
import MusicToggle from './MusicToggle';
import ThemeToggle from './ThemeToggle';

const LINKS = [
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export default function Nav() {
  const { scrollTo } = useSmoothScroll();
  const active = useActiveSection(['top', 'work', 'about', 'contact']);

  return (
    <header className="nav">
      <div className="nav__left">
        <button className="tag nav__brand" onClick={() => scrollTo(0)} aria-label="Back to top">
          TM
        </button>
        <button
          className="tag nav__replay"
          onClick={() => window.dispatchEvent(new Event('replay-intro'))}
          aria-label="Replay intro animation"
        >
          ↻<span className="nav__replay-text"> Replay intro</span>
        </button>
        <ThemeToggle />
        <SoundToggle />
        <MusicToggle />
      </div>
      <nav className="nav__links" aria-label="Primary">
        {LINKS.map((l) => (
          <button
            key={l.id}
            className={`tag ${active === l.id ? 'is-active' : ''}`}
            onClick={() => scrollTo(`#${l.id}`)}
          >
            {l.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
