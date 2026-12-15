import { Head } from '@inertiajs/react';

export default function ForgotPassword() {
    return (
        <>
            <Head title="Password reset unavailable" />
            <div className="space-y-2">
                <h1 className="text-2xl font-semibold">Password reset unavailable</h1>
                <p className="text-sm text-muted-foreground">
                    Password reset is not enabled for this department logbook. Please ask an administrator to reset your password.
                </p>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Password reset unavailable',
    description: 'Contact an administrator for password assistance',
};
