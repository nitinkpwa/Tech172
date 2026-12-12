'use client';
import { useEffect, useRef } from 'react';

type Star = { x: number; y: number; r: number; a: number; tw: number; phase: number; blue: boolean };

export default function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stars: Star[] = [];
    let frame = 0;
    let alive = true;
    let width = 0;
    let height = 0;

    const build = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 768 ? 680 : 1500;
      stars = Array.from({ length: count }, () => {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const bright = Math.random() < 0.045;
        const central = Math.abs(x / width - 0.5) < 0.24 && Math.abs(y / height - 0.4) < 0.22;
        let alpha = bright ? 0.42 + Math.random() * 0.28 : 0.08 + Math.random() * 0.22;
        if (central) alpha *= 0.4;
        return {
          x,
          y,
          r: bright ? 0.85 + Math.random() * 0.25 : Math.random() < 0.82 ? 0.35 : 0.55,
          a: alpha,
          tw: !bright && Math.random() < 0.035 ? 1 : 0,
          phase: Math.random() * Math.PI * 2,
          blue: Math.random() < 0.07,
        };
      });
    };

    const paint = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const alpha = star.tw && !reduce.matches ? star.a * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.00035 + star.phase))) : star.a;
        ctx.fillStyle = star.blue ? `rgba(176, 188, 214, ${alpha})` : `rgba(245, 243, 239, ${alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      if (!alive) return;
      paint(time);
      if (!reduce.matches) frame = requestAnimationFrame(loop);
    };

    build();
    frame = requestAnimationFrame(loop);
    const onResize = () => {
      build();
      if (reduce.matches) paint(0);
    };
    window.addEventListener('resize', onResize);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return <canvas ref={ref} className="cosmos-stars" aria-hidden="true" />;
}
