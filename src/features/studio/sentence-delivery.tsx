'use client';

import { useState } from 'react';
import { AudioLines, SlidersHorizontal, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResourceSelect } from '@/components/shared/voice-controls';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import type { ScriptSentence, PreparedScript } from './studio.schema';

type Tags = Record<string, string>;
type Catalog = NonNullable<PreparedScript['catalog']>;

// Word positions come from the original UTF-16 string. Only inserted directions
// contribute to the offset, even when the same word occurs more than once.
export function readDirections(sentence: ScriptSentence) {
    const tags: Tags = {};
    let offset = 0;
    for (const word of sentence.words) {
        const item = sentence.taggedText?.slice(word.start + offset).match(/^\[([^\]]+)\] /u);
        if (item) {
            tags[word.id] = item[1];
            offset += item[0].length;
        }
    }
    return tags;
}
export function writeDirections(sentence: ScriptSentence, tags: Tags) {
    let cursor = 0;
    let result = '';
    for (const word of sentence.words) {
        if (!tags[word.id]) continue;
        result += sentence.originalText.slice(cursor, word.start) + '[' + tags[word.id] + '] ';
        cursor = word.start;
    }
    return (result + sentence.originalText.slice(cursor)).trim();
}

type Props = {
    sentence: ScriptSentence;
    catalog: Catalog;
    disabled: boolean;
    onRetake: (id: string, text: string) => void;
};

export function SentenceDelivery({ sentence, catalog, disabled, onRetake }: Props) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button
                variant="outline"
                disabled={disabled}
                onClick={() => setOpen(true)}
                title={'تعديل أسلوب إلقاء الجملة ' + (sentence.index + 1)}
            >
                <SlidersHorizontal aria-hidden />
                تعديل أسلوب الإلقاء
            </Button>
            {open && (
                <DeliveryEditor
                    sentence={sentence}
                    catalog={catalog}
                    disabled={disabled}
                    onRetake={onRetake}
                    close={() => setOpen(false)}
                />
            )}
        </>
    );
}
function DeliveryEditor({
    sentence,
    catalog,
    disabled,
    onRetake,
    close,
}: Props & { close: () => void }) {
    const [tags, setTags] = useState(() => readDirections(sentence));
    const [target, setTarget] = useState(sentence.words[0].id);
    const opening = sentence.index === 0;
    const first = sentence.words[0].id;
    const options = catalog
        .filter((t) => !(opening && target === first && ['pause', 'short pause'].includes(t.label)))
        .map((t) => ({ id: t.label, name: '[' + t.label + ']' }));
    if (!opening || target !== first) options.unshift({ id: 'none', name: 'بدون توجيه' });
    const draft = writeDirections(sentence, tags);
    return (
        <Dialog
            open
            onOpenChange={(value) => {
                if (!value) close();
            }}
        >
            <DialogContent dir="rtl">
                <DialogHeader>
                    <AudioLines aria-hidden />
                    <DialogTitle>تعديل أسلوب الإلقاء</DialogTitle>
                    <DialogDescription>
                        الجملة {sentence.index + 1} · اختر الكلمة ثم التوجيه الذي يسبقها. يمكنك
                        تعديل أكثر من موضع قبل التأكيد.
                    </DialogDescription>
                </DialogHeader>
                <p
                    className="rounded-xl bg-primary-50 p-3 leading-9 whitespace-pre-wrap wrap-anywhere"
                    aria-live="polite"
                >
                    {draft}
                </p>
                <div className="space-y-2">
                    <label htmlFor="delivery-word">موضع التوجيه</label>
                    <ResourceSelect
                        id="delivery-word"
                        placeholder="اختر الكلمة"
                        value={target}
                        onChange={setTarget}
                        options={sentence.words.map((w, i) => ({
                            id: w.id,
                            name:
                                i +
                                1 +
                                ' · ' +
                                w.text +
                                (tags[w.id] ? ' [' + tags[w.id] + ']' : ''),
                        }))}
                    />
                </div>
                <div className="space-y-2">
                    <label htmlFor="delivery-tag">توجيه الإلقاء</label>
                    <ResourceSelect
                        id="delivery-tag"
                        placeholder="اختر التوجيه"
                        value={tags[target] || 'none'}
                        onChange={(tag) =>
                            setTags({ ...tags, [target]: tag === 'none' ? '' : tag })
                        }
                        options={options}
                    />
                </div>
                <p className="app-note">
                    <Info aria-hidden />
                    سيُعاد توليد هذه الجملة فقط باستخدام رصيد ElevenLabs ثم يُحدّث التسجيل الكامل.
                </p>
                <DialogFooter>
                    <Button
                        disabled={
                            disabled ||
                            draft === sentence.taggedText?.trim() ||
                            (opening && !tags[first])
                        }
                        onClick={() => {
                            onRetake(sentence.id, draft);
                            close();
                        }}
                    >
                        تأكيد وإعادة التوليد
                    </Button>
                    <Button variant="outline" disabled={disabled} onClick={close}>
                        إلغاء
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
