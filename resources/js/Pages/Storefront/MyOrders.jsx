import React from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, Link } from '@inertiajs/react';
import {
    Package,
    ChevronRight,
    Clock,
    CheckCircle2,
    XCircle,
    Truck,
    RefreshCw,
} from 'lucide-react';
import { Badge } from '@/Components/ui/badge';
import { Button, buttonVariants } from '@/Components/ui/button';
import { cn } from '@/lib/utils';
import { formatCurrency, sizedImage } from '@/lib/format';
import Container from '@/Components/storefront/Container';
import PageHeader from '@/Components/storefront/PageHeader';
import EmptyState from '@/Components/storefront/EmptyState';
import SmartImage from '@/Components/storefront/SmartImage';

const STATUS_MAP = {
    pending_payment: { label: 'Menunggu Bayar', variant: 'warning', icon: Clock },
    paid:            { label: 'Lunas — Menunggu Proses', variant: 'info', icon: CheckCircle2 },
    processing:      { label: 'Sedang Diproses', variant: 'purple', icon: RefreshCw },
    shipped:         { label: 'Dalam Pengiriman', variant: 'indigo', icon: Truck },
    delivered:       { label: 'Terkirim', variant: 'success', icon: CheckCircle2 },
    completed:       { label: 'Selesai', variant: 'success', icon: CheckCircle2 },
    cancelled:       { label: 'Dibatalkan', variant: 'danger', icon: XCircle },
};

const PAYMENT_MAP = {
    paid:   { label: 'Lunas', variant: 'success' },
    unpaid: { label: 'Belum Bayar', variant: 'warning' },
    failed: { label: 'Gagal', variant: 'danger' },
};

const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

function StatusBadge({ status }) {
    const badge = STATUS_MAP[status] || { label: status, variant: 'muted', icon: Package };
    const Icon = badge.icon;
    return (
        <Badge variant={badge.variant} className="rounded-sm px-2 py-0.5 text-[11px] font-medium">
            <Icon />
            {badge.label}
        </Badge>
    );
}

function PaymentBadge({ paymentStatus }) {
    const badge = PAYMENT_MAP[paymentStatus] || { label: paymentStatus, variant: 'muted' };
    return (
        <Badge variant={badge.variant} className="rounded-sm px-2 py-0.5 text-[11px] font-medium">
            {badge.label}
        </Badge>
    );
}

export default function MyOrders({ orders }) {
    return (
        <StorefrontLayout>
            <Head title="Pesanan Saya — iLook Fashion" />

            <PageHeader
                breadcrumbs={[{ label: 'Beranda', href: route('storefront.home') }, { label: 'Pesanan Saya' }]}
                title="Pesanan Saya"
                description="Riwayat dan status seluruh pesanan Anda."
            />

            <Container size="narrow" className="py-10 md:py-14">
                {orders.data.length === 0 ? (
                    <EmptyState icon={Package} title="Belum ada pesanan">
                        <Button asChild size="lg">
                            <Link href={route('storefront.home')}>Mulai Belanja</Link>
                        </Button>
                    </EmptyState>
                ) : (
                    <ul className="space-y-4">
                        {orders.data.map((order) => {
                            const firstItem = order.items?.[0];
                            const moreCount = (order.items?.length || 0) - 1;
                            const thumb = firstItem?.image || firstItem?.product_image || null;

                            return (
                                <li key={order.id}>
                                    <Link
                                        href={route('storefront.order.detail', order.id)}
                                        className="group block rounded-sm border bg-card text-card-foreground transition-colors hover:border-foreground/40"
                                    >
                                        {/* Order header */}
                                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3 sm:px-5">
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-semibold uppercase tracking-[0.12em] text-foreground">{order.order_number}</p>
                                                <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(order.created_at)}</p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <StatusBadge status={order.status} />
                                                <PaymentBadge paymentStatus={order.payment_status} />
                                            </div>
                                        </div>

                                        {/* Order body */}
                                        <div className="flex items-center gap-4 px-4 py-4 sm:px-5">
                                            <div className="aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-sm bg-muted">
                                                {thumb ? (
                                                    <SmartImage src={sizedImage(thumb, 160)} alt={firstItem?.product_name || ''} sizes="56px" />
                                                ) : (
                                                    <span className="flex h-full w-full items-center justify-center text-muted-foreground">
                                                        <Package className="h-5 w-5" strokeWidth={1.5} />
                                                    </span>
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                {firstItem && (
                                                    <div className="space-y-1">
                                                        <p className="truncate text-sm text-foreground">{firstItem.product_name}</p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {firstItem.variant_label} × {firstItem.quantity}
                                                            {moreCount > 0 && (
                                                                <span className="ml-1.5 text-foreground">+{moreCount} produk lainnya</span>
                                                            )}
                                                        </p>
                                                        {order.shipping && (
                                                            <p className="text-xs text-muted-foreground">
                                                                Kurir: <span className="text-foreground">{order.shipping.courier?.toUpperCase()} {order.shipping.service}</span>
                                                                {order.shipping.tracking_number && (
                                                                    <span className="ml-2 font-medium text-brand">Resi: {order.shipping.tracking_number}</span>
                                                                )}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex shrink-0 items-center gap-3">
                                                <div className="text-right">
                                                    <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Total</p>
                                                    <p className="text-sm font-medium tabular-nums text-foreground sm:text-base">{formatCurrency(order.total_amount)}</p>
                                                    {order.payment_method && (
                                                        <p className="mt-0.5 text-[11px] text-muted-foreground">{order.payment_method}</p>
                                                    )}
                                                </div>
                                                <ChevronRight className="hidden h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground sm:block" />
                                            </div>
                                        </div>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}

                {/* Pagination */}
                {orders.last_page > 1 && (
                    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5 pt-10">
                        {orders.links.map((link, i) => (
                            link.url ? (
                                <Button
                                    key={i}
                                    asChild
                                    size="sm"
                                    variant={link.active ? 'default' : 'outline'}
                                    className={cn(
                                        'min-w-9 shadow-none',
                                        !link.active && 'text-muted-foreground hover:bg-background hover:text-foreground',
                                    )}
                                >
                                    <Link
                                        href={link.url}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                </Button>
                            ) : (
                                <span
                                    key={i}
                                    aria-disabled="true"
                                    className={cn(
                                        buttonVariants({ variant: 'outline', size: 'sm' }),
                                        'min-w-9 cursor-not-allowed text-muted-foreground/50 shadow-none hover:bg-background hover:text-muted-foreground/50',
                                    )}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            )
                        ))}
                    </nav>
                )}
            </Container>
        </StorefrontLayout>
    );
}
