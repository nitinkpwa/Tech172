import Link from 'next/link';
export default function NotFound() {
  return <section className="wrap flex min-h-[80svh] flex-col items-start justify-center pt-24"><h1 className="font-display text-[20vw] font-bold leading-none text-acid md:text-[12vw]">404</h1><p className="my-6 text-white/60">This page doesn’t exist. Head back to the homepage.</p><Link href="/" className="btn btn-acid">Go to homepage</Link></section>;
}
