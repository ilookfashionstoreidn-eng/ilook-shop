import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import {
    Plus,
    Edit,
    Trash2,
    CreditCard,
    CheckCircle,
    XCircle,
    Copy,
    Check,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Badge } from '@/Components/ui/badge';
import { Switch } from '@/Components/ui/switch';
import { Card, CardContent } from '@/Components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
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
import { cn } from '@/lib/utils';

export default function Payments({ bankAccounts }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentAccountId, setCurrentAccountId] = useState(null);
    const [copiedId, setCopiedId] = useState(null);
    const [deleteTargetId, setDeleteTargetId] = useState(null);

    const { data, setData, post, put, delete: destroy, errors, reset, processing } = useForm({
        bank_name: '',
        account_number: '',
        account_holder: '',
        is_active: true,
    });

    const openCreateModal = () => {
        reset();
        setEditMode(false);
        setCurrentAccountId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (account) => {
        setEditMode(true);
        setCurrentAccountId(account.id);
        setData({
            bank_name: account.bank_name,
            account_number: account.account_number,
            account_holder: account.account_holder,
            is_active: account.is_active,
        });
        setIsModalOpen(true);
    };

    const handleSaveAccount = (e) => {
        e.preventDefault();

        if (editMode) {
            put(route('admin.payments.update', currentAccountId), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        } else {
            post(route('admin.payments.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        }
    };

    const handleDeleteAccount = (id) => {
        setDeleteTargetId(id);
    };

    const confirmDeleteAccount = () => {
        const id = deleteTargetId;
        setDeleteTargetId(null);
        destroy(route('admin.payments.destroy', id));
    };

    const handleToggleStatus = (account) => {
        router.put(route('admin.payments.update', account.id), {
            bank_name: account.bank_name,
            account_number: account.account_number,
            account_holder: account.account_holder,
            is_active: !account.is_active,
        }, {
            preserveScroll: true,
        });
    };

    const handleCopyText = (text, id) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    // Helper to get bank badge style
    const getBankColor = (bankName) => {
        const name = bankName.toLowerCase();
        if (name.includes('bca')) return 'bg-blue-50 text-blue-700 border-blue-200';
        if (name.includes('mandiri')) return 'bg-yellow-50 text-yellow-800 border-yellow-200';
        if (name.includes('bni')) return 'bg-orange-50 text-orange-700 border-orange-200';
        if (name.includes('bri')) return 'bg-sky-50 text-sky-700 border-sky-200';
        if (name.includes('gopay')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (name.includes('ovo')) return 'bg-purple-50 text-purple-700 border-purple-200';
        return 'bg-muted text-foreground border-border';
    };

    const fieldLabel = 'text-xs font-semibold text-muted-foreground';

    return (
        <AdminLayout>
            <Head title="Manajemen Rekening Pembayaran - iLook Fashion" />

            <div className="flex flex-col gap-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <CreditCard className="w-6 h-6 text-emerald-600" />
                            Manajemen Rekening Pembayaran
                        </h1>
                        <p className="text-muted-foreground text-sm mt-0.5">Kelola data rekening bank dan e-wallet toko untuk mempermudah verifikasi transfer manual pelanggan.</p>
                    </div>
                    <Button variant="success" onClick={openCreateModal}>
                        <Plus className="w-4 h-4" />
                        <span>Tambah Rekening Baru</span>
                    </Button>
                </div>

                {/* Bank Accounts Table Card */}
                <Card>
                    <CardContent className="p-6">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama Bank</TableHead>
                                    <TableHead>Nomor Rekening</TableHead>
                                    <TableHead>Atas Nama (Pemilik)</TableHead>
                                    <TableHead className="text-center">Status</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {bankAccounts.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan="5" className="text-center py-10 text-muted-foreground font-medium">
                                            Belum ada rekening bank terdaftar. Klik "Tambah Rekening Baru" untuk membuat.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    bankAccounts.map((account) => (
                                        <TableRow key={account.id}>
                                            <TableCell className="py-4 font-semibold">
                                                <Badge variant="outline" className={cn('uppercase tracking-wider', getBankColor(account.bank_name))}>
                                                    {account.bank_name}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="py-4 font-mono font-medium text-foreground">
                                                <div className="flex items-center gap-2">
                                                    <span>{account.account_number}</span>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleCopyText(account.account_number, account.id)}
                                                        className="h-7 w-7 text-muted-foreground"
                                                        title="Salin nomor rekening"
                                                    >
                                                        {copiedId === account.id ? (
                                                            <Check className="w-3.5 h-3.5 text-green-500" />
                                                        ) : (
                                                            <Copy className="w-3.5 h-3.5" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-4 font-medium">
                                                {account.account_holder}
                                            </TableCell>
                                            <TableCell className="py-4 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(account)}
                                                    className="inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-transform active:scale-95"
                                                    title={account.is_active ? 'Klik untuk nonaktifkan' : 'Klik untuk aktifkan'}
                                                >
                                                    {account.is_active ? (
                                                        <Badge variant="success" className="rounded-full cursor-pointer">
                                                            <CheckCircle />
                                                            <span>Aktif</span>
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="danger" className="rounded-full cursor-pointer">
                                                            <XCircle />
                                                            <span>Nonaktif</span>
                                                        </Badge>
                                                    )}
                                                </button>
                                            </TableCell>
                                            <TableCell className="py-4 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => openEditModal(account)}
                                                        className="h-8 w-8 text-muted-foreground hover:text-emerald-600"
                                                        title="Ubah data"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleDeleteAccount(account.id)}
                                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                        title="Hapus data"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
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

            {/* Modal Form */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editMode ? 'Edit Rekening Pembayaran' : 'Tambah Rekening Pembayaran'}
                        </DialogTitle>
                        <DialogDescription className="text-xs">Lengkapi form berikut dengan data rekening valid.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSaveAccount} className="space-y-4">
                        {/* Bank Name */}
                        <div className="space-y-1.5">
                            <Label htmlFor="bank_name" className={fieldLabel}>Nama Bank / Provider</Label>
                            <Input
                                id="bank_name"
                                type="text"
                                placeholder="Contoh: BCA, Mandiri, BNI, GoPay"
                                value={data.bank_name}
                                onChange={(e) => setData('bank_name', e.target.value)}
                                required
                            />
                            {errors.bank_name && (
                                <p className="text-xs text-destructive font-medium">{errors.bank_name}</p>
                            )}
                        </div>

                        {/* Account Number */}
                        <div className="space-y-1.5">
                            <Label htmlFor="account_number" className={fieldLabel}>Nomor Rekening / HP</Label>
                            <Input
                                id="account_number"
                                type="text"
                                placeholder="Masukkan nomor rekening atau nomor HP"
                                value={data.account_number}
                                onChange={(e) => setData('account_number', e.target.value)}
                                required
                            />
                            {errors.account_number && (
                                <p className="text-xs text-destructive font-medium">{errors.account_number}</p>
                            )}
                        </div>

                        {/* Account Holder */}
                        <div className="space-y-1.5">
                            <Label htmlFor="account_holder" className={fieldLabel}>Nama Pemilik Rekening (Atas Nama)</Label>
                            <Input
                                id="account_holder"
                                type="text"
                                placeholder="Masukkan nama lengkap pemilik rekening"
                                value={data.account_holder}
                                onChange={(e) => setData('account_holder', e.target.value)}
                                required
                            />
                            {errors.account_holder && (
                                <p className="text-xs text-destructive font-medium">{errors.account_holder}</p>
                            )}
                        </div>

                        {/* Status */}
                        <div className="flex items-center justify-between py-3 border-y">
                            <div>
                                <Label htmlFor="account_is_active" className="text-xs font-semibold text-foreground">Status Aktif</Label>
                                <p className="text-[10px] text-muted-foreground mt-0.5">Tampilkan rekening ini sebagai opsi pembayaran.</p>
                            </div>
                            <Switch
                                id="account_is_active"
                                checked={!!data.is_active}
                                onCheckedChange={(checked) => setData('is_active', checked)}
                                className="data-[state=checked]:bg-emerald-500"
                            />
                        </div>

                        {/* Actions */}
                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsModalOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="success"
                                disabled={processing}
                            >
                                {processing ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <AlertDialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open) setDeleteTargetId(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Rekening</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus rekening bank ini?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={confirmDeleteAccount}>
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AdminLayout>
    );
}
