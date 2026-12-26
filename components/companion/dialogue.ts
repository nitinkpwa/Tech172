import { BRAND } from '@/lib/brand';

export const TEKO_LINES = [
  `Hey! Welcome to ${BRAND}.`,
  'Exploring our universe?',
  'Need a little technology boost?',
  "I've got AI working behind the scenes!",
  "Want to see what we're building?",
  `${BRAND} has three divisions. Pretty cool, right?`,
  'Shall we explore Intelligence?',
  'Looking for something? I can help.',
  'Houston, we have a business opportunity!',
  'Ready to move your business forward?',
  'I can float, but your growth should stay grounded.',
  'Curious about websites, ads, or automation?',
];

export const TEKO_GREETINGS = [
  `Hey! Welcome to ${BRAND}.`,
  'Good to see you. Want a quick tour?',
  `Hi, I am TEKO. Ask me anything about ${BRAND}.`,
];

export function contextLine(pathname: string) {
  if (pathname.startsWith('/intelligence/handsoff-ai')) return 'Want a closer look at HandsOff.ai?';
  if (pathname.startsWith('/intelligence')) return 'Shall we explore Intelligence?';
  if (pathname.startsWith('/creative')) return "Want to see what we're building?";
  if (pathname.startsWith('/tech172')) return 'Need a little technology boost?';
  if (pathname.startsWith('/contact')) return 'Ready to move your business forward?';
  if (pathname.startsWith('/work')) return 'Want to discuss a project with the studio?';
  return null;
}

export function nextLine(previous: string | null, pool: string[] = TEKO_LINES) {
  const options = pool.filter(line => line !== previous);
  return options[Math.floor(Math.random() * options.length)] || pool[0];
}