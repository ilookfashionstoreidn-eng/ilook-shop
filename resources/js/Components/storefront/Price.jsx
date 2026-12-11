import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/format';

/** Current price + struck-through compare-at price. */
export default function Price({ price, compareAt, size = 'md', className, highlight = false }) {
    const sizes = {
        sm: ['text-[13px]', 'text-[11px]'],
        md: ['text-sm sm:text-[15px]', 'text-xs'],
        lg: ['text-2xl', 'text-sm'],
        xl: ['text-3xl', 'text-base'],
    }[size];
    return (
        <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
            <span className={cn('font-semibold tabular-nums', sizes[0], compareAt || highlight ? 'text-brand' : 'text-foreground')}>
                {formatCurrency(price)}
            </span>
            {compareAt ? (
                <span className={cn('tabular-nums text-muted-foreground line-through', sizes[1])}>{formatCurrency(compareAt)}</span>
            ) : null}
        </div>
    );
}
