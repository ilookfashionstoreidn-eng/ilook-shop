import { useState } from 'react';
import { cn } from '@/lib/utils';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/format';

/**
 * <img> with sensible performance defaults for the storefront:
 * lazy + async decoding unless `priority`, a muted placeholder background
 * while loading, a soft fade-in, and a fallback image on error.
 *
 * Wrap it in an element that sets the size/aspect ratio; the image fills it.
 */
export default function SmartImage({
    src,
    alt = '',
    priority = false,
    fit = 'cover',
    fallback = FALLBACK_PRODUCT_IMAGE,
    className,
    imgClassName,
    sizes,
    srcSet,
    ...props
}) {
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);

    return (
        <span className={cn('relative block h-full w-full overflow-hidden bg-muted', className)}>
            <img
                src={failed || !src ? fallback : src}
                srcSet={failed ? undefined : srcSet}
                sizes={sizes}
                alt={alt}
                loading={priority ? 'eager' : 'lazy'}
                decoding={priority ? 'sync' : 'async'}
                fetchpriority={priority ? 'high' : undefined}
                onLoad={() => setLoaded(true)}
                onError={() => {
                    if (!failed) setFailed(true);
                }}
                className={cn(
                    'h-full w-full transition-opacity duration-500',
                    fit === 'contain' ? 'object-contain' : 'object-cover',
                    loaded || priority ? 'opacity-100' : 'opacity-0',
                    imgClassName,
                )}
                {...props}
            />
        </span>
    );
}
