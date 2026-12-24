import { getCatalog } from '@/lib/contentful';
import { generateBlocks } from '@/lib/openai';
import { LayoutRequestSchema } from '@/lib/schemas';

const windowMs = 10 * 60 * 1000;
const maxRequests = 5;
const buckets = new Map<string, { count: number; resetAt: number }>();

function retryAfter(request: Request) {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim()
        || request.headers.get('x-real-ip') || 'unknown';
    const now = Date.now();
    for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key);
    }
    const bucket = buckets.get(ip) ?? { count: 0, resetAt: now + windowMs };
    if (bucket.count >= maxRequests) return Math.ceil((bucket.resetAt - now) / 1000);
    bucket.count++;
    buckets.set(ip, bucket);
    return 0;
}

function unavailable() {
    return Response.json({ error: 'Personalization is temporarily unavailable.' }, { status: 503 });
}

export async function POST(request: Request) {
    const started = Date.now();
    const input = LayoutRequestSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) {
        return Response.json({ error: 'Provide one audience or a prompt of 1–800 characters.' }, { status: 400 });
    }
    const wait = retryAfter(request);
    if (wait) {
        return Response.json({ error: 'Too many requests.' }, {
            status: 429, headers: { 'Retry-After': String(wait) },
        });
    }

    try {
        const entries = await getCatalog();
        if (!entries.length || !process.env.OPENAI_API_KEY) return unavailable();

        const cancel = new AbortController();
        const signal = AbortSignal.any([request.signal, cancel.signal, AbortSignal.timeout(45000)]);
        const blocks = generateBlocks(entries, input.data, signal, started);
        // Wait for the first block so upstream failures can still return an HTTP error.
        const first = await blocks.next();
        if (first.done) return Response.json([]);

        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(encoder.encode('[' + JSON.stringify(first.value)));
            },
            async pull(controller) {
                const next = await blocks.next();
                if (next.done) {
                    controller.enqueue(encoder.encode(']'));
                    controller.close();
                } else {
                    controller.enqueue(encoder.encode(',' + JSON.stringify(next.value)));
                }
            },
            cancel() {
                cancel.abort();
                return blocks.return().then(() => undefined);
            },
        });
        return new Response(stream, {
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
        });
    } catch (error) {
        console.error('Portfolio generation unavailable', error instanceof Error ? error.name : 'Unknown error');
        return unavailable();
    }
}
