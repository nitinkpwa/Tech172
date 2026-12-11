import type { Config } from 'tailwindcss';
export default { content: ['./app/**/*.tsx', './components/**/*.tsx'],
  theme: { extend: { colors: { ink: '#0a0a0a', coal: '#141414', acid: '#ffffff', line: 'rgba(255,255,255,.1)' } } } } satisfies Config;
