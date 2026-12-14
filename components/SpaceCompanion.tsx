'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { wa } from '@/lib/data';
import Creature, { type Pose } from './companion/Creature';
import { pathBlocked } from './companion/avoid';
import { matchTopic, topicFromElement, type Topic } from './companion/topics';

const HOME = matchTopic('we build') as Topic;

export default function SpaceCompanion() {
  const pathname = usePathname();
  const mover = useRef<HTMLDivElement>(null);
  const hit = useRef<HTMLDivElement>(null);
  const float = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 24, y: 0, dir: 1 });
  const pointer = useRef({ x: -9999, y: -9999, px: -9999, py: -9999 });
  const drag = useRef<{ id: number; x: number; y: number; ox: number; oy: number; moved: boolean; touch: boolean; scroll: boolean } | null>(null);
  const flags = useRef({ reduced: false, bubble: false, poseLock: null as Pose | null });
  const topicRef = useRef<Topic>(HOME);
  const hideTimer = useRef(0);
  const pressing = useRef(false);
  const relief = useRef<{ x: number; y: number } | null>(null);

  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [pose, setPose] = useState<Pose>('idle');
  const [facing, setFacing] = useState(1);
  const [note, setNote] = useState<{ id: string; line: string; prefill: string } | null>(null);

  useEffect(() => { flags.current.reduced = reduced; }, [reduced]);
  useEffect(() => { flags.current.bubble = Boolean(note); }, [note]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduced(reduce.matches);
    apply();
    reduce.addEventListener('change', apply);
    setHidden(sessionStorage.getItem('tech172-companion') === 'hidden');
    return () => reduce.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    const touchUi = window.matchMedia('(hover: none), (pointer: coarse)');
    const seen = new WeakSet<Element>();
    const visible = new Set<Element>();
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.2) visible.add(entry.target);
        else visible.delete(entry.target);
      });
    }, { threshold: [0.2, 0.45, 0.7], rootMargin: '-12% 0px -16% 0px' });
    const scan = () => {
      document.querySelectorAll('h1, h2, h3, h4, [data-service], .kicker').forEach(node => {
        if (seen.has(node) || node.closest('header, nav, footer, [data-space-companion]')) return;
        seen.add(node);
        io.observe(node);
      });
    };
    const focused = () => {
      if (!touchUi.matches && pointer.current.x > -100) {
        const el = document.elementFromPoint(pointer.current.x, pointer.current.y);
        const hovered = el ? topicFromElement(el) : null;
        if (hovered) return hovered;
      }
      const mid = window.innerHeight * 0.5;
      let bestScore = Infinity;
      let bestTopic: Topic | null = null;
      const pool = visible.size ? visible : document.querySelectorAll('h1, h2, h3, h4, [data-service], .kicker');
      pool.forEach(node => {
        if (!node.isConnected || node.closest('header, nav, footer, [data-space-companion]')) { visible.delete(node); return; }
        const box = node.getBoundingClientRect();
        if (box.width < 8 || box.height < 8 || box.bottom < 72 || box.top > window.innerHeight - 24) return;
        const center = (box.top + box.bottom) / 2;
        const specific = node.hasAttribute('data-service') || node.tagName === 'H3' ? 70 : node.tagName === 'H2' ? 28 : 0;
        const topic = topicFromElement(node);
        if (!topic) return;
        const score = Math.abs(center - mid) - specific;
        if (score < bestScore) { bestScore = score; bestTopic = topic; }
      });
      return bestTopic;
    };

    let pending = 0;
    let currentId = '';
    let arrivedAt = 0;
    let nudged = false;
    const reveal = (topic: Topic, line: string) => {
      setNote({ id: topic.id, line, prefill: topic.prefill });
      window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => setNote(shown => shown?.id === topic.id ? null : shown), 4400);
    };
    const tick = window.setInterval(() => {
      scan();
      const active = document.activeElement;
      const typing = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement;
      if (typing || pressing.current || drag.current) return;
      const topic = focused();
      if (!topic) return;
      topicRef.current = topic;
      const now = Date.now();
      if (topic.id !== currentId) {
        currentId = topic.id;
        arrivedAt = now;
        nudged = false;
        window.clearTimeout(pending);
        pending = window.setTimeout(() => {
          if (currentId !== topic.id || pressing.current || drag.current) return;
          reveal(topic, topic.line);
        }, 700);
        return;
      }
      if (!nudged && !flags.current.bubble && now - arrivedAt > 17000 && topic.aside !== topic.line) {
        nudged = true;
        reveal(topic, topic.aside);
      }
    }, 420);
    scan();
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(pending);
      io.disconnect();
    };
  }, [pathname]);

  useEffect(() => {
    const down = (event: PointerEvent) => {
      const el = event.target as HTMLElement | null;
      pressing.current = !el?.closest('[data-space-companion]');
    };
    const up = () => { pressing.current = false; };
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
    };
  }, []);

  useEffect(() => {
    const node = mover.current;
    const body = hit.current;
    if (!node || !body || hidden) return;
    let frame = 0;
    let request = 0;
    let last = performance.now();
    let announced = false;
    let poseNow: Pose = 'idle';
    let face = 1;
    let placed = false;
    let wasClose = false;
    let resumeAt = 0;
    let surpriseUntil = 0;
    let gestureUntil = 0;
    let gestured = false;
    let vx = 0;
    let vy = 0;
    let goal = { x: 80, y: 0, zone: 0 };
    let pauseUntil = 0;
    let pausePose: Pose = 'idle';
    const publish = (next: Pose, direction: number) => {
      if (next !== poseNow) { poseNow = next; setPose(next); }
      if (direction !== face) { face = direction; setFacing(direction); }
    };
    const placeFloat = () => {
      const card = float.current;
      if (!card) return;
      const width = card.offsetWidth;
      const view = window.innerWidth;
      let left = 0;
      if (pos.current.x + width > view - 88) left = view - 88 - width - pos.current.x;
      if (pos.current.x + left < 12) left = 12 - pos.current.x;
      card.style.left = `${left}px`;
    };
    const tick = (now: number) => {
      const dt = Math.min(34, now - last);
      last = now;
      const size = { w: body.offsetWidth || 90, h: body.offsetHeight || 120 };
      const viewH = window.innerHeight;
      const viewW = window.innerWidth;
      const maxY = Math.min(viewH - size.h - 12, viewH - 84 - size.h);
      const minY = 76;
      const canOccupy = (x: number, y: number) => x >= 8 && y >= minY && x <= viewW - size.w - 8 && y <= maxY && !pathBlocked({ x, y, w: size.w, h: size.h });
      if (!placed) {
        const spot = placeStart(size.w, size.h, minY, maxY);
        pos.current.x = spot?.x ?? 24;
        pos.current.y = spot?.y ?? maxY;
        goal = { x: pos.current.x, y: pos.current.y, zone: 1 };
        placed = true;
      }
      pos.current.x = Math.min(Math.max(8, pos.current.x), viewW - size.w - 8);
      pos.current.y = Math.min(Math.max(minY, pos.current.y), Math.max(minY, maxY));

      const dragging = Boolean(drag.current?.moved);
      const cx = pos.current.x + size.w / 2;
      const cy = pos.current.y + size.h * 0.42;
      const dx = pointer.current.x - cx;
      const dy = pointer.current.y - cy;
      const dist = Math.hypot(dx, dy);
      const speed = Math.hypot(pointer.current.x - pointer.current.px, pointer.current.y - pointer.current.py);
      pointer.current.px = pointer.current.x;
      pointer.current.py = pointer.current.y;
      const close = dist < Math.max(128, size.w * 1.45) && pointer.current.x > -100;
      if (close && !wasClose && speed > 22) surpriseUntil = now + 560;
      if (!close && wasClose) { resumeAt = now + 720; gestured = false; }
      wasClose = close;

      const hold = dragging || close || flags.current.bubble || flags.current.reduced || now < resumeAt;
      if (!hold && !relief.current && now > pauseUntil && Math.hypot(goal.x - pos.current.x, goal.y - pos.current.y) < 22) {
        pauseUntil = now + 1100 + Math.random() * 1400;
        const roll = Math.random();
        pausePose = roll < 0.45 ? 'idle' : roll < 0.75 ? 'look' : 'happy';
        goal = pickGoal(size.w, size.h, minY, maxY, pos.current, goal.zone, canOccupy);
      }
      if (relief.current) {
        const stepX = approach(pos.current.x, relief.current.x, 0.12 * dt) - pos.current.x;
        const stepY = approach(pos.current.y, relief.current.y, 0.1 * dt) - pos.current.y;
        const beforeX = pos.current.x;
        const beforeY = pos.current.y;
        if (stepX !== 0 && canOccupy(pos.current.x + stepX, pos.current.y)) pos.current.x += stepX;
        if (stepY !== 0 && canOccupy(pos.current.x, pos.current.y + stepY)) pos.current.y += stepY;
        vx = 0;
        vy = 0;
        const arrived = Math.hypot(relief.current.x - pos.current.x, relief.current.y - pos.current.y) < 6;
        const stuck = pos.current.x === beforeX && pos.current.y === beforeY;
        if (arrived || canOccupy(pos.current.x, pos.current.y) || stuck) relief.current = null;
      } else if (!hold && now > pauseUntil) {
        const dir = Math.sign(goal.x - pos.current.x) || pos.current.dir;
        if (!canOccupy(pos.current.x + dir * 26, pos.current.y)) {
          const lane = findLane(pos.current.x, pos.current.y, dir, minY, maxY, canOccupy);
          if (lane == null) goal = pickGoal(size.w, size.h, minY, maxY, pos.current, goal.zone, canOccupy);
          else goal.y = lane;
          vx = approach(vx, 0, 0.0014 * dt);
          vy = approach(vy, 0, 0.0012 * dt);
        } else {
          const remain = Math.hypot(goal.x - pos.current.x, goal.y - pos.current.y);
          const cruise = 0.082 * Math.min(1, remain / 110);
          vx = approach(vx, dir * cruise, 0.00065 * dt);
          const yDir = Math.sign(goal.y - pos.current.y);
          const yCruise = yDir === 0 || !canOccupy(pos.current.x, pos.current.y + yDir * 14) ? 0 : Math.min(0.04, Math.abs(goal.y - pos.current.y) * 0.0025);
          vy = approach(vy, yDir * yCruise, 0.0005 * dt);
        }
        const nx = pos.current.x + vx * dt;
        const ny = pos.current.y + vy * dt;
        if (canOccupy(nx, pos.current.y)) pos.current.x = nx;
        else vx *= -0.35;
        if (canOccupy(pos.current.x, ny)) pos.current.y = ny;
        else vy = 0;
        if (vx > 0.02) pos.current.dir = 1;
        else if (vx < -0.02) pos.current.dir = -1;
      } else {
        vx = approach(vx, 0, 0.0016 * dt);
        vy = approach(vy, 0, 0.0016 * dt);
        const nx = pos.current.x + vx * dt;
        const ny = pos.current.y + vy * dt;
        if (canOccupy(nx, pos.current.y)) pos.current.x = nx;
        if (canOccupy(pos.current.x, ny)) pos.current.y = ny;
      }

      let next: Pose = 'idle';
      let direction = pos.current.dir;
      if (dragging) next = 'drag';
      else if (flags.current.poseLock) next = flags.current.poseLock;
      else if (close || flags.current.bubble) {
        direction = pointer.current.x > -100 ? (dx >= 0 ? 1 : -1) : pos.current.dir;
        if (now < surpriseUntil) next = 'surprised';
        else if (close && !gestured && dist < 150) { gestured = true; gestureUntil = now + 980; next = 'happy'; }
        else if (now < gestureUntil) next = 'happy';
        else next = dist < 86 || flags.current.bubble ? 'curious' : 'gaze';
      } else if (now < resumeAt) next = 'gaze';
      else if (Math.abs(vx) > 0.028) next = 'walk';
      else if (now < pauseUntil) next = pausePose;
      else next = 'idle';

      if (!dragging && (close || now < resumeAt || flags.current.bubble)) {
        body.style.setProperty('--sc-head', `${Math.min(11, Math.abs(dx) / 26)}deg`);
        body.style.setProperty('--sc-gaze-x', `${Math.min(2.4, Math.abs(dx) / 70)}px`);
        body.style.setProperty('--sc-gaze-y', `${Math.max(-2.2, Math.min(2.2, dy / 90))}px`);
      } else {
        body.style.setProperty('--sc-head', '0deg');
        body.style.setProperty('--sc-gaze-x', '0px');
        body.style.setProperty('--sc-gaze-y', '0px');
      }
      node.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`;
      if (frame % 3 === 0) placeFloat();
      if (frame % 4 === 0) publish(next, direction);
      else if (next !== poseNow || direction !== face) publish(next, direction);
      frame += 1;
      if (!announced) { announced = true; setReady(true); }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [hidden]);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      pointer.current.x = event.clientX;
      pointer.current.y = event.clientY;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  function greet() {
    const topic = topicRef.current;
    flags.current.poseLock = 'happy';
    setPose('happy');
    window.setTimeout(() => { if (flags.current.poseLock === 'happy') flags.current.poseLock = null; }, 1100);
    setNote({ id: topic.id, line: topic.line, prefill: topic.prefill });
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setNote(shown => shown?.id === topic.id ? null : shown), 5200);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const touch = event.pointerType === 'touch';
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: pos.current.x, oy: pos.current.y, moved: false, touch, scroll: false };
    if (!touch) {
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the pointer can already be gone */ }
    }
    const blockScroll = (touchEvent: TouchEvent) => { if (drag.current?.moved) touchEvent.preventDefault(); };
    document.addEventListener('touchmove', blockScroll, { passive: false });
    const end = (up: PointerEvent) => {
      if (drag.current && up.pointerId !== drag.current.id) return;
      document.removeEventListener('touchmove', blockScroll);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', end);
      const active = drag.current;
      drag.current = null;
      if (!active || active.scroll) return;
      if (!active.moved) { greet(); return; }
      const size = { w: hit.current?.offsetWidth || 90, h: hit.current?.offsetHeight || 120 };
      const viewH = window.innerHeight;
      const maxY = Math.min(viewH - size.h - 12, viewH - 84 - size.h);
      relief.current = nearestClear(pos.current, size.w, size.h, 76, maxY);
      setPose('happy');
      window.setTimeout(() => setPose(current => current === 'happy' ? 'idle' : current), 900);
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || event.pointerId !== active.id || active.scroll) return;
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    if (!active.moved && Math.hypot(dx, dy) < 8) return;
    if (active.touch && !active.moved && Math.abs(dy) > Math.abs(dx)) {
      active.scroll = true;
      return;
    }
    if (active.touch && !active.moved) {
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the pointer can already be gone */ }
    }
    active.moved = true;
    const size = { w: hit.current?.offsetWidth || 90, h: hit.current?.offsetHeight || 120 };
    const maxX = window.innerWidth - size.w - 8;
    const maxY = Math.min(window.innerHeight - size.h - 12, window.innerHeight - 84 - size.h);
    pos.current.x = Math.min(maxX, Math.max(8, active.ox + dx));
    pos.current.y = Math.min(Math.max(76, maxY), Math.max(76, active.oy + dy));
    pos.current.dir = dx >= 0 ? 1 : -1;
    setFacing(pos.current.dir);
    setPose('drag');
  }

  if (hidden) {
    return <button type="button" onClick={() => { sessionStorage.removeItem('tech172-companion'); setHidden(false); }} className="fixed bottom-24 left-4 z-40 border border-white/15 bg-ink/80 px-3 py-2 text-[0.68rem] uppercase tracking-[0.16em] text-paper backdrop-blur-md hover:border-white/40" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>TEKO</button>;
  }

  return <div ref={mover} data-space-companion className={`pointer-events-none fixed left-0 top-0 z-40 ${ready ? '' : 'invisible'}`}>
    <div ref={float} className="absolute bottom-full mb-2 w-max max-w-[min(15rem,calc(100vw-5.5rem))]">
      {note && <div className="pointer-events-auto border border-white/15 bg-ink/85 px-3 py-2 text-paper shadow-[0_10px_28px_rgba(0,0,0,.35)] backdrop-blur-md">
        <p className="text-[0.8rem] leading-snug" aria-live="polite">{note.line}</p>
        <a href={wa(note.prefill)} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1.5 text-[0.68rem] font-medium text-[#25D366] hover:text-[#3dde78]">
          <MessageCircle size={13} aria-hidden="true" /> Chat with us on WhatsApp
        </a>
      </div>}
    </div>
    <div ref={hit} className="pointer-events-auto relative w-fit touch-pan-y select-none">
      <div role="button" tabIndex={0} aria-label="TEKO, Tech172 companion" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); greet(); } }} className={`block cursor-grab bg-transparent active:cursor-grabbing ${facing < 0 ? '-scale-x-100' : ''}`}>
        <Creature pose={reduced && pose === 'walk' ? 'idle' : pose} />
      </div>
      <button type="button" onPointerDown={event => event.stopPropagation()} onClick={() => { sessionStorage.setItem('tech172-companion', 'hidden'); setHidden(true); setNote(null); }} aria-label="Hide TEKO" className="absolute -right-1 top-0 px-1.5 py-0.5 text-xs text-mute hover:text-paper">×</button>
    </div>
  </div>;
}

function approach(current: number, target: number, maxDelta: number) {
  const delta = target - current;
  if (Math.abs(delta) <= maxDelta) return target;
  return current + Math.sign(delta) * maxDelta;
}

function placeStart(w: number, h: number, minY: number, maxY: number) {
  const zones = [0.18, 0.5, 0.78].sort(() => Math.random() - 0.5);
  for (const zone of zones) {
    const x = Math.min(window.innerWidth - w - 12, Math.max(12, window.innerWidth * zone - w / 2));
    for (let y = maxY; y >= minY; y -= 32) {
      if (!pathBlocked({ x, y, w, h })) return { x, y };
    }
  }
  return null;
}

function pickGoal(w: number, h: number, minY: number, maxY: number, from: { x: number; y: number }, previous: number, canOccupy: (x: number, y: number) => boolean) {
  const order = [0, 1, 2].filter(zone => zone !== previous).sort(() => Math.random() - 0.5);
  order.push(previous);
  const anchors = [0.16, 0.5, 0.82];
  for (const zone of order) {
    const x = Math.min(window.innerWidth - w - 12, Math.max(12, window.innerWidth * anchors[zone] - w / 2));
    for (let y = maxY; y >= minY; y -= 28) {
      if (!canOccupy(x, y)) continue;
      if (Math.hypot(x - from.x, y - from.y) < 70 && zone === previous) continue;
      return { x, y, zone };
    }
  }
  return { x: from.x, y: from.y, zone: previous };
}

function findLane(x: number, y: number, dir: number, minY: number, maxY: number, canOccupy: (x: number, y: number) => boolean) {
  for (let step = 16; step <= 220; step += 16) {
    for (const next of [y - step, y + step]) {
      if (next < minY || next > maxY) continue;
      if (canOccupy(x, next) && canOccupy(x + dir * 32, next)) return next;
    }
  }
  return null;
}

function nearestClear(position: { x: number; y: number }, w: number, h: number, minY: number, maxY: number) {
  if (!pathBlocked({ x: position.x, y: position.y, w, h })) return null;
  let best: { x: number; y: number; score: number } | null = null;
  for (let y = maxY; y >= minY; y -= 24) {
    for (let x = 8; x <= window.innerWidth - w - 8; x += 28) {
      if (pathBlocked({ x, y, w, h })) continue;
      const score = (x - position.x) ** 2 + (y - position.y) ** 2;
      if (!best || score < best.score) best = { x, y, score };
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}
