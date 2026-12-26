import { BRAND } from '@/lib/brand';
import { meta } from '@/lib/seo';
import DivisionPage from '@/components/DivisionPage';
import Packages from '@/components/Packages';
import { DIVISIONS } from '@/lib/data';
export const metadata = meta('/tech172/', `${BRAND} | Technology & Marketing in Chandigarh`, 'Website development, e-commerce, Meta Ads, Google Ads, SEO and performance marketing for businesses in Chandigarh and Tricity, plus monthly growth packages.', true);
export default function Page() { return <DivisionPage d={DIVISIONS[0]}><Packages /></DivisionPage>; }
