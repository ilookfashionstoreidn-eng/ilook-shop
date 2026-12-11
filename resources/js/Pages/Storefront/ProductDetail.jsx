import React, { useState, useEffect, useRef, memo } from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ChevronRight,
    ShoppingBag,
    Check,
    Plus,
    Minus,
    Boxes,
    Info,
    Star,
    MessageSquare,
    Zap,
    Play,
    Image as ImageIcon
} from 'lucide-react';
import axios from 'axios';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { NativeSelect } from '@/Components/ui/native-select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/Components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/Components/ui/dialog';
import Container from '@/Components/storefront/Container';
import Section from '@/Components/storefront/Section';
import SectionHeading from '@/Components/storefront/SectionHeading';
import SmartImage from '@/Components/storefront/SmartImage';
import Price from '@/Components/storefront/Price';
import ProductCard from '@/Components/storefront/ProductCard';
import { formatCurrency, sizedImage } from '@/lib/format';
import { cn } from '@/lib/utils';

const NO_SCROLLBAR = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
const EYEBROW = 'text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground';

/** Row of 5 small stars (ink fill), used in the summary and per review. */
function Stars({ value, className = 'h-3.5 w-3.5' }) {
    return (
        <div className="flex items-center gap-0.5" aria-label={`${value} dari 5 bintang`}>
            {[1, 2, 3, 4, 5].map((s) => (
                <Star
                    key={s}
                    className={cn(className, s <= value ? 'fill-foreground text-foreground' : 'text-muted-foreground/30')}
                    strokeWidth={1.5}
                />
            ))}
        </div>
    );
}

function ReviewItem({ review }) {
    return (
        <article className="py-6 first:pt-0">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{review.user_name}</span>
                        <Badge variant="success" className="rounded-sm px-1.5 py-0 text-[10px] font-medium">
                            Verified Buyer
                        </Badge>
                    </div>
                    <Stars value={review.rating} className="h-3 w-3" />
                </div>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                    {new Date(review.review_date || review.created_at).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                    })}
                </span>
            </div>
            {review.comment && (
                <p className="mt-3 text-sm leading-relaxed text-foreground/80">{review.comment}</p>
            )}
        </article>
    );
}

/**
 * Mobile gallery: native horizontal scroll-snap (no JS slider, no timers).
 * Only the counter re-renders while swiping (rAF-throttled scroll handler).
 */
const MobileGallery = memo(function MobileGallery({ images, alt }) {
    const ref = useRef(null);
    const frame = useRef(0);
    const [index, setIndex] = useState(0);
    const first = images[0];

    // When the active (variant) image changes it becomes slide 1 — jump back to it.
    useEffect(() => {
        if (ref.current) ref.current.scrollLeft = 0;
        setIndex(0);
    }, [first]);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const onScroll = () => {
        if (frame.current) return;
        frame.current = requestAnimationFrame(() => {
            frame.current = 0;
            const el = ref.current;
            if (el && el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        });
    };

    return (
        <div className="relative lg:hidden">
            <div
                ref={ref}
                onScroll={onScroll}
                className={cn('flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain', NO_SCROLLBAR)}
            >
                {images.map((src, i) => (
                    <div key={src} className="aspect-[3/4] w-full shrink-0 snap-start snap-always">
                        <SmartImage
                            src={sizedImage(src, 900)}
                            alt={`${alt} - ${i + 1}`}
                            priority={i === 0}
                            sizes="100vw"
                        />
                    </div>
                ))}
            </div>
            {images.length > 1 && (
                <span className="pointer-events-none absolute bottom-3 right-3 rounded-sm bg-background/90 px-2 py-1 text-[11px] font-medium tabular-nums text-foreground">
                    {Math.min(index + 1, images.length)} / {images.length}
                </span>
            )}
        </div>
    );
});

/** Clean bordered accordion row (state stays in the page). */
function AccordionRow({ id, title, open, onToggle, children }) {
    return (
        <div className="border-b">
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                aria-controls={`acc-${id}`}
                className="flex w-full items-center justify-between py-4 text-left text-xs font-semibold uppercase tracking-[0.16em] text-foreground transition-opacity hover:opacity-70"
            >
                <span>{title}</span>
                {open ? <Minus className="h-4 w-4" strokeWidth={1.5} /> : <Plus className="h-4 w-4" strokeWidth={1.5} />}
            </button>
            {open && (
                <div id={`acc-${id}`} className="pb-5 animate-in fade-in duration-200">
                    {children}
                </div>
            )}
        </div>
    );
}

export default function ProductDetail({ product, related, origin, whatsappNumber = '6281234567890' }) {
    const totalReviews = product.reviews ? product.reviews.length : 0;
    const avgRating = totalReviews > 0
        ? (product.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
        : 0;

    const { auth } = usePage().props;

    const isYouTube = (url) => {
        if (!url) return false;
        return url.includes('youtube.com') || url.includes('youtu.be');
    };

    const getYouTubeEmbedUrl = (url) => {
        if (!url) return '';
        let videoId = '';
        if (url.includes('/shorts/')) {
            const parts = url.split('/shorts/');
            if (parts.length > 1) {
                videoId = parts[1].split(/[?#&]/)[0];
            }
        } else {
            const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
            const match = url.match(regExp);
            if (match && match[2].length === 11) {
                videoId = match[2];
            }
        }
        return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    };

    const isTikTok = (url) => {
        if (!url) return false;
        return url.includes('tiktok.com');
    };

    const getTikTokEmbedUrl = (url) => {
        if (!url) return '';
        let videoId = '';
        const match = url.match(/\/video\/(\d+)/);
        if (match && match[1]) {
            videoId = match[1];
        }
        return `https://www.tiktok.com/embed/v2/${videoId}`;
    };

    // Determine best initial image: first variant's image > product images[0] > placeholder
    const FALLBACK_IMG = 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&auto=format&fit=crop&q=60';
    const getVariantImage = (variant) => variant?.image || (product.images && product.images[0]) || FALLBACK_IMG;

    const [selectedVariant, setSelectedVariant] = useState(product.variants && product.variants[0] ? product.variants[0] : null);
    const [quantity, setQuantity] = useState(1);
    const [activeImage, setActiveImage] = useState(getVariantImage(product.variants && product.variants[0]));
    const [activeMediaType, setActiveMediaType] = useState('image'); // 'image' or 'video'
    const [addedToCart, setAddedToCart] = useState(false);
    const [openAccordions, setOpenAccordions] = useState({
        description: true,
        shipping: false,
        sizeGuide: false,
    });
    const [showAllReviews, setShowAllReviews] = useState(false);

    const toggleAccordion = (key) => {
        setOpenAccordions(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    // Shipping Calculator State
    const [destCityQuery, setDestCityQuery] = useState('');
    const [citiesList, setCitiesList] = useState([]);
    const [selectedCityId, setSelectedCityId] = useState('');
    const [selectedCourier, setSelectedCourier] = useState('jne');
    const [shippingCosts, setShippingCosts] = useState([]);
    const [checkingShipping, setCheckingShipping] = useState(false);
    const [shippingSearchLoading, setShippingSearchLoading] = useState(false);

    const handleQuantityChange = (type) => {
        if (type === 'inc') {
            if (selectedVariant && quantity < selectedVariant.stock) {
                setQuantity(prev => prev + 1);
            }
        } else {
            if (quantity > 1) {
                setQuantity(prev => prev - 1);
            }
        }
    };

    // Parse variants into color & size properties
    const parsedVariants = React.useMemo(() => {
        return (product.variants || []).map(v => {
            let size = null;
            let color = null;

            if (v.name) {
                if (v.name.includes('/')) {
                    const parts = v.name.split('/').map(p => p.trim());
                    const looksLikeSize = (str) => {
                        const s = str.toUpperCase();
                        return ['S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XS', 'ALL SIZE', 'ALLSIZE', 'ONE SIZE', 'ONESIZE', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'].includes(s)
                            || /^\d+$/.test(s)
                            || s.startsWith('FIT')
                            || s.includes('UKURAN')
                            || s.includes('SIZE');
                    };
                    if (looksLikeSize(parts[0])) {
                        size = parts[0];
                        color = parts[1] || null;
                    } else if (looksLikeSize(parts[1])) {
                        size = parts[1];
                        color = parts[0] || null;
                    } else {
                        size = parts[0];
                        color = parts[1] || null;
                    }
                } else {
                    const s = v.name.toUpperCase();
                    const isSz = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XS', 'ALL SIZE', 'ALLSIZE', 'ONE SIZE', 'ONESIZE'].includes(s)
                        || /^\d+$/.test(s)
                        || s.startsWith('FIT')
                        || s.includes('UKURAN')
                        || s.includes('SIZE');
                    if (isSz) {
                        size = v.name;
                    } else {
                        color = v.name;
                    }
                }
            }
            return {
                ...v,
                parsedColor: color,
                parsedSize: size
            };
        });
    }, [product.variants]);

    const uniqueColors = React.useMemo(() => {
        const colors = [];
        parsedVariants.forEach(v => {
            if (v.parsedColor && !colors.some(c => c.name.toLowerCase() === v.parsedColor.toLowerCase())) {
                colors.push({
                    name: v.parsedColor,
                    image: v.image || null,
                    variant: v
                });
            }
        });
        return colors;
    }, [parsedVariants]);

    const uniqueSizes = React.useMemo(() => {
        const sizes = [];
        parsedVariants.forEach(v => {
            if (v.parsedSize && !sizes.some(s => s.toLowerCase() === v.parsedSize.toLowerCase())) {
                sizes.push(v.parsedSize);
            }
        });
        return sizes;
    }, [parsedVariants]);

    const hasColors = uniqueColors.length > 0;
    const hasSizes = uniqueSizes.length > 0;

    const [selectedColor, setSelectedColor] = useState(null);
    const [selectedSize, setSelectedSize] = useState(null);

    // Sync selected color and size when selectedVariant is changed (e.g. from thumbnail click)
    useEffect(() => {
        if (selectedVariant) {
            const pv = parsedVariants.find(v => v.id === selectedVariant.id);
            if (pv) {
                if (pv.parsedColor !== selectedColor) {
                    setSelectedColor(pv.parsedColor);
                }
                if (pv.parsedSize !== selectedSize) {
                    setSelectedSize(pv.parsedSize);
                }
            }
        }
    }, [selectedVariant, parsedVariants]);

    const handleColorSelect = (colorName) => {
        setSelectedColor(colorName);

        const colorVariants = parsedVariants.filter(
            v => v.parsedColor && v.parsedColor.toLowerCase() === colorName.toLowerCase()
        );

        const hasSizesForColor = colorVariants.some(v => v.parsedSize);

        if (hasSizesForColor) {
            setSelectedSize(null);
            setSelectedVariant(null);
            // Variant isn't resolved until size is picked, so switch the
            // preview image to this color's photo right away instead of
            // waiting on the selectedVariant effect (which needs a variant).
            const colorObj = uniqueColors.find(c => c.name.toLowerCase() === colorName.toLowerCase());
            if (colorObj?.image) {
                setActiveImage(colorObj.image);
                setActiveMediaType('image');
            }
        } else {
            if (colorVariants.length > 0) {
                setSelectedVariant(colorVariants[0]);
            }
        }
    };

    const handleSizeSelect = (sizeName) => {
        setSelectedSize(sizeName);

        const match = parsedVariants.find(
            v => v.parsedColor && v.parsedColor.toLowerCase() === selectedColor?.toLowerCase() &&
                 v.parsedSize && v.parsedSize.toLowerCase() === sizeName.toLowerCase()
        );

        if (match) {
            setSelectedVariant(match);
        }
    };

    const handleSizeOnlySelect = (sizeName) => {
        setSelectedSize(sizeName);
        const match = parsedVariants.find(
            v => v.parsedSize && v.parsedSize.toLowerCase() === sizeName.toLowerCase()
        );
        if (match) {
            setSelectedVariant(match);
        }
    };

    // Auto adjust quantity if it exceeds selected variant's stock
    // Also switch the active image to the variant's own photo when variant changes
    useEffect(() => {
        if (selectedVariant) {
            if (quantity > selectedVariant.stock) {
                setQuantity(selectedVariant.stock || 1);
            }
            // Switch main image to variant photo if it has one
            setActiveImage(getVariantImage(selectedVariant));
            setActiveMediaType('image');
        }
    }, [selectedVariant]);

    // Handle adding to cart
    const handleAddToCart = () => {
        if (!selectedVariant) return;

        const cart = JSON.parse(localStorage.getItem('ilook_cart') || '[]');
        const existingItemIndex = cart.findIndex(item => item.variant_id === selectedVariant.id);

        if (existingItemIndex > -1) {
            // Update quantity
            const newQty = cart[existingItemIndex].quantity + quantity;
            cart[existingItemIndex].quantity = Math.min(newQty, selectedVariant.stock);
        } else {
            cart.push({
                product_id: product.id,
                variant_id: selectedVariant.id,
                product_name: product.name,
                variant_name: selectedVariant.name,
                sku: selectedVariant.sku,
                price: currentPrice,
                image: getVariantImage(selectedVariant),
                quantity: quantity,
                weight: product.weight,
                product_type: product.product_type || 'ready',
            });
        }

        localStorage.setItem('ilook_cart', JSON.stringify(cart));

        // Dispatch custom event to update count on Navbar
        window.dispatchEvent(new Event('cart-updated'));

        setAddedToCart(true);
        setTimeout(() => setAddedToCart(false), 2500);
    };

    // Handle Buy Now direct checkout
    const handleBuyNow = () => {
        if (!selectedVariant) return;

        const item = {
            product_id: product.id,
            variant_id: selectedVariant.id,
            product_name: product.name,
            variant_name: selectedVariant.name,
            sku: selectedVariant.sku,
            price: currentPrice,
            image: getVariantImage(selectedVariant),
            quantity: quantity,
            weight: product.weight,
            product_type: product.product_type || 'ready',
        };

        localStorage.setItem('ilook_cart', JSON.stringify([item]));

        // Dispatch custom event to update count on Navbar
        window.dispatchEvent(new Event('cart-updated'));

        // Redirect directly to checkout
        router.get(route('storefront.checkout'));
    };

    // Live search destination cities
    useEffect(() => {
        if (destCityQuery.length < 3) {
            setCitiesList([]);
            return;
        }

        const delayDebounceFn = setTimeout(async () => {
            setShippingSearchLoading(true);
            try {
                const res = await axios.get(`/api/shipping/search-destination?q=${encodeURIComponent(destCityQuery)}`);
                if (res.data && res.data.success) {
                    setCitiesList(res.data.destinations || []);
                } else {
                    setCitiesList([]);
                }
            } catch (err) {
                console.error(err);
                setCitiesList([]);
            } finally {
                setShippingSearchLoading(false);
            }
        }, 400);

        return () => clearTimeout(delayDebounceFn);
    }, [destCityQuery]);

    // Check Shipping Costs
    const handleCheckShipping = async () => {
        if (!selectedCityId) return;

        setCheckingShipping(true);
        setShippingCosts([]);
        try {
            const res = await axios.post('/api/shipping/cost', {
                destination_city_id: parseInt(selectedCityId),
                weight: product.weight * quantity,
                courier: selectedCourier
            });

            if (res.data && res.data.costs) {
                setShippingCosts(res.data.costs);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setCheckingShipping(false);
        }
    };

    const isFlashSale = product.is_flash_sale_active;
    const currentPrice = isFlashSale
        ? (selectedVariant?.price
            ? (product.flash_sale?.discount_type === 'percentage'
                ? Math.max(0, selectedVariant.price * (1 - (product.flash_sale?.discount_value ?? 0) / 100))
                : Math.max(0, selectedVariant.price - (product.flash_sale?.discount_value ?? 0)))
            : product.flash_sale_price)
        : (selectedVariant?.price ?? product.sale_price ?? product.base_price);

    const compareAtPrice = isFlashSale
        ? (selectedVariant?.price ?? product.base_price)
        : (product.sale_price && !selectedVariant?.price ? product.base_price : null);

    const isPurchasable = !!selectedVariant && selectedVariant.stock > 0;
    const isCartDisabled = !selectedVariant || selectedVariant.stock === 0;
    const cartLabel = isPurchasable
        ? (addedToCart ? 'Berhasil Ditambahkan' : 'Tambah ke Keranjang')
        : (selectedVariant ? 'Stok Habis' : 'Pilih Varian');

    // Every photo we can show, active (variant) image first — for the mobile swipe gallery.
    const galleryImages = React.useMemo(() => {
        const list = [];
        const push = (src) => src && !list.includes(src) && list.push(src);
        push(activeImage);
        (product.images || []).forEach(push);
        uniqueColors.forEach((c) => push(c.image));
        return list;
    }, [activeImage, product.images, uniqueColors]);

    const hasColorThumbs = uniqueColors.some(c => c.image);
    const hasThumbs = hasColorThumbs || !!product.video_url;
    const showExtraImages = product.variants && !product.variants.some(v => v.image) && product.images && product.images.length > 1;

    const ratingDistribution = React.useMemo(() => [5, 4, 3, 2, 1].map((stars) => {
        const count = product.reviews ? product.reviews.filter(r => r.rating === stars).length : 0;
        return { stars, count, percentage: totalReviews > 0 ? (count / totalReviews) * 100 : 0 };
    }), [product.reviews, totalReviews]);

    const breadcrumbs = [
        { label: 'Beranda', href: route('storefront.home') },
        { label: 'Katalog', href: route('storefront.products') },
        ...(product.category?.name
            ? [{ label: product.category.name, href: product.category.slug ? route('storefront.products', { category: product.category.slug }) : null }]
            : []),
    ];

    // Outlined chip; selected = ink fill.
    const chipClass = (isSelected, muted, extra) => cn(
        'inline-flex items-center justify-center rounded-md border text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        isSelected
            ? 'border-primary bg-primary text-primary-foreground'
            : cn('border-border bg-background text-foreground hover:border-foreground', muted && 'text-muted-foreground'),
        extra
    );

    const stockTone = (stock, isSelected) => (
        stock === 0
            ? (isSelected ? 'text-primary-foreground/70' : 'text-brand')
            : stock <= 5
                ? (isSelected ? 'text-primary-foreground/80' : 'text-amber-700')
                : (isSelected ? 'text-primary-foreground/60' : 'text-muted-foreground')
    );

    const renderSizeChip = (size, matchingVariant, onSelect) => {
        const isSelected = selectedSize?.toLowerCase() === size.toLowerCase();
        const isOutOfStock = matchingVariant.stock === 0;
        return (
            <button
                key={size}
                type="button"
                onClick={() => onSelect(size)}
                aria-pressed={isSelected}
                className={chipClass(isSelected, isOutOfStock, 'min-h-12 min-w-[4.25rem] flex-col gap-0.5 px-3 py-2')}
            >
                <span className={cn('font-medium leading-none', isOutOfStock && !isSelected && 'line-through decoration-1')}>{size}</span>
                <span className={cn('text-[10px] leading-none', stockTone(matchingVariant.stock, isSelected))}>
                    {isOutOfStock ? 'Habis' : `${matchingVariant.stock} pcs`}
                </span>
            </button>
        );
    };

    const sizeGuideLink = (
        <button
            type="button"
            onClick={() => toggleAccordion('sizeGuide')}
            className="text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
            Panduan Ukuran
        </button>
    );

    const openSystemChat = () => {
        window.dispatchEvent(new CustomEvent('open-system-chat', { detail: { product: product } }));
    };

    return (
        <StorefrontLayout>
            <Head title={`${product.name} - iLook Fashion`} />

            <Container className="pb-4 pt-4 md:pb-10 md:pt-8">
                {/* Breadcrumb */}
                <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground md:mb-8">
                    {breadcrumbs.map((b) => (
                        <React.Fragment key={b.label}>
                            {b.href ? (
                                <Link href={b.href} className="transition-colors hover:text-foreground">{b.label}</Link>
                            ) : (
                                <span>{b.label}</span>
                            )}
                            <ChevronRight className="h-3 w-3 opacity-60" />
                        </React.Fragment>
                    ))}
                    <span className="line-clamp-1 max-w-[60vw] text-foreground md:max-w-none">{product.name}</span>
                </nav>

                {/* Main Product Layout */}
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14">
                    {/* Left Column: gallery */}
                    <div className="lg:col-span-7">
                        <div className="flex gap-4">
                            {/* Desktop vertical thumbnails — one per unique color (+ video) */}
                            {hasThumbs && (
                                <div className="hidden w-[72px] shrink-0 flex-col gap-2 lg:flex">
                                    {product.video_url && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActiveMediaType('video');
                                            }}
                                            aria-label="Tonton video"
                                            className={cn(
                                                'flex aspect-[3/4] w-full flex-col items-center justify-center gap-1 rounded-sm border bg-secondary text-foreground transition-colors',
                                                activeMediaType === 'video' ? 'border-foreground' : 'border-transparent hover:border-muted-foreground/50'
                                            )}
                                        >
                                            <Play className="h-4 w-4 fill-current" />
                                            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">Video</span>
                                        </button>
                                    )}
                                    {uniqueColors.map((colorObj) => {
                                        if (!colorObj.image) return null;
                                        const isActive = selectedColor?.toLowerCase() === colorObj.name.toLowerCase() && activeMediaType === 'image';
                                        return (
                                            <button
                                                key={colorObj.name}
                                                type="button"
                                                onClick={() => {
                                                    handleColorSelect(colorObj.name);
                                                    setActiveMediaType('image');
                                                }}
                                                title={colorObj.name}
                                                aria-label={colorObj.name}
                                                className={cn(
                                                    'aspect-[3/4] w-full overflow-hidden rounded-sm border transition-[border-color,opacity]',
                                                    isActive ? 'border-foreground' : 'border-transparent opacity-75 hover:opacity-100'
                                                )}
                                            >
                                                <SmartImage src={sizedImage(colorObj.image, 160)} alt={colorObj.name} sizes="72px" />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Main media */}
                            <div className="relative -mx-4 min-w-0 flex-1 sm:-mx-6 lg:mx-0">
                                {activeMediaType === 'video' && product.video_url ? (
                                    // Player/iframe only mounts once the user opens the video.
                                    <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden bg-black lg:rounded-sm">
                                        {isYouTube(product.video_url) ? (
                                            <iframe
                                                src={getYouTubeEmbedUrl(product.video_url)}
                                                className="h-full w-full border-0"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                                title={product.name}
                                            ></iframe>
                                        ) : isTikTok(product.video_url) ? (
                                            <iframe
                                                src={getTikTokEmbedUrl(product.video_url)}
                                                className="h-full w-full border-0"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                                title={product.name}
                                            ></iframe>
                                        ) : (
                                            <video
                                                src={product.video_url}
                                                controls
                                                autoPlay
                                                playsInline
                                                className="h-full w-full object-contain"
                                            />
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <MobileGallery images={galleryImages} alt={product.name} />
                                        <div className="hidden aspect-[3/4] w-full overflow-hidden rounded-sm lg:block">
                                            <SmartImage
                                                key={activeImage}
                                                src={sizedImage(activeImage, 900)}
                                                alt={`${product.name} — ${selectedVariant?.name || ''}`}
                                                priority
                                                sizes="(min-width: 1024px) 50vw, 100vw"
                                                imgClassName="animate-in fade-in duration-300"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* Video / photo toggle */}
                                {product.video_url && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveMediaType(prev => prev === 'video' ? 'image' : 'video');
                                        }}
                                        className="absolute right-3 top-3 z-10 inline-flex items-center gap-2 rounded-full border bg-background/95 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground shadow-sm transition-colors hover:bg-background"
                                    >
                                        {activeMediaType === 'video' ? (
                                            <>
                                                <ImageIcon className="h-3.5 w-3.5" />
                                                <span>Lihat Foto</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                                                <Play className="h-3.5 w-3.5 fill-current" />
                                                <span>Tonton Video</span>
                                            </>
                                        )}
                                    </button>
                                )}

                                {selectedVariant && activeMediaType === 'image' && (
                                    <span className="pointer-events-none absolute bottom-3 left-3 max-w-[60%] truncate rounded-sm bg-background/90 px-2 py-1 text-[11px] font-medium text-foreground">
                                        {selectedVariant.name}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* If no variant images, show the remaining product photos (desktop; mobile swipes through them) */}
                        {showExtraImages && (
                            <div className={cn('mt-4 hidden grid-cols-2 gap-4 lg:grid', hasThumbs && 'lg:ml-[88px]')}>
                                {product.images.slice(1).map((imgUrl, idx) => (
                                    <div key={idx} className="aspect-[3/4] overflow-hidden rounded-sm">
                                        <SmartImage src={sizedImage(imgUrl, 700)} alt={`${product.name} - ${idx + 2}`} sizes="25vw" />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Right Column: sticky info panel */}
                    <div className="self-start lg:sticky lg:top-[calc(var(--sf-header-h)+24px)] lg:col-span-5">
                        {/* Title */}
                        <div className="space-y-3">
                            <p className={EYEBROW}>iLOOK</p>
                            <h1 className="font-display text-3xl font-medium leading-[1.1] text-foreground md:text-4xl">{product.name}</h1>

                            {totalReviews > 0 && (
                                <a href="#ulasan" className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
                                    <Stars value={Math.round(avgRating)} />
                                    <span className="tabular-nums">{avgRating} · {totalReviews} ulasan</span>
                                </a>
                            )}

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
                                <Price
                                    price={currentPrice}
                                    compareAt={compareAtPrice}
                                    highlight={isFlashSale || !!product.sale_price}
                                    size="xl"
                                />
                                {isFlashSale && (
                                    <span className="inline-flex items-center gap-1 rounded-sm bg-brand px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-foreground">
                                        <Zap className="h-3 w-3 fill-current" />
                                        Flash Sale
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                                <span className="tabular-nums">SKU: {selectedVariant?.sku || product.sku || '-'}</span>
                                {product.ginee_product_id && (
                                    <Badge variant="success" className="rounded-sm px-1.5 py-0 text-[10px] font-medium">
                                        Active stock sync
                                    </Badge>
                                )}
                            </div>
                        </div>

                        {/* Variant Selection */}
                        <div className="mt-8 space-y-7 border-t pt-7">
                            {hasColors && (
                                <fieldset className="space-y-3">
                                    <legend className="mb-3 flex w-full items-baseline gap-2">
                                        <span className={EYEBROW}>Warna</span>
                                        {selectedColor && <span className="text-sm text-foreground">{selectedColor}</span>}
                                    </legend>
                                    <div className="flex flex-wrap gap-2">
                                        {uniqueColors.map((colorObj) => {
                                            const isSelected = selectedColor?.toLowerCase() === colorObj.name.toLowerCase();
                                            const vThumb = colorObj.image || null;
                                            return (
                                                <button
                                                    key={colorObj.name}
                                                    type="button"
                                                    onClick={() => handleColorSelect(colorObj.name)}
                                                    aria-pressed={isSelected}
                                                    className={chipClass(isSelected, false, cn('min-h-11 gap-2 py-1.5 pr-3.5', vThumb ? 'pl-1.5' : 'pl-3.5'))}
                                                >
                                                    {vThumb && (
                                                        <span className="block h-8 w-6 shrink-0 overflow-hidden rounded-sm">
                                                            <SmartImage src={sizedImage(vThumb, 80)} alt="" sizes="24px" />
                                                        </span>
                                                    )}
                                                    <span className="max-w-[10rem] truncate">{colorObj.name}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </fieldset>
                            )}

                            {hasColors && hasSizes && (
                                <fieldset className="space-y-3">
                                    <legend className="mb-3 flex w-full items-center justify-between">
                                        <span className={EYEBROW}>Ukuran</span>
                                        {sizeGuideLink}
                                    </legend>

                                    {selectedColor ? (
                                        <div className="flex flex-wrap gap-2">
                                            {uniqueSizes.map((size) => {
                                                const matchingVariant = parsedVariants.find(
                                                    v => v.parsedColor && v.parsedColor.toLowerCase() === selectedColor.toLowerCase() &&
                                                         v.parsedSize && v.parsedSize.toLowerCase() === size.toLowerCase()
                                                );
                                                if (!matchingVariant) return null;
                                                return renderSizeChip(size, matchingVariant, handleSizeSelect);
                                            })}
                                        </div>
                                    ) : (
                                        <p className="rounded-md border border-dashed px-4 py-3 text-xs text-muted-foreground">
                                            Silakan pilih warna terlebih dahulu untuk melihat ukuran yang tersedia.
                                        </p>
                                    )}
                                </fieldset>
                            )}

                            {!hasColors && hasSizes && (
                                <fieldset className="space-y-3">
                                    <legend className="mb-3 flex w-full items-center justify-between">
                                        <span className={EYEBROW}>Ukuran</span>
                                        {sizeGuideLink}
                                    </legend>
                                    <div className="flex flex-wrap gap-2">
                                        {uniqueSizes.map((size) => {
                                            const matchingVariant = parsedVariants.find(
                                                v => v.parsedSize && v.parsedSize.toLowerCase() === size.toLowerCase()
                                            );
                                            if (!matchingVariant) return null;
                                            return renderSizeChip(size, matchingVariant, handleSizeOnlySelect);
                                        })}
                                    </div>
                                </fieldset>
                            )}

                            {!hasColors && !hasSizes && (
                                <fieldset className="space-y-3">
                                    <legend className="mb-3 flex w-full items-center justify-between">
                                        <span className={EYEBROW}>Variasi</span>
                                        {sizeGuideLink}
                                    </legend>
                                    <div className="grid grid-cols-2 gap-2">
                                        {product.variants.map((v) => {
                                            const isSelected = selectedVariant?.id === v.id;
                                            const vThumb = v.image || null;
                                            return (
                                                <button
                                                    key={v.id}
                                                    type="button"
                                                    onClick={() => setSelectedVariant(v)}
                                                    aria-pressed={isSelected}
                                                    className={chipClass(isSelected, v.stock === 0, cn('min-h-12 justify-start gap-2.5 py-1.5 pr-3 text-left', vThumb ? 'pl-1.5' : 'pl-3'))}
                                                >
                                                    {vThumb && (
                                                        <span className="block h-9 w-7 shrink-0 overflow-hidden rounded-sm">
                                                            <SmartImage src={sizedImage(vThumb, 80)} alt="" sizes="28px" />
                                                        </span>
                                                    )}
                                                    <span className="flex min-w-0 flex-col gap-0.5">
                                                        <span className="truncate leading-tight">{v.name}</span>
                                                        <span className={cn('text-[10px] leading-none', stockTone(v.stock, isSelected))}>
                                                            {v.stock === 0 ? 'Stok Habis' : `Stok: ${v.stock} pcs`}
                                                        </span>
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </fieldset>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="mt-8 space-y-3">
                            <div className="flex items-stretch gap-3">
                                {/* Quantity stepper */}
                                <div className="flex h-12 shrink-0 items-center rounded-md border bg-background">
                                    <button
                                        type="button"
                                        onClick={() => handleQuantityChange('dec')}
                                        aria-label="Kurangi jumlah"
                                        className="flex h-full w-10 items-center justify-center text-foreground transition-colors hover:bg-muted disabled:opacity-40"
                                        disabled={quantity <= 1}
                                    >
                                        <Minus className="h-3.5 w-3.5" />
                                    </button>
                                    <span className="w-8 text-center text-sm font-medium tabular-nums text-foreground" aria-live="polite">{quantity}</span>
                                    <button
                                        type="button"
                                        onClick={() => handleQuantityChange('inc')}
                                        aria-label="Tambah jumlah"
                                        className="flex h-full w-10 items-center justify-center text-foreground transition-colors hover:bg-muted"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                    </button>
                                </div>

                                {/* Add to cart (primary) */}
                                <Button
                                    size="lg"
                                    onClick={handleAddToCart}
                                    disabled={isCartDisabled}
                                    className="h-12 min-w-0 flex-1 gap-2 px-4 text-xs font-semibold uppercase tracking-[0.1em] sm:tracking-[0.16em]"
                                >
                                    {addedToCart && isPurchasable ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                                    <span className="truncate">{cartLabel}</span>
                                </Button>
                            </div>

                            {/* Buy now (secondary) */}
                            <Button
                                size="lg"
                                variant="outline"
                                onClick={handleBuyNow}
                                disabled={isCartDisabled}
                                className="h-12 w-full gap-2 text-xs font-semibold uppercase tracking-[0.16em]"
                            >
                                <Zap className="h-4 w-4" />
                                <span>Beli Sekarang</span>
                            </Button>

                            {/* Quiet inquiry links */}
                            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
                                <a
                                    href={`https://wa.me/${whatsappNumber}?text=Halo%20iLook%20Fashion,%20saya%20ingin%20tanya%20detail%20mengenai%20produk%20${encodeURIComponent(product.name)}%20(SKU:%20${selectedVariant?.sku || product.sku})`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 underline-offset-4 transition-colors hover:text-foreground hover:underline"
                                >
                                    <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M12.031 2c-5.513 0-9.99 4.478-9.99 9.99 0 1.761.459 3.479 1.332 5.006L2 22l5.138-1.348a9.92 9.92 0 004.89 1.28c5.513 0 9.99-4.478 9.99-9.99S17.544 2 12.031 2zm0 18.294c-1.49 0-2.95-.398-4.228-1.155l-.304-.18-3.14.823.839-3.059-.197-.314a8.232 8.232 0 01-1.261-4.428c0-4.542 3.696-8.239 8.239-8.239 4.542 0 8.239 3.696 8.239 8.239 0 4.542-3.696 8.239-8.239 8.239z"/>
                                    </svg>
                                    <span>Tanya via WhatsApp</span>
                                </a>
                                <button
                                    type="button"
                                    onClick={openSystemChat}
                                    className="inline-flex items-center gap-1.5 underline-offset-4 transition-colors hover:text-foreground hover:underline"
                                >
                                    <MessageSquare className="h-3.5 w-3.5" />
                                    <span>Tanya via Chat</span>
                                </button>
                            </div>
                        </div>

                        {/* Accordions */}
                        <div className="mt-8 border-t">
                            <AccordionRow
                                id="description"
                                title="Detail Produk"
                                open={openAccordions.description}
                                onToggle={() => toggleAccordion('description')}
                            >
                                <div
                                    className="text-sm leading-relaxed text-muted-foreground [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p:not(:last-child)]:mb-3 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-5"
                                    dangerouslySetInnerHTML={{ __html: product.description || 'Tidak ada deskripsi produk.' }}
                                />
                            </AccordionRow>

                            <AccordionRow
                                id="size-guide"
                                title="Panduan Ukuran"
                                open={openAccordions.sizeGuide}
                                onToggle={() => toggleAccordion('sizeGuide')}
                            >
                                <div className="space-y-3 text-sm text-muted-foreground">
                                    <p>Gunakan panduan ini untuk memilih ukuran yang sesuai dengan lekuk tubuh Anda.</p>
                                    <div className="overflow-x-auto rounded-md border">
                                        <Table className="text-xs">
                                            <TableHeader>
                                                <TableRow className="bg-secondary hover:bg-secondary">
                                                    <TableHead className="h-auto p-2.5 font-semibold text-foreground">Ukuran</TableHead>
                                                    <TableHead className="h-auto p-2.5 font-semibold text-foreground">Lingkar Dada (cm)</TableHead>
                                                    <TableHead className="h-auto p-2.5 font-semibold text-foreground">Lingkar Pinggang (cm)</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody className="tabular-nums">
                                                <TableRow>
                                                    <TableCell className="p-2.5 font-medium text-foreground">S</TableCell>
                                                    <TableCell className="p-2.5">90 - 94</TableCell>
                                                    <TableCell className="p-2.5">72 - 76</TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell className="p-2.5 font-medium text-foreground">M</TableCell>
                                                    <TableCell className="p-2.5">94 - 98</TableCell>
                                                    <TableCell className="p-2.5">76 - 80</TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell className="p-2.5 font-medium text-foreground">L</TableCell>
                                                    <TableCell className="p-2.5">98 - 102</TableCell>
                                                    <TableCell className="p-2.5">80 - 84</TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell className="p-2.5 font-medium text-foreground">XL</TableCell>
                                                    <TableCell className="p-2.5">102 - 106</TableCell>
                                                    <TableCell className="p-2.5">84 - 88</TableCell>
                                                </TableRow>
                                            </TableBody>
                                        </Table>
                                    </div>
                                </div>
                            </AccordionRow>

                            <AccordionRow
                                id="shipping"
                                title="Estimasi Ongkos Kirim"
                                open={openAccordions.shipping}
                                onToggle={() => toggleAccordion('shipping')}
                            >
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        {/* Destination search input */}
                                        <div className="relative space-y-1.5">
                                            <Label htmlFor="dest-city-query" className="text-xs text-muted-foreground">Cari Kota Tujuan</Label>
                                            <Input
                                                id="dest-city-query"
                                                type="text"
                                                placeholder="Ketik nama kota..."
                                                value={destCityQuery}
                                                onChange={e => {
                                                    setDestCityQuery(e.target.value);
                                                    setSelectedCityId(''); // Reset selected city ID on typing
                                                    setShippingCosts([]); // Clear previous shipping costs
                                                }}
                                                className="bg-background pr-20"
                                            />
                                            {/* Dropdown list matches */}
                                            {citiesList.length > 0 && (
                                                <div className="absolute left-0 right-0 z-30 mt-1 max-h-48 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-sm">
                                                    {citiesList.map(city => (
                                                        <button
                                                            key={city.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedCityId(city.id);
                                                                setDestCityQuery(city.label || city.name); // Komerce search returns "label"
                                                                setCitiesList([]);
                                                            }}
                                                            className="block w-full rounded-sm px-3 py-2 text-left text-xs transition-colors hover:bg-muted"
                                                        >
                                                            {city.label || city.name}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                            {shippingSearchLoading && (
                                                <span className="absolute right-3 top-[34px] text-[11px] text-muted-foreground">Mencari...</span>
                                            )}
                                        </div>

                                        {/* Courier Select */}
                                        <div className="space-y-1.5">
                                            <Label htmlFor="shipping-courier" className="text-xs text-muted-foreground">Kurir Ekspedisi</Label>
                                            <NativeSelect
                                                id="shipping-courier"
                                                value={selectedCourier}
                                                onChange={e => setSelectedCourier(e.target.value)}
                                                className="bg-background"
                                            >
                                                <option value="jne">JNE Express</option>
                                                <option value="jnt">J&T Express</option>
                                                <option value="sicepat">SiCepat</option>
                                                <option value="pos">POS Indonesia</option>
                                            </NativeSelect>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5"><Boxes className="h-3.5 w-3.5" /> Total Berat: {((product.weight * quantity) / 1000).toFixed(2)} kg</span>
                                        <span className="inline-flex items-center gap-1.5"><Info className="h-3.5 w-3.5" /> Dari: {origin.city_name}</span>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleCheckShipping}
                                        disabled={!selectedCityId || checkingShipping}
                                        className="h-11 w-full text-xs font-semibold uppercase tracking-[0.16em]"
                                    >
                                        {checkingShipping ? 'Menghitung...' : 'Cek Ongkir'}
                                    </Button>

                                    {/* Shipping Options Output */}
                                    {shippingCosts.length > 0 && (
                                        <ul className="max-h-48 divide-y overflow-y-auto rounded-md border">
                                            {shippingCosts.map((rate, idx) => (
                                                <li key={idx} className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
                                                    <div className="min-w-0">
                                                        <span className="font-semibold text-foreground">{rate.service}</span>
                                                        <span className="ml-1.5 text-[11px] text-muted-foreground">{rate.description}</span>
                                                    </div>
                                                    <div className="shrink-0 text-right">
                                                        <span className="font-semibold tabular-nums text-foreground">{formatCurrency(rate.cost[0].value)}</span>
                                                        <span className="block text-[11px] text-muted-foreground">Estimasi: {rate.cost[0].etd || '-'} hari</span>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </AccordionRow>
                        </div>
                    </div>
                </div>
            </Container>

            {/* Ulasan Pelanggan */}
            <Section deferred id="ulasan" className="scroll-mt-[calc(var(--sf-header-h)+16px)] border-t">
                <SectionHeading eyebrow="Ulasan" title="Ulasan Pelanggan" description="Ulasan dari pembeli terverifikasi" />

                {totalReviews > 0 ? (
                    <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-14">
                        {/* Summary */}
                        <div className="md:col-span-4">
                            <div className="flex items-end gap-4">
                                <span className="font-display text-6xl font-medium leading-none text-foreground tabular-nums">{avgRating}</span>
                                <div className="space-y-1.5 pb-1">
                                    <Stars value={Math.round(avgRating)} className="h-4 w-4" />
                                    <span className="block text-xs text-muted-foreground">Berdasarkan {totalReviews} ulasan</span>
                                </div>
                            </div>

                            <div className="mt-6 space-y-2">
                                {ratingDistribution.map(({ stars, count, percentage }) => (
                                    <div key={stars} className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <span className="w-14 shrink-0 tabular-nums">{stars} bintang</span>
                                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                                            <div className="h-full bg-primary" style={{ width: `${percentage}%` }} />
                                        </div>
                                        <span className="w-6 text-right tabular-nums">{count}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Reviews list */}
                        <div className="md:col-span-8">
                            <div className="divide-y">
                                {product.reviews.slice(0, 3).map((review) => (
                                    <ReviewItem key={review.id} review={review} />
                                ))}
                            </div>

                            {product.reviews.length > 3 && (
                                <div className="mt-2 border-t pt-6">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowAllReviews(true)}
                                        className="h-11 px-6 text-xs font-semibold uppercase tracking-[0.16em]"
                                    >
                                        Lihat Semua Ulasan ({product.reviews.length})
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* Modal Ulasan Pelanggan */}
                        <Dialog open={showAllReviews} onOpenChange={setShowAllReviews}>
                            <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col gap-0 overflow-hidden rounded-md p-6 sm:p-8">
                                <DialogHeader className="mb-2 border-b pb-4 pr-8 text-left">
                                    <DialogTitle className="font-display text-2xl font-medium text-foreground">Semua Ulasan</DialogTitle>
                                    <DialogDescription className="text-xs text-muted-foreground">Berdasarkan {totalReviews} ulasan terverifikasi</DialogDescription>
                                </DialogHeader>

                                <div className="min-h-0 flex-1 divide-y overflow-y-auto pr-3 pt-4">
                                    {product.reviews.map((review) => (
                                        <ReviewItem key={review.id} review={review} />
                                    ))}
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
                ) : (
                    <div className="flex flex-col items-center rounded-md border border-dashed px-4 py-12 text-center">
                        <Star className="mb-3 h-6 w-6 text-muted-foreground/50" strokeWidth={1.5} />
                        <p className="text-sm text-muted-foreground">Belum ada ulasan untuk produk ini.</p>
                    </div>
                )}
            </Section>

            {/* Related Products */}
            {related.length > 0 && (
                <Section deferred tone="muted">
                    <SectionHeading
                        eyebrow="Anda mungkin suka"
                        title="Produk Terkait"
                        action={{ href: route('storefront.products'), label: 'Lihat semua' }}
                    />
                    <div className={cn(
                        '-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-10 sm:overflow-visible sm:px-0 lg:grid-cols-4',
                        NO_SCROLLBAR
                    )}>
                        {related.map((item) => (
                            <ProductCard key={item.id} product={item} className="w-[46%] shrink-0 snap-start sm:w-auto" />
                        ))}
                    </div>
                </Section>
            )}

            {/* Mobile bottom action bar — sits above the layout's tab bar; reuses the same handler */}
            <div className="h-[72px] md:hidden" aria-hidden="true" />
            <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t bg-background md:hidden">
                {/* pr leaves room for the layout's floating chat button */}
                <div className="flex h-[72px] items-center gap-3 pl-4 pr-20">
                    <div className="min-w-0 flex-1">
                        <Price price={currentPrice} compareAt={compareAtPrice} highlight={isFlashSale || !!product.sale_price} size="md" />
                        {selectedVariant && (
                            <p className="truncate text-[11px] text-muted-foreground">{selectedVariant.name}</p>
                        )}
                    </div>
                    <Button
                        onClick={handleAddToCart}
                        disabled={isCartDisabled}
                        className="h-11 shrink-0 gap-1.5 px-4 text-[11px] font-semibold uppercase tracking-[0.14em]"
                    >
                        {addedToCart && isPurchasable ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                        <span>{isPurchasable && !addedToCart ? 'Keranjang' : cartLabel}</span>
                    </Button>
                </div>
            </div>
        </StorefrontLayout>
    );
}
