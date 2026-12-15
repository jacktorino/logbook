import { Head, Link, router, usePage } from '@inertiajs/react';
import { CornerUpLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { dashboard } from '@/routes';
import type { Auth } from '@/types';
import { useState } from 'react';

type ReturnedDoc = {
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
    returned_by: string | null;
    returned_at: string | null;
    date_received: string;
    remarks: string | null;
    status: string;
};

type Props = {
    logbooks: { data: ReturnedDoc[]; links: { url: string | null; label: string; active: boolean }[] };
    filters: { search?: string };
    canManageAll: boolean;
};

export default function Returned({ logbooks, filters }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const [search, setSearch] = useState(filters.search ?? '');

    function applyFilters(e: React.FormEvent) {
        e.preventDefault();
        router.get('/logbooks/reports/returned', { search: search || undefined }, { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title="Returned Documents" />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Returned Documents</h1>
                        <p className="text-sm text-muted-foreground">
                            Trace returned documents, who submitted/received them, and where.
                        </p>
                    </div>
                    <Button variant="outline" asChild><Link href="/logbooks">Back to logbooks</Link></Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Filter returned documents</CardTitle>
                        <CardDescription>Search by student, submitter, document type, or location.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={applyFilters} className="flex flex-col gap-3 sm:flex-row">
                            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search returned documents..." className="sm:max-w-sm" />
                            <Button type="submit" variant="secondary">Apply</Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        {logbooks.data.length === 0 ? (
                            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                                No returned documents found.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b text-left text-muted-foreground">
                                            <th className="py-2 pr-3 font-medium">Document</th>
                                            <th className="py-2 pr-3 font-medium">Student / submitter</th>
                                            <th className="py-2 pr-3 font-medium">Where received</th>
                                            <th className="py-2 pr-3 font-medium">Received by</th>
                                            <th className="py-2 pr-3 font-medium">Returned by / at</th>
                                            <th className="py-2 pr-3 font-medium">Remarks</th>
                                            <th className="py-2 font-medium">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logbooks.data.map((row) => (
                                            <tr key={row.id} className="border-b align-top last:border-0">
                                                <td className="py-3 pr-3">
                                                    <div className="font-medium">{row.doc_type}</div>
                                                    <div className="text-xs text-muted-foreground">{row.subject_code} · {row.school_year}</div>
                                                </td>
                                                <td className="py-3 pr-3">
                                                    <div className="font-medium">{row.full_name}</div>
                                                    <div className="text-xs text-muted-foreground">ID: {row.student_id}</div>
                                                    <div className="text-xs text-muted-foreground">Submitted by: {row.sender_name}</div>
                                                </td>
                                                <td className="py-3 pr-3">
                                                    <div>{row.location || '—'}</div>
                                                    <div className="text-xs text-muted-foreground">Received: {row.date_received}</div>
                                                </td>
                                                <td className="py-3 pr-3">{row.received_by || '—'}</td>
                                                <td className="py-3 pr-3">
                                                    <div className="font-medium">{row.returned_by || '—'}</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {row.returned_at ? new Date(row.returned_at).toLocaleString() : '—'}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">Encoded by: {row.encoded_by || '—'}</div>
                                                </td>
                                                <td className="py-3 pr-3 text-xs text-muted-foreground">{row.remarks || '—'}</td>
                                                <td className="py-3"><Badge variant="destructive">{row.status}</Badge></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {logbooks.links.length > 3 && (
                            <div className="mt-4 flex flex-wrap gap-1">
                                {logbooks.links.map((link, i) => (
                                    <Button
                                        key={i}
                                        variant={link.active ? 'default' : 'outline'}
                                        size="sm"
                                        disabled={!link.url}
                                        onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

Returned.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Logbooks', href: '/logbooks' },
        { title: 'Returned Documents', href: '/logbooks/reports/returned' },
    ],
};
