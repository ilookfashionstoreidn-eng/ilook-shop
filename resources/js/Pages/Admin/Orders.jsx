import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import {
    Search,
    ReceiptText,
    X,
    Eye,
    Truck,
    Printer,
    CornerUpLeft,
    CheckCircle,
    Package,
    ShieldCheck,
    Ban,
    RefreshCw,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Badge } from '@/Components/ui/badge';
import { Card, CardContent } from '@/Components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import {
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
} from '@/Components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/Components/ui/dialog';
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogCancel,
    AlertDialogAction,
} from '@/Components/ui/alert-dialog';

export default function Orders({ orders, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [activeTab, setActiveTab] = useState(filters.status || 'all');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isResiOpen, setIsResiOpen] = useState(false);
    const [syncingGinee, setSyncingGinee] = useState(false);
    // Pending confirmation for destructive / important status changes ({ title, description, actionLabel, variant, onConfirm })
    const [confirmAction, setConfirmAction] = useState(null);

    const handleSyncGinee = (orderId) => {
        setSyncingGinee(true);
        router.post(route('admin.orders.sync-ginee', orderId), {}, {
            onSuccess: (page) => {
                setSyncingGinee(false);
                // Refresh modal data with updated order
                const updatedOrder = page.props.orders.data.find(o => o.id === orderId);
                setSelectedOrder(updatedOrder || null);
            },
            onError: () => {
                setSyncingGinee(false);
            },
            onFinish: () => {
                setSyncingGinee(false);
            }
        });
    };

    // Form for resi input
    const resiForm = useForm({
        tracking_number: ''
    });

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(val);
    };

    const tabs = [
        { id: 'all', name: 'Semua' },
        { id: 'pending_payment', name: 'Pending' },
        { id: 'paid', name: 'Lunas' },
        { id: 'processing', name: 'Diproses' },
        { id: 'shipped', name: 'Dikirim' },
        { id: 'delivered', name: 'Selesai' },
        { id: 'cancelled', name: 'Batal' },
        { id: 'returned', name: 'Retur' }
    ];

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleApplyFilters = (status = activeTab) => {
        router.get(route('admin.orders'), {
            search: searchTerm,
            status: status
        }, { preserveState: true });
    };

    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        handleApplyFilters(tabId);
    };

    const handleResetSearch = () => {
        setSearchTerm('');
        router.get(route('admin.orders'), { status: activeTab });
    };

    const openDetailsModal = (order) => {
        setSelectedOrder(order);
        setIsDetailsOpen(true);
    };

    const handleUpdateStatus = (orderId, nextStatus, nextPaymentStatus = null) => {
        router.put(route('admin.orders.update-status', orderId), {
            status: nextStatus,
            payment_status: nextPaymentStatus
        }, {
            onSuccess: (page) => {
                // If modal is open, refresh the selectedOrder data
                if (selectedOrder && selectedOrder.id === orderId) {
                    const updatedOrder = page.props.orders.data.find(o => o.id === orderId);
                    setSelectedOrder(updatedOrder || null);
                }
            }
        });
    };

    const openResiModal = (order) => {
        setSelectedOrder(order);
        resiForm.setData('tracking_number', order.shipping?.tracking_number || '');
        setIsResiOpen(true);
    };

    const handleSaveResi = (e) => {
        e.preventDefault();
        resiForm.put(route('admin.orders.update-resi', selectedOrder.id), {
            onSuccess: (page) => {
                setIsResiOpen(false);
                // Refresh order modal data
                const updatedOrder = page.props.orders.data.find(o => o.id === selectedOrder.id);
                setSelectedOrder(updatedOrder || null);
            }
        });
    };

    const getStatusVariant = (status) => {
        switch (status) {
            case 'pending_payment': return 'warning';
            case 'paid': return 'info';
            case 'processing': return 'indigo';
            case 'shipped': return 'cyan';
            case 'delivered': return 'success';
            case 'cancelled': return 'danger';
            case 'returned': return 'purple';
            default: return 'muted';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'pending_payment': return 'Menunggu Pembayaran';
            case 'paid': return 'Lunas (Menunggu Proses)';
            case 'processing': return 'Sedang Diproses';
            case 'shipped': return 'Sedang Dikirim';
            case 'delivered': return 'Selesai (Diterima)';
            case 'cancelled': return 'Dibatalkan';
            case 'returned': return 'Barang Diretur';
            default: return status;
        }
    };

    return (
        <AdminLayout>
            <Head title="Kelola Pesanan Masuk" />

            <div className="flex flex-col gap-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Daftar Pesanan Toko</h1>
                    <p className="text-muted-foreground text-sm mt-0.5 font-medium">Validasi status pembayaran, input nomor resi, lacak status pengiriman Raja Ongkir, dan cetak invoice.</p>
                </div>

                {/* Status Tabs */}
                <Tabs value={activeTab} onValueChange={handleTabChange} activationMode="manual">
                    <div className="overflow-x-auto no-scrollbar">
                        <TabsList>
                            {tabs.map(tab => (
                                <TabsTrigger key={tab.id} value={tab.id} className="text-xs">
                                    {tab.name}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </div>
                </Tabs>

                {/* Filters Search Bar */}
                <Card>
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Cari nomor order/invoice, nama penerima, no handphone..."
                                value={searchTerm}
                                onChange={handleSearchChange}
                                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                                className="pl-9 pr-9"
                            />
                            {searchTerm && (
                                <button onClick={handleResetSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                        <Button variant="outline" onClick={() => handleApplyFilters()}>
                            Cari
                        </Button>
                    </CardContent>
                </Card>

                {/* Orders List Table */}
                <Card className="overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="px-6">No. Invoice</TableHead>
                                <TableHead className="px-6">Tanggal Order</TableHead>
                                <TableHead className="px-6">Penerima</TableHead>
                                <TableHead className="px-6">Metode Bayar</TableHead>
                                <TableHead className="px-6">Total</TableHead>
                                <TableHead className="px-6">Status Pesanan</TableHead>
                                <TableHead className="px-6">Status Bayar</TableHead>
                                <TableHead className="px-6 text-right">Detail</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {orders.data.length === 0 ? (
                                <TableRow className="hover:bg-transparent">
                                    <TableCell colSpan="8" className="px-6 py-8 text-center text-muted-foreground font-medium">
                                        Tidak ada pesanan ditemukan.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                orders.data.map((order) => (
                                    <TableRow key={order.id}>
                                        <TableCell className="px-6 py-4">
                                            <button
                                                onClick={() => openDetailsModal(order)}
                                                className="font-mono font-bold text-emerald-600 hover:text-emerald-700 hover:underline underline-offset-2 text-left"
                                            >
                                                {order.order_number}
                                            </button>
                                        </TableCell>
                                        <TableCell className="px-6 py-4 text-muted-foreground text-xs">
                                            {new Date(order.created_at).toLocaleDateString('id-ID', {
                                                day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                            })}
                                        </TableCell>
                                        <TableCell className="px-6 py-4 font-medium text-foreground">
                                            {order.shipping?.recipient_name || order.user?.name || '-'}
                                        </TableCell>
                                        <TableCell className="px-6 py-4 text-muted-foreground text-xs">
                                            {order.payment_method === 'manual_transfer'
                                                ? `Transfer Manual${order.bank_account ? ` (${order.bank_account.bank_name})` : ''}`
                                                : (order.payment_method || '-')}
                                        </TableCell>
                                        <TableCell className="px-6 py-4 font-semibold text-foreground whitespace-nowrap">
                                            {formatCurrency(order.total_amount)}
                                        </TableCell>
                                        <TableCell className="px-6 py-4">
                                            <Badge variant={getStatusVariant(order.status)} className="whitespace-nowrap">
                                                {getStatusLabel(order.status)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="px-6 py-4">
                                            {order.payment_status === 'paid' && (
                                                <Badge variant="success">Lunas</Badge>
                                            )}
                                            {order.payment_status === 'unpaid' && (
                                                <Badge variant="warning">Belum</Badge>
                                            )}
                                            {order.payment_status === 'failed' && (
                                                <Badge variant="danger">Gagal</Badge>
                                            )}
                                            {order.payment_status === 'expired' && (
                                                <Badge variant="muted">Kedaluwarsa</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="px-6 py-4 text-right">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => openDetailsModal(order)}
                                            >
                                                <Eye />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </Card>
            </div>

            {/* ORDER DETAILS MODAL */}
            <Dialog open={isDetailsOpen && !!selectedOrder} onOpenChange={setIsDetailsOpen}>
                <DialogContent className="sm:max-w-3xl flex flex-col max-h-[85vh] overflow-hidden gap-0">
                    {selectedOrder && (
                        <>
                            <DialogHeader className="flex-row items-center justify-between space-y-0 border-b pb-4 mb-4 pr-8">
                                <div className="space-y-1">
                                    <DialogTitle className="text-lg">Detail Pesanan</DialogTitle>
                                    <DialogDescription className="text-xs font-mono">INVOICE: {selectedOrder.order_number}</DialogDescription>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleSyncGinee(selectedOrder.id)}
                                        disabled={syncingGinee}
                                    >
                                        <RefreshCw className={syncingGinee ? 'animate-spin' : ''} />
                                        <span>{syncingGinee ? 'Syncing...' : 'Sync Ginee'}</span>
                                    </Button>
                                    <Button variant="outline" size="sm" asChild>
                                        <a
                                            href={route('admin.orders.invoice', selectedOrder.id)}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <Printer />
                                            <span>Invoice</span>
                                        </a>
                                    </Button>
                                </div>
                            </DialogHeader>

                            {/* Scroll Content */}
                            <div className="flex-1 overflow-y-auto space-y-6 pr-1 text-sm">
                                {/* Workflow Actions Banner */}
                                <div className="p-4 rounded-lg border bg-muted/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <span className="text-xs text-muted-foreground font-semibold uppercase">Status Saat Ini:</span>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <Badge variant={getStatusVariant(selectedOrder.status)}>
                                                {getStatusLabel(selectedOrder.status)}
                                            </Badge>
                                            {selectedOrder.shipping?.tracking_number && (
                                                <span className="text-xs text-muted-foreground font-mono">RESI: {selectedOrder.shipping.tracking_number}</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Dynamic transition buttons */}
                                    <div className="flex flex-wrap items-center gap-2">
                                        {selectedOrder.status === 'paid' && (
                                            <Button
                                                size="sm"
                                                onClick={() => handleUpdateStatus(selectedOrder.id, 'processing')}
                                                className="bg-indigo-600 hover:bg-indigo-700 text-white"
                                            >
                                                <Package />
                                                Proses Pesanan
                                            </Button>
                                        )}

                                        {selectedOrder.status === 'processing' && (
                                            <Button
                                                size="sm"
                                                variant="success"
                                                onClick={() => openResiModal(selectedOrder)}
                                            >
                                                <Truck />
                                                Kirim & Input Resi
                                            </Button>
                                        )}

                                        {selectedOrder.status === 'shipped' && (
                                            <Button
                                                size="sm"
                                                variant="success"
                                                onClick={() => handleUpdateStatus(selectedOrder.id, 'delivered')}
                                            >
                                                <ShieldCheck />
                                                Selesaikan Pesanan
                                            </Button>
                                        )}

                                        {['pending_payment', 'paid', 'processing'].includes(selectedOrder.status) && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => {
                                                    const orderId = selectedOrder.id;
                                                    setConfirmAction({
                                                        title: 'Batalkan Pesanan',
                                                        description: 'Apakah Anda yakin ingin membatalkan pesanan ini? Stok akan otomatis dikembalikan ke inventori.',
                                                        actionLabel: 'Batalkan Pesanan',
                                                        variant: 'destructive',
                                                        onConfirm: () => handleUpdateStatus(orderId, 'cancelled', 'failed'),
                                                    });
                                                }}
                                                className="border-red-200 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700"
                                            >
                                                <Ban />
                                                Batalkan Pesanan
                                            </Button>
                                        )}

                                        {selectedOrder.status === 'delivered' && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleUpdateStatus(selectedOrder.id, 'returned')}
                                                className="border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 hover:text-purple-800"
                                            >
                                                <CornerUpLeft />
                                                Ajukan Retur
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Two Column details grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Buyer Details Card */}
                                    <Card className="shadow-none">
                                        <CardContent className="p-4 space-y-3">
                                            <h3 className="font-semibold text-foreground border-b pb-2">Informasi Pembeli</h3>
                                            <div className="space-y-1">
                                                <div><span className="text-muted-foreground text-xs">Penerima:</span> <span className="font-semibold">{selectedOrder.shipping?.recipient_name || selectedOrder.user?.name}</span></div>
                                                <div><span className="text-muted-foreground text-xs">Handphone:</span> <span>{selectedOrder.shipping?.phone || selectedOrder.user?.phone}</span></div>
                                                <div><span className="text-muted-foreground text-xs">Email:</span> <span>{selectedOrder.user?.email || '-'}</span></div>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    {/* Shipping Details Card */}
                                    <Card className="shadow-none">
                                        <CardContent className="p-4 space-y-3">
                                            <h3 className="font-semibold text-foreground border-b pb-2">Alamat Pengiriman (Raja Ongkir)</h3>
                                            <div className="space-y-1 text-xs text-muted-foreground">
                                                <p className="font-medium text-foreground">{selectedOrder.shipping?.recipient_name}</p>
                                                <p>{selectedOrder.shipping?.address}</p>
                                                {(selectedOrder.shipping?.kelurahan || selectedOrder.shipping?.kecamatan) && (
                                                    <p>{[selectedOrder.shipping?.kelurahan, selectedOrder.shipping?.kecamatan].filter(Boolean).join(', ')}</p>
                                                )}
                                                <p>{selectedOrder.shipping?.city}, {selectedOrder.shipping?.province} - {selectedOrder.shipping?.postal_code}</p>
                                                {selectedOrder.shipping?.latitude && selectedOrder.shipping?.longitude && (
                                                    <a
                                                        href={`https://www.openstreetmap.org/?mlat=${selectedOrder.shipping.latitude}&mlon=${selectedOrder.shipping.longitude}#map=17/${selectedOrder.shipping.latitude}/${selectedOrder.shipping.longitude}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-block text-emerald-600 font-semibold underline underline-offset-2"
                                                    >
                                                        Lihat di Peta
                                                    </a>
                                                )}
                                                <p className="pt-2 font-semibold uppercase">Kurir: {selectedOrder.shipping?.courier?.toUpperCase()} ({selectedOrder.shipping?.service})</p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>

                                {/* Payment details grid (for manual transfer / proof) */}
                                {selectedOrder.payment_method === 'manual_transfer' && (
                                    <Card className="shadow-none">
                                        <CardContent className="p-4 space-y-4">
                                            <h3 className="font-semibold text-foreground border-b pb-2">Informasi Pembayaran Manual</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="space-y-1.5 text-xs">
                                                    <p><span className="text-muted-foreground">Metode:</span> <span className="font-bold text-foreground">Transfer Bank Manual</span></p>
                                                    {selectedOrder.bank_account ? (
                                                        <>
                                                            <p><span className="text-muted-foreground">Bank Tujuan:</span> <span className="font-bold text-foreground">{selectedOrder.bank_account.bank_name}</span></p>
                                                            <p><span className="text-muted-foreground">No. Rekening:</span> <span className="font-mono font-bold text-foreground">{selectedOrder.bank_account.account_number}</span></p>
                                                            <p><span className="text-muted-foreground">Atas Nama:</span> <span className="font-bold text-foreground">{selectedOrder.bank_account.account_holder}</span></p>
                                                        </>
                                                    ) : (
                                                        <p className="text-destructive font-semibold">Rekening tujuan tidak ditemukan</p>
                                                    )}
                                                    <p className="pt-1.5 border-t">
                                                        <span className="text-muted-foreground">Status Pembayaran:</span>&nbsp;
                                                        <span className={`font-bold ${selectedOrder.payment_status === 'paid' ? 'text-green-600' : 'text-amber-600'}`}>
                                                            {selectedOrder.payment_status === 'paid' ? 'LUNAS (TERVERIFIKASI)' : 'MENUNGGU VERIFIKASI'}
                                                        </span>
                                                    </p>
                                                </div>

                                                <div className="space-y-2">
                                                    <span className="text-xs font-semibold text-muted-foreground uppercase block">Bukti Transfer:</span>
                                                    {selectedOrder.payment_proof ? (
                                                        <div className="space-y-2">
                                                            <div className="border rounded-lg overflow-hidden max-w-[250px] bg-background shadow-sm">
                                                                <a href={selectedOrder.payment_proof} target="_blank" rel="noreferrer">
                                                                    <img
                                                                        src={selectedOrder.payment_proof}
                                                                        alt="Bukti Transfer"
                                                                        className="w-full max-h-40 object-contain hover:scale-105 transition-transform duration-300"
                                                                    />
                                                                </a>
                                                            </div>
                                                            <a
                                                                href={selectedOrder.payment_proof}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold inline-block hover:underline"
                                                            >
                                                                Lihat File Asli (Unduh/Buka Tab Baru)
                                                            </a>
                                                        </div>
                                                    ) : (
                                                        <p className="text-xs text-muted-foreground italic">Pembeli belum mengunggah bukti transfer.</p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Action button to confirm payment directly */}
                                            {selectedOrder.payment_status !== 'paid' && selectedOrder.payment_proof && (
                                                <div className="pt-3 border-t flex justify-end">
                                                    <Button
                                                        size="sm"
                                                        variant="success"
                                                        onClick={() => {
                                                            const orderId = selectedOrder.id;
                                                            setConfirmAction({
                                                                title: 'Konfirmasi Pembayaran',
                                                                description: 'Apakah Anda yakin bukti transfer ini valid dan ingin mengonfirmasi pembayaran?',
                                                                actionLabel: 'Konfirmasi Lunas',
                                                                variant: 'success',
                                                                onConfirm: () => handleUpdateStatus(orderId, 'paid', 'paid'),
                                                            });
                                                        }}
                                                    >
                                                        <CheckCircle />
                                                        Konfirmasi Pembayaran Lunas
                                                    </Button>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                )}

                                {/* Item details list */}
                                <Card className="shadow-none">
                                    <CardContent className="p-4 space-y-4">
                                        <h3 className="font-semibold text-foreground border-b pb-2">Daftar Barang Belanja</h3>
                                        <div className="divide-y space-y-3">
                                            {selectedOrder.items?.map((item) => (
                                                <div key={item.id} className="flex items-center justify-between gap-4 pt-3 first:pt-0">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-md bg-muted border flex items-center justify-center text-xs flex-shrink-0">
                                                            {item.variant?.product?.images && item.variant.product.images[0] ? (
                                                                <img src={item.variant.product.images[0]} alt={item.product_name} className="w-full h-full object-cover rounded-md" />
                                                            ) : (
                                                                <Package className="w-5 h-5 text-muted-foreground" />
                                                            )}
                                                        </div>
                                                        <div>
                                                            <h4 className="font-semibold text-foreground text-xs">{item.product_name}</h4>
                                                            <span className="text-[10px] text-emerald-600 font-bold">Varian: {item.variant_label}</span>
                                                            <div className="text-[10px] text-muted-foreground font-mono">SKU: {item.variant?.sku}</div>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-muted-foreground text-xs">{item.quantity} x {formatCurrency(item.unit_price)}</span>
                                                        <div className="font-bold text-foreground text-xs">{formatCurrency(item.subtotal)}</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Accounting totals block */}
                                        <div className="border-t pt-3 space-y-1.5 text-xs text-right">
                                            <div className="flex justify-between md:justify-end gap-10"><span className="text-muted-foreground">Subtotal Belanja:</span> <span className="font-semibold text-foreground">{formatCurrency(selectedOrder.subtotal)}</span></div>
                                            {selectedOrder.coupon_discount > 0 && (
                                                <div className="flex justify-between md:justify-end gap-10 text-green-700 font-semibold">
                                                    <span>Potongan Kupon ({selectedOrder.coupon_code}):</span>
                                                    <span>-{formatCurrency(selectedOrder.coupon_discount)}</span>
                                                </div>
                                            )}
                                            <div className="flex justify-between md:justify-end gap-10"><span className="text-muted-foreground">Ongkos Kirim Raja Ongkir:</span> <span className="font-semibold text-foreground">{formatCurrency(selectedOrder.shipping_cost)}</span></div>
                                            {selectedOrder.tax_amount > 0 && (
                                                <div className="flex justify-between md:justify-end gap-10">
                                                    <span className="text-muted-foreground">
                                                        PPN {selectedOrder.tax_charged_to === 'seller' ? '(Ditanggung Seller)' : ''}:
                                                    </span>
                                                    <span className={`font-semibold ${selectedOrder.tax_charged_to === 'seller' ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{formatCurrency(selectedOrder.tax_amount)}</span>
                                                </div>
                                            )}
                                            {selectedOrder.admin_fee > 0 && (
                                                <div className="flex justify-between md:justify-end gap-10">
                                                    <span className="text-muted-foreground">
                                                        Biaya Admin {selectedOrder.admin_fee_charged_to === 'seller' ? '(Ditanggung Seller)' : ''}:
                                                    </span>
                                                    <span className={`font-semibold ${selectedOrder.admin_fee_charged_to === 'seller' ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{formatCurrency(selectedOrder.admin_fee)}</span>
                                                </div>
                                            )}
                                            <div className="flex justify-between md:justify-end gap-10 border-t pt-2"><span className="text-muted-foreground font-bold">Total Transaksi:</span> <span className="text-sm font-bold text-emerald-600">{formatCurrency(selectedOrder.total_amount)}</span></div>
                                            <div className="flex justify-between md:justify-end gap-10 border-t border-dashed pt-2 text-foreground"><span className="font-bold text-muted-foreground">Estimasi Pendapatan Bersih Seller:</span> <span className="text-sm font-bold text-indigo-600">{formatCurrency(selectedOrder.subtotal - selectedOrder.coupon_discount - (selectedOrder.tax_charged_to === 'seller' ? selectedOrder.tax_amount : 0) - (selectedOrder.admin_fee_charged_to === 'seller' ? selectedOrder.admin_fee : 0))}</span></div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Modal Footer */}
                            <DialogFooter className="border-t pt-4 mt-4">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsDetailsOpen(false)}
                                >
                                    Tutup Detail
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* INPUT TRACKING NUMBER (RESI) MODAL */}
            <Dialog open={isResiOpen && !!selectedOrder} onOpenChange={setIsResiOpen}>
                <DialogContent className="sm:max-w-md">
                    {selectedOrder && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Input Resi Pengiriman</DialogTitle>
                                <DialogDescription className="sr-only">Input Resi Pengiriman</DialogDescription>
                            </DialogHeader>

                            <form onSubmit={handleSaveResi} className="space-y-4 text-sm">
                                <div className="p-3.5 rounded-lg bg-muted/50 border space-y-1 text-xs">
                                    <div><span className="text-muted-foreground">Order:</span> <span className="font-semibold text-foreground">{selectedOrder.order_number}</span></div>
                                    <div><span className="text-muted-foreground">Kurir Tujuan:</span> <span className="font-bold text-emerald-600 uppercase">{selectedOrder.shipping?.courier} ({selectedOrder.shipping?.service})</span></div>
                                    <div><span className="text-muted-foreground">Penerima:</span> <span className="text-foreground">{selectedOrder.shipping?.recipient_name}</span></div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="tracking_number" className="text-xs text-muted-foreground uppercase">Nomor Resi Pengiriman (Waybill)</Label>
                                    <Input
                                        id="tracking_number"
                                        type="text"
                                        required
                                        placeholder="Contoh: JNE12903810238"
                                        value={resiForm.data.tracking_number}
                                        onChange={e => resiForm.setData('tracking_number', e.target.value)}
                                        className="font-mono uppercase"
                                    />
                                    {resiForm.errors.tracking_number && <p className="text-xs text-destructive mt-1">{resiForm.errors.tracking_number}</p>}
                                </div>

                                <DialogFooter className="pt-4 border-t">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setIsResiOpen(false)}
                                    >
                                        Batal
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={resiForm.processing}
                                    >
                                        Konfirmasi Pengiriman
                                    </Button>
                                </DialogFooter>
                            </form>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* CONFIRMATION DIALOG (cancel order / confirm payment) */}
            <AlertDialog open={confirmAction !== null} onOpenChange={(open) => { if (!open) setConfirmAction(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{confirmAction?.title}</AlertDialogTitle>
                        <AlertDialogDescription>{confirmAction?.description}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            variant={confirmAction?.variant}
                            onClick={() => {
                                const action = confirmAction;
                                setConfirmAction(null);
                                action?.onConfirm?.();
                            }}
                        >
                            {confirmAction?.actionLabel}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AdminLayout>
    );
}
