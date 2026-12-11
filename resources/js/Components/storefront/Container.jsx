import { cn } from '@/lib/utils';

/** Page-width wrapper shared by every storefront section. */
export default function Container({ as: Comp = 'div', className, size = 'default', ...props }) {
    return (
        <Comp
            className={cn(
                'mx-auto w-full px-4 sm:px-6 lg:px-10',
                size === 'narrow' ? 'max-w-5xl' : size === 'wide' ? 'max-w-[1440px]' : 'max-w-[1320px]',
                className,
            )}
            {...props}
        />
    );
}
