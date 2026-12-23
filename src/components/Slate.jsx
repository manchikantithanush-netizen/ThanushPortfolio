import Reveal from './Reveal';

/**
 * A film slate that opens each section: SCENE 03 · JOURNEY · meta.
 * The clapper stripe snaps shut when it scrolls into view.
 */
export default function Slate({ scene, title, meta }) {
  return (
    <Reveal className="slate mono" aria-hidden="true">
      <span className="slate__clap">
        <i />
      </span>
      <span className="slate__scene">Scene {scene}</span>
      <span className="slate__title">{title}</span>
      <span className="slate__rule" />
      {meta && <span className="slate__meta">{meta}</span>}
    </Reveal>
  );
}
