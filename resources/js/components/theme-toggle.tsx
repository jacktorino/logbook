import gsap from 'gsap';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppearance } from '@/hooks/use-appearance';
import { prefersReducedMotion } from '@/motion/reduced-motion';
import { cn } from '@/lib/utils';

type Props = {
    className?: string;
};

export default function ThemeToggle({ className }: Props) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const iconRef = useRef<HTMLSpanElement>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Render the same icon on the server and first client paint to avoid hydration mismatch.
    const isDark = mounted ? resolvedAppearance === 'dark' : false;

    function toggle() {
        updateAppearance(isDark ? 'light' : 'dark');

        if (iconRef.current && !prefersReducedMotion()) {
            gsap.to(iconRef.current, { rotation: '+=180', duration: 0.45, ease: 'power3.out' });
        }
    }

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className={cn(
                'grid size-10 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                className,
            )}
        >
            <span ref={iconRef} className="inline-flex will-change-transform">
                {isDark ? <Sun className="size-[18px]" strokeWidth={1.5} /> : <Moon className="size-[18px]" strokeWidth={1.5} />}
            </span>
        </button>
    );
}
