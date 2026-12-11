import React, { useState, useEffect } from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, Link } from '@inertiajs/react';
import {
    Trash2,
    Plus,
    Minus,
    ShoppingBag,
    ArrowRight,
    ChevronLeft
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Separator } from '@/Components/ui/separator';
import { formatCurrency, sizedImage } from '@/lib/format';
import Container from '@/Components/storefront/Container';
import PageHeader from '@/Components/storefront/PageHeader';
import EmptyState from '@/Components/storefront/EmptyState';
import SmartImage from '@/Components/storefront/SmartImage';

export default function Cart() {
    const [cartItems, setCartItems] = useState([]);

    // Load cart on mount
    useEffect(() => {
        const cart = JSON.parse(localStorage.getItem('ilook_cart') || '[]');
        setCartItems(cart);
    }, []);

    const updateCartInStorage = (updatedCart) => {
        localStorage.setItem('ilook_cart', JSON.stringify(updatedCart));
        setCartItems(updatedCart);
        // Trigger navbar update
        window.dispatchEvent(new Event('cart-updated'));
    };

    const handleQtyChange = (variantId, action) => {
        const updated = cartItems.map(item => {
            if (item.variant_id === variantId) {
                let newQty = action === 'inc' ? item.quantity + 1 : item.quantity - 1;
                // Stock limit will be verified on the server checkout, local bounds are just min 1
                return { ...item, quantity: Math.max(1, newQty) };
            }
            return item;
        });
        updateCartInStorage(updated);
    };

    const handleRemoveItem = (variantId) => {
        const filtered = cartItems.filter(item => item.variant_id !== variantId);
        updateCartInStorage(filtered);
    };

    const totalWeight = cartItems.reduce((acc, item) => acc + (item.weight * item.quantity), 0);
    const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const totalQty = cartItems.reduce((acc, i) => acc + i.quantity, 0);

    return (
        <StorefrontLayout>
            <Head title="Keranjang Belanja - iLook Fashion" />

            <PageHeader
                breadcrumbs={[{ label: 'Beranda', href: route('storefront.home') }, { label: 'Keranjang' }]}
                title="Keranjang Belanja"
                description={cartItems.length > 0 ? `${totalQty} item di keranjang Anda` : undefined}
                actions={
                    <Link
                        href={route('storefront.home')}
                        className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Lanjut belanja
                    </Link>
                }
            />

            <Container className="py-10 md:py-14">
                {cartItems.length === 0 ? (
                    <EmptyState
                        icon={ShoppingBag}
                        title="Keranjang Anda kosong"
                        description="Anda belum menambahkan produk apa pun ke keranjang belanja."
                    >
                        <Button asChild size="lg">
                            <Link href={route('storefront.home')}>Mulai Belanja</Link>
                        </Button>
                    </EmptyState>
                ) : (
                    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
                        {/* Cart items list */}
                        <ul className="divide-y border-y lg:col-span-8">
                            {cartItems.map((item) => (
                                <li key={item.variant_id} className="flex gap-4 py-5 sm:gap-6">
                                    {/* Thumb */}
                                    <div className="aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-sm bg-muted sm:w-24">
                                        <SmartImage src={sizedImage(item.image, 240)} alt={item.product_name} sizes="96px" />
                                    </div>

                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h3 className="line-clamp-2 text-sm leading-snug text-foreground">{item.product_name}</h3>
                                                <p className="mt-1 text-xs text-muted-foreground">Varian: {item.variant_name}</p>
                                                <p className="mt-1.5 text-sm text-foreground">{formatCurrency(item.price)}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveItem(item.variant_id)}
                                                className="-mr-2 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-brand"
                                                title="Hapus Item"
                                                aria-label="Hapus Item"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>

                                        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                                            {/* Qty stepper */}
                                            <div className="inline-flex items-center rounded-md border bg-background">
                                                <button
                                                    type="button"
                                                    onClick={() => handleQtyChange(item.variant_id, 'dec')}
                                                    className="inline-flex h-9 w-9 items-center justify-center text-foreground transition-colors hover:bg-muted disabled:opacity-40"
                                                    disabled={item.quantity <= 1}
                                                    aria-label="Kurangi jumlah"
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                </button>
                                                <span className="w-9 text-center text-sm tabular-nums text-foreground">{item.quantity}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleQtyChange(item.variant_id, 'inc')}
                                                    className="inline-flex h-9 w-9 items-center justify-center text-foreground transition-colors hover:bg-muted"
                                                    aria-label="Tambah jumlah"
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                </button>
                                            </div>

                                            {/* Item total */}
                                            <span className="text-sm font-medium tabular-nums text-foreground">
                                                {formatCurrency(item.price * item.quantity)}
                                            </span>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        {/* Order summary */}
                        <aside className="rounded-sm border bg-card p-6 lg:sticky lg:top-[calc(var(--sf-header-h)+24px)] lg:col-span-4">
                            <h2 className="font-display text-2xl font-medium text-foreground">Ringkasan Belanja</h2>

                            <dl className="mt-5 space-y-3 text-sm">
                                <div className="flex items-center justify-between">
                                    <dt className="text-muted-foreground">Total item</dt>
                                    <dd className="text-foreground">{totalQty} pcs</dd>
                                </div>
                                <div className="flex items-center justify-between">
                                    <dt className="text-muted-foreground">Total berat</dt>
                                    <dd className="text-foreground">{(totalWeight / 1000).toFixed(2)} kg</dd>
                                </div>
                            </dl>

                            <Separator className="my-5" />

                            <div className="flex items-baseline justify-between">
                                <span className="text-sm text-foreground">Subtotal</span>
                                <span className="text-xl font-medium tabular-nums text-foreground">{formatCurrency(subtotal)}</span>
                            </div>

                            <Button asChild size="lg" className="mt-6 h-12 w-full">
                                <Link href={route('storefront.checkout')}>
                                    <span>Lanjut ke Pembayaran</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </Button>
                        </aside>
                    </div>
                )}
            </Container>
        </StorefrontLayout>
    );
}
