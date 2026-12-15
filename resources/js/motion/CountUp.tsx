import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './reduced-motion';

type Props = {
    value: number;
    decimals?: number;
    suffix?: string;
    className?: string;
    duration?: number;
};

export default function CountUp({ value, decimals = 0, suffix = '', className, duration = 0.9 }: Props) {
    const ref = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const node = ref.current;
        if (!node) {
            return;
        }

        const format = (current: number) =>
            current.toLocaleString('en-US', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            }) + suffix;

        if (prefersReducedMotion()) {
            node.textContent = format(value);
            return;
        }

        const state = { current: 0 };
        node.textContent = format(0);

        const tween = gsap.fromTo(
            state,
            { current: 0 },
            {
                current: value,
                duration,
                ease: 'power3.out',
                onUpdate: () => {
                    node.textContent = format(state.current);
                },
            },
        );
        const pop = gsap.fromTo(node, { scale: 1.06 }, { scale: 1, duration: 0.45, ease: 'power3.out' });

        return () => {
            tween.kill();
            pop.kill();
        };
    }, [value, decimals, suffix, duration]);

    return (
        <span ref={ref} className={className}>
            0{suffix}
        </span>
    );
}
