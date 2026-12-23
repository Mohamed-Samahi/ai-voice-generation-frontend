export default function Loading() {
    return (
        <div
            role="status"
            aria-label="جارٍ التحميل"
            className="app-container page-loading section-content w-full animate-pulse py-4"
        >
            <div className="h-5 w-24 rounded-lg bg-slate-200" />
            <div className="h-9 w-56 max-w-full rounded-lg bg-slate-200" />
            {[0, 1].map((i) => (
                <div key={i} className="space-y-5 rounded-2xl bg-white p-6">
                    <div className="h-6 w-1/3 rounded-lg bg-slate-200" />
                    <div className="h-4 w-3/4 rounded-lg bg-slate-100" />
                    <div className="h-20 rounded-xl bg-slate-100" />
                    <div className="ms-auto h-10 w-32 rounded-lg bg-slate-200" />
                </div>
            ))}
        </div>
    );
}
