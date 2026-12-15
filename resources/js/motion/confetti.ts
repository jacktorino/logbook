import gsap from 'gsap';
import { prefersReducedMotion } from './reduced-motion';

const COLORS = ['#111111', '#1e7a4a', '#cfebd9', '#f0522d'];

export function burstConfetti(originX: number, originY: number): void {
    if (prefersReducedMotion() || typeof document === 'undefined') {
        return;
    }

    const container = document.createElement('div');
    container.setAttribute('aria-hidden', 'true');
    container.style.cssText =
        'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:9999;overflow:hidden;';
    document.body.appendChild(container);

    const particles: HTMLElement[] = [];

    for (let i = 0; i < 24; i++) {
        const piece = document.createElement('div');
        const size = 5 + Math.random() * 6;
        piece.style.cssText =
            `position:absolute;left:${originX}px;top:${originY}px;width:${size}px;height:${size * 0.6}px;` +
            `background:${COLORS[i % COLORS.length]};border-radius:${Math.random() > 0.5 ? '50%' : '2px'};`;
        container.appendChild(piece);
        particles.push(piece);

        const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.5;
        const distance = 50 + Math.random() * 90;
        gsap.fromTo(
            piece,
            { x: 0, y: 0, opacity: 1, rotation: 0 },
            {
                x: Math.cos(angle) * distance,
                y: Math.sin(angle) * distance + 40,
                rotation: Math.random() * 360 - 180,
                opacity: 0,
                duration: 0.7,
                ease: 'power3.out',
            },
        );
    }

    window.setTimeout(() => {
        particles.forEach((piece) => piece.remove());
        container.remove();
    }, 750);
}
