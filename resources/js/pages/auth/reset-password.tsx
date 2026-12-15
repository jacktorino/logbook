import { Head } from '@inertiajs/react';

export default function ResetPassword() {
    return (
        <>
            <Head title="Password reset unavailable" />
            <div className="space-y-2">
                <h1 className="text-2xl font-semibold">Password reset unavailable</h1>
                <p className="text-sm text-muted-foreground">Please ask an administrator to reset your password.</p>
            </div>
        </>
    );
}

ResetPassword.layout = {
    title: 'Password reset unavailable',
    description: 'Contact an administrator for password assistance',
};
