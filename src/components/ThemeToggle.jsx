import { setTheme, useTheme } from '../theme';

/** Sun / moon switch in the nav. */
export default function ThemeToggle() {
  const theme = useTheme();
  const light = theme === 'light';
  return (
    <button
      className="tag theme-toggle"
      onClick={() => setTheme(light ? 'dark' : 'light')}
      aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
      title={light ? 'Dark mode' : 'Light mode'}
    >
      <span className="theme-toggle__icon" aria-hidden="true">
        {light ? '☾' : '☀'}
      </span>
      <span className="sound-toggle__text">{light ? 'Dark' : 'Light'}</span>
    </button>
  );
}
