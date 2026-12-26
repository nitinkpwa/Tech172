import type { Metadata } from 'next';
import { CONTACT, SOCIALS } from './data';
import { BRAND, BRAND_ALT, BRAND_CREATIVE, BRAND_INTELLIGENCE, BRAND_TAGLINE, LEGAL_NAME } from './brand';

export const SITE = 'https://tech172.com';
const OG = { url: '/og.png', width: 1200, height: 630, alt: `${BRAND}: ${BRAND_TAGLINE}` };

export function meta(path: string, title: string, description: string, absolute = false): Metadata {
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: BRAND, type: 'website', locale: 'en_IN', images: [OG] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] },
  };
}

export const crumbs = (...items: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ...items].map(([name, p], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: SITE + p,
  })),
});

const TRICITY = ['Chandigarh', 'Mohali', 'Panchkula', 'Zirakpur'].map(name => ({ '@type': 'City', name }));

const orgAddress = {
  '@type': 'PostalAddress',
  streetAddress: 'Plot No. 337, Industrial Area Phase II',
  addressLocality: 'Chandigarh',
  postalCode: '160002',
  addressCountry: 'IN',
};

const divisionNode = (id: string, name: string, path: string, description: string) => ({
  '@type': 'Organization',
  '@id': SITE + id,
  name,
  url: SITE + path,
  parentOrganization: { '@id': SITE + '/#org' },
  description,
});

export const siteLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Organization', 'ProfessionalService'],
      '@id': SITE + '/#org',
      name: BRAND,
      legalName: LEGAL_NAME,
      alternateName: BRAND_ALT,
      url: SITE + '/',
      logo: SITE + '/logo-black.png',
      image: SITE + '/og.png',
      slogan: BRAND_TAGLINE,
      description: 'Technology, digital marketing, AI automation and creative production in one growth ecosystem.',
      telephone: '+917340879571',
      address: orgAddress,
      areaServed: [{ '@type': 'Country', name: 'India' }, ...TRICITY],
      hasMap: CONTACT.map,
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer service',
          telephone: '+917340879571',
          availableLanguage: ['en', 'hi'],
        },
        {
          '@type': 'ContactPoint',
          contactType: 'sales',
          url: 'https://wa.me/917658886030',
          availableLanguage: ['en', 'hi'],
        },
      ],
      sameAs: SOCIALS.map(s => s[1]),
      subOrganization: [
        { '@id': SITE + '/tech172/#division' },
        { '@id': SITE + '/intelligence/#division' },
        { '@id': SITE + '/creative/#division' },
      ],
    },
    divisionNode(
      '/tech172/#division',
      BRAND,
      '/tech172/',
      'Technology and digital marketing division of Tech 172.',
    ),
    divisionNode(
      '/intelligence/#division',
      BRAND_INTELLIGENCE,
      '/intelligence/',
      'AI, WhatsApp automation and CRM division of Tech 172.',
    ),
    divisionNode(
      '/creative/#division',
      BRAND_CREATIVE,
      '/creative/',
      'Video, photography and audio production division of Tech 172.',
    ),
    {
      '@type': 'WebSite',
      '@id': SITE + '/#website',
      url: SITE + '/',
      name: BRAND,
      publisher: { '@id': SITE + '/#org' },
    },
  ],
};

export const pageLd = (name: string, path: string, desc: string) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name,
  url: SITE + path,
  description: desc,
  isPartOf: { '@id': SITE + '/#website' },
  about: { '@id': SITE + '/#org' },
  publisher: { '@id': SITE + '/#org' },
});

export const aboutPageLd = (desc: string) => ({
  ...pageLd(`About ${BRAND}`, '/about/', desc),
  '@type': ['WebPage', 'AboutPage'],
});

export const contactPageLd = (desc: string) => ({
  ...pageLd(`Contact ${BRAND}`, '/contact/', desc),
  '@type': ['WebPage', 'ContactPage'],
  mainEntity: { '@id': SITE + '/#org' },
});

export const serviceLd = (name: string, path: string, desc: string, types: string[], local = true) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name,
  url: SITE + path,
  description: desc,
  serviceType: types,
  provider: { '@id': SITE + '/#org' },
  areaServed: local ? TRICITY : [{ '@type': 'Country', name: 'India' }, ...TRICITY],
});