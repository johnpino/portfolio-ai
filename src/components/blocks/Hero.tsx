import { CONTENT } from '@/lib/dictionary';
import type { LayoutRequest } from '@/lib/schemas';
import { GenerativeInput } from '@/components/GenerativeInput';

const audiences = [
    { key: 'recruiter', label: "I'm a Recruiter", icon: 'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12a24 24 0 0 0 20 0M12 13v3' },
    { key: 'engineer', label: "I'm an Engineer", icon: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16' },
    { key: 'nonTechnical', label: "I'm a Client", icon: 'M3 20V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v15M17 9h3a1 1 0 0 1 1 1v10M1 21h22M7 7h1m4 0h1M7 11h1m4 0h1M9 21v-5h2v5' },
] as const;

interface HeroProps {
    onGenerate: (request: LayoutRequest) => void;
    isGenerating: boolean;
}

export function Hero({ onGenerate, isGenerating }: HeroProps) {
    const { title, role, subtitle, scrollHint } = CONTENT.hero;
    return (
        <section className="mx-auto flex min-h-[min(92svh,52rem)] max-w-5xl flex-col items-center justify-center px-4 text-center">
            <div className="w-full flex-1 flex flex-col justify-center py-14 sm:pt-24">
                <h1 className="text-6xl md:text-8xl font-light tracking-tight leading-tight bg-clip-text text-transparent bg-linear-to-r from-slate-900 to-slate-600">
                    {title}
                </h1>
                <p className="text-xl md:text-2xl font-medium text-slate-700 tracking-wide">{role}</p>
                <div className="mx-auto w-20 h-1 bg-accent-pink mt-7 mb-8 rounded-full" />
                <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto font-light leading-relaxed text-balance">
                    {subtitle}
                </p>
                <GenerativeInput onGenerate={prompt => onGenerate({ prompt })} isGenerating={isGenerating} />
                <div role="group" aria-label="Personalize by audience" className="mt-6 flex flex-wrap justify-center gap-2 sm:gap-3">
                    {audiences.map(({ key, label, icon }) => (
                        <button key={key} type="button" disabled={isGenerating}
                            onClick={() => onGenerate({ audience: key })}
                            className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 border border-slate-200 rounded-full text-xs sm:text-sm font-medium text-slate-700 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-wait">
                            <svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.7"
                                strokeLinecap="round" strokeLinejoin="round" className="size-4">
                                <path d={icon} />
                            </svg>
                            {label}
                        </button>
                    ))}
                </div>
            </div>
            <a href="#portfolio" className="flex flex-col items-center gap-2 text-slate-500 text-sm pb-6 hover:text-rose-600">
                {scrollHint}
                <svg className="size-5 motion-safe:animate-bounce" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="m6 9 6 6 6-6" />
                </svg>
            </a>
        </section>
    );
}
