import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Editorial section header: small tracked eyebrow, serif title, optional
 * description and a "view all" link aligned right on desktop.
 */
export default function SectionHeading({ eyebrow, title, description, action, align = 'left', className, as: Title = 'h2' }) {
    const centered = align === 'center';
    return (
        <div
            className={cn(
                'mb-8 flex flex-col gap-4 md:mb-12',
                centered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between',
                className,
            )}
        >
            <div className={cn('max-w-2xl', centered && 'mx-auto')}>
                {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                <Title className="font-display text-3xl font-medium leading-[1.1] text-foreground sm:text-4xl md:text-[2.75rem]">
                    {title}
                </Title>
                {description && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-[15px]">{description}</p>
                )}
            </div>
            {action && (
                <Link
                    href={action.href}
                    className="group inline-flex shrink-0 items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-foreground"
                >
                    <span className="border-b border-foreground/30 pb-0.5 transition-colors group-hover:border-foreground">
                        {action.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
            )}
        </div>
    );
}

export function Eyebrow({ className, tone = 'muted', ...props }) {
    return (
        <p
            className={cn(
                'mb-3 text-[11px] font-semibold uppercase tracking-[0.22em]',
                tone === 'brand' ? 'text-brand' : 'text-muted-foreground',
                className,
            )}
            {...props}
        />
    );
}
