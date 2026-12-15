import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import DrawCheckbox from '@/motion/DrawCheckbox';
import { burstConfetti } from '@/motion/confetti';
import { formatSubmittedAt, type LogbookEntry } from '@/types/logbook';

export type VerifyAction = {
    type: 'receive' | 'encode';
    entry: LogbookEntry;
};

type Props = {
    action: VerifyAction | null;
    onClose: () => void;
};

export default function VerifyDialog({ action, onClose }: Props) {
    const [verified, setVerified] = useState(false);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        setVerified(false);
        setProcessing(false);
    }, [action]);

    function confirm(event: React.MouseEvent<HTMLButtonElement>) {
        if (!action || !verified) {
            return;
        }

        const rect = (event.currentTarget as HTMLButtonElement).getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const type = action.type;

        setProcessing(true);
        router.patch(
            `/logbooks/${action.entry.id}/${type}`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (type === 'encode') {
                        burstConfetti(centerX, centerY);
                    }
                    onClose();
                },
                onFinish: () => setProcessing(false),
            },
        );
    }

    const entry = action?.entry;

    return (
        <Dialog
            open={action !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="rounded-[24px] sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {action?.type === 'receive' ? 'Verify and accept document' : 'Verify and encode document'}
                    </DialogTitle>
                    <DialogDescription>
                        {action?.type === 'receive'
                            ? 'Check these submitted details against the physical document. If anything is incorrect or missing, cancel and flag the document for return instead of accepting it.'
                            : 'Check these details against the physical document before encoding. Only encode once everything matches.'}
                    </DialogDescription>
                </DialogHeader>

                {entry && (
                    <dl className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-2 rounded-2xl border border-hairline bg-muted/40 px-4 py-3 text-sm">
                        <dt className="text-muted-foreground">Reference</dt>
                        <dd className="font-mono font-medium text-foreground">{entry.reference_no ?? '—'}</dd>
                        <dt className="text-muted-foreground">Student</dt>
                        <dd className="font-medium text-foreground">
                            {entry.full_name} ({entry.student_id})
                        </dd>
                        <dt className="text-muted-foreground">Subject</dt>
                        <dd className="font-medium text-foreground">
                            {entry.subject_code}
                            {entry.subject_title ? ` · ${entry.subject_title}` : ''}
                        </dd>
                        <dt className="text-muted-foreground">Form type</dt>
                        <dd className="font-medium text-foreground">{entry.doc_type}</dd>
                        <dt className="text-muted-foreground">Term</dt>
                        <dd className="font-medium text-foreground">{entry.school_year}</dd>
                        <dt className="text-muted-foreground">Grade</dt>
                        <dd className="font-medium text-foreground">{entry.grade_info}</dd>
                        <dt className="text-muted-foreground">Submitted by</dt>
                        <dd className="font-medium text-foreground">
                            {entry.sender_name}
                            {entry.location ? ` · ${entry.location}` : ''}
                        </dd>
                        <dt className="text-muted-foreground">Submitted at</dt>
                        <dd className="font-medium text-foreground">{formatSubmittedAt(entry)}</dd>
                    </dl>
                )}

                <DrawCheckbox
                    id="verified-physical-document"
                    checked={verified}
                    onCheckedChange={setVerified}
                    label="I have checked the physical document and the details above are correct."
                />

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose} className="rounded-full">
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        disabled={!verified || processing}
                        data-testid="confirm-verification"
                        onClick={confirm}
                        className="rounded-full bg-ink text-canvas hover:bg-ink/85"
                    >
                        {processing
                            ? action?.type === 'receive'
                                ? 'Accepting…'
                                : 'Encoding…'
                            : action?.type === 'receive'
                              ? 'Verify & accept'
                              : 'Verify & encode'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
