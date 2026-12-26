import { BRAND_CREATIVE } from '@/lib/brand';
import { meta } from '@/lib/seo';
import DivisionPage from '@/components/DivisionPage';

import { DIVISIONS } from '@/lib/data';
export const metadata = meta('/creative/', `${BRAND_CREATIVE} | Video, Photo & Audio in Chandigarh`, 'Video production, corporate films, product photography, reels, editing, creative design and audio production in Chandigarh and Tricity.', true);
export default function Page() { return <DivisionPage d={DIVISIONS[2]}></DivisionPage>; }
