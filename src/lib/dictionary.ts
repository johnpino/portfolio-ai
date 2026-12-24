// This dictionary centralizes all static text content.
// Structure is designed to mirror a potential future CMS content model (e.g., Contentful).

export const CONTENT = {
    global: {
        downloadCV: "Download Resume",
        email: "iam@johnpino.me",
    },
    hero: {
        title: "John Pino",
        role: "Frontend Technical Lead",
        subtitle: "Building scalable, composable web ecosystems and redefining engineering workflows with Artificial Intelligence.",
        scrollHint: "Explore my work",
    },
    generative: {
        placeholderDefault: "Ask about my experience…",
        placeholderGenerating: "Personalizing your view…",
        aiDisclaimer: "Personalized with AI. ",
        aiDisclaimerLink: "Download the official resume.",
        statusMessage: "Personalizing your view…",
        unavailable: "Personalization is temporarily unavailable. Please try again later.",
        insufficient: "The published profile doesn’t have enough information to answer that. Try asking about another skill or role.",
    },
    skills: {
        sectionTitle: "Technical Arsenal",
        labels: {
            since: "Since",
            viewProject: "View Project",
        },
        roles: {
            core: {
                label: "Core Skill",
                tooltip: "Central to my daily work and expertise.",
            },
            supporting: {
                label: "Supporting Skill",
                tooltip: "Used frequently to support core technologies.",
            },
            complementary: {
                label: "Complementary Skill",
                tooltip: "Adds value but not a primary focus.",
            },
            default: {
                label: "Skill",
                tooltip: "A skill I possess.",
            },
        },
        levels: {
            expert: {
                label: "Expert",
                tooltip: "Deep capability, able to solve complex architectural problems.",
            },
            advanced: {
                label: "Advanced",
                tooltip: "Solid day-to-day autonomy and complex implementation.",
            },
            comfortable: {
                label: "Comfortable",
                tooltip: "Comfortable working with occasional reference.",
            },
            default: {
                label: "Proficient",
                tooltip: "Capable of using this skill.",
            },
        },
    },
    caseStudies: {
        sectionTitle: "Featured Work",
        viewProjectWithArrow: "View Project →",
        viewSolution: "View Solution",
    },
    projectDetail: {
        backToPortfolio: "← Back to Portfolio",
        challengeTitle: "The Challenge",
        solutionTitle: "The Solution (Added Value)",
        impactTitle: "The Impact",
        techStackTitle: "Technologies Used",
    },
    arsenal: {
        quickResume: {
            summaryTitle: "Professional Summary",
            historyTitle: "Work History",
            educationTitle: "Education",
        },
        problemSolution: {
            problemLabel: "The Problem",
            solutionLabel: "The Solution",
        },
        codeInsight: {
            configLabel: "Config:",
        },
        careerTimeline: {
            at: "at",
        },
    },
};
