/**
 * Renders public logo-white.png, logo-black.png, og.png with Tech 172 wordmark.
 */
import sharp from 'sharp';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const pub = join(root, 'public');
const iconPath = join(root, 'app', 'icon.png');

const W = 1344;
const H = 396;
const ICON_BOX = 300;
const ICON_X = 48;
const ICON_Y = Math.round((H - ICON_BOX) / 2);
const TEXT_X = 380;
const MAIN_Y = 172;
const TAG_Y = 252;
const MAIN_SIZE = 120;
const TAGLINE = 'WHERE DIGITAL EXCELLENCE MEETS INNOVATION';

/** Typography-only SVG (transparent background). */
function wordmarkOnlySvg(fg) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <g font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-weight="700">
    <text x="${TEXT_X}" y="${MAIN_Y}" font-size="${MAIN_SIZE}">
      <tspan fill="none" stroke="${fg}" stroke-width="3.4">Tech</tspan>
      <tspan dx="14" fill="${fg}" stroke="none">172</tspan>
    </text>
    <text x="${TEXT_X}" y="${TAG_Y}" font-size="15" fill="${fg}" font-weight="600" letter-spacing="0.34em">${TAGLINE}</text>
  </g>
</svg>`;
}

function ogSvg() {
  const w = 1200;
  const h = 630;
  const stars = Array.from({ length: 140 }, (_, i) => {
    const x = (i * 89 + 41) % w;
    const y = (i * 61 + 17) % h;
    const r = i % 6 === 0 ? 1.6 : 1;
    const o = 0.12 + (i % 4) * 0.07;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o.toFixed(2)}"/>`;
  }).join('\n');
  const tx = 320;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <radialGradient id="glow" cx="28%" cy="38%" r="75%">
      <stop offset="0%" stop-color="#162038"/>
      <stop offset="50%" stop-color="#060608"/>
      <stop offset="100%" stop-color="#000000"/>
    </radialGradient>
    <linearGradient id="sheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="#000"/>
  <rect width="100%" height="100%" fill="url(#glow)"/>
  <rect width="100%" height="100%" fill="url(#sheen)"/>
  ${stars}
  <g font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif">
    <text x="${tx}" y="268" font-size="102" font-weight="700" fill="#fff">
      <tspan fill="none" stroke="#fff" stroke-width="2.9">Tech</tspan>
      <tspan dx="12" fill="#fff" stroke="none">172</tspan>
    </text>
    <text x="${tx}" y="328" font-size="30" font-weight="500" fill="#eef1f7" letter-spacing="0.06em">Create. Market. Automate. Grow.</text>
    <text x="${tx}" y="362" font-size="11" font-weight="600" fill="#7d8699" letter-spacing="0.3em">${TAGLINE}</text>
  </g>
</svg>`;
}

async function iconBuffer(invert) {
  let pipe = sharp(iconPath);
  if (invert) pipe = pipe.negate({ alpha: false });
  const bg = invert
    ? { r: 255, g: 255, b: 255, alpha: 1 }
    : { r: 0, g: 0, b: 0, alpha: 1 };
  return pipe.resize(ICON_BOX, ICON_BOX, { fit: 'contain', background: bg }).png().toBuffer();
}

async function buildLogoWhite() {
  const textLayer = await sharp(Buffer.from(wordmarkOnlySvg('#ffffff'))).png().toBuffer();
  await sharp({
    create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } },
  })
    .composite([
      { input: await iconBuffer(false), left: ICON_X, top: ICON_Y },
      { input: textLayer, left: 0, top: 0 },
    ])
    .png()
    .toFile(join(pub, 'logo-white.png'));
}

async function buildLogoBlack() {
  const textLayer = await sharp(Buffer.from(wordmarkOnlySvg('#000000'))).png().toBuffer();
  await sharp({
    create: { width: W, height: H, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
  })
    .composite([
      { input: await iconBuffer(true), left: ICON_X, top: ICON_Y },
      { input: textLayer, left: 0, top: 0 },
    ])
    .png()
    .toFile(join(pub, 'logo-black.png'));
}

async function buildOg() {
  const icon = await sharp(iconPath)
    .resize(220, 220, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 1 } })
    .png()
    .toBuffer();
  await sharp(Buffer.from(ogSvg()))
    .composite([{ input: icon, left: 64, top: 196 }])
    .png()
    .toFile(join(pub, 'og.png'));
}

await buildLogoWhite();
await buildLogoBlack();
await buildOg();
console.log('Wrote logo-white.png, logo-black.png, og.png');