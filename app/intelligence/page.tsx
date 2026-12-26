import { BRAND_INTELLIGENCE } from '@/lib/brand';
import { meta } from '@/lib/seo';
import DivisionPage from '@/components/DivisionPage';

import { DIVISIONS } from '@/lib/data';
export const metadata = meta('/intelligence/', `${BRAND_INTELLIGENCE} | AI & Automation`, 'AI sales executives, WhatsApp Business API, WhatsApp automation, lead qualification, smart CRM and business process automation from Chandigarh.', true);
export default function Page() { return <DivisionPage d={DIVISIONS[1]}></DivisionPage>; }
