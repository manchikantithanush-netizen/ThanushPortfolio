import { useRef } from 'react';
import { useInView } from 'framer-motion';

/**
 * Only mounts its children while the wrapper is near the viewport. Used to
 * keep the canvas/WebGL-style backgrounds from burning CPU (and harming
 * scroll smoothness) when they're scrolled off-screen.
 */
export default function InViewGate({ children, margin = '300px', className, style }) {
  const ref = useRef(null);
  const inView = useInView(ref, { margin });

  return (
    <div ref={ref} className={className} style={style}>
      {inView ? children : null}
    </div>
  );
}
