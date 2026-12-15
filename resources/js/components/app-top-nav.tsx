import { Link, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import ThemeToggle from '@/components/theme-toggle';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import type { Auth } from '@/types';
import { cn } from '@/lib/utils';

type StaffMember = {
    id: number;
    username: string;
    name: string | null;
    role: string;
};

function initials(name: string | null | undefined, fallback: string): string {
    const source = (name ?? fallback).trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
        return fallback.slice(0, 2).toUpperCase();
    }

    return parts
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

function roleLabel(role: string): string {
    if (role === 'admin') return 'Administrator';
    if (role === 'receiver') return 'Receiver';
    return 'Encoder';
}

export default function AppTopNav() {
    const page = usePage<{
        auth: Auth;
        navCounts?: { pending: number; accepted: number; needs_return: number };
        staff?: StaffMember[];
    }>();
    const user = page.props.auth.user;
    const url = page.url.split('?')[0];
    const pending = page.props.navCounts?.pending ?? 0;
    const staff = page.props.staff ?? [];

    const items = [
        { label: 'Dashboard', href: '/dashboard', active: url === '/dashboard', badge: undefined as number | undefined },
        { label: 'Logbook', href: '/logbook', active: url.startsWith('/logbook') || url.startsWith('/logbooks'), badge: pending || undefined },
        ...(user.role === 'encoder' || user.role === 'admin'
            ? [{ label: 'Encode', href: '/encode', active: url.startsWith('/encode'), badge: undefined as number | undefined }]
            : []),
        { label: 'Returned', href: '/returned', active: url.startsWith('/returned'), badge: page.props.navCounts?.needs_return || undefined },
        ...(user.role === 'admin' || user.role === 'encoder'
            ? [{ label: 'Analytics', href: '/analytics', active: url.startsWith('/analytics'), badge: undefined as number | undefined }]
            : []),
        ...(user.role === 'admin'
            ? [{ label: 'Users', href: '/users', active: url.startsWith('/users'), badge: undefined as number | undefined }]
            : []),
    ];

    return (
        <header data-print-hide className="sticky top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
            <div className="flex w-full items-center justify-between gap-3">
                <Link href="/dashboard" className="flex shrink-0 items-center gap-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-ink">
                    <span className="grid size-10 place-items-center rounded-[12px] bg-ink font-mono text-sm font-semibold text-canvas">
                        LB
                    </span>
                    <span className="hidden leading-tight sm:block">
                        <span className="block text-[15px] font-semibold tracking-tight text-foreground">Logbook</span>
                        <span className="block text-[11px] text-muted-foreground">{roleLabel(user.role)} · Department</span>
                    </span>
                </Link>

                <nav
                    aria-label="Primary"
                    className="hidden items-center gap-1 rounded-full border border-hairline bg-card-light p-1 shadow-sm lg:flex"
                >
                    {items.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={item.active ? 'page' : undefined}
                            className={cn(
                                'flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ink',
                                item.active
                                    ? 'bg-ink text-canvas'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                            )}
                        >
                            {item.label}
                            {item.badge ? (
                                <span
                                    className={cn(
                                        'rounded-full px-1.5 py-px font-mono text-[10px] font-semibold leading-4',
                                        item.active ? 'bg-white/25 text-white' : 'bg-ink/10 text-foreground',
                                    )}
                                >
                                    {item.badge}
                                </span>
                            ) : null}
                        </Link>
                    ))}
                </nav>

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <ThemeToggle className="bg-card-light text-foreground shadow-sm ring-1 ring-hairline lg:hidden" />

                    <Link
                        href="/verify"
                        aria-label={pending > 0 ? `${pending} documents need verification` : 'Verification queue'}
                        title={pending > 0 ? `${pending} documents need verification` : 'Verification queue'}
                        className="relative grid size-10 place-items-center rounded-full bg-card-light text-foreground shadow-sm ring-1 ring-hairline transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ink"
                    >
                        <Bell className="size-[18px]" strokeWidth={1.5} />
                        {pending > 0 && (
                            <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-accent-hot ring-2 ring-card-light" />
                        )}
                    </Link>

                    {staff.length > 0 && (
                        <div className="group hidden items-center md:flex" aria-label="Department staff">
                            <div className="flex transition-all duration-300 ease-out group-hover:gap-1.5">
                                {staff.slice(0, 4).map((member, index) => (
                                    <span
                                        key={member.id}
                                        title={`${member.name ?? member.username} · ${roleLabel(member.role)}`}
                                        className={cn(
                                            'group/item relative grid size-9 place-items-center rounded-full bg-card-mid font-mono text-[10px] font-semibold text-ink ring-2 ring-canvas transition-transform duration-300 ease-out',
                                            index > 0 && '-ml-2.5 group-hover:ml-0',
                                        )}
                                    >
                                        {initials(member.name, member.username)}
                                        <span className="pointer-events-none absolute -bottom-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-medium text-canvas opacity-0 transition-all duration-200 group-hover/item:opacity-100">
                                            {member.name ?? member.username}
                                        </span>
                                    </span>
                                ))}
                                {staff.length > 4 && (
                                    <span className="-ml-2.5 grid size-9 place-items-center rounded-full bg-card-mid font-mono text-[10px] font-semibold text-ink ring-2 ring-canvas transition-all duration-300 group-hover:ml-0">
                                        +{staff.length - 4}
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                aria-label={`Account menu for ${user.name ?? user.username}`}
                                className="grid size-10 shrink-0 place-items-center rounded-full bg-ink font-mono text-xs font-semibold text-canvas shadow-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                            >
                                {initials(user.name, user.username)}
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-64 rounded-2xl p-1.5">
                            <UserMenuContent user={user} />
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    );
}
