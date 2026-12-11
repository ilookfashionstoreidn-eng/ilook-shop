import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import {
    Plus,
    Edit,
    Trash2,
    Sparkles,
    Calendar,
    Settings as SettingsIcon,
    Zap
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Badge } from '@/Components/ui/badge';
import { Switch } from '@/Components/ui/switch';
import { NativeSelect } from '@/Components/ui/native-select';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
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

export default function FlashSales({ flashSaleProducts, availableProducts, settings }) {
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentFlashId, setCurrentFlashId] = useState(null);
    const [deleteTargetId, setDeleteTargetId] = useState(null);

    // Global Settings Form
    const settingsForm = useForm({
        flash_sale_is_active: settings.flash_sale_is_active || false,
        flash_sale_start_time: settings.flash_sale_start_time ? settings.flash_sale_start_time.substring(0, 16) : '',
        flash_sale_end_time: settings.flash_sale_end_time ? settings.flash_sale_end_time.substring(0, 16) : '',
    });

    // Product Form (Add / Edit)
    const productForm = useForm({
        product_id: '',
        discount_type: 'percentage',
        discount_value: '',
    });

    const formatCurrency = (val) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(val);

    const handleSaveSettings = (e) => {
        e.preventDefault();
        settingsForm.post(route('admin.flash-sales.settings.update'), {
            preserveScroll: true,
        });
    };

    const openCreateModal = () => {
        productForm.reset();
        setEditMode(false);
        setCurrentFlashId(null);
        setIsProductModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditMode(true);
        setCurrentFlashId(item.id);
        productForm.setData({
            product_id: item.product_id,
            discount_type: item.discount_type,
            discount_value: item.discount_value,
        });
        setIsProductModalOpen(true);
    };

    const handleSaveProduct = (e) => {
        e.preventDefault();
        if (editMode) {
            productForm.put(route('admin.flash-sales.update', currentFlashId), {
                onSuccess: () => {
                    setIsProductModalOpen(false);
                    productForm.reset();
                },
            });
        } else {
            productForm.post(route('admin.flash-sales.store'), {
                onSuccess: () => {
                    setIsProductModalOpen(false);
                    productForm.reset();
                },
            });
        }
    };

    const handleDeleteProduct = (id) => {
        setDeleteTargetId(id);
    };

    const confirmDeleteProduct = () => {
        const id = deleteTargetId;
        setDeleteTargetId(null);
        router.delete(route('admin.flash-sales.destroy', id), {
            preserveScroll: true,
        });
    };

    // Calculate final preview price for the modal
    const getPreviewPrice = () => {
        if (!productForm.data.product_id) return 0;
        const selectedProd = editMode
            ? flashSaleProducts.find(item => item.product_id === parseInt(productForm.data.product_id))?.product
            : availableProducts.find(p => p.id === parseInt(productForm.data.product_id));

        if (!selectedProd) return 0;

        const base = parseFloat(selectedProd.base_price);
        const val = parseFloat(productForm.data.discount_value) || 0;

        if (productForm.data.discount_type === 'percentage') {
            return Math.max(0, base * (1 - val / 100));
        } else {
            return Math.max(0, base - val);
        }
    };

    const getSelectedProductBasePrice = () => {
        if (!productForm.data.product_id) return 0;
        const selectedProd = editMode
            ? flashSaleProducts.find(item => item.product_id === parseInt(productForm.data.product_id))?.product
            : availableProducts.find(p => p.id === parseInt(productForm.data.product_id));
        return selectedProd ? parseFloat(selectedProd.base_price) : 0;
    };

    const fieldLabel = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground';

    return (
        <AdminLayout>
            <Head title="Kelola Flash Sale iLook" />

            <div className="flex flex-col gap-8 pb-10">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Manajemen Flash Sale</h1>
                    <p className="text-muted-foreground text-sm mt-0.5">Atur produk promosi dengan potongan harga berwaktu terbatas.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: Global configurations */}
                    <Card className="h-fit">
                        <CardHeader className="border-b pb-4">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <SettingsIcon className="w-5 h-5 text-emerald-600" />
                                Pengaturan Kampanye
                            </CardTitle>
                        </CardHeader>

                        <CardContent className="pt-6">
                            <form onSubmit={handleSaveSettings} className="space-y-5">
                                {/* Is Active Toggle */}
                                <div className="space-y-2">
                                    <Label htmlFor="flash_sale_is_active" className={fieldLabel}>
                                        Status Kampanye
                                    </Label>
                                    <div className="flex items-center gap-3">
                                        <Switch
                                            id="flash_sale_is_active"
                                            checked={!!settingsForm.data.flash_sale_is_active}
                                            onCheckedChange={(checked) => settingsForm.setData('flash_sale_is_active', checked)}
                                            className="data-[state=checked]:bg-emerald-500"
                                        />
                                        <span className="text-sm font-medium text-foreground">
                                            {settingsForm.data.flash_sale_is_active ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">Mengaktifkan/menonaktifkan seluruh tampilan banner Flash Sale di storefront secara global.</p>
                                </div>

                                {/* Start Time */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="flash_sale_start_time" className={fieldLabel}>
                                        Waktu Mulai
                                    </Label>
                                    <div className="relative">
                                        <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                                        <Input
                                            id="flash_sale_start_time"
                                            type="datetime-local"
                                            value={settingsForm.data.flash_sale_start_time}
                                            onChange={e => settingsForm.setData('flash_sale_start_time', e.target.value)}
                                            className="pl-9"
                                        />
                                    </div>
                                    {settingsForm.errors.flash_sale_start_time && (
                                        <p className="text-destructive text-xs">{settingsForm.errors.flash_sale_start_time}</p>
                                    )}
                                </div>

                                {/* End Time */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="flash_sale_end_time" className={fieldLabel}>
                                        Waktu Selesai
                                    </Label>
                                    <div className="relative">
                                        <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                                        <Input
                                            id="flash_sale_end_time"
                                            type="datetime-local"
                                            value={settingsForm.data.flash_sale_end_time}
                                            onChange={e => settingsForm.setData('flash_sale_end_time', e.target.value)}
                                            className="pl-9"
                                        />
                                    </div>
                                    {settingsForm.errors.flash_sale_end_time && (
                                        <p className="text-destructive text-xs">{settingsForm.errors.flash_sale_end_time}</p>
                                    )}
                                </div>

                                <Button type="submit" disabled={settingsForm.processing} className="w-full">
                                    {settingsForm.processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Right Column: Flash Sale Products */}
                    <Card className="lg:col-span-2 overflow-hidden flex flex-col">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Zap className="w-5 h-5 text-amber-500 fill-amber-500 animate-pulse" />
                                Daftar Produk Flash Sale
                            </CardTitle>
                            <Button size="sm" variant="success" onClick={openCreateModal}>
                                <Plus className="w-4 h-4" />
                                <span>Tambah Produk</span>
                            </Button>
                        </CardHeader>

                        {/* Flash Sale items list */}
                        {flashSaleProducts.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center py-20 px-6 text-center">
                                <Sparkles className="w-12 h-12 text-muted-foreground/40 mb-3" />
                                <h4 className="text-base font-semibold text-foreground">Belum Ada Produk Flash Sale</h4>
                                <p className="text-sm text-muted-foreground max-w-sm mt-1">Tambahkan produk dari katalog iLook Anda untuk dimasukkan ke dalam program potongan harga khusus.</p>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                                        <TableHead className="px-6">Produk</TableHead>
                                        <TableHead className="px-6 text-right">Harga Dasar</TableHead>
                                        <TableHead className="px-6 text-center">Diskon</TableHead>
                                        <TableHead className="px-6 text-right">Harga Akhir</TableHead>
                                        <TableHead className="px-6 text-center">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {flashSaleProducts.map((item) => {
                                        const originalPrice = parseFloat(item.product.base_price);
                                        const finalPrice = item.discount_type === 'percentage'
                                            ? originalPrice * (1 - item.discount_value / 100)
                                            : Math.max(0, originalPrice - item.discount_value);

                                        return (
                                            <TableRow key={item.id}>
                                                <TableCell className="py-4 px-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-12 bg-muted rounded border overflow-hidden flex-shrink-0">
                                                            <img
                                                                src={item.product.images?.[0] || 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&auto=format&fit=crop&q=60'}
                                                                alt={item.product.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        </div>
                                                        <div>
                                                            <h4 className="font-semibold text-foreground line-clamp-1">{item.product.name}</h4>
                                                            <p className="text-[11px] text-muted-foreground mt-0.5">{item.product.category?.name || 'Umum'} • SKU: {item.product.sku || '-'}</p>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-right font-medium">
                                                    {formatCurrency(originalPrice)}
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-center">
                                                    {item.discount_type === 'percentage' ? (
                                                        <Badge variant="warning">{item.discount_value}%</Badge>
                                                    ) : (
                                                        <Badge variant="danger">-{formatCurrency(item.discount_value)}</Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-right font-bold text-emerald-600">
                                                    {formatCurrency(finalPrice)}
                                                </TableCell>
                                                <TableCell className="py-4 px-6 text-center">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => openEditModal(item)}
                                                            className="h-8 w-8 text-muted-foreground hover:text-blue-600"
                                                            title="Edit diskon"
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleDeleteProduct(item.id)}
                                                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                            title="Hapus dari Flash Sale"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        )}
                    </Card>
                </div>
            </div>

            {/* Modal: Add/Edit Flash Sale Product */}
            <Dialog open={isProductModalOpen} onOpenChange={setIsProductModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editMode ? 'Edit Diskon Flash Sale' : 'Tambah Produk Flash Sale'}
                        </DialogTitle>
                    </DialogHeader>

                    {/* Form */}
                    <form onSubmit={handleSaveProduct} className="space-y-4">
                        {/* Product Selection */}
                        <div className="space-y-1.5">
                            <Label className={fieldLabel}>
                                Pilih Produk
                            </Label>
                            {editMode ? (
                                <div className="px-3 py-2 bg-muted border rounded-md text-sm text-foreground font-semibold">
                                    {flashSaleProducts.find(item => item.product_id === parseInt(productForm.data.product_id))?.product.name}
                                </div>
                            ) : (
                                <NativeSelect
                                    value={productForm.data.product_id}
                                    onChange={e => productForm.setData('product_id', e.target.value)}
                                    required
                                >
                                    <option value="">-- Pilih Produk Catalog --</option>
                                    {availableProducts.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} ({formatCurrency(p.base_price)})
                                        </option>
                                    ))}
                                </NativeSelect>
                            )}
                            {productForm.errors.product_id && (
                                <p className="text-destructive text-xs">{productForm.errors.product_id}</p>
                            )}
                        </div>

                        {/* Discount Type */}
                        <div className="space-y-1.5">
                            <Label className={fieldLabel}>
                                Tipe Potongan Harga
                            </Label>
                            <div className="grid grid-cols-2 gap-3">
                                <Button
                                    type="button"
                                    variant={productForm.data.discount_type === 'percentage' ? 'default' : 'outline'}
                                    onClick={() => productForm.setData('discount_type', 'percentage')}
                                >
                                    Persentase (%)
                                </Button>
                                <Button
                                    type="button"
                                    variant={productForm.data.discount_type === 'fixed' ? 'default' : 'outline'}
                                    onClick={() => productForm.setData('discount_type', 'fixed')}
                                >
                                    Nominal Tetap (Rp)
                                </Button>
                            </div>
                        </div>

                        {/* Discount Value */}
                        <div className="space-y-1.5">
                            <Label htmlFor="discount_value" className={fieldLabel}>
                                {productForm.data.discount_type === 'percentage' ? 'Persen Diskon (%)' : 'Besaran Potongan (Rp)'}
                            </Label>
                            <Input
                                id="discount_value"
                                type="number"
                                min="0"
                                placeholder={productForm.data.discount_type === 'percentage' ? 'Contoh: 15' : 'Contoh: 25000'}
                                value={productForm.data.discount_value}
                                onChange={e => productForm.setData('discount_value', e.target.value)}
                                required
                            />
                            {productForm.errors.discount_value && (
                                <p className="text-destructive text-xs">{productForm.errors.discount_value}</p>
                            )}
                        </div>

                        {/* Price Preview Card */}
                        {productForm.data.product_id && (
                            <div className="bg-muted/50 border rounded-lg p-4 space-y-2 mt-4 text-xs font-medium">
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Harga Awal:</span>
                                    <span className="font-semibold text-foreground">{formatCurrency(getSelectedProductBasePrice())}</span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Potongan Diskon:</span>
                                    <span className="font-semibold text-rose-600">
                                        {productForm.data.discount_type === 'percentage'
                                            ? `${productForm.data.discount_value || 0}%`
                                            : formatCurrency(productForm.data.discount_value || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm font-bold text-foreground border-t pt-2 mt-1">
                                    <span>Harga Flash Sale:</span>
                                    <span className="text-emerald-600">{formatCurrency(getPreviewPrice())}</span>
                                </div>
                            </div>
                        )}

                        {/* Footer Buttons */}
                        <DialogFooter className="gap-2 border-t pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsProductModalOpen(false)}
                                className="flex-1"
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="success"
                                disabled={productForm.processing}
                                className="flex-1"
                            >
                                {productForm.processing ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <AlertDialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open) setDeleteTargetId(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus dari Flash Sale</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus produk ini dari Flash Sale?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={confirmDeleteProduct}>
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AdminLayout>
    );
}
