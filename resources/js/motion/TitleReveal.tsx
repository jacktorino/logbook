import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './reduced-motion';

type Props = {
    text: string;
    className?: string;
};

export default function TitleReveal({ text, className }: Props) {
    const ref = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        const node = ref.current;
        if (!node || prefersReducedMotion()) {
            return;
        }

        const words = node.querySelectorAll('[data-reveal-word]');
        const tween = gsap.fromTo(
            words,
            { yPercent: 110 },
            { yPercent: 0, duration: 0.55, ease: 'power3.out', stagger: 0.07 },
        );

        return () => {
            tween.kill();
        };
    }, [text]);

    return (
        <h1 ref={ref} className={className} aria-label={text}>
            {text.split(' ').map((word, index, words) => (
                <span
                    key={`${word}-${index}`}
                    className={`inline-block overflow-hidden pb-1 align-bottom ${index < words.length - 1 ? 'mr-[0.28em]' : ''}`}
                    aria-hidden="true"
                >
                    <span data-reveal-word className="inline-block will-change-transform">
                        {word}
                    </span>
                </span>
            ))}
        </h1>
    );
}
