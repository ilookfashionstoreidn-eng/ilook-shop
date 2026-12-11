import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    MapPin,
    CreditCard,
    ArrowRight,
    Check,
    AlertCircle,
    Shield,
    Wallet,
    Building2,
    QrCode,
    Loader2,
    Ticket,
    Tag,
    Calendar,
    ChevronDown,
    Lock,
    Pencil,
} from 'lucide-react';
import axios from 'axios';
import { cn } from '@/lib/utils';
import { formatCurrency, sizedImage } from '@/lib/format';
import Container from '@/Components/storefront/Container';
import PageHeader from '@/Components/storefront/PageHeader';
import SmartImage from '@/Components/storefront/SmartImage';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { Label } from '@/Components/ui/label';
import { NativeSelect } from '@/Components/ui/native-select';
import { Badge } from '@/Components/ui/badge';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/Components/ui/radio-group';
import { Skeleton } from '@/Components/ui/skeleton';
import { toast } from '@/Components/ui/sonner';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/Components/ui/alert-dialog';

// Leaflet map picker (~157KB) — only loaded when the buyer opens it.
const AddressMapPicker = React.lazy(() => import('@/Components/AddressMapPicker'));

// Shared plain-number formatter (Rp1.250.000 style strings in coupon hints).
const idNumber = new Intl.NumberFormat('id-ID');

const PAYMENT_METHODS = [
    { icon: Building2, label: 'Virtual Account', desc: 'BCA, BNI, BRI, Mandiri, Permata' },
    { icon: Wallet, label: 'E-Wallet', desc: 'GoPay, OVO, Dana, ShopeePay' },
    { icon: QrCode, label: 'QRIS', desc: 'Semua dompet digital' },
    { icon: CreditCard, label: 'Kartu Kredit/Debit', desc: 'Visa, Mastercard' },
];

const PAYMENT_TYPES = [
    { value: 'midtrans', icon: CreditCard, label: 'Pembayaran otomatis', desc: 'Virtual Account, e-wallet, QRIS, kartu' },
    { value: 'manual_transfer', icon: Building2, label: 'Transfer bank manual', desc: 'Transfer lalu unggah bukti pembayaran' },
];

const labelClass = 'text-xs font-medium text-foreground';
const fieldClass = 'h-11 rounded-md bg-background text-base sm:text-sm';
const selectableRow = (active) => cn(
    'flex w-full cursor-pointer items-center justify-between gap-4 rounded-md border px-4 py-3.5 text-left font-normal transition-colors has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-ring',
    active ? 'border-foreground bg-secondary/60' : 'border-border bg-background hover:border-foreground/40'
);

/** Numbered, bordered checkout panel with a serif heading. */
function CheckoutSection({ number, title, description, action, locked = false, children }) {
    return (
        <section className={cn('rounded-md border bg-card', locked && 'bg-transparent')}>
            <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
                <div className="flex items-start gap-3">
                    <span
                        className={cn(
                            'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium',
                            locked ? 'border-border text-muted-foreground' : 'border-foreground bg-foreground text-background'
                        )}
                    >
                        {number}
                    </span>
                    <div>
                        <h2 className={cn('font-display text-2xl font-medium leading-tight', locked ? 'text-muted-foreground' : 'text-foreground')}>
                            {title}
                        </h2>
                        {description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>}
                    </div>
                </div>
                {action}
            </div>
            <div className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">{children}</div>
        </section>
    );
}

export default function Checkout({ provinces, activeCouriers, originCityId, midtransClientKey, midtransSnapUrl, bankAccounts = [], availableCoupons = [], taxType = 'percentage', taxValue = 0, taxChargedTo = 'buyer', adminFeeType = 'nominal', adminFeeValue = 0, adminFeeChargedTo = 'buyer' }) {
    const { auth } = usePage().props;
    const [cartItems, setCartItems] = useState([]);

    // Form States
    const [buyerName, setBuyerName] = useState('');
    const [buyerEmail, setBuyerEmail] = useState('');
    const [buyerPhone, setBuyerPhone] = useState('');
    const [address, setAddress] = useState('');
    const [kelurahan, setKelurahan] = useState('');
    const [kecamatan, setKecamatan] = useState('');
    const [latitude, setLatitude] = useState(null);
    const [longitude, setLongitude] = useState(null);
    const [showMap, setShowMap] = useState(false);

    const handleMapLocationSelect = (lat, lng, addressText) => {
        setLatitude(lat);
        setLongitude(lng);
        if (addressText) {
            setAddress(addressText);
        }
    };
    const [selectedProvinceId, setSelectedProvinceId] = useState('');
    const [selectedProvinceName, setSelectedProvinceName] = useState('');
    const [cities, setCities] = useState([]);
    const [selectedCityId, setSelectedCityId] = useState('');
    const [selectedCityName, setSelectedCityName] = useState('');
    const [postalCode, setPostalCode] = useState('');

    // Shipping selection States
    const [selectedCourier, setSelectedCourier] = useState(activeCouriers[0] || 'jne');
    const [shippingServices, setShippingServices] = useState([]);
    const [selectedService, setSelectedService] = useState('');
    const [shippingCost, setShippingCost] = useState(0);

    // Flow States
    const [loadingCities, setLoadingCities] = useState(false);
    const [loadingShipping, setLoadingShipping] = useState(false);
    const [submittingOrder, setSubmittingOrder] = useState(false);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [checkoutStep, setCheckoutStep] = useState(1); // 1: Alamat, 2: Pengiriman & Pembayaran

    // Coupon States
    const [couponCode, setCouponCode] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [couponDiscount, setCouponDiscount] = useState(0);
    const [couponError, setCouponError] = useState('');
    const [applyingCoupon, setApplyingCoupon] = useState(false);
    const [couponNotice, setCouponNotice] = useState(null); // { title, text, confirmText } for AlertDialog

    // Payment States
    const [paymentMethod, setPaymentMethod] = useState('midtrans'); // midtrans | manual_transfer
    const [selectedBankAccountId, setSelectedBankAccountId] = useState(bankAccounts[0]?.id || null);

    // Requested Shipping Date
    const [requestedShippingDate, setRequestedShippingDate] = useState('');

    // Determine cart type based on items: if any item is pre_order → use pre_order limits
    const cartType = cartItems.some(item => item.product_type === 'pre_order') ? 'pre_order' : 'ready';

    // Date bounds: Pre-Order = H+15 s/d 30 hari, Ready Stock = H+1
    const dateBounds = useMemo(() => {
        const today = new Date();
        const minDate = new Date(today);
        const maxDate = new Date(today);

        if (cartType === 'pre_order') {
            minDate.setDate(today.getDate() + 15); // Earliest: H+15
            maxDate.setDate(today.getDate() + 30); // Latest: 30 hari
        } else {
            minDate.setDate(today.getDate() + 1); // Ready stock: H+1
            maxDate.setDate(today.getDate() + 1);
        }

        const toISO = (d) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        return { min: toISO(minDate), max: toISO(maxDate) };
    }, [cartType]);

    useEffect(() => {
        if (bankAccounts && bankAccounts.length > 0 && !selectedBankAccountId) {
            setSelectedBankAccountId(bankAccounts[0].id);
        }
    }, [bankAccounts]);

    // Snap.js script loaded state
    const snapScriptLoaded = useRef(false);

    // Holds the buyer's saved rajaongkir_city_id while their saved province
    // loads the city list (see "Load cities when province changes" below) —
    // the city dropdown can't be prefilled before its options exist.
    const pendingCityIdRef = useRef(null);

    const applySelectedCoupon = async (code) => {
        setApplyingCoupon(true);
        setCouponError('');
        try {
            const res = await axios.post('/api/coupon/apply', {
                code: code,
                subtotal: subtotal,
                items: cartItems.map(i => ({
                    variant_id: i.variant_id,
                    quantity: i.quantity
                }))
            });

            if (res.data?.success) {
                setAppliedCoupon(res.data);
                setCouponDiscount(res.data.discount_amount);
                setCouponError('');
                setCouponCode(code);
            }
        } catch (err) {
            console.error(err);
            const errMsg = err.response?.data?.message || 'Gagal menerapkan kupon diskon.';
            setCouponError(errMsg);
            setAppliedCoupon(null);
            setCouponDiscount(0);

            // Warning dialog for Flash Sale items
            if (errMsg.includes('Flash Sale')) {
                setCouponNotice({
                    title: 'Kupon Tidak Berlaku',
                    text: errMsg,
                    confirmText: 'Baik, Saya Mengerti',
                });
            }
        } finally {
            setApplyingCoupon(false);
        }
    };

    const handleApplyCoupon = async (e) => {
        e.preventDefault();
        if (!couponCode) return;
        await applySelectedCoupon(couponCode);
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setCouponDiscount(0);
        setCouponCode('');
        setCouponError('');
    };

    // Load cart items & prefill buyer profile on mount
    useEffect(() => {
        const cart = JSON.parse(localStorage.getItem('ilook_cart') || '[]');
        setCartItems(cart);

        if (auth && auth.user) {
            const u = auth.user;
            if (u.name) setBuyerName(u.name);
            if (u.email) setBuyerEmail(u.email);
            if (u.phone) setBuyerPhone(u.phone);

            if (u.address) setAddress(u.address);
            if (u.kelurahan) setKelurahan(u.kelurahan);
            if (u.kecamatan) setKecamatan(u.kecamatan);
            if (u.postal_code) setPostalCode(u.postal_code);
            if (u.latitude != null) setLatitude(u.latitude);
            if (u.longitude != null) setLongitude(u.longitude);
            if (u.rajaongkir_province_id) {
                setSelectedProvinceId(u.rajaongkir_province_id);
                setSelectedProvinceName(u.province || '');
                pendingCityIdRef.current = u.rajaongkir_city_id || null;
            }
        }
    }, [auth]);

    // Load Midtrans Snap.js script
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

        return () => {
            // Jangan hapus script saat unmount agar tidak perlu load ulang
        };
    }, [midtransClientKey, midtransSnapUrl]);

    // Load cities when province changes
    useEffect(() => {
        if (!selectedProvinceId) {
            setCities([]);
            return;
        }

        const loadCities = async () => {
            setLoadingCities(true);
            setCities([]);
            setSelectedCityId('');
            try {
                const res = await axios.get(`/api/shipping/cities/${selectedProvinceId}`);
                if (res.data && res.data.success) {
                    setCities(res.data.cities);

                    // Restore the buyer's saved city now that this province's
                    // city list has loaded (only set right after the profile
                    // prefill above — a manual province change by the user
                    // leaves this null, so the city correctly stays cleared).
                    const pending = pendingCityIdRef.current;
                    if (pending) {
                        const match = res.data.cities.find((c) => String(c.city_id) === String(pending));
                        if (match) {
                            setSelectedCityId(match.city_id);
                            setSelectedCityName(match.type ? `${match.type} ${match.city_name}` : match.city_name);
                        }
                        pendingCityIdRef.current = null;
                    }
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoadingCities(false);
            }
        };

        loadCities();
    }, [selectedProvinceId]);

    // Load shipping costs when destination city or courier changes
    const fetchShippingRates = async () => {
        if (!selectedCityId || !selectedCourier) return;

        setLoadingShipping(true);
        setShippingServices([]);
        setSelectedService('');
        setShippingCost(0);

        try {
            const res = await axios.post('/api/shipping/cost', {
                destination_city_id: parseInt(selectedCityId),
                weight: totalWeight,
                courier: selectedCourier
            });

            if (res.data && res.data.costs) {
                setShippingServices(res.data.costs);
            }
        } catch (err) {
            console.error(err);
            setErrorMessage('Gagal memuat tarif pengiriman. Coba ganti kurir.');
        } finally {
            setLoadingShipping(false);
        }
    };

    // Trigger load shipping when courier changes in Step 2
    useEffect(() => {
        if (checkoutStep === 2 && selectedCityId) {
            fetchShippingRates();
        }
    }, [selectedCourier, checkoutStep]);

    const totalWeight = cartItems.reduce((acc, item) => acc + (item.weight * item.quantity), 0);
    const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    // Tax Calculation
    const taxAmount = Math.max(0, taxType === 'percentage'
        ? Math.round((subtotal - couponDiscount) * (Number(taxValue) / 100))
        : Number(taxValue));

    // Admin Fee Calculation
    const adminFee = Math.max(0, adminFeeType === 'percentage'
        ? Math.round((subtotal - couponDiscount) * (Number(adminFeeValue) / 100))
        : Number(adminFeeValue));

    // Determine how much is added to buyer's bill
    const taxBuyerAmount = taxChargedTo === 'buyer' ? taxAmount : 0;
    const adminFeeBuyerAmount = adminFeeChargedTo === 'buyer' ? adminFee : 0;

    const finalTotal = Math.max(0, subtotal + shippingCost - couponDiscount + taxBuyerAmount + adminFeeBuyerAmount);

    const handleProvinceChange = (e) => {
        const provId = e.target.value;
        setSelectedProvinceId(provId);
        const provObj = provinces.find(p => p.province_id == provId);
        setSelectedProvinceName(provObj ? provObj.province : '');
    };

    const handleCityChange = (e) => {
        const cityId = e.target.value;
        setSelectedCityId(cityId);
        const cityObj = cities.find(c => c.city_id == cityId);
        setSelectedCityName(cityObj ? (cityObj.type ? `${cityObj.type} ${cityObj.city_name}` : cityObj.city_name) : '');
    };

    const handleServiceSelect = (serviceName, costVal) => {
        setSelectedService(serviceName);
        setShippingCost(costVal);
    };

    // Move to next step validations
    const handleNextStep = (e) => {
        e.preventDefault();
        if (!buyerName || !buyerEmail || !buyerPhone || !address || !kelurahan || !kecamatan || !selectedProvinceId || !selectedCityId || !postalCode) {
            setErrorMessage('Silakan lengkapi seluruh kolom alamat pengiriman.');
            return;
        }
        setErrorMessage('');
        setCheckoutStep(2);
    };

    // Submit complete checkout — buat order dulu, lalu initiate Midtrans payment
    const handleSubmitCheckout = async () => {
        if (!selectedService) {
            setErrorMessage('Silakan pilih salah satu layanan pengiriman kurir.');
            return;
        }

        setSubmittingOrder(true);
        setErrorMessage('');

        const orderData = {
            buyer_name: buyerName,
            buyer_email: buyerEmail,
            buyer_phone: buyerPhone,
            address: address,
            kelurahan: kelurahan,
            kecamatan: kecamatan,
            latitude: latitude,
            longitude: longitude,
            province_id: parseInt(selectedProvinceId),
            province_name: selectedProvinceName,
            city_id: parseInt(selectedCityId),
            city_name: selectedCityName,
            courier: selectedCourier,
            shipping_service: selectedService,
            shipping_cost: shippingCost,
            weight: totalWeight,
            postal_code: postalCode,
            coupon_code: appliedCoupon ? appliedCoupon.code : null,
            payment_method: paymentMethod,
            bank_account_id: paymentMethod === 'manual_transfer' ? selectedBankAccountId : null,
            requested_shipping_date: requestedShippingDate || null,
            items: cartItems.map(i => ({
                variant_id: i.variant_id,
                quantity: i.quantity
            }))
        };

        try {
            // Step 1: Buat order (status: pending_payment)
            const orderRes = await axios.post('/checkout', orderData);

            if (!orderRes.data?.success) {
                setErrorMessage(orderRes.data?.message || 'Gagal memproses checkout.');
                setSubmittingOrder(false);
                return;
            }

            const orderId = orderRes.data.order_id;
            setSubmittingOrder(false);

            if (paymentMethod === 'manual_transfer') {
                localStorage.removeItem('ilook_cart');
                window.dispatchEvent(new Event('cart-updated'));
                router.get(route('storefront.order.pending', orderId));
                return;
            }

            setPaymentLoading(true);

            // Step 2: Ambil Snap Token dari Midtrans
            const paymentRes = await axios.post(`/orders/${orderId}/payment/initiate`);

            if (!paymentRes.data?.success) {
                // Jika Midtrans tidak terkonfigurasi (keys kosong), redirect ke halaman pending
                setPaymentLoading(false);
                localStorage.removeItem('ilook_cart');
                window.dispatchEvent(new Event('cart-updated'));
                router.get(route('storefront.order.pending', orderId));
                return;
            }

            const snapToken = paymentRes.data.snap_token;
            setPaymentLoading(false);

            // Step 3: Buka popup Midtrans Snap
            if (window.snap && snapToken) {
                // Hapus cart lebih awal agar tidak ter-double jika user navigate keluar
                localStorage.removeItem('ilook_cart');
                window.dispatchEvent(new Event('cart-updated'));

                window.snap.pay(snapToken, {
                    onSuccess: (result) => {
                        console.log('Payment success:', result);
                        router.get(route('storefront.order.success', orderId));
                    },
                    onPending: (result) => {
                        console.log('Payment pending:', result);
                        router.get(route('storefront.order.pending', orderId));
                    },
                    onError: (result) => {
                        console.error('Payment error:', result);
                        setErrorMessage('Pembayaran gagal. Silakan coba lagi atau pilih metode lain.');
                    },
                    onClose: () => {
                        console.log('Snap popup closed by user');
                        // Jika user tutup popup tanpa bayar, arahkan ke halaman pending
                        router.get(route('storefront.order.pending', orderId));
                    },
                });
            } else {
                // Snap.js belum load atau token tidak ada
                console.warn('Snap.js not loaded or token missing, redirecting to pending page');
                router.get(route('storefront.order.pending', orderId));
            }

        } catch (err) {
            console.error('Checkout error:', err);
            setErrorMessage(err.response?.data?.message || 'Terjadi kesalahan sistem saat checkout.');
            setSubmittingOrder(false);
            setPaymentLoading(false);
        }
    };

    const isProcessing = submittingOrder || paymentLoading;
    const payDisabled = isProcessing || (paymentMethod === 'manual_transfer' && !selectedBankAccountId);
    const payLabel = paymentLoading ? 'Menghubungkan...' : submittingOrder ? 'Memproses...' : paymentMethod === 'manual_transfer' ? 'Buat Pesanan (Transfer Manual)' : 'Bayar Sekarang';
    const itemCount = cartItems.reduce((acc, item) => acc + Number(item.quantity || 0), 0);

    const renderPayButton = (className) => (
        <Button
            type="button"
            size="lg"
            onClick={handleSubmitCheckout}
            disabled={payDisabled}
            className={cn('h-12 rounded-md text-xs font-semibold uppercase tracking-[0.14em]', className)}
        >
            {isProcessing && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{payLabel}</span>
            {!isProcessing && <ArrowRight className="h-4 w-4" />}
        </Button>
    );

    // Rendered twice (mobile <details> + desktop sticky aside), so it is a
    // render function rather than a component — avoids remounting inputs.
    const renderSummary = (idPrefix) => (
        <div className="space-y-5 text-sm">
            {/* Items */}
            <ul className="max-h-72 divide-y overflow-y-auto">
                {cartItems.map((item) => (
                    <li key={item.variant_id} className="flex items-center gap-3 py-3 first:pt-0">
                        <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-sm border">
                            <SmartImage src={sizedImage(item.image, 160)} alt={item.product_name} />
                            <span className="absolute right-0 top-0 min-w-[18px] bg-foreground px-1 text-center text-[10px] font-medium leading-[18px] text-background">
                                {item.quantity}
                            </span>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-foreground">{item.product_name}</p>
                            <p className="truncate text-xs text-muted-foreground">{item.variant_name} · {item.quantity} pcs</p>
                        </div>
                        <span className="shrink-0 text-sm text-foreground">{formatCurrency(item.price * item.quantity)}</span>
                    </li>
                ))}
            </ul>

            {/* Coupon */}
            <div className="space-y-2.5 border-t pt-5">
                <Label htmlFor={`${idPrefix}-coupon-code`} className={cn(labelClass, 'block')}>Kupon diskon</Label>
                {appliedCoupon ? (
                    <div className="flex items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-emerald-800">
                        <div className="flex items-center gap-2.5">
                            <Ticket className="h-4 w-4 shrink-0 text-emerald-700" />
                            <div>
                                <span className="block font-mono text-xs font-semibold tracking-wider">{appliedCoupon.code}</span>
                                <span className="block text-[11px] text-emerald-700">
                                    Kupon berhasil diterapkan (-{appliedCoupon.type === 'percentage' ? `${appliedCoupon.value}%` : formatCurrency(appliedCoupon.discount_amount)})
                                </span>
                            </div>
                        </div>
                        <Button
                            type="button"
                            variant="link"
                            onClick={handleRemoveCoupon}
                            className="h-auto p-0 text-xs font-medium text-red-700 underline-offset-4"
                        >
                            Hapus
                        </Button>
                    </div>
                ) : (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                        <Input
                            id={`${idPrefix}-coupon-code`}
                            type="text"
                            placeholder="Masukkan kode kupon"
                            value={couponCode}
                            onChange={e => setCouponCode(e.target.value.toUpperCase())}
                            className="h-10 flex-1 rounded-md bg-background font-mono text-base tracking-wider placeholder:font-sans placeholder:tracking-normal sm:text-sm"
                        />
                        <Button
                            type="submit"
                            variant="outline"
                            disabled={applyingCoupon || !couponCode}
                            className="h-10 min-w-[84px] rounded-md px-4 text-xs font-semibold uppercase tracking-[0.12em]"
                        >
                            {applyingCoupon ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Gunakan'}
                        </Button>
                    </form>
                )}
                {couponError && (
                    <p className="flex items-start gap-1.5 text-xs text-red-700">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{couponError}</span>
                    </p>
                )}

                {!appliedCoupon && availableCoupons && availableCoupons.length > 0 && (
                    <div className="space-y-2 pt-1">
                        <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Kupon tersedia</span>
                        <div className="flex flex-wrap gap-1.5">
                            {availableCoupons.map((coupon) => {
                                const isUsable = subtotal >= coupon.min_spend;
                                return (
                                    <button
                                        key={coupon.id}
                                        type="button"
                                        onClick={() => {
                                            if (isUsable) {
                                                applySelectedCoupon(coupon.code);
                                            } else {
                                                toast.info('Minimal Belanja Belum Terpenuhi', {
                                                    description: `Minimal belanja untuk menggunakan kupon ${coupon.code} adalah Rp${idNumber.format(coupon.min_spend)}.`,
                                                });
                                            }
                                        }}
                                        title={
                                            isUsable
                                                ? `Diskon ${coupon.type === 'percentage' ? `${coupon.value}%` : `Rp${idNumber.format(coupon.value)}`}`
                                                : `Minimal belanja Rp${idNumber.format(coupon.min_spend)}`
                                        }
                                        className={cn(
                                            'inline-flex items-center gap-1.5 rounded-sm border border-dashed px-2.5 py-1 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
                                            isUsable
                                                ? 'cursor-pointer border-brand/40 text-brand hover:bg-brand/5'
                                                : 'cursor-not-allowed border-border text-muted-foreground opacity-70'
                                        )}
                                    >
                                        <Tag className="h-3 w-3 shrink-0" />
                                        <span className="font-mono font-semibold tracking-wider">{coupon.code}</span>
                                        <span className="opacity-75">
                                            {coupon.type === 'percentage' ? `(-${coupon.value}%)` : '(-potongan)'}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Totals */}
            <dl className="space-y-2.5 border-t pt-5 text-muted-foreground">
                <div className="flex items-center justify-between">
                    <dt>Subtotal</dt>
                    <dd className="text-foreground">{formatCurrency(subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between">
                    <dt>Ongkos kirim</dt>
                    <dd className={shippingCost > 0 ? 'text-foreground' : 'text-xs'}>{shippingCost > 0 ? formatCurrency(shippingCost) : 'Pilih layanan...'}</dd>
                </div>
                {taxAmount > 0 && (
                    <div className="flex items-start justify-between gap-3">
                        <dt>
                            PPN {taxType === 'percentage' ? `(${taxValue}%)` : ''}
                            {taxChargedTo === 'seller' && <span className="block text-[11px]">Ditanggung seller</span>}
                        </dt>
                        <dd className={taxChargedTo === 'seller' ? 'line-through' : 'text-foreground'}>{formatCurrency(taxAmount)}</dd>
                    </div>
                )}
                {adminFee > 0 && (
                    <div className="flex items-start justify-between gap-3">
                        <dt>
                            Biaya admin {adminFeeType === 'percentage' ? `(${adminFeeValue}%)` : ''}
                            {adminFeeChargedTo === 'seller' && <span className="block text-[11px]">Ditanggung seller</span>}
                        </dt>
                        <dd className={adminFeeChargedTo === 'seller' ? 'line-through' : 'text-foreground'}>{formatCurrency(adminFee)}</dd>
                    </div>
                )}
                {couponDiscount > 0 && (
                    <div className="flex items-center justify-between text-emerald-700">
                        <dt>Potongan kupon</dt>
                        <dd>-{formatCurrency(couponDiscount)}</dd>
                    </div>
                )}
            </dl>

            <div className="flex items-baseline justify-between border-t pt-5">
                <span className="text-sm font-medium text-foreground">Total pembayaran</span>
                <span className="font-display text-2xl font-semibold text-foreground">{formatCurrency(finalTotal)}</span>
            </div>
        </div>
    );

    const errorAlert = errorMessage && (
        <Alert className="rounded-md border-brand/30 bg-brand/5 text-brand [&>svg]:text-brand">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">{errorMessage}</AlertDescription>
        </Alert>
    );

    const editAddressButton = (
        <Button
            type="button"
            variant="link"
            onClick={() => setCheckoutStep(1)}
            disabled={isProcessing}
            className="h-auto shrink-0 gap-1.5 p-0 text-xs text-muted-foreground underline-offset-4 hover:text-foreground"
        >
            <Pencil className="h-3.5 w-3.5" />
            Ubah
        </Button>
    );

    return (
        <StorefrontLayout>
            <Head title="Proses Checkout - iLook Fashion" />

            <PageHeader
                breadcrumbs={[
                    { label: 'Beranda', href: route('storefront.home') },
                    { label: 'Keranjang', href: route('storefront.cart') },
                    { label: 'Checkout' },
                ]}
                eyebrow="Checkout"
                title="Penyelesaian pesanan"
                description="Selesaikan detail pengiriman & metode pembayaran Anda."
            />

            <Container className={cn('py-8 md:py-12', cartItems.length > 0 && 'pb-36 lg:pb-12')}>
                {cartItems.length === 0 ? (
                    <div className="mx-auto max-w-md space-y-5 rounded-md border px-6 py-14 text-center">
                        {errorAlert}
                        <p className="font-display text-2xl font-medium text-foreground">Keranjang belanja Anda kosong.</p>
                        <Button asChild size="lg" className="rounded-md text-xs font-semibold uppercase tracking-[0.14em]">
                            <Link href={route('storefront.home')}>Belanja Sekarang</Link>
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
                        {/* MOBILE: collapsible order summary */}
                        <details className="group rounded-md border bg-card lg:hidden">
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                                <span className="flex items-center gap-2 text-sm text-foreground">
                                    Ringkasan pesanan
                                    <span className="text-muted-foreground">({itemCount} item)</span>
                                    <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
                                </span>
                                <span className="font-display text-xl font-semibold text-foreground">{formatCurrency(finalTotal)}</span>
                            </summary>
                            <div className="border-t px-5 py-5">{renderSummary('mobile')}</div>
                        </details>

                        {/* LEFT COLUMN: numbered sections */}
                        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
                            {errorAlert}

                            {checkoutStep === 1 ? (
                                <form id="checkout-address-form" onSubmit={handleNextStep} className="space-y-5">
                                    {/* 1. Buyer info */}
                                    <CheckoutSection number={1} title="Informasi pembeli" description="Kami mengirim notifikasi pesanan ke email & nomor ini.">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="buyer-name" className={labelClass}>Nama penerima</Label>
                                                <Input
                                                    id="buyer-name"
                                                    type="text"
                                                    required
                                                    autoComplete="name"
                                                    value={buyerName}
                                                    onChange={e => setBuyerName(e.target.value)}
                                                    className={fieldClass}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="buyer-phone" className={labelClass}>Nomor HP / WA</Label>
                                                <Input
                                                    id="buyer-phone"
                                                    type="text"
                                                    required
                                                    autoComplete="tel"
                                                    placeholder="Contoh: 0812XXXXXXXX"
                                                    value={buyerPhone}
                                                    onChange={e => setBuyerPhone(e.target.value)}
                                                    className={fieldClass}
                                                />
                                            </div>
                                            <div className="space-y-2 sm:col-span-2">
                                                <Label htmlFor="buyer-email" className={labelClass}>Email pembeli (informasi notifikasi)</Label>
                                                <Input
                                                    id="buyer-email"
                                                    type="email"
                                                    required
                                                    autoComplete="email"
                                                    value={buyerEmail}
                                                    onChange={e => setBuyerEmail(e.target.value)}
                                                    className={fieldClass}
                                                />
                                            </div>
                                        </div>
                                    </CheckoutSection>

                                    {/* 2. Shipping address */}
                                    <CheckoutSection number={2} title="Alamat pengiriman">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            {/* Map pin (lazy) */}
                                            <div className="sm:col-span-2">
                                                {showMap ? (
                                                    <Suspense fallback={<Skeleton className="h-72 w-full rounded-md" />}>
                                                        <AddressMapPicker
                                                            latitude={latitude}
                                                            longitude={longitude}
                                                            onLocationSelect={handleMapLocationSelect}
                                                        />
                                                    </Suspense>
                                                ) : (
                                                    <div className="flex flex-col gap-3 rounded-md border border-dashed px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                                                        <div className="flex items-start gap-2.5 text-sm">
                                                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                                            <div>
                                                                <p className="text-foreground">Titik lokasi (opsional)</p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {latitude != null && longitude != null
                                                                        ? `Tersimpan: ${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`
                                                                        : 'Bantu kurir menemukan alamat Anda dengan tepat.'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => setShowMap(true)}
                                                            className="h-9 shrink-0 rounded-md text-xs"
                                                        >
                                                            <MapPin className="h-3.5 w-3.5" />
                                                            {latitude != null && longitude != null ? 'Ubah titik di peta' : 'Pilih titik di peta'}
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="space-y-2 sm:col-span-2">
                                                <Label htmlFor="buyer-address" className={labelClass}>Alamat lengkap</Label>
                                                <Textarea
                                                    id="buyer-address"
                                                    rows="3"
                                                    required
                                                    autoComplete="street-address"
                                                    placeholder="Tuliskan nama jalan, nomor rumah, RT/RW..."
                                                    value={address}
                                                    onChange={e => setAddress(e.target.value)}
                                                    className="rounded-md bg-background text-base sm:text-sm"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="buyer-kelurahan" className={labelClass}>Kelurahan / Desa</Label>
                                                <Input
                                                    id="buyer-kelurahan"
                                                    type="text"
                                                    required
                                                    placeholder="Contoh: Kebon Jeruk"
                                                    value={kelurahan}
                                                    onChange={e => setKelurahan(e.target.value)}
                                                    className={fieldClass}
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="buyer-kecamatan" className={labelClass}>Kecamatan</Label>
                                                <Input
                                                    id="buyer-kecamatan"
                                                    type="text"
                                                    required
                                                    placeholder="Contoh: Kebon Jeruk"
                                                    value={kecamatan}
                                                    onChange={e => setKecamatan(e.target.value)}
                                                    className={fieldClass}
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="buyer-province" className={labelClass}>Provinsi</Label>
                                                <NativeSelect
                                                    id="buyer-province"
                                                    required
                                                    value={selectedProvinceId}
                                                    onChange={handleProvinceChange}
                                                    className={fieldClass}
                                                >
                                                    <option value="">Pilih Provinsi</option>
                                                    {provinces.map(p => (
                                                        <option key={p.province_id} value={p.province_id}>{p.province}</option>
                                                    ))}
                                                </NativeSelect>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="buyer-city" className={labelClass}>Kota / Kabupaten</Label>
                                                <NativeSelect
                                                    id="buyer-city"
                                                    required
                                                    disabled={!selectedProvinceId || loadingCities}
                                                    value={selectedCityId}
                                                    onChange={handleCityChange}
                                                    className={cn(fieldClass, 'disabled:opacity-50')}
                                                >
                                                    <option value="">{loadingCities ? 'Memuat kota...' : 'Pilih Kota'}</option>
                                                    {cities.map(c => (
                                                        <option key={c.city_id} value={c.city_id}>{c.type ? `${c.type} ${c.city_name}` : c.city_name}</option>
                                                    ))}
                                                </NativeSelect>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="buyer-postal" className={labelClass}>Kode pos</Label>
                                                <Input
                                                    id="buyer-postal"
                                                    type="text"
                                                    required
                                                    inputMode="numeric"
                                                    autoComplete="postal-code"
                                                    value={postalCode}
                                                    onChange={e => setPostalCode(e.target.value)}
                                                    className={fieldClass}
                                                />
                                            </div>
                                        </div>

                                        <Button
                                            type="submit"
                                            size="lg"
                                            className="mt-6 h-12 w-full rounded-md text-xs font-semibold uppercase tracking-[0.14em]"
                                        >
                                            <span>Pilih metode pengiriman</span>
                                            <ArrowRight className="h-4 w-4" />
                                        </Button>
                                    </CheckoutSection>
                                </form>
                            ) : (
                                <>
                                    {/* 1. Buyer info (completed) */}
                                    <CheckoutSection number={1} title="Informasi pembeli" action={editAddressButton}>
                                        <div className="space-y-0.5 text-sm">
                                            <p className="text-foreground">{buyerName}</p>
                                            <p className="text-muted-foreground">{buyerPhone} · {buyerEmail}</p>
                                        </div>
                                    </CheckoutSection>

                                    {/* 2. Address (completed) */}
                                    <CheckoutSection number={2} title="Alamat pengiriman" action={editAddressButton}>
                                        <div className="flex items-start gap-2.5 text-sm">
                                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                            <div className="space-y-0.5 leading-relaxed">
                                                <p className="text-foreground">{address}</p>
                                                <p className="text-muted-foreground">
                                                    {kelurahan}, {kecamatan}, {selectedCityName}, {selectedProvinceName} {postalCode}
                                                </p>
                                            </div>
                                        </div>
                                    </CheckoutSection>
                                </>
                            )}

                            {/* 3. Shipping & schedule */}
                            {checkoutStep === 2 ? (
                                <CheckoutSection number={3} title="Pengiriman & jadwal">
                                    <div className="space-y-6">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="courier-select" className={labelClass}>Pilih ekspedisi</Label>
                                                <NativeSelect
                                                    id="courier-select"
                                                    value={selectedCourier}
                                                    onChange={e => setSelectedCourier(e.target.value)}
                                                    className={fieldClass}
                                                >
                                                    {activeCouriers.map(courier => (
                                                        <option key={courier} value={courier}>{courier.toUpperCase()}</option>
                                                    ))}
                                                </NativeSelect>
                                            </div>
                                            <div className="flex flex-col justify-center gap-0.5 rounded-md bg-secondary px-4 py-3 text-xs">
                                                <span className="text-muted-foreground">Tujuan: {selectedCityName}, {selectedProvinceName}</span>
                                                <span className="text-foreground">Total berat: {(totalWeight / 1000).toFixed(2)} kg</span>
                                            </div>
                                        </div>

                                        {/* Rate options */}
                                        {loadingShipping ? (
                                            <div className="space-y-2.5">
                                                <p className="text-center text-xs text-muted-foreground">Menghitung tarif ongkos kirim real-time...</p>
                                                <Skeleton className="h-14 w-full rounded-md" />
                                                <Skeleton className="h-14 w-full rounded-md" />
                                            </div>
                                        ) : shippingServices.length === 0 ? (
                                            <div className="rounded-md border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                                                Tidak ada layanan pengiriman aktif untuk kurir {selectedCourier.toUpperCase()}. Coba ganti kurir lain.
                                            </div>
                                        ) : (
                                            <RadioGroup
                                                value={selectedService}
                                                onValueChange={(val) => {
                                                    const rate = shippingServices.find(r => r.service === val);
                                                    if (rate) handleServiceSelect(rate.service, rate.cost[0].value);
                                                }}
                                                className="gap-2"
                                            >
                                                {shippingServices.map((rate, idx) => {
                                                    const costValue = rate.cost[0].value;
                                                    const isChecked = selectedService === rate.service;
                                                    const itemId = `shipping-service-${idx}`;
                                                    return (
                                                        <Label key={idx} htmlFor={itemId} className={selectableRow(isChecked)}>
                                                            <div className="flex items-center gap-3">
                                                                <RadioGroupItem value={rate.service} id={itemId} />
                                                                <div>
                                                                    <span className="block text-sm font-medium text-foreground">{selectedCourier.toUpperCase()} {rate.service}</span>
                                                                    <span className="mt-0.5 block text-xs text-muted-foreground">{rate.description} · Est. tiba {rate.cost[0].etd || '-'} hari</span>
                                                                </div>
                                                            </div>
                                                            <span className="shrink-0 text-sm text-foreground">{formatCurrency(costValue)}</span>
                                                        </Label>
                                                    );
                                                })}
                                            </RadioGroup>
                                        )}

                                        {/* Requested shipping date */}
                                        <div className="space-y-3 border-t pt-6">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
                                                <Label htmlFor="requested-shipping-date" className={labelClass}>
                                                    Ingin dikirim kapan?
                                                    <span className="ml-1 font-normal text-muted-foreground">(opsional)</span>
                                                </Label>
                                                <Badge variant={cartType === 'pre_order' ? 'warning' : 'success'} className="ml-auto rounded-sm text-[11px] font-medium">
                                                    {cartType === 'pre_order' ? 'Pre-Order' : 'Ready Stock'}
                                                </Badge>
                                            </div>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {cartType === 'pre_order'
                                                    ? 'Produk ini adalah Pre-Order. Pengiriman dapat dipilih mulai hari ke-15 (H+15) hingga 30 hari ke depan.'
                                                    : 'Produk Ready Stock. Pengiriman dapat dipilih untuk besok (H+1).'}
                                            </p>
                                            <Input
                                                type="date"
                                                id="requested-shipping-date"
                                                value={requestedShippingDate}
                                                min={dateBounds.min}
                                                max={dateBounds.max}
                                                onChange={e => setRequestedShippingDate(e.target.value)}
                                                className={cn(fieldClass, 'w-full sm:w-64')}
                                            />
                                            {requestedShippingDate && (
                                                <p className="flex items-center gap-1.5 text-xs text-emerald-700">
                                                    <Check className="h-3.5 w-3.5 shrink-0" />
                                                    Tanggal dipilih: {new Date(requestedShippingDate + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </CheckoutSection>
                            ) : (
                                <CheckoutSection number={3} title="Pengiriman & jadwal" locked>
                                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Lock className="h-3.5 w-3.5" />
                                        Lengkapi alamat pengiriman untuk melihat opsi kurir.
                                    </p>
                                </CheckoutSection>
                            )}

                            {/* 4. Payment */}
                            {checkoutStep === 2 ? (
                                <CheckoutSection number={4} title="Pembayaran">
                                    <div className="space-y-5">
                                        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="gap-2">
                                            {PAYMENT_TYPES.map((opt) => {
                                                const itemId = `payment-method-${opt.value}`;
                                                return (
                                                    <Label key={opt.value} htmlFor={itemId} className={selectableRow(paymentMethod === opt.value)}>
                                                        <div className="flex items-center gap-3">
                                                            <RadioGroupItem value={opt.value} id={itemId} />
                                                            <div>
                                                                <span className="block text-sm font-medium text-foreground">{opt.label}</span>
                                                                <span className="mt-0.5 block text-xs text-muted-foreground">{opt.desc}</span>
                                                            </div>
                                                        </div>
                                                        <opt.icon className="h-5 w-5 shrink-0 text-muted-foreground" />
                                                    </Label>
                                                );
                                            })}
                                        </RadioGroup>

                                        {paymentMethod === 'midtrans' ? (
                                            <div className="space-y-4">
                                                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-4">
                                                    {PAYMENT_METHODS.map((method, idx) => (
                                                        <div key={idx} className="flex flex-col gap-1 bg-card p-3">
                                                            <method.icon className="h-4 w-4 text-foreground" />
                                                            <span className="text-xs font-medium text-foreground">{method.label}</span>
                                                            <span className="text-[11px] leading-snug text-muted-foreground">{method.desc}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="flex items-start gap-2.5 rounded-md bg-secondary px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                                                    <Shield className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
                                                    <span>Pembayaran diproses secara aman oleh <strong className="font-medium text-foreground">Midtrans</strong> — tersertifikasi PCI DSS. Data kartu tidak pernah menyentuh server iLook Fashion.</span>
                                                </div>
                                                <p className="text-xs leading-relaxed text-muted-foreground">
                                                    Klik <strong className="font-medium text-foreground">"Bayar Sekarang"</strong> untuk melanjutkan ke halaman pembayaran Midtrans. Pilih metode pembayaran favorit Anda di popup yang muncul.
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="space-y-3">
                                                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Pilih rekening tujuan transfer</p>
                                                {bankAccounts.length === 0 ? (
                                                    <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                                                        Belum ada rekening transfer manual yang aktif. Silakan hubungi admin toko.
                                                    </div>
                                                ) : (
                                                    <RadioGroup
                                                        value={selectedBankAccountId != null ? String(selectedBankAccountId) : ''}
                                                        onValueChange={(val) => {
                                                            const bank = bankAccounts.find(b => String(b.id) === val);
                                                            if (bank) setSelectedBankAccountId(bank.id);
                                                        }}
                                                        className="gap-2"
                                                    >
                                                        {bankAccounts.map((bank) => {
                                                            const itemId = `bank-account-${bank.id}`;
                                                            return (
                                                                <Label key={bank.id} htmlFor={itemId} className={selectableRow(selectedBankAccountId === bank.id)}>
                                                                    <div className="flex items-center gap-3">
                                                                        <RadioGroupItem value={String(bank.id)} id={itemId} />
                                                                        <div>
                                                                            <span className="block text-sm font-medium text-foreground">{bank.bank_name}</span>
                                                                            <span className="mt-0.5 block text-xs text-muted-foreground">
                                                                                No. Rek: <span className="font-mono text-foreground">{bank.account_number}</span> · a/n {bank.account_holder}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                    <Building2 className="h-5 w-5 shrink-0 text-muted-foreground" />
                                                                </Label>
                                                            );
                                                        })}
                                                    </RadioGroup>
                                                )}
                                                <p className="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
                                                    Setelah membuat pesanan, silakan transfer ke rekening yang dipilih di atas lalu unggah bukti transfer di halaman detail pesanan. Admin akan memverifikasi pesanan Anda.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </CheckoutSection>
                            ) : (
                                <CheckoutSection number={4} title="Pembayaran" locked>
                                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Lock className="h-3.5 w-3.5" />
                                        Metode pembayaran tersedia setelah alamat lengkap.
                                    </p>
                                </CheckoutSection>
                            )}
                        </div>

                        {/* DESKTOP: sticky order summary */}
                        <aside className="hidden lg:col-span-5 lg:block xl:col-span-4 lg:sticky lg:top-[calc(var(--sf-header-h)+24px)]">
                            <div className="rounded-md border bg-card p-6">
                                <h2 className="mb-5 font-display text-2xl font-medium text-foreground">Ringkasan pesanan</h2>
                                {renderSummary('desktop')}
                                <div className="mt-6 space-y-3">
                                    {checkoutStep === 2 ? (
                                        <>
                                            {errorMessage && <p className="text-xs text-brand">{errorMessage}</p>}
                                            {renderPayButton('w-full')}
                                        </>
                                    ) : (
                                        <Button
                                            type="submit"
                                            form="checkout-address-form"
                                            size="lg"
                                            variant="outline"
                                            className="h-12 w-full rounded-md text-xs font-semibold uppercase tracking-[0.14em]"
                                        >
                                            <span>Lanjut ke pengiriman</span>
                                            <ArrowRight className="h-4 w-4" />
                                        </Button>
                                    )}
                                    <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                                        <Shield className="h-3 w-3" />
                                        <span>Secured by <strong className="font-medium">Midtrans</strong></span>
                                    </p>
                                </div>
                            </div>
                        </aside>
                    </div>
                )}
            </Container>

            {/* MOBILE: fixed pay bar above the layout's bottom tab bar */}
            {cartItems.length > 0 && (
                <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t bg-background md:bottom-0 lg:hidden">
                    <div className="mx-auto flex max-w-[1320px] items-center gap-4 px-4 py-3 sm:px-6">
                        <div className="min-w-0 flex-1">
                            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Total</p>
                            <p className="truncate font-display text-xl font-semibold leading-tight text-foreground">{formatCurrency(finalTotal)}</p>
                            {checkoutStep === 2 && errorMessage && (
                                <p className="truncate text-[11px] text-brand">{errorMessage}</p>
                            )}
                        </div>
                        {checkoutStep === 2 ? (
                            renderPayButton('shrink-0 px-5')
                        ) : (
                            <Button
                                type="submit"
                                form="checkout-address-form"
                                size="lg"
                                className="h-12 shrink-0 rounded-md px-5 text-xs font-semibold uppercase tracking-[0.14em]"
                            >
                                Lanjut
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>
            )}

            {/* Coupon warning dialog (replaces SweetAlert2) */}
            <AlertDialog open={!!couponNotice} onOpenChange={(open) => { if (!open) setCouponNotice(null); }}>
                <AlertDialogContent className="rounded-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2 font-display text-2xl font-medium">
                            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
                            {couponNotice?.title}
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-sm leading-relaxed">
                            {couponNotice?.text}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction className="rounded-md px-6 text-xs font-semibold uppercase tracking-[0.14em]">
                            {couponNotice?.confirmText || 'OK'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </StorefrontLayout>
    );
}
