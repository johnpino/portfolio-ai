import { z } from 'zod';

export const CATALOG_TAG = 'public-portfolio';

const reference = z.object({ sys: z.object({ id: z.string() }) });
const visibility = z.literal('public');
const text = z.string().trim().min(1);
const fieldsSchema = z.object({
    status: visibility,
    sensitivity: visibility,
    type: z.enum(['bio', 'skill', 'experience', 'education', 'certification', 'project', 'code']),
    title: text,
    slug: text.optional(),
    summary: text.optional(),
    content: text.optional(),
    priority: z.number().default(1),
    stack: z.array(text).default([]),
    tags: z.array(text).default([]),
    audience: z.array(text).default([]),
    highlights: z.array(text).default([]),
    links: z.array(z.string()).default([]),
    orgName: text.optional(),
    orgRole: text.optional(),
    timeFrom: z.iso.date().optional(),
    timeTo: z.iso.date().optional(),
    codeSamples: z.array(reference).default([]),
});

const entrySchema = z.object({
    sys: z.object({ id: text, contentType: reference }),
    fields: z.unknown(),
});

const sampleSchema = z.object({
    title: text,
    language: text.optional(),
    code: text,
    notes: z.string().optional(),
    status: visibility.optional(),
    sensitivity: visibility.optional(),
});

const pageSchema = z.object({
    total: z.number().int().nonnegative(),
    items: z.array(entrySchema),
    includes: z.object({ Entry: z.array(entrySchema).optional() }).optional(),
});

export type CatalogEntry = Omit<z.infer<typeof fieldsSchema>, 'status' | 'sensitivity' | 'codeSamples'> & {
    id: string;
    samples: z.infer<typeof sampleSchema>[];
};

export function normalizePage(data: unknown) {
    const page = pageSchema.parse(data);
    const samples = new Map<string, z.infer<typeof sampleSchema>>();
    for (const entry of page.includes?.Entry ?? []) {
        if (entry.sys.contentType.sys.id !== 'codeSample') continue;
        const sample = sampleSchema.safeParse(entry.fields);
        if (sample.success) samples.set(entry.sys.id, sample.data);
    }

    const entries: CatalogEntry[] = [];
    for (const entry of page.items) {
        if (entry.sys.contentType.sys.id !== 'ragItem') continue;
        const fields = fieldsSchema.safeParse(entry.fields);
        if (!fields.success) continue;
        const { codeSamples, ...item } = fields.data;
        entries.push({
            ...item,
            id: entry.sys.id,
            samples: codeSamples.flatMap(link => samples.get(link.sys.id) ?? []),
        });
    }
    return { entries, total: page.total, count: page.items.length };
}

export async function getCatalog(): Promise<CatalogEntry[]> {
    const { CONTENTFUL_SPACE_ID: space, CONTENTFUL_ACCESS_TOKEN: token, CONTENTFUL_ENVIRONMENT = 'master' } = process.env;
    if (!space || !token) throw new Error('Contentful is not configured');

    // Use the Delivery API so Next can share tagged data between the page and POST handler.
    const url = new URL(`https://cdn.contentful.com/spaces/${space}/environments/${CONTENTFUL_ENVIRONMENT}/entries`);
    url.search = new URLSearchParams({
        content_type: 'ragItem',
        'fields.status': 'public',
        'fields.sensitivity': 'public',
        include: '1',
        order: 'sys.id',
        limit: '100',
    }).toString();

    const catalog: CatalogEntry[] = [];
    let skip = 0;
    while (true) {
        url.searchParams.set('skip', String(skip));
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
            next: { tags: [CATALOG_TAG], revalidate: 3600 },
            signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error(`Contentful returned ${response.status}`);
        const page = normalizePage(await response.json());
        catalog.push(...page.entries);
        skip += page.count;
        if (skip >= page.total) return catalog;
        if (!page.count) throw new Error('Incomplete Contentful catalog');
    }
}
