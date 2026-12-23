'use client';
import { FieldError, fieldMessage, fieldProps } from '@/components/shared/field-error';
import {Info} from 'lucide-react';

import {
    History,
    LoaderCircle,
    Search,
    X,
} from 'lucide-react';

import Link from 'next/link';

import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';

import { Skeleton } from '@/components/ui/skeleton';

import {
    useRecordings,
} from '@/hooks/recordings/use-recordings';

import {
    useRecordingMedia,
} from '@/hooks/recordings/use-recording-media';

import { getErrorMessage } from '@/lib/api/api-error';

import { RecordingCard } from './recording-card';

interface RecordingsListProps {
    userId: string;
}

export function RecordingsList({
    userId,
}: RecordingsListProps) {
    const history = useRecordings(userId);

    const player = useRecordingMedia(userId);

    const validationError = fieldMessage(history.error, 'search');
    const searchError = history.input.trim() === history.search ? validationError : undefined;
    const empty = history.recordings.length === 0;

    return (
        <section className="section-content">
            <header className="section-header">
                <span className="heading-label">
                    مكتبتي الصوتية
                </span>

                <h1 className="heading-section">
                    التسجيلات
                </h1>

                <p className="body-text">
                    استمع إلى تسجيلاتك المعتمدة أو احتفظ
                    بنسخة منها على جهازك.
                </p>
            </header>

            <aside className="app-note"><Info aria-hidden/>
                ننصحك بتنزيل تسجيلاتك المهمة، فقد يتغيّر
                توفر الملفات الصوتية أو صلاحيات الوصول إليها
                لدى ElevenLabs.
            </aside>

            <form
                role="search"
                className="flex min-w-0 items-center gap-2"
                onSubmit={(event) => {
                    event.preventDefault();

                    player.stop();

                    history.submitSearch();
                }}
            >
                <div className="relative min-w-0 flex-1">
                    <label
                        htmlFor="recordings-search"
                        className="sr-only"
                    >
                        البحث بعنوان التسجيل
                    </label>

                    <Input
                        id="recordings-search"
                        {...fieldProps('recordings-search', searchError)}
                        type="text"
                        inputMode="search"
                        enterKeyHint="search"
                        maxLength={100}
                        value={history.input}
                        placeholder="ابحث بعنوان التسجيل"
                        className="min-h-12 bg-white pe-12 text-base"
                        onChange={(event) =>
                            history.setInput(
                                event.target.value,
                            )
                        }
                    />

                    {(history.input || history.search) && (
                        <Button
                            type="button"
                            variant="ghost"
                            className="absolute inset-e-0 top-1/2 size-11 -translate-y-1/2"
                            aria-label="مسح البحث"
                            title="مسح البحث وعرض جميع التسجيلات"
                            onClick={() => {
                                player.stop();

                                history.clearSearch();
                            }}
                        >
                            <X aria-hidden="true" />
                        </Button>
                    )}
                </div>

                <Button
                    type="submit"
                    className="size-12 shrink-0"
                    aria-label="بحث"
                    title="البحث في التسجيلات"
                >
                    <Search aria-hidden="true" />
                </Button>
            </form>
            <FieldError id="recordings-search" message={searchError} />

            {history.isLoading && (
                <div
                    role="status"
                    className="grid gap-4 md:grid-cols-2"
                >
                    <span className="sr-only">
                        جارٍ تحميل التسجيلات...
                    </span>

                    {Array.from(
                        { length: 4 },
                        (_, index) => (
                            <Skeleton
                                key={index}
                                className="h-44 rounded-3xl"
                            />
                        ),
                    )}
                </div>
            )}

            {history.removalError && <p role="alert" className="settings-error">{history.removalError}</p>}
            {history.error && !validationError && (
                <div className="app-panel flex flex-col items-start gap-4 bg-white">
                    <p
                        role="alert"
                        className="text-destructive"
                    >
                        {getErrorMessage(history.error)}
                    </p>

                    <Button
                        variant="outline"
                        className="min-h-11"
                        disabled={history.isFetching}
                        onClick={history.retry}
                        title="إعادة تحميل التسجيلات"
                    >
                        إعادة المحاولة
                    </Button>
                </div>
            )}

            {!history.isLoading &&
                !history.error &&
                empty && (
                    <div className="app-panel recordings-empty flex flex-col items-center gap-4 bg-white py-12 text-center">
                        <div className="bg-primary-50 text-primary-700 flex size-16 items-center justify-center rounded-full">
                            <History
                                aria-hidden="true"
                                className="size-7"
                            />
                        </div>

                        <h2 className="heading-card">
                            {history.search
                                ? 'لا توجد نتائج مطابقة'
                                : 'لا توجد تسجيلات بعد'}
                        </h2>

                        <p className="body-text">
                            {history.search
                                ? 'جرّب البحث باستخدام عنوان آخر.'
                                : 'ستظهر تسجيلاتك هنا بعد اعتمادها وحفظها.'}
                        </p>

                        {history.search ? (
                            <Button
                                variant="outline"
                                className="min-h-11"
                                onClick={history.clearSearch}
                            >
                                عرض جميع التسجيلات
                            </Button>
                        ) : (
                            <Button
                                asChild
                                className="min-h-11"
                            >
                                <Link
                                    href="/studio"
                                    prefetch={false}
                                    title="إنشاء تسجيل صوتي جديد"
                                >
                                    إنشاء تسجيل
                                </Link>
                            </Button>
                        )}
                    </div>
                )}

            {!empty && (
                <>
                    <p
                        role="status"
                        className="text-tertiary-600 text-sm"
                    >
                        التسجيلات المعروضة
                        {' '}
                        {history.recordings.length.toLocaleString(
                            'ar-AE',
                        )}
                    </p>

                    <div className="grid min-w-0 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {history.recordings.map(
                            (recording) => (
                                <RecordingCard
                                    key={recording.id}
                                    recording={recording}
                                    player={player}
                                    removingId={history.removingId}
                                    onRemove={history.remove}
                                />
                            ),
                        )}
                    </div>
                </>
            )}

            {history.hasNextPage && (
                <Button
                    variant="outline"
                    className="min-h-12 self-center"
                    disabled={history.isFetching}
                    onClick={history.loadMore}
                    title="تحميل المزيد من التسجيلات السابقة"
                >
                    {history.isFetchingNextPage && (
                        <LoaderCircle
                            aria-hidden="true"
                            className="animate-spin motion-reduce:animate-none"
                        />
                    )}

                    {history.isFetchingNextPage
                        ? 'جارٍ التحميل...'
                        : 'عرض المزيد'}
                </Button>
            )}
        </section>
    );
}