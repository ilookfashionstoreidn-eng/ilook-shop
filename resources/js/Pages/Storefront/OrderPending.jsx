import React, { useEffect, useRef, useState } from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, Link, router } from '@inertiajs/react';
import {
    Clock,
    CreditCard,
    CheckCircle2,
    Check,
    ArrowRight,
    Copy,
    Building2,
    Wallet,
    QrCode,
    Shield,
    RefreshCw,
    Upload,
    FileText,
    AlertCircle,
    ExternalLink,
} from 'lucide-react';
import axios from 'axios';
import { cn } from '@/lib/utils';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert';
import { toast } from '@/Components/ui/sonner';
import Container from '@/Components/storefront/Container';
import PageHeader from '@/Components/storefront/PageHeader';
import { formatCurrency } from '@/lib/format';
import { usePageVisible } from '@/hooks/useLowEndDevice';

const labelCls = 'block text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground';

const MIDTRANS_METHODS = [
    { icon: Building2, label: 'Virtual Account', desc: 'BCA, BNI, BRI, Mandiri' },
    { icon: Wallet, label: 'E-Wallet', desc: 'GoPay, OVO, Dana' },
    { icon: QrCode, label: 'QRIS', desc: 'Semua dompet digital' },
    { icon: CreditCard, label: 'Kartu Kredit', desc: 'Visa, Mastercard' },
];

/** Small, isolated payment-status line (only re-renders when its props change). */
const PaymentStatusLine = React.memo(function PaymentStatusLine({ status, isManual, polling }) {
    if (status === 'paid') {
        return (
            <p className="flex items-center gap-2 text-sm font-medium text-green-700">
                <CheckCircle2 className="h-4 w-4" />
                Mengalihkan ke halaman sukses...
            </p>
        );
    }
    if (isManual) {
        return (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Lengkapi pembayaran transfer Anda dan unggah bukti transfer.
            </p>
        );
    }
    return (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="relative flex h-2 w-2 shrink-0">
                <span className={cn('h-2 w-2 rounded-full bg-amber-500', polling && 'animate-pulse')} />
            </span>
            {polling
                ? 'Sistem sedang memverifikasi pembayaran Anda secara otomatis...'
                : 'Pengecekan otomatis dijeda saat tab tidak aktif.'}
        </p>
    );
});

/** Copyable value row used in the bank-account card. */
function CopyRow({ label, value, mono, onCopy, copyLabel }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
                <span className={labelCls}>{label}</span>
                <span className={cn('mt-0.5 block break-all text-base font-medium text-foreground', mono && 'font-mono tracking-wide')}>
                    {value}
                </span>
            </div>
            {onCopy && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onCopy}
                    className="h-9 shrink-0 gap-1.5 rounded-md text-xs [&_svg]:size-3.5"
                    title={copyLabel}
                >
                    <Copy /> Salin
                </Button>
            )}
        </div>
    );
}

export default function OrderPending({ order, midtransClientKey, midtransSnapUrl }) {
    const snapScriptLoaded = useRef(false);
    const [retryLoading, setRetryLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [copiedAmount, setCopiedAmount] = useState(false);
    const [pollingStatus, setPollingStatus] = useState('checking'); // checking | paid | pending | failed
    const pollingRef = useRef(null);
    const pageVisible = usePageVisible();

    // Manual payment upload states
    const [proofFile, setProofFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');

    // Auto-polling: cek status pembayaran setiap 5 detik
    // (dijeda saat tab tersembunyi, berhenti setelah status final 'paid')
    const isFinal = pollingStatus === 'paid';
    useEffect(() => {
        if (!pageVisible || isFinal) return undefined;

        const checkStatus = async () => {
            try {
                const res = await axios.get(`/orders/${order.id}/payment/status`);
                if (res.data?.is_paid) {
                    setPollingStatus('paid');
                    clearInterval(pollingRef.current);
                    // Auto-redirect ke success page
                    setTimeout(() => {
                        window.location.href = route('storefront.order.success', order.id);
                    }, 1500);
                }
            } catch (err) {
                console.error('Status check error:', err);
            }
        };

        // Cek langsung saat halaman dibuka / tab kembali aktif
        checkStatus();
        // Lalu cek setiap 5 detik
        pollingRef.current = setInterval(checkStatus, 5000);

        return () => clearInterval(pollingRef.current);
    }, [order.id, pageVisible, isFinal]);

    // Load Midtrans Snap.js
    useEffect(() => {
        if (snapScriptLoaded.current || !midtransSnapUrl) return;

        const existingScript = document.getElementById('midtrans-snap-script');
        if (existingScript) {
            snapScriptLoaded.current = true;
            return;
        }

        const script = document.createElement('script');
        script.id = 'midtrans-snap-script';
        script.src = midtransSnapUrl || 'https://app.sandbox.midtrans.com/snap/snap.js';
        if (midtransClientKey) {
            script.setAttribute('data-client-key', midtransClientKey);
        }
        script.onload = () => {
            snapScriptLoaded.current = true;
        };
        document.head.appendChild(script);
    }, [midtransClientKey, midtransSnapUrl]);

    const handleRetryPayment = async () => {
        setRetryLoading(true);
        try {
            const res = await axios.post(`/orders/${order.id}/payment/initiate`);
            if (res.data?.success && res.data?.snap_token && window.snap) {
                window.snap.pay(res.data.snap_token, {
                    onSuccess: () => {
                        window.location.href = route('storefront.order.success', order.id);
                    },
                    onPending: () => {
                        window.location.reload();
                    },
                    onError: (result) => {
                        console.error('Payment error:', result);
                    },
                    onClose: () => {
                        console.log('Popup closed');
                    },
                });
            }
        } catch (err) {
            console.error('Retry payment error:', err);
        } finally {
            setRetryLoading(false);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(order.order_number).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const handleCopyAmount = () => {
        navigator.clipboard.writeText(Math.round(order.total_amount).toString()).then(() => {
            setCopiedAmount(true);
            setTimeout(() => setCopiedAmount(false), 2000);
        });
    };

    const handleCopyAccount = (num) => {
        navigator.clipboard.writeText(num).then(() => {
            toast.success('Nomor rekening berhasil disalin!');
        });
    };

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

    const statusSteps = [
        { label: 'Pesanan Dibuat', done: true },
        { label: 'Menunggu Pembayaran', done: order.payment_status !== 'unpaid', active: order.payment_status === 'unpaid' },
        { label: 'Pembayaran Dikonfirmasi', done: order.payment_status === 'paid' },
        { label: 'Diproses & Dikirim', done: ['shipped', 'delivered'].includes(order.status) },
    ];

    const isManual = order.payment_method === 'manual_transfer';

    return (
        <StorefrontLayout>
            <Head title={`Pesanan ${order.order_number} — Menunggu Pembayaran`} />

            <PageHeader
                breadcrumbs={[
                    { label: 'Pesanan Saya', href: route('storefront.my-orders') },
                    { label: `#${order.order_number}` },
                ]}
                eyebrow="Pembayaran"
                title={pollingStatus === 'paid' ? 'Pembayaran dikonfirmasi' : 'Menunggu pembayaran'}
            >
                <div className="mt-4">
                    <PaymentStatusLine status={pollingStatus} isManual={isManual} polling={pageVisible} />
                </div>
            </PageHeader>

            <Container size="narrow" className="py-8 md:py-12">
                {/* Amount due + order number */}
                <section className="border bg-card px-5 py-6 sm:px-8 sm:py-8">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className={labelCls}>Total pembayaran</p>
                            <p className="mt-2 font-display text-4xl font-medium leading-none tabular-nums text-foreground md:text-5xl">
                                {formatCurrency(order.total_amount)}
                            </p>
                            {isManual && (
                                <Button
                                    type="button"
                                    variant="link"
                                    onClick={handleCopyAmount}
                                    className="mt-3 h-auto gap-1.5 p-0 text-xs text-muted-foreground underline-offset-4 hover:text-foreground [&_svg]:size-3.5"
                                >
                                    {copiedAmount ? <Check className="text-green-700" /> : <Copy />}
                                    {copiedAmount ? 'Disalin' : 'Salin jumlah'}
                                </Button>
                            )}
                        </div>
                        <div className="sm:text-right">
                            <p className={labelCls}>Nomor pesanan</p>
                            <div className="mt-1 flex items-center gap-1 sm:justify-end">
                                <span className="font-mono text-sm font-medium tracking-wide text-foreground">{order.order_number}</span>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleCopy}
                                    className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
                                    title="Salin nomor pesanan"
                                >
                                    {copied ? <Check className="text-green-700" /> : <Copy />}
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Progress steps */}
                    <ol className="mt-8 grid grid-cols-4 gap-2 border-t pt-6">
                        {statusSteps.map((step, idx) => (
                            <li key={idx} className="flex flex-col gap-2">
                                <span
                                    className={cn(
                                        'h-0.5 w-full',
                                        step.done ? 'bg-foreground' : step.active ? 'bg-amber-500' : 'bg-border',
                                    )}
                                />
                                <span
                                    className={cn(
                                        'text-[11px] leading-snug',
                                        step.active ? 'font-medium text-amber-800' : step.done ? 'text-foreground' : 'text-muted-foreground',
                                    )}
                                >
                                    {step.label}
                                </span>
                            </li>
                        ))}
                    </ol>
                </section>

                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
                    {/* Left: Payment */}
                    {isManual ? (
                        <section className="space-y-6 border bg-card px-5 py-6 sm:px-6">
                            <h2 className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">
                                <Building2 className="h-4 w-4 text-muted-foreground" />
                                Transfer bank manual
                            </h2>

                            <p className="text-sm leading-relaxed text-muted-foreground">
                                Silakan transfer tepat sebesar jumlah di atas ke rekening resmi berikut:
                            </p>

                            {order.bank_account ? (
                                <div className="space-y-4 border bg-secondary/50 p-4 sm:p-5">
                                    <CopyRow label="Bank tujuan" value={order.bank_account.bank_name} />
                                    <CopyRow
                                        label="Nomor rekening"
                                        value={order.bank_account.account_number}
                                        mono
                                        onCopy={() => handleCopyAccount(order.bank_account.account_number)}
                                        copyLabel="Salin No Rekening"
                                    />
                                    <CopyRow label="Atas nama" value={order.bank_account.account_holder} />
                                </div>
                            ) : (
                                <Alert variant="destructive" className="rounded-md">
                                    <AlertDescription className="text-sm">
                                        Data rekening bank tidak ditemukan. Harap hubungi Customer Service.
                                    </AlertDescription>
                                </Alert>
                            )}

                            {/* Payment proof upload / status */}
                            <div className="space-y-4 border-t pt-6">
                                <h3 className={labelCls}>Bukti pembayaran</h3>

                                {order.payment_proof ? (
                                    <div className="space-y-3">
                                        <Alert variant="success" className="rounded-md">
                                            <CheckCircle2 className="h-4 w-4" />
                                            <AlertTitle className="text-sm font-medium">Bukti transfer sudah diunggah</AlertTitle>
                                            <AlertDescription className="text-xs leading-relaxed opacity-90">
                                                Admin sedang memverifikasi pembayaran Anda. Setelah dikonfirmasi, pesanan akan langsung diproses.
                                            </AlertDescription>
                                        </Alert>

                                        <div className="flex items-center justify-between gap-3 border px-3 py-2.5">
                                            <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                                                <FileText className="h-4 w-4 shrink-0" />
                                                <span className="truncate">Lihat bukti transfer</span>
                                            </span>
                                            <a
                                                href={order.payment_proof}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
                                            >
                                                Buka file <ExternalLink className="h-3 w-3" />
                                            </a>
                                        </div>
                                    </div>
                                ) : (
                                    <Alert variant="warning" className="rounded-md">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertDescription className="text-xs leading-relaxed">
                                            Belum ada bukti transfer yang diunggah. Silakan lakukan transfer terlebih dahulu, lalu unggah foto/screenshot struk bukti transfer di bawah ini.
                                        </AlertDescription>
                                    </Alert>
                                )}

                                {/* Form upload if unpaid */}
                                {order.payment_status !== 'paid' && (
                                    <form onSubmit={handleUploadProof} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="payment-proof" className="text-xs">Unggah file (maks. 2MB, JPG/PNG/PDF)</Label>
                                            <Input
                                                id="payment-proof"
                                                type="file"
                                                required
                                                onChange={handleFileChange}
                                                accept="image/*,application/pdf"
                                                className="h-auto cursor-pointer rounded-md bg-background p-2 text-xs file:mr-3 file:text-xs file:font-medium"
                                            />
                                            {uploadError && <p className="text-xs font-medium text-destructive">{uploadError}</p>}
                                        </div>

                                        <Button
                                            type="submit"
                                            size="lg"
                                            disabled={uploading || !proofFile}
                                            className="h-12 w-full gap-2 rounded-md"
                                        >
                                            {uploading ? (
                                                <><RefreshCw className="animate-spin" /><span>Mengunggah bukti...</span></>
                                            ) : (
                                                <><Upload /><span>Kirim bukti transfer</span></>
                                            )}
                                        </Button>
                                    </form>
                                )}
                            </div>
                        </section>
                    ) : (
                        <section className="space-y-5 border bg-card px-5 py-6 sm:px-6">
                            <h2 className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">
                                <CreditCard className="h-4 w-4 text-muted-foreground" />
                                Selesaikan pembayaran
                            </h2>

                            <p className="text-sm leading-relaxed text-muted-foreground">
                                Klik tombol di bawah untuk melanjutkan ke halaman pembayaran Midtrans. Pilih metode yang sesuai:
                            </p>

                            <ul className="grid grid-cols-1 gap-px border bg-border min-[400px]:grid-cols-2">
                                {MIDTRANS_METHODS.map((m) => (
                                    <li key={m.label} className="flex items-center gap-3 bg-card px-3 py-3">
                                        <m.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        <div className="min-w-0">
                                            <p className="text-xs font-medium text-foreground">{m.label}</p>
                                            <p className="text-[11px] text-muted-foreground">{m.desc}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>

                            {/* Retry Payment Button */}
                            {order.payment_status !== 'paid' && (
                                <Button
                                    id="btn-retry-payment"
                                    size="lg"
                                    onClick={handleRetryPayment}
                                    disabled={retryLoading}
                                    className="h-12 w-full gap-2 rounded-md"
                                >
                                    {retryLoading ? (
                                        <><RefreshCw className="animate-spin" /><span>Menghubungi gateway...</span></>
                                    ) : (
                                        <><CreditCard /><span>Lanjutkan pembayaran</span><ArrowRight /></>
                                    )}
                                </Button>
                            )}

                            {order.payment_status === 'paid' && (
                                <Alert variant="success" className="rounded-md">
                                    <CheckCircle2 className="h-4 w-4" />
                                    <AlertDescription className="text-sm font-medium">Pembayaran sudah dikonfirmasi</AlertDescription>
                                </Alert>
                            )}

                            <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                <Shield className="h-3.5 w-3.5 shrink-0" />
                                <span>Secured by <span className="font-medium text-foreground">Midtrans</span> — PCI DSS Certified</span>
                            </p>
                        </section>
                    )}

                    {/* Right: Order Summary */}
                    <aside className="space-y-5 self-start border bg-card px-5 py-6 md:sticky md:top-[calc(var(--sf-header-h)+24px)]">
                        <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">
                            Ringkasan pesanan
                        </h2>

                        {/* Items */}
                        <ul className="max-h-48 divide-y overflow-y-auto">
                            {order.items?.map((item) => (
                                <li key={item.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm text-foreground">{item.product_name}</p>
                                        <p className="mt-0.5 text-muted-foreground">{item.variant_name} × {item.quantity}</p>
                                    </div>
                                    <span className="shrink-0 tabular-nums text-foreground">{formatCurrency(item.unit_price * item.quantity)}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="space-y-2 border-t pt-4 text-sm">
                            <div className="flex justify-between gap-3">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="tabular-nums text-foreground">{formatCurrency(order.subtotal)}</span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="text-muted-foreground">Ongkos kirim ({order.shipping?.courier?.toUpperCase()})</span>
                                <span className="tabular-nums text-foreground">{formatCurrency(order.shipping_cost)}</span>
                            </div>
                        </div>

                        <div className="flex items-baseline justify-between border-t pt-4">
                            <span className="text-sm font-medium text-foreground">Total</span>
                            <span className="font-display text-2xl font-medium tabular-nums text-foreground">{formatCurrency(order.total_amount)}</span>
                        </div>

                        {/* Shipping info */}
                        {order.shipping && (
                            <div className="space-y-1 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
                                <p className={cn(labelCls, 'mb-2')}>Alamat pengiriman</p>
                                <p className="font-medium text-foreground">{order.shipping.recipient_name}</p>
                                <p>{order.shipping.address}</p>
                                <p>{order.shipping.city}, {order.shipping.province}</p>
                                <p className="pt-1">Kurir: <span className="font-medium text-foreground">{order.shipping.courier?.toUpperCase()} {order.shipping.service}</span></p>
                            </div>
                        )}
                    </aside>
                </div>

                {/* Footer actions */}
                <div className="mt-8 flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center">
                    <Button asChild variant="outline" className="h-11 rounded-md px-6">
                        <Link href={route('storefront.home')}>
                            Lanjut belanja
                        </Link>
                    </Button>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        {isManual
                            ? 'Pesanan Anda akan diproses setelah bukti transfer diverifikasi secara manual oleh admin.'
                            : 'Pesanan akan diproses otomatis setelah pembayaran dikonfirmasi Midtrans.'}
                    </p>
                </div>
            </Container>
        </StorefrontLayout>
    );
}
