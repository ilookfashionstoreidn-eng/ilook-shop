const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 });

/** Rp 1.250.000 — one shared formatter instead of a new Intl object per render. */
export function formatCurrency(value) {
    return idr.format(Number(value) || 0);
}

export const FALLBACK_PRODUCT_IMAGE =
    'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600&auto=format&fit=crop&q=60';

/**
 * Effective price info for a product card. Mirrors the rules the pages
 * already used: an active flash sale wins, then sale_price (0 is a valid
 * sale price), then base_price.
 */
export function getProductPricing(product) {
    const base = Number(product.base_price) || 0;
    if (product.is_flash_sale_active && product.flash_sale_price != null) {
        const price = Number(product.flash_sale_price);
        const percent = product.flash_sale?.discount_type === 'percentage'
            ? Math.round(product.flash_sale.discount_value)
            : base > 0 ? Math.round((1 - price / base) * 100) : null;
        return { price, compareAt: base, discountPercent: percent || null, isFlashSale: true };
    }
    if (product.sale_price != null && Number(product.sale_price) < base) {
        const price = Number(product.sale_price);
        return { price, compareAt: base, discountPercent: base > 0 ? Math.round((1 - price / base) * 100) : null, isFlashSale: false };
    }
    return { price: base, compareAt: null, discountPercent: null, isFlashSale: false };
}

/**
 * Downscale Unsplash URLs (used as placeholders/fallbacks) to the width we
 * actually render. Other URLs are returned untouched.
 */
export function sizedImage(src, width) {
    if (!src || typeof src !== 'string') return src;
    if (src.includes('images.unsplash.com')) {
        const url = src.replace(/([?&])w=\d+/, `$1w=${width}`).replace(/([?&])q=\d+/, '$1q=70');
        return url.includes('w=') ? url : `${url}${url.includes('?') ? '&' : '?'}w=${width}&q=70&auto=format`;
    }
    return src;
}
