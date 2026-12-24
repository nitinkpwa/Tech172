'use client';
import { useEffect, useRef } from 'react';
import { getConsent, trackViewContent } from '@/lib/track';
export default function TrackView({ name, category }: { name: string; category: string }) {
  const done = useRef(false);
  useEffect(() => {
    const fire = () => {
      if (done.current || getConsent() !== 'granted') return;
      done.current = true;
      trackViewContent(name, category);
    };
    fire();
    window.addEventListener('tech172-consent', fire);
    return () => window.removeEventListener('tech172-consent', fire);
  }, [name, category]);
  return null;
}
