'use client';

import { useEffect, useRef, useState } from 'react';
import { experimental_useObject as useObject } from '@ai-sdk/react';
import { z } from 'zod';
import { CONTENT } from '@/lib/dictionary';
import { LayoutBlockTypeSchema, LayoutRequest, RenderBlock } from '@/lib/schemas';
import { Hero } from './blocks/Hero';
import { DynamicLayout } from './DynamicLayout';
import { StatusBar } from './StatusBar';

const responseSchema = z.array(LayoutBlockTypeSchema);
const messages = CONTENT.generative;

export function Portfolio({ overview }: { overview: RenderBlock[] }) {
    const [saved, setSaved] = useState<RenderBlock[] | null>(null);
    const [notice, setNotice] = useState('');
    const results = useRef<HTMLDivElement>(null);

    const { object, submit, isLoading, clear, stop } = useObject({
        api: '/api/generate-layout',
        schema: responseSchema,
        async fetch(input, init) {
            const response = await fetch(input, init);
            if (response.status === 429) {
                const minutes = Math.max(1, Math.ceil(Number(response.headers.get('Retry-After')) / 60));
                setNotice(`Request limit reached. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`);
            }
            return response;
        },
        onFinish({ object: blocks }) {
            if (!blocks) setNotice(messages.unavailable);
            else if (!blocks.length) setNotice(messages.insufficient);
            else setSaved(blocks);
        },
        onError() {
            setNotice(current => current || messages.unavailable);
        },
    });

    useEffect(() => stop, [stop]);

    // Partial JSON can contain unfinished props. Render only validated blocks.
    const pending = isLoading && object ? object.flatMap(block => {
        const parsed = LayoutBlockTypeSchema.safeParse(block);
        return parsed.success ? [parsed.data] : [];
    }) : [];
    const blocks = isLoading ? pending : saved ?? overview;

    function generate(input: LayoutRequest) {
        if (isLoading) return;
        setNotice('');
        submit(input);
        results.current?.scrollIntoView();
    }

    function reset() {
        clear();
        setNotice('');
        setSaved(null);
        window.scrollTo({ top: 0 });
    }

    return (
        <main className="grow">
            <Hero onGenerate={generate} isGenerating={isLoading} />
            {/* Keep the scroll target reachable even when only a headline has streamed. */}
            <div ref={results} id="portfolio" className="min-h-dvh pt-10 pb-24 scroll-mt-4">
                <StatusBar
                    loading={isLoading}
                    notice={notice}
                    showReset={!!saved || isLoading || !!notice}
                    onReset={reset}
                />
                <div aria-busy={isLoading}>
                    {blocks.length ? <DynamicLayout layout={{ layout: blocks }} /> : isLoading ? (
                        <div aria-hidden="true" className="mx-auto max-w-3xl space-y-4 px-6 motion-safe:animate-pulse">
                            <div className="mb-8 h-9 w-2/3 rounded-lg bg-slate-100" />
                            <div className="h-4 rounded bg-slate-100" />
                            <div className="h-4 w-5/6 rounded bg-slate-100" />
                        </div>
                    ) : (
                        <p className="text-center px-6 text-slate-600">
                            Profile details are temporarily unavailable.{' '}
                            <a href="/resume/johnpino_resume.pdf" className="underline" download>Download my resume</a>
                        </p>
                    )}
                </div>
                {saved && !isLoading && (
                    <p className="text-center text-sm text-slate-500 mt-14">
                        {messages.aiDisclaimer}
                        <a href="/resume/johnpino_resume.pdf" className="underline" download>{messages.aiDisclaimerLink}</a>
                    </p>
                )}
            </div>
        </main>
    );
}
