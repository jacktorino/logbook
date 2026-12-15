import { Head, Link, useForm, usePage } from '@inertiajs/react';
import gsap from 'gsap';
import { Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { prefersReducedMotion } from '@/motion/reduced-motion';
import { shakeElement } from '@/motion/shake';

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

const inputClass = 'h-11 rounded-xl border-hairline bg-card-light shadow-sm placeholder:text-gray-400 focus-visible:ring-ink';

export default function GuestSubmit() {
    const page = usePage<{ flash?: { references?: string[] } }>();
    const references = page.props.flash?.references;
    const [dismissedSuccess, setDismissedSuccess] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const plusRef = useRef<HTMLSpanElement>(null);

    const form = useForm({
        student_id: '',
        last_name: '',
        first_name: '',
        sender_name: '',
        location: '',
        program: '',
        department: '',
        submitted_by_contact: '',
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
        if (plusRef.current && !prefersReducedMotion()) {
            gsap.fromTo(
                plusRef.current,
                { scale: 1.35, rotation: 90 },
                { scale: 1, rotation: 0, duration: 0.35, ease: 'power3.out' },
            );
        }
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
        setDismissedSuccess(false);
        form.post('/submit', {
            onSuccess: () => form.reset(),
            onError: () => shakeElement(formRef.current),
        });
    }

    return (
        <>
            <Head title="Submit a Document" />
            <div className="min-h-screen bg-canvas">
                <header className="relative bg-ink px-4 pb-14 pt-5 text-center">
                    <Link
                        href="/login"
                        className="absolute right-4 top-4 text-xs font-medium text-white/85 underline-offset-4 hover:underline"
                    >
                        Staff login
                    </Link>
                    <div className="text-lg font-semibold tracking-tight text-canvas">E-LOGBOOK</div>
                </header>

                <main className="relative z-10 mx-auto -mt-10 w-full max-w-[520px] px-4 pb-10">
                    {references && references.length > 0 && !dismissedSuccess && (
                        <section className="mb-4 rounded-[24px] border border-hairline bg-card-light p-6 text-center shadow-sm" aria-live="polite">
                            <SuccessCheck />
                            <h2 className="mt-3 text-lg font-semibold text-foreground">Submitted</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Your document details were recorded. Please bring the physical document — staff will verify the details against it, then accept and encode it. Keep these reference numbers:
                            </p>
                            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                                {references.map((reference) => (
                                    <span key={reference} className="rounded-full bg-ink px-3 py-1 font-mono text-xs font-medium text-canvas">
                                        {reference}
                                    </span>
                                ))}
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-4 rounded-full border-hairline"
                                onClick={() => setDismissedSuccess(true)}
                            >
                                Submit another record
                            </Button>
                        </section>
                    )}

                    <form
                        ref={formRef}
                        onSubmit={submit}
                        className="space-y-5 rounded-[24px] border border-hairline bg-card-light p-6 shadow-sm"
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

                        <div className="grid gap-3 sm:grid-cols-3">
                            <Field label="Program" error={errors.program}>
                                <Input
                                    value={form.data.program}
                                    onChange={(e) => form.setData('program', e.target.value)}
                                    placeholder="BS Computer Science"
                                    className={inputClass}
                                />
                            </Field>
                            <Field label="Department" error={errors.department}>
                                <Input
                                    value={form.data.department}
                                    onChange={(e) => form.setData('department', e.target.value)}
                                    placeholder="College of Computer Studies"
                                    className={inputClass}
                                />
                            </Field>
                            <Field label="Contact" error={errors.submitted_by_contact}>
                                <Input
                                    value={form.data.submitted_by_contact}
                                    onChange={(e) => form.setData('submitted_by_contact', e.target.value)}
                                    placeholder="Email or mobile number"
                                    className={inputClass}
                                />
                            </Field>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-foreground">Subjects</span>
                                <span className="min-w-6 rounded-full bg-mint px-1.5 py-0.5 text-center text-xs font-semibold text-mint-text">
                                    {subjects.length}
                                </span>
                            </div>

                            {subjects.map((subject, index) => (
                                <div
                                    key={index}
                                    className="space-y-4 rounded-[20px] border border-hairline bg-muted/40 p-4"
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

                                    <div className="grid grid-cols-2 rounded-full bg-ink/[0.06] p-1 dark:bg-white/10">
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
                                            className="h-11 w-full rounded-xl border border-hairline bg-card-light px-3 text-sm shadow-sm focus-visible:ring-ink"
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
                                className="flex w-full items-center justify-center gap-2 rounded-full border border-dashed border-hairline bg-card-light py-3 text-sm font-medium text-muted-foreground transition hover:border-ink/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ink"
                            >
                                <span ref={plusRef} className="inline-flex will-change-transform">
                                    <Plus className="size-4" strokeWidth={1.5} />
                                </span>
                                Add Another Subject
                            </button>
                        </div>

                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="h-12 w-full rounded-full bg-accent-hot text-base font-semibold text-white hover:bg-accent-hot/90"
                        >
                            {form.processing ? 'Submitting…' : 'Submit Record'}
                        </Button>
                    </form>

                    <p className="mt-4 text-center text-xs text-muted-foreground">
                        Submit the details of your document — no file upload is needed. Please
                        bring the physical document: department staff will verify the details
                        against it, then accept and encode your record.
                    </p>
                </main>
            </div>
        </>
    );
}

function SuccessCheck() {
    const circleRef = useRef<SVGCircleElement>(null);
    const checkRef = useRef<SVGPathElement>(null);

    useEffect(() => {
        if (prefersReducedMotion()) {
            return;
        }

        const circle = circleRef.current;
        const check = checkRef.current;
        if (!circle || !check) {
            return;
        }

        const circleLength = circle.getTotalLength();
        const checkLength = check.getTotalLength();
        gsap.set(circle, { strokeDasharray: circleLength, strokeDashoffset: circleLength });
        gsap.set(check, { strokeDasharray: checkLength, strokeDashoffset: checkLength });

        const timeline = gsap.timeline();
        timeline
            .to(circle, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out' })
            .to(check, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.out' }, '-=0.15');

        return () => {
            timeline.kill();
        };
    }, []);

    return (
        <svg viewBox="0 0 64 64" className="mx-auto size-16" role="img" aria-label="Submitted successfully">
            <circle ref={circleRef} cx="32" cy="32" r="28" fill="none" stroke="#1e7a4a" strokeWidth="3" strokeLinecap="round" transform="rotate(-90 32 32)" />
            <path ref={checkRef} d="M20 33.5 L28.5 42 L45 24" fill="none" stroke="#1e7a4a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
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
