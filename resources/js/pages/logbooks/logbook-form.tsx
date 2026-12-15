import { Head, Link, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dashboard } from '@/routes';

type Logbook = {
    id?: number;
    firebase_doc_id?: string | null;
    student_id: string;
    full_name: string;
    email_address?: string | null;
    grade_info: string;
    subject_code: string;
    school_year: string;
    date_received: string;
    sender_name: string;
    location?: string | null;
    log_date?: string | null;
    log_timestamp?: string | null;
    doc_type: string;
    file_link?: string | null;
    file_name: string;
    uploaded_by?: string;
    received_by?: string | null;
    encoded_by?: string | null;
    encoded_at?: string | null;
    flagged_for_return: number | boolean;
    remarks?: string | null;
    updated_by?: string | null;
    batch_upload_id?: string | null;
    status: string;
};

export default function LogbookForm({
    logbook,
    defaultUploadedBy,
    defaultReceivedBy,
    canManageAll = false,
}: {
    logbook?: Logbook;
    defaultUploadedBy?: string;
    defaultReceivedBy?: string;
    canManageAll?: boolean;
}) {
    const isEdit = !!logbook?.id;
    const form = useForm({
        firebase_doc_id: logbook?.firebase_doc_id ?? '',
        student_id: logbook?.student_id ?? '',
        full_name: logbook?.full_name ?? '',
        email_address: logbook?.email_address ?? '',
        grade_info: logbook?.grade_info ?? '',
        subject_code: logbook?.subject_code ?? '',
        school_year: logbook?.school_year ?? '',
        date_received: logbook?.date_received ?? '',
        sender_name: logbook?.sender_name ?? '',
        location: logbook?.location ?? '',
        log_date: logbook?.log_date ?? '',
        log_timestamp: logbook?.log_timestamp ?? '',
        doc_type: logbook?.doc_type ?? '',
        file_link: logbook?.file_link ?? '',
        file_name: logbook?.file_name ?? '',
        uploaded_by: logbook?.uploaded_by ?? defaultUploadedBy ?? '',
        received_by: logbook?.received_by ?? defaultReceivedBy ?? '',
        encoded_by: logbook?.encoded_by ?? '',
        encoded_at: logbook?.encoded_at ?? '',
        flagged_for_return: Boolean(logbook?.flagged_for_return),
        remarks: logbook?.remarks ?? '',
        updated_by: logbook?.updated_by ?? '',
        batch_upload_id: logbook?.batch_upload_id ?? '',
        status: logbook?.status ?? 'Received',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.put(`/logbooks/${logbook!.id}`);
        } else {
            form.post('/logbooks');
        }
    }

    return (
        <>
            <Head title={isEdit ? 'Edit Logbook' : 'Receive Document'} />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">{isEdit ? 'Edit logbook entry' : 'Receive and log document'}</h1>
                    <p className="text-sm text-muted-foreground">Enter the details exactly as they appear on the physical document. No file upload is needed — verify the physical document first, then receive it.</p>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Submitter & document</CardTitle>
                            <CardDescription>Core record details from the guest/student/department.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2">
                            <Field label="Student / reference ID" error={form.errors.student_id}><Input value={form.data.student_id} onChange={(e) => form.setData('student_id', e.target.value)} required /></Field>
                            <Field label="Full name" error={form.errors.full_name}><Input value={form.data.full_name} onChange={(e) => form.setData('full_name', e.target.value)} required /></Field>
                            <Field label="Email address" error={form.errors.email_address}><Input type="email" value={form.data.email_address} onChange={(e) => form.setData('email_address', e.target.value)} /></Field>
                            <Field label="Grade" error={form.errors.grade_info}><Input value={form.data.grade_info} onChange={(e) => form.setData('grade_info', e.target.value)} placeholder="1.0 / Blank to 2.0" required /></Field>
                            <Field label="Subject / reference code" error={form.errors.subject_code}><Input value={form.data.subject_code} onChange={(e) => form.setData('subject_code', e.target.value)} required /></Field>
                            <Field label="Term" error={form.errors.school_year}><Input value={form.data.school_year} onChange={(e) => form.setData('school_year', e.target.value)} placeholder="1st Semester 2025-2026" required /></Field>
                            <Field label="Form type" error={form.errors.doc_type}><Input value={form.data.doc_type} onChange={(e) => form.setData('doc_type', e.target.value)} placeholder="Completion / Correction" required /></Field>
                            {canManageAll && (
                                <Field label="Status (admin only)" error={form.errors.status}>
                                    <select value={form.data.status} onChange={(e) => form.setData('status', e.target.value)} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs">
                                        <option value="Received">Received</option>
                                        <option value="Encoded">Encoded</option>
                                        <option value="Returned">Returned</option>
                                        <option value="Pending">Pending</option>
                                        <option value="Completed">Completed</option>
                                    </select>
                                </Field>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Submission details</CardTitle>
                            <CardDescription>When, where, and who submitted/received the document.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2">
                            <Field label="Date received" error={form.errors.date_received}><Input value={form.data.date_received} onChange={(e) => form.setData('date_received', e.target.value)} placeholder="YYYY-MM-DD" required /></Field>
                            <Field label="Sender / submitted by" error={form.errors.sender_name}><Input value={form.data.sender_name} onChange={(e) => form.setData('sender_name', e.target.value)} placeholder="Guest / student / department" required /></Field>
                            <Field label="Where submitted / received" error={form.errors.location}><Input value={form.data.location} onChange={(e) => form.setData('location', e.target.value)} placeholder="Office / counter / unit" /></Field>
                            <Field label="Log date" error={form.errors.log_date}><Input type="date" value={form.data.log_date ?? ''} onChange={(e) => form.setData('log_date', e.target.value)} /></Field>
                            <Field label="Log timestamp" error={form.errors.log_timestamp}><Input value={form.data.log_timestamp} onChange={(e) => form.setData('log_timestamp', e.target.value)} placeholder="e.g. 10:30 AM" /></Field>
                            <Field label="Received by" error={form.errors.received_by}><Input value={form.data.received_by} onChange={(e) => form.setData('received_by', e.target.value)} /></Field>
                            {canManageAll && (
                                <Field label="Recorded by (admin only)" error={form.errors.uploaded_by}><Input value={form.data.uploaded_by} onChange={(e) => form.setData('uploaded_by', e.target.value)} /></Field>
                            )}
                            <div className="flex items-center gap-3 pt-6">
                                <Checkbox id="flagged_for_return" checked={form.data.flagged_for_return} onCheckedChange={(v) => form.setData('flagged_for_return', Boolean(v))} />
                                <Label htmlFor="flagged_for_return">Flagged for return (needs return)</Label>
                            </div>
                            <div className="md:col-span-2">
                                <Field label="Remarks" error={form.errors.remarks}>
                                    <textarea value={form.data.remarks} onChange={(e) => form.setData('remarks', e.target.value)} className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs" />
                                </Field>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex items-center gap-3">
                        <Button type="submit" disabled={form.processing}>{isEdit ? 'Save changes' : 'Receive document'}</Button>
                        <Button type="button" variant="outline" asChild><Link href="/logbooks">Cancel</Link></Button>
                    </div>
                </form>
            </div>
        </>
    );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
    return (
        <div className="grid gap-2">
            <Label>{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

LogbookForm.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Logbooks', href: '/logbooks' },
        { title: 'Form', href: '#' },
    ],
};
