import { Link, usePage } from '@inertiajs/react';
import { BookOpen, FileUp, FolderGit2, LayoutGrid, NotebookPen } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { Auth, NavItem } from '@/types';

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'Documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

function roleLabel(role: Auth['user']['role']): string {
    if (role === 'admin') return 'Admin';
    if (role === 'receiver') return 'Receiver';
    return 'Encoder';
}

export function AppSidebar() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const role = auth.user.role;
    const isAdmin = role === 'admin';

    const mainNavItems: NavItem[] = [
        {
            title: isAdmin ? 'Admin Dashboard' : `${roleLabel(role)} Dashboard`,
            href: dashboard(),
            icon: LayoutGrid,
        },
        {
            title: 'Incoming Forms',
            href: '/logbooks',
            icon: NotebookPen,
        },
        {
            title: 'Submit Document',
            href: '/submit',
            icon: FileUp,
        },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
