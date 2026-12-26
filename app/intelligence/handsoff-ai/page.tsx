import HandsOffLanding from '@/components/HandsOffLanding';
import JsonLd from '@/components/JsonLd';
import TrackView from '@/components/TrackView';
import { BRAND_INTELLIGENCE } from '@/lib/brand';
import { HANDSOFF_MODULES, HANDSOFF_PATH } from '@/lib/handsoff';
import { SITE, crumbs, meta, pageLd } from '@/lib/seo';

const title = 'HandsOff.ai – WhatsApp AI CRM | Tech 172 Intelligence';
const description = 'HandsOff.ai is the WhatsApp AI CRM from Tech 172 Intelligence. Capture every WhatsApp lead, score buying intent, automate follow-ups and give sales a prioritised pipeline.';

export const metadata = meta(HANDSOFF_PATH, title, description, true);

const softwareLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'HandsOff.ai',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: SITE + HANDSOFF_PATH,
  description,
  featureList: HANDSOFF_MODULES.map(item => item.name),
  provider: { '@id': SITE + '/intelligence/#division' },
  publisher: { '@id': SITE + '/#org' },
  brand: { '@type': 'Brand', name: 'HandsOff.ai' },
  isPartOf: { '@id': SITE + '/#website' },
  audience: { '@type': 'BusinessAudience', name: BRAND_INTELLIGENCE },
};

export default function Page() {
  return <>
    <JsonLd data={[pageLd(title, HANDSOFF_PATH, description), softwareLd, crumbs([BRAND_INTELLIGENCE, '/intelligence/'], ['HandsOff.ai', HANDSOFF_PATH])]} />
    <TrackView name="HandsOff.ai" category="Product" />
    <HandsOffLanding />
  </>;
}
