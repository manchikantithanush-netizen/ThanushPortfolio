import { setMusic, useMusic, useSound } from '../sound';

/** Shown only while sound is on: lets visitors keep effects but mute music. */
export default function MusicToggle() {
  const sound = useSound();
  const on = useMusic();
  if (!sound) return null;
  return (
    <button
      className={`tag sound-toggle music-toggle ${on ? 'is-on' : ''}`}
      onClick={() => setMusic(!on)}
      aria-pressed={on}
      data-sfx="none"
      aria-label={on ? 'Turn music off' : 'Turn music on'}
    >
      <span aria-hidden="true">♫</span>
      <span className="sound-toggle__text">Music {on ? 'on' : 'off'}</span>
    </button>
  );
}
