'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { wa } from '@/lib/data';
import { whatsappDraft } from '@/lib/companion/fallback';
import type { CompanionContext } from '@/lib/companion/types';
import CompanionPanel, { type AudioMode, type Bubble } from './companion/CompanionPanel';
import Creature, { type Pose } from './companion/Creature';
import { requestCompanion } from './companion/client';
import { canListen, canSpeak, speakText, startListening, stopSpeaking } from './companion/speech';
import { pathBlocked } from './companion/avoid';

type PanelMode = 'closed' | 'open' | 'min';

function zoneFromPath(path: string) {
  const page = (path.split('#')[0] || '/').replace(/\/$/, '') || '/';
  if (page === '/tech172') return 'tech';
  if (page === '/intelligence') return 'intelligence';
  if (page === '/creative') return 'creative';
  if (page === '/work') return 'work';
  if (page === '/about') return 'about';
  if (page === '/contact') return 'contact';
  return 'home';
}

function sessionId() {
  const key = 'tech172-companion-sid';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID().replace(/-/g, '');
    sessionStorage.setItem(key, id);
  }
  return id;
}

function loadMessages(): Bubble[] {
  try {
    const raw = sessionStorage.getItem('tech172-companion-chat');
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Bubble => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string' && typeof item.id === 'string').slice(-16);
  } catch {
    return [];
  }
}

export default function SpaceCompanion() {
  const pathname = usePathname();
  const mover = useRef<HTMLDivElement>(null);
  const hit = useRef<HTMLDivElement>(null);
  const float = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 24, y: 0, dir: 1 });
  const pointer = useRef({ x: -9999, y: -9999, px: -9999, py: -9999 });
  const auto = useRef({ phase: 'walk' as Pose, until: 0 });
  const drag = useRef<{ id: number; x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const flags = useRef({ reduced: false, mode: 'closed' as PanelMode, poseLock: null as Pose | null, hidden: false });
  const sectionRef = useRef('home');
  const serviceRef = useRef('');
  const messagesRef = useRef<Bubble[]>([]);
  const audioRef = useRef<AudioMode>('off');
  const sid = useRef('');
  const seen = useRef<Set<string>>(new Set());
  const observes = useRef(0);
  const requestId = useRef(0);
  const busyRef = useRef(false);
  const stopVoice = useRef<(() => void) | null>(null);
  const mic = useRef<{ stop: () => void } | null>(null);
  const idRef = useRef(0);

  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [pose, setPose] = useState<Pose>('idle');
  const [facing, setFacing] = useState(1);
  const [section, setSection] = useState('home');
  const [service, setService] = useState('');
  const [mode, setMode] = useState<PanelMode>('closed');
  const [hint, setHint] = useState('');
  const [messages, setMessages] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [audio, setAudio] = useState<AudioMode>('off');
  const [listening, setListening] = useState(false);
  const [offer, setOffer] = useState(false);
  const [prefill, setPrefill] = useState('');
  const [voiceOk, setVoiceOk] = useState(false);
  const [listenOk, setListenOk] = useState(false);

  const nextId = () => `m${(idRef.current += 1).toString(36)}${Date.now().toString(36)}`;

  useEffect(() => { flags.current.reduced = reduced; }, [reduced]);
  useEffect(() => { flags.current.mode = mode; }, [mode]);
  useEffect(() => { flags.current.hidden = hidden; }, [hidden]);
  useEffect(() => { sectionRef.current = section; }, [section]);
  useEffect(() => { serviceRef.current = service; }, [service]);
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { audioRef.current = audio; }, [audio]);

  useEffect(() => {
    const next = zoneFromPath(pathname || '/');
    sectionRef.current = next;
    setSection(next);
  }, [pathname]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduced(reduce.matches);
    apply();
    reduce.addEventListener('change', apply);
    setVoiceOk(canSpeak());
    setListenOk(canListen());
    setHidden(sessionStorage.getItem('tech172-companion') === 'hidden');
    sid.current = sessionId();
    const storedAudio = sessionStorage.getItem('tech172-companion-audio');
    if (storedAudio === 'on' || storedAudio === 'muted') setAudio(storedAudio);
    const restored = loadMessages();
    if (restored.length) {
      messagesRef.current = restored;
      setMessages(restored);
    }
    try {
      const seenRaw = sessionStorage.getItem('tech172-companion-seen');
      if (seenRaw) seen.current = new Set(JSON.parse(seenRaw) as string[]);
      observes.current = Number(sessionStorage.getItem('tech172-companion-observes') || '0') || 0;
    } catch { /* ignore broken session */ }
    if (!sessionStorage.getItem('tech172-companion-waved')) {
      sessionStorage.setItem('tech172-companion-waved', '1');
      setHint("Hey. I'm the Tech172 companion. Click me if you want help finding the right service.");
      window.setTimeout(() => setHint(current => current.startsWith('Hey.') ? '' : current), 6800);
    }
    return () => reduce.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    if (!ready) return;
    sessionStorage.setItem('tech172-companion-chat', JSON.stringify(messages.slice(-16)));
  }, [messages, ready]);

  useEffect(() => {
    const nodes = [...document.querySelectorAll<HTMLElement>('[data-companion]')];
    if (!nodes.length) return;
    const io = new IntersectionObserver(entries => {
      const best = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      const next = (best?.target as HTMLElement | undefined)?.dataset.companion;
      if (!next) return;
      sectionRef.current = next;
      setSection(next);
    }, { threshold: [0.12, 0.3, 0.55], rootMargin: '-8% 0px -18% 0px' });
    nodes.forEach(node => io.observe(node));
    return () => io.disconnect();
  }, [pathname]);

  useEffect(() => {
    const consider = (event: Event) => {
      const el = event.target as HTMLElement | null;
      if (!el?.closest) return;
      const link = el.closest('header a, footer nav a');
      if (link) {
        const href = link.getAttribute('href') || '';
        if (href.startsWith('/')) {
          const next = zoneFromPath(href);
          sectionRef.current = next;
          setSection(next);
        }
      }
      const area = el.closest<HTMLElement>('[data-companion]');
      if (area?.dataset.companion) {
        sectionRef.current = area.dataset.companion;
        setSection(area.dataset.companion);
      }
      const item = el.closest<HTMLElement>('[data-service]');
      if (item?.dataset.service) setService(item.dataset.service);
    };
    document.addEventListener('pointerover', consider);
    return () => document.removeEventListener('pointerover', consider);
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
      if (pos.current.x + width > view - 12) left = view - 12 - width - pos.current.x;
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
      const minDrag = 72;
      const minWalk = Math.min(maxY, Math.max(minDrag, viewH * 0.58));
      if (!placed) {
        const spot = findSpot(size.w, size.h, minWalk, maxY) || findSpot(size.w, size.h, minDrag, maxY);
        pos.current.x = spot?.x ?? 24;
        pos.current.y = spot?.y ?? maxY;
        placed = true;
      }
      pos.current.x = Math.min(Math.max(8, pos.current.x), viewW - size.w - 8);
      pos.current.y = Math.min(Math.max(minDrag, pos.current.y), Math.max(minDrag, maxY));
      const canOccupy = (x: number, y: number) => x >= 8 && y >= minDrag && x <= viewW - size.w - 8 && y <= maxY && !pathBlocked({ x, y, w: size.w, h: size.h });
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

      let next: Pose = 'idle';
      let direction = pos.current.dir;
      if (dragging) next = 'drag';
      else if (flags.current.poseLock) next = flags.current.poseLock;
      else if (close || flags.current.mode !== 'closed') {
        direction = pointer.current.x > -100 ? (dx >= 0 ? 1 : -1) : pos.current.dir;
        if (now < surpriseUntil) next = 'surprised';
        else if (close && !gestured && dist < 150) { gestured = true; gestureUntil = now + 980; next = 'happy'; }
        else if (now < gestureUntil) next = 'happy';
        else next = dist < 86 ? 'curious' : 'gaze';
      } else if (now < resumeAt) {
        next = 'gaze';
      } else if (flags.current.reduced) {
        next = 'idle';
        if (!canOccupy(pos.current.x, pos.current.y)) {
          const spot = findSpot(size.w, size.h, minDrag, maxY);
          if (spot) { pos.current.x = spot.x; pos.current.y = spot.y; }
        }
      } else {
        if (!auto.current.until) auto.current.until = now + 5200;
        if (now > auto.current.until) {
          if (auto.current.phase === 'walk') {
            const roll = Math.random();
            auto.current.phase = roll < 0.4 ? 'idle' : roll < 0.74 ? 'look' : 'happy';
            auto.current.until = now + 1500 + Math.random() * 1200;
          } else {
            auto.current.phase = 'walk';
            auto.current.until = now + 4600 + Math.random() * 2400;
            if (Math.random() < 0.28) pos.current.dir *= -1;
          }
        }
        if (auto.current.phase === 'walk') {
          const step = pos.current.dir * 0.04 * dt;
          if (canOccupy(pos.current.x + step, pos.current.y)) pos.current.x += step;
          else if (canOccupy(pos.current.x - step, pos.current.y)) { pos.current.dir *= -1; pos.current.x += pos.current.dir * Math.abs(step); }
          else if (canOccupy(pos.current.x, pos.current.y - 24)) pos.current.y -= 24;
          else { auto.current.phase = 'idle'; auto.current.until = now + 800; }
          if (pos.current.y < minWalk && canOccupy(pos.current.x, Math.min(maxY, pos.current.y + 16))) pos.current.y = Math.min(maxY, pos.current.y + 16);
          next = 'walk';
          direction = pos.current.dir;
        } else {
          next = auto.current.phase;
          direction = pos.current.dir;
        }
      }
      if (!dragging && (close || now < resumeAt || flags.current.mode !== 'closed')) {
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

  useEffect(() => {
    if (!service || hidden) return;
    const timer = window.setTimeout(() => { void remark(service); }, 1300);
    return () => window.clearTimeout(timer);
  }, [service, hidden]);

  function context(): CompanionContext {
    return { path: pathname || '/', section: sectionRef.current || 'home', service: serviceRef.current || '' };
  }

  function remember(next: Bubble[]) {
    messagesRef.current = next;
    setMessages(next);
  }

  function speakIfOn(text: string) {
    stopVoice.current?.();
    if (audioRef.current !== 'on') return;
    stopVoice.current = speakText(text, {
      onStart: () => { flags.current.poseLock = 'talk'; setPose('talk'); },
      onEnd: () => { if (flags.current.poseLock === 'talk') flags.current.poseLock = null; },
    });
  }

  async function ask(intent: 'chat' | 'greet' | 'observe', history: Bubble[]) {
    const id = ++requestId.current;
    busyRef.current = true;
    setBusy(true);
    if (!flags.current.poseLock) flags.current.poseLock = 'think';
    const result = await requestCompanion({
      intent,
      messages: history.slice(-10).map(({ role, content }) => ({ role, content })),
      context: context(),
      sessionId: sid.current || 'session',
    });
    if (id !== requestId.current) return null;
    busyRef.current = false;
    setBusy(false);
    if (flags.current.poseLock === 'think') flags.current.poseLock = null;
    setOffer(result.offerWhatsapp);
    setPrefill(result.whatsappPrefill);
    const moodPose: Pose = result.mood === 'happy' ? 'happy' : result.mood === 'surprised' ? 'surprised' : result.mood === 'curious' ? 'curious' : result.mood === 'thinking' ? 'think' : 'talk';
    setPose(moodPose);
    window.setTimeout(() => { if (!flags.current.poseLock) setPose(current => current === moodPose ? 'idle' : current); }, 1600);
    return result;
  }

  async function remark(name: string) {
    if (drag.current || seen.current.has(name)) return;
    seen.current.add(name);
    sessionStorage.setItem('tech172-companion-seen', JSON.stringify([...seen.current].slice(-24)));
    const local = `${name} — I can walk you through how Tech172 handles that. Are you comparing options, or do you already know the result you want?`;
    const useModel = observes.current < 4;
    let text = local;
    if (useModel) {
      observes.current += 1;
      sessionStorage.setItem('tech172-companion-observes', String(observes.current));
      const result = await ask('observe', messagesRef.current);
      if (!result) return;
      text = result.reply || local;
    }
    if (flags.current.mode === 'closed') setHint(text);
    else {
      const bubble: Bubble = { id: nextId(), role: 'assistant', content: text };
      remember([...messagesRef.current, bubble]);
      speakIfOn(text);
    }
  }

  async function openChat() {
    setMode('open');
    setHint('');
    if (messagesRef.current.length) return;
    const result = await ask('greet', []);
    if (!result) return;
    const bubble: Bubble = { id: nextId(), role: 'assistant', content: result.reply };
    remember([bubble]);
    speakIfOn(result.reply);
  }

  async function send(text: string) {
    const content = text.trim().slice(0, 500);
    if (!content || busyRef.current) return;
    mic.current?.stop();
    mic.current = null;
    setListening(false);
    if (flags.current.poseLock === 'listen') flags.current.poseLock = null;
    const history = [...messagesRef.current, { id: nextId(), role: 'user' as const, content }];
    remember(history);
    setDraft('');
    setMode('open');
    const result = await ask('chat', history);
    if (!result) return;
    const bubble: Bubble = { id: nextId(), role: 'assistant', content: result.reply };
    remember([...history, bubble]);
    speakIfOn(result.reply);
  }

  function toggleAudio() {
    if (!voiceOk) return;
    if (audio === 'off' || audio === 'muted') {
      const next = 'on' as const;
      setAudio(next);
      audioRef.current = next;
      sessionStorage.setItem('tech172-companion-audio', next);
      const latest = [...messagesRef.current].reverse().find(message => message.role === 'assistant');
      speakIfOn(latest?.content || 'Audio is on. I will talk when I reply.');
      return;
    }
    stopVoice.current?.();
    stopSpeaking();
    if (flags.current.poseLock === 'talk') flags.current.poseLock = null;
    setAudio('muted');
    audioRef.current = 'muted';
    sessionStorage.setItem('tech172-companion-audio', 'muted');
  }

  function toggleMic() {
    if (!listenOk) return;
    if (mic.current) {
      mic.current.stop();
      mic.current = null;
      setListening(false);
      if (flags.current.poseLock === 'listen') flags.current.poseLock = null;
      return;
    }
    stopVoice.current?.();
    stopSpeaking();
    flags.current.poseLock = 'listen';
    setPose('listen');
    setListening(true);
    mic.current = startListening({
      onText: (text, final) => {
        setDraft(text);
        if (final && text) void send(text);
      },
      onEnd: () => {
        setListening(false);
        mic.current = null;
        if (flags.current.poseLock === 'listen') flags.current.poseLock = null;
      },
      onError: () => {
        setListening(false);
        mic.current = null;
        if (flags.current.poseLock === 'listen') flags.current.poseLock = null;
        const note: Bubble = { id: nextId(), role: 'assistant', content: 'I could not use the microphone. You can type instead, and the text will stay on screen.' };
        remember([...messagesRef.current, note]);
      },
    });
    if (!mic.current) {
      setListening(false);
      flags.current.poseLock = null;
    }
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: pos.current.x, oy: pos.current.y, moved: false };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the pointer can already be gone */ }
    const blockScroll = (touch: TouchEvent) => { if (drag.current?.moved) touch.preventDefault(); };
    document.addEventListener('touchmove', blockScroll, { passive: false });
    const end = (up: PointerEvent) => {
      if (!drag.current || up.pointerId !== drag.current.id) return;
      document.removeEventListener('touchmove', blockScroll);
      const moved = drag.current.moved;
      drag.current = null;
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', end);
      if (!moved) { void openChat(); return; }
      const size = { w: hit.current?.offsetWidth || 90, h: hit.current?.offsetHeight || 120 };
      const viewH = window.innerHeight;
      const maxY = Math.min(viewH - size.h - 12, viewH - 84 - size.h);
      nudgeClear(pos.current, size.w, size.h, 72, maxY);
      setPose('happy');
      window.setTimeout(() => setPose(current => current === 'happy' ? 'idle' : current), 900);
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || event.pointerId !== active.id) return;
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    if (!active.moved && Math.hypot(dx, dy) < 8) return;
    active.moved = true;
    const size = { w: hit.current?.offsetWidth || 90, h: hit.current?.offsetHeight || 120 };
    const maxX = window.innerWidth - size.w - 8;
    const maxY = Math.min(window.innerHeight - size.h - 12, window.innerHeight - 84 - size.h);
    pos.current.x = Math.min(maxX, Math.max(8, active.ox + dx));
    pos.current.y = Math.min(Math.max(72, maxY), Math.max(72, active.oy + dy));
    pos.current.dir = dx >= 0 ? 1 : -1;
    setFacing(pos.current.dir);
    setPose('drag');
  }

  const transcript = messages.map(({ role, content }) => ({ role, content }));
  const href = wa(prefill || whatsappDraft(context(), transcript));

  if (hidden) {
    return <button type="button" onClick={() => { sessionStorage.removeItem('tech172-companion'); setHidden(false); }} className="fixed bottom-24 left-4 z-40 border border-white/15 bg-ink/80 px-3 py-2 text-[0.68rem] uppercase tracking-[0.16em] text-paper backdrop-blur-md hover:border-white/40" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>Companion</button>;
  }

  return <div ref={mover} data-space-companion className={`pointer-events-none fixed left-0 top-0 z-40 ${ready ? '' : 'invisible'}`}>
    <div ref={float} className="absolute bottom-full mb-2 w-[min(20.5rem,calc(100vw-1.5rem))]">
      {mode === 'closed' && hint && <p className="border border-white/15 bg-ink/80 p-3 text-sm leading-relaxed text-paper shadow-[0_12px_40px_rgba(0,0,0,.35)] backdrop-blur-md" aria-live="polite">{hint}</p>}
      {mode !== 'closed' && <CompanionPanel mode={mode} messages={messages} draft={draft} busy={busy} audio={audio} canTalk={voiceOk} canHear={listenOk} listening={listening} whatsappHref={href} offerWhatsapp={offer} onDraft={setDraft} onSend={() => void send(draft)} onAudio={toggleAudio} onMic={toggleMic} onMinimise={() => setMode('min')} onClose={() => { setMode('closed'); stopSpeaking(); if (flags.current.poseLock === 'talk' || flags.current.poseLock === 'listen') flags.current.poseLock = null; }} onExpand={() => setMode('open')} />}
    </div>
    <div ref={hit} className="pointer-events-auto relative w-fit touch-none select-none">
      <span className={`sc-ring pointer-events-none absolute inset-1 rounded-full border border-paper/40 ${listening ? 'sc-ring-on' : ''}`} />
      <div role="button" tabIndex={0} aria-label="Tech172 Space Companion" aria-expanded={mode === 'open'} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); void openChat(); } }} className={`block cursor-grab bg-transparent active:cursor-grabbing ${facing < 0 ? '-scale-x-100' : ''}`}>
        <Creature pose={reduced && pose === 'walk' ? 'idle' : pose} />
      </div>
      <button type="button" onPointerDown={event => event.stopPropagation()} onClick={() => { sessionStorage.setItem('tech172-companion', 'hidden'); setHidden(true); setMode('closed'); stopSpeaking(); }} aria-label="Hide companion" className="absolute -right-1 top-0 px-1.5 py-0.5 text-xs text-mute hover:text-paper">×</button>
    </div>
  </div>;
}

function findSpot(w: number, h: number, minY: number, maxY: number) {
  for (let y = maxY; y >= minY; y -= 28) {
    for (let x = 12; x <= window.innerWidth - w - 12; x += 36) {
      if (!pathBlocked({ x, y, w, h })) return { x, y };
    }
  }
  return null;
}

function nudgeClear(position: { x: number; y: number }, w: number, h: number, minY: number, maxY: number) {
  if (!pathBlocked({ x: position.x, y: position.y, w, h })) return;
  let best: { x: number; y: number; score: number } | null = null;
  for (let y = maxY; y >= minY; y -= 22) {
    for (let x = 8; x <= window.innerWidth - w - 8; x += 22) {
      if (pathBlocked({ x, y, w, h })) continue;
      const score = (x - position.x) ** 2 + (y - position.y) ** 2;
      if (!best || score < best.score) best = { x, y, score };
    }
  }
  if (best) { position.x = best.x; position.y = best.y; }
}
