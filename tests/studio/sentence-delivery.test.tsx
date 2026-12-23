import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import {
    readDirections,
    writeDirections,
    SentenceDelivery,
} from '@/features/studio/sentence-delivery';
import type { ScriptSentence } from '@/features/studio/studio.schema';

const word = 'عَلَمٌ';
const originalText = '«' + word + ' ' + word + '».\n';
const sentence: ScriptSentence = {
    id: 's1',
    index: 1,
    originalText,
    taggedText: '«[calm] ' + word + ' [short pause] ' + word + '».\n',
    words: [1, word.length + 2].map((start, index) => ({
        id: 'w' + index,
        index,
        text: word,
        start,
        end: start + word.length,
    })),
};

it('retags a repeated word without touching the quotation, vowels or previous direction', () => {
    const tags = readDirections(sentence);
    expect(tags).toEqual({ w0: 'calm', w1: 'short pause' });
    expect(writeDirections(sentence, { ...tags, w1: 'firm' })).toBe(
        '«[calm] ' + word + ' [firm] ' + word + '».',
    );
    expect(writeDirections(sentence, {})).toBe(originalText.trim());
});
it('opens a sentence-scoped editor and cancels without generating', () => {
    const retake = vi.fn();
    render(
        <SentenceDelivery
            sentence={sentence}
            catalog={['calm', 'firm', 'short pause'].map((label) => ({ id: label, label }))}
            disabled={false}
            onRetake={retake}
        />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'تعديل أسلوب الإلقاء' }));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getAllByRole('combobox')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'تأكيد وإعادة التوليد' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'إغلاق' }));
    expect(retake).not.toHaveBeenCalled();
});
