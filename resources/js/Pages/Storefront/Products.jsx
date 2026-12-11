import React, { useState, useEffect, useMemo } from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, router } from '@inertiajs/react';
import { SearchX } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { cn } from '@/lib/utils';
import Container from '@/Components/storefront/Container';
import PageHeader from '@/Components/storefront/PageHeader';
import EmptyState from '@/Components/storefront/EmptyState';
import ProductCard, { ProductGrid, ProductCardSkeleton } from '@/Components/storefront/ProductCard';

export default function Products({ products, categories, filters }) {
    // Lazy-load ("Muat Lebih Banyak") state: 50 products per batch. We keep
    // our own accumulated list instead of rendering products.data directly
    // so clicking "load more" can append rather than replace. Switching
    // filters/category is a real Inertia navigation that gives us a fresh
    // page-1 result, so that's what resets the accumulated list below.
    const [allProducts, setAllProducts] = useState(products.data);
    const [nextPageUrl, setNextPageUrl] = useState(products.next_page_url);
    const [loadingMore, setLoadingMore] = useState(false);

    useEffect(() => {
        setAllProducts(products.data);
        setNextPageUrl(products.next_page_url);
    }, [filters.category, filters.search, filters.promo]);

    const handleLoadMore = () => {
        if (!nextPageUrl || loadingMore) return;
        setLoadingMore(true);
        router.get(nextPageUrl, {}, {
            preserveState: true,
            preserveScroll: true,
            only: ['products'],
            onSuccess: (page) => {
                const newProducts = page.props.products;
                setAllProducts(prev => [...prev, ...newProducts.data]);
                setNextPageUrl(newProducts.next_page_url);
            },
            onFinish: () => setLoadingMore(false),
        });
    };

    const activeCategory = filters.category
        ? categories.find(c => c.slug === filters.category)
        : null;
    const activeCategoryName = activeCategory?.name || filters.category || null;

    // Subcategory pills for the current "family": if browsing a parent
    // category, show its children; if browsing a child, show its siblings
    // (plus a way back to the parent) so switching stays within context.
    const { subCategories, parentCategory } = useMemo(() => {
        if (!activeCategory) return { subCategories: [], parentCategory: null };
        if (!activeCategory.parent_id) {
            return { subCategories: categories.filter(c => c.parent_id === activeCategory.id), parentCategory: null };
        }
        return {
            parentCategory: categories.find(c => c.id === activeCategory.parent_id),
            subCategories: categories.filter(c => c.parent_id === activeCategory.parent_id),
        };
    }, [categories, activeCategory]);

    const goToCategory = (slug) => {
        router.get(route('storefront.products'), slug ? { category: slug } : {}, { preserveScroll: true });
    };

    const pillClass = (active) => cn(
        'inline-flex h-9 shrink-0 snap-start items-center whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors',
        active
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground'
    );

    const title = filters.search ? `“${filters.search}”` : filters.promo ? 'Promo' : (activeCategoryName || 'Semua Produk');
    const eyebrow = filters.search ? 'Hasil pencarian' : filters.promo ? 'Penawaran spesial' : (activeCategoryName ? 'Kategori' : 'Katalog lengkap');

    const breadcrumbs = [{ label: 'Beranda', href: route('storefront.home') }];
    if (filters.promo) {
        breadcrumbs.push({ label: 'Promo' });
    } else if (activeCategory) {
        breadcrumbs.push({ label: 'Produk', href: route('storefront.products') });
        if (parentCategory) breadcrumbs.push({ label: parentCategory.name, href: route('storefront.products', { category: parentCategory.slug }) });
        breadcrumbs.push({ label: activeCategory.name });
    } else {
        breadcrumbs.push({ label: filters.search ? 'Pencarian' : 'Semua Produk' });
    }

    return (
        <StorefrontLayout>
            <Head title={filters.promo ? 'Promo - iLook Fashion' : (activeCategoryName ? `${activeCategoryName} - iLook Fashion` : 'Semua Produk - iLook Fashion')} />

            <PageHeader
                breadcrumbs={breadcrumbs}
                eyebrow={<span className={cn(filters.promo && 'text-brand')}>{eyebrow}</span>}
                title={title}
                description={`Menampilkan ${allProducts.length} dari ${products.total} produk`}
            />

            {subCategories.length > 0 && (
                // Pinned right below the layout's sticky header so the filter
                // pills stay reachable while scrolling a long product list.
                // overflow-x-auto contains the horizontal scroll to this row.
                <div className="sticky top-[var(--sf-header-h)] z-20 border-b bg-background">
                    <Container>
                        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory flex-nowrap items-center gap-2 overflow-x-auto px-4 py-3 sm:mx-0 sm:px-0">
                            {parentCategory && (
                                <button
                                    type="button"
                                    onClick={() => goToCategory(parentCategory.slug)}
                                    className={pillClass(activeCategory?.id === parentCategory.id)}
                                >
                                    Semua {parentCategory.name}
                                </button>
                            )}
                            {subCategories.map(sub => (
                                <button
                                    type="button"
                                    key={sub.id}
                                    onClick={() => goToCategory(sub.slug)}
                                    className={pillClass(activeCategory?.id === sub.id)}
                                >
                                    {sub.name}
                                </button>
                            ))}
                        </div>
                    </Container>
                </div>
            )}

            <Container className="py-10 md:py-14">
                {allProducts.length === 0 ? (
                    <EmptyState
                        icon={SearchX}
                        title="Tidak ada produk"
                        description="Kami tidak menemukan produk yang sesuai dengan kriteria Anda."
                    >
                        <Button
                            size="lg"
                            onClick={() => router.get(filters.promo ? route('storefront.promo') : route('storefront.products'))}
                        >
                            Reset pencarian
                        </Button>
                    </EmptyState>
                ) : (
                    <ProductGrid>
                        {allProducts.map((product, i) => (
                            <ProductCard key={product.id} product={product} priority={i < 4} imageFit="contain" />
                        ))}
                        {loadingMore && Array.from({ length: 4 }).map((_, i) => (
                            <ProductCardSkeleton key={`sk-${i}`} />
                        ))}
                    </ProductGrid>
                )}

                {/* Lazy load trigger — shows only once the current batch has rendered */}
                {nextPageUrl && (
                    <div className="mt-14 flex justify-center">
                        <Button
                            variant="outline"
                            size="lg"
                            onClick={handleLoadMore}
                            disabled={loadingMore}
                            className="min-w-[220px] disabled:cursor-wait"
                        >
                            {loadingMore ? 'Memuat…' : 'Muat lebih banyak'}
                        </Button>
                    </div>
                )}
            </Container>
        </StorefrontLayout>
    );
}
