import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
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
import TitleReveal from '@/motion/TitleReveal';
import type { Auth } from '@/types';

type StaffUser = {
    id: number;
    username: string;
    name: string | null;
    email: string | null;
    role: string;
    logbooks_count: number;
    created_at: string;
};

type Props = {
    users: StaffUser[];
    counts: { admins: number; receivers: number; encoders: number; total: number };
};

const ROLES = ['admin', 'receiver', 'encoder'] as const;

function roleLabel(role: string): string {
    if (role === 'admin') return 'Administrator';
    if (role === 'receiver') return 'Receiver';
    return 'Encoder';
}

export default function UsersIndex({ users, counts }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<StaffUser | null>(null);

    const form = useForm({
        username: '',
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        role: 'encoder' as string,
    });

    function openCreate() {
        setEditingUser(null);
        form.reset();
        form.setData('role', 'encoder');
        setDialogOpen(true);
    }

    function openEdit(user: StaffUser) {
        setEditingUser(user);
        form.setData({
            username: user.username,
            name: user.name ?? '',
            email: user.email ?? '',
            password: '',
            password_confirmation: '',
            role: user.role,
        });
        setDialogOpen(true);
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        if (editingUser) {
            form.put(`/users/${editingUser.id}`, {
                preserveScroll: true,
                onSuccess: () => setDialogOpen(false),
            });
        } else {
            form.post('/users', {
                preserveScroll: true,
                onSuccess: () => setDialogOpen(false),
            });
        }
    }

    function destroy(user: StaffUser) {
        if (confirm(`Delete ${user.name ?? user.username} (${user.username})? This cannot be undone.`)) {
            router.delete(`/users/${user.id}`);
        }
    }

    return (
        <>
            <Head title="Users" />
            <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <TitleReveal text="Users" className="text-[40px] font-semibold leading-tight tracking-tight text-foreground" />
                        <p className="mt-1 text-sm text-muted-foreground">
                            {counts.total} staff · {counts.admins} admin · {counts.receivers} receiver · {counts.encoders} encoder
                        </p>
                    </div>
                    <Button className="rounded-full bg-accent-hot text-white hover:bg-accent-hot/90" onClick={openCreate}>
                        <Plus className="mr-1.5 size-4" strokeWidth={1.5} />
                        Add staff member
                    </Button>
                </div>

                <div className="overflow-hidden rounded-[24px] border border-hairline bg-card-light shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-sm">
                            <thead>
                                <tr className="border-b border-hairline bg-muted/40 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Username</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-4 py-3">Role</th>
                                    <th className="px-4 py-3">Entries handled</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((user) => (
                                    <tr key={user.id} className="border-b border-hairline/70 last:border-0 hover:bg-muted/30">
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">{user.name || '—'}</div>
                                            {user.id === auth.user.id && <div className="text-xs text-muted-foreground">You</div>}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs text-foreground">{user.username}</td>
                                        <td className="px-4 py-3 text-muted-foreground">{user.email || '—'}</td>
                                        <td className="px-4 py-3">
                                            <span className="inline-flex rounded-full border border-hairline bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                                                {roleLabel(user.role)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-foreground">{user.logbooks_count}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="size-8 rounded-full" title="Edit" onClick={() => openEdit(user)}>
                                                    <Pencil className="size-4" strokeWidth={1.5} />
                                                    <span className="sr-only">Edit {user.username}</span>
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 rounded-full text-soft-red-text hover:bg-soft-red/50 hover:text-soft-red-text"
                                                    title="Delete"
                                                    disabled={user.id === auth.user.id}
                                                    onClick={() => destroy(user)}
                                                >
                                                    <Trash2 className="size-4" strokeWidth={1.5} />
                                                    <span className="sr-only">Delete {user.username}</span>
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogContent className="rounded-[24px] sm:max-w-lg">
                        <form onSubmit={submit}>
                            <DialogHeader>
                                <DialogTitle>{editingUser ? 'Edit staff member' : 'Add staff member'}</DialogTitle>
                                <DialogDescription>
                                    {editingUser
                                        ? 'Update this account. Leave the password blank to keep the current one.'
                                        : 'Create a staff login. Staff sign in with their username.'}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="mt-4 grid gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="user-name">Full name</Label>
                                    <Input id="user-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                                    <InputError message={form.errors.name} />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="grid gap-2">
                                        <Label htmlFor="user-username">Username</Label>
                                        <Input id="user-username" value={form.data.username} onChange={(e) => form.setData('username', e.target.value)} required />
                                        <InputError message={form.errors.username} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="user-role">Role</Label>
                                        <select
                                            id="user-role"
                                            value={form.data.role}
                                            onChange={(e) => form.setData('role', e.target.value)}
                                            className="h-10 rounded-full border border-hairline bg-card-light px-3 text-sm shadow-sm focus-visible:ring-ink"
                                        >
                                            {ROLES.map((role) => (
                                                <option key={role} value={role}>
                                                    {roleLabel(role)}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={form.errors.role} />
                                    </div>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="user-email">Email</Label>
                                    <Input id="user-email" type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                                    <InputError message={form.errors.email} />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="grid gap-2">
                                        <Label htmlFor="user-password">{editingUser ? 'New password (optional)' : 'Password'}</Label>
                                        <Input
                                            id="user-password"
                                            type="password"
                                            value={form.data.password}
                                            onChange={(e) => form.setData('password', e.target.value)}
                                            required={!editingUser}
                                            autoComplete="new-password"
                                        />
                                        <InputError message={form.errors.password} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="user-password-confirmation">Confirm password</Label>
                                        <Input
                                            id="user-password-confirmation"
                                            type="password"
                                            value={form.data.password_confirmation}
                                            onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                            required={!editingUser}
                                            autoComplete="new-password"
                                        />
                                        <InputError message={form.errors.password_confirmation} />
                                    </div>
                                </div>
                            </div>

                            <DialogFooter className="mt-5">
                                <Button type="button" variant="outline" className="rounded-full" onClick={() => setDialogOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={form.processing} className="rounded-full bg-ink text-canvas hover:bg-ink/85">
                                    {editingUser ? 'Save changes' : 'Create account'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

UsersIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Users', href: '/users' },
    ],
};
