import type { Settings } from '@/features/settings/settings.schema';

export const settingsFixture: Settings = {
    geminiApiKey: null,

    elevenLabsApiKey: null,

    selectedVoiceId: null,

    selectedVoiceName: null,

    dictionaryId: null,

    dictionaryVersionId: null,

    dictionaryCreationPending: false,

    settingsRevision: 0,

    voiceSettings: {
        stability: 0.5,

        similarity_boost: 0.8,
    },

    deliveryStyle: 'auto',

    deliveryStyles: [
        {
            id: 'auto',
            label: 'تلقائي',
        },
        {
            id: 'calm',
            label: 'هادئ',
        },
        {
            id: 'balanced',
            label: 'متوازن',
        },
        {
            id: 'emotional',
            label: 'مؤثر',
        },
        {
            id: 'energetic',
            label: 'حماسي',
        },
    ],

    builtInTags: [],

    personalTags: [],

    onboarding: {
        geminiConfigured: false,

        elevenLabsConfigured: false,

        voiceSelected: false,

        dictionarySelected: false,

        readyForGeneration: false,
    },

    verification: {
        geminiModelReadAt: null,

        elevenLabsVoicesReadAt: null,
    },

    createdAt: '2026-01-01T00:00:00.000Z',

    updatedAt: '2026-01-01T00:00:00.000Z',
};