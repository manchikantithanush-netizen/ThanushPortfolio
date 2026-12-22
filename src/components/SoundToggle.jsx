import { setSound, useSound } from '../sound';

export default function SoundToggle({ className = '' }) {
  const on = useSound();
  return (
    <button
      className={`tag sound-toggle ${on ? 'is-on' : ''} ${className}`}
      onClick={() => setSound(!on)}
      aria-pressed={on}
      aria-label={on ? 'Turn sound off' : 'Turn sound on'}
      data-sfx="none"
    >
      <span className="eq" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="sound-toggle__text">Sound {on ? 'on' : 'off'}</span>
    </button>
  );
}
