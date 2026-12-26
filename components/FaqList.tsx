import type { FaqItem } from '@/lib/services/types';

export default function FaqList({ items }: { items: FaqItem[] }) {
  return <div className="divide-y divide-line border-y border-line">
    {items.map(item => <details key={item.q} className="group py-4 sm:py-5">
      <summary className="cursor-pointer list-none font-display text-lg leading-snug text-paper marker:content-none sm:text-xl md:text-2xl">
        <span className="flex min-h-11 items-start justify-between gap-4 sm:gap-6">
          <span className="min-w-0 pt-1">{item.q}</span>
          <span aria-hidden="true" className="mt-1 shrink-0 text-mute transition group-open:rotate-45">+</span>
        </span>
      </summary>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-mute sm:mt-4 md:text-base">{item.a}</p>
    </details>)}
  </div>;
}
