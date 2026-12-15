import { createInertiaApp, router } from '@inertiajs/react';
import gsap from 'gsap';
import { useEffect } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { prefersReducedMotion } from '@/motion/reduced-motion';

function PageTransition() {
    useEffect(() => {
        if (prefersReducedMotion()) {
            return;
        }

        const removeStart = router.on('start', () => {
            gsap.to('#app', { opacity: 0.35, duration: 0.12, ease: 'power2.out' });
        });
        const removeFinish = router.on('finish', () => {
            gsap.fromTo(
                '#app',
                { opacity: 0.35, y: 12 },
                { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform' },
            );
        });

        return () => {
            removeStart();
            removeFinish();
        };
    }, []);

    return null;
}

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name.startsWith('guest/'):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <PageTransition />
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
