import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ScriptEditor } from '@/features/studio/script-editor';
import { GenerationPreviewDialog } from '@/features/studio/generation-preview';
import { narrationInputSchema, type GenerationInput } from '@/features/studio/studio.schema';
import { settingsFixture } from '../fixtures/settings';

const parts = { title: 'الأمانة', hadeeth: 'عَنْ عَدِيِّ بْنِ عَمِيرَةَ الْكِنْدِيِّ رَضِيَ اللَّهُ عَنْهُ، قَالَ: سَمِعْتُ رَسُولَ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ يَقُولُ: «مَنِ اسْتَعْمَلْنَاهُ».', text: 'الشرح' };

describe('Structured narration', () => {
    it('validates the combined length and requires a Hadeeth', () => {
        const size = [parts.title, parts.hadeeth, parts.text].join('\n').length;
        expect(narrationInputSchema(size).parse(parts)).toEqual(parts);
        expect(narrationInputSchema(size - 1).safeParse(parts).success).toBe(false);
        expect(narrationInputSchema(size).safeParse({ ...parts, hadeeth: '' }).success).toBe(false);
        expect(narrationInputSchema(size).safeParse({ ...parts, title: '', text: '' }).success).toBe(true);
    });

    it('separates the three fields and keeps their original tashkeel', () => {
        const submit = vi.fn();
        function Editor() {
            const [input, setInput] = useState<GenerationInput>({
                title: '', hadeeth: '', text: '', deliveryStyle: 'auto', requiredTagIds: [],
            });
            return (
                <ScriptEditor input={input} settings={settingsFixture} limit={1000}
                    pending={false} onChange={setInput} onSettings={vi.fn()}
                    onPreview={() => submit(input)} />
            );
        }

        render(<Editor />);
        const button = screen.getByRole('button', { name: 'مراجعة التسجيل' });
        fireEvent.change(screen.getByLabelText(/العنوان/), { target: { value: parts.title } });
        fireEvent.change(screen.getByLabelText(/النص والشرح/), { target: { value: parts.text } });
        expect(button).toBeDisabled();
        fireEvent.change(screen.getByLabelText('الحديث الأصلي'), { target: { value: parts.hadeeth } });
        fireEvent.click(button);
        expect(submit).toHaveBeenCalledWith(expect.objectContaining(parts));
    });

    it('requires review of the complete Hadeeth before generation', () => {
        const confirm = vi.fn();
        render(
            <GenerationPreviewDialog
                preview={{
                    sections: parts,
                    confirmationId: 'preview',
                    title: 'تأكيد',
                    counts: { words: 4, characters: 32, sentences: 3 },
                    voice: { id: 'voice', name: null, settings: { stability: 0.5, similarity_boost: 0.8 } },
                    deliveryStyle: { id: 'auto', label: 'تلقائي' },
                    requiredTags: [],
                    dictionary: { enabled: false, id: null },
                    usageNotice: 'استخدام',
                    actions: { confirm: 'بدء التوليد', cancel: 'إلغاء' },
                }}
                pending={false} error={null} onDismiss={vi.fn()} onConfirm={confirm}
            />,
        );

        expect(screen.getByText(parts.hadeeth)).toBeVisible();
        const button = screen.getByRole('button', { name: 'بدء التوليد' });
        expect(button).toBeDisabled();
        fireEvent.click(screen.getByRole('checkbox', { name: /راجعت الحديث/ }));
        fireEvent.click(button);
        expect(confirm).toHaveBeenCalledOnce();
    });
});
