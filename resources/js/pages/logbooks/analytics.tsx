import { Head, Link, useForm } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import TitleReveal from '@/motion/TitleReveal';

type Props = {
    filters: { from?: string | null; to?: string | null };
    summary: { total_encoded: number; encoded_today: number; returned: number };
    byEncoder: { encoded_by: string; total: number }[];
    byDate: { encoded_date: string; total: number }[];
    recentEncoded: {
        id: number;
        reference_no?: string | null;
        student_id: string;
        full_name: string;
        doc_type: string;
        subject_code: string;
        school_year: string;
        sender_name: string;
        location: string | null;
        received_by: string | null;
        encoded_by: string | null;
        encoded_at: string;
        status: string;
        file_name: string;
    }[];
};

function formatDateTime(value: string): string {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    const date = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]))
        : new Date(value);
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).format(date);
}

export default function Analytics({ filters, summary, byEncoder, byDate, recentEncoded }: Props) {
    const form = useForm({ from: filters.from ?? '', to: filters.to ?? '' });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.get('/analytics', { preserveState: true, replace: true });
    }

    const rangeLabel = filters.from || filters.to ? `${filters.from ?? '…'} to ${filters.to ?? '…'}` : 'All dates';

    return (
        <>
            <Head title="Encoded Analytics" />
            <div className="flex flex-col gap-5">
                <div className="hidden print:block">
                    <h1 className="text-2xl font-semibold">Encoded Documents Report</h1>
                    <p className="mt-1 text-sm">
                        Date range: {rangeLabel} · Generated {new Date().toLocaleDateString('en-US')}
                    </p>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
                    <div>
                        <TitleReveal text="Encoded Analytics" className="text-[40px] font-semibold leading-tight tracking-tight text-foreground" />
                        <p className="mt-1 text-sm text-muted-foreground">Encoded output per encoder and date. Print-ready.</p>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => window.print()} className="rounded-full bg-ink text-canvas hover:bg-ink/85">
                            <Printer className="mr-1.5 size-4" strokeWidth={1.5} />
                            Print report
                        </Button>
                        <Button variant="outline" className="rounded-full border-hairline bg-card-light" asChild>
                            <Link href="/logbook">Back to logbook</Link>
                        </Button>
                    </div>
                </div>

                <form onSubmit={submit} className="flex flex-wrap items-end gap-3 rounded-[24px] border border-hairline bg-card-light p-5 shadow-sm print:hidden">
                    <div className="grid gap-2">
                        <Label htmlFor="from">From</Label>
                        <Input id="from" type="date" value={form.data.from} onChange={(e) => form.setData('from', e.target.value)} className="rounded-full border-hairline bg-card-light" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="to">To</Label>
                        <Input id="to" type="date" value={form.data.to} onChange={(e) => form.setData('to', e.target.value)} className="rounded-full border-hairline bg-card-light" />
                    </div>
                    <Button type="submit" variant="outline" disabled={form.processing} className="rounded-full border-hairline">
                        Apply
                    </Button>
                    <span className="pb-2 text-sm text-muted-foreground">{rangeLabel}</span>
                </form>

                <div className="grid gap-4 md:grid-cols-3">
                    {[
                        { label: 'Total encoded', value: summary.total_encoded, sub: 'In selected range' },
                        { label: 'Encoded today', value: summary.encoded_today, sub: "Today's encoded documents" },
                        { label: 'Returned', value: summary.returned, sub: 'Returned documents' },
                    ].map((card) => (
                        <div key={card.label} className="rounded-[24px] border border-hairline bg-card-light p-6 shadow-sm">
                            <p className="text-[13px] font-medium text-muted-foreground">{card.label}</p>
                            <p className="mt-2 text-[32px] font-semibold leading-none tracking-tight text-foreground">{card.value.toLocaleString()}</p>
                            <p className="mt-2 text-xs text-muted-foreground">{card.sub}</p>
                        </div>
                    ))}
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <section className="rounded-[24px] border border-hairline bg-card-light p-6 shadow-sm">
                        <h2 className="text-[15px] font-semibold text-foreground">Encoded by encoder</h2>
                        <div className="mt-4 space-y-2">
                            {byEncoder.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No encoded documents in this range.</p>
                            ) : (
                                byEncoder.map((row) => (
                                    <div key={row.encoded_by} className="flex items-center justify-between rounded-2xl border border-dashed border-hairline px-4 py-2.5 text-sm">
                                        <span className="font-medium text-foreground">{row.encoded_by}</span>
                                        <span className="font-mono text-muted-foreground">{row.total} encoded</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>

                    <section className="rounded-[24px] border border-hairline bg-card-light p-6 shadow-sm">
                        <h2 className="text-[15px] font-semibold text-foreground">Encoded by date</h2>
                        <div className="mt-4 space-y-2">
                            {byDate.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No encoded documents in this range.</p>
                            ) : (
                                byDate.map((row) => (
                                    <div key={row.encoded_date} className="flex items-center justify-between rounded-2xl border border-dashed border-hairline px-4 py-2.5 text-sm">
                                        <span className="font-mono text-foreground">{row.encoded_date}</span>
                                        <span className="font-mono text-muted-foreground">{row.total} encoded</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </div>

                <section className="overflow-hidden rounded-[24px] border border-hairline bg-card-light shadow-sm">
                    <div className="border-b border-dashed border-hairline px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-foreground">Encoded document details</h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">Up to 50 most recently encoded documents.</p>
                    </div>
                    {recentEncoded.length === 0 ? (
                        <p className="px-6 py-8 text-sm text-muted-foreground">No encoded documents in this range.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-sm">
                                <thead>
                                    <tr className="bg-muted/40 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                        <th className="px-4 py-3">Reference</th>
                                        <th className="px-4 py-3">Encoded at</th>
                                        <th className="px-4 py-3">Document</th>
                                        <th className="px-4 py-3">Student / submitter</th>
                                        <th className="px-4 py-3">Where</th>
                                        <th className="px-4 py-3">Received by</th>
                                        <th className="px-4 py-3">Encoded by</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentEncoded.map((row) => (
                                        <tr key={row.id} className="border-b border-hairline/70 last:border-0">
                                            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-foreground">{row.reference_no ?? `#${row.id}`}</td>
                                            <td className="whitespace-nowrap px-4 py-3 text-foreground">{formatDateTime(row.encoded_at)}</td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-foreground">{row.doc_type}</div>
                                                <div className="text-xs text-muted-foreground">{row.subject_code} · {row.school_year}</div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-foreground">{row.full_name}</div>
                                                <div className="text-xs text-muted-foreground">ID: {row.student_id} · From: {row.sender_name}</div>
                                            </td>
                                            <td className="px-4 py-3 text-foreground">{row.location || '—'}</td>
                                            <td className="px-4 py-3 text-foreground">{row.received_by || '—'}</td>
                                            <td className="px-4 py-3 font-medium text-foreground">{row.encoded_by || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

Analytics.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Analytics', href: '/analytics' },
    ],
};
