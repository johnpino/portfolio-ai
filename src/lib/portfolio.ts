import type { CatalogEntry } from './contentful';
import { getProjectBySlug } from './projects';
import type { RenderBlock, Selection } from './schemas';

type ReferenceBlock = Extract<Selection, { entryIds: string[] }>['type'];

const sources: Record<ReferenceBlock, CatalogEntry['type']> = {
    'quick-resume': 'bio',
    'skills-grid': 'skill',
    'career-timeline': 'experience',
    education: 'education',
    certification: 'certification',
    'case-studies-list': 'project',
    'code-insight': 'code',
};

const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function dates(entry: CatalogEntry) {
    const from = entry.timeFrom && month.format(new Date(entry.timeFrom));
    const to = entry.timeTo && month.format(new Date(entry.timeTo));
    if (from && to) return `${from} – ${to}`;
    if (entry.type === 'experience' && from) return `Since ${from}`;
    return from || to || null;
}

function skill(entry: CatalogEntry) {
    const evidence = entry.summary ?? entry.content;
    return {
        id: entry.id,
        name: entry.title,
        role: null,
        level: null,
        since: entry.timeFrom?.slice(0, 4) ?? null,
        lastUsed: entry.timeTo?.slice(0, 4) ?? null,
        evidence: evidence && !/^years of experience with /i.test(evidence) ? evidence : null,
        tags: entry.stack.filter(tag => tag.toLowerCase() !== entry.title.toLowerCase()),
    };
}

function project(entry: CatalogEntry) {
    const local = entry.slug && getProjectBySlug(entry.slug);
    return {
        title: entry.title,
        description: entry.summary ?? entry.content ?? '',
        tags: entry.stack,
        link: local ? `/projects/${local.slug}` : entry.links.find(url => /^https:\/\//i.test(url)) ?? null,
    };
}

export function resolveBlock(selection: Selection, catalog: Map<string, CatalogEntry>, id: string): RenderBlock | null {
    if (selection.type === 'headline') {
        return { id, type: 'headline', props: { text: selection.text, size: 'xl', align: 'center' } };
    }
    if (selection.type === 'simple-text-block') {
        return { id, type: selection.type, props: { title: selection.title, content: selection.text } };
    }

    const entries: CatalogEntry[] = [];
    for (const key of new Set(selection.entryIds)) {
        const entry = catalog.get(key);
        if (entry?.type === sources[selection.type]) entries.push(entry);
    }
    if (!entries.length) return null;

    const first = entries[0];
    switch (selection.type) {
        case 'quick-resume':
            return {
                id, type: selection.type,
                props: { summary: first.content ?? first.summary ?? first.title, experience: [], education: null },
            };
        case 'skills-grid':
            return { id, type: selection.type, props: { title: 'Skills', skills: entries.map(skill) } };
        case 'career-timeline':
        case 'education':
        case 'certification': {
            const title = {
                'career-timeline': 'Work history',
                education: 'Education',
                certification: 'Certifications',
            }[selection.type];
            const items = entries.map(entry => ({
                title: entry.orgRole ?? entry.title,
                year: dates(entry),
                company: entry.orgName ?? null,
                description: entry.type === 'experience' ? entry.summary ?? entry.content ?? '' : '',
            }));
            return { id, type: 'career-timeline', props: { title, items } };
        }
        case 'case-studies-list':
            return { id, type: selection.type, props: { title: 'Featured work', projects: entries.map(project) } };
        case 'code-insight': {
            const sample = first.samples[0];
            if (!sample) return null;
            return {
                id, type: selection.type,
                props: {
                    title: sample.title, language: sample.language ?? null,
                    code: sample.code, caption: sample.notes || null,
                },
            };
        }
    }
}

export function buildOverview(entries: CatalogEntry[]): RenderBlock[] {
    const catalog = new Map(entries.map(entry => [entry.id, entry]));
    const sections: ReferenceBlock[] = [
        'quick-resume', 'skills-grid', 'career-timeline', 'education', 'certification', 'case-studies-list',
    ];
    return sections.flatMap(type => {
        const matching = entries.filter(entry => entry.type === sources[type]);
        if (type === 'skills-grid' || type === 'case-studies-list') {
            matching.sort((a, b) => b.priority - a.priority || a.title.localeCompare(b.title));
        } else {
            matching.sort((a, b) => (b.timeFrom ?? '').localeCompare(a.timeFrom ?? ''));
        }
        const selected = type === 'skills-grid' ? matching.slice(0, 6) : matching;
        if (type === 'skills-grid') {
            // Group detailed cards ahead of compact ones within a priority tier.
            selected.sort((a, b) => b.priority - a.priority || b.stack.length - a.stack.length);
        }
        return resolveBlock({ type, entryIds: selected.map(entry => entry.id) }, catalog, type) ?? [];
    });
}
