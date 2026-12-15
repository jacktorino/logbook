import { Head, Link } from '@inertiajs/react';
import gsap from 'gsap';
import { ArrowDown, ArrowRight, ArrowUp, Clock3, Download, Info } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import CountUp from '@/motion/CountUp';
import Reveal from '@/motion/Reveal';
import TitleReveal from '@/motion/TitleReveal';
import { prefersReducedMotion } from '@/motion/reduced-motion';
import type { LogbookEntry } from '@/types/logbook';
import { cn } from '@/lib/utils';

type DeltaSet = { pending: number; accepted: number; encoded: number; returned: number };

type Props = {
    role: 'admin' | 'receiver' | 'encoder';
    stats: {
        total: number;
        pending: number;
        accepted: number;
        received: number;
        encoded: number;
        returned: number;
        flagged: number;
        return_rate: number;
        encoded_pct: number;
        deltas: DeltaSet;
    };
    score: number;
    scoreDelta: number;
    monthlySeries: Record<string, { month: string; received: number; encoded: number }[]>;
    heatmap: number[][];
    heatmapBuckets: string[];
    sparklines: { accepted: number[]; pending: number[]; returned: number[] };
    donut: { completion: number; correction: number };
    pendingOver24h: number;
    recentLogbooks: LogbookEntry[];
};

function DeltaPill({ value, suffix = '%', invert = false }: { value: number; suffix?: string; invert?: boolean }) {
    const positive = value > 0;
    const good = invert ? !positive : positive;
    const Icon = positive ? ArrowUp : ArrowDown;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                good ? 'bg-mint text-mint-text' : 'bg-soft-red text-soft-red-text',
            )}
        >
            <Icon className="size-3" strokeWidth={2} />
            {Math.abs(value)}
            {suffix}
        </span>
    );
}

function CardFooterLink({ href, children, dark = false }: { href: string; children: React.ReactNode; dark?: boolean }) {
    return (
        <Link
            href={href}
            className={cn(
                'group inline-flex items-center gap-1 text-[13px] font-medium underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-ink',
                dark ? 'text-white/90 hover:text-white' : 'text-foreground hover:text-muted-foreground',
            )}
        >
            {children}
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.5} />
        </Link>
    );
}

function TiltCard({
    children,
    className,
    specular = true,
}: {
    children: React.ReactNode;
    className?: string;
    specular?: boolean;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const glowRef = useRef<HTMLDivElement>(null);

    function onMove(e: React.MouseEvent<HTMLDivElement>) {
        const node = ref.current;
        if (!node || prefersReducedMotion()) return;

        const rect = node.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;

        gsap.to(node, {
            rotationY: (px - 0.5) * 12,
            rotationX: (0.5 - py) * 12,
            transformPerspective: 900,
            duration: 0.4,
            ease: 'power3.out',
        });

        if (glowRef.current) {
            glowRef.current.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(255,255,255,0.16), transparent 45%)`;
        }
    }

    function onLeave() {
        const node = ref.current;
        if (!node || prefersReducedMotion()) return;
        gsap.to(node, { rotationX: 0, rotationY: 0, duration: 0.5, ease: 'power3.out' });
        if (glowRef.current) glowRef.current.style.background = 'transparent';
    }

    return (
        <div
            ref={ref}
            onMouseMove={onMove}
            onMouseLeave={onLeave}
            className={cn('relative overflow-hidden rounded-[24px] p-6 will-change-transform', className)}
        >
            {specular && <div ref={glowRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />}
            <div className="relative">{children}</div>
        </div>
    );
}

function Sparkline({ values, stroke }: { values: number[]; stroke: string }) {
    const max = Math.max(...values, 1);
    const points = values
        .map((value, index) => {
            const x = values.length === 1 ? 0 : (index / (values.length - 1)) * 120;
            const y = 30 - (value / max) * 24;
            return `${x},${y}`;
        })
        .join(' ');

    return (
        <svg viewBox="0 0 120 32" className="h-9 w-28" aria-hidden="true">
            <polyline points={points} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
    );
}

function Gauge({ score, delta }: { score: number; delta: number }) {
    const rootRef = useRef<HTMLDivElement>(null);
    const ticks = useMemo(() => {
        const total = 44;
        return Array.from({ length: total }, (_, index) => {
            const angle = Math.PI - (index / (total - 1)) * Math.PI;
            const r = 86;
            const x1 = 110 + Math.cos(angle) * (r - 7);
            const y1 = 104 - Math.sin(angle) * (r - 7);
            const x2 = 110 + Math.cos(angle) * r;
            const y2 = 104 - Math.sin(angle) * r;
            return { x1, y1, x2, y2, filled: index / total <= score / 100 };
        });
    }, [score]);

    const knobAngle = Math.PI - (Math.min(100, Math.max(0, score)) / 100) * Math.PI;
    const knobX = 110 + Math.cos(knobAngle) * 86;
    const knobY = 104 - Math.sin(knobAngle) * 86;

    useEffect(() => {
        const node = rootRef.current;
        if (!node || prefersReducedMotion()) return;

        const tween = gsap.fromTo(
            node.querySelectorAll('[data-gauge-tick]'),
            { opacity: 0.15 },
            { opacity: 1, duration: 0.4, ease: 'power2.out', stagger: 0.012 },
        );

        return () => {
            tween.kill();
        };
    }, [score]);

    return (
        <div ref={rootRef} className="relative mx-auto w-full max-w-[260px]">
            <svg viewBox="0 0 220 118" className="w-full" role="img" aria-label={`Processing score ${score} of 100`}>
                <path d="M 24 104 A 86 86 0 0 1 196 104" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="10" strokeLinecap="round" />
                {ticks.map((tick, index) => (
                    <line
                        key={index}
                        data-gauge-tick
                        x1={tick.x1}
                        y1={tick.y1}
                        x2={tick.x2}
                        y2={tick.y2}
                        stroke={tick.filled ? '#F1F0EC' : 'rgba(255,255,255,0.28)'}
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                ))}
                <circle cx={knobX} cy={knobY} r="9" fill="#111111" stroke="#F1F0EC" strokeWidth="3" />
            </svg>
            <div className="mt-1 text-center">
                <div className="flex items-center justify-center gap-2">
                    <span className="text-[40px] font-semibold leading-none tracking-tight text-white">
                        <CountUp value={score} duration={1.1} />
                    </span>
                    {delta !== 0 && (
                        <span
                            className={cn(
                                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                delta > 0 ? 'bg-mint text-mint-text' : 'bg-soft-red text-soft-red-text',
                            )}
                        >
                            {delta > 0 ? '+' : ''}
                            {delta} pt
                        </span>
                    )}
                </div>
                <p className="mt-1 text-xs text-white/60">of 100 points</p>
            </div>
        </div>
    );
}

export default function Dashboard({
    role,
    stats,
    score,
    scoreDelta,
    monthlySeries,
    heatmap,
    heatmapBuckets,
    sparklines,
    donut,
    pendingOver24h,
    recentLogbooks,
}: Props) {
    const rootRef = useRef<HTMLDivElement>(null);
    const years = Object.keys(monthlySeries).sort();
    const currentYear = years[years.length - 1] ?? String(new Date().getFullYear());
    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

    const series = monthlySeries[selectedYear] ?? [];
    const previousSeries = monthlySeries[String(Number(selectedYear) - 1)] ?? [];
    const chartMax = Math.max(10, ...series.map((d) => d.received));
    const chartAverage = series.length ? series.reduce((sum, d) => sum + d.received, 0) / series.length : 0;
    const totalDonut = donut.completion + donut.correction;
    const completionPct = totalDonut ? Math.round((donut.completion / totalDonut) * 100) : 0;

    const nowDate = new Date();
    const currentMonthIndex = Number(selectedYear) === nowDate.getFullYear() ? nowDate.getMonth() : -1;

    useEffect(() => {
        setSelectedYear(currentYear);
    }, [currentYear]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root || prefersReducedMotion()) return;

        const bars = root.querySelectorAll<SVGRectElement>('[data-month-bar]');
        const barTween = gsap.fromTo(
            bars,
            { attr: { height: 0, y: 205 } },
            {
                attr: {
                    height: (_index, element) => element.getAttribute('data-h') ?? 0,
                    y: (_index, element) => element.getAttribute('data-y') ?? 205,
                },
                duration: 0.7,
                ease: 'power3.out',
                stagger: 0.05,
            },
        );

        const cells = root.querySelectorAll('[data-heat-cell]');
        const cellTween = gsap.fromTo(
            cells,
            { opacity: 0, scale: 0.75 },
            { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out', stagger: { each: 0.008, grid: [heatmap.length, 7], from: 'start' } },
        );

        return () => {
            barTween.kill();
            cellTween.kill();
        };
    }, [selectedYear, heatmap.length]);

    function exportCsv() {
        const header = 'Reference,Student ID,Student,Subject,Type,Term,Grade,Status,Submitted\n';
        const rows = recentLogbooks
            .map((entry) =>
                [
                    entry.reference_no ?? '',
                    entry.student_id,
                    `"${entry.full_name.replaceAll('"', '""')}"`,
                    entry.subject_code,
                    entry.doc_type,
                    entry.school_year,
                    entry.grade_info,
                    entry.status,
                    entry.submitted_at ?? entry.log_date ?? '',
                ].join(','),
            )
            .join('\n');
        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'logbook-recent.csv';
        link.click();
        URL.revokeObjectURL(url);
    }

    const heatMax = Math.max(1, ...heatmap.flat());

    function heatClass(value: number): string {
        if (value === 0) return 'bg-ink/[0.06] dark:bg-white/[0.08]';
        const ratio = value / heatMax;
        if (ratio <= 0.25) return 'bg-[#D9D8D1]';
        if (ratio <= 0.5) return 'bg-[#B9B7AD]';
        if (ratio <= 0.75) return 'bg-[#6B6A64]';
        return 'bg-[#111111] dark:bg-[#F1F0EC]';
    }

    const donutCircumference = 2 * Math.PI * 70;

    return (
        <>
            <Head title="Dashboard" />
            <div ref={rootRef} className="flex flex-col gap-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <TitleReveal text="Dashboard" className="text-[40px] font-semibold leading-tight tracking-tight text-foreground" />
                        <p className="mt-1 text-sm text-muted-foreground">
                            <span className="shimmer-text font-mono font-medium text-foreground">{stats.pending}</span>{' '}
                            {stats.pending === 1 ? 'document needs' : 'documents need'} verification
                            {pendingOver24h > 0 ? ` · ${pendingOver24h} waiting over 24h` : ''}
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-card-light px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
                        <span className="size-1.5 animate-pulse rounded-full bg-mint-text" />
                        <span className="font-mono">{stats.pending}</span> live now
                    </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex rounded-full bg-ink/5 p-1 dark:bg-white/10" role="tablist" aria-label="Dashboard views">
                        <span className="rounded-full bg-card-light px-4 py-1.5 text-sm font-medium text-foreground shadow-sm">Overview</span>
                        <Link href="/verify" className="rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                            Pending
                        </Link>
                        <Link href="/returned" className="rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                            Returned
                        </Link>
                    </div>

                    <p className="hidden items-center gap-1.5 text-sm text-muted-foreground md:flex">
                        <Clock3 className="size-4" strokeWidth={1.5} />
                        {nowDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}, month to date
                    </p>

                    <div className="flex items-center gap-2">
                        {(role === 'admin' || role === 'encoder') && (
                            <Link
                                href="/analytics"
                                className="rounded-full border border-hairline bg-card-light px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ink"
                            >
                                Full analytics
                            </Link>
                        )}
                        <button
                            type="button"
                            onClick={exportCsv}
                            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-medium text-canvas shadow-sm transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                        >
                            <Download className="size-4" strokeWidth={1.5} />
                            Export
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
                    <Reveal className="xl:col-span-3">
                        <TiltCard className="h-full bg-ink text-white">
                            <div className="flex items-center gap-1.5 text-[13px] font-medium text-white/70">
                                Pending
                                <Info className="size-3.5" strokeWidth={1.5} aria-label="Submitted and awaiting verification" />
                            </div>
                            <div className="mt-2 flex items-end justify-between gap-3">
                                <div>
                                    <CountUp value={stats.pending} className="text-[36px] font-semibold leading-none tracking-tight" />
                                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-white/60">
                                        <DeltaPill value={stats.deltas.pending} invert />
                                        <span>vs last month</span>
                                    </div>
                                </div>
                                <div className="flex items-end gap-1.5 pb-1" aria-hidden="true">
                                    {sparklines.pending.slice(-3).map((value, index) => (
                                        <span
                                            key={index}
                                            className={cn('w-2.5 rounded-full', index === 2 ? 'bg-white' : 'bg-white/35')}
                                            style={{ height: `${10 + Math.min(34, value * 4)}px` }}
                                        />
                                    ))}
                                </div>
                            </div>
                            <div className="mt-5 border-t border-dashed border-white/25 pt-3">
                                <CardFooterLink href="/verify" dark>
                                    See queue
                                </CardFooterLink>
                            </div>
                        </TiltCard>
                    </Reveal>

                    <Reveal delay={0.06} className="xl:col-span-3">
                        <TiltCard className="h-full border border-hairline bg-card-light">
                            <div className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
                                Accepted
                                <Info className="size-3.5" strokeWidth={1.5} aria-label="Verified and accepted entries" />
                            </div>
                            <div className="mt-2 flex items-end justify-between gap-3">
                                <div>
                                    <CountUp value={stats.accepted} className="text-[36px] font-semibold leading-none tracking-tight text-foreground" />
                                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <DeltaPill value={stats.deltas.accepted} />
                                        <span>vs last month</span>
                                    </div>
                                </div>
                                <Sparkline values={sparklines.accepted} stroke="#111111" />
                            </div>
                            <div className="mt-5 border-t border-dashed border-hairline pt-3">
                                <CardFooterLink href="/encode">See encoded</CardFooterLink>
                            </div>
                        </TiltCard>
                    </Reveal>

                    <Reveal delay={0.12} className="xl:col-span-3">
                        <TiltCard className="h-full bg-card-mid text-ink">
                            <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink/70">
                                Encoded
                                <Info className="size-3.5" strokeWidth={1.5} aria-label="Entries encoded by encoders" />
                            </div>
                            <div className="mt-2 flex items-end justify-between gap-3">
                                <div>
                                    <CountUp value={stats.encoded} className="text-[36px] font-semibold leading-none tracking-tight" />
                                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink/60">
                                        <DeltaPill value={stats.deltas.encoded} />
                                        <span>vs last month</span>
                                    </div>
                                </div>
                                <div className="relative size-16 shrink-0" aria-label={`${stats.encoded_pct}% encoded`}>
                                    <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
                                        <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(17,17,17,0.18)" strokeWidth="6" />
                                        <circle
                                            cx="32"
                                            cy="32"
                                            r="26"
                                            fill="none"
                                            stroke="#111111"
                                            strokeWidth="6"
                                            strokeLinecap="round"
                                            strokeDasharray={`${(stats.encoded_pct / 100) * 2 * Math.PI * 26} ${2 * Math.PI * 26}`}
                                        />
                                    </svg>
                                    <span className="absolute inset-0 grid place-items-center font-mono text-[11px] font-semibold">
                                        {stats.encoded_pct}%
                                    </span>
                                </div>
                            </div>
                            <div className="mt-5 border-t border-dashed border-ink/25 pt-3">
                                <CardFooterLink href="/analytics">See analytics</CardFooterLink>
                            </div>
                        </TiltCard>
                    </Reveal>

                    <Reveal delay={0.18} className="xl:col-span-3">
                        <TiltCard className="h-full bg-card-mid text-ink">
                            <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink/70">
                                Return rate
                                <Info className="size-3.5" strokeWidth={1.5} aria-label="Share of submissions that were returned" />
                            </div>
                            <div className="mt-2 flex items-end justify-between gap-3">
                                <div>
                                    <CountUp value={stats.return_rate} decimals={1} suffix="%" className="text-[36px] font-semibold leading-none tracking-tight" />
                                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink/60">
                                        <DeltaPill value={stats.deltas.returned} suffix=" pt" invert />
                                        <span>vs last month</span>
                                    </div>
                                </div>
                                <div className="flex items-end gap-[3px] pb-1" aria-hidden="true">
                                    {sparklines.returned.map((value, index) => (
                                        <span
                                            key={index}
                                            className={cn('w-1.5 rounded-full', index === sparklines.returned.length - 1 ? 'bg-ink' : 'bg-ink/25')}
                                            style={{ height: `${6 + Math.min(30, value * 5)}px` }}
                                        />
                                    ))}
                                </div>
                            </div>
                            <div className="mt-5 border-t border-dashed border-ink/25 pt-3">
                                <CardFooterLink href="/returned">See returned</CardFooterLink>
                            </div>
                        </TiltCard>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                    <Reveal className="xl:col-span-4">
                        <div className="organic-shimmer relative h-full overflow-hidden rounded-[24px] bg-ink p-6 text-white">
                            <div className="flex items-center gap-1.5 text-[13px] font-medium text-white/80">
                                Processing score
                                <Info className="size-3.5" strokeWidth={1.5} aria-label="Share of recent submissions already processed" />
                            </div>
                            <div className="mt-5">
                                <Gauge score={score} delta={scoreDelta} />
                            </div>
                            <div className="mt-2">
                                <p className="font-medium">
                                    {score >= 80 ? 'Ahead of plan' : score >= 50 ? 'On track' : 'Needs attention'}
                                </p>
                                <p className="mt-1 text-sm leading-relaxed text-white/65">
                                    {pendingOver24h > 0
                                        ? `${pendingOver24h} ${pendingOver24h === 1 ? 'document has' : 'documents have'} waited more than 24h for verification.`
                                        : 'Most documents were verified within 24h.'}
                                </p>
                            </div>
                            <div className="mt-5 border-t border-dashed border-white/25 pt-3">
                                <CardFooterLink href="/verify" dark>
                                    Improve your score
                                </CardFooterLink>
                            </div>
                        </div>
                    </Reveal>

                    <Reveal delay={0.08} className="xl:col-span-8">
                        <div className="relative h-full rounded-[24px] border border-hairline bg-card-light p-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-foreground">
                                        Documents per month
                                        <Info className="size-3.5 text-muted-foreground" strokeWidth={1.5} aria-label="Received submissions by month" />
                                    </h2>
                                    <p className="mt-0.5 text-sm text-muted-foreground">
                                        {series.reduce((sum, d) => sum + d.received, 0).toLocaleString()} received in {selectedYear}
                                    </p>
                                </div>
                                <div className="inline-flex rounded-full bg-ink/5 p-1 dark:bg-white/10" role="tablist" aria-label="Chart year">
                                    {years.map((year) => (
                                        <button
                                            key={year}
                                            type="button"
                                            role="tab"
                                            aria-selected={selectedYear === year}
                                            onClick={() => setSelectedYear(year)}
                                            className={cn(
                                                'rounded-full px-3.5 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ink',
                                                selectedYear === year
                                                    ? 'bg-card-light text-foreground shadow-sm'
                                                    : 'text-muted-foreground hover:text-foreground',
                                            )}
                                        >
                                            {year}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="relative mt-4">
                                {hoveredMonth !== null && series[hoveredMonth] && (
                                    <div className="pointer-events-none absolute -top-2 right-0 z-10 rounded-xl bg-ink px-3 py-2 text-xs text-canvas shadow-lg">
                                        <p className="font-semibold">
                                            {series[hoveredMonth].month} {selectedYear}
                                        </p>
                                        <p className="mt-0.5 text-canvas/70">
                                            Received {series[hoveredMonth].received} · Encoded {series[hoveredMonth].encoded}
                                            {previousSeries[hoveredMonth]
                                                ? ` · ${previousSeries[hoveredMonth].received} last year`
                                                : ''}
                                        </p>
                                    </div>
                                )}
                                <svg viewBox="0 0 720 250" className="w-full" role="img" aria-label="Documents received per month">
                                    <defs>
                                        <pattern id="bar-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                                            <rect width="7" height="7" fill="#D9D8D1" />
                                            <line x1="0" y1="0" x2="0" y2="7" stroke="#A8A69E" strokeWidth="2.5" />
                                        </pattern>
                                    </defs>
                                    {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                                        const y = 205 - ratio * 170;
                                        return (
                                            <g key={ratio}>
                                                <line x1="44" x2="700" y1={y} y2={y} stroke="#CFCDC5" strokeDasharray="3 4" strokeWidth="1" />
                                                <text x="38" y={y + 4} textAnchor="end" fontSize="10" fill="#6B6A64">
                                                    {Math.round(chartMax * ratio)}
                                                </text>
                                            </g>
                                        );
                                    })}
                                    {series.length > 0 && chartAverage > 0 && (
                                        <g>
                                            <line
                                                x1="44"
                                                x2="700"
                                                y1={205 - (chartAverage / chartMax) * 170}
                                                y2={205 - (chartAverage / chartMax) * 170}
                                                stroke="#111111"
                                                strokeDasharray="5 4"
                                                strokeWidth="1.5"
                                            />
                                            <text x="696" y={196 - (chartAverage / chartMax) * 170} textAnchor="end" fontSize="10" fill="#6B6A64">
                                                avg {chartAverage.toFixed(1)}
                                            </text>
                                        </g>
                                    )}
                                    {series.map((data, index) => {
                                        const barHeight = chartMax > 0 ? (data.received / chartMax) * 170 : 0;
                                        const x = 58 + index * 54;
                                        const isCurrent = index === currentMonthIndex;
                                        const isFuture = Number(selectedYear) === nowDate.getFullYear() && index > currentMonthIndex;
                                        return (
                                            <g key={data.month}>
                                                <rect
                                                    data-month-bar
                                                    data-h={Math.max(barHeight, 3)}
                                                    data-y={205 - barHeight}
                                                    x={x}
                                                    y={205 - barHeight}
                                                    width="26"
                                                    height={Math.max(barHeight, 3)}
                                                    rx="9"
                                                    fill={isCurrent ? '#111111' : 'url(#bar-hatch)'}
                                                    opacity={isFuture ? 0.35 : 1}
                                                    className="cursor-pointer"
                                                    onMouseEnter={() => setHoveredMonth(index)}
                                                    onMouseLeave={() => setHoveredMonth(null)}
                                                >
                                                    <title>{`${data.month} ${selectedYear}: ${data.received} received, ${data.encoded} encoded`}</title>
                                                </rect>
                                                <text x={x + 13} y={222} textAnchor="middle" fontSize="11" fill="#6B6A64">
                                                    {data.month}
                                                </text>
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>
                        </div>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                    <Reveal className="xl:col-span-7">
                        <div className="h-full rounded-[24px] border border-hairline bg-card-light p-6">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-foreground">
                                    Submissions by time
                                    <Info className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
                                </h2>
                                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground" aria-label="Legend">
                                    <span>0</span>
                                    <span className="size-3 rounded bg-ink/[0.06] dark:bg-white/[0.08]" />
                                    <span className="size-3 rounded bg-[#D9D8D1]" />
                                    <span className="size-3 rounded bg-[#B9B7AD]" />
                                    <span className="size-3 rounded bg-[#6B6A64]" />
                                    <span className="size-3 rounded bg-[#111111] dark:bg-[#F1F0EC]" />
                                    <span>{heatMax}+</span>
                                </div>
                            </div>

                            <div className="mt-4">
                                <div className="mb-2 grid grid-cols-[96px_repeat(7,1fr)] gap-1.5 text-center text-[11px] font-medium text-muted-foreground sm:grid-cols-[128px_repeat(7,1fr)]">
                                    <span />
                                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                                        <span key={day}>{day}</span>
                                    ))}
                                </div>
                                {heatmapBuckets.map((bucket, rowIndex) => (
                                    <div key={bucket} className="mb-1.5 grid grid-cols-[96px_repeat(7,1fr)] items-center gap-1.5 sm:grid-cols-[128px_repeat(7,1fr)]">
                                        <span className="truncate text-[11px] text-muted-foreground sm:text-xs">{bucket}</span>
                                        {heatmap[rowIndex].map((value, colIndex) => (
                                            <span
                                                key={colIndex}
                                                data-heat-cell
                                                title={`${value} submissions`}
                                                className={cn('h-8 rounded-lg sm:h-9', heatClass(value))}
                                            />
                                        ))}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Reveal>

                    <Reveal delay={0.08} className="xl:col-span-5">
                        <div className="h-full rounded-[24px] border border-hairline bg-card-light p-6">
                            <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-foreground">
                                Completion vs Correction
                                <Info className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
                            </h2>
                            <div className="mt-2 flex items-center gap-6">
                                <div className="relative shrink-0">
                                    <svg viewBox="0 0 170 170" className="size-[150px] -rotate-90" role="img" aria-label={`${completionPct}% Completion`}>
                                        <circle cx="85" cy="85" r="70" fill="none" stroke="#D9D8D1" strokeWidth="18" />
                                        <circle
                                            cx="85"
                                            cy="85"
                                            r="70"
                                            fill="none"
                                            stroke="#111111"
                                            strokeWidth="18"
                                            strokeDasharray={`${(completionPct / 100) * donutCircumference} ${donutCircumference}`}
                                        />
                                    </svg>
                                    <div className="absolute inset-0 grid place-items-center text-center">
                                        <div>
                                            <CountUp value={totalDonut} className="text-[28px] font-semibold leading-none tracking-tight text-foreground" />
                                            <p className="mt-1 text-[11px] text-muted-foreground">documents</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-3 text-sm">
                                    <div>
                                        <p className="flex items-center gap-2 font-medium text-foreground">
                                            <span className="size-2.5 rounded-full bg-ink" />
                                            Completion
                                        </p>
                                        <p className="ml-[18px] font-mono text-xs text-muted-foreground">
                                            {donut.completion.toLocaleString()} · {completionPct}%
                                        </p>
                                    </div>
                                    <div>
                                        <p className="flex items-center gap-2 font-medium text-foreground">
                                            <span className="size-2.5 rounded-full bg-card-mid ring-1 ring-hairline" />
                                            Correction
                                        </p>
                                        <p className="ml-[18px] font-mono text-xs text-muted-foreground">
                                            {donut.correction.toLocaleString()} · {totalDonut ? 100 - completionPct : 0}%
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Reveal>
                </div>

                <Reveal>
                    <div className="rounded-[24px] border border-hairline bg-card-light p-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-[15px] font-semibold text-foreground">Recent submissions</h2>
                            <CardFooterLink href="/logbook">See all</CardFooterLink>
                        </div>
                        {recentLogbooks.length === 0 ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">No submissions yet.</p>
                        ) : (
                            <div className="mt-3 divide-y divide-dashed divide-hairline">
                                {recentLogbooks.slice(0, 6).map((entry) => (
                                    <div key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                                        <span className="font-mono text-xs text-muted-foreground">{entry.reference_no ?? `#${entry.id}`}</span>
                                        <span className="font-medium text-foreground">{entry.full_name}</span>
                                        <span className="text-muted-foreground">
                                            {entry.subject_code} · {entry.doc_type}
                                        </span>
                                        <span className="text-muted-foreground">{entry.school_year}</span>
                                        <span
                                            className={cn(
                                                'ml-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                                                entry.status === 'Pending' && 'border-amber-300/60 bg-amber-50 text-amber-800',
                                                entry.status === 'Accepted' && 'border-emerald-300/60 bg-mint/60 text-mint-text',
                                                entry.status === 'Encoded' && 'border-hairline bg-muted text-foreground',
                                                entry.status === 'Returned' && 'border-soft-red bg-soft-red/60 text-soft-red-text',
                                            )}
                                        >
                                            {entry.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </Reveal>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
};
