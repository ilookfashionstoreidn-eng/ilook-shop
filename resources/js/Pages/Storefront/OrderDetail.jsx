import React, { useState, useEffect, useRef } from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Package,
    MapPin,
    Truck,
    CreditCard,
    Clock,
    CheckCircle2,
    Check,
    XCircle,
    Copy,
    RefreshCw,
    Shield,
    Loader2,
    Upload,
    Building2,
    FileText,
    Star,
    ExternalLink,
} from 'lucide-react';
import axios from 'axios';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Separator } from '@/Components/ui/separator';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/Components/ui/alert-dialog';
import Container from '@/Components/storefront/Container';
import PageHeader from '@/Components/storefront/PageHeader';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

// Editorial helpers
const labelCls = 'block text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground';

/** Thin-bordered panel with a quiet header row. */
function Panel({ icon: Icon, title, action, children, className, bodyClassName }) {
    return (
        <section className={cn('border bg-card', className)}>
            <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
                <div className="flex items-center gap-2.5">
                    {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">{title}</h2>
                </div>
                {action}
            </header>
            <div className={cn('px-5 py-5', bodyClassName)}>{children}</div>
        </section>
    );
}

/** Order progress: vertical list on mobile, horizontal line from sm: up. */
function OrderProgress({ steps, currentStep }) {
    return (
        <ol className="flex flex-col gap-4 sm:flex-row sm:gap-0">
            {steps.map((s, idx) => {
                const done = currentStep > s.step;
                const reached = currentStep >= s.step;
                const isLast = idx === steps.length - 1;
                return (
                    <li key={s.step} className="relative flex items-center gap-3 sm:flex-1 sm:flex-col sm:items-start sm:gap-2.5">
                        {/* connector */}
                        {!isLast && (
                            <span
                                aria-hidden
                                className={cn(
                                    'absolute left-[11px] top-6 h-[calc(100%-8px)] w-px sm:left-6 sm:right-0 sm:top-[11px] sm:h-px sm:w-auto',
                                    done ? 'bg-foreground' : 'bg-border',
                                )}
                            />
                        )}
                        <span
                            className={cn(
                                'relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-medium tabular-nums',
                                reached ? 'border-foreground bg-foreground text-background' : 'border-border bg-background text-muted-foreground',
                            )}
                        >
                            {done ? <Check className="h-3 w-3" /> : s.step}
                        </span>
                        <span className={cn('text-xs leading-snug sm:pr-3', reached ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                            {s.label}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

function SummaryRow({ label, children, className }) {
    return (
        <div className={cn('flex items-start justify-between gap-4', className)}>
            <span className="text-muted-foreground">{label}</span>
            <span className="text-right tabular-nums">{children}</span>
        </div>
    );
}

export default function OrderDetail({ order: initialOrder, midtransClientKey, midtransSnapUrl, reviewedProductIds = [] }) {
    const [order, setOrder] = useState(initialOrder);
    const [retryLoading, setRetryLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const snapScriptLoaded = useRef(false);

    // Rating & Complete Order states
    const [completing, setCompleting] = useState(false);
    const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
    const [submittingReview, setSubmittingReview] = useState(false);
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [reviewProduct, setReviewProduct] = useState(null);
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState('');
    const [hoverRating, setHoverRating] = useState(0);

    useEffect(() => {
        setOrder(initialOrder);
    }, [initialOrder]);

    // Manual transfer states
    const [proofFile, setProofFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                setUploadError('Ukuran file maksimal 2MB.');
                setProofFile(null);
            } else {
                setUploadError('');
                setProofFile(file);
            }
        }
    };

    const handleUploadProof = (e) => {
        e.preventDefault();
        if (!proofFile) return;

        setUploading(true);
        setUploadError('');

        const formData = new FormData();
        formData.append('payment_proof', proofFile);

        router.post(route('storefront.order.payment-proof', order.id), formData, {
            forceFormData: true,
            onSuccess: () => {
                setUploading(false);
                setProofFile(null);
            },
            onError: (errors) => {
                setUploading(false);
                setUploadError(errors.payment_proof || 'Gagal mengunggah bukti transfer.');
            },
            onFinish: () => {
                setUploading(false);
            }
        });
    };

    // Tracking states
    const [trackingData, setTrackingData] = useState(null);
    const [loadingTracking, setLoadingTracking] = useState(false);
    const [trackingError, setTrackingError] = useState(null);

    const fetchTracking = async () => {
        if (!order.shipping?.tracking_number) return;
        setLoadingTracking(true);
        setTrackingError(null);
        try {
            const res = await axios.get(`/my-orders/${order.id}/tracking`);
            if (res.data?.success) {
                setTrackingData(res.data.data);
            } else {
                setTrackingError(res.data?.message || 'Gagal mengambil data pelacakan.');
            }
        } catch (err) {
            console.error(err);
            setTrackingError(err.response?.data?.message || 'Terjadi kesalahan saat melacak paket.');
        } finally {
            setLoadingTracking(false);
        }
    };

    // Auto-fetch tracking if tracking number exists
    useEffect(() => {
        if (order.shipping?.tracking_number) {
            fetchTracking();
        }
    }, [order.id, order.shipping?.tracking_number]);

    const formatDate = (dateStr) =>
        new Date(dateStr).toLocaleDateString('id-ID', {
            day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
        });

    // Load Midtrans Snap.js
    useEffect(() => {
        if (snapScriptLoaded.current || !midtransSnapUrl) return;
        const existing = document.getElementById('midtrans-snap-script');
        if (existing) { snapScriptLoaded.current = true; return; }

        const script = document.createElement('script');
        script.id = 'midtrans-snap-script';
        script.src = midtransSnapUrl;
        if (midtransClientKey) script.setAttribute('data-client-key', midtransClientKey);
        script.onload = () => { snapScriptLoaded.current = true; };
        document.head.appendChild(script);
    }, []);

    const handleCopy = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    // Sync status dari Midtrans
    const handleSyncStatus = async () => {
        setSyncing(true);
        try {
            const res = await axios.get(`/orders/${order.id}/payment/status`);
            if (res.data?.is_paid && order.payment_status !== 'paid') {
                router.reload();
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSyncing(false);
        }
    };

    // Retry payment via Midtrans Snap
    const handleRetryPayment = async () => {
        setRetryLoading(true);
        try {
            const res = await axios.post(`/orders/${order.id}/payment/initiate`);
            if (res.data?.success && res.data?.snap_token && window.snap) {
                window.snap.pay(res.data.snap_token, {
                    onSuccess: () => router.reload(),
                    onPending: () => router.reload(),
                    onError: (r) => console.error('Payment error:', r),
                    onClose: () => {},
                });
            }
        } catch (err) {
            console.error(err);
        } finally {
            setRetryLoading(false);
        }
    };

    // Opens the confirmation dialog (replaces window.confirm)
    const handleCompleteOrder = () => {
        setConfirmCompleteOpen(true);
    };

    const confirmCompleteOrder = () => {
        setConfirmCompleteOpen(false);
        setCompleting(true);
        router.post(route('storefront.order.complete', order.id), {}, {
            onFinish: () => setCompleting(false),
        });
    };

    const handleOpenReviewModal = (product) => {
        setReviewProduct(product);
        setReviewRating(5);
        setReviewComment('');
        setHoverRating(0);
        setReviewModalOpen(true);
    };

    const handleSubmitReview = (e) => {
        e.preventDefault();
        setSubmittingReview(true);
        router.post(route('storefront.order.review', order.id), {
            product_id: reviewProduct.id,
            rating: reviewRating,
            comment: reviewComment,
        }, {
            onSuccess: () => {
                setReviewModalOpen(false);
                setReviewProduct(null);
            },
            onFinish: () => setSubmittingReview(false),
        });
    };

    const statusMap = {
        pending_payment: { label: 'Menunggu Pembayaran', variant: 'warning', icon: Clock, step: 1 },
        paid:            { label: 'Lunas — Menunggu Proses', variant: 'info', icon: CheckCircle2, step: 2 },
        processing:      { label: 'Sedang Diproses', variant: 'info', icon: RefreshCw, step: 3 },
        shipped:         { label: 'Dalam Pengiriman', variant: 'info', icon: Truck, step: 4 },
        delivered:       { label: 'Terkirim', variant: 'success', icon: CheckCircle2, step: 5 },
        completed:       { label: 'Pesanan Selesai', variant: 'success', icon: CheckCircle2, step: 6 },
        cancelled:       { label: 'Dibatalkan', variant: 'danger', icon: XCircle, step: 0 },
    };

    const currentStatus = statusMap[order.status] || statusMap['pending_payment'];
    const StatusIcon = currentStatus.icon;

    const steps = [
        { step: 1, label: 'Pesanan Dibuat' },
        { step: 2, label: 'Pembayaran Lunas' },
        { step: 3, label: 'Diproses Admin' },
        { step: 4, label: 'Dalam Pengiriman' },
        { step: 5, label: 'Terkirim' },
    ];

    const isCancelled = order.status === 'cancelled';
    const currentStep = currentStatus.step;
    const isPaid = order.payment_status === 'paid';

    return (
        <StorefrontLayout>
            <Head title={`Detail Pesanan ${order.order_number}`} />

            <PageHeader
                breadcrumbs={[
                    { label: 'Pesanan Saya', href: route('storefront.my-orders') },
                    { label: `#${order.order_number}` },
                ]}
                eyebrow="Detail pesanan"
                title={
                    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="break-all">{order.order_number}</span>
                        <button
                            type="button"
                            onClick={() => handleCopy(order.order_number)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                            aria-label="Salin nomor pesanan"
                            title="Salin nomor pesanan"
                        >
                            {copied ? <Check className="h-4 w-4 text-green-700" /> : <Copy className="h-4 w-4" />}
                        </button>
                    </span>
                }
                description={`Dibuat ${formatDate(order.created_at)}`}
                actions={
                    <Badge variant={currentStatus.variant} className="gap-1.5 rounded-md px-3 py-1 text-xs font-medium [&_svg]:size-3.5">
                        <StatusIcon />
                        {currentStatus.label}
                    </Badge>
                }
            />

            <Container className="py-8 md:py-12">
                {/* Status progress */}
                <div className="mb-8 border-b pb-8">
                    {isCancelled ? (
                        <div className="flex items-start gap-3 text-sm">
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                            <p className="leading-relaxed text-muted-foreground">
                                Pesanan ini <span className="font-medium text-foreground">dibatalkan</span>.
                            </p>
                        </div>
                    ) : (
                        <OrderProgress steps={steps} currentStep={currentStep} />
                    )}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
                    {/* LEFT: Items + Shipping Info */}
                    <div className="space-y-6">
                        {/* Items */}
                        <Panel icon={Package} title="Item pesanan" bodyClassName="p-0">
                            <ul className="divide-y">
                                {order.items?.map((item) => (
                                    <li key={item.id} className="flex items-start justify-between gap-4 px-5 py-4">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-foreground">{item.product_name}</p>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Varian: {item.variant_label} &nbsp;·&nbsp; Qty: {item.quantity}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                Harga satuan: {formatCurrency(item.unit_price)}
                                            </p>
                                            {['completed', 'delivered'].includes(order.status) && item.variant?.product && (
                                                <div className="mt-3">
                                                    {reviewedProductIds.includes(item.variant.product.id) ? (
                                                        <Badge variant="success" className="gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium [&_svg]:size-3.5">
                                                            <CheckCircle2 /> Sudah diulas
                                                        </Badge>
                                                    ) : (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleOpenReviewModal(item.variant.product)}
                                                            className="h-8 gap-1.5 rounded-md text-xs [&_svg]:size-3.5"
                                                        >
                                                            <Star /> Beri ulasan
                                                        </Button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <p className="shrink-0 text-sm font-medium tabular-nums text-foreground">
                                            {formatCurrency(item.subtotal || item.unit_price * item.quantity)}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        </Panel>

                        {/* Manual Transfer Info */}
                        {order.payment_method === 'manual_transfer' && (
                            <Panel icon={Building2} title="Informasi transfer bank">
                                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                                    <div className="space-y-4 border bg-secondary/50 p-4 text-sm">
                                        <p className="leading-relaxed text-muted-foreground">
                                            Silakan transfer ke rekening resmi berikut sebesar:
                                        </p>
                                        <div>
                                            <span className={labelCls}>Total transfer</span>
                                            <span className="mt-1 block font-display text-2xl font-medium tabular-nums text-brand">
                                                {formatCurrency(order.total_amount)}
                                            </span>
                                        </div>
                                        {order.bank_account ? (
                                            <dl className="space-y-3 border-t pt-4">
                                                <div>
                                                    <dt className={labelCls}>Bank tujuan</dt>
                                                    <dd className="mt-0.5 font-medium text-foreground">{order.bank_account.bank_name}</dd>
                                                </div>
                                                <div>
                                                    <dt className={labelCls}>Nomor rekening</dt>
                                                    <dd className="mt-0.5 font-mono font-medium tracking-wide text-foreground">{order.bank_account.account_number}</dd>
                                                </div>
                                                <div>
                                                    <dt className={labelCls}>Atas nama</dt>
                                                    <dd className="mt-0.5 text-foreground">{order.bank_account.account_holder}</dd>
                                                </div>
                                            </dl>
                                        ) : (
                                            <p className="text-xs font-medium text-brand">Data rekening tidak ditemukan.</p>
                                        )}
                                    </div>

                                    <div className="space-y-4">
                                        <span className={labelCls}>Bukti transfer</span>

                                        {order.payment_proof ? (
                                            <div className="space-y-3">
                                                <Alert variant="success" className="rounded-md text-sm">
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    <AlertDescription>
                                                        <p className="font-medium">Bukti sudah diunggah</p>
                                                        <p className="mt-0.5 text-xs opacity-90">Admin sedang memverifikasi pembayaran Anda.</p>
                                                    </AlertDescription>
                                                </Alert>
                                                <div className="flex items-center justify-between gap-3 border px-3 py-2.5">
                                                    <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                                                        <FileText className="h-4 w-4 shrink-0" />
                                                        <span className="truncate">File bukti transfer</span>
                                                    </span>
                                                    <a
                                                        href={order.payment_proof}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
                                                    >
                                                        Buka bukti <ExternalLink className="h-3 w-3" />
                                                    </a>
                                                </div>
                                            </div>
                                        ) : (
                                            <Alert variant="warning" className="rounded-md">
                                                <AlertDescription className="text-xs leading-relaxed">
                                                    Belum mengunggah bukti pembayaran. Silakan transfer lalu unggah bukti di bawah.
                                                </AlertDescription>
                                            </Alert>
                                        )}

                                        {order.payment_status !== 'paid' && (
                                            <form onSubmit={handleUploadProof} className="space-y-3">
                                                <div className="space-y-2">
                                                    <Label htmlFor="order-payment-proof" className="text-xs">Unggah file (maks. 2MB)</Label>
                                                    <Input
                                                        id="order-payment-proof"
                                                        type="file"
                                                        required
                                                        onChange={handleFileChange}
                                                        accept="image/*,application/pdf"
                                                        className="h-auto cursor-pointer rounded-md p-2 text-xs file:mr-3 file:text-xs file:font-medium"
                                                    />
                                                    {uploadError && <p className="text-xs font-medium text-destructive">{uploadError}</p>}
                                                </div>
                                                <Button
                                                    type="submit"
                                                    disabled={uploading || !proofFile}
                                                    className="h-11 w-full gap-2 rounded-md"
                                                >
                                                    {uploading ? (
                                                        <><Loader2 className="animate-spin" /><span>Mengunggah...</span></>
                                                    ) : (
                                                        <><Upload /><span>Kirim bukti</span></>
                                                    )}
                                                </Button>
                                            </form>
                                        )}
                                    </div>
                                </div>
                            </Panel>
                        )}

                        {/* Shipping Info */}
                        {order.shipping && (
                            <Panel icon={MapPin} title="Alamat pengiriman">
                                <div className="space-y-1 text-sm leading-relaxed">
                                    <p className="font-medium text-foreground">{order.shipping.recipient_name}</p>
                                    <p className="text-muted-foreground">{order.shipping.phone}</p>
                                    <p className="text-muted-foreground">{order.shipping.address}</p>
                                    {(order.shipping.kelurahan || order.shipping.kecamatan) && (
                                        <p className="text-muted-foreground">
                                            {[order.shipping.kelurahan, order.shipping.kecamatan].filter(Boolean).join(', ')}
                                        </p>
                                    )}
                                    <p className="text-muted-foreground">{order.shipping.city}, {order.shipping.province} {order.shipping.postal_code}</p>
                                    {order.shipping.latitude && order.shipping.longitude && (
                                        <a
                                            href={`https://www.openstreetmap.org/?mlat=${order.shipping.latitude}&mlon=${order.shipping.longitude}#map=17/${order.shipping.latitude}/${order.shipping.longitude}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-foreground underline underline-offset-4"
                                        >
                                            <MapPin className="h-3.5 w-3.5" /> Lihat di peta
                                        </a>
                                    )}
                                </div>

                                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4 text-sm">
                                    <span className="inline-flex items-center gap-2 font-medium text-foreground">
                                        <Truck className="h-4 w-4 text-muted-foreground" />
                                        {order.shipping.courier?.toUpperCase()} {order.shipping.service}
                                    </span>
                                    {order.shipping.tracking_number && (
                                        <span className="inline-flex items-center gap-1.5 text-xs">
                                            <span className="text-muted-foreground">Resi:</span>
                                            <span className="font-mono font-medium text-foreground">{order.shipping.tracking_number}</span>
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(order.shipping.tracking_number)}
                                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                                                aria-label="Salin nomor resi"
                                            >
                                                <Copy className="h-3.5 w-3.5" />
                                            </button>
                                        </span>
                                    )}
                                </div>
                            </Panel>
                        )}

                        {/* Tracking Timeline */}
                        {order.shipping?.tracking_number && (
                            <Panel
                                icon={Truck}
                                title="Lacak pengiriman"
                                action={
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={fetchTracking}
                                        disabled={loadingTracking}
                                        className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
                                    >
                                        <RefreshCw className={loadingTracking ? 'animate-spin' : ''} />
                                        {loadingTracking ? 'Memperbarui...' : 'Perbarui'}
                                    </Button>
                                }
                            >
                                {loadingTracking && !trackingData ? (
                                    <div className="flex flex-col items-center justify-center gap-2 py-6 text-muted-foreground">
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                        <span className="text-xs">Menghubungkan ke kurir...</span>
                                    </div>
                                ) : trackingError ? (
                                    <div className="py-4 text-center">
                                        <p className="text-sm text-destructive">{trackingError}</p>
                                        <Button size="sm" variant="outline" onClick={fetchTracking} className="mt-3 rounded-md">
                                            Coba lagi
                                        </Button>
                                    </div>
                                ) : trackingData ? (
                                    <div className="space-y-5">
                                        {/* Summary */}
                                        <div className="flex flex-wrap items-start justify-between gap-3 border bg-secondary/50 px-4 py-3 text-sm">
                                            <div>
                                                <span className={labelCls}>Status</span>
                                                <span className={cn(
                                                    'mt-0.5 block font-medium',
                                                    trackingData.summary?.status === 'DELIVERED' ? 'text-green-700' : 'text-foreground',
                                                )}>
                                                    {trackingData.summary?.status || 'DALAM PROSES'}
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <span className={labelCls}>Resi / kurir</span>
                                                <span className="mt-0.5 block font-medium text-foreground">
                                                    {trackingData.summary?.waybill_number} ({trackingData.summary?.courier_name})
                                                </span>
                                            </div>
                                        </div>

                                        {/* Vertical Timeline */}
                                        <ol className="relative ml-1.5 space-y-6 border-l py-1 pl-6">
                                            {trackingData.history?.map((event, idx) => {
                                                const isLatest = idx === 0;
                                                return (
                                                    <li key={idx} className="relative">
                                                        <span
                                                            aria-hidden
                                                            className={cn(
                                                                'absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full border',
                                                                isLatest ? 'border-foreground bg-foreground' : 'border-border bg-background',
                                                            )}
                                                        />
                                                        <p className="text-[11px] tabular-nums text-muted-foreground">
                                                            {event.date} &nbsp;·&nbsp; {event.time}
                                                        </p>
                                                        <p className={cn('mt-1 text-sm leading-relaxed', isLatest ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                                                            {event.description}
                                                        </p>
                                                        {event.location && (
                                                            <Badge variant="muted" className="mt-1.5 rounded-md px-2 py-0.5 text-[11px] font-normal">
                                                                {event.location}
                                                            </Badge>
                                                        )}
                                                    </li>
                                                );
                                            })}
                                        </ol>

                                        {trackingData.is_mock && (
                                            <p className="border-t pt-3 text-center text-[11px] text-muted-foreground">
                                                * Menampilkan data simulasi pelacakan kurir (demo mode)
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <p className="py-4 text-center text-sm text-muted-foreground">
                                        Tidak ada riwayat pengiriman ditemukan.
                                    </p>
                                )}
                            </Panel>
                        )}
                    </div>

                    {/* RIGHT: Payment Summary + actions (sticky on desktop) */}
                    <aside className="space-y-4 lg:sticky lg:top-[calc(var(--sf-header-h)+24px)] lg:self-start">
                        <Panel icon={CreditCard} title="Ringkasan pembayaran">
                            <div className="space-y-3 text-sm">
                                <SummaryRow label="Subtotal">{formatCurrency(order.subtotal)}</SummaryRow>
                                {order.coupon_discount > 0 && (
                                    <SummaryRow label={`Potongan kupon (${order.coupon_code})`} className="[&>span]:text-green-700">
                                        -{formatCurrency(order.coupon_discount)}
                                    </SummaryRow>
                                )}
                                <SummaryRow label="Ongkos kirim">{formatCurrency(order.shipping_cost)}</SummaryRow>
                                {order.tax_amount > 0 && (
                                    <SummaryRow
                                        label={
                                            <>
                                                PPN
                                                {order.tax_charged_to === 'seller' && <span className="block text-[11px]">(Ditanggung seller)</span>}
                                            </>
                                        }
                                    >
                                        <span className={order.tax_charged_to === 'seller' ? 'text-muted-foreground line-through' : ''}>
                                            {formatCurrency(order.tax_amount)}
                                        </span>
                                    </SummaryRow>
                                )}
                                {order.admin_fee > 0 && (
                                    <SummaryRow
                                        label={
                                            <>
                                                Biaya admin
                                                {order.admin_fee_charged_to === 'seller' && <span className="block text-[11px]">(Ditanggung seller)</span>}
                                            </>
                                        }
                                    >
                                        <span className={order.admin_fee_charged_to === 'seller' ? 'text-muted-foreground line-through' : ''}>
                                            {formatCurrency(order.admin_fee)}
                                        </span>
                                    </SummaryRow>
                                )}
                                <Separator className="!my-4" />
                                <div className="flex items-baseline justify-between gap-4">
                                    <span className="font-medium text-foreground">Total</span>
                                    <span className="font-display text-2xl font-medium tabular-nums text-foreground">
                                        {formatCurrency(order.total_amount)}
                                    </span>
                                </div>

                                {order.payment_method && (
                                    <div className="border-t pt-3">
                                        <p className={labelCls}>Metode bayar</p>
                                        <p className="mt-1 text-foreground">
                                            {order.payment_method === 'manual_transfer' ? 'Transfer Bank Manual' : order.payment_method}
                                            {order.bank_account && ` (${order.bank_account.bank_name})`}
                                        </p>
                                    </div>
                                )}

                                <div className="flex items-center gap-2 border-t pt-3">
                                    <Badge variant={isPaid ? 'success' : 'warning'} className="gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium [&_svg]:size-3.5">
                                        {isPaid ? <CheckCircle2 /> : <Clock />}
                                        {isPaid ? 'Pembayaran lunas' : 'Menunggu pembayaran'}
                                    </Badge>
                                </div>
                            </div>

                            {/* Actions */}
                            {((order.payment_status !== 'paid' && !isCancelled) || ['shipped', 'delivered'].includes(order.status)) && (
                                <div className="mt-5 space-y-2.5 border-t pt-5">
                                    {order.payment_status !== 'paid' && !isCancelled && (
                                        order.payment_method !== 'manual_transfer' ? (
                                            <>
                                                <Button
                                                    id="btn-retry-payment"
                                                    size="lg"
                                                    onClick={handleRetryPayment}
                                                    disabled={retryLoading}
                                                    className="h-12 w-full gap-2 rounded-md"
                                                >
                                                    {retryLoading ? <Loader2 className="animate-spin" /> : <CreditCard />}
                                                    Bayar sekarang
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    onClick={handleSyncStatus}
                                                    disabled={syncing}
                                                    className="h-11 w-full gap-2 rounded-md"
                                                >
                                                    <RefreshCw className={syncing ? 'animate-spin' : ''} />
                                                    {syncing ? 'Mengecek...' : 'Cek status'}
                                                </Button>
                                            </>
                                        ) : (
                                            <p className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Building2 className="h-3.5 w-3.5" />
                                                Transfer manual bank — unggah bukti di bagian transfer.
                                            </p>
                                        )
                                    )}
                                    {['shipped', 'delivered'].includes(order.status) && (
                                        <Button
                                            size="lg"
                                            onClick={handleCompleteOrder}
                                            disabled={completing}
                                            className="h-12 w-full gap-2 rounded-md"
                                        >
                                            {completing ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
                                            Selesaikan pesanan
                                        </Button>
                                    )}
                                </div>
                            )}
                        </Panel>

                        {/* Security note */}
                        <p className="flex items-center gap-2 px-1 text-[11px] leading-relaxed text-muted-foreground">
                            <Shield className="h-3.5 w-3.5 shrink-0" />
                            <span>Pembayaran diproses oleh <span className="font-medium text-foreground">Midtrans</span> — PCI DSS Certified</span>
                        </p>

                        {/* Back link */}
                        <Button asChild variant="outline" className="h-11 w-full gap-2 rounded-md">
                            <Link href={route('storefront.my-orders')}>
                                <ArrowLeft />
                                Kembali ke Pesanan Saya
                            </Link>
                        </Button>
                    </aside>
                </div>
            </Container>

            {/* COMPLETE ORDER CONFIRMATION */}
            <AlertDialog open={confirmCompleteOpen} onOpenChange={setConfirmCompleteOpen}>
                <AlertDialogContent className="rounded-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="font-display text-2xl font-medium">
                            Selesaikan pesanan
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-sm">
                            Apakah Anda yakin ingin menyelesaikan pesanan ini?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-md">Batal</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmCompleteOrder} className="rounded-md">
                            Selesaikan pesanan
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* REVIEW MODAL */}
            <Dialog
                open={reviewModalOpen && !!reviewProduct}
                onOpenChange={(open) => { if (!open) setReviewModalOpen(false); }}
            >
                {reviewProduct && (
                    <DialogContent className="max-w-md rounded-md">
                        <DialogHeader className="pr-8 text-left">
                            <p className={labelCls}>Beri ulasan produk</p>
                            <DialogTitle className="font-display text-2xl font-medium leading-tight">
                                {reviewProduct.name}
                            </DialogTitle>
                            <DialogDescription className="text-sm">
                                Bagikan pengalaman Anda dengan produk ini.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleSubmitReview} className="space-y-5">
                            {/* Stars Rating Selector */}
                            <div className="space-y-2">
                                <Label className="text-xs">Rating</Label>
                                <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => setReviewRating(star)}
                                            onMouseEnter={() => setHoverRating(star)}
                                            onMouseLeave={() => setHoverRating(0)}
                                            className="rounded-md p-1"
                                            aria-label={`${star} bintang`}
                                        >
                                            <Star
                                                className={cn(
                                                    'h-7 w-7 transition-colors',
                                                    (hoverRating || reviewRating) >= star
                                                        ? 'fill-amber-400 text-amber-400'
                                                        : 'text-muted-foreground/40',
                                                )}
                                            />
                                        </button>
                                    ))}
                                    <span className="ml-2 text-sm text-foreground">
                                        {reviewRating === 5 && 'Sangat Puas'}
                                        {reviewRating === 4 && 'Puas'}
                                        {reviewRating === 3 && 'Cukup'}
                                        {reviewRating === 2 && 'Buruk'}
                                        {reviewRating === 1 && 'Sangat Buruk'}
                                    </span>
                                </div>
                            </div>

                            {/* Comment */}
                            <div className="space-y-2">
                                <Label htmlFor="review_comment" className="text-xs">Ulasan Anda (opsional)</Label>
                                <Textarea
                                    id="review_comment"
                                    rows="4"
                                    value={reviewComment}
                                    onChange={(e) => setReviewComment(e.target.value)}
                                    placeholder="Ceritakan pengalaman Anda mengenai produk ini..."
                                    maxLength="1000"
                                    className="resize-none rounded-md text-sm"
                                />
                                <div className="text-right text-[11px] tabular-nums text-muted-foreground">
                                    {reviewComment.length}/1000 karakter
                                </div>
                            </div>

                            <DialogFooter className="gap-2 border-t pt-4 sm:gap-0">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setReviewModalOpen(false)}
                                    className="rounded-md"
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={submittingReview}
                                    className="gap-2 rounded-md"
                                >
                                    {submittingReview ? (
                                        <>
                                            <Loader2 className="animate-spin" />
                                            <span>Mengirim...</span>
                                        </>
                                    ) : (
                                        <span>Kirim ulasan</span>
                                    )}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                )}
            </Dialog>
        </StorefrontLayout>
    );
}
