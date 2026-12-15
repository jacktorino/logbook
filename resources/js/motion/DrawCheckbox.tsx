import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './reduced-motion';

type Props = {
    id: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    label: string;
};

export default function DrawCheckbox({ id, checked, onCheckedChange, label }: Props) {
    const pathRef = useRef<SVGPathElement>(null);
    const boxRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const path = pathRef.current;
        if (!path) {
            return;
        }

        const length = path.getTotalLength();
        path.style.strokeDasharray = String(length);

        if (prefersReducedMotion()) {
            path.style.strokeDashoffset = checked ? '0' : String(length);
            return;
        }

        gsap.to(path, {
            strokeDashoffset: checked ? 0 : length,
            duration: checked ? 0.28 : 0.15,
            ease: 'power2.out',
        });

        if (boxRef.current) {
            gsap.fromTo(boxRef.current, { scale: checked ? 0.92 : 1 }, { scale: 1, duration: 0.25, ease: 'power3.out' });
        }
    }, [checked]);

    return (
        <div className="flex items-start gap-3">
            <button
                ref={boxRef}
                id={id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onCheckedChange(!checked)}
                className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                    checked ? 'border-ink bg-ink text-canvas' : 'border-hairline bg-card-light text-transparent'
                }`}
            >
                <svg viewBox="0 0 12 12" className="size-3.5" aria-hidden="true">
                    <path
                        ref={pathRef}
                        d="M2.5 6.2 L4.8 8.4 L9.5 3.4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </button>
            <label htmlFor={id} className="cursor-pointer text-sm leading-snug text-foreground">
                {label}
            </label>
        </div>
    );
}
