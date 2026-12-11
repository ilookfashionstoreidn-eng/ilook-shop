import React from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, Link } from '@inertiajs/react';
import {
    Check,
    Sparkles,
    ShoppingBag,
    MapPin,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Separator } from '@/Components/ui/separator';
import { formatCurrency } from '@/lib/format';
import Container from '@/Components/storefront/Container';

function Eyebrow({ icon: Icon, children }) {
    return (
        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {children}
        </h3>
    );
}

export default function OrderSuccess({ order }) {
    return (
        <StorefrontLayout>
            <Head title="Pembayaran Sukses - iLook Fashion" />

            <Container size="narrow" className="py-12 md:py-20">
                <div className="mx-auto max-w-2xl space-y-8">
                    {/* Header success */}
                    <div className="text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-foreground/80 text-foreground animate-in fade-in zoom-in-95 duration-500">
                            <Check className="h-7 w-7" strokeWidth={1.5} />
                        </div>
                        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Terima kasih</p>
                        <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-foreground md:text-5xl">Pembayaran Berhasil</h1>
                        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                            Pesanan Anda telah diterima dan langsung kami proses.
                        </p>
                    </div>

                    {/* Receipt details */}
                    <section className="rounded-sm border bg-card">
                        <div className="grid grid-cols-1 gap-4 border-b p-5 sm:grid-cols-2 sm:p-6">
                            <div>
                                <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Nomor Pesanan</p>
                                <p className="mt-1 font-mono text-sm font-medium text-foreground">{order.order_number}</p>
                            </div>
                            <div>
                                <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Metode Pembayaran</p>
                                <p className="mt-1 text-sm text-foreground">{order.payment_method}</p>
                            </div>
                        </div>

                        {/* Delivery metadata */}
                        {order.shipping && (
                            <div className="space-y-2 border-b p-5 sm:p-6">
                                <Eyebrow icon={MapPin}>Informasi Pengiriman</Eyebrow>
                                <div className="space-y-1 text-sm">
                                    <p className="text-foreground">{order.shipping.recipient_name} ({order.shipping.phone})</p>
                                    <p className="leading-relaxed text-muted-foreground">{order.shipping.address}</p>
                                    <p className="pt-1 text-muted-foreground">
                                        Kurir: <span className="font-medium uppercase text-foreground">{order.shipping.courier} {order.shipping.service}</span>
                                        {' '}(Ongkir: {formatCurrency(order.shipping.shipping_cost)})
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Items */}
                        <div className="space-y-2 p-5 sm:p-6">
                            <Eyebrow icon={ShoppingBag}>Item yang Dibeli</Eyebrow>
                            <ul className="divide-y">
                                {order.items.map((item) => (
                                    <li key={item.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                                        <div className="min-w-0">
                                            <p className="text-foreground">{item.product_name}</p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">Varian: {item.variant_name} × {item.quantity}</p>
                                        </div>
                                        <span className="shrink-0 tabular-nums text-foreground">{formatCurrency(item.total_price)}</span>
                                    </li>
                                ))}
                            </ul>

                            {/* Totals */}
                            <Separator className="!mt-3" />
                            <dl className="ml-auto max-w-xs space-y-2 pt-3 text-sm">
                                <div className="flex items-center justify-between">
                                    <dt className="text-muted-foreground">Subtotal</dt>
                                    <dd className="tabular-nums text-foreground">{formatCurrency(order.subtotal)}</dd>
                                </div>
                                <div className="flex items-center justify-between">
                                    <dt className="text-muted-foreground">Ongkir</dt>
                                    <dd className="tabular-nums text-foreground">{formatCurrency(order.shipping_cost)}</dd>
                                </div>
                                <div className="flex items-baseline justify-between border-t pt-3">
                                    <dt className="font-medium text-foreground">Total Dibayar</dt>
                                    <dd className="text-lg font-medium tabular-nums text-foreground">{formatCurrency(order.total_amount)}</dd>
                                </div>
                            </dl>
                        </div>
                    </section>

                    {/* Ginee omnichannel sync status */}
                    <section className="rounded-sm border bg-secondary/40 p-5 sm:p-6">
                        <Eyebrow icon={Sparkles}>Omnichannel Ginee Sync Report</Eyebrow>
                        {order.ginee_order_id ? (
                            <div className="mt-3 space-y-2">
                                <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                    Tersinkronisasi riil ke Ginee OMS
                                </p>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Pesanan ini telah berhasil dipush secara real-time ke akun Ginee Anda dengan Ginee Order ID:{' '}
                                    <span className="font-mono font-medium text-foreground">{order.ginee_order_id}</span>.
                                    Pengurangan stok inventaris global di Shopee/Tokopedia akan dilakukan secara otomatis oleh Ginee.
                                </p>
                            </div>
                        ) : (
                            <div className="mt-3 space-y-2">
                                <p className="flex items-center gap-2 text-sm font-medium text-brand">
                                    <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                                    Terbuat lokal (Ginee sync di-skip/mock)
                                </p>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Pesanan tercatat sukses di database lokal iLook Shop. Sinkronisasi otomatis ke Ginee dilewati karena Ginee API Key Anda berjalan pada mode sandbox tanpa toko/gudang riil yang dikaitkan.
                                </p>
                            </div>
                        )}
                    </section>

                    {/* Next steps */}
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <Button asChild size="lg" className="h-12 flex-1">
                            <Link href={route('storefront.home')}>Belanja Lagi</Link>
                        </Button>
                        <Button asChild size="lg" variant="outline" className="h-12 flex-1">
                            <a href={`https://wa.me/6281234567890`} target="_blank" rel="noopener noreferrer">
                                Hubungi CS Toko
                            </a>
                        </Button>
                    </div>
                </div>
            </Container>
        </StorefrontLayout>
    );
}
