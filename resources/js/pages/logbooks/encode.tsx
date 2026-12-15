import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import VerifyDialog, { type VerifyAction } from '@/components/verify-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import TitleReveal from '@/motion/TitleReveal';
import { formatEntryDateTime, type LogbookEntry, type Paginated } from '@/types/logbook';

type Props = {
    entries: Paginated<LogbookEntry>;
    filters: { search?: string };
};

export default function EncodeQueue({ entries, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [verifyAction, setVerifyAction] = useState<VerifyAction | null>(null);

    function applySearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/encode', { search: search || undefined }, { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title="Encode queue" />
            <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <TitleReveal text="Encode queue" className="text-[40px] font-semibold leading-tight tracking-tight text-foreground" />
                        <p className="mt-1 text-sm text-muted-foreground">
                            {entries.total ?? entries.data.length} accepted — re-verify the details, then mark encoded.
                        </p>
                    </div>
                    <form onSubmit={applySearch} className="relative w-full sm:w-80">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search reference, student, or subject"
                            className="h-10 rounded-full border-hairline bg-card-light pl-10 shadow-sm focus-visible:ring-ink"
                        />
                    </form>
                </div>

                <div className="overflow-hidden rounded-[24px] border border-hairline bg-card-light shadow-sm">
                    {entries.data.length === 0 ? (
                        <div className="px-6 py-14 text-center">
                            <p className="font-medium text-foreground">Encode queue is clear</p>
                            <p className="mt-1 text-sm text-muted-foreground">Accepted entries waiting to be encoded will appear here.</p>
                            <Button variant="outline" size="sm" className="mt-4 rounded-full" asChild>
                                <Link href="/logbook">Open logbook</Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="divide-y divide-dashed divide-hairline">
                            {entries.data.map((entry) => (
                                <div key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-sm transition-colors hover:bg-muted/30 sm:px-6">
                                    <span className="font-mono text-xs text-muted-foreground">{entry.reference_no ?? `#${entry.id}`}</span>
                                    <div className="min-w-0">
                                        <p className="font-medium text-foreground">{entry.full_name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {entry.student_id}
                                            {entry.program ? ` · ${entry.program}` : ''}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="font-medium text-foreground">{entry.subject_code}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {entry.doc_type} · {entry.school_year} · {entry.grade_info}
                                        </p>
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        <p>
                                            Accepted by <span className="font-medium text-foreground">{entry.receiver_name || entry.received_by || '—'}</span>
                                        </p>
                                        <p>{entry.received_at ? formatEntryDateTime(entry.received_at) : ''}</p>
                                    </div>
                                    <Button
                                        size="sm"
                                        className="ml-auto rounded-full bg-ink text-canvas hover:bg-ink/85"
                                        data-testid="encode-document"
                                        onClick={() => setVerifyAction({ type: 'encode', entry })}
                                    >
                                        Encode
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}

                    {entries.links.length > 3 && (
                        <div className="flex flex-wrap gap-1 border-t border-dashed border-hairline px-5 py-3">
                            {entries.links.map((link, i) => (
                                <Button
                                    key={i}
                                    variant={link.active ? 'default' : 'outline'}
                                    size="sm"
                                    className="rounded-full"
                                    disabled={!link.url}
                                    onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}
                </div>

                <VerifyDialog action={verifyAction} onClose={() => setVerifyAction(null)} />
            </div>
        </>
    );
}

EncodeQueue.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Encode queue', href: '/encode' },
    ],
};
