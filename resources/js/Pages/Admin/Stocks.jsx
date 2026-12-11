import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import {
    Search,
    ArrowUpRight,
    ArrowDownRight,
    X,
    History,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Badge } from '@/Components/ui/badge';
import { NativeSelect } from '@/Components/ui/native-select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/Components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/Components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
} from '@/Components/ui/dialog';

export default function Stocks({ stocks, stockLogs, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedVariant, setSelectedVariant] = useState(null);

    const { data, setData, put, errors, reset, processing } = useForm({
        stock: 0,
        reason: 'Penyesuaian Manual',
    });

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleApplySearch = () => {
        router.get(route('admin.stocks'), { search: searchTerm }, { preserveState: true });
    };

    const handleResetSearch = () => {
        setSearchTerm('');
        router.get(route('admin.stocks'));
    };

    const openAdjustModal = (variant) => {
        setSelectedVariant(variant);
        setData({
            stock: variant.stock,
            reason: 'Penyesuaian Manual',
        });
        setIsModalOpen(true);
    };

    const handleSaveStock = (e) => {
        e.preventDefault();
        put(route('admin.stocks.update', selectedVariant.id), {
            onSuccess: () => {
                setIsModalOpen(false);
                reset();
            },
        });
    };

    return (
        <AdminLayout>
            <Head title="Manajemen Stok iLook" />

            <div className="flex flex-col gap-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Manajemen Inventori & Stok</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">Pantau jumlah stok masing-masing varian secara real-time, lakukan koreksi stok, dan lihat riwayat log mutasi.</p>
                </div>

                {/* Main Content Layout */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Stocks List Card (Left/Center) */}
                    <Card className="lg:col-span-2">
                        <CardHeader className="flex flex-col justify-between gap-4 space-y-0 sm:flex-row sm:items-center">
                            <div className="space-y-1.5">
                                <CardTitle>Stok per Varian</CardTitle>
                                <CardDescription>Daftar item siap jual dan stok fisiknya</CardDescription>
                            </div>

                            {/* Search bar */}
                            <div className="relative flex items-center gap-2">
                                <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="text"
                                    placeholder="Cari SKU, nama..."
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    onKeyDown={(e) => e.key === 'Enter' && handleApplySearch()}
                                    className="w-full pl-9 pr-8 sm:w-56"
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={handleResetSearch}
                                        className="absolute right-3 text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            {/* Stocks Table */}
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Varian SKU</TableHead>
                                        <TableHead>Produk</TableHead>
                                        <TableHead>Varian</TableHead>
                                        <TableHead>Stok Saat Ini</TableHead>
                                        <TableHead className="text-right">Koreksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {stocks.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="py-6 text-center font-medium text-muted-foreground">Tidak ada item ditemukan.</TableCell>
                                        </TableRow>
                                    ) : (
                                        stocks.data.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="font-mono text-xs font-semibold text-muted-foreground">{item.sku}</TableCell>
                                                <TableCell className="font-medium">{item.product ? item.product.name : 'N/A'}</TableCell>
                                                <TableCell className="text-muted-foreground">{item.name}</TableCell>
                                                <TableCell>
                                                    <Badge variant={item.stock === 0 ? 'danger' : item.stock <= 5 ? 'warning' : 'success'}>
                                                        {item.stock} Pcs
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="outline" size="sm" onClick={() => openAdjustModal(item)}>
                                                        Koreksi
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>

                            {/* Pagination */}
                            {stocks.links && stocks.links.length > 3 && (
                                <div className="flex items-center justify-between border-t pt-4">
                                    <span className="text-xs text-muted-foreground">
                                        Halaman {stocks.current_page} dari {stocks.last_page}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        {stocks.links.filter(l => l.url).map((link) => (
                                            <Button
                                                key={link.label}
                                                variant={link.active ? 'default' : 'outline'}
                                                size="sm"
                                                className="h-7 px-2.5"
                                                onClick={() => router.get(link.url, { search: searchTerm }, { preserveState: true })}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Stock Mutation Log Cards (Right Panel) */}
                    <Card className="flex max-h-[80vh] flex-col overflow-hidden">
                        <CardHeader className="flex flex-row items-center gap-2 space-y-0 border-b pb-4">
                            <History className="h-5 w-5 text-muted-foreground" />
                            <div className="space-y-1">
                                <CardTitle className="text-base">Log Mutasi Stok</CardTitle>
                                <CardDescription className="text-xs">Riwayat keluar masuk barang (30 Terakhir)</CardDescription>
                            </div>
                        </CardHeader>

                        <CardContent className="flex-1 space-y-3 overflow-y-auto pt-4">
                            {stockLogs.length === 0 ? (
                                <div className="py-8 text-center text-xs text-muted-foreground">Belum ada mutasi stok tercatat.</div>
                            ) : (
                                stockLogs.map((log) => {
                                    const isPositive = log.change > 0;
                                    return (
                                        <div key={log.id} className="space-y-2 rounded-lg border bg-muted/40 p-3 text-xs">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-mono font-semibold text-muted-foreground">{log.sku}</span>
                                                <Badge variant={isPositive ? 'success' : 'danger'} className="gap-0.5 px-1.5 text-[10px]">
                                                    {isPositive ? <ArrowUpRight /> : <ArrowDownRight />}
                                                    {isPositive ? '+' : ''}{log.change}
                                                </Badge>
                                            </div>

                                            <div>
                                                {log.product_name} · <span className="text-muted-foreground">{log.variant_name}</span>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 border-t pt-2 text-[10px] text-muted-foreground">
                                                <span>Alasan: <span className="font-medium text-foreground">{log.reason}</span></span>
                                                <span>
                                                    {new Date(log.created_at).toLocaleDateString('id-ID', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* ADJUST STOCK MODAL */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Koreksi Stok Varian</DialogTitle>
                    </DialogHeader>

                    {selectedVariant && (
                        <form onSubmit={handleSaveStock} className="space-y-4 text-sm">
                            <div className="space-y-1 rounded-lg border bg-muted/40 p-3.5">
                                <div className="font-semibold">{selectedVariant.product?.name}</div>
                                <div className="text-xs text-muted-foreground">Varian: <span className="font-bold text-foreground">{selectedVariant.name}</span></div>
                                <div className="font-mono text-[10px] text-muted-foreground">SKU: {selectedVariant.sku}</div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="stock-new">Jumlah Stok Baru</Label>
                                <Input
                                    id="stock-new"
                                    type="number"
                                    required
                                    min="0"
                                    value={data.stock}
                                    onChange={(e) => setData('stock', parseInt(e.target.value) || 0)}
                                    className="font-bold"
                                />
                                {errors.stock && <p className="text-xs text-destructive">{errors.stock}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="stock-reason">Alasan Penyesuaian</Label>
                                <NativeSelect
                                    id="stock-reason"
                                    value={data.reason}
                                    onChange={(e) => setData('reason', e.target.value)}
                                >
                                    <option value="Penyesuaian Manual">Penyesuaian Manual (Stocktake)</option>
                                    <option value="Barang Rusak / Defect">Barang Rusak / Defect</option>
                                    <option value="Restock Penjual">Restock Barang Masuk</option>
                                    <option value="Ginee Sync Update">Sinkronisasi Omnichannel Ginee</option>
                                </NativeSelect>
                                {errors.reason && <p className="text-xs text-destructive">{errors.reason}</p>}
                            </div>

                            <DialogFooter className="pt-2">
                                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                                    Batal
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    Simpan Stok
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
}
