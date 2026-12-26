import { notFound } from 'next/navigation';
import ServicePage from '@/components/ServicePage';
import { meta } from '@/lib/seo';
import { TECH_SERVICES, getServiceBySlug } from '@/lib/services';

export const dynamicParams = false;
export function generateStaticParams() {
  return TECH_SERVICES.map(s => ({ slug: s.slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }) {
  const s = getServiceBySlug('tech', params.slug);
  return s ? meta(s.path, s.seoTitle, s.seoDescription, true) : {};
}
export default function Page({ params }: { params: { slug: string } }) {
  const s = getServiceBySlug('tech', params.slug);
  if (!s) notFound();
  return <ServicePage s={s} />;
}
