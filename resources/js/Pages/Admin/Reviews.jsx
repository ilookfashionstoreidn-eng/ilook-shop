import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    Search,
    Filter,
    Plus,
    Edit,
    Trash2,
    X,
    Star,
    Calendar,
    MessageSquare,
    User,
    Check,
    AlertCircle
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { Label } from '@/Components/ui/label';
import { NativeSelect } from '@/Components/ui/native-select';
import { Badge } from '@/Components/ui/badge';
import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
import { Card, CardContent } from '@/Components/ui/card';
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

export default function Reviews({ reviews, products, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedRating, setSelectedRating] = useState(filters.rating || '');
    const [selectedProduct, setSelectedProduct] = useState(filters.product_id || '');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentReviewId, setCurrentReviewId] = useState(null);
    const [reviewToDelete, setReviewToDelete] = useState(null);

    // Form setup using Inertia useForm helper
    const { data, setData, post, put, delete: destroy, errors, reset, processing } = useForm({
        product_id: '',
        user_name: '',
        rating: 5,
        comment: '',
        review_date: new Date().toISOString().split('T')[0] // default to today YYYY-MM-DD
    });

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleApplyFilters = () => {
        router.get(route('admin.reviews'), {
            search: searchTerm,
            rating: selectedRating,
            product_id: selectedProduct
        }, { preserveState: true });
    };

    const handleResetFilters = () => {
        setSearchTerm('');
        setSelectedRating('');
        setSelectedProduct('');
        router.get(route('admin.reviews'));
    };

    const openCreateModal = () => {
        reset();
        setData({
            product_id: products[0]?.id || '',
            user_name: '',
            rating: 5,
            comment: '',
            review_date: new Date().toISOString().split('T')[0]
        });
        setEditMode(false);
        setCurrentReviewId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (review) => {
        setEditMode(true);
        setCurrentReviewId(review.id);

        setData({
            product_id: review.product_id,
            user_name: review.user_name,
            rating: review.rating,
            comment: review.comment || '',
            review_date: review.review_date 
                ? new Date(review.review_date).toISOString().split('T')[0]
                : new Date().toISOString().split('T')[0]
        });

        setIsModalOpen(true);
    };

    const handleSaveReview = (e) => {
        e.preventDefault();

        if (editMode) {
            put(route('admin.reviews.update', currentReviewId), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                }
            });
        } else {
            post(route('admin.reviews.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                }
            });
        }
    };

    const handleDeleteReview = (id) => {
        setReviewToDelete(id);
    };

    const confirmDeleteReview = () => {
        if (reviewToDelete !== null) {
            destroy(route('admin.reviews.destroy', reviewToDelete));
        }
        setReviewToDelete(null);
    };

    // Render stars helper
    const renderStars = (count, size = "w-4 h-4") => {
        return (
            <div className="flex items-center text-amber-400 gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                        key={s}
                        className={`${size} ${s <= count ? 'fill-amber-400' : 'text-muted-foreground/30'}`}
                    />
                ))}
            </div>
        );
    };

    return (
        <AdminLayout>
            <Head title="Kelola Review Palsu iLook" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">Review & Rating Pembeli</h1>
                        <p className="text-muted-foreground text-sm mt-0.5">Tambahkan fake rating dan ulasan pada produk agar terlihat ramai pembeli di halaman detail produk.</p>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <Button onClick={openCreateModal} className="flex-1 sm:flex-none">
                            <Plus />
                            <span>Tambah Ulasan</span>
                        </Button>
                    </div>
                </div>

                {/* Filters Row */}
                <Card>
                    <CardContent className="p-4 flex flex-col lg:flex-row items-center gap-4">
                        <div className="relative flex-1 w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Cari nama reviewer, isi ulasan..."
                                value={searchTerm}
                                onChange={handleSearchChange}
                                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                                className="pl-9"
                            />
                        </div>

                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full lg:w-auto">
                            <div className="w-full sm:w-60">
                                <NativeSelect
                                    value={selectedProduct}
                                    onChange={(e) => setSelectedProduct(e.target.value)}
                                >
                                    <option value="">Semua Produk</option>
                                    {products.map(prod => (
                                        <option key={prod.id} value={prod.id}>{prod.name}</option>
                                    ))}
                                </NativeSelect>
                            </div>

                            <div className="w-full sm:w-40">
                                <NativeSelect
                                    value={selectedRating}
                                    onChange={(e) => setSelectedRating(e.target.value)}
                                >
                                    <option value="">Semua Rating</option>
                                    <option value="5">⭐⭐⭐⭐⭐ (5)</option>
                                    <option value="4">⭐⭐⭐⭐ (4)</option>
                                    <option value="3">⭐⭐⭐ (3)</option>
                                    <option value="2">⭐⭐ (2)</option>
                                    <option value="1">⭐ (1)</option>
                                </NativeSelect>
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <Button
                                    variant="outline"
                                    onClick={handleApplyFilters}
                                    className="flex-1 sm:flex-none"
                                >
                                    <Filter />
                                    <span>Filter</span>
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={handleResetFilters}
                                    className="text-muted-foreground"
                                    title="Reset Filter"
                                >
                                    <X />
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Reviews Table Card */}
                <Card className="overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="px-6">Produk</TableHead>
                                <TableHead className="px-6">Nama Reviewer</TableHead>
                                <TableHead className="px-6">Rating</TableHead>
                                <TableHead className="px-6">Komentar Ulasan</TableHead>
                                <TableHead className="px-6">Tanggal Review</TableHead>
                                <TableHead className="px-6 text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reviews.data.length === 0 ? (
                                <TableRow className="hover:bg-transparent">
                                    <TableCell colSpan="6" className="px-6 py-8 text-center text-muted-foreground font-medium">
                                        Tidak ada ulasan ditemukan.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                reviews.data.map((review) => (
                                    <TableRow key={review.id}>
                                        <TableCell className="px-6 py-4 font-semibold text-foreground max-w-xs truncate">
                                            {review.product?.name || <span className="text-destructive">Produk Terhapus</span>}
                                        </TableCell>
                                        <TableCell className="px-6 py-4 font-medium">
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-7 w-7">
                                                    <AvatarFallback className="bg-emerald-50 text-emerald-600 font-bold text-xs uppercase border border-emerald-100">
                                                        {review.user_name ? review.user_name[0] : 'U'}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex flex-col">
                                                    <span className="font-semibold">{review.user_name}</span>
                                                    {review.order_id && (
                                                        <Badge variant="info" className="mt-0.5 w-max px-1.5 py-0 text-[9px] font-extrabold uppercase tracking-widest">
                                                            Verified Buyer
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-6 py-4">
                                            {renderStars(review.rating, "w-4 h-4")}
                                        </TableCell>
                                        <TableCell className="px-6 py-4 text-muted-foreground max-w-md">
                                            {review.comment ? (
                                                <span className="line-clamp-2" title={review.comment}>
                                                    {review.comment}
                                                </span>
                                            ) : (
                                                <span className="text-muted-foreground/60 italic">Tanpa komentar ulasan</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="px-6 py-4 text-muted-foreground text-xs font-medium font-mono">
                                            {new Date(review.review_date || review.created_at).toLocaleDateString('id-ID', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </TableCell>
                                        <TableCell className="px-6 py-4 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() => openEditModal(review)}
                                                    title="Edit Ulasan"
                                                >
                                                    <Edit />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                    onClick={() => handleDeleteReview(review.id)}
                                                    title="Hapus Ulasan"
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination */}
                    {reviews.links && reviews.links.length > 3 && (
                        <div className="px-6 py-4 bg-muted/40 border-t flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                                Menampilkan {reviews.from || 0} - {reviews.to || 0} dari {reviews.total} ulasan
                            </span>
                            <div className="flex items-center gap-1">
                                {reviews.links.map((link) => (
                                    <Button
                                        key={link.label}
                                        asChild
                                        size="sm"
                                        variant={link.active ? 'default' : link.url ? 'outline' : 'ghost'}
                                        className={!link.url ? 'text-muted-foreground/60 cursor-not-allowed' : ''}
                                    >
                                        <Link
                                            href={link.url || '#'}
                                            disabled={!link.url}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {/* CREATE / EDIT MODAL */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-lg">
                    {/* Modal Header */}
                    <DialogHeader>
                        <DialogTitle className="text-xl">
                            {editMode ? 'Ubah Ulasan / Rating' : 'Tambah Ulasan Baru'}
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            {editMode ? 'Ubah Ulasan / Rating' : 'Tambah Ulasan Baru'}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Form */}
                    <form onSubmit={handleSaveReview} className="space-y-5">
                        {/* Product Selection */}
                        <div className="space-y-1.5">
                            <Label htmlFor="review_product" className="text-xs text-muted-foreground uppercase">Pilih Produk</Label>
                            <NativeSelect
                                id="review_product"
                                required
                                value={data.product_id}
                                onChange={e => setData('product_id', e.target.value)}
                            >
                                <option value="" disabled>Pilih Produk</option>
                                {products.map(prod => (
                                    <option key={prod.id} value={prod.id}>{prod.name}</option>
                                ))}
                            </NativeSelect>
                            {errors.product_id && <p className="text-xs text-destructive">{errors.product_id}</p>}
                        </div>

                        {/* Reviewer Name */}
                        <div className="space-y-1.5">
                            <Label htmlFor="review_user_name" className="text-xs text-muted-foreground uppercase">Nama Reviewer (Pembeli)</Label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    id="review_user_name"
                                    type="text"
                                    required
                                    placeholder="Contoh: Sarah Wijaya"
                                    value={data.user_name}
                                    onChange={e => setData('user_name', e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                            {errors.user_name && <p className="text-xs text-destructive">{errors.user_name}</p>}
                        </div>

                        {/* Rating Stars Input */}
                        <div className="space-y-1.5">
                            <Label className="text-xs text-muted-foreground uppercase block">Rating Bintang</Label>
                            <div className="flex items-center gap-1.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => setData('rating', star)}
                                        className="p-1 rounded-md hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                    >
                                        <Star
                                            className={`w-8 h-8 ${
                                                star <= data.rating
                                                    ? 'fill-amber-400 text-amber-400'
                                                    : 'text-muted-foreground/40 hover:text-amber-300'
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>
                            {errors.rating && <p className="text-xs text-destructive">{errors.rating}</p>}
                        </div>

                        {/* Comment */}
                        <div className="space-y-1.5">
                            <Label htmlFor="review_comment" className="text-xs text-muted-foreground uppercase">Isi Ulasan / Komentar (Opsional)</Label>
                            <div className="relative">
                                <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                                <Textarea
                                    id="review_comment"
                                    rows="3"
                                    placeholder="Tuliskan ulasan mengenai produk ini..."
                                    value={data.comment}
                                    onChange={e => setData('comment', e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                            {errors.comment && <p className="text-xs text-destructive">{errors.comment}</p>}
                        </div>

                        {/* Review Date */}
                        <div className="space-y-1.5">
                            <Label htmlFor="review_date" className="text-xs text-muted-foreground uppercase">Tanggal Review (Opsional)</Label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    id="review_date"
                                    type="date"
                                    value={data.review_date}
                                    onChange={e => setData('review_date', e.target.value)}
                                    className="pl-9 font-mono"
                                />
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1">Kosongkan/pilih tanggal yang diinginkan. Fitur ini berguna untuk backdating ulasan agar terlihat natural.</p>
                            {errors.review_date && <p className="text-xs text-destructive">{errors.review_date}</p>}
                        </div>

                        {/* Action Buttons */}
                        <DialogFooter className="pt-4 border-t">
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
                                {processing ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* DELETE CONFIRMATION */}
            <AlertDialog open={reviewToDelete !== null} onOpenChange={(open) => { if (!open) setReviewToDelete(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Ulasan</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus rating/ulasan ini?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={confirmDeleteReview}>
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AdminLayout>
    );
}
