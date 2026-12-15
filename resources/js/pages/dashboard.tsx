import { Head, Link, usePage } from '@inertiajs/react';
import { AlertTriangle, BarChart3, ClipboardList, CornerUpLeft, FileClock, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { dashboard } from '@/routes';
import type { Auth } from '@/types';

type LogbookRow = {
    id: number;
    student_id: string;
    full_name: string;
    subject_code: string;
    doc_type: string;
    grade_info: string;
    school_year: string;
    status: string;
    flagged_for_return: number;
    log_date: string | null;
    uploaded_by: string;
    received_by: string | null;
    encoded_by: string | null;
    encoded_at: string | null;
    file_name: string;
};

type Props = {
    role: 'admin' | 'receiver' | 'encoder';
    stats: {
        total: number;
        pending: number;
        flagged: number;
        today: number;
        received: number;
        encoded: number;
        returned: number;
    };
    recentLogbooks: LogbookRow[];
    adminStats: {
        users: number;
        admins: number;
        receivers: number;
        encoders: number;
        uploaded_by_breakdown: { uploaded_by: string; total: number }[];
    } | null;
};

function roleLabel(role: Props['role']): string {
    if (role === 'admin') return 'Administrator';
    if (role === 'receiver') return 'Receiver';
    return 'Encoder';
}

export default function Dashboard({ role, stats, recentLogbooks, adminStats }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const isAdmin = role === 'admin';
    const isEncoder = role === 'encoder';

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm text-muted-foreground">
                            {isAdmin ? 'Administrator overview' : `${roleLabel(role)} overview`}
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Welcome back, {auth.user.name || auth.user.username}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {isAdmin
                                ? 'Monitor all submitted, encoded, and returned documents across the department.'
                                : isEncoder
                                    ? 'Receive documents and encode them with the current date and time.'
                                    : 'Accept submitted documents and track what was received and where.'}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button asChild><Link href="/logbooks/create">Receive document</Link></Button>
                        <Button variant="outline" asChild><Link href="/logbooks">Open logbooks</Link></Button>
                        <Button variant="outline" asChild><Link href="/logbooks/reports/returned"><CornerUpLeft className="mr-2 size-4" />Returned</Link></Button>
                        {(isAdmin || isEncoder) && <Button variant="outline" asChild><Link href="/logbooks/reports/analytics"><BarChart3 className="mr-2 size-4" />Analytics</Link></Button>}
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                    <StatCard title={isAdmin ? 'Total documents' : 'My documents'} value={stats.total} icon={ClipboardList} description="Documents in scope" />
                    <StatCard title="Pending" value={stats.pending} icon={FileClock} description="Awaiting department acceptance" />
                    <StatCard title="Received" value={stats.received} icon={FileClock} description="Received/submitted documents" />
                    <StatCard title="Encoded" value={stats.encoded} icon={ClipboardList} description="Encoded by department" />
                    <StatCard title="Returned" value={stats.returned} icon={AlertTriangle} description="Returned documents" />
                </div>

                {isAdmin && adminStats && (
                    <div className="grid gap-4 lg:grid-cols-3">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Users className="size-4" /> Users
                                </CardTitle>
                                <CardDescription>System user breakdown</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <div className="flex justify-between"><span>Total users</span><span className="font-medium">{adminStats.users}</span></div>
                                <div className="flex justify-between"><span>Admins</span><span className="font-medium">{adminStats.admins}</span></div>
                                <div className="flex justify-between"><span>Receivers</span><span className="font-medium">{adminStats.receivers}</span></div>
                                <div className="flex justify-between"><span>Encoders</span><span className="font-medium">{adminStats.encoders}</span></div>
                            </CardContent>
                        </Card>
                        <Card className="lg:col-span-2">
                            <CardHeader>
                                <CardTitle className="text-base">Top recorders</CardTitle>
                                <CardDescription>Who is receiving/recording the most documents</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    {adminStats.uploaded_by_breakdown.length === 0 && (
                                        <p className="text-sm text-muted-foreground">No records yet.</p>
                                    )}
                                    {adminStats.uploaded_by_breakdown.map((row) => (
                                        <div key={row.uploaded_by} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                                            <span className="font-medium">{row.uploaded_by || 'Unknown'}</span>
                                            <span className="text-muted-foreground">{row.total} records</span>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                <Card>
                    <CardHeader className="flex flex-row items-start justify-between gap-4">
                        <div>
                            <CardTitle>{isAdmin ? 'Recent documents' : 'My recent documents'}</CardTitle>
                            <CardDescription>
                                {isAdmin ? 'Latest documents from all users.' : 'Latest documents you received or encoded.'}
                            </CardDescription>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                            <Link href="/logbooks">Open logbooks</Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {recentLogbooks.length === 0 ? (
                            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                                No documents yet.{' '}
                                <Link href="/logbooks/create" className="underline underline-offset-4">Receive the first one</Link>.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b text-left text-muted-foreground">
                                            <th className="py-2 pr-4 font-medium">Student</th>
                                            <th className="py-2 pr-4 font-medium">Document</th>
                                            <th className="py-2 pr-4 font-medium">Status</th>
                                            {isAdmin && <th className="py-2 pr-4 font-medium">Handled by</th>}
                                            <th className="py-2 pr-4 font-medium">Received / encoded</th>
                                            <th className="py-2 font-medium">File</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentLogbooks.map((row) => (
                                            <tr key={row.id} className="border-b last:border-0">
                                                <td className="py-2 pr-4">
                                                    <div className="font-medium">{row.full_name}</div>
                                                    <div className="text-xs text-muted-foreground">{row.student_id} · {row.subject_code}</div>
                                                </td>
                                                <td className="py-2 pr-4">
                                                    <div>{row.doc_type}</div>
                                                    <div className="text-xs text-muted-foreground">{row.grade_info} · {row.school_year}</div>
                                                </td>
                                                <td className="py-2 pr-4">
                                                    <div className="flex items-center gap-2">
                                                        <StatusBadge status={row.status} />
                                                        {row.flagged_for_return === 1 && <Badge variant="destructive">Returned</Badge>}
                                                    </div>
                                                </td>
                                                {isAdmin && (
                                                    <td className="py-2 pr-4">
                                                        <div className="text-xs">Received: {row.received_by || '-'}</div>
                                                        <div className="text-xs">Encoded: {row.encoded_by || '-'}</div>
                                                    </td>
                                                )}
                                                <td className="py-2 pr-4">
                                                    <div>{row.log_date ?? '—'}</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {row.encoded_at ? `Encoded ${new Date(row.encoded_at).toLocaleString()}` : 'Not encoded'}
                                                    </div>
                                                </td>
                                                <td className="py-2 max-w-[180px] truncate" title={row.file_name}>{row.file_name}</td>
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

function StatCard({ title, value, icon: Icon, description }: { title: string; value: number; icon: typeof ClipboardList; description: string }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                <p className="text-xs text-muted-foreground">{description}</p>
            </CardContent>
        </Card>
    );
}

function StatusBadge({ status }: { status: string }) {
    const normalized = status.toLowerCase();
    if (normalized === 'encoded' || normalized === 'completed') {
        return <Badge className="bg-emerald-600 text-white hover:bg-emerald-600/90">{status}</Badge>;
    }
    if (normalized === 'received' || normalized === 'pending') {
        return <Badge variant="secondary">{status}</Badge>;
    }
    if (normalized === 'returned') {
        return <Badge variant="destructive">{status}</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};

