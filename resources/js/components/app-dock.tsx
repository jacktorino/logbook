import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    Check,
    CornerUpLeft,
    Inbox,
    LayoutGrid,
    LifeBuoy,
    PenLine,
    Search,
    Settings,
} from 'lucide-react';
import ThemeToggle from '@/components/theme-toggle';
import type { Auth } from '@/types';
import { cn } from '@/lib/utils';

type DockItem = {
    label: string;
    href: string;
    active: boolean;
    badge?: number;
    icon: React.ReactNode;
};

export default function AppDock() {
    const page = usePage<{
        auth: Auth;
        navCounts?: { pending: number; accepted: number; needs_return: number };
    }>();
    const user = page.props.auth.user;
    const pending = page.props.navCounts?.pending ?? 0;
    const url = page.url.split('?')[0];

    const canEncode = user.role === 'admin' || user.role === 'encoder';

    const dockItems: DockItem[] = [
        { label: 'Search logbook', href: '/logbook', active: url.startsWith('/logbook'), icon: <Search className="size-[18px]" strokeWidth={1.5} /> },
        { label: 'Verify queue', href: '/verify', active: url.startsWith('/verify'), badge: pending || undefined, icon: <Inbox className="size-[18px]" strokeWidth={1.5} /> },
        { label: 'Dashboard', href: '/dashboard', active: url === '/dashboard', icon: <LayoutGrid className="size-[18px]" strokeWidth={1.5} /> },
        { label: 'Settings', href: '/settings/profile', active: url.startsWith('/settings'), icon: <Settings className="size-[18px]" strokeWidth={1.5} /> },
    ];

    const mobileItems: DockItem[] = [
        { label: 'Dashboard', href: '/dashboard', active: url === '/dashboard', icon: <LayoutGrid className="size-5" strokeWidth={1.5} /> },
        { label: 'Logbook', href: '/logbook', active: url.startsWith('/logbook') || url.startsWith('/logbooks'), badge: pending || undefined, icon: <BookOpen className="size-5" strokeWidth={1.5} /> },
        { label: 'Verify', href: '/verify', active: url.startsWith('/verify'), icon: <Check className="size-5" strokeWidth={1.5} /> },
        ...(canEncode
            ? [{ label: 'Encode', href: '/encode', active: url.startsWith('/encode'), icon: <PenLine className="size-5" strokeWidth={1.5} /> } satisfies DockItem]
            : []),
        { label: 'Returned', href: '/returned', active: url.startsWith('/returned'), icon: <CornerUpLeft className="size-5" strokeWidth={1.5} /> },
    ];

    return (
        <>
            <div
                data-print-hide
                className="fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-1 rounded-full bg-ink p-2 text-canvas shadow-xl lg:flex dark:text-ink"
            >
                {dockItems.map((item) => (
                    <Link
                        key={item.label}
                        href={item.href}
                        title={item.label}
                        aria-label={item.label}
                        aria-current={item.active ? 'page' : undefined}
                        className={cn(
                            'relative grid size-10 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-white',
                            item.active ? 'bg-white/20 text-white dark:bg-black/15 dark:text-black' : 'hover:bg-white/15 dark:hover:bg-black/10',
                        )}
                    >
                        {item.icon}
                        {item.badge ? (
                            <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-accent-hot px-1 font-mono text-[10px] font-bold leading-5 text-white">
                                {item.badge}
                            </span>
                        ) : null}
                    </Link>
                ))}

                <span className="my-1 h-px w-6 bg-white/25 dark:bg-black/20" aria-hidden="true" />

                <a
                    href="/logbook"
                    title="Help"
                    aria-label="Help"
                    className="grid size-10 place-items-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white dark:hover:bg-black/10"
                >
                    <LifeBuoy className="size-[18px]" strokeWidth={1.5} />
                </a>

                <ThemeToggle className="text-canvas hover:bg-white/15 hover:text-canvas dark:text-ink dark:hover:bg-black/10 dark:hover:text-ink" />
            </div>

            <nav
                data-print-hide
                aria-label="Primary mobile"
                className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-full bg-ink p-1.5 text-canvas shadow-xl lg:hidden dark:text-ink"
            >
                {mobileItems.map((item) => (
                    <Link
                        key={item.label}
                        href={item.href}
                        aria-label={item.label}
                        aria-current={item.active ? 'page' : undefined}
                        className={cn(
                            'relative grid size-11 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-white',
                            item.active ? 'bg-white/20 text-white dark:bg-black/15 dark:text-black' : 'hover:bg-white/15 dark:hover:bg-black/10',
                        )}
                    >
                        {item.icon}
                        {item.badge ? (
                            <span className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-full bg-accent-hot px-1 font-mono text-[10px] font-bold leading-5 text-white">
                                {item.badge}
                            </span>
                        ) : null}
                    </Link>
                ))}
            </nav>
        </>
    );
}
