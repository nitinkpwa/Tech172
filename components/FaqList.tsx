import type { FaqItem } from '@/lib/services/types';

export default function FaqList({ items }: { items: FaqItem[] }) {
  return <div className="divide-y divide-line border-y border-line">
    {items.map(item => <details key={item.q} className="group py-5">
      <summary className="cursor-pointer list-none font-display text-xl leading-snug text-paper marker:content-none md:text-2xl">
        <span className="flex items-start justify-between gap-6">
          <span>{item.q}</span>
          <span aria-hidden="true" className="mt-1 text-mute transition group-open:rotate-45">+</span>
        </span>
      </summary>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-mute md:text-base">{item.a}</p>
    </details>)}
  </div>;
}
