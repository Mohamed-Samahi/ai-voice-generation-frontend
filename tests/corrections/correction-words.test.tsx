import {
    render,
    screen,
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    CorrectionWords,
} from '@/features/corrections/correction-words';

import type {
    ScriptSentence,
} from '@/features/studio/studio.schema';

const words = [
    'عَلَمٌ',
    'عَلَمٌ',
    'عِلْمٌ',
];

const text = `${words.join(' ')}.`;

const sentence: ScriptSentence = {
    id: 's0',

    index: 0,

    originalText: text,

    words: words.map((word, index) => {
        const start = words
            .slice(0, index)
            .reduce(
                (total, item) =>
                    total + item.length + 1,
                0,
            );

        return {
            id: `w${index}`,
            index,
            text: word,
            start,
            end: start + word.length,
        };
    }),
};

describe('Arabic correction selection', () => {
    it('preserves exact text, punctuation and tashkeel', () => {
        const { container } = render(
            <CorrectionWords
                sentence={sentence}
                selectedIds={new Set()}
                disabled={false}
                selectionLimitReached={false}
                onToggle={vi.fn()}
            />,
        );

        expect(container.textContent).toBe(text);
    });

    it('selects only the requested occurrence', async () => {
        const user = userEvent.setup();

        const toggle = vi.fn();

        render(
            <CorrectionWords
                sentence={sentence}
                selectedIds={new Set()}
                disabled={false}
                selectionLimitReached={false}
                onToggle={toggle}
            />,
        );

        const buttons = screen.getAllByRole('button');

        await user.click(buttons[1]);

        expect(toggle).toHaveBeenCalledOnce();

        expect(toggle).toHaveBeenCalledWith('w1');
    });

    it('exposes selected state to assistive technology', () => {
        render(
            <CorrectionWords
                sentence={sentence}
                selectedIds={new Set(['w1'])}
                disabled={false}
                selectionLimitReached={false}
                onToggle={vi.fn()}
            />,
        );

        const buttons = screen.getAllByRole('button');

        expect(buttons[0]).toHaveAttribute(
            'aria-pressed',
            'false',
        );

        expect(buttons[1]).toHaveAttribute(
            'aria-pressed',
            'true',
        );
    });

    it('supports keyboard selection', async () => {
        const user = userEvent.setup();

        const toggle = vi.fn();

        render(
            <CorrectionWords
                sentence={sentence}
                selectedIds={new Set()}
                disabled={false}
                selectionLimitReached={false}
                onToggle={toggle}
            />,
        );

        await user.tab();

        await user.keyboard('{Enter}');

        expect(toggle).toHaveBeenCalledWith('w0');
    });

    it('allows deselection after reaching the limit', () => {
        render(
            <CorrectionWords
                sentence={sentence}
                selectedIds={new Set(['w1'])}
                disabled={false}
                selectionLimitReached
                onToggle={vi.fn()}
            />,
        );

        const buttons = screen.getAllByRole('button');

        expect(buttons[0]).toBeDisabled();

        expect(buttons[1]).toBeEnabled();

        expect(buttons[2]).toBeDisabled();
    });
});