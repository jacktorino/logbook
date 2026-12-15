import gsap from 'gsap';
import { prefersReducedMotion } from './reduced-motion';

export function shakeElement(element: HTMLElement | null | undefined): void {
    if (!element || prefersReducedMotion()) {
        return;
    }

    gsap.fromTo(
        element,
        { x: 0 },
        {
            keyframes: [
                { x: -6, duration: 0.05 },
                { x: 6, duration: 0.07 },
                { x: -4, duration: 0.07 },
                { x: 4, duration: 0.07 },
                { x: 0, duration: 0.06 },
            ],
            ease: 'power2.out',
        },
    );
}
