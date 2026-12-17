import { meta } from '@/lib/seo';
import DivisionPage from '@/components/DivisionPage';
import Packages from '@/components/Packages';
import { DIVISIONS } from '@/lib/data';
export const metadata = meta('/tech172/', 'TECH172 | Technology & Marketing', 'Website development, e-commerce, Meta Ads, Google Ads, SEO and performance marketing, plus monthly growth packages.', true);
export default function Page() { return <DivisionPage d={DIVISIONS[0]}><Packages /></DivisionPage>; }
