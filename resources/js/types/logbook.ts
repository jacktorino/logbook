export type EntryStatus = 'Pending' | 'Accepted' | 'Encoded' | 'Returned';

export type EntryType = 'Completion' | 'Correction';

export type LogbookEntry = {
    id: number;
    reference_no: string | null;
    batch_id: string | null;
    student_id: string;
    full_name: string;
    program: string | null;
    department: string | null;
    email_address: string | null;
    grade_info: string;
    grade_from: string | null;
    grade_to: string | null;
    subject_code: string;
    subject_title: string | null;
    instructor: string | null;
    school_year: string;
    date_received: string;
    sender_name: string;
    submitted_by_contact: string | null;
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
    returned_by: string | null;
    returned_at: string | null;
    return_reason: string | null;
    returned_to: string | null;
    remarks: string | null;
    status: string;
    events?: EntryEvent[];
};

export type EntryEvent = {
    id: number;
    entry_id: number;
    user_id: number | null;
    from_status: string | null;
    to_status: string;
    note: string | null;
    created_at: string;
    user?: { id: number; username: string; name: string | null } | null;
};

export type Paginated<T> = {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total?: number;
};

export function formatEntryDateTime(value: string | null): string {
    if (!value) {
        return '—';
    }

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    const date = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]))
        : new Date(value);

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    }).format(date);
}

export function formatSubmittedAt(entry: Pick<LogbookEntry, 'submitted_at' | 'log_date' | 'log_timestamp'>): string {
    if (entry.submitted_at) {
        return formatEntryDateTime(entry.submitted_at);
    }
    if (entry.log_date) {
        return entry.log_timestamp ? `${entry.log_date}, ${entry.log_timestamp}` : entry.log_date;
    }

    return '—';
}
