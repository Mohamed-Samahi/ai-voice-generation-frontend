import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ScriptReview, draftFromScript } from '@/features/studio/script-review';
import type { PreparedScript } from '@/features/studio/studio.schema';
import type { StudioController } from '@/hooks/studio/use-studio';

const script: PreparedScript = {
    sessionId: 'session',
    status: 'prepared',
    scriptRevision: 1,
    sentences: ['[calm] عنوان\n', 'عَنْ عَدِيٍّ قَالَ: ', '«مَنِ اسْتَعْمَلْنَاهُ».\n', 'الشَّرْحُ'].map(
        (taggedText, index) => ({
            id: 's' + index,
            index,
            originalText: taggedText.replace('[calm] ', ''),
            taggedText,
            words: [],
            section: index === 0 ? 'title' : index === 3 ? 'text' : 'hadeeth',
        }),
    ),
};
it('preserves the narrator, quotation and manual edits when requesting another delivery', () => {
    const studio = { refine: vi.fn(), reviewAndGenerate: vi.fn() } as unknown as StudioController;
    const props = { script, voice: undefined, onSettings: vi.fn(), onBack: vi.fn(), studio };
    const { rerender } = render(<ScriptReview {...props} />);
    const draft = draftFromScript(script);
    expect(draft.hadeeth).toBe('عَنْ عَدِيٍّ قَالَ: «مَنِ اسْتَعْمَلْنَاهُ».');
    const edited = { ...draft, hadeeth: draft.hadeeth.replace('مَنِ', 'مَنْ') };
    fireEvent.change(screen.getByLabelText('السند والحديث'), { target: { value: edited.hadeeth } });
    fireEvent.change(screen.getByLabelText(/اطلب تعديلًا/), { target: { value: 'أكثر حزمًا' } });
    fireEvent.click(screen.getByRole('button', { name: 'تعديل النص بالذكاء الاصطناعي' }));
    expect(studio.refine).toHaveBeenCalledWith(edited, 'أكثر حزمًا');
    expect(studio.reviewAndGenerate).not.toHaveBeenCalled();
    rerender(<ScriptReview {...props} studio={{ ...studio, error: 'تعذّر التعديل' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('تعذّر التعديل');
    expect(screen.getByLabelText('السند والحديث')).toHaveValue(edited.hadeeth);
    fireEvent.click(screen.getByRole('button', { name: 'توليد التسجيل الصوتي' }));
    expect(studio.reviewAndGenerate).toHaveBeenCalledWith(edited, undefined);
});

it('offers a commentary-only retry when only the Hadeeth has vowels', () => {
    const studio = { refine: vi.fn(), reviewAndGenerate: vi.fn() } as unknown as StudioController;
    const bare = {
        ...script,
        sentences: script.sentences.map((s) =>
            s.section === 'text' ? { ...s, taggedText: '[firm] الأمانة عظيمة.' } : s,
        ),
    };
    render(
        <ScriptReview
            script={bare}
            studio={studio}
            voice={undefined}
            onBack={vi.fn()}
            onSettings={vi.fn()}
        />,
    );
    expect(screen.getByRole('button', { name: 'توليد التسجيل الصوتي' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /تشكيل الشرح باستخدام/ }));
    expect(studio.refine).toHaveBeenCalledWith(draftFromScript(bare), expect.any(String), true);
    expect(studio.reviewAndGenerate).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('النص والشرح'), {
        target: { value: '[firm] الْأَمَانَةُ عَظِيمَةٌ.' },
    });
    expect(screen.getByRole('button', { name: 'توليد التسجيل الصوتي' })).toBeEnabled();
});
