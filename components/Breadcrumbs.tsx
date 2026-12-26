import Link from 'next/link';

export default function Breadcrumbs({ items }: { items: [string, string][] }) {
  const trail: [string, string][] = [['Home', '/'], ...items];
  return <nav aria-label="Breadcrumb" className="mb-8 text-xs uppercase tracking-[0.16em] text-mute">
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {trail.map(([label, href], i) => <li key={href} className="inline-flex items-center gap-2">
        {i > 0 && <span aria-hidden="true" className="text-white/25">/</span>}
        {i === trail.length - 1
          ? <span className="text-paper">{label}</span>
          : <Link href={href} className="transition-colors duration-200 hover:text-paper">{label}</Link>}
      </li>)}
    </ol>
  </nav>;
}
