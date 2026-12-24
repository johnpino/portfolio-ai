import { Portfolio } from '@/components/Portfolio';
import { getCatalog } from '@/lib/contentful';
import { buildOverview } from '@/lib/portfolio';

export const revalidate = 3600;

export default async function Home() {
    const entries = await getCatalog().catch(error => {
        console.error('Profile catalog unavailable', error instanceof Error ? error.name : 'Unknown error');
        return [];
    });
    return <Portfolio overview={buildOverview(entries)} />;
}
