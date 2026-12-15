import { Head, Link, router } from '@inertiajs/react';
import gsap from 'gsap';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronRight,
    CornerUpLeft,
    Download,
    Flag,
    FlagOff,
    MoreHorizontal,
    Pencil,
    Plus,
    Search,
    Star,
    Trash2,
    X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import ReturnDialog from '@/components/return-dialog';
import VerifyDialog, { type VerifyAction } from '@/components/verify-dialog';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import DrawCheckbox from '@/motion/DrawCheckbox';
import TitleReveal from '@/motion/TitleReveal';
import { prefersReducedMotion } from '@/motion/reduced-motion';
import { formatEntryDateTime, formatSubmittedAt, type LogbookEntry, type Paginated } from '@/types/logbook';
import { cn } from '@/lib/utils';

type Counts = {
    all: number;
    pending: number;
    accepted: number;
    encoded: number;
    returned: number;
    needs_return?: number;
    flagged?: number;
};

type Props = {
    logbooks: Paginated<LogbookEntry>;
    filters: { search?: string; status?: string; flagged?: boolean; period?: string; sort?: string | null; dir?: string | null };
    counts?: Counts;
    stats?: Counts;
    canManageAll: boolean;
    canEncode: boolean;
    canReceive: boolean;
};

type TabKey = 'all' | 'Pending' | 'Accepted' | 'Encoded' | 'Returned' | 'needs_return';

const TABS: { key: TabKey; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'Pending', label: 'Pending' },
    { key: 'Accepted', label: 'Accepted' },
    { key: 'Encoded', label: 'Encoded' },
    { key: 'Returned', label: 'Returned' },
    { key: 'needs_return', label: 'Needs return' },
];

function StatusPill({ status }: { status: string }) {
    const styles: Record<string, string> = {
        Pending: 'border-amber-300/70 bg-amber-50 text-amber-900',
        Accepted: 'border-mint bg-mint/70 text-mint-text',
        Encoded: 'border-hairline bg-muted text-foreground',
        Returned: 'border-soft-red bg-soft-red/70 text-soft-red-text',
    };
    const dots: Record<string, string> = {
        Pending: 'bg-amber-500',
        Accepted: 'bg-mint-text',
        Encoded: 'bg-ink',
        Returned: 'bg-soft-red-text',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
                styles[status] ?? 'border-hairline bg-muted text-foreground',
            )}
        >
            <span className={cn('size-1.5 rounded-full', dots[status] ?? 'bg-muted-foreground')} />
            {status}
        </span>
    );
}

export default function LogbooksIndex({ logbooks, filters, counts: countsProp, stats, canEncode, canReceive }: Props) {
    const counts: Counts = countsProp ?? stats ?? {
        all: logbooks.total ?? logbooks.data.length,
        pending: 0,
        accepted: 0,
        encoded: 0,
        returned: 0,
    };
    const needsReturnCount = counts.needs_return ?? counts.flagged ?? 0;

    const [search, setSearch] = useState(filters.search ?? '');
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [pinnedIds, setPinnedIds] = useState<number[]>([]);
    const [drawerEntry, setDrawerEntry] = useState<LogbookEntry | null>(null);
    const [verifyAction, setVerifyAction] = useState<VerifyAction | null>(null);
    const [returnEntry, setReturnEntry] = useState<LogbookEntry | null>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    const activeTab: TabKey = filters.flagged ? 'needs_return' : ((filters.status as TabKey | undefined) ?? 'all');
    const hasActiveFilters = Boolean(search || filters.status || filters.flagged);

    function tabCount(key: TabKey): number {
        switch (key) {
            case 'all':
                return counts.all;
            case 'Pending':
                return counts.pending;
            case 'Accepted':
                return counts.accepted;
            case 'Encoded':
                return counts.encoded;
            case 'Returned':
                return counts.returned;
            case 'needs_return':
                return needsReturnCount;
        }
    }

    function goTo(params: { search?: string; status?: string; flagged?: number; sort?: string; dir?: string }) {
        router.get('/logbook', params, { preserveState: true, replace: true });
    }

    function applyTab(key: TabKey) {
        setSelectedIds([]);
        goTo({
            search: search || undefined,
            status: key !== 'all' && key !== 'needs_return' ? key : undefined,
            flagged: key === 'needs_return' ? 1 : undefined,
            sort: filters.sort ?? undefined,
            dir: filters.dir ?? undefined,
        });
    }

    function applySearch(e: React.FormEvent) {
        e.preventDefault();
        goTo({
            search: search || undefined,
            status: filters.status || undefined,
            flagged: filters.flagged ? 1 : undefined,
            sort: filters.sort ?? undefined,
            dir: filters.dir ?? undefined,
        });
    }

    function clearSearch() {
        const input = searchRef.current;
        const finish = () => {
            setSearch('');
            goTo({
                status: filters.status || undefined,
                flagged: filters.flagged ? 1 : undefined,
                sort: filters.sort ?? undefined,
                dir: filters.dir ?? undefined,
            });
        };

        if (input && !prefersReducedMotion()) {
            gsap.to(input, {
                opacity: 0,
                filter: 'blur(4px)',
                duration: 0.18,
                ease: 'power2.out',
                onComplete: () => {
                    finish();
                    gsap.fromTo(input, { opacity: 0, filter: 'blur(4px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.25, ease: 'power2.out' });
                },
            });
        } else {
            finish();
        }
    }

    function clearFilters() {
        setSearch('');
        setSelectedIds([]);
        goTo({});
    }

    function toggleSort(column: string) {
        const nextDir = filters.sort === column && filters.dir !== 'asc' ? 'asc' : 'desc';
        goTo({
            search: search || undefined,
            status: filters.status || undefined,
            flagged: filters.flagged ? 1 : undefined,
            sort: column,
            dir: nextDir,
        });
    }

    function sortIcon(column: string) {
        if (filters.sort !== column) {
            return <ArrowUpDown className="size-3.5 opacity-60" strokeWidth={1.5} />;
        }
        return filters.dir === 'asc' ? (
            <ArrowUp className="size-3.5" strokeWidth={1.5} />
        ) : (
            <ArrowDown className="size-3.5" strokeWidth={1.5} />
        );
    }

    const pageIds = logbooks.data.map((entry) => entry.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

    function toggleSelectAll(checked: boolean) {
        setSelectedIds(checked ? pageIds : []);
    }

    function toggleSelect(id: number, checked: boolean) {
        setSelectedIds((current) => (checked ? [...current, id] : current.filter((item) => item !== id)));
    }

    function togglePin(entry: LogbookEntry, event: React.MouseEvent<HTMLButtonElement>) {
        const pinned = pinnedIds.includes(entry.id);
        setPinnedIds((current) => (pinned ? current.filter((id) => id !== entry.id) : [...current, entry.id]));

        if (!prefersReducedMotion()) {
            gsap.fromTo(
                event.currentTarget,
                { scale: pinned ? 1 : 0.7 },
                { scale: 1, duration: 0.35, ease: 'back.out(3)' },
            );
        }
    }

    function exportCsv(entries: LogbookEntry[], filename: string) {
        const header = 'Reference,Batch,Student ID,Student,Program,Subject,Title,Type,Term,Grade,Status,Submitted by,Submitted at,Received by,Received at,Encoded by,Encoded at\n';
        const rows = entries
            .map((entry) =>
                [
                    entry.reference_no ?? '',
                    entry.batch_id ?? '',
                    entry.student_id,
                    `"${entry.full_name.replaceAll('"', '""')}"`,
                    `"${(entry.program ?? '').replaceAll('"', '""')}"`,
                    entry.subject_code,
                    `"${(entry.subject_title ?? '').replaceAll('"', '""')}"`,
                    entry.doc_type,
                    entry.school_year,
                    entry.grade_info,
                    entry.status,
                    entry.sender_name,
                    entry.submitted_at ?? '',
                    entry.received_by ?? '',
                    entry.received_at ?? '',
                    entry.encoded_by ?? '',
                    entry.encoded_at ?? '',
                ].join(','),
            )
            .join('\n');
        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }

    function destroy(id: number) {
        if (confirm('Delete this entry?')) {
            router.delete(`/logbooks/${id}`);
        }
    }

    function flag(entry: LogbookEntry) {
        if (confirm('Flag this entry for return? Use this when the physical document is missing, incomplete, or the details do not match.')) {
            router.patch(`/logbooks/${entry.id}/flag`, {}, { preserveScroll: true });
        }
    }

    function unflag(entry: LogbookEntry) {
        router.patch(`/logbooks/${entry.id}/unflag`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Logbook" />
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <TitleReveal text="Logbook" className="text-[40px] font-semibold leading-tight tracking-tight text-foreground" />
                        <p className="mt-1 text-sm text-muted-foreground">
                            {counts.pending > 0
                                ? `${counts.pending} ${counts.pending === 1 ? 'document needs' : 'documents need'} verification.`
                                : 'All submitted documents have been verified.'}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="rounded-full border-hairline bg-card-light"
                            onClick={() => exportCsv(logbooks.data, 'logbook-page.csv')}
                        >
                            <Download className="mr-1.5 size-4" strokeWidth={1.5} />
                            Export CSV
                        </Button>
                        <Button className="rounded-full bg-accent-hot text-white hover:bg-accent-hot/90" asChild>
                            <Link href="/logbooks/create">
                                <Plus className="mr-1.5 size-4" strokeWidth={1.5} />
                                Log document
                            </Link>
                        </Button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex max-w-full flex-wrap gap-1 rounded-full bg-ink/[0.06] p-1 dark:bg-white/10" role="tablist" aria-label="Filter by status">
                        {TABS.map((tab) => {
                            const active = activeTab === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => applyTab(tab.key)}
                                    className={cn(
                                        'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ink',
                                        active ? 'bg-card-light text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {tab.label}
                                    <span className={cn('rounded-full px-1.5 py-px font-mono text-[10px] font-semibold leading-4', active ? 'bg-ink/10 text-foreground' : 'bg-ink/[0.07] text-muted-foreground dark:bg-white/10')}>
                                        {tabCount(tab.key)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <form onSubmit={applySearch} className="relative w-full sm:w-80">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
                        <Input
                            ref={searchRef}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search reference, student ID, name, or subject"
                            className="h-10 rounded-full border-hairline bg-card-light pl-10 pr-9 shadow-sm focus-visible:ring-ink"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={clearSearch}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                                <X className="size-3.5" strokeWidth={1.5} />
                            </button>
                        )}
                    </form>

                    {hasActiveFilters && (
                        <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={clearFilters}>
                            <X className="mr-1.5 size-4" strokeWidth={1.5} />
                            Clear filters
                        </Button>
                    )}

                    <span className="ml-auto text-sm text-muted-foreground">
                        {(logbooks.total ?? counts.all).toLocaleString()} entries
                    </span>
                </div>

                {selectedIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-hairline bg-card-light px-4 py-2.5 text-sm shadow-sm">
                        <span className="font-medium text-foreground">{selectedIds.length} selected</span>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="rounded-full"
                            onClick={() => exportCsv(logbooks.data.filter((entry) => selectedIds.includes(entry.id)), 'logbook-selected.csv')}
                        >
                            <Download className="mr-1.5 size-3.5" strokeWidth={1.5} />
                            Export selected
                        </Button>
                        <button
                            type="button"
                            onClick={() => setSelectedIds([])}
                            className="ml-auto font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                        >
                            Clear selection
                        </button>
                    </div>
                )}

                <div className="overflow-hidden rounded-[24px] border border-hairline bg-card-light shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1080px] text-sm">
                            <thead>
                                <tr className="border-b border-hairline bg-muted/40 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                    <th className="w-10 px-4 py-3">
                                        <span className="sr-only">Select all</span>
                                        <DrawCheckbox id="select-all" label="" checked={allSelected} onCheckedChange={toggleSelectAll} />
                                    </th>
                                    <th className="px-3 py-3">
                                        <button type="button" className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-foreground" onClick={() => toggleSort('reference_no')}>
                                            Reference {sortIcon('reference_no')}
                                        </button>
                                    </th>
                                    <th className="px-3 py-3">Student</th>
                                    <th className="px-3 py-3">Subject</th>
                                    <th className="px-3 py-3">Term</th>
                                    <th className="px-3 py-3">Type</th>
                                    <th className="px-3 py-3">Grade</th>
                                    <th className="px-3 py-3">
                                        <button type="button" className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-foreground" onClick={() => toggleSort('submitted_at')}>
                                            Submitted {sortIcon('submitted_at')}
                                        </button>
                                    </th>
                                    <th className="px-3 py-3">Receiver</th>
                                    <th className="px-3 py-3">Status</th>
                                    <th className="px-3 py-3">
                                        <button type="button" className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-foreground" onClick={() => toggleSort('encoded_at')}>
                                            Encoded {sortIcon('encoded_at')}
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logbooks.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={12} className="px-4 py-14 text-center">
                                            <p className="font-medium text-foreground">No entries found</p>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {hasActiveFilters ? 'Try a different search or clear the filters.' : 'Submissions will appear here once received.'}
                                            </p>
                                            {hasActiveFilters && (
                                                <Button variant="outline" size="sm" className="mt-4 rounded-full" onClick={clearFilters}>
                                                    Clear filters
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ) : (
                                    logbooks.data.map((entry) => {
                                        const needsReturn = entry.flagged_for_return === 1 && entry.status !== 'Returned';
                                        const pinned = pinnedIds.includes(entry.id);
                                        const expanded = drawerEntry?.id === entry.id;

                                        return (
                                            <tr
                                                key={entry.id}
                                                className="cursor-pointer border-b border-hairline/70 align-top transition-colors last:border-0 hover:bg-muted/30"
                                                onClick={() => setDrawerEntry(entry)}
                                            >
                                                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                                    <DrawCheckbox
                                                        id={`select-entry-${entry.id}`}
                                                        label=""
                                                        checked={selectedIds.includes(entry.id)}
                                                        onCheckedChange={(checked) => toggleSelect(entry.id, checked)}
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-muted-foreground">
                                                    {entry.reference_no ?? `#${entry.id}`}
                                                </td>
                                                <td className="px-3 py-3">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-medium text-foreground">{entry.full_name}</span>
                                                        <button
                                                            type="button"
                                                            aria-label={pinned ? 'Unpin entry' : 'Pin entry'}
                                                            title={pinned ? 'Unpin entry' : 'Pin entry'}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                togglePin(entry, e);
                                                            }}
                                                            className={cn(
                                                                'grid size-6 place-items-center rounded-full transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ink',
                                                                pinned ? 'text-accent-hot' : 'text-muted-foreground',
                                                            )}
                                                        >
                                                            <Star className={cn('size-3.5', pinned && 'fill-current')} strokeWidth={1.5} />
                                                        </button>
                                                    </div>
                                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                                        {entry.student_id}
                                                        {entry.program ? ` · ${entry.program}` : ''}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <div className="font-medium text-foreground">{entry.subject_code}</div>
                                                    {entry.subject_title && <div className="mt-0.5 text-xs text-muted-foreground">{entry.subject_title}</div>}
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-3 text-foreground">{entry.school_year}</td>
                                                <td className="whitespace-nowrap px-3 py-3 text-foreground">{entry.doc_type}</td>
                                                <td className="whitespace-nowrap px-3 py-3 text-foreground">{entry.grade_info}</td>
                                                <td className="whitespace-nowrap px-3 py-3">
                                                    <div className="text-foreground">{formatSubmittedAt(entry)}</div>
                                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                                        by {entry.sender_name}
                                                        {entry.location ? ` · ${entry.location}` : ''}
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-3 text-foreground">{entry.receiver_name || entry.received_by || <span className="text-muted-foreground">—</span>}</td>
                                                <td className="px-3 py-3">
                                                    <StatusPill status={entry.status} />
                                                    {needsReturn && (
                                                        <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-soft-red-text">
                                                            <Flag className="size-3" strokeWidth={1.5} />
                                                            Needs return
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-3 text-foreground">
                                                    {entry.encoded_at ? formatEntryDateTime(entry.encoded_at) : <span className="text-muted-foreground">—</span>}
                                                </td>
                                                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex items-center justify-end gap-1">
                                                        {canReceive && entry.status === 'Pending' && !entry.received_by && (
                                                            <Button size="sm" className="rounded-full bg-ink text-canvas hover:bg-ink/85" data-testid="accept-document" onClick={() => setVerifyAction({ type: 'receive', entry })}>
                                                                Accept
                                                            </Button>
                                                        )}
                                                        {canEncode && entry.received_by && entry.status === 'Accepted' && (
                                                            <Button size="sm" className="rounded-full bg-ink text-canvas hover:bg-ink/85" data-testid="encode-document" onClick={() => setVerifyAction({ type: 'encode', entry })}>
                                                                Encode
                                                            </Button>
                                                        )}

                                                        <Button variant="ghost" size="icon" className="size-8 rounded-full" asChild title="Edit">
                                                            <Link href={`/logbooks/${entry.id}/edit`}>
                                                                <Pencil className="size-4" strokeWidth={1.5} />
                                                                <span className="sr-only">Edit</span>
                                                            </Link>
                                                        </Button>

                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-8 rounded-full"
                                                            aria-label="View details"
                                                            title="View details"
                                                            aria-expanded={expanded}
                                                            onClick={() => setDrawerEntry(entry)}
                                                        >
                                                            <ChevronRight className={cn('size-4 transition-transform duration-300', expanded && 'rotate-90')} strokeWidth={1.5} />
                                                        </Button>

                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="size-8 rounded-full" aria-label="More actions">
                                                                    <MoreHorizontal className="size-4" strokeWidth={1.5} />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="w-52 rounded-2xl">
                                                                {needsReturn ? (
                                                                    <DropdownMenuItem onSelect={() => unflag(entry)}>
                                                                        <FlagOff className="mr-2 size-4" strokeWidth={1.5} />
                                                                        Remove return flag
                                                                    </DropdownMenuItem>
                                                                ) : (
                                                                    entry.status !== 'Returned' && (
                                                                        <DropdownMenuItem onSelect={() => flag(entry)}>
                                                                            <Flag className="mr-2 size-4" strokeWidth={1.5} />
                                                                            Flag for return
                                                                        </DropdownMenuItem>
                                                                    )
                                                                )}
                                                                {entry.received_by && entry.status !== 'Returned' && (
                                                                    <DropdownMenuItem onSelect={() => setReturnEntry(entry)}>
                                                                        <CornerUpLeft className="mr-2 size-4" strokeWidth={1.5} />
                                                                        Mark as returned
                                                                    </DropdownMenuItem>
                                                                )}
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem className="text-soft-red-text focus:text-soft-red-text" onSelect={() => destroy(entry.id)}>
                                                                    <Trash2 className="mr-2 size-4" strokeWidth={1.5} />
                                                                    Delete
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {logbooks.links.length > 3 && (
                        <div className="flex flex-wrap items-center gap-1 border-t border-dashed border-hairline px-4 py-3">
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

                <Sheet
                    open={drawerEntry !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setDrawerEntry(null);
                        }
                    }}
                >
                    <SheetContent side="right" className="w-[min(480px,94vw)] overflow-y-auto rounded-l-[24px] border-hairline bg-card-light p-0 sm:max-w-none">
                        {drawerEntry && (
                            <div>
                                <SheetHeader className="border-b border-dashed border-hairline px-6 py-5 text-left">
                                    <div className="flex items-center gap-2">
                                        <SheetTitle className="font-mono text-sm font-semibold">{drawerEntry.reference_no ?? `#${drawerEntry.id}`}</SheetTitle>
                                        <StatusPill status={drawerEntry.status} />
                                    </div>
                                    <SheetDescription>
                                        {drawerEntry.full_name} · {drawerEntry.subject_code} · {drawerEntry.doc_type}
                                    </SheetDescription>
                                </SheetHeader>

                                <div className="space-y-6 px-6 py-5">
                                    <section>
                                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Details</h3>
                                        <dl className="mt-3 grid grid-cols-[130px_1fr] gap-x-3 gap-y-2 text-sm">
                                            <dt className="text-muted-foreground">Student</dt>
                                            <dd className="text-foreground">{drawerEntry.full_name} ({drawerEntry.student_id})</dd>
                                            {drawerEntry.program && (<><dt className="text-muted-foreground">Program</dt><dd className="text-foreground">{drawerEntry.program}</dd></>)}
                                            {drawerEntry.department && (<><dt className="text-muted-foreground">Department</dt><dd className="text-foreground">{drawerEntry.department}</dd></>)}
                                            <dt className="text-muted-foreground">Subject</dt>
                                            <dd className="text-foreground">{drawerEntry.subject_code}{drawerEntry.subject_title ? ` · ${drawerEntry.subject_title}` : ''}</dd>
                                            {drawerEntry.instructor && (<><dt className="text-muted-foreground">Instructor</dt><dd className="text-foreground">{drawerEntry.instructor}</dd></>)}
                                            <dt className="text-muted-foreground">Term</dt>
                                            <dd className="text-foreground">{drawerEntry.school_year}</dd>
                                            <dt className="text-muted-foreground">Grade</dt>
                                            <dd className="text-foreground">{drawerEntry.grade_info}</dd>
                                            <dt className="text-muted-foreground">Submitted by</dt>
                                            <dd className="text-foreground">{drawerEntry.sender_name}{drawerEntry.location ? ` · ${drawerEntry.location}` : ''}{drawerEntry.submitted_by_contact ? ` · ${drawerEntry.submitted_by_contact}` : ''}</dd>
                                            <dt className="text-muted-foreground">Submitted at</dt>
                                            <dd className="text-foreground">{formatSubmittedAt(drawerEntry)}</dd>
                                            <dt className="text-muted-foreground">Received by</dt>
                                            <dd className="text-foreground">{drawerEntry.receiver_name || drawerEntry.received_by || '—'}{drawerEntry.received_at ? ` · ${formatEntryDateTime(drawerEntry.received_at)}` : ''}</dd>
                                            <dt className="text-muted-foreground">Encoded by</dt>
                                            <dd className="text-foreground">{drawerEntry.encoded_by || '—'}{drawerEntry.encoded_at ? ` · ${formatEntryDateTime(drawerEntry.encoded_at)}` : ''}</dd>
                                            {drawerEntry.status === 'Returned' && (
                                                <>
                                                    <dt className="text-muted-foreground">Returned by</dt>
                                                    <dd className="text-foreground">{drawerEntry.returned_by || '—'}{drawerEntry.returned_at ? ` · ${formatEntryDateTime(drawerEntry.returned_at)}` : ''}</dd>
                                                    <dt className="text-muted-foreground">Returned to</dt>
                                                    <dd className="text-foreground">{drawerEntry.returned_to || '—'}</dd>
                                                    <dt className="text-muted-foreground">Reason</dt>
                                                    <dd className="text-foreground">{drawerEntry.return_reason || '—'}</dd>
                                                </>
                                            )}
                                            {drawerEntry.remarks && (<><dt className="text-muted-foreground">Remarks</dt><dd className="text-foreground">{drawerEntry.remarks}</dd></>)}
                                        </dl>
                                    </section>

                                    <section>
                                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Timeline</h3>
                                        {(drawerEntry.events ?? []).length === 0 ? (
                                            <p className="mt-3 text-sm text-muted-foreground">No recorded events for this entry yet.</p>
                                        ) : (
                                            <ol className="mt-3 space-y-0">
                                                {drawerEntry.events!.map((event, index) => (
                                                    <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
                                                        {index < drawerEntry.events!.length - 1 && (
                                                            <span className="absolute left-[5px] top-4 h-full w-px bg-hairline" aria-hidden="true" />
                                                        )}
                                                        <span className="relative z-10 mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-card-light bg-ink" />
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-medium text-foreground">
                                                                {event.from_status ? `${event.from_status} → ` : ''}{event.to_status}
                                                            </p>
                                                            {event.note && <p className="mt-0.5 text-sm text-muted-foreground">{event.note}</p>}
                                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                                {event.user ? (event.user.name ?? event.user.username) + ' · ' : ''}
                                                                {formatEntryDateTime(event.created_at)}
                                                            </p>
                                                        </div>
                                                    </li>
                                                ))}
                                            </ol>
                                        )}
                                    </section>

                                    <div className="flex flex-wrap gap-2 border-t border-dashed border-hairline pt-4">
                                        {canReceive && drawerEntry.status === 'Pending' && !drawerEntry.received_by && (
                                            <Button size="sm" className="rounded-full bg-ink text-canvas hover:bg-ink/85" onClick={() => setVerifyAction({ type: 'receive', entry: drawerEntry })}>
                                                Verify & accept
                                            </Button>
                                        )}
                                        {canEncode && drawerEntry.received_by && drawerEntry.status === 'Accepted' && (
                                            <Button size="sm" className="rounded-full bg-ink text-canvas hover:bg-ink/85" onClick={() => setVerifyAction({ type: 'encode', entry: drawerEntry })}>
                                                Verify & encode
                                            </Button>
                                        )}
                                        {drawerEntry.received_by && drawerEntry.status !== 'Returned' && (
                                            <Button size="sm" variant="outline" className="rounded-full" onClick={() => setReturnEntry(drawerEntry)}>
                                                Mark as returned
                                            </Button>
                                        )}
                                        <Button size="sm" variant="ghost" className="rounded-full" asChild>
                                            <Link href={`/logbooks/${drawerEntry.id}`}>Open full record</Link>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </SheetContent>
                </Sheet>

                <VerifyDialog action={verifyAction} onClose={() => setVerifyAction(null)} />
                <ReturnDialog entry={returnEntry} onClose={() => setReturnEntry(null)} />
            </div>
        </>
    );
}

LogbooksIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Logbook', href: '/logbook' },
    ],
};
