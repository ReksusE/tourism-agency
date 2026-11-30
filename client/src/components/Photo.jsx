import { useState } from 'react';

const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='900' height='600' viewBox='0 0 900 600'><rect width='900' height='600' fill='#dbe7ee'/><text x='450' y='330' font-size='120' text-anchor='middle'>🏝️</text></svg>"
  );

export default function Photo({ src, alt = '', className = '' }) {
  const [broken, setBroken] = useState(false);
  return (
    <img
      className={`photo ${className}`}
      src={!src || broken ? PLACEHOLDER : src}
      alt={alt}
      loading="lazy"
      onError={() => setBroken(true)}
    />
  );
}
