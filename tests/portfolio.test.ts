import assert from 'node:assert/strict';
import test from 'node:test';
import { POST } from '../src/app/api/generate-layout/route';
import Home from '../src/app/page';
import { normalizePage } from '../src/lib/contentful';
import { buildOverview, resolveBlock } from '../src/lib/portfolio';
import { LayoutRequestSchema, PortfolioLayoutSchema, SelectionSchema } from '../src/lib/schemas';

process.env.CONTENTFUL_ACCESS_TOKEN = 'test';
process.env.CONTENTFUL_SPACE_ID = 'test';

function item(id: string, type: string, fields: Record<string, unknown> = {}) {
    return {
        sys: { id, contentType: { sys: { id: 'ragItem' } } },
        fields: { title: id, type, status: 'public', sensitivity: 'public', ...fields },
    };
}

const items = [
    item('bio', 'bio', { content: 'Profile summary' }),
    item('low', 'skill', { priority: 2 }),
    item('high', 'skill', { priority: 5 }),
    item('older', 'experience', { timeFrom: '2017-02-01', timeTo: '2019-01-01' }),
    item('recent', 'experience', { timeFrom: '2022-01-01', orgRole: 'Lead', orgName: 'Acme' }),
    item('degree', 'education'),
    item('cert', 'certification'),
    item('hidden', 'project', { sensitivity: 'private' }),
    item('draft', 'skill', { status: 'draft' }),
    item('invalid', 'skill', { title: '' }),
];
const page = { total: items.length, items };
const { entries } = normalizePage(page);
const catalog = new Map(entries.map(entry => [entry.id, entry]));

test('homepage propagates catalog failures to ISR and renders the next successful refresh', async t => {
    const fetchPage = t.mock.method(globalThis, 'fetch', async () => Response.json(page));
    fetchPage.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
    await assert.rejects(Home(), /Contentful returned 503/);

    const refreshed = await Home();
    assert.deepEqual(refreshed.props.overview, buildOverview(entries));
});

test('only public valid entries contribute to the ordered overview', () => {
    assert.equal(entries.length, 7);
    const layout = buildOverview(entries);
    PortfolioLayoutSchema.parse({ layout });
    assert.deepEqual(layout.map(block => block.id), [
        'quick-resume', 'skills-grid', 'career-timeline', 'education', 'certification',
    ]);
    const [, skills, jobs] = layout;
    assert.ok(skills.type === 'skills-grid' && jobs.type === 'career-timeline');
    assert.deepEqual(skills.props.skills.map(s => s.name), ['high', 'low']);
    assert.equal(skills.props.skills[0].level, null);
    assert.deepEqual(jobs.props.items.map(job => job.title), ['Lead', 'older']);
    assert.equal(jobs.props.items[0].company, 'Acme');
    assert.equal(jobs.props.items[1].company, null);
});

test('project links require a public entry and a known slug or HTTPS URL', () => {
    const projects = [
        item('project', 'project', { slug: 'dynamic-portfolio-generator' }),
        item('unlinked', 'project', { links: ['javascript:invalid'] }),
    ];
    const [block] = buildOverview(normalizePage({ total: 2, items: projects }).entries);
    assert.ok(block.type === 'case-studies-list');
    assert.equal(block.props.projects[0].link, '/projects/dynamic-portfolio-generator');
    assert.equal(block.props.projects[1].link, null);
});

test('code blocks only expose samples linked to public profile entries', () => {
    const code = item('snippet', 'code', {
        codeSamples: [{ sys: { id: 'missing' } }, { sys: { id: 'private' } }, { sys: { id: 'published' } }],
    });
    const samples = ['private', 'published', 'unlinked'].map(id => ({
        sys: { id, contentType: { sys: { id: 'codeSample' } } },
        fields: { title: id, code: id, sensitivity: id === 'private' ? 'private' : 'public' },
    }));
    const result = normalizePage({ total: 1, items: [code], includes: { Entry: samples } });
    assert.deepEqual(result.entries[0].samples.map(sample => sample.code), ['published']);
});

test('resolving references preserves order, filters invented, duplicate and wrong-type IDs', () => {
    const block = resolveBlock({
        type: 'skills-grid', entryIds: ['low', 'unknown', 'recent', 'low', 'high'],
    }, catalog, 'skills');
    assert.ok(block?.type === 'skills-grid');
    assert.deepEqual(block.props.skills.map(s => s.id), ['low', 'high']);
    assert.equal(resolveBlock({ type: 'case-studies-list', entryIds: ['hidden'] }, catalog, 'p'), null);
    assert.equal(SelectionSchema.safeParse({ type: 'career-timeline', entryIds: ['recent'], company: 'Other' }).success, false);
});

test('requests accept exactly one known audience or a nonblank prompt of up to 800 characters', () => {
    for (const audience of ['recruiter', 'engineer', 'nonTechnical']) LayoutRequestSchema.parse({ audience });
    LayoutRequestSchema.parse({ prompt: 'x'.repeat(800) });
    for (const body of [{}, { prompt: ' ' }, { prompt: 'x'.repeat(801) }, { audience: 'unknown' },
        { audience: 'recruiter', prompt: 'hi' }]) {
        assert.equal(LayoutRequestSchema.safeParse(body).success, false);
    }
});

function modelResponse(elements: unknown[], incomplete = false) {
    const chunks = [
        { type: 'response.output_text.delta', item_id: 'msg', delta: JSON.stringify({ elements }) },
        {
            type: incomplete ? 'response.incomplete' : 'response.completed',
            response: {
                incomplete_details: incomplete ? { reason: 'max_output_tokens' } : null,
                usage: { input_tokens: 10, output_tokens: 20 },
            },
        },
    ];
    return new Response(chunks.map(chunk => 'data: ' + JSON.stringify(chunk) + '\n\n').join(''), {
        headers: { 'Content-Type': 'text/event-stream' },
    });
}

test('route validates before quota, calls only OpenAI once, and handles empty and failed generations', async t => {
    process.env.OPENAI_API_KEY = 'test';
    const requests: string[] = [];
    t.mock.method(globalThis, 'fetch', async (url: string | URL, init: RequestInit) => {
        if (String(url).startsWith('https://cdn.contentful.com/')) return Response.json(page);
        assert.equal(String(url), 'https://api.openai.com/v1/responses');
        const body = String(init.body);
        requests.push(body);
        assert.ok(!body.includes('hidden'));
        assert.equal(JSON.parse(body).text.format.strict, true);
        if (requests.length === 2) return modelResponse([]);
        if (requests.length === 3) return new Response('Unavailable', { status: 503 });
        return modelResponse([
            { type: 'headline', text: 'Profile' },
            { type: 'career-timeline', entryIds: ['recent'] },
        ], body.includes('Interrupt'));
    });

    const submit = (body: string) => POST(new Request('http://localhost/api/generate-layout', { method: 'POST', body }));
    assert.equal((await submit('{')).status, 400);
    assert.equal((await submit('{}')).status, 400);
    assert.equal(requests.length, 0);
    const response = await submit('{"audience":"engineer"}');
    const blocks = await response.json();
    assert.equal(blocks.length, 2);
    assert.equal(blocks[1].props.items[0].company, 'Acme');
    assert.equal(requests.length, 1);
    assert.deepEqual(await (await submit('{"prompt":"Missing"}')).json(), []);
    assert.equal((await submit('{"prompt":"Failure"}')).status, 503);
    assert.equal(requests.length, 3);
    for (const audience of ['recruiter', 'nonTechnical']) {
        const view = await submit(JSON.stringify({ audience }));
        assert.equal((await view.json()).length, 2);
    }
    const limit = await submit('{"prompt":"One more"}');
    assert.equal(limit.status, 429);
    assert.ok(Number(limit.headers.get('Retry-After')) > 0);
    assert.equal(requests.length, 5);

    const interrupted = await POST(new Request('http://localhost/api/generate-layout', {
        method: 'POST', headers: { 'x-real-ip': '192.0.2.1' }, body: '{"prompt":"Interrupt"}',
    }));
    await assert.rejects(interrupted.json(), /Incomplete generation/);
});
