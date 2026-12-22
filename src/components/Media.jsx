/**
 * Shows an image or a looping muted video. With no `src`, it renders a
 * labelled placeholder so the layout holds until real media is added.
 */
export default function Media({ item, className = '' }) {
  if (!item) return null;
  const { src, type = 'image', alt = '', label = 'Media' } = item;

  if (!src) {
    return (
      <div className={`media media--empty ${className}`} role="img" aria-label={label}>
        <span className="media__label">{label}</span>
      </div>
    );
  }

  return (
    <div className={`media ${className}`}>
      {type === 'video' ? (
        <video src={src} autoPlay muted loop playsInline aria-label={alt} />
      ) : (
        <img src={src} alt={alt} loading="lazy" />
      )}
    </div>
  );
}
