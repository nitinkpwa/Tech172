'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Creature, { type Pose } from './companion/Creature';
import { pathBlocked, viewportBounds } from './companion/avoid';
import { BRAND } from '@/lib/brand';
import { WA_TEKO_HREF } from '@/lib/data';
import { contextLine, nextLine } from './companion/dialogue';

type Note = { id: number; line: string; typed: string };

export default function SpaceCompanion() {
  const pathname = usePathname();
  const mover = useRef<HTMLDivElement>(null);
  const hit = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 24, y: 0 });
  const flags = useRef({ reduced: false, talking: false, paused: false });
  const lastLine = useRef<string | null>(null);
  const noteRef = useRef(false);
  const hideTimer = useRef(0);
  const typeTimer = useRef(0);
  const speakTimer = useRef(0);
  const poseTimer = useRef(0);

  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [pose, setPose] = useState<Pose>('float');
  const [facing, setFacing] = useState(1);
  const [note, setNote] = useState<Note | null>(null);
  const [mobile, setMobile] = useState(false);

  useEffect(() => { flags.current.reduced = reduced; }, [reduced]);
  useEffect(() => { flags.current.talking = Boolean(note); noteRef.current = Boolean(note); }, [note]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = window.matchMedia('(max-width: 767px)');
    const apply = () => { setReduced(reduce.matches); setMobile(coarse.matches); };
    apply();
    reduce.addEventListener('change', apply);
    coarse.addEventListener('change', apply);
    setHidden(sessionStorage.getItem('tech172-companion') === 'hidden');
    return () => {
      reduce.removeEventListener('change', apply);
      coarse.removeEventListener('change', apply);
    };
  }, []);

  function speak(line: string, hold = 5000) {
    window.clearTimeout(hideTimer.current);
    window.clearTimeout(typeTimer.current);
    lastLine.current = line;
    const id = Date.now();
    setNote({ id, line, typed: reduced ? line : '' });
    setPose('talk');
    if (!reduced) {
      let i = 0;
      const step = () => {
        i += 1;
        setNote(current => current?.id === id ? { ...current, typed: line.slice(0, i) } : current);
        if (i < line.length) typeTimer.current = window.setTimeout(step, 18);
        else setPose(current => current === 'talk' ? 'float' : current);
      };
      typeTimer.current = window.setTimeout(step, 40);
    } else {
      setPose('float');
    }
    hideTimer.current = window.setTimeout(() => setNote(current => current?.id === id ? null : current), hold);
  }

  useEffect(() => {
    const line = contextLine(pathname);
    if (!line || hidden) return;
    setNote(null);
    const t = window.setTimeout(() => speak(line, 4800), 1600);
    return () => window.clearTimeout(t);
  }, [pathname, hidden]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hidden) return;
    const busy = () => {
      const active = document.activeElement;
      return active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement || flags.current.paused;
    };
    const schedule = () => {
      const wait = mobile ? 14000 + Math.random() * 6000 : 8000 + Math.random() * 7000;
      speakTimer.current = window.setTimeout(() => {
        if (!busy() && !flags.current.talking) {
          const hold = 4000 + Math.random() * 2000;
          speak(nextLine(lastLine.current), hold);
        }
        schedule();
      }, wait);
    };
    speakTimer.current = window.setTimeout(() => {
      if (!busy() && !flags.current.talking) speak(nextLine(lastLine.current), 5000);
      schedule();
    }, mobile ? 14000 : 8000);
    return () => {
      window.clearTimeout(speakTimer.current);
      window.clearTimeout(hideTimer.current);
      window.clearTimeout(typeTimer.current);
    };
  }, [hidden, mobile, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hidden || reduced) return;
    const cycle = () => {
      const roll = Math.random();
      const next: Pose = roll < 0.28 ? 'look' : roll < 0.5 ? 'wave' : roll < 0.72 ? 'kick' : 'curious';
      setPose(current => current === 'talk' ? current : next);
      poseTimer.current = window.setTimeout(() => {
        setPose(current => current === 'talk' ? current : 'float');
        poseTimer.current = window.setTimeout(cycle, 2200 + Math.random() * 2600);
      }, 1400);
    };
    poseTimer.current = window.setTimeout(cycle, 2400);
    return () => window.clearTimeout(poseTimer.current);
  }, [hidden, reduced]);

  useEffect(() => {
    const node = mover.current;
    const body = hit.current;
    if (!node || !body || hidden) return;
    let frame = 0;
    let last = performance.now();
    let placed = false;
    let face = 1;
    let goal = { x: 0, y: 0 };
    let pauseUntil = 0;
    let lastClear = 0;
    const tick = (now: number) => {
      const dt = Math.min(34, now - last);
      last = now;
      const size = companionSize(node, body, Boolean(noteRef.current));
      const bounds = roamBounds(size);
      if (!placed) {
        pos.current.x = bounds.maxX - 8;
        pos.current.y = bounds.minY + (bounds.maxY - bounds.minY) * 0.42;
        const start = nearestClear(pos.current, size, bounds) || pos.current;
        pos.current.x = start.x;
        pos.current.y = start.y;
        goal = pickGoal(bounds, pos.current, size);
        placed = true;
        setReady(true);
      }
      pos.current.x = clamp(pos.current.x, bounds.minX, bounds.maxX);
      pos.current.y = clamp(pos.current.y, bounds.minY, bounds.maxY);
      if ((blockedAt(pos.current, size) || liveBlocked(node)) && now - lastClear > 180) {
        lastClear = now;
        const clear = nearestClear(pos.current, size, bounds);
        if (clear) { pos.current.x = clear.x; pos.current.y = clear.y; goal = clear; }
      }

      const isMobile = window.innerWidth < 768;
      if (!flags.current.reduced && now > pauseUntil) {
        const dx = goal.x - pos.current.x;
        const dy = goal.y - pos.current.y;
        if (Math.hypot(dx, dy) < 10) {
          pauseUntil = now + (isMobile ? 1600 : 900) + Math.random() * (isMobile ? 2200 : 1400);
          goal = pickGoal(bounds, pos.current, size);
        } else {
          const speed = isMobile ? 0.00105 : 0.0018;
          const nx = pos.current.x + dx * Math.min(1, speed * dt * 18);
          const ny = pos.current.y + dy * Math.min(1, (speed * 0.9) * dt * 18);
          if (!blockedAt({ x: nx, y: ny }, size)) {
            pos.current.x = nx;
            pos.current.y = ny;
          } else {
            goal = pickGoal(bounds, pos.current, size);
          }
          const nextFace = dx >= 0 ? 1 : -1;
          if (Math.abs(dx) > 4 && nextFace !== face) { face = nextFace; setFacing(nextFace); }
        }
      }

      const drift = flags.current.reduced ? 0 : Math.sin(now / (isMobile ? 1400 : 900)) * (isMobile ? 2.5 : 5);
      const tilt = flags.current.reduced ? 0 : Math.sin(now / (isMobile ? 2000 : 1400)) * (isMobile ? 1.4 : 3.2);
      node.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y + drift}px, 0) rotate(${tilt}deg)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [hidden, pathname]);

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => { sessionStorage.removeItem('tech172-companion'); setHidden(false); }}
        className="fixed bottom-24 left-4 z-40 border border-white/15 bg-ink/80 px-3 py-2 text-[0.68rem] uppercase tracking-[0.16em] text-paper backdrop-blur-md hover:border-white/40"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        TEKO
      </button>
    );
  }

  const bubble = note ? (
    <div className={`teko-bubble pointer-events-auto ${mobile ? 'teko-bubble-mobile' : ''}`}>
      <p className="teko-bubble-text" aria-live="polite">{note.typed}<span className="teko-caret" aria-hidden="true" /></p>
      <button type="button" className="teko-bubble-close" aria-label="Dismiss TEKO message" onClick={() => setNote(null)}>×</button>
    </div>
  ) : null;

  return (
    <div data-space-companion>
      {mobile ? bubble : null}
      <div ref={mover} className={`pointer-events-none fixed left-0 top-0 z-40 ${ready ? '' : 'invisible'}`}>
        {mobile ? null : bubble}
        <div
          ref={hit}
          className="pointer-events-auto relative w-fit select-none"
          onMouseEnter={() => { if (!note) { setPose('wave'); } }}
          onMouseLeave={() => { if (!note) setPose('float'); }}
        >
          <a
            href={WA_TEKO_HREF}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat with ${BRAND} on WhatsApp with TEKO`}
            className={`teko-hit block cursor-pointer bg-transparent ${facing < 0 ? '-scale-x-100' : ''}`}
          >
            <Creature pose={reduced ? 'idle' : pose} />
          </a>
          <button
            type="button"
            onClick={() => { sessionStorage.setItem('tech172-companion', 'hidden'); setHidden(true); setNote(null); }}
            aria-label="Hide TEKO"
            className="teko-hide"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

type Size = { w: number; h: number; ox: number; oy: number };
type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

function companionSize(mover: HTMLElement, body: HTMLElement, talking: boolean): Size {
  const w = body.offsetWidth || 88;
  const h = body.offsetHeight || 124;
  const bubble = talking ? mover.querySelector<HTMLElement>('.teko-bubble') : null;
  const bubbleW = bubble?.offsetWidth || 0;
  const bubbleH = bubble ? bubble.offsetHeight + 8 : 0;
  return {
    w: Math.max(w, bubbleW),
    h: h + bubbleH,
    ox: Math.max(0, bubbleW - w),
    oy: bubbleH,
  };
}

function blockedAt(pos: { x: number; y: number }, size: Size) {
  return pathBlocked({ x: pos.x - size.ox, y: pos.y - size.oy, w: size.w, h: size.h });
}

function liveBlocked(mover: HTMLElement) {
  const parts = [
    mover.querySelector<HTMLElement>('.teko-hit'),
    mover.querySelector<HTMLElement>('.teko-bubble'),
  ];
  return parts.some(part => {
    if (!part) return false;
    const box = part.getBoundingClientRect();
    return pathBlocked({ x: box.x, y: box.y, w: box.width, h: box.height });
  });
}

function roamBounds(size: Size): Bounds {
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  const bodyW = size.w - size.ox;
  const bodyH = size.h - size.oy;
  const mobile = viewW < 768;
  const hero = document.querySelector<HTMLElement>('[data-companion="home"]');
  const heroBox = hero?.getBoundingClientRect();
  const heroVisible = Boolean(heroBox && heroBox.bottom > 160 && heroBox.top < viewH * 0.72);
  if (heroVisible && heroBox) {
    const minX = Math.max(12 + size.ox, viewW * (mobile ? 0.58 : 0.52));
    const maxX = Math.max(minX, viewW - bodyW - (mobile ? 12 : 18));
    const minY = Math.max((mobile ? 96 : 88) + size.oy, heroBox.top + (mobile ? 72 : 92) + size.oy);
    const maxY = Math.min(viewH - bodyH - (mobile ? 112 : 96), heroBox.bottom - bodyH - 28);
    return { minX, maxX, minY, maxY: Math.max(minY, maxY) };
  }
  return viewportBounds(bodyW, bodyH, size.ox, size.oy);
}

function pickGoal(bounds: Bounds, from: { x: number; y: number }, size: Size) {
  for (let i = 0; i < 16; i += 1) {
    const x = bounds.minX + Math.random() * Math.max(8, bounds.maxX - bounds.minX);
    const y = bounds.minY + Math.random() * Math.max(8, bounds.maxY - bounds.minY);
    if (Math.hypot(x - from.x, y - from.y) > 48 && !blockedAt({ x, y }, size)) return { x, y };
  }
  return nearestClear(from, size, bounds) || from;
}

function nearestClear(from: { x: number; y: number }, size: Size, bounds: Bounds) {
  if (!blockedAt(from, size)) return from;
  const search = [bounds, viewportBounds(size.w - size.ox, size.h - size.oy, size.ox, size.oy)];
  for (const area of search) {
    let best: { x: number; y: number; score: number } | undefined;
    for (let y = area.maxY; y >= area.minY; y -= 16) {
      for (let x = area.minX; x <= area.maxX; x += 16) {
        if (blockedAt({ x, y }, size)) continue;
        const score = (x - from.x) ** 2 + (y - from.y) ** 2;
        if (!best || score < best.score) best = { x, y, score };
      }
    }
    if (best) return { x: best.x, y: best.y };
  }
  return null;
}
