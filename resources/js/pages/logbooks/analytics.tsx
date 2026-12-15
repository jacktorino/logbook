import { Head, Link, useForm } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dashboard } from '@/routes';

type Props = {
    filters: { from?: string | null; to?: string | null };
    summary: { total_encoded: number; encoded_today: number; returned: number };
    byEncoder: { encoded_by: string; total: number }[];
    byDate: { encoded_date: string; total: number }[];
    recentEncoded: {
        id: number;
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
    canManageAll: boolean;
};

export default function Analytics({ filters, summary, byEncoder, byDate, recentEncoded }: Props) {
    const form = useForm({ from: filters.from ?? '', to: filters.to ?? '' });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.get('/logbooks/reports/analytics', { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title="Encoded Analytics" />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Encoded Document Analytics</h1>
                        <p className="text-sm text-muted-foreground">Review encoded output by encoder and date. Print-ready report.</p>
                    </div>
                    <div className="flex flex-wrap gap-2 no-print">
                        <Button onClick={() => window.print()}><Printer className="mr-2 size-4" />Print report</Button>
                        <Button variant="outline" asChild><Link href="/logbooks">Back to logbooks</Link></Button>
                    </div>
                </div>

                <Card className="no-print">
                    <CardHeader>
                        <CardTitle className="text-base">Date range</CardTitle>
                        <CardDescription>Filter the encoded report by encoded date.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="grid gap-2">
                                <Label htmlFor="from">From</Label>
                                <Input id="from" type="date" value={form.data.from} onChange={(e) => form.setData('from', e.target.value)} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="to">To</Label>
                                <Input id="to" type="date" value={form.data.to} onChange={(e) => form.setData('to', e.target.value)} />
                            </div>
                            <Button type="submit" variant="secondary" disabled={form.processing}>Apply</Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total encoded</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{summary.total_encoded}</div><p className="text-xs text-muted-foreground">In selected range</p></CardContent></Card>
                    <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Encoded today</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{summary.encoded_today}</div><p className="text-xs text-muted-foreground">Today&apos;s encoded documents</p></CardContent></Card>
                    <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Returned</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{summary.returned}</div><p className="text-xs text-muted-foreground">Returned documents in scope</p></CardContent></Card>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Encoded by encoder</CardTitle>
                            <CardDescription>Counts per encoder in the selected date range.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {byEncoder.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No encoded documents in this range.</p>
                            ) : (
                                <div className="space-y-2">
                                    {byEncoder.map((row) => (
                                        <div key={row.encoded_by} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                                            <span className="font-medium">{row.encoded_by}</span>
                                            <span className="text-muted-foreground">{row.total} encoded</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Encoded by date</CardTitle>
                            <CardDescription>Latest 30 days with encoded documents.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {byDate.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No encoded documents in this range.</p>
                            ) : (
                                <div className="space-y-2">
                                    {byDate.map((row) => (
                                        <div key={row.encoded_date} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                                            <span className="font-medium">{row.encoded_date}</span>
                                            <span className="text-muted-foreground">{row.total} encoded</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Encoded document details</CardTitle>
                        <CardDescription>Up to 50 most recently encoded documents.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recentEncoded.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No encoded documents in this range.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b text-left text-muted-foreground">
                                            <th className="py-2 pr-3 font-medium">Encoded at</th>
                                            <th className="py-2 pr-3 font-medium">Document</th>
                                            <th className="py-2 pr-3 font-medium">Student / submitter</th>
                                            <th className="py-2 pr-3 font-medium">Where</th>
                                            <th className="py-2 pr-3 font-medium">Received by</th>
                                            <th className="py-2 font-medium">Encoded by</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentEncoded.map((row) => (
                                            <tr key={row.id} className="border-b last:border-0">
                                                <td className="py-2 pr-3">{new Date(row.encoded_at).toLocaleString()}</td>
                                                <td className="py-2 pr-3">
                                                    <div className="font-medium">{row.doc_type}</div>
                                                    <div className="text-xs text-muted-foreground">{row.subject_code} · {row.school_year}</div>
                                                </td>
                                                <td className="py-2 pr-3">
                                                    <div>{row.full_name}</div>
                                                    <div className="text-xs text-muted-foreground">ID: {row.student_id} · From: {row.sender_name}</div>
                                                </td>
                                                <td className="py-2 pr-3">{row.location || '—'}</td>
                                                <td className="py-2 pr-3">{row.received_by || '—'}</td>
                                                <td className="py-2 font-medium">{row.encoded_by || '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

Analytics.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Logbooks', href: '/logbooks' },
        { title: 'Encoded Analytics', href: '/logbooks/reports/analytics' },
    ],
};
