import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, CornerUpLeft, Flag, FlagOff } from 'lucide-react';
import { useState } from 'react';
import ReturnDialog from '@/components/return-dialog';
import VerifyDialog, { type VerifyAction } from '@/components/verify-dialog';
import { Button } from '@/components/ui/button';
import { router } from '@inertiajs/react';
import TitleReveal from '@/motion/TitleReveal';
import { formatEntryDateTime, formatSubmittedAt, type LogbookEntry } from '@/types/logbook';
import { cn } from '@/lib/utils';

type Props = {
    entry: LogbookEntry;
};

export default function ShowEntry({ entry }: Props) {
    const [verifyAction, setVerifyAction] = useState<VerifyAction | null>(null);
    const [returnOpen, setReturnOpen] = useState(false);

    const needsReturn = entry.flagged_for_return === 1 && entry.status !== 'Returned';

    function flag() {
        if (confirm('Flag this entry for return?')) {
            router.patch(`/logbooks/${entry.id}/flag`, {}, { preserveScroll: true });
        }
    }

    function unflag() {
        router.patch(`/logbooks/${entry.id}/unflag`, {}, { preserveScroll: true });
    }

    const rows: [string, string][] = [
        ['Reference', entry.reference_no ?? `#${entry.id}`],
        ['Batch', entry.batch_id ?? '—'],
        ['Student', `${entry.full_name} (${entry.student_id})`],
        ['Program', entry.program ?? '—'],
        ['Department', entry.department ?? '—'],
        ['Subject', `${entry.subject_code}${entry.subject_title ? ` · ${entry.subject_title}` : ''}`],
        ['Instructor', entry.instructor ?? '—'],
        ['Form type', entry.doc_type],
        ['Term', entry.school_year],
        ['Grade', entry.grade_info],
        ['Submitted by', `${entry.sender_name}${entry.location ? ` · ${entry.location}` : ''}${entry.submitted_by_contact ? ` · ${entry.submitted_by_contact}` : ''}`],
        ['Submitted at', formatSubmittedAt(entry)],
        ['Received by', `${entry.received_by || '—'}${entry.received_at ? ` · ${formatEntryDateTime(entry.received_at)}` : ''}`],
        ['Encoded by', `${entry.encoded_by || '—'}${entry.encoded_at ? ` · ${formatEntryDateTime(entry.encoded_at)}` : ''}`],
        ...(entry.status === 'Returned'
            ? [
                  ['Returned by', `${entry.returned_by || '—'}${entry.returned_at ? ` · ${formatEntryDateTime(entry.returned_at)}` : ''}`],
                  ['Returned to', entry.returned_to ?? '—'],
                  ['Return reason', entry.return_reason ?? '—'],
              ] as [string, string][]
            : []),
        ...(entry.remarks ? [['Remarks', entry.remarks] as [string, string]] : []),
    ];

    return (
        <>
            <Head title={entry.reference_no ?? 'Entry'} />
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
                <div>
                    <Link href="/logbook" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                        <ArrowLeft className="size-4" strokeWidth={1.5} />
                        Back to logbook
                    </Link>
                    <TitleReveal text={entry.reference_no ?? `Entry #${entry.id}`} className="mt-2 font-mono text-[32px] font-semibold leading-tight tracking-tight text-foreground" />
                    <p className="mt-1 text-sm text-muted-foreground">
                        {entry.full_name} · {entry.subject_code} · {entry.doc_type} · {entry.school_year}
                        {needsReturn ? ' · flagged for return' : ''}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {entry.status === 'Pending' && !entry.received_by && (
                        <Button className="rounded-full bg-ink text-canvas hover:bg-ink/85" onClick={() => setVerifyAction({ type: 'receive', entry })}>
                            Verify & accept
                        </Button>
                    )}
                    {entry.received_by && entry.status === 'Accepted' && (
                        <Button className="rounded-full bg-ink text-canvas hover:bg-ink/85" onClick={() => setVerifyAction({ type: 'encode', entry })}>
                            Verify & encode
                        </Button>
                    )}
                    {needsReturn ? (
                        <Button variant="outline" className="rounded-full" onClick={unflag}>
                            <FlagOff className="mr-1.5 size-4" strokeWidth={1.5} />
                            Remove return flag
                        </Button>
                    ) : (
                        entry.status !== 'Returned' && (
                            <Button variant="outline" className="rounded-full" onClick={flag}>
                                <Flag className="mr-1.5 size-4" strokeWidth={1.5} />
                                Flag for return
                            </Button>
                        )
                    )}
                    {entry.received_by && entry.status !== 'Returned' && (
                        <Button variant="outline" className="rounded-full" onClick={() => setReturnOpen(true)}>
                            <CornerUpLeft className="mr-1.5 size-4" strokeWidth={1.5} />
                            Mark as returned
                        </Button>
                    )}
                    <Button variant="ghost" className="rounded-full" asChild>
                        <Link href={`/logbooks/${entry.id}/edit`}>Edit details</Link>
                    </Button>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <section className="rounded-[24px] border border-hairline bg-card-light p-6">
                        <h2 className="text-[15px] font-semibold text-foreground">Details</h2>
                        <dl className="mt-4 grid grid-cols-[130px_1fr] gap-x-3 gap-y-2.5 text-sm">
                            {rows.map(([label, value]) => (
                                <div key={label} className="contents">
                                    <dt className="text-muted-foreground">{label}</dt>
                                    <dd className={cn('text-foreground', label === 'Reference' && 'font-mono font-medium')}>{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <section className="rounded-[24px] border border-hairline bg-card-light p-6">
                        <h2 className="text-[15px] font-semibold text-foreground">Timeline</h2>
                        {(entry.events ?? []).length === 0 ? (
                            <p className="mt-4 text-sm text-muted-foreground">No recorded events for this entry yet.</p>
                        ) : (
                            <ol className="mt-4">
                                {entry.events!.map((event, index) => (
                                    <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
                                        {index < entry.events!.length - 1 && (
                                            <span className="absolute left-[5px] top-4 h-full w-px bg-hairline" aria-hidden="true" />
                                        )}
                                        <span className="relative z-10 mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-card-light bg-ink" />
                                        <div>
                                            <p className="text-sm font-medium text-foreground">
                                                {event.from_status ? `${event.from_status} → ` : ''}
                                                {event.to_status}
                                            </p>
                                            {event.note && <p className="mt-0.5 text-sm text-muted-foreground">{event.note}</p>}
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                {event.user ? `${event.user.name ?? event.user.username} · ` : ''}
                                                {formatEntryDateTime(event.created_at)}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </div>

                <VerifyDialog action={verifyAction} onClose={() => setVerifyAction(null)} />
                <ReturnDialog entry={returnOpen ? entry : null} onClose={() => setReturnOpen(false)} />
            </div>
        </>
    );
}

ShowEntry.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Logbook', href: '/logbook' },
        { title: 'Entry', href: '#' },
    ],
};
