import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.tsx', './components/**/*.tsx'],
  theme: {
    extend: {
      fontFamily: { sans: ['var(--font-body)', 'Manrope', 'system-ui', 'sans-serif'] },
      colors: {
        ink: '#030303',
        coal: '#090909',
        acid: '#F5F3EF',
        paper: '#F5F3EF',
        mute: '#A5A5A5',
        line: 'rgba(255,255,255,0.10)',
      },
    },
  },
} satisfies Config;
