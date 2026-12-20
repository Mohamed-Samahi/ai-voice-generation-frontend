import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    updateSettingsSchema,
    settingsSchema,
} from '@/features/settings/settings.schema';

import { settingsFixture } from '../fixtures/settings';

describe('Recording preferences', () => {
    it('supports all five delivery styles', () => {
        const styles = [
            'auto',
            'calm',
            'balanced',
            'emotional',
            'energetic',
        ];

        for (const deliveryStyle of styles) {
            expect(
                updateSettingsSchema.safeParse({
                    deliveryStyle,
                }).success,
            ).toBe(true);
        }
    });

    it('rejects unsupported delivery styles', () => {
        expect(
            updateSettingsSchema.safeParse({
                deliveryStyle: 'whispering',
            }).success,
        ).toBe(false);
    });

    it('rejects invalid stability values', () => {
        expect(
            updateSettingsSchema.safeParse({
                voiceSettings: {
                    stability: 1.5,
                },
            }).success,
        ).toBe(false);
    });

    it('preserves required personal tags', () => {
        const settings = settingsSchema.parse({
            ...settingsFixture,

            personalTags: [
                {
                    id: 'tag-1',
                    label: 'reverent',
                    requiredByDefault: true,
                },
            ],
        });

        expect(
            settings.personalTags[0].requiredByDefault,
        ).toBe(true);
    });

    it('rejects an empty settings update', () => {
        expect(
            updateSettingsSchema.safeParse({}).success,
        ).toBe(false);
    });

    it('rejects unsupported configuration fields', () => {
        expect(
            updateSettingsSchema.safeParse({
                model: 'custom-model',
            }).success,
        ).toBe(false);
    });
});