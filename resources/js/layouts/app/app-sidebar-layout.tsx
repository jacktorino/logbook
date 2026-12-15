import AppDock from '@/components/app-dock';
import AppTopNav from '@/components/app-top-nav';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({ children }: AppLayoutProps) {
    return (
        <div className="min-h-screen bg-canvas text-foreground">
            <AppTopNav />
            <AppDock />
            <main className="w-full px-3 pb-28 pt-2 sm:px-5 lg:pb-16 lg:pl-[104px]">
                {children}
            </main>
        </div>
    );
}
