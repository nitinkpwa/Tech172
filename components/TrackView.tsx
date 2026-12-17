'use client';
import { useEffect, useRef } from 'react';
import { trackViewContent } from '@/lib/track';
export default function TrackView({ name, category }: { name: string; category: string }) {
  const done = useRef(false);
  useEffect(() => { if (!done.current) { done.current = true; trackViewContent(name, category); } }, [name, category]);
  return null;
}
