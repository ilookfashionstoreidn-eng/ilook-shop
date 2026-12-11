import React, { useState, useEffect, useMemo, useRef } from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { Zap, Truck, RefreshCw, Store, ChevronRight, ChevronLeft, Play, ExternalLink, ArrowRight, SearchX } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { cn } from '@/lib/utils';
import { sizedImage } from '@/lib/format';
import { usePageVisible } from '@/hooks/useLowEndDevice';
import Container from '@/Components/storefront/Container';
import Section from '@/Components/storefront/Section';
import SectionHeading, { Eyebrow } from '@/Components/storefront/SectionHeading';
import ProductCard, { ProductGrid } from '@/Components/storefront/ProductCard';
import SmartImage from '@/Components/storefront/SmartImage';
import EmptyState from '@/Components/storefront/EmptyState';

const BANNER_DIR = '/images/banners/opt';
const bannerSrcSet = (name) => `${BANNER_DIR}/${name}-480.webp 480w, ${BANNER_DIR}/${name}-800.webp 800w`;

/* ------------------------------------------------------------------ */
/* Flash sale                                                          */
/* ------------------------------------------------------------------ */

/**
 * Same visibility/status rules as before:
 *  - no start & no end  → visible, "Sedang Berlangsung", no countdown block
 *  - now < start        → visible, "Dimulai dalam" → counts down to start
 *  - now <= end         → visible, "Berakhir dalam" → counts down to end
 *  - now > end          → hidden
 *  - start passed, no end → visible, "Sedang Berlangsung"
 */
function computeFlashSalePhase(flashSale) {
    if (!flashSale.start_time && !flashSale.end_time) {
        return { visible: true, isLive: true, statusText: 'Sedang Berlangsung', target: null };
    }
    const now = Date.now();
    const start = flashSale.start_time ? new Date(flashSale.start_time).getTime() : null;
    const end = flashSale.end_time ? new Date(flashSale.end_time).getTime() : null;

    if (start && now < start) return { visible: true, isLive: false, statusText: 'Dimulai dalam', target: start };
    if (end && now <= end) return { visible: true, isLive: true, statusText: 'Berakhir dalam', target: end };
    if (end && now > end) return { visible: false, isLive: false, statusText: '', target: null };
    return { visible: true, isLive: true, statusText: 'Sedang Berlangsung', target: null };
}

/** Tiny ticking clock — the only thing that re-renders every second; paused in background tabs. */
function Countdown({ target }) {
    const visible = usePageVisible();
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!visible) return;
        setNow(Date.now());
        const id = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(id);
    }, [visible, target]);

    const diffSecs = Math.max(0, Math.floor((target - now) / 1000));
    const parts = [
        [Math.floor(diffSecs / 3600), 'Jam'],
        [Math.floor((diffSecs % 3600) / 60), 'Menit'],
        [diffSecs % 60, 'Detik'],
    ];

    return (
        <div className="flex items-start gap-2" role="timer" aria-live="off">
            {parts.map(([value, label], i) => (
                <React.Fragment key={label}>
                    {i > 0 && <span className="pt-1.5 text-lg text-muted-foreground">:</span>}
                    <div className="flex min-w-[48px] flex-col items-center border bg-background px-2 py-1.5">
                        <span className="font-display text-2xl font-medium tabular-nums leading-none text-foreground">
                            {String(value).padStart(2, '0')}
                        </span>
                        <span className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{label}</span>
                    </div>
                </React.Fragment>
            ))}
        </div>
    );
}

function FlashSaleBanner({ flashSale }) {
    const [phase, setPhase] = useState(() => computeFlashSalePhase(flashSale));
    const [recheck, setRecheck] = useState(0);
    const carouselRef = useRef(null);

    // Re-evaluate the phase only at its boundaries (start/end) instead of every second.
    useEffect(() => {
        const current = computeFlashSalePhase(flashSale);
        setPhase(current);
        if (!current.target) return;
        const delay = Math.min(Math.max(0, current.target - Date.now()) + 250, 2147483000);
        const id = setTimeout(() => setRecheck((n) => n + 1), delay);
        return () => clearTimeout(id);
    }, [flashSale, recheck]);

    // Flash-sale items carry their own discount fields; adapt them to ProductCard's shape.
    const items = useMemo(
        () =>
            (flashSale.products || []).map((item) => ({
                ...item,
                is_flash_sale_active: true,
                flash_sale: { discount_type: item.discount_type, discount_value: item.discount_value },
            })),
        [flashSale.products],
    );

    const scroll = (direction) => {
        if (carouselRef.current) {
            const { scrollLeft, clientWidth } = carouselRef.current;
            const scrollTo = direction === 'left' ? scrollLeft - clientWidth * 0.8 : scrollLeft + clientWidth * 0.8;
            carouselRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
        }
    };

    if (!phase.visible || flashSale.products.length === 0) return null;

    const hasSchedule = flashSale.start_time || flashSale.end_time;

    return (
        <Section tone="muted" deferred aria-labelledby="flash-sale-title">
            <div className="mb-8 flex flex-col gap-6 md:mb-10 md:flex-row md:items-end md:justify-between">
                <div>
                    <Eyebrow tone="brand" className="inline-flex items-center gap-1.5">
                        <Zap className="h-3.5 w-3.5 fill-current" />
                        {phase.isLive ? 'Penawaran terbatas' : 'Segera hadir'}
                    </Eyebrow>
                    <h2 id="flash-sale-title" className="font-display text-3xl font-medium leading-[1.1] text-foreground sm:text-4xl md:text-[2.75rem]">
                        Flash Sale
                    </h2>
                </div>

                {hasSchedule && (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                            {phase.statusText}
                        </span>
                        {phase.target && <Countdown target={phase.target} />}
                    </div>
                )}
            </div>

            <div className="relative">
                <div className="absolute -top-14 right-0 hidden gap-2 md:flex">
                    <Button variant="outline" size="icon" onClick={() => scroll('left')} aria-label="Sebelumnya" className="h-9 w-9 bg-background">
                        <ChevronLeft />
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => scroll('right')} aria-label="Berikutnya" className="h-9 w-9 bg-background">
                        <ChevronRight />
                    </Button>
                </div>

                <div
                    ref={carouselRef}
                    className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:gap-5 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
                >
                    {items.map((item) => (
                        <ProductCard
                            key={item.id}
                            product={item}
                            className="w-[44vw] shrink-0 snap-start sm:w-[220px] lg:w-[calc((100%-3*1.25rem)/4)]"
                        />
                    ))}
                </div>
            </div>
        </Section>
    );
}

/* ------------------------------------------------------------------ */
/* Livestream                                                          */
/* ------------------------------------------------------------------ */

function getStreamFlags(url) {
    const u = (url || '').toLowerCase();
    const isTikTokLive = u.includes('tiktok.com') && u.includes('/live');
    const isYoutubeLive = u.includes('youtube.com') || u.includes('youtu.be');
    const isTwitchLive = u.includes('twitch.tv');
    const isAnyLive = isTikTokLive || (isYoutubeLive && u.includes('live')) || isTwitchLive;
    return { isTikTokLive, isAnyLive };
}

// Parse username/handle from the stream URL
function getHandle(url) {
    if (url.includes('tiktok.com')) {
        const matches = url.match(/tiktok\.com\/@([a-zA-Z0-9_\.]+)/i);
        return matches ? `@${matches[1]}` : '@ilookstore';
    }
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
        return 'YouTube Live';
    }
    if (url.includes('twitch.tv')) {
        const matches = url.match(/twitch\.tv\/([a-zA-Z0-9_]+)/i);
        return matches ? `Twitch: ${matches[1]}` : 'Twitch Live';
    }
    return 'iLOOK Channel';
}

function LiveDot({ className }) {
    return <span className={cn('inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-500', className)} />;
}

function ActiveLivestreamSection({ streams }) {
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [playerLoaded, setPlayerLoaded] = useState(false);

    // Switching channel goes back to the poster (no iframe until clicked again).
    useEffect(() => setPlayerLoaded(false), [selectedIdx]);

    if (!streams || streams.length === 0) return null;

    const stream = streams[selectedIdx] || streams[0];
    const { isTikTokLive, isAnyLive } = getStreamFlags(stream.tiktok_url);
    const handle = getHandle(stream.tiktok_url);

    return (
        <Section tone="ink" deferred aria-labelledby="livestream-title">
            <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16">
                {/* Details */}
                <div className="order-2 flex flex-col gap-6 md:order-1">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em]">
                        {isAnyLive ? (
                            <span className="inline-flex items-center gap-2 rounded-sm border border-primary-foreground/25 px-2.5 py-1 text-primary-foreground">
                                <LiveDot />
                                Live streaming
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-2 rounded-sm border border-primary-foreground/25 px-2.5 py-1 text-primary-foreground">
                                <Play className="h-3 w-3 fill-current" />
                                Video terbaru
                            </span>
                        )}
                        <span className="text-primary-foreground/60">iLOOK TikTok Channel</span>
                    </div>

                    <h2 id="livestream-title" className="line-clamp-2 font-display text-3xl font-medium leading-[1.1] sm:text-4xl md:text-5xl">
                        {stream.title}
                    </h2>

                    <p className="max-w-lg text-sm leading-relaxed text-primary-foreground/70">
                        Tonton keseruan review koleksi fashion eksklusif kami secara langsung di TikTok! Dapatkan penawaran flash sale, diskon khusus, dan hadiah kejutan menarik selama acara berlangsung.
                    </p>

                    {/* Channel selector (if more than 1 active stream) */}
                    {streams.length > 1 && (
                        <div className="space-y-3">
                            <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-primary-foreground/60">
                                Pilih saluran aktif
                            </span>
                            <div className="flex max-w-lg flex-wrap gap-2">
                                {streams.map((item, idx) => {
                                    const itemLive = getStreamFlags(item.tiktok_url).isAnyLive;
                                    const isSelected = idx === selectedIdx;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setSelectedIdx(idx)}
                                            aria-pressed={isSelected}
                                            className={cn(
                                                'inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-xs font-medium transition-colors',
                                                isSelected
                                                    ? 'border-primary-foreground bg-primary-foreground text-primary'
                                                    : 'border-primary-foreground/20 text-primary-foreground/80 hover:border-primary-foreground/50 hover:text-primary-foreground',
                                            )}
                                        >
                                            <span className={cn('h-1.5 w-1.5 rounded-full', itemLive ? 'bg-red-500' : 'bg-primary-foreground/50')} />
                                            <span className="max-w-[140px] truncate">{item.title}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap gap-3 pt-2">
                        <Button asChild size="lg" className="h-12 bg-primary-foreground text-primary hover:bg-primary-foreground/90">
                            <a href={stream.tiktok_url} target="_blank" rel="noopener noreferrer">
                                Tonton di TikTok
                                <ExternalLink />
                            </a>
                        </Button>
                        <Button
                            asChild
                            size="lg"
                            variant="outline"
                            className="h-12 border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                        >
                            <a href="#catalog">Lihat katalog produk</a>
                        </Button>
                    </div>
                </div>

                {/* Player — poster first, iframe only after click */}
                <div className="order-1 flex justify-center md:order-2">
                    <div className="relative aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-sm border border-primary-foreground/15 bg-black">
                        {isTikTokLive ? (
                            <a
                                href={stream.tiktok_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group absolute inset-0 flex flex-col justify-between p-5 text-white"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 font-display text-sm uppercase">
                                            {stream.title ? stream.title[0] : 'i'}
                                        </span>
                                        <span className="flex flex-col leading-tight">
                                            <span className="text-xs font-medium">iLOOK Store</span>
                                            <span className="text-[11px] text-white/60">{handle}</span>
                                        </span>
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 rounded-sm bg-red-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]">
                                        <LiveDot className="bg-white" />
                                        Live
                                    </span>
                                </div>

                                <div className="flex flex-col items-center gap-4 text-center">
                                    <span className="flex h-20 w-20 items-center justify-center rounded-full border border-white/30 font-display text-3xl italic">
                                        iL
                                    </span>
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">Sedang berlangsung</span>
                                    <span className="max-w-[200px] text-xs leading-relaxed text-white/60">
                                        Gabung sekarang untuk melihat koleksi terbaru kami
                                    </span>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <span className="flex h-11 items-center justify-center gap-2 rounded-md bg-white text-xs font-semibold uppercase tracking-[0.14em] text-black transition-colors group-hover:bg-white/90">
                                        Tonton live di TikTok
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </span>
                                    <span className="text-center text-[10px] uppercase tracking-[0.14em] text-white/50">Membuka aplikasi TikTok Anda</span>
                                </div>
                            </a>
                        ) : playerLoaded ? (
                            <iframe
                                src={stream.embed_url}
                                title={stream.title}
                                className="absolute inset-0 h-full w-full border-none bg-black"
                                allowFullScreen
                                scrolling="no"
                                allow="encrypted-media; autoplay"
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={() => setPlayerLoaded(true)}
                                className="group absolute inset-0 flex flex-col items-center justify-center gap-4 text-white"
                                aria-label={`Putar video: ${stream.title}`}
                            >
                                {isAnyLive && (
                                    <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-sm bg-red-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]">
                                        <LiveDot className="bg-white" />
                                        Live
                                    </span>
                                )}
                                <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/40 transition-colors group-hover:bg-white group-hover:text-black">
                                    <Play className="ml-0.5 h-6 w-6 fill-current" />
                                </span>
                                <span className="px-6 text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">
                                    Ketuk untuk memutar
                                </span>
                                <span className="text-[11px] text-white/50">{handle}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </Section>
    );
}

/* ------------------------------------------------------------------ */
/* Category tiles                                                      */
/* ------------------------------------------------------------------ */

const CATEGORY_TILES = [
    { image: 'women-1', tagline: 'Elegance', title: "Women's Collection", slug: 'pakaian-wanita' },
    { image: 'kids-1', tagline: 'Playful & cozy', title: "Kids' Collection", slug: 'pakaian-anak' },
    { image: 'family-1', tagline: 'Matching moments', title: 'Family Set', slug: 'family-set' },
];

function CategoryTile({ image, tagline, title, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="group relative block w-[78vw] shrink-0 snap-start text-left sm:w-[46vw] md:w-auto"
        >
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-muted">
                <SmartImage
                    src={`${BANNER_DIR}/${image}-800.webp`}
                    srcSet={bannerSrcSet(image)}
                    sizes="(min-width: 768px) 33vw, 78vw"
                    alt={title}
                    imgClassName="transition-transform duration-700 ease-out md:group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">{tagline}</p>
                    <h3 className="mt-1 font-display text-2xl font-medium leading-tight sm:text-3xl">{title}</h3>
                    <span className="mt-3 inline-flex items-center gap-1.5 border-b border-white/50 pb-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors group-hover:border-white">
                        Jelajahi
                        <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                </div>
            </div>
        </button>
    );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const POPULAR_IMAGES = [
    'https://images.unsplash.com/photo-1551803091-e20673f15770?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=800&auto=format&fit=crop&q=80',
].map((src) => sizedImage(src, 500));

const FALLBACK_POPULAR = [
    { name: 'BLOUSE', slug: 'blouse' },
    { name: 'KNITWEAR', slug: 'knitwear' },
    { name: 'PANTS', slug: 'pakaian-pria' },
    { name: 'DRESS', slug: 'dress' },
];

const SERVICES = [
    { icon: Truck, title: 'Free Shipping', text: 'Gratis ongkir hingga IDR 10.000 tanpa minimum transaksi' },
    { icon: RefreshCw, title: 'Easy Returns', text: 'Gratis pengembalian barang maksimal 7 hari setelah diterima' },
    { icon: Store, title: 'Click & Collect', text: 'Belanja online, ambil di store pilihan tanpa minimum transaksi' },
];

const HERO = {
    link: '#catalog',
    src: `${BANNER_DIR}/hero-koleksi-musim-baru-1280.webp`,
    srcSet: `${BANNER_DIR}/hero-koleksi-musim-baru-640.webp 640w, ${BANNER_DIR}/hero-koleksi-musim-baru-1280.webp 1280w`,
};

export default function Home({ products, categories, filters, activeLivestreams = [], highlightProducts = [], tiktokProfileUrl = null }) {
    const { flashSale } = usePage().props;

    // Hero TikTok CTA: prefer the newest active TikTok Live entry (links straight
    // to the live room); fall back to the general profile link from Pengaturan
    // Toko when nothing is live right now. Hidden entirely if neither is configured.
    const liveTikTokStream = activeLivestreams.find((s) => /tiktok\.com\/@[a-zA-Z0-9_.]+\/live/i.test(s.tiktok_url || ''));
    const tiktokCta = liveTikTokStream
        ? { label: 'Live di TikTok', href: liveTikTokStream.tiktok_url, isLive: true }
        : tiktokProfileUrl
            ? { label: 'Follow TikTok kami', href: tiktokProfileUrl, isLive: false }
            : null;

    const handleCategoryClick = (categorySlug) => {
        const query = { ...filters };
        if (categorySlug) query.category = categorySlug;
        else delete query.category;
        router.get(route('storefront.home'), query, { preserveState: true });
    };

    const bentoCategories = useMemo(() => (categories.length > 0 ? categories.slice(0, 4) : FALLBACK_POPULAR), [categories]);

    const isFiltered = Boolean(filters.category || filters.search);
    const showCatalog = isFiltered || highlightProducts.length > 0;
    const activeCategoryName = filters.category
        ? categories.find((c) => c.slug === filters.category)?.name || filters.category
        : null;

    return (
        <StorefrontLayout>
            <Head title="iLook Fashion | High-End Modern Wear" />

            {/* Hero — single static banner; the image has its own baked-in
                headline/CTA, so nothing is overlaid except the small TikTok button.
                Uses the image's own aspect ratio so it never crops the design. */}
            <section className="relative w-full select-none">
                <a href={HERO.link} className="block aspect-[1672/941] w-full overflow-hidden bg-muted" aria-label="Koleksi Musim Baru — lihat katalog">
                    <SmartImage src={HERO.src} srcSet={HERO.srcSet} sizes="100vw" alt="Koleksi Musim Baru" priority width={1672} height={941} />
                </a>
                {tiktokCta && (
                    <a
                        href={tiktokCta.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-3 right-3 z-10 inline-flex h-8 items-center gap-2 rounded-md bg-background/95 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-foreground shadow-sm transition-colors hover:bg-background sm:bottom-6 sm:right-6 sm:h-10 sm:px-4 sm:text-[11px]"
                    >
                        {tiktokCta.isLive && <LiveDot />}
                        {tiktokCta.label}
                        <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                )}
            </section>

            {/* Active TikTok Livestream / Video */}
            {activeLivestreams && activeLivestreams.length > 0 && <ActiveLivestreamSection streams={activeLivestreams} />}

            {/* Category tiles — static, one image each */}
            <section className="pb-4 pt-10 md:pt-14">
                <Container>
                    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0">
                        {CATEGORY_TILES.map((tile) => (
                            <CategoryTile key={tile.slug} {...tile} onClick={() => handleCategoryClick(tile.slug)} />
                        ))}
                    </div>
                </Container>
            </section>

            {/* Dynamic Flash Sale */}
            {flashSale && flashSale.is_active && flashSale.products && flashSale.products.length > 0 && (
                <FlashSaleBanner flashSale={flashSale} />
            )}

            {/* Always-present scroll target for the hero / "Lihat katalog produk"
                links — the section below is conditional and can't provide it. */}
            <div id="catalog" className="scroll-mt-[var(--sf-header-h)]" />

            {/* New Arrivals (admin-pinned) or filtered results. Hidden entirely
                when nothing's pinned and there's no active filter/search. */}
            {showCatalog && (
                <Section deferred>
                    <SectionHeading
                        eyebrow={activeCategoryName || 'Curated collection'}
                        title={filters.search ? `"${filters.search}"` : filters.category ? 'Produk' : 'New Arrivals'}
                        action={{
                            href: route('storefront.products', filters.category ? { category: filters.category } : {}),
                            label: 'Lihat semua produk',
                        }}
                    />

                    {!isFiltered ? (
                        <ProductGrid>
                            {highlightProducts.map(({ label, product }) => (
                                <ProductCard key={product.id} product={product} label={label} imageFit="contain" />
                            ))}
                        </ProductGrid>
                    ) : products.length === 0 ? (
                        <EmptyState
                            icon={SearchX}
                            title="Tidak ada produk"
                            description="Kami tidak menemukan produk yang sesuai dengan kriteria Anda."
                        >
                            <Button size="lg" onClick={() => router.get(route('storefront.home'))}>
                                Reset pencarian
                            </Button>
                        </EmptyState>
                    ) : (
                        <ProductGrid>
                            {products.map((product) => (
                                <ProductCard key={product.id} product={product} imageFit="contain" />
                            ))}
                        </ProductGrid>
                    )}
                </Section>
            )}

            {/* Kategori Populer */}
            <Section deferred className={cn(showCatalog && 'pt-0 md:pt-0')}>
                <SectionHeading eyebrow="Belanja per kategori" title="Kategori Populer" />
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
                    {bentoCategories.map((cat, idx) => (
                        <button
                            key={cat?.slug || idx}
                            type="button"
                            onClick={() => handleCategoryClick(cat?.slug)}
                            className="group text-left"
                        >
                            <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-muted">
                                <SmartImage
                                    src={POPULAR_IMAGES[idx]}
                                    alt={cat?.name}
                                    sizes="(min-width: 768px) 25vw, 50vw"
                                    imgClassName="transition-transform duration-700 ease-out md:group-hover:scale-[1.03]"
                                />
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-2">
                                <h3 className="font-display text-lg font-medium capitalize leading-tight text-foreground md:text-xl">
                                    {(cat?.name || '').toLowerCase()}
                                </h3>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform md:group-hover:translate-x-0.5" />
                            </div>
                        </button>
                    ))}
                </div>
            </Section>

            {/* Service highlights — slim 3-up row */}
            <Section tone="muted" deferred className="border-t py-8 md:py-12">
                <ul className="grid grid-cols-3 gap-3 md:gap-10">
                    {SERVICES.map(({ icon: Icon, title, text }) => (
                        <li key={title} className="flex flex-col items-center gap-2 text-center md:flex-row md:items-start md:gap-4 md:text-left">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-background">
                                <Icon className="h-4 w-4 text-foreground" strokeWidth={1.5} />
                            </span>
                            <div>
                                <h4 className="text-xs font-semibold text-foreground sm:text-sm">{title}</h4>
                                <p className="mt-1 hidden text-xs leading-relaxed text-muted-foreground sm:block">{text}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </Section>
        </StorefrontLayout>
    );
}
