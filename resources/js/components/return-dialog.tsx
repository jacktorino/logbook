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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { shakeElement } from '@/motion/shake';
import type { LogbookEntry } from '@/types/logbook';

type Props = {
    entry: LogbookEntry | null;
    onClose: () => void;
};

export default function ReturnDialog({ entry, onClose }: Props) {
    const [reason, setReason] = useState('');
    const [returnedTo, setReturnedTo] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setReason('');
        setReturnedTo('');
        setError(null);
        setProcessing(false);
    }, [entry]);

    function confirm(event: React.MouseEvent<HTMLButtonElement>) {
        if (!entry) {
            return;
        }

        if (!reason.trim() || !returnedTo.trim()) {
            setError('Both the reason and who/where it was returned to are required.');
            shakeElement((event.currentTarget.closest('[data-shake-root]') as HTMLElement | null) ?? undefined);
            return;
        }

        setProcessing(true);
        router.patch(
            `/logbooks/${entry.id}/return`,
            { return_reason: reason.trim(), returned_to: returnedTo.trim() },
            {
                preserveScroll: true,
                onSuccess: onClose,
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <Dialog
            open={entry !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="rounded-[24px] sm:max-w-lg" data-shake-root>
                <DialogHeader>
                    <DialogTitle>Return document</DialogTitle>
                    <DialogDescription>
                        Record why this document is being returned
                        {entry ? ` (${entry.reference_no ?? `#${entry.id}`})` : ''} and who or where
                        the physical document goes back to.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="return-reason">Reason for return</Label>
                        <Input
                            id="return-reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. Missing instructor signature"
                            className={error && !reason.trim() ? 'border-soft-red-text' : ''}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="returned-to">Returned to</Label>
                        <Input
                            id="returned-to"
                            value={returnedTo}
                            onChange={(e) => setReturnedTo(e.target.value)}
                            placeholder="e.g. Juan Dela Cruz · CAS Office counter"
                            className={error && !returnedTo.trim() ? 'border-soft-red-text' : ''}
                        />
                    </div>
                    {error && <p className="text-sm text-soft-red-text">{error}</p>}
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose} className="rounded-full">
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        disabled={processing}
                        onClick={confirm}
                        className="rounded-full bg-accent-hot text-white hover:bg-accent-hot/90"
                    >
                        {processing ? 'Returning…' : 'Mark as returned'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
