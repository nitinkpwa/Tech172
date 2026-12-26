const INTERACTIVE = 'a, button, input, textarea, select, label, form, nav, header, [data-companion-avoid]';
const TEXT = 'h1, h2, h3, h4, p, li';
const PAD = 12;

let cache: HTMLElement[] = [];
let cachedAt = 0;
let cachedSelector = '';

function selector() {
  const hero = document.querySelector<HTMLElement>('[data-companion="home"]');
  const box = hero?.getBoundingClientRect();
  const heroVisible = Boolean(box && box.bottom > 160 && box.top < window.innerHeight * 0.72);
  if (window.innerWidth < 768 && !heroVisible) return INTERACTIVE;
  return `${INTERACTIVE}, ${TEXT}`;
}

function obstacles() {
  const now = performance.now();
  const next = selector();
  if (now - cachedAt > 280 || next !== cachedSelector) {
    cache = [...document.querySelectorAll<HTMLElement>(next)].filter(node => !node.closest('[data-space-companion]'));
    cachedAt = now;
    cachedSelector = next;
  }
  return cache;
}

export function pathBlocked(rect: { x: number; y: number; w: number; h: number }) {
  if (typeof document === 'undefined') return false;
  const left = rect.x - PAD;
  const right = rect.x + rect.w + PAD;
  const top = rect.y - PAD;
  const bottom = rect.y + rect.h + PAD;
  if (left < 4 || top < 4 || right > window.innerWidth - 4 || bottom > window.innerHeight - 4) return true;
  return obstacles().some(node => {
    const box = node.getBoundingClientRect();
    if (box.width < 8 || box.height < 8) return false;
    if (box.bottom < 0 || box.top > window.innerHeight || box.right < 0 || box.left > window.innerWidth) return false;
    if (box.width > window.innerWidth * 0.96 && box.height > window.innerHeight * 0.5 && !node.matches('header, nav')) return false;
    return left < box.right && right > box.left && top < box.bottom && bottom > box.top;
  });
}

export function viewportBounds(bodyW: number, bodyH: number, ox = 0, oy = 0) {
  const mobile = window.innerWidth < 768;
  const minX = (mobile ? Math.max(window.innerWidth * 0.55, 10) : 10) + ox;
  const minY = (mobile ? 88 : 78) + oy;
  return {
    minX,
    maxX: Math.max(minX, window.innerWidth - bodyW - (mobile ? 10 : 10)),
    minY,
    maxY: Math.max(minY, window.innerHeight - bodyH - (mobile ? 118 : 86)),
  };
}
