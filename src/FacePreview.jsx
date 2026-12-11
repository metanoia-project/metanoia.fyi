import { useEffect, useRef } from 'react';
import { paint } from './avatar.js';

export default function FacePreview({ traits, className = 'avatar-canvas' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && traits) paint(ref.current, traits).catch(() => {});
  }, [traits]);
  return <canvas ref={ref} className={className} width="512" height="512" />;
}
