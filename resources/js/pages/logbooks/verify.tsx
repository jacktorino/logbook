import { Head, Link, router } from '@inertiajs/react';
import { Flag, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import ReturnDialog from '@/components/return-dialog';
import VerifyDialog, { type VerifyAction } from '@/components/verify-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import TitleReveal from '@/motion/TitleReveal';
import { formatSubmittedAt, type LogbookEntry, type Paginated } from '@/types/logbook';

type Props = {
    entries: Paginated<LogbookEntry>;
    filters: { search?: string };
};

export default function VerifyQueue({ entries, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [verifyAction, setVerifyAction] = useState<VerifyAction | null>(null);
    const [returnEntry, setReturnEntry] = useState<LogbookEntry | null>(null);

    const groups = useMemo(() => {
        const grouped = new Map<string, LogbookEntry[]>();
        for (const entry of entries.data) {
            const key = entry.batch_id ?? `entry-${entry.id}`;
            const group = grouped.get(key) ?? [];
            group.push(entry);
            grouped.set(key, group);
        }
        return [...grouped.entries()];
    }, [entries.data]);

    function applySearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/verify', { search: search || undefined }, { preserveState: true, replace: true });
    }

    function flag(entry: LogbookEntry) {
        if (confirm('Flag this entry for return? Use this when the physical document is missing, incomplete, or the details do not match.')) {
            router.patch(`/logbooks/${entry.id}/flag`, {}, { preserveScroll: true });
        }
    }

    return (
        <>
            <Head title="Verify queue" />
            <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <TitleReveal text="Verify queue" className="text-[40px] font-semibold leading-tight tracking-tight text-foreground" />
                        <p className="mt-1 text-sm text-muted-foreground">
                            {entries.total ?? entries.data.length} pending — compare each submission with the physical document before accepting.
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

                {groups.length === 0 ? (
                    <div className="rounded-[24px] border border-dashed border-hairline bg-card-light px-6 py-14 text-center">
                        <p className="font-medium text-foreground">Nothing waiting for verification</p>
                        <p className="mt-1 text-sm text-muted-foreground">New submissions will appear here.</p>
                        <Button variant="outline" size="sm" className="mt-4 rounded-full" asChild>
                            <Link href="/logbook">Open logbook</Link>
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-col gap-5">
                        {groups.map(([batchId, batchEntries]) => {
                            const first = batchEntries[0];
                            const stacked = batchEntries.length > 1;

                            return (
                                <div key={batchId} className="group relative">
                                    {stacked && (
                                        <>
                                            <div
                                                aria-hidden="true"
                                                className="absolute inset-0 rotate-[1.2deg] rounded-[24px] bg-card-mid transition-transform duration-300 ease-out group-hover:rotate-[2.5deg]"
                                            />
                                            <div
                                                aria-hidden="true"
                                                className="absolute inset-0 -rotate-[1.2deg] rounded-[24px] bg-card-mid/70 transition-transform duration-300 ease-out group-hover:-rotate-[2.5deg]"
                                            />
                                        </>
                                    )}
                                    <div className="relative rounded-[24px] border border-hairline bg-card-light p-5 shadow-sm sm:p-6">
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-mono text-xs text-muted-foreground">{batchId}</span>
                                            <span className="font-medium text-foreground">{first.full_name}</span>
                                            <span className="text-muted-foreground">
                                                {first.student_id} · {batchEntries.length} {batchEntries.length === 1 ? 'subject' : 'subjects'}
                                            </span>
                                            <span className="ml-auto text-xs text-muted-foreground">{formatSubmittedAt(first)}</span>
                                        </div>

                                        <div className="mt-4 divide-y divide-dashed divide-hairline">
                                            {batchEntries.map((entry) => (
                                                <div key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm first:pt-0 last:pb-0">
                                                    <span className="font-mono text-xs text-muted-foreground">{entry.reference_no ?? `#${entry.id}`}</span>
                                                    <span className="font-medium text-foreground">{entry.subject_code}</span>
                                                    {entry.subject_title && <span className="text-muted-foreground">{entry.subject_title}</span>}
                                                    <span className="text-muted-foreground">
                                                        {entry.doc_type} · {entry.school_year} · <span className="font-medium text-foreground">{entry.grade_info}</span>
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        by {entry.sender_name}
                                                        {entry.location ? ` · ${entry.location}` : ''}
                                                    </span>
                                                    <span className="ml-auto flex items-center gap-1.5">
                                                        <Button
                                                            size="sm"
                                                            className="rounded-full bg-ink text-canvas hover:bg-ink/85"
                                                            data-testid="accept-document"
                                                            onClick={() => setVerifyAction({ type: 'receive', entry })}
                                                        >
                                                            Accept
                                                        </Button>
                                                        <Button size="sm" variant="ghost" className="rounded-full text-soft-red-text hover:bg-soft-red/50 hover:text-soft-red-text" onClick={() => flag(entry)}>
                                                            <Flag className="mr-1.5 size-3.5" strokeWidth={1.5} />
                                                            Flag for return
                                                        </Button>
                                                    </span>
                                                </div>
                                            ))}
                                        </div>

                                        {stacked && (
                                            <p className="mt-3 text-xs text-muted-foreground">
                                                Tip: hover the stack to fan out the {batchEntries.length} subjects in this batch.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {entries.links.length > 3 && (
                    <div className="flex flex-wrap gap-1">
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

                <VerifyDialog action={verifyAction} onClose={() => setVerifyAction(null)} />
                <ReturnDialog entry={returnEntry} onClose={() => setReturnEntry(null)} />
            </div>
        </>
    );
}

VerifyQueue.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Verify queue', href: '/verify' },
    ],
};
