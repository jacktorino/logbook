import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import TitleReveal from '@/motion/TitleReveal';
import { formatEntryDateTime, formatSubmittedAt, type LogbookEntry, type Paginated } from '@/types/logbook';

type Props = {
    logbooks: Paginated<LogbookEntry>;
    filters: { search?: string };
};

export default function ReturnedDocuments({ logbooks, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const batchCounts = useMemo(() => {
        const counts = new Map<string, number>();
        for (const entry of logbooks.data) {
            if (entry.batch_id) {
                counts.set(entry.batch_id, (counts.get(entry.batch_id) ?? 0) + 1);
            }
        }
        return counts;
    }, [logbooks.data]);

    function applySearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/returned', { search: search || undefined }, { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title="Returned Documents" />
            <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <TitleReveal text="Returned Documents" className="text-[40px] font-semibold leading-tight tracking-tight text-foreground" />
                        <p className="mt-1 text-sm text-muted-foreground">
                            Every returned document is traceable: who submitted and received it, who returned it, where it went, and why.
                        </p>
                    </div>
                    <form onSubmit={applySearch} className="relative w-full sm:w-80">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search reference, student, reason, or returned to"
                            className="h-10 rounded-full border-hairline bg-card-light pl-10 shadow-sm focus-visible:ring-ink"
                        />
                    </form>
                </div>

                <div className="overflow-hidden rounded-[24px] border border-hairline bg-card-light shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1080px] text-sm">
                            <thead>
                                <tr className="border-b border-hairline bg-muted/40 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                    <th className="px-4 py-3">Reference</th>
                                    <th className="px-4 py-3">Student</th>
                                    <th className="px-4 py-3">Subject</th>
                                    <th className="px-4 py-3">Submitted</th>
                                    <th className="px-4 py-3">Received by</th>
                                    <th className="px-4 py-3">Encoded by</th>
                                    <th className="px-4 py-3">Returned by / at</th>
                                    <th className="px-4 py-3">Returned to</th>
                                    <th className="px-4 py-3">Reason</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logbooks.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="px-4 py-14 text-center text-sm text-muted-foreground">
                                            No returned documents found.
                                        </td>
                                    </tr>
                                ) : (
                                    logbooks.data.map((entry) => {
                                        const batchCount = entry.batch_id ? (batchCounts.get(entry.batch_id) ?? 1) : 1;

                                        return (
                                            <tr key={entry.id} className="group border-b border-hairline/70 align-top last:border-0 hover:bg-muted/30">
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <div className="flex items-center gap-2.5">
                                                        {batchCount > 1 && (
                                                            <span className="relative block h-6 w-5 shrink-0" aria-hidden="true" title={`${batchCount} entries in batch ${entry.batch_id}`}>
                                                                <span className="absolute inset-0 rotate-[6deg] rounded-[5px] bg-card-mid transition-transform duration-300 group-hover:rotate-[12deg]" />
                                                                <span className="absolute inset-0 -rotate-[4deg] rounded-[5px] bg-card-mid/80 transition-transform duration-300 group-hover:-rotate-[9deg]" />
                                                                <span className="absolute inset-0 rounded-[5px] border border-hairline bg-card-light" />
                                                            </span>
                                                        )}
                                                        <span>
                                                            <span className="block font-mono text-xs text-foreground">{entry.reference_no ?? `#${entry.id}`}</span>
                                                            {batchCount > 1 && <span className="mt-0.5 block text-[11px] text-muted-foreground">+{batchCount - 1} in batch</span>}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-medium text-foreground">{entry.full_name}</div>
                                                    <div className="mt-0.5 text-xs text-muted-foreground">{entry.student_id}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-medium text-foreground">{entry.subject_code}</div>
                                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                                        {entry.doc_type} · {entry.school_year} · {entry.grade_info}
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <div className="text-foreground">{formatSubmittedAt(entry)}</div>
                                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                                        by {entry.sender_name}
                                                        {entry.location ? ` · ${entry.location}` : ''}
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-foreground">{entry.receiver_name || entry.received_by || '—'}</td>
                                                <td className="whitespace-nowrap px-4 py-3 text-foreground">{entry.encoded_by || '—'}</td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <div className="font-medium text-foreground">{entry.returned_by || '—'}</div>
                                                    <div className="mt-0.5 text-xs text-muted-foreground">{entry.returned_at ? formatEntryDateTime(entry.returned_at) : ''}</div>
                                                </td>
                                                <td className="px-4 py-3 text-foreground">{entry.returned_to || '—'}</td>
                                                <td className="max-w-[240px] px-4 py-3 text-muted-foreground">{entry.return_reason || entry.remarks || '—'}</td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {logbooks.links.length > 3 && (
                        <div className="flex flex-wrap gap-1 border-t border-dashed border-hairline px-4 py-3">
                            {logbooks.links.map((link, i) => (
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

                <p className="text-sm text-muted-foreground">
                    <Link href="/logbook" className="font-medium underline underline-offset-4 hover:text-foreground">
                        Back to logbook
                    </Link>
                </p>
            </div>
        </>
    );
}

ReturnedDocuments.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Returned Documents', href: '/returned' },
    ],
};
