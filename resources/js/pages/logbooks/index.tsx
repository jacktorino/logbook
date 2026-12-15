import { Head, Link, router } from '@inertiajs/react';
import {
    Copy,
    CornerUpLeft,
    Flag,
    FlagOff,
    MoreHorizontal,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { dashboard } from '@/routes';
import { useState } from 'react';

type Logbook = {
    id: number;
    student_id: string;
    full_name: string;
    email_address: string | null;
    grade_info: string;
    subject_code: string;
    school_year: string;
    date_received: string;
    sender_name: string;
    location: string | null;
    submitted_at: string | null;
    log_date: string | null;
    log_timestamp: string | null;
    doc_type: string;
    file_name: string;
    file_link: string | null;
    uploaded_by: string;
    received_by: string | null;
    receiver_name?: string | null;
    received_at: string | null;
    encoded_by: string | null;
    encoded_at: string | null;
    flagged_for_return: number;
    status: string;
    remarks: string | null;
};

type Paginated<T> = {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total?: number;
};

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
    logbooks: Paginated<Logbook>;
    filters: { search?: string; status?: string; flagged?: boolean; period?: string };
    period?: string;
    counts?: Counts;
    stats?: Counts;
    canManageAll: boolean;
    canEncode: boolean;
    canReceive: boolean;
};

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
});

function formatDateTime(value: string | null): string {
    if (!value) {
        return '—';
    }

    // Format the stored wall-clock time directly so it is not shifted by the browser timezone.
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    if (match) {
        const [, year, month, day, hour, minute] = match;
        return dateTimeFormat.format(
            new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)),
        );
    }

    return dateTimeFormat.format(new Date(value));
}

function formatSubmitted(row: Logbook): string {
    if (row.submitted_at) {
        return formatDateTime(row.submitted_at);
    }
    if (row.log_date) {
        return row.log_timestamp ? `${row.log_date}, ${row.log_timestamp}` : row.log_date;
    }
    return '—';
}

export default function LogbooksIndex({
    logbooks,
    filters,
    counts: countsProp,
    stats,
    canEncode,
    canReceive,
}: Props) {
    const counts: Counts = countsProp ?? stats ?? {
        all: logbooks.total ?? logbooks.data.length,
        pending: 0,
        accepted: 0,
        encoded: 0,
        returned: 0,
    };
    const needsReturnCount = counts.needs_return ?? counts.flagged ?? 0;
    const [search, setSearch] = useState(filters.search ?? '');
    const [verifyAction, setVerifyAction] = useState<{
        type: 'receive' | 'encode';
        row: Logbook;
    } | null>(null);
    const [verified, setVerified] = useState(false);

    const hasActiveFilters = Boolean(search || filters.status || filters.flagged);

    const statusOptions: { value: string; label: string }[] = [
        { value: '', label: `All statuses (${counts.all})` },
        { value: 'Pending', label: `Pending (${counts.pending})` },
        { value: 'Received', label: `Accepted (${counts.accepted})` },
        { value: 'Encoded', label: `Encoded (${counts.encoded})` },
        { value: 'Returned', label: `Returned (${counts.returned})` },
        { value: 'needs_return', label: `Needs return (${needsReturnCount})` },
    ];

    const selectedStatus = filters.flagged ? 'needs_return' : (filters.status ?? '');

    function goTo(params: { search?: string; status?: string; flagged?: number }) {
        router.get('/logbooks', params, { preserveState: true, replace: true });
    }

    function applyStatus(value: string) {
        goTo({
            search: search || undefined,
            status: value && value !== 'needs_return' ? value : undefined,
            flagged: value === 'needs_return' ? 1 : undefined,
        });
    }

    function applySearch(e: React.FormEvent) {
        e.preventDefault();
        goTo({
            search: search || undefined,
            status: filters.status || undefined,
            flagged: filters.flagged ? 1 : undefined,
        });
    }

    function clearFilters() {
        setSearch('');
        goTo({});
    }

    function destroy(id: number) {
        if (confirm('Delete this record?')) {
            router.delete(`/logbooks/${id}`);
        }
    }

    function openVerification(type: 'receive' | 'encode', row: Logbook) {
        setVerifyAction({ type, row });
        setVerified(false);
    }

    function confirmVerification() {
        if (!verifyAction || !verified) {
            return;
        }

        const url =
            verifyAction.type === 'receive'
                ? `/logbooks/${verifyAction.row.id}/receive`
                : `/logbooks/${verifyAction.row.id}/encode`;

        router.patch(url, {}, {
            preserveScroll: true,
            onSuccess: () => {
                setVerifyAction(null);
                setVerified(false);
            },
        });
    }

    function flag(id: number) {
        if (
            confirm(
                'Flag this document for return?\n\nUse this when the physical document is missing, incomplete, or the submitted details do not match.',
            )
        ) {
            router.patch(`/logbooks/${id}/flag`, {}, { preserveScroll: true });
        }
    }

    function unflag(id: number) {
        router.patch(`/logbooks/${id}/unflag`, {}, { preserveScroll: true });
    }

    function markReturned(id: number) {
        if (confirm('Mark this document as returned with the current date and time?')) {
            router.patch(`/logbooks/${id}/return`, {}, { preserveScroll: true });
        }
    }

    return (
        <>
            <Head title="Incoming Forms" />
            <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                            Incoming Forms
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Submitters send the document details only. Verify them against the
                            physical document, then accept or encode.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/logbooks/create">
                            <Plus className="mr-1.5 size-4" />
                            Log a document
                        </Link>
                    </Button>
                </div>

                <div className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card shadow-sm lg:grid-cols-4">
                    <SummaryStat label="Awaiting acceptance" value={counts.pending} highlight />
                    <SummaryStat label="Accepted" value={counts.accepted} />
                    <SummaryStat label="Encoded" value={counts.encoded} />
                    <SummaryStat label="Returned" value={counts.returned} />
                </div>

                {needsReturnCount > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        <Flag className="size-4 shrink-0" />
                        <span>
                            {needsReturnCount}{' '}
                            {needsReturnCount === 1 ? 'document is' : 'documents are'} flagged for
                            return.
                        </span>
                        {!filters.flagged ? (
                            <button
                                type="button"
                                onClick={() => applyStatus('needs_return')}
                                className="ml-auto font-medium underline underline-offset-4 hover:no-underline"
                            >
                                View flagged documents
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="ml-auto font-medium underline underline-offset-4 hover:no-underline"
                            >
                                Show all documents
                            </button>
                        )}
                    </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <form onSubmit={applySearch} className="relative w-full sm:max-w-sm">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by student ID, name, or subject"
                            className="h-10 pl-9"
                        />
                    </form>

                    <select
                        value={selectedStatus}
                        onChange={(e) => applyStatus(e.target.value)}
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-xs"
                        aria-label="Filter by status"
                    >
                        {statusOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    {hasActiveFilters && (
                        <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                            <X className="mr-1.5 size-4" />
                            Clear filters
                        </Button>
                    )}

                    <span className="text-sm text-muted-foreground sm:ml-auto">
                        {logbooks.total ?? counts.all} document
                        {(logbooks.total ?? counts.all) === 1 ? '' : 's'}
                    </span>
                </div>

                <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[960px] text-sm">
                            <thead>
                                <tr className="border-b bg-muted/40 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    <th className="px-4 py-3">Student</th>
                                    <th className="px-4 py-3">Subject</th>
                                    <th className="px-4 py-3">Grade</th>
                                    <th className="px-4 py-3">Submitted</th>
                                    <th className="px-4 py-3">Handled by</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Encoded</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logbooks.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center">
                                            <p className="font-medium text-foreground">
                                                No documents found
                                            </p>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {hasActiveFilters
                                                    ? 'Try a different search or clear the filters.'
                                                    : 'New submissions will appear here once received.'}
                                            </p>
                                            {hasActiveFilters ? (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="mt-4"
                                                    onClick={clearFilters}
                                                >
                                                    Clear filters
                                                </Button>
                                            ) : (
                                                <Button size="sm" className="mt-4" asChild>
                                                    <Link href="/logbooks/create">
                                                        Log a document
                                                    </Link>
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ) : (
                                    logbooks.data.map((row) => {
                                        const needsReturn =
                                            row.flagged_for_return === 1 && row.status !== 'Returned';
                                        const receiver =
                                            row.receiver_name || row.received_by || null;

                                        return (
                                            <tr
                                                key={row.id}
                                                className="border-b align-top last:border-0 hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="font-medium text-foreground">
                                                        {row.full_name}
                                                    </div>
                                                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                        <span>{row.student_id}</span>
                                                        <button
                                                            type="button"
                                                            title="Copy student ID"
                                                            aria-label="Copy student ID"
                                                            className="transition hover:text-foreground"
                                                            onClick={() =>
                                                                navigator.clipboard?.writeText(
                                                                    row.student_id,
                                                                )
                                                            }
                                                        >
                                                            <Copy className="size-3" />
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="font-medium text-foreground">
                                                        {row.subject_code}
                                                    </div>
                                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                                        {row.doc_type} · {row.school_year}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-foreground">
                                                    {row.grade_info}
                                                </td>

                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <div className="text-foreground">
                                                        {formatSubmitted(row)}
                                                    </div>
                                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                                        by {row.sender_name}
                                                        {row.location ? ` · ${row.location}` : ''}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3">
                                                    {receiver ? (
                                                        <>
                                                            <div className="text-foreground">
                                                                {receiver}
                                                            </div>
                                                            <div className="mt-0.5 text-xs text-muted-foreground">
                                                                {row.encoded_by
                                                                    ? `Encoded by ${row.encoded_by}`
                                                                    : 'Received'}
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            Not yet accepted
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3">
                                                    <StatusBadge status={row.status} />
                                                    {needsReturn && (
                                                        <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-amber-700">
                                                            <Flag className="size-3" />
                                                            Needs return
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="whitespace-nowrap px-4 py-3 text-foreground">
                                                    {row.encoded_at ? (
                                                        formatDateTime(row.encoded_at)
                                                    ) : (
                                                        <span className="text-muted-foreground">—</span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1">
                                                        {canReceive &&
                                                            row.status === 'Pending' &&
                                                            !row.received_by && (
                                                                <Button
                                                                    size="sm"
                                                                    data-testid="accept-document"
                                                                    onClick={() => openVerification('receive', row)}
                                                                >
                                                                    Accept
                                                                </Button>
                                                            )}
                                                        {canEncode &&
                                                            row.received_by &&
                                                            row.status === 'Received' && (
                                                                <Button
                                                                    size="sm"
                                                                    data-testid="encode-document"
                                                                    onClick={() => openVerification('encode', row)}
                                                                >
                                                                    Encode
                                                                </Button>
                                                            )}

                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-8"
                                                            asChild
                                                            title="Edit"
                                                        >
                                                            <Link href={`/logbooks/${row.id}/edit`}>
                                                                <Pencil className="size-4" />
                                                                <span className="sr-only">Edit</span>
                                                            </Link>
                                                        </Button>

                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="size-8"
                                                                    aria-label="More actions"
                                                                >
                                                                    <MoreHorizontal className="size-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent
                                                                align="end"
                                                                className="w-52"
                                                            >
                                                                {needsReturn ? (
                                                                    <DropdownMenuItem
                                                                        onSelect={() => unflag(row.id)}
                                                                    >
                                                                        <FlagOff className="mr-2 size-4" />
                                                                        Remove return flag
                                                                    </DropdownMenuItem>
                                                                ) : (
                                                                    row.status !== 'Returned' && (
                                                                        <DropdownMenuItem
                                                                            onSelect={() => flag(row.id)}
                                                                        >
                                                                            <Flag className="mr-2 size-4" />
                                                                            Flag for return
                                                                        </DropdownMenuItem>
                                                                    )
                                                                )}
                                                                {row.received_by &&
                                                                    row.status !== 'Returned' && (
                                                                        <DropdownMenuItem
                                                                            onSelect={() =>
                                                                                markReturned(row.id)
                                                                            }
                                                                        >
                                                                            <CornerUpLeft className="mr-2 size-4" />
                                                                            Mark as returned
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    className="text-destructive focus:text-destructive"
                                                                    onSelect={() => destroy(row.id)}
                                                                >
                                                                    <Trash2 className="mr-2 size-4" />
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
                        <div className="flex flex-wrap items-center gap-1 border-t px-4 py-3">
                            {logbooks.links.map((link, i) => (
                                <Button
                                    key={i}
                                    variant={link.active ? 'default' : 'outline'}
                                    size="sm"
                                    disabled={!link.url}
                                    onClick={() =>
                                        link.url &&
                                        router.get(link.url, {}, { preserveState: true })
                                    }
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}
                </div>

                <Dialog
                    open={verifyAction !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setVerifyAction(null);
                            setVerified(false);
                        }
                    }}
                >
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>
                                {verifyAction?.type === 'receive'
                                    ? 'Verify and accept document'
                                    : 'Verify and encode document'}
                            </DialogTitle>
                            <DialogDescription>
                                {verifyAction?.type === 'receive'
                                    ? 'Check these submitted details against the physical document. If anything is incorrect or missing, cancel and flag the document for return instead of accepting it.'
                                    : 'Check these details against the physical document before encoding. Only encode once everything matches.'}
                            </DialogDescription>
                        </DialogHeader>

                        {verifyAction && (
                            <dl className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-2 rounded-lg border bg-muted/30 px-4 py-3 text-sm">
                                <dt className="text-muted-foreground">Student</dt>
                                <dd className="font-medium text-foreground">
                                    {verifyAction.row.full_name} ({verifyAction.row.student_id})
                                </dd>
                                <dt className="text-muted-foreground">Subject</dt>
                                <dd className="font-medium text-foreground">
                                    {verifyAction.row.subject_code}
                                </dd>
                                <dt className="text-muted-foreground">Form type</dt>
                                <dd className="font-medium text-foreground">
                                    {verifyAction.row.doc_type}
                                </dd>
                                <dt className="text-muted-foreground">Term</dt>
                                <dd className="font-medium text-foreground">
                                    {verifyAction.row.school_year}
                                </dd>
                                <dt className="text-muted-foreground">Grade</dt>
                                <dd className="font-medium text-foreground">
                                    {verifyAction.row.grade_info}
                                </dd>
                                <dt className="text-muted-foreground">Submitted by</dt>
                                <dd className="font-medium text-foreground">
                                    {verifyAction.row.sender_name}
                                    {verifyAction.row.location
                                        ? ` · ${verifyAction.row.location}`
                                        : ''}
                                </dd>
                                <dt className="text-muted-foreground">Submitted at</dt>
                                <dd className="font-medium text-foreground">
                                    {formatSubmitted(verifyAction.row)}
                                </dd>
                            </dl>
                        )}

                        <div className="flex items-start gap-3">
                            <Checkbox
                                id="verified-physical-document"
                                checked={verified}
                                onCheckedChange={(value) => setVerified(Boolean(value))}
                            />
                            <label
                                htmlFor="verified-physical-document"
                                className="text-sm leading-snug text-foreground"
                            >
                                I have checked the physical document and the details above are
                                correct.
                            </label>
                        </div>

                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setVerifyAction(null);
                                    setVerified(false);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                disabled={!verified}
                                data-testid="confirm-verification"
                                onClick={confirmVerification}
                            >
                                {verifyAction?.type === 'receive'
                                    ? 'Verify & accept'
                                    : 'Verify & encode'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

function SummaryStat({
    label,
    value,
    highlight = false,
}: {
    label: string;
    value: number;
    highlight?: boolean;
}) {
    return (
        <div className="border-b px-5 py-4 odd:border-r lg:border-b-0 lg:[&:not(:last-child)]:border-r">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {label}
            </div>
            <div
                className={`mt-1 text-2xl font-semibold tabular-nums ${
                    highlight && value > 0 ? 'text-amber-700' : 'text-foreground'
                }`}
            >
                {value}
            </div>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const normalized = status.toLowerCase();

    const styles: Record<string, { label: string; className: string; dot: string }> = {
        pending: {
            label: 'Pending',
            className: 'border-amber-200 bg-amber-50 text-amber-800',
            dot: 'bg-amber-500',
        },
        received: {
            label: 'Accepted',
            className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
            dot: 'bg-emerald-500',
        },
        encoded: {
            label: 'Encoded',
            className: 'border-sky-200 bg-sky-50 text-sky-800',
            dot: 'bg-sky-500',
        },
        completed: {
            label: 'Encoded',
            className: 'border-sky-200 bg-sky-50 text-sky-800',
            dot: 'bg-sky-500',
        },
        returned: {
            label: 'Returned',
            className: 'border-rose-200 bg-rose-50 text-rose-800',
            dot: 'bg-rose-500',
        },
    };

    const style = styles[normalized] ?? {
        label: status,
        className: 'border-border bg-muted text-foreground',
        dot: 'bg-muted-foreground',
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${style.className}`}
        >
            <span className={`size-1.5 rounded-full ${style.dot}`} />
            {style.label}
        </span>
    );
}

LogbooksIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Incoming Forms', href: '/logbooks' },
    ],
};
