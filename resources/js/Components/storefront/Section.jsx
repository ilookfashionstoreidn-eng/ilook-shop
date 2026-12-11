import { cn } from '@/lib/utils';
import Container from '@/Components/storefront/Container';

/**
 * Vertical-rhythm wrapper for homepage/inner sections. `deferred` adds
 * content-visibility:auto so off-screen sections cost nothing until scrolled to.
 */
export default function Section({ className, containerClassName, tone = 'default', deferred = false, bleed = false, children, ...props }) {
    return (
        <section
            className={cn(
                'py-14 md:py-20',
                tone === 'muted' && 'bg-secondary',
                tone === 'ink' && 'bg-primary text-primary-foreground',
                deferred && 'cv-auto',
                className,
            )}
            {...props}
        >
            {bleed ? children : <Container className={containerClassName}>{children}</Container>}
        </section>
    );
}
