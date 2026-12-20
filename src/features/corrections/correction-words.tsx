'use client';

import {
    Fragment,
    memo,
} from 'react';

import type {
    ScriptSentence,
} from '@/features/studio/studio.schema';

interface CorrectionWordsProps {
    sentence: ScriptSentence;

    selectedIds: ReadonlySet<string>;

    disabled: boolean;

    selectionLimitReached: boolean;

    onToggle: (wordId: string) => void;
}

export const CorrectionWords = memo(
    function CorrectionWords({
        sentence,
        selectedIds,
        disabled,
        selectionLimitReached,
        onToggle,
    }: CorrectionWordsProps) {
        const { originalText, words } = sentence;

        return (
            <p
                lang="ar"
                dir="rtl"
                className="studio-sentence-text correction-transcript"
            >
                {words.map((word, index) => {
                    const previousEnd =
                        index === 0
                            ? 0
                            : words[index - 1].end;

                    const precedingText =
                        originalText.slice(
                            previousEnd,
                            word.start,
                        );

                    const exactText =
                        originalText.slice(
                            word.start,
                            word.end,
                        );

                    const selectable =
                        exactText === word.text &&
                        /\p{Script=Arabic}/u.test(exactText) &&
                        /\p{L}/u.test(exactText) &&
                        exactText.length <= 256;

                    const selected =
                        selectedIds.has(word.id);

                    const position =
                        `الجملة ${sentence.index + 1}، ` +
                        `الكلمة ${word.index + 1}`;

                    return (
                        <Fragment key={word.id}>
                            {precedingText}

                            {selectable ? (
                                <button
                                    type="button"
                                    className="correction-word"
                                    data-word-id={word.id}
                                    aria-pressed={selected}
                                    aria-label={`${exactText}، ${position}`}
                                    title={
                                        selected
                                            ? `إلغاء تحديد ${exactText}`
                                            : `تحديد ${exactText} للتصحيح`
                                    }
                                    disabled={
                                        disabled ||
                                        (
                                            selectionLimitReached &&
                                            !selected
                                        )
                                    }
                                    onClick={() =>
                                        onToggle(word.id)
                                    }
                                >
                                    {exactText}
                                </button>
                            ) : (
                                exactText
                            )}
                        </Fragment>
                    );
                })}

                {originalText.slice(
                    words.at(-1)?.end ?? 0,
                )}
            </p>
        );
    },
);