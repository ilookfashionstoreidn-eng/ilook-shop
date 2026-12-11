import { memo, useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FALLBACK_PRODUCT_IMAGE, getProductPricing, sizedImage } from '@/lib/format';
import SmartImage from '@/Components/storefront/SmartImage';
import Price from '@/Components/storefront/Price';

/**
 * The one product tile used across the storefront (home, catalog, promo,
 * related products). Static by default — no timers. On devices with a real
 * hover pointer the second photo (if any) is revealed on hover; on touch
 * devices nothing animates, which keeps scrolling smooth on low-end phones.
 *
 * Props:
 *  - product: { slug, name, images[], variants[], base_price, sale_price,
 *               flash_sale_price, is_flash_sale_active, flash_sale }
 *  - label:   optional tag (e.g. "New Arrival", "Best Seller")
 *  - priority: eager-load the image (first row above the fold)
 */
function ProductCard({ product, label, priority = false, className, imageFit = 'cover' }) {
    const { price, compareAt, discountPercent, isFlashSale } = getProductPricing(product);
    const href = route('storefront.product', product.slug);

    const [primary, secondary] = useMemo(() => {
        const list = [];
        const push = (src) => src && !list.includes(src) && list.push(src);
        (product.images || []).forEach(push);
        (product.variants || []).forEach((v) => push(v.image));
        if (list.length === 0) list.push(FALLBACK_PRODUCT_IMAGE);
        return [sizedImage(list[0], 600), list[1] ? sizedImage(list[1], 600) : null];
    }, [product]);

    const [hovered, setHovered] = useState(false);

    return (
        <article className={cn('group relative flex flex-col', className)}>
            <Link
                href={href}
                className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-muted"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
                onPointerLeave={() => setHovered(false)}
                aria-label={product.name}
            >
                <SmartImage
                    src={primary}
                    alt={product.name}
                    priority={priority}
                    fit={imageFit}
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                    imgClassName="transition-[opacity,transform] duration-700 ease-out md:group-hover:scale-[1.03]"
                />
                {secondary && hovered && (
                    <img
                        src={secondary}
                        alt=""
                        aria-hidden="true"
                        decoding="async"
                        className={cn('absolute inset-0 h-full w-full animate-in fade-in duration-500', imageFit === 'contain' ? 'object-contain' : 'object-cover')}
                    />
                )}

                <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5 sm:left-3 sm:top-3">
                    {label && (
                        <span className="bg-background/95 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground">
                            {label}
                        </span>
                    )}
                    {discountPercent ? (
                        <span className="inline-flex items-center gap-1 bg-brand px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-foreground">
                            {isFlashSale && <Zap className="h-3 w-3 fill-current" />}-{discountPercent}%
                        </span>
                    ) : null}
                </div>

                <span className="pointer-events-none absolute inset-x-3 bottom-3 hidden translate-y-2 bg-background/95 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:block">
                    Lihat Detail
                </span>
            </Link>

            <div className="flex flex-1 flex-col gap-1.5 pt-3">
                <h3 className="line-clamp-2 text-[13px] leading-snug text-foreground sm:text-sm">
                    <Link href={href} className="hover:underline hover:underline-offset-4">
                        {product.name}
                    </Link>
                </h3>
                <Price price={price} compareAt={compareAt} size="sm" className="mt-auto" />
            </div>
        </article>
    );
}

export default memo(ProductCard);

/** Responsive grid for product cards: 2 cols mobile → 3 → 4. */
export function ProductGrid({ className, children }) {
    return (
        <div className={cn('grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4', className)}>
            {children}
        </div>
    );
}

/** Lightweight skeleton tile matching ProductCard's footprint. */
export function ProductCardSkeleton() {
    return (
        <div className="flex flex-col">
            <div className="aspect-[3/4] animate-pulse rounded-sm bg-muted" />
            <div className="mt-3 h-3.5 w-4/5 animate-pulse rounded bg-muted" />
            <div className="mt-2 h-3.5 w-1/3 animate-pulse rounded bg-muted" />
        </div>
    );
}
