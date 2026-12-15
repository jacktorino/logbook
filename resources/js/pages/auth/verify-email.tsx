import { Head } from '@inertiajs/react';

export default function VerifyEmail() {
    return (
        <>
            <Head title="Email verification not required" />
            <div className="space-y-2">
                <h1 className="text-2xl font-semibold">Email verification not required</h1>
                <p className="text-sm text-muted-foreground">You can continue to the dashboard.</p>
            </div>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Email verification not required',
    description: 'No action needed',
};
