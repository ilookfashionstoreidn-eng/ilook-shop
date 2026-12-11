import React, { useEffect } from 'react';
import { Head } from '@inertiajs/react';
import { Sparkles, Printer } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Separator } from '@/Components/ui/separator';
import {
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
} from '@/Components/ui/table';

export default function Invoice({ order }) {

    // Auto trigger print dialog on page load
    useEffect(() => {
        setTimeout(() => {
            window.print();
        }, 1000);
    }, []);

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(val);
    };

    return (
        <div className="min-h-screen bg-white text-foreground p-8 font-sans print:p-0">
            <Head title={`Invoice ${order.order_number}`} />

            <div className="max-w-3xl mx-auto border bg-white p-8 rounded-xl print:border-0 print:p-0 space-y-8">
                {/* Print action header (hidden on print) */}
                <div className="flex items-center justify-between bg-muted/50 border p-4 rounded-lg print:hidden">
                    <span className="text-xs text-muted-foreground font-medium">Dokumen ini diformat untuk langsung dicetak.</span>
                    <Button size="sm" onClick={() => window.print()}>
                        <Printer />
                        <span>Cetak Manual</span>
                    </Button>
                </div>

                {/* Top Branding Header */}
                <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <div className="bg-emerald-500 text-slate-950 p-1 rounded">
                                <Sparkles className="w-4 h-4" />
                            </div>
                            <span className="font-bold text-lg tracking-wide text-foreground">iLook Fashion</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Pusat Pakaian & Mode Premium Terlengkap<br />
                            Jakarta Barat, DKI Jakarta, Indonesia<br />
                            WhatsApp: 0812-3456-7890
                        </p>
                    </div>

                    <div className="text-right space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Invoice</h1>
                        <p className="text-xs font-semibold font-mono text-emerald-600">{order.order_number}</p>
                        <div className="text-xs text-muted-foreground">
                            <div>Tanggal: {new Date(order.created_at).toLocaleDateString('id-ID', {
                                day: '2-digit', month: 'long', year: 'numeric'
                            })}</div>
                            <div>Metode Pembayaran: <span className="font-semibold text-foreground">{order.payment_method}</span></div>
                        </div>
                    </div>
                </div>

                {/* Sender & Receiver Address grid */}
                <div className="grid grid-cols-2 gap-6 border-y py-6 text-xs">
                    <div>
                        <span className="font-bold uppercase text-muted-foreground tracking-wider block mb-1">Dikirim Oleh:</span>
                        <p className="font-semibold text-foreground">iLook Fashion Warehouse</p>
                        <p className="text-muted-foreground">
                            Kec. Kembangan, Kota Jakarta Barat<br />
                            DKI Jakarta - 11610<br />
                            Telp: 0812-3456-7890
                        </p>
                    </div>

                    <div>
                        <span className="font-bold uppercase text-muted-foreground tracking-wider block mb-1">Tujuan Pengiriman:</span>
                        <p className="font-semibold text-foreground">{order.shipping?.recipient_name}</p>
                        <p className="text-muted-foreground">
                            {order.shipping?.address}<br />
                            {(order.shipping?.kelurahan || order.shipping?.kecamatan) && (
                                <>{[order.shipping?.kelurahan, order.shipping?.kecamatan].filter(Boolean).join(', ')}<br /></>
                            )}
                            {order.shipping?.city}, {order.shipping?.province}<br />
                            Kode Pos: {order.shipping?.postal_code}<br />
                            Telp: {order.shipping?.phone}
                        </p>
                    </div>
                </div>

                {/* Items list table */}
                <div className="space-y-4">
                    <h3 className="font-bold text-foreground text-sm">Daftar Barang Belanja</h3>
                    <Table className="text-xs">
                        <TableHeader>
                            <TableRow className="border-b-2 hover:bg-transparent">
                                <TableHead className="h-8 px-0 font-bold uppercase">Nama Barang & Varian</TableHead>
                                <TableHead className="h-8 px-0 font-bold uppercase">SKU</TableHead>
                                <TableHead className="h-8 px-0 font-bold uppercase text-center">Qty</TableHead>
                                <TableHead className="h-8 px-0 font-bold uppercase text-right">Harga Satuan</TableHead>
                                <TableHead className="h-8 px-0 font-bold uppercase text-right">Subtotal</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {order.items?.map((item) => (
                                <TableRow key={item.id} className="hover:bg-transparent">
                                    <TableCell className="px-0 py-3 font-semibold text-foreground">
                                        {item.product_name}
                                        <div className="text-[10px] text-emerald-600 font-medium font-sans">Varian: {item.variant_label}</div>
                                    </TableCell>
                                    <TableCell className="px-0 py-3 font-mono text-muted-foreground">{item.variant?.sku || '-'}</TableCell>
                                    <TableCell className="px-0 py-3 text-center">{item.quantity}</TableCell>
                                    <TableCell className="px-0 py-3 text-right">{formatCurrency(item.unit_price)}</TableCell>
                                    <TableCell className="px-0 py-3 text-right font-semibold text-foreground">{formatCurrency(item.subtotal)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                {/* Summary Calculations */}
                <div className="border-t pt-4 flex justify-end">
                    <div className="w-72 space-y-1.5 text-xs text-right">
                        <div className="flex justify-between"><span className="text-muted-foreground">Total Harga Barang:</span> <span className="font-medium text-foreground">{formatCurrency(order.subtotal)}</span></div>
                        {order.coupon_discount > 0 && (
                            <div className="flex justify-between text-green-700 font-semibold">
                                <span className="text-muted-foreground">Potongan Kupon ({order.coupon_code}):</span>
                                <span>-{formatCurrency(order.coupon_discount)}</span>
                            </div>
                        )}
                        <div className="flex justify-between"><span className="text-muted-foreground">Ongkos Kirim Raja Ongkir:</span> <span className="font-medium text-foreground">{formatCurrency(order.shipping_cost)}</span></div>
                        {order.tax_amount > 0 && (
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">PPN {order.tax_charged_to === 'seller' ? '(Ditanggung Seller)' : ''}:</span>
                                <span className={`font-medium ${order.tax_charged_to === 'seller' ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{formatCurrency(order.tax_amount)}</span>
                            </div>
                        )}
                        {order.admin_fee > 0 && (
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Biaya Admin {order.admin_fee_charged_to === 'seller' ? '(Ditanggung Seller)' : ''}:</span>
                                <span className={`font-medium ${order.admin_fee_charged_to === 'seller' ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{formatCurrency(order.admin_fee)}</span>
                            </div>
                        )}
                        <Separator className="!mt-2" />
                        <div className="flex justify-between pt-1"><span className="text-foreground font-bold text-sm">Grand Total:</span> <span className="text-sm font-bold text-emerald-600">{formatCurrency(order.total_amount)}</span></div>
                    </div>
                </div>

                {/* Footer terms */}
                <div className="border-t pt-6 text-center text-[10px] text-muted-foreground space-y-1.5">
                    <p className="font-semibold uppercase text-muted-foreground">Terima Kasih Telah Berbelanja di iLook Fashion</p>
                    <p>Pesanan Anda diproses secara aman. Silakan simpan invoice digital ini sebagai bukti garansi produk.</p>
                </div>
            </div>
        </div>
    );
}
