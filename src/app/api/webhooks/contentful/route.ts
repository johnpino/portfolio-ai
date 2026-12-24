import { verifyRequest } from '@contentful/node-apps-toolkit';
import { revalidatePath, revalidateTag } from 'next/cache';
import { CATALOG_TAG } from '@/lib/contentful';

const changes = new Set([
    'ContentManagement.Entry.publish',
    'ContentManagement.Entry.unpublish',
    'ContentManagement.Entry.delete',
]);

export async function POST(request: Request) {
    const secret = process.env.CONTENTFUL_WEBHOOK_SECRET;
    if (!secret) return Response.json({ error: 'Webhook unavailable' }, { status: 503 });

    const body = await request.text();
    const headers = Object.fromEntries(request.headers.entries());
    const canonical = { path: '/api/webhooks/contentful', headers, method: 'POST' as const, body };
    try {
        if (!verifyRequest(secret, canonical)) {
            return Response.json({ error: 'Invalid signature' }, { status: 401 });
        }
    } catch {
        return Response.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const topic = headers['x-contentful-topic'];
    if (topic && !changes.has(topic)) return Response.json({ revalidated: false });
    try {
        const entry = JSON.parse(body);
        if (!entry?.id && !entry?.sys?.id) throw new Error();
    } catch {
        return Response.json({ error: 'Missing entry ID' }, { status: 400 });
    }

    revalidateTag(CATALOG_TAG, { expire: 0 });
    revalidatePath('/');
    return Response.json({ revalidated: true });
}
