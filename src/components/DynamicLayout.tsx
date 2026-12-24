import React from 'react';
import { LayoutConfig, BlockType } from '@/types/layout';
import { SkillsGrid } from './blocks/SkillsGrid';
import { CaseStudies } from './blocks/CaseStudies';
import { Headline } from './blocks/Headline';
import { SystemMetrics } from './blocks/SystemMetrics';
import { QuickResume } from './blocks/QuickResume';
import { CodeInsight } from './blocks/CodeInsight';
import { ProblemSolution } from './blocks/ProblemSolution';
import { Testimonial } from './blocks/Testimonial';
import { CareerTimeline } from './blocks/CareerTimeline';
import { TechStackEcosystem } from './blocks/TechStackEcosystem';
import { Gallery } from './blocks/Gallery';
import { SimpleTextBlock } from './blocks/SimpleTextBlock';

// Map string types to actual React components
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BLOCK_COMPONENTS: Record<BlockType, React.FC<any>> = {
    'skills-grid': SkillsGrid,
    'case-studies-list': CaseStudies,
    'headline': Headline,
    'system-metrics': SystemMetrics,
    'quick-resume': QuickResume,
    'code-insight': CodeInsight,
    'problem-solution': ProblemSolution,
    'testimonial': Testimonial,
    'career-timeline': CareerTimeline,
    'tech-ecosystem': TechStackEcosystem,
    'gallery': Gallery,
    'simple-text-block': SimpleTextBlock,
};

interface DynamicLayoutProps {
    layout: LayoutConfig;
}

export const DynamicLayout: React.FC<DynamicLayoutProps> = ({ layout }) => {
    return (
        <div className="flex flex-col gap-16 md:gap-24 motion-safe:*:transition-opacity motion-safe:*:duration-300 motion-safe:starting:*:opacity-0">
            {layout.layout.map(block => {
                const Component = BLOCK_COMPONENTS[block.type];
                return Component ? <Component key={block.id} {...block.props} /> : null;
            })}
        </div>
    );
};
