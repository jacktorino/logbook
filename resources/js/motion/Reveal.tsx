import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './reduced-motion';

type Props = {
    children: React.ReactNode;
    delay?: number;
    className?: string;
};

export default function Reveal({ children, delay = 0, className }: Props) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const node = ref.current;
        if (!node || prefersReducedMotion()) {
            return;
        }

        const tween = gsap.fromTo(
            node,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.45, delay, ease: 'power3.out' },
        );

        return () => {
            tween.kill();
        };
    }, [delay]);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}
