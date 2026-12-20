import { Skeleton } from '@/components/ui/skeleton';

export default function RecordingsLoading() {
    return (
        <section
            role="status"
            className="section-content"
        >
            <span className="sr-only">
                جارٍ تحميل التسجيلات...
            </span>

            <Skeleton className="h-5 w-28" />

            <Skeleton className="h-10 w-48" />

            <Skeleton className="h-16 w-full rounded-2xl" />

            <Skeleton className="h-12 w-full rounded-xl" />

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {Array.from(
                    { length: 6 },
                    (_, index) => (
                        <Skeleton
                            key={index}
                            className="h-44 rounded-3xl"
                        />
                    ),
                )}
            </div>
        </section>
    );
}