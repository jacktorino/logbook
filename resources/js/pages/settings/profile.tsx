import { Head, Link, useForm, usePage } from '@inertiajs/react';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile() {
    const { auth } = usePage<PageProps>().props;
    const form = useForm({
        username: auth.user.username ?? '',
        name: auth.user.name ?? '',
        email: auth.user.email ?? '',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.patch(ProfileController.update().url, {
            preserveScroll: true,
        });
    }

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profile"
                    description="Update your username and profile details"
                />

                <form onSubmit={submit} className="space-y-6">
                    <div className="grid gap-2">
                        <Label htmlFor="username">Username</Label>
                        <Input
                            id="username"
                            className="mt-1 block w-full"
                            value={form.data.username}
                            onChange={(e) => form.setData('username', e.target.value)}
                            name="username"
                            required
                            autoComplete="username"
                            placeholder="Username"
                        />
                        <InputError className="mt-2" message={form.errors.username} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                            id="name"
                            className="mt-1 block w-full"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            name="name"
                            autoComplete="name"
                            placeholder="Full name"
                        />
                        <InputError className="mt-2" message={form.errors.name} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="email">Email address (optional)</Label>
                        <Input
                            id="email"
                            type="email"
                            className="mt-1 block w-full"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            name="email"
                            autoComplete="email"
                            placeholder="Email address"
                        />
                        <InputError className="mt-2" message={form.errors.email} />
                    </div>

                    <div className="flex items-center gap-4">
                        <Button disabled={form.processing} data-test="update-profile-button">
                            Save
                        </Button>
                    </div>
                </form>
            </div>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
