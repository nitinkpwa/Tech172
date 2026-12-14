const SELECTOR = 'a, button, input, textarea, select, label, nav, header, h1, h2, h3, h4, p, li, [data-companion-avoid]';

let cache: HTMLElement[] = [];
let cachedAt = 0;

function obstacles() {
  const now = performance.now();
  if (now - cachedAt > 400) {
    cache = [...document.querySelectorAll<HTMLElement>(SELECTOR)].filter(node => !node.closest('[data-space-companion]'));
    cachedAt = now;
  }
  return cache;
}

export function pathBlocked(rect: { x: number; y: number; w: number; h: number }) {
  if (typeof document === 'undefined') return false;
  const left = rect.x + rect.w * 0.06;
  const right = rect.x + rect.w * 0.94;
  const top = rect.y + rect.h * 0.02;
  const bottom = rect.y + rect.h * 0.99;
  return obstacles().some(node => {
    const box = node.getBoundingClientRect();
    if (box.width < 10 || box.height < 10) return false;
    if (box.width > window.innerWidth * 0.94 && box.height > window.innerHeight * 0.45 && !node.matches('header, nav')) return false;
    return left < box.right && right > box.left && top < box.bottom && bottom > box.top;
  });
}
