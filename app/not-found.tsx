import Link from 'next/link';
export default function NotFound() {
  return <section className="wrap flex min-h-[80svh] flex-col items-start justify-center pt-24"><h1 className="font-display type-hero text-paper">404</h1><p className="my-6 text-mute">This page doesn’t exist. Head back to the homepage.</p><Link href="/" className="btn btn-acid">Go to homepage</Link></section>;
}
