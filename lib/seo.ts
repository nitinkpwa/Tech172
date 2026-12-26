import type { Metadata } from 'next';
import { SOCIALS } from './data';
export const SITE = 'https://tech172.com';
const OG = { url: '/og.png', width: 1200, height: 630, alt: 'TECH172: Create. Market. Automate. Grow.' };
export function meta(path: string, title: string, description: string, absolute = false): Metadata {
  return { title: absolute ? { absolute: title } : title, description, alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: 'TECH172', type: 'website', locale: 'en_IN', images: [OG] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] } };
}
export const crumbs = (...items: [string, string][]) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ...items].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) });
export const siteLd = { '@context': 'https://schema.org', '@graph': [
  { '@type': ['Organization', 'ProfessionalService'], '@id': SITE + '/#org', name: 'TECH172', url: SITE + '/', logo: SITE + '/logo-black.png', slogan: 'Create. Market. Automate. Grow.',
    description: 'Technology, digital marketing, AI automation and creative production in one growth ecosystem.',
    telephone: '+917340879571', address: { '@type': 'PostalAddress', streetAddress: 'Plot No. 337, Industrial Area Phase II', addressLocality: 'Chandigarh', postalCode: '160002', addressCountry: 'IN' },
    contactPoint: { '@type': 'ContactPoint', telephone: '+917340879571', contactType: 'customer service' }, sameAs: SOCIALS.map(s => s[1]) },
  { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'TECH172', publisher: { '@id': SITE + '/#org' } }] };
export const pageLd = (name: string, path: string, desc: string) => ({ '@context': 'https://schema.org', '@type': 'WebPage', name, url: SITE + path, description: desc,
  isPartOf: { '@id': SITE + '/#website' }, about: { '@id': SITE + '/#org' }, publisher: { '@id': SITE + '/#org' } });
const TRICITY = ['Chandigarh', 'Mohali', 'Panchkula', 'Zirakpur'].map(name => ({ '@type': 'City', name }));
export const serviceLd = (name: string, path: string, desc: string, types: string[], local = true) => ({ '@context': 'https://schema.org', '@type': 'Service', name, url: SITE + path, description: desc,
  serviceType: types, provider: { '@id': SITE + '/#org' }, areaServed: local ? TRICITY : [{ '@type': 'Country', name: 'India' }, ...TRICITY] });
