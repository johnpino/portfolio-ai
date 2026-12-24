import { openai } from '@ai-sdk/openai';
import { streamObject, type LanguageModelUsage } from 'ai';
import type { CatalogEntry } from './contentful';
import { resolveBlock } from './portfolio';
import { layoutPrompt, SYSTEM_PROMPT } from './prompts';
import { LayoutBlockTypeSchema, LayoutRequest, SelectionSchema } from './schemas';

const defaultModel = 'gpt-5.4-mini';

// Standard USD per million tokens. Other models have different prices.
function estimatedCost(model: string, usage: LanguageModelUsage) {
    if (model !== defaultModel || usage.inputTokens == null || usage.outputTokens == null) return null;
    const cached = usage.cachedInputTokens ?? 0;
    return ((usage.inputTokens - cached) * 0.75 + cached * 0.075 + usage.outputTokens * 4.50) / 1_000_000;
}

export async function* generateBlocks(entries: CatalogEntry[], request: LayoutRequest, signal: AbortSignal, started: number) {
    const model = process.env.OPENAI_LAYOUT_MODEL || defaultModel;
    const catalog = new Map(entries.map(entry => [entry.id, entry]));
    const result = streamObject({
        model: openai.responses(model),
        providerOptions: { openai: { strictJsonSchema: true, store: false } },
        system: SYSTEM_PROMPT,
        prompt: layoutPrompt(entries, request),
        schema: SelectionSchema,
        output: 'array',
        abortSignal: signal,
        maxRetries: 0,
        maxOutputTokens: 2500,
        onError: () => { /* Errors are handled through fullStream below. */ },
    });

    let processed = 0;
    let firstBlockMs: number | undefined;
    let complete = false;
    // In array mode every object event is the cumulative list of complete elements.
    for await (const event of result.fullStream) {
        if (event.type === 'error') throw event.error;
        if (event.type === 'object') {
            while (processed < event.object.length) {
                const selection = SelectionSchema.parse(event.object[processed++]);
                const block = resolveBlock(selection, catalog, `block-${processed}`);
                if (block) {
                    firstBlockMs ??= Date.now() - started;
                    yield LayoutBlockTypeSchema.parse(block);
                }
            }
        }
        if (event.type === 'finish') {
            console.info('Portfolio generation', {
                model, firstBlockMs, durationMs: Date.now() - started,
                finish: event.finishReason, usage: event.usage,
                estimatedUsd: estimatedCost(model, event.usage),
            });
            complete = event.finishReason === 'stop';
        }
    }
    if (!complete) throw new Error('Incomplete generation');
    // The SDK separately validates the final JSON, including its closing delimiters.
    await result.object;
}
