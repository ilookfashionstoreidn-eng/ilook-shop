import { cn } from '@/lib/utils';

/** Centered empty/zero state with icon, serif title, copy and actions. */
export default function EmptyState({ icon: Icon, title, description, children, className }) {
    return (
        <div className={cn('mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center md:py-24', className)}>
            {Icon && (
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border bg-card text-muted-foreground">
                    <Icon className="h-6 w-6" strokeWidth={1.5} />
                </div>
            )}
            <h2 className="font-display text-3xl font-medium text-foreground">{title}</h2>
            {description && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>}
            {children && <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">{children}</div>}
        </div>
    );
}
