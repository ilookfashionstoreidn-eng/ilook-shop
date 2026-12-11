import { Fragment } from 'react';
import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import Container from '@/Components/storefront/Container';

/**
 * Top-of-page header for inner storefront pages: breadcrumb, serif title,
 * optional description / meta and right-aligned actions.
 * breadcrumbs: [{ label, href? }]
 */
export default function PageHeader({ breadcrumbs = [], eyebrow, title, description, actions, className, children }) {
    return (
        <header className={cn('border-b bg-background', className)}>
            <Container className="py-8 md:py-12">
                {breadcrumbs.length > 0 && (
                    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        {breadcrumbs.map((b, i) => (
                            <Fragment key={i}>
                                {i > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
                                {b.href ? (
                                    <Link href={b.href} className="transition-colors hover:text-foreground">
                                        {b.label}
                                    </Link>
                                ) : (
                                    <span className="text-foreground">{b.label}</span>
                                )}
                            </Fragment>
                        ))}
                    </nav>
                )}
                <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div className="max-w-2xl">
                        {eyebrow && (
                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">{eyebrow}</p>
                        )}
                        <h1 className="font-display text-4xl font-medium leading-[1.05] text-foreground md:text-5xl">{title}</h1>
                        {description && <p className="mt-3 text-sm text-muted-foreground md:text-[15px]">{description}</p>}
                    </div>
                    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
                </div>
                {children}
            </Container>
        </header>
    );
}
