import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm } from '@inertiajs/react';
import {
    Plus,
    Edit,
    Trash2,
    Tag,
    Calendar,
    CheckCircle,
    XCircle,
    AlertCircle,
    Ticket,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { NativeSelect } from '@/Components/ui/native-select';
import { Checkbox } from '@/Components/ui/checkbox';
import { Badge } from '@/Components/ui/badge';
import { Card, CardContent } from '@/Components/ui/card';
import { Alert, AlertDescription } from '@/Components/ui/alert';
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

export default function Coupons({ coupons }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentCouponId, setCurrentCouponId] = useState(null);
    const [couponToDelete, setCouponToDelete] = useState(null);

    const { data, setData, post, put, delete: destroy, errors, reset, processing } = useForm({
        code: '',
        type: 'percentage',
        value: '',
        min_spend: 0,
        usage_limit: '',
        is_active: true,
        expires_at: '',
    });

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(val);
    };

    const formatDateInput = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        // Format to YYYY-MM-DDThh:mm
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    const openCreateModal = () => {
        reset();
        setEditMode(false);
        setCurrentCouponId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (coupon) => {
        setEditMode(true);
        setCurrentCouponId(coupon.id);
        setData({
            code: coupon.code,
            type: coupon.type,
            value: coupon.value,
            min_spend: coupon.min_spend,
            usage_limit: coupon.usage_limit !== null ? coupon.usage_limit : '',
            is_active: coupon.is_active,
            expires_at: formatDateInput(coupon.expires_at),
        });
        setIsModalOpen(true);
    };

    const handleSaveCoupon = (e) => {
        e.preventDefault();

        // Convert expires_at to database format if empty
        const payload = {
            ...data,
            expires_at: data.expires_at ? data.expires_at.replace('T', ' ') + ':00' : null
        };

        if (editMode) {
            put(route('admin.coupons.update', currentCouponId), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        } else {
            post(route('admin.coupons.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        }
    };

    const handleDeleteCoupon = (id) => {
        setCouponToDelete(id);
    };

    const confirmDeleteCoupon = () => {
        if (couponToDelete !== null) {
            destroy(route('admin.coupons.destroy', couponToDelete));
        }
        setCouponToDelete(null);
    };

    return (
        <AdminLayout>
            <Head title="Manajemen Kupon Diskon - iLook Fashion" />

            <div className="flex flex-col gap-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Ticket className="w-6 h-6 text-emerald-600" />
                            Manajemen Kupon Diskon
                        </h1>
                        <p className="text-muted-foreground text-sm mt-0.5">Kelola kupon potongan belanja untuk pembeli, baik berupa persentase maupun nominal potongan langsung.</p>
                    </div>
                    <Button onClick={openCreateModal}>
                        <Plus />
                        <span>Tambah Kupon Baru</span>
                    </Button>
                </div>

                {/* Coupons Table Card */}
                <Card>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="px-4 uppercase tracking-wider">Kode Kupon</TableHead>
                                    <TableHead className="px-4 uppercase tracking-wider">Tipe Diskon</TableHead>
                                    <TableHead className="px-4 uppercase tracking-wider">Nilai Diskon</TableHead>
                                    <TableHead className="px-4 uppercase tracking-wider">Minimal Belanja</TableHead>
                                    <TableHead className="px-4 uppercase tracking-wider">Pemakaian</TableHead>
                                    <TableHead className="px-4 uppercase tracking-wider">Kedaluwarsa</TableHead>
                                    <TableHead className="px-4 uppercase tracking-wider text-center">Status</TableHead>
                                    <TableHead className="px-4 uppercase tracking-wider text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {coupons.length === 0 ? (
                                    <TableRow className="hover:bg-transparent">
                                        <TableCell colSpan="8" className="text-center py-10 text-muted-foreground font-medium">
                                            Belum ada kupon diskon terdaftar. Klik "Tambah Kupon Baru" untuk membuat.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    coupons.map((coupon) => (
                                        <TableRow key={coupon.id}>
                                            <TableCell className="px-4 font-mono font-bold text-foreground tracking-wider">
                                                {coupon.code}
                                            </TableCell>
                                            <TableCell className="px-4">
                                                <Badge variant={coupon.type === 'percentage' ? 'indigo' : 'warning'}>
                                                    {coupon.type === 'percentage' ? 'Persentase' : 'Potongan Tetap'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="px-4 font-semibold text-foreground">
                                                {coupon.type === 'percentage' ? `${coupon.value}%` : formatCurrency(coupon.value)}
                                            </TableCell>
                                            <TableCell className="px-4 text-muted-foreground font-medium">
                                                {formatCurrency(coupon.min_spend)}
                                            </TableCell>
                                            <TableCell className="px-4">
                                                <div className="flex flex-col">
                                                    <span className="text-foreground font-semibold text-xs">
                                                        {coupon.used_count} <span className="text-muted-foreground font-normal">/ {coupon.usage_limit ?? '∞'}</span>
                                                    </span>
                                                    {coupon.usage_limit ? (
                                                        <span className="text-[10px] text-muted-foreground mt-0.5">
                                                            {coupon.used_count >= coupon.usage_limit ? 'Penuh' : `${coupon.usage_limit - coupon.used_count} tersisa`}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </TableCell>
                                            <TableCell className="px-4 text-muted-foreground">
                                                <div className="flex items-center gap-1.5">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    <span>
                                                        {coupon.expires_at 
                                                            ? new Date(coupon.expires_at).toLocaleDateString('id-ID', {
                                                                day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                                              }) 
                                                            : 'Selamanya'
                                                        }
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="px-4 text-center">
                                                {coupon.is_active ? (
                                                    <Badge variant="success">
                                                        <CheckCircle />
                                                        <span>Aktif</span>
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="danger">
                                                        <XCircle />
                                                        <span>Non-aktif</span>
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="px-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        onClick={() => openEditModal(coupon)}
                                                        title="Edit Kupon"
                                                    >
                                                        <Edit className="!size-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                                        onClick={() => handleDeleteCoupon(coupon.id)}
                                                        title="Hapus Kupon"
                                                    >
                                                        <Trash2 className="!size-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            {/* CREATE / EDIT MODAL */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Tag className="w-5 h-5 text-emerald-600" />
                            <span>{editMode ? 'Edit Kupon Diskon' : 'Tambah Kupon Diskon Baru'}</span>
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            {editMode ? 'Edit Kupon Diskon' : 'Tambah Kupon Diskon Baru'}
                        </DialogDescription>
                    </DialogHeader>

                    {Object.keys(errors).length > 0 && (
                        <Alert variant="destructive" className="py-2.5">
                            <AlertCircle className="w-4 h-4" />
                            <AlertDescription className="text-xs font-semibold">Silakan periksa kembali isian formulir Anda.</AlertDescription>
                        </Alert>
                    )}

                    <form onSubmit={handleSaveCoupon} className="space-y-4 text-xs">
                        {/* Code */}
                        <div className="space-y-1.5">
                            <Label htmlFor="coupon_code" className="text-xs uppercase tracking-wider">Kode Kupon</Label>
                            <Input
                                id="coupon_code"
                                type="text"
                                required
                                placeholder="Contoh: PROMOAWALTAHUN"
                                value={data.code}
                                onChange={e => setData('code', e.target.value.toUpperCase())}
                                className="font-mono font-bold uppercase tracking-wider"
                            />
                            {errors.code && <p className="text-destructive mt-1 font-semibold">{errors.code}</p>}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {/* Type */}
                            <div className="space-y-1.5">
                                <Label htmlFor="coupon_type" className="text-xs uppercase tracking-wider">Tipe Kupon</Label>
                                <NativeSelect
                                    id="coupon_type"
                                    value={data.type}
                                    onChange={e => setData('type', e.target.value)}
                                >
                                    <option value="percentage">Persentase (%)</option>
                                    <option value="fixed">Potongan Flat (Rp)</option>
                                </NativeSelect>
                                {errors.type && <p className="text-destructive mt-1 font-semibold">{errors.type}</p>}
                            </div>

                            {/* Value */}
                            <div className="space-y-1.5">
                                <Label htmlFor="coupon_value" className="text-xs uppercase tracking-wider">
                                    {data.type === 'percentage' ? 'Nilai Persentase (%)' : 'Jumlah Potongan (Rp)'}
                                </Label>
                                <Input
                                    id="coupon_value"
                                    type="number"
                                    required
                                    min="0.01"
                                    step="any"
                                    placeholder={data.type === 'percentage' ? '10' : '50000'}
                                    value={data.value}
                                    onChange={e => setData('value', e.target.value)}
                                />
                                {errors.value && <p className="text-destructive mt-1 font-semibold">{errors.value}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {/* Min Spend */}
                            <div className="space-y-1.5">
                                <Label htmlFor="coupon_min_spend" className="text-xs uppercase tracking-wider">Minimal Belanja (Rp)</Label>
                                <Input
                                    id="coupon_min_spend"
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={data.min_spend}
                                    onChange={e => setData('min_spend', e.target.value)}
                                />
                                {errors.min_spend && <p className="text-destructive mt-1 font-semibold">{errors.min_spend}</p>}
                            </div>

                            {/* Usage Limit */}
                            <div className="space-y-1.5">
                                <Label htmlFor="coupon_usage_limit" className="text-xs uppercase tracking-wider">Batas Pemakaian</Label>
                                <Input
                                    id="coupon_usage_limit"
                                    type="number"
                                    min="1"
                                    placeholder="Tanpa batas"
                                    value={data.usage_limit}
                                    onChange={e => setData('usage_limit', e.target.value)}
                                />
                                {errors.usage_limit && <p className="text-destructive mt-1 font-semibold">{errors.usage_limit}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {/* Expires At */}
                            <div className="space-y-1.5">
                                <Label htmlFor="coupon_expires_at" className="text-xs uppercase tracking-wider">Tanggal Kadaluarsa</Label>
                                <Input
                                    id="coupon_expires_at"
                                    type="datetime-local"
                                    value={data.expires_at}
                                    onChange={e => setData('expires_at', e.target.value)}
                                />
                                {errors.expires_at && <p className="text-destructive mt-1 font-semibold">{errors.expires_at}</p>}
                            </div>
                        </div>

                        {/* Status Active */}
                        <div className="flex items-center gap-2 pt-2">
                            <Checkbox
                                id="is_active"
                                checked={!!data.is_active}
                                onCheckedChange={checked => setData('is_active', checked === true)}
                            />
                            <Label htmlFor="is_active" className="text-xs uppercase tracking-wider select-none cursor-pointer">
                                Kupon Aktif & Bisa Digunakan
                            </Label>
                            {errors.is_active && <p className="text-destructive mt-1 font-semibold">{errors.is_active}</p>}
                        </div>

                        {/* Footer Buttons */}
                        <DialogFooter className="pt-4 border-t mt-6">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsModalOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={processing}
                            >
                                {processing ? 'Menyimpan...' : 'Simpan Kupon'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* DELETE CONFIRMATION */}
            <AlertDialog open={couponToDelete !== null} onOpenChange={(open) => { if (!open) setCouponToDelete(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Kupon</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus kupon diskon ini?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={confirmDeleteCoupon}>
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AdminLayout>
    );
}
