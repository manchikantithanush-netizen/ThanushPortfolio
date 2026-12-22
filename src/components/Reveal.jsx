import { useEffect, useRef, useState } from 'react';

/**
 * Adds `is-in` once the element enters the viewport; the CSS for each
 * variant does the animation.
 *   up    - rise and fade
 *   clip  - opens from a thin horizontal slit, like a shutter
 *   scene - letterbox bars part, for media
 */
export default function Reveal({ as: Tag = 'div', variant = 'up', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`rv rv--${variant} ${inView ? 'is-in' : ''} ${className}`}
      style={{ '--rv-delay': `${delay}s` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
