import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Scramble from './Scramble';
import { useTier, IS_PHONE } from '../device';

/**
 * Big section heading. While it scrolls into view the letters widen from
 * condensed to extended and come into focus; the word itself decodes from
 * glyphs. `children` render after the word (e.g. an inline media pill).
 */
export default function Heading({ text, className = '', children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.35'] });
  const stretch = useTransform(scrollYProgress, [0, 1], [62, 125]);
  const fontStretch = useTransform(stretch, (v) => `${v}%`);
  const blur = useTransform(scrollYProgress, [0, 0.7], [10, 0]);
  const filter = useTransform(blur, (v) => (v < 0.2 ? 'none' : `blur(${v}px)`));
  const opacity = useTransform(scrollYProgress, [0, 0.6], [0.15, 1]);
  // Phones get a plain heading: the width/blur morph is heavy on scroll there.
  const lite = useTier() === 'lite' || IS_PHONE;

  return (
    <motion.h2 ref={ref} className={`big-head ${className}`} style={lite ? undefined : { fontStretch, filter, opacity }}>
      <Scramble text={text} />
      {children}
    </motion.h2>
  );
}
