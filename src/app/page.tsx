import { Portfolio } from '@/components/Portfolio';
import { getCatalog } from '@/lib/contentful';
import { buildOverview } from '@/lib/portfolio';

export const revalidate = 3600;

export default async function Home() {
    // Let ISR keep the last successful page if Contentful fails during regeneration.
    const entries = await getCatalog();
    return <Portfolio overview={buildOverview(entries)} />;
}
