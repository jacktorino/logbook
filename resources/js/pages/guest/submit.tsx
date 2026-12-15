import { Head, Link, useForm } from '@inertiajs/react';
import { Plus, X } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type SubjectEntry = {
    doc_type: 'Completion' | 'Correction';
    subject_code: string;
    school_year: string;
    grade_info: string;
    grade_from: string;
    grade_to: string;
};

const TERMS = [
    '1st Semester 2026-2027',
    '2nd Semester 2025-2026',
    '1st Semester 2025-2026',
    'Summer 2026',
    '2nd Semester 2024-2025',
    '1st Semester 2024-2025',
    'Summer 2025',
    '2nd Semester 2023-2024',
    '1st Semester 2023-2024',
    'Summer 2024',
];

function emptySubject(): SubjectEntry {
    return {
        doc_type: 'Completion',
        subject_code: '',
        school_year: '',
        grade_info: '',
        grade_from: '',
        grade_to: '',
    };
}

const inputClass = 'h-11 rounded-lg border-gray-200 shadow-sm placeholder:text-gray-400';

export default function GuestSubmit() {
    const form = useForm({
        student_id: '',
        last_name: '',
        first_name: '',
        sender_name: '',
        location: '',
        subjects: [emptySubject()] as SubjectEntry[],
    });

    const errors = form.errors as Record<string, string | undefined>;
    const subjects = form.data.subjects;

    function setSubject(index: number, patch: Partial<SubjectEntry>) {
        form.setData(
            'subjects',
            subjects.map((subject, i) => (i === index ? { ...subject, ...patch } : subject)),
        );
    }

    function addSubject() {
        form.setData('subjects', [...subjects, emptySubject()]);
    }

    function removeSubject(index: number) {
        form.setData(
            'subjects',
            subjects.filter((_, i) => i !== index),
        );
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/submit', {
            onSuccess: () => form.reset(),
        });
    }

    return (
        <>
            <Head title="Submit a Document" />
            <div className="min-h-screen bg-gray-100">
                <header className="relative bg-[#0b7a3e] px-4 pb-14 pt-5 text-center">
                    <Link
                        href="/login"
                        className="absolute right-4 top-4 text-xs font-medium text-white/85 underline-offset-4 hover:underline"
                    >
                        Staff login
                    </Link>
                    <div className="text-lg font-black tracking-wide text-white">E-LOGBOOK</div>
                </header>

                <main className="relative z-10 mx-auto -mt-10 w-full max-w-[500px] px-4 pb-10">
                    <form
                        onSubmit={submit}
                        className="space-y-5 rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <Field label="Student ID" error={errors.student_id}>
                            <Input
                                value={form.data.student_id}
                                onChange={(e) => form.setData('student_id', e.target.value)}
                                placeholder="23050001"
                                required
                                className={inputClass}
                            />
                        </Field>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Last Name" error={errors.last_name}>
                                <Input
                                    value={form.data.last_name}
                                    onChange={(e) => form.setData('last_name', e.target.value)}
                                    placeholder="Dela Cruz"
                                    required
                                    className={inputClass}
                                />
                            </Field>
                            <Field label="First Name" error={errors.first_name}>
                                <Input
                                    value={form.data.first_name}
                                    onChange={(e) => form.setData('first_name', e.target.value)}
                                    placeholder="Juan"
                                    required
                                    className={inputClass}
                                />
                            </Field>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Submitted by" error={errors.sender_name}>
                                <Input
                                    value={form.data.sender_name}
                                    onChange={(e) => form.setData('sender_name', e.target.value)}
                                    placeholder="Student / CAS Office"
                                    list="submitter-options"
                                    required
                                    className={inputClass}
                                />
                                <datalist id="submitter-options">
                                    <option value="Student" />
                                    <option value="CAS Office" />
                                    <option value="Registrar Office" />
                                    <option value="Department" />
                                    <option value="Faculty" />
                                </datalist>
                            </Field>
                            <Field label="Where submitted" error={errors.location}>
                                <Input
                                    value={form.data.location}
                                    onChange={(e) => form.setData('location', e.target.value)}
                                    placeholder="Front Desk"
                                    required
                                    className={inputClass}
                                />
                            </Field>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-gray-900">Subjects</span>
                                <span className="min-w-6 rounded-full bg-green-100 px-1.5 py-0.5 text-center text-xs font-semibold text-green-800">
                                    {subjects.length}
                                </span>
                            </div>

                            {subjects.map((subject, index) => (
                                <div
                                    key={index}
                                    className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/70 p-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                            Subject {index + 1}
                                        </span>
                                        {subjects.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeSubject(index)}
                                                className="rounded-md p-1 text-gray-400 transition hover:bg-gray-200/70 hover:text-gray-600"
                                                aria-label={`Remove subject ${index + 1}`}
                                            >
                                                <X className="size-4" />
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 rounded-lg bg-gray-200/70 p-1">
                                        {(['Completion', 'Correction'] as const).map((type) => (
                                            <button
                                                key={type}
                                                type="button"
                                                onClick={() => setSubject(index, { doc_type: type })}
                                                className={
                                                    subject.doc_type === type
                                                        ? 'rounded-md bg-white py-2 text-sm font-semibold text-gray-900 shadow-sm'
                                                        : 'rounded-md py-2 text-sm font-medium text-gray-500'
                                                }
                                            >
                                                {type}
                                            </button>
                                        ))}
                                    </div>

                                    <Field
                                        label="Subject Code"
                                        error={errors[`subjects.${index}.subject_code`]}
                                    >
                                        <Input
                                            value={subject.subject_code}
                                            onChange={(e) =>
                                                setSubject(index, { subject_code: e.target.value })
                                            }
                                            placeholder="GE ARTS"
                                            required
                                            className={inputClass}
                                        />
                                    </Field>

                                    <Field
                                        label="Term"
                                        error={errors[`subjects.${index}.school_year`]}
                                    >
                                        <select
                                            value={subject.school_year}
                                            onChange={(e) =>
                                                setSubject(index, { school_year: e.target.value })
                                            }
                                            required
                                            className="h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm shadow-sm"
                                        >
                                            <option value="">-- Select a term --</option>
                                            {TERMS.map((term) => (
                                                <option key={term} value={term}>
                                                    {term}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>

                                    {subject.doc_type === 'Completion' ? (
                                        <Field
                                            label="Grade"
                                            error={errors[`subjects.${index}.grade_info`]}
                                        >
                                            <Input
                                                value={subject.grade_info}
                                                onChange={(e) =>
                                                    setSubject(index, { grade_info: e.target.value })
                                                }
                                                placeholder="1.0"
                                                required
                                                className={inputClass}
                                            />
                                        </Field>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-3">
                                            <Field
                                                label="From"
                                                error={errors[`subjects.${index}.grade_from`]}
                                            >
                                                <Input
                                                    value={subject.grade_from}
                                                    onChange={(e) =>
                                                        setSubject(index, {
                                                            grade_from: e.target.value,
                                                        })
                                                    }
                                                    placeholder="Blank"
                                                    required
                                                    className={inputClass}
                                                />
                                            </Field>
                                            <Field
                                                label="To"
                                                error={errors[`subjects.${index}.grade_to`]}
                                            >
                                                <Input
                                                    value={subject.grade_to}
                                                    onChange={(e) =>
                                                        setSubject(index, {
                                                            grade_to: e.target.value,
                                                        })
                                                    }
                                                    placeholder="2.0"
                                                    required
                                                    className={inputClass}
                                                />
                                            </Field>
                                        </div>
                                    )}
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={addSubject}
                                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white py-3 text-sm font-medium text-gray-600 transition hover:border-gray-400 hover:text-gray-800"
                            >
                                <Plus className="size-4" />
                                Add Another Subject
                            </button>
                        </div>

                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="h-12 w-full rounded-lg bg-[#0b7a3e] text-base font-semibold hover:bg-[#096733]"
                        >
                            Submit Record
                        </Button>
                    </form>

                    <p className="mt-4 text-center text-xs text-gray-500">
                        Submit the details of your document — no file upload is needed. Please
                        bring the physical document: department staff will verify the details
                        against it, then accept and encode your record.
                    </p>
                </main>
            </div>
        </>
    );
}

function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="grid gap-2">
            <Label className="text-sm font-medium text-gray-900">{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

GuestSubmit.layout = null;
