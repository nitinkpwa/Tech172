import Link from 'next/link';

export default function Breadcrumbs({ items }: { items: [string, string][] }) {
  const trail: [string, string][] = [['Home', '/'], ...items];
  return <nav aria-label="Breadcrumb" className="mb-6 text-[0.65rem] uppercase tracking-[0.14em] text-mute sm:mb-8 sm:text-xs sm:tracking-[0.16em]">
    <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 sm:gap-x-2">
      {trail.map(([label, href], i) => <li key={href} className="inline-flex max-w-full items-center gap-1.5 sm:gap-2">
        {i > 0 && <span aria-hidden="true" className="text-white/25">/</span>}
        {i === trail.length - 1
          ? <span className="truncate text-paper">{label}</span>
          : <Link href={href} className="inline-flex min-h-10 items-center transition-colors duration-200 hover:text-paper">{label}</Link>}
      </li>)}
    </ol>
  </nav>;
}
