import React, { useEffect, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm } from '@inertiajs/react';
import {
    Save,
    Coins,
    Info,
    Receipt,
    Calculator,
    CheckCircle2
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Badge } from '@/Components/ui/badge';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Separator } from '@/Components/ui/separator';
import { cn } from '@/lib/utils';

// Segmented two-option selector composed from shadcn Buttons
function OptionToggle({ value, onChange, options }) {
    return (
        <div className="flex gap-2">
            {options.map((opt) => {
                const active = value === opt.value;
                return (
                    <Button
                        key={opt.value}
                        type="button"
                        variant="outline"
                        onClick={() => onChange(opt.value)}
                        className={cn(
                            'flex-1 h-auto min-h-9 whitespace-normal py-2 text-xs',
                            active
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-50 hover:text-emerald-700'
                                : 'text-muted-foreground'
                        )}
                    >
                        {opt.label}
                    </Button>
                );
            })}
        </div>
    );
}

const fieldLabel = 'text-xs font-semibold text-muted-foreground uppercase';

export default function TaxSettings({ settings }) {
    const { data, setData, post, processing, errors, recentlySuccessful } = useForm({
        tax_type: settings.tax_type || 'percentage',
        tax_value: settings.tax_value || 0,
        tax_charged_to: settings.tax_charged_to || 'buyer',
        admin_fee_type: settings.admin_fee_type || 'nominal',
        admin_fee_value: settings.admin_fee_value || 0,
        admin_fee_charged_to: settings.admin_fee_charged_to || 'buyer',
    });

    const [mockSubtotal, setMockSubtotal] = useState(100000);
    const [mockShipping, setMockShipping] = useState(15000);
    const [mockDiscount, setMockDiscount] = useState(10000);

    const [calculatedTax, setCalculatedTax] = useState(0);
    const [calculatedAdminFee, setCalculatedAdminFee] = useState(0);
    const [calculatedTotal, setCalculatedTotal] = useState(0);

    // Calculate live preview calculations when values change
    useEffect(() => {
        const taxableBase = Math.max(0, mockSubtotal - mockDiscount);

        let tax = 0;
        if (data.tax_type === 'percentage') {
            tax = Math.round(taxableBase * (Number(data.tax_value) / 100));
        } else {
            tax = Number(data.tax_value);
        }

        let fee = 0;
        if (data.admin_fee_type === 'percentage') {
            fee = Math.round(taxableBase * (Number(data.admin_fee_value) / 100));
        } else {
            fee = Number(data.admin_fee_value);
        }

        tax = Math.max(0, tax);
        fee = Math.max(0, fee);

        setCalculatedTax(tax);
        setCalculatedAdminFee(fee);

        // Add to total only if charged to buyer
        const taxBuyerAmount = data.tax_charged_to === 'buyer' ? tax : 0;
        const feeBuyerAmount = data.admin_fee_charged_to === 'buyer' ? fee : 0;

        setCalculatedTotal(mockSubtotal - mockDiscount + mockShipping + taxBuyerAmount + feeBuyerAmount);
    }, [
        data.tax_type,
        data.tax_value,
        data.tax_charged_to,
        data.admin_fee_type,
        data.admin_fee_value,
        data.admin_fee_charged_to,
        mockSubtotal,
        mockShipping,
        mockDiscount
    ]);

    const handleSaveSettings = (e) => {
        e.preventDefault();
        post(route('admin.tax-settings.update'));
    };

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(val);
    };

    const typeOptions = [
        { value: 'percentage', label: 'Persentase (%)' },
        { value: 'nominal', label: 'Nominal (Flat Rp)' },
    ];
    const chargedToOptions = [
        { value: 'buyer', label: 'Pembeli (Menambah Tagihan Checkout)' },
        { value: 'seller', label: 'Seller / Toko (Mengurangi Pendapatan Pesanan)' },
    ];

    const rangeClass = 'w-full h-1 bg-muted rounded-lg appearance-none cursor-pointer accent-emerald-600';

    return (
        <AdminLayout>
            <Head title="Pengaturan Pajak & Biaya Admin - iLook" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-6xl">
                {/* Left Form Column */}
                <div className="lg:col-span-8 space-y-6">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">PPN & Biaya Admin</h1>
                        <p className="text-muted-foreground text-sm mt-0.5">Konfigurasi pengaturan perpajakan (PPN) dan biaya transaksi/admin secara global untuk seluruh transaksi di iLook.</p>
                    </div>

                    {recentlySuccessful && (
                        <Alert variant="success" className="animate-pulse-soft">
                            <CheckCircle2 className="h-4 w-4" />
                            <AlertDescription className="text-xs font-semibold">
                                Pengaturan PPN dan Biaya Admin berhasil diperbarui ke database!
                            </AlertDescription>
                        </Alert>
                    )}

                    <form onSubmit={handleSaveSettings} className="space-y-6">
                        {/* PPN Card */}
                        <Card>
                            <CardHeader className="flex flex-row items-center gap-2.5 space-y-0 border-b pb-4">
                                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                    <Receipt className="w-4 h-4" />
                                </div>
                                <div>
                                    <CardTitle className="text-base">Pengaturan PPN (Pajak)</CardTitle>
                                    <CardDescription className="text-xs mt-0.5">Konfigurasi pajak pertambahan nilai yang dikenakan ke pembeli atau ditanggung seller</CardDescription>
                                </div>
                            </CardHeader>

                            <CardContent className="pt-6 space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div className="space-y-1.5">
                                        <Label className={fieldLabel}>Tipe PPN</Label>
                                        <OptionToggle
                                            value={data.tax_type}
                                            onChange={(v) => setData('tax_type', v)}
                                            options={typeOptions}
                                        />
                                        {errors.tax_type && <p className="text-xs text-destructive mt-1">{errors.tax_type}</p>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="tax_value" className={fieldLabel}>
                                            Nilai Pajak ({data.tax_type === 'percentage' ? '%' : 'Rp'})
                                        </Label>
                                        <div className="relative">
                                            {data.tax_type === 'nominal' && (
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                    <span className="text-muted-foreground text-xs font-semibold">Rp</span>
                                                </div>
                                            )}
                                            <Input
                                                id="tax_value"
                                                type="number"
                                                required
                                                min="0"
                                                step={data.tax_type === 'percentage' ? "0.1" : "1"}
                                                value={data.tax_value}
                                                onChange={(e) => setData('tax_value', parseFloat(e.target.value) || 0)}
                                                className={data.tax_type === 'nominal' ? 'pl-9' : 'pr-8'}
                                            />
                                            {data.tax_type === 'percentage' && (
                                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                                    <span className="text-muted-foreground text-xs font-bold">%</span>
                                                </div>
                                            )}
                                        </div>
                                        {errors.tax_value && <p className="text-xs text-destructive mt-1">{errors.tax_value}</p>}
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className={fieldLabel}>Beban PPN Ditanggung Oleh</Label>
                                    <OptionToggle
                                        value={data.tax_charged_to}
                                        onChange={(v) => setData('tax_charged_to', v)}
                                        options={chargedToOptions}
                                    />
                                    {errors.tax_charged_to && <p className="text-xs text-destructive mt-1">{errors.tax_charged_to}</p>}
                                </div>

                                <p className="text-[11px] text-muted-foreground flex items-start gap-1">
                                    <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                                    <span>
                                        PPN akan dihitung otomatis saat pembeli melakukan checkout pesanan.
                                        {data.tax_charged_to === 'buyer'
                                            ? ' Saat ini ditanggung pembeli, sehingga biaya checkout akan bertambah.'
                                            : ' Saat ini ditanggung seller, sehingga total checkout pembeli tetap bersih, namun nominal pendapatan toko dikurangi PPN.'
                                        }
                                    </span>
                                </p>
                            </CardContent>
                        </Card>

                        {/* Admin Fee Card */}
                        <Card>
                            <CardHeader className="flex flex-row items-center gap-2.5 space-y-0 border-b pb-4">
                                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                    <Coins className="w-4 h-4" />
                                </div>
                                <div>
                                    <CardTitle className="text-base">Biaya Layanan / Admin</CardTitle>
                                    <CardDescription className="text-xs mt-0.5">Konfigurasi biaya administrasi tambahan yang dikenakan per checkout</CardDescription>
                                </div>
                            </CardHeader>

                            <CardContent className="pt-6 space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div className="space-y-1.5">
                                        <Label className={fieldLabel}>Tipe Biaya Admin</Label>
                                        <OptionToggle
                                            value={data.admin_fee_type}
                                            onChange={(v) => setData('admin_fee_type', v)}
                                            options={typeOptions}
                                        />
                                        {errors.admin_fee_type && <p className="text-xs text-destructive mt-1">{errors.admin_fee_type}</p>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="admin_fee_value" className={fieldLabel}>
                                            Nilai Biaya Admin ({data.admin_fee_type === 'percentage' ? '%' : 'Rp'})
                                        </Label>
                                        <div className="relative">
                                            {data.admin_fee_type === 'nominal' && (
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                    <span className="text-muted-foreground text-xs font-semibold">Rp</span>
                                                </div>
                                            )}
                                            <Input
                                                id="admin_fee_value"
                                                type="number"
                                                required
                                                min="0"
                                                step={data.admin_fee_type === 'percentage' ? "0.1" : "1"}
                                                value={data.admin_fee_value}
                                                onChange={(e) => setData('admin_fee_value', parseFloat(e.target.value) || 0)}
                                                className={data.admin_fee_type === 'nominal' ? 'pl-9' : 'pr-8'}
                                            />
                                            {data.admin_fee_type === 'percentage' && (
                                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                                    <span className="text-muted-foreground text-xs font-bold">%</span>
                                                </div>
                                            )}
                                        </div>
                                        {errors.admin_fee_value && <p className="text-xs text-destructive mt-1">{errors.admin_fee_value}</p>}
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className={fieldLabel}>Beban Biaya Admin Ditanggung Oleh</Label>
                                    <OptionToggle
                                        value={data.admin_fee_charged_to}
                                        onChange={(v) => setData('admin_fee_charged_to', v)}
                                        options={chargedToOptions}
                                    />
                                    {errors.admin_fee_charged_to && <p className="text-xs text-destructive mt-1">{errors.admin_fee_charged_to}</p>}
                                </div>

                                <p className="text-[11px] text-muted-foreground flex items-start gap-1">
                                    <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                                    <span>
                                        Biaya admin adalah overhead layanan per checkout.
                                        {data.admin_fee_charged_to === 'buyer'
                                            ? ' Saat ini ditanggung pembeli, menambah nominal tagihan checkout.'
                                            : ' Saat ini ditanggung seller, memotong pendapatan bersih pesanan.'
                                        }
                                    </span>
                                </p>
                            </CardContent>
                        </Card>

                        {/* Submit Button */}
                        <div className="flex items-center justify-between">
                            <Button
                                type="submit"
                                variant="success"
                                disabled={processing}
                                className="ml-auto"
                            >
                                <Save className="w-4 h-4" />
                                <span>{processing ? 'Menyimpan...' : 'Simpan Pengaturan PPN & Biaya'}</span>
                            </Button>
                        </div>
                    </form>
                </div>

                {/* Right Interactive Live Preview Column */}
                <div className="lg:col-span-4">
                    <div className="sticky top-6 space-y-6">
                        <div>
                            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <Calculator className="w-4 h-4 text-emerald-600" />
                                <span>Live Preview Checkout</span>
                            </h3>
                            <p className="text-xs text-muted-foreground leading-normal">Uji simulasi kalkulasi total pembayaran langsung di bawah ini berdasarkan nilai yang Anda inputkan.</p>
                        </div>

                        {/* Simulator Card Controls */}
                        <div className="bg-muted/50 border p-4 rounded-lg space-y-3">
                            <h4 className="text-xs font-semibold text-foreground uppercase tracking-wide">Data Simulasi</h4>

                            <div className="space-y-2 text-xs">
                                <div>
                                    <div className="flex justify-between text-[10px] text-muted-foreground uppercase font-semibold mb-1">
                                        <span>Subtotal Produk</span>
                                        <span>{formatCurrency(mockSubtotal)}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="10000"
                                        max="1000000"
                                        step="10000"
                                        value={mockSubtotal}
                                        onChange={e => setMockSubtotal(Number(e.target.value))}
                                        className={rangeClass}
                                    />
                                </div>

                                <div>
                                    <div className="flex justify-between text-[10px] text-muted-foreground uppercase font-semibold mb-1">
                                        <span>Ongkir</span>
                                        <span>{formatCurrency(mockShipping)}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="150000"
                                        step="5000"
                                        value={mockShipping}
                                        onChange={e => setMockShipping(Number(e.target.value))}
                                        className={rangeClass}
                                    />
                                </div>

                                <div>
                                    <div className="flex justify-between text-[10px] text-muted-foreground uppercase font-semibold mb-1">
                                        <span>Potongan Kupon</span>
                                        <span>{formatCurrency(mockDiscount)}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100000"
                                        step="5000"
                                        value={mockDiscount}
                                        onChange={e => setMockDiscount(Number(e.target.value))}
                                        className={rangeClass}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Checkout Invoice Simulation UI */}
                        <Card className="p-5 text-xs text-muted-foreground space-y-3.5 relative overflow-hidden">
                            {/* Decorative top strip */}
                            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500" />

                            <h3 className="text-xs font-semibold text-foreground pb-2.5 uppercase tracking-wider flex items-center justify-between">
                                <span>Detail Tagihan</span>
                                <Badge variant="success" className="text-[9px] font-mono font-medium">SIMULATION</Badge>
                            </h3>
                            <Separator />

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span>Subtotal</span>
                                    <span className="font-semibold text-foreground">{formatCurrency(mockSubtotal)}</span>
                                </div>
                                {mockDiscount > 0 && (
                                    <div className="flex justify-between items-center text-emerald-600 font-semibold">
                                        <span>Potongan Kupon</span>
                                        <span>-{formatCurrency(mockDiscount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center">
                                    <span>Ongkos Kirim</span>
                                    <span className="font-semibold text-foreground">{formatCurrency(mockShipping)}</span>
                                </div>

                                {/* PPN Preview */}
                                <div className="flex justify-between items-center">
                                    <span className="flex items-center gap-1">
                                        <span>PPN</span>
                                        <Badge variant="muted" className="text-[9px] px-1 py-0 rounded-sm">
                                            {data.tax_type === 'percentage' ? `${data.tax_value}%` : 'Flat'}
                                        </Badge>
                                    </span>
                                    <div className="text-right">
                                        <span className="font-semibold text-foreground block">{formatCurrency(calculatedTax)}</span>
                                        <span className="text-[9px] text-muted-foreground font-medium block">
                                            {data.tax_charged_to === 'buyer' ? 'Beban Pembeli' : 'Beban Seller (Net Potong)'}
                                        </span>
                                    </div>
                                </div>

                                {/* Admin Fee Preview */}
                                <div className="flex justify-between items-center">
                                    <span className="flex items-center gap-1">
                                        <span>Biaya Admin</span>
                                        <Badge variant="muted" className="text-[9px] px-1 py-0 rounded-sm">
                                            {data.admin_fee_type === 'percentage' ? `${data.admin_fee_value}%` : 'Flat'}
                                        </Badge>
                                    </span>
                                    <div className="text-right">
                                        <span className="font-semibold text-foreground block">{formatCurrency(calculatedAdminFee)}</span>
                                        <span className="text-[9px] text-muted-foreground font-medium block">
                                            {data.admin_fee_charged_to === 'buyer' ? 'Beban Pembeli' : 'Beban Seller (Net Potong)'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="border-t pt-3 flex justify-between items-baseline">
                                <span className="text-foreground font-bold">Total Pembayaran</span>
                                <span className="text-sm font-extrabold text-emerald-600">{formatCurrency(calculatedTotal)}</span>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
