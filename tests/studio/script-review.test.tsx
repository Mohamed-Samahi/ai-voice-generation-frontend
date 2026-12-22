import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ScriptReview, draftFromScript } from '@/features/studio/script-review';
import type { PreparedScript } from '@/features/studio/studio.schema';
import type { StudioController } from '@/hooks/studio/use-studio';

const script: PreparedScript = {
    sessionId: 'session',
    status: 'prepared',
    scriptRevision: 1,
    sentences: ['[calm] عنوان\n', 'عَنْ عَدِيٍّ قَالَ: ', '«مَنِ اسْتَعْمَلْنَاهُ».\n', 'الشرح'].map(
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
