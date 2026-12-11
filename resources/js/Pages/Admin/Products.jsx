import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    Search,
    Filter,
    Plus,
    Edit,
    Trash2,
    RefreshCw,
    Image as ImageIcon,
    AlertCircle,
    X,
    Check,
    ArrowRightLeft,
    Tag,
    Video,
    Upload,
    Sparkles,
    Percent,
} from 'lucide-react';
import axios from 'axios';
import { Button, buttonVariants } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { Label } from '@/Components/ui/label';
import { Badge } from '@/Components/ui/badge';
import { Checkbox } from '@/Components/ui/checkbox';
import { NativeSelect } from '@/Components/ui/native-select';
import { Card, CardContent } from '@/Components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/Components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
} from '@/Components/ui/dialog';
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogFooter,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogAction,
    AlertDialogCancel,
} from '@/Components/ui/alert-dialog';
import { toast } from '@/Components/ui/sonner';
import { cn } from '@/lib/utils';

export default function Products({ products, categories, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedCategory, setSelectedCategory] = useState(filters.category_id || '');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || '');
    const [selectedPerPage, setSelectedPerPage] = useState(filters.per_page || '10');
    const [selectedIds, setSelectedIds] = useState([]);
    const [bulkUpdating, setBulkUpdating] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentProductId, setCurrentProductId] = useState(null);
    const [syncingId, setSyncingId] = useState(null);
    const [syncingAll, setSyncingAll] = useState(false);
    const [expandedProducts, setExpandedProducts] = useState({});
    const [uploadingVideo, setUploadingVideo] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    // Confirmation dialogs (replace window.confirm)
    const [pendingBulkStatus, setPendingBulkStatus] = useState(null);
    const [deleteTargetId, setDeleteTargetId] = useState(null);

    const handleVideoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 20 * 1024 * 1024) {
            toast.error('File video terlalu besar. Batas maksimal adalah 20MB.');
            return;
        }

        const formData = new FormData();
        formData.append('video', file);

        setUploadingVideo(true);
        setUploadProgress(0);

        try {
            const response = await axios.post(route('admin.products.upload-video'), formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                },
                onUploadProgress: (progressEvent) => {
                    const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(progress);
                }
            });

            if (response.data && response.data.success) {
                setData('video_url', response.data.url);
            } else {
                toast.error('Gagal mengunggah video.');
            }
        } catch (error) {
            console.error('Error uploading video:', error);
            const msg = error.response?.data?.message || 'Terjadi kesalahan saat mengunggah video.';
            toast.error(msg);
        } finally {
            setUploadingVideo(false);
        }
    };

    const toggleExpandProduct = (productId) => {
        setExpandedProducts(prev => ({
            ...prev,
            [productId]: !prev[productId]
        }));
    };

    // Form setup using Inertia useForm helper
    const { data, setData, post, put, delete: destroy, errors, reset, processing } = useForm({
        name: '',
        category_id: '',
        description: '',
        sku: '',
        weight: 0,
        length: '',
        width: '',
        height: '',
        base_price: 0,
        sale_price: '',
        status: 'active',
        product_type: 'ready',
        images: [],
        video_url: '',
        variants: [
            { name: 'Default', sku: '', price: '', stock: 10, image: '' }
        ]
    });

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(val);
    };

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleApplyFilters = (overrides = {}) => {
        setSelectedIds([]);
        router.get(route('admin.products'), {
            search: searchTerm,
            category_id: selectedCategory,
            status: selectedStatus,
            per_page: selectedPerPage,
            ...overrides,
        }, { preserveState: true });
    };

    // Category/status changing is a discrete choice, not free text — apply
    // it immediately instead of waiting for a separate "Filter" click,
    // which was confusing (dropdown shows the new pick, table still shows
    // the old results until Filter is clicked).
    const handleCategoryChange = (e) => {
        const value = e.target.value;
        setSelectedCategory(value);
        handleApplyFilters({ category_id: value });
    };

    const handleStatusChange = (e) => {
        const value = e.target.value;
        setSelectedStatus(value);
        handleApplyFilters({ status: value });
    };

    const handlePerPageChange = (e) => {
        const value = e.target.value;
        setSelectedPerPage(value);
        handleApplyFilters({ per_page: value });
    };

    // Multi-select for bulk activate/deactivate.
    const toggleSelectOne = (productId) => {
        setSelectedIds((prev) =>
            prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
        );
    };

    const allVisibleIds = products.data.map((p) => p.id);
    const allVisibleSelected = allVisibleIds.length > 0 && allVisibleIds.every((id) => selectedIds.includes(id));

    const toggleSelectAllVisible = () => {
        setSelectedIds(allVisibleSelected ? [] : allVisibleIds);
    };

    const handleBulkStatusUpdate = (status) => {
        if (selectedIds.length === 0) return;
        setPendingBulkStatus(status);
    };

    const confirmBulkStatusUpdate = () => {
        const status = pendingBulkStatus;
        setPendingBulkStatus(null);
        if (!status || selectedIds.length === 0) return;

        setBulkUpdating(true);
        router.post(route('admin.products.bulk-status'), { ids: selectedIds, status }, {
            preserveScroll: true,
            onSuccess: () => setSelectedIds([]),
            onFinish: () => setBulkUpdating(false),
        });
    };

    const handleResetFilters = () => {
        setSearchTerm('');
        setSelectedCategory('');
        setSelectedStatus('');
        setSelectedPerPage('10');
        setSelectedIds([]);
        router.get(route('admin.products'));
    };

    const openCreateModal = () => {
        reset();
        setEditMode(false);
        setCurrentProductId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (product) => {
        setEditMode(true);
        setCurrentProductId(product.id);

        setData({
            name: product.name,
            category_id: product.category_id || '',
            description: product.description || '',
            sku: product.sku || '',
            weight: product.weight,
            length: product.length || '',
            width: product.width || '',
            height: product.height || '',
            base_price: product.base_price,
            sale_price: product.sale_price || '',
            status: product.status,
            product_type: product.product_type || 'ready',
            images: product.images || [],
            video_url: product.video_url || '',
            variants: product.variants.map(v => ({
                id: v.id,
                sku: v.sku,
                name: v.name,
                // Nullish (not ||) — a variant intentionally priced at 0
                // (e.g. a free bundled item) must stay 0, not collapse to ''
                // and silently fall back to the product's base price.
                price: v.price ?? '',
                stock: v.stock,
                image: v.image || ''
            }))
        });

        setIsModalOpen(true);
    };

    const handleSaveProduct = (e) => {
        e.preventDefault();

        if (editMode) {
            put(route('admin.products.update', currentProductId), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                }
            });
        } else {
            post(route('admin.products.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                }
            });
        }
    };

    const handleDeleteProduct = (id) => {
        setDeleteTargetId(id);
    };

    const confirmDeleteProduct = () => {
        if (deleteTargetId !== null) {
            destroy(route('admin.products.destroy', deleteTargetId));
        }
        setDeleteTargetId(null);
    };

    const handleSyncGinee = (id, action) => {
        setSyncingId(id);
        router.post(route('admin.products.sync-ginee', id), { action }, {
            onFinish: () => setSyncingId(null)
        });
    };

    const handleToggleNewArrival = (id) => {
        router.post(route('admin.products.toggle-new-arrival', id), {}, { preserveScroll: true });
    };

    const handleTogglePromo = (id) => {
        router.post(route('admin.products.toggle-promo', id), {}, { preserveScroll: true });
    };

    const handleSyncAllGinee = () => {
        setSyncingAll(true);
        router.post(route('admin.products.sync-all-ginee'), {}, {
            onFinish: () => setSyncingAll(false)
        });
    };

    // Variant Helper functions
    const addVariantRow = () => {
        setData('variants', [
            ...data.variants,
            { sku: '', name: '', price: '', stock: 10, image: '' }
        ]);
    };

    const removeVariantRow = (index) => {
        const list = [...data.variants];
        list.splice(index, 1);
        setData('variants', list);
    };

    const handleVariantChange = (index, field, value) => {
        const list = [...data.variants];
        list[index][field] = value;
        setData('variants', list);
    };

    // "Harga Coret/Promo" only drives the catalog-card badge/strikethrough —
    // ProductDetail.jsx falls back to it only until a variant is picked,
    // then always uses that variant's own Harga Custom. This button applies
    // the same discount ratio (sale_price / base_price) to every variant's
    // *current* price so the discount actually holds once checked out, since
    // variants often already have different prices (e.g. Jumbo vs Standard).
    const applyDiscountToAllVariants = () => {
        const basePrice = parseFloat(data.base_price);
        const salePrice = parseFloat(data.sale_price);

        if (!basePrice || !salePrice || salePrice <= 0 || salePrice >= basePrice) {
            toast.error('Isi dulu Harga Normal dan Harga Coret/Promo yang valid (Harga Coret harus lebih kecil dari Harga Normal) sebelum menerapkan ke semua varian.');
            return;
        }

        const discountRatio = salePrice / basePrice;
        const updated = data.variants.map(v => {
            // v.price === '' means genuinely unset -> fall back to base price.
            // A variant explicitly priced at 0 (e.g. a free bundled item)
            // must stay 0, not get treated as "unset" (|| would do that,
            // since 0 is falsy) and overwritten with a discounted base price.
            const parsed = parseFloat(v.price);
            const currentPrice = Number.isNaN(parsed) ? basePrice : parsed;
            return { ...v, price: Math.round(currentPrice * discountRatio) };
        });
        setData('variants', updated);
    };

    const autoGenerateSKU = () => {
        const baseSKU = data.sku || data.name.substring(0, 3).toUpperCase().replace(/[^a-zA-Z0-9]/g, '');
        if (!baseSKU) return;

        const updated = data.variants.map((v, idx) => {
            const suffix = v.name ? v.name.toUpperCase().replace(/[^a-zA-Z0-9]/g, '-') : idx;
            return {
                ...v,
                sku: `${baseSKU}-${suffix}`
            };
        });
        setData('variants', updated);
    };

    const fieldLabelClass = 'text-xs font-medium text-muted-foreground';
    const smallLabelClass = 'text-[11px] font-medium text-muted-foreground';

    return (
        <AdminLayout>
            <Head title="Kelola Produk iLook" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Katalog Produk</h1>
                        <p className="mt-0.5 text-sm text-muted-foreground">Kelola data produk, varian ukuran/warna, stok gudang, dan sinkronisasi omnichannel Ginee.</p>
                    </div>
                    <div className="flex w-full items-center gap-3 sm:w-auto">
                        <Button
                            variant="outline"
                            onClick={handleSyncAllGinee}
                            disabled={syncingAll}
                            className="flex-1 sm:flex-none"
                        >
                            <RefreshCw className={syncingAll ? 'animate-spin' : ''} />
                            <span>Tarik Produk Ginee</span>
                        </Button>
                        <Button onClick={openCreateModal} className="flex-1 sm:flex-none">
                            <Plus />
                            <span>Tambah Produk</span>
                        </Button>
                    </div>
                </div>

                {/* Filters Row */}
                <Card>
                    <CardContent className="flex flex-col items-center gap-4 p-4 md:flex-row">
                        <div className="relative w-full flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Cari nama produk, SKU..."
                                value={searchTerm}
                                onChange={handleSearchChange}
                                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                                className="pl-9"
                            />
                        </div>

                        <div className="flex w-full flex-wrap items-center gap-3 md:w-auto md:flex-nowrap">
                            <div className="w-full md:w-44">
                                <NativeSelect value={selectedCategory} onChange={handleCategoryChange}>
                                    <option value="">Semua Kategori</option>
                                    {categories.map(cat => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </NativeSelect>
                            </div>

                            <div className="w-full md:w-40">
                                <NativeSelect value={selectedStatus} onChange={handleStatusChange}>
                                    <option value="">Semua Status</option>
                                    <option value="active">Aktif</option>
                                    <option value="inactive">Nonaktif</option>
                                    <option value="out_of_stock">Stok Habis</option>
                                </NativeSelect>
                            </div>

                            <div className="w-full md:w-40">
                                <NativeSelect
                                    value={selectedPerPage}
                                    onChange={handlePerPageChange}
                                    title="Jumlah baris per halaman — pilih Semua untuk pilih massal lintas semua hasil"
                                >
                                    <option value="10">10 / Halaman</option>
                                    <option value="50">50 / Halaman</option>
                                    <option value="100">100 / Halaman</option>
                                    <option value="all">Tampilkan Semua</option>
                                </NativeSelect>
                            </div>

                            <div className="flex w-full items-center gap-2 md:w-auto">
                                <Button
                                    variant="outline"
                                    onClick={handleApplyFilters}
                                    className="flex-1 md:flex-none"
                                >
                                    <Filter />
                                    <span>Filter</span>
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={handleResetFilters}
                                    title="Reset Filter"
                                    className="text-muted-foreground"
                                >
                                    <X />
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Bulk Action Bar — appears once at least 1 product is checked.
                    Pair with "Tampilkan Semua" above to select/act across the
                    whole filtered result instead of just the current page. */}
                {selectedIds.length > 0 && (
                    <div className="flex flex-col justify-between gap-3 rounded-lg border bg-muted p-3 sm:flex-row sm:items-center">
                        <span className="px-1 text-sm font-semibold">
                            {selectedIds.length} produk dipilih
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                size="sm"
                                variant="success"
                                onClick={() => handleBulkStatusUpdate('active')}
                                disabled={bulkUpdating}
                            >
                                <Check />
                                <span>Aktifkan Terpilih</span>
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleBulkStatusUpdate('inactive')}
                                disabled={bulkUpdating}
                            >
                                <X />
                                <span>Nonaktifkan Terpilih</span>
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setSelectedIds([])}
                                disabled={bulkUpdating}
                            >
                                Batal
                            </Button>
                        </div>
                    </div>
                )}

                {/* Products Table Card */}
                <Card className="overflow-hidden">
                    <Table>
                        <TableHeader className="bg-muted/50">
                            <TableRow>
                                <TableHead className="w-12 px-4 text-center">
                                    <Checkbox
                                        checked={allVisibleSelected}
                                        onCheckedChange={toggleSelectAllVisible}
                                        title="Pilih semua produk di halaman ini"
                                        aria-label="Pilih semua produk di halaman ini"
                                    />
                                </TableHead>
                                <TableHead className="px-4">Master Products & Image</TableHead>
                                <TableHead className="px-4">SKU Induk</TableHead>
                                <TableHead className="px-4">Kategori</TableHead>
                                <TableHead className="px-4">Harga Dasar</TableHead>
                                <TableHead className="px-4">Variation</TableHead>
                                <TableHead className="px-4">MSKU</TableHead>
                                <TableHead className="px-4">
                                    <div className="flex items-center gap-1">
                                        <span>Available Stock</span>
                                        <AlertCircle className="h-3.5 w-3.5 text-muted-foreground" />
                                    </div>
                                </TableHead>
                                <TableHead className="px-4">
                                    <div className="flex items-center gap-1">
                                        <span>Stock Status</span>
                                        <AlertCircle className="h-3.5 w-3.5 text-muted-foreground" />
                                    </div>
                                </TableHead>
                                <TableHead className="px-4 text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={10} className="px-6 py-8 text-center font-medium text-muted-foreground">
                                        Tidak ada produk ditemukan.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                products.data.flatMap((product) => {
                                    const variants = product.variants && product.variants.length > 0
                                        ? product.variants
                                        : [{ id: `dummy-${product.id}`, name: 'Default', sku: product.sku || '-', stock: 0 }];

                                    const hasManyVariants = variants.length > 3;
                                    const isExpanded = !!expandedProducts[product.id];
                                    const displayedVariants = hasManyVariants && !isExpanded
                                        ? variants.slice(0, 3)
                                        : variants;

                                    const totalRows = displayedVariants.length + (hasManyVariants ? 1 : 0);

                                    const rows = displayedVariants.map((variant, index) => {
                                        const isFirst = index === 0;
                                        const isLastVariant = index === displayedVariants.length - 1;
                                        const isLastRow = isLastVariant && !hasManyVariants;
                                        const variantCellBorder = isLastRow ? 'border-b' : 'border-b border-dashed';
                                        const isSyncing = syncingId === product.id;

                                        return (
                                            <TableRow key={`${product.id}-${variant.id}`} className="border-b-0">
                                                {isFirst && (
                                                    <>
                                                        <TableCell rowSpan={totalRows} className="w-12 border-b border-r bg-card px-4 text-center align-middle">
                                                            <Checkbox
                                                                checked={selectedIds.includes(product.id)}
                                                                onCheckedChange={() => toggleSelectOne(product.id)}
                                                                aria-label={`Pilih ${product.name}`}
                                                            />
                                                        </TableCell>
                                                        <TableCell rowSpan={totalRows} className="border-b border-r bg-card px-4 align-middle">
                                                            <div className="flex items-center gap-3">
                                                                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
                                                                    {product.images && product.images[0] ? (
                                                                        <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
                                                                    ) : (
                                                                        <ImageIcon className="h-5 w-5 text-muted-foreground" />
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <h4 className="line-clamp-2 max-w-[220px] text-xs font-semibold sm:text-sm" title={product.name}>
                                                                        {product.name}
                                                                    </h4>
                                                                    {product.ginee_product_id && (
                                                                        <div className="mt-0.5 font-mono text-[9px] text-muted-foreground">Ginee: {product.ginee_product_id}</div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell rowSpan={totalRows} className="border-b border-r bg-card px-4 align-middle font-mono text-xs text-muted-foreground">
                                                            {product.sku || '-'}
                                                        </TableCell>
                                                        <TableCell rowSpan={totalRows} className="border-b border-r bg-card px-4 align-middle">
                                                            {product.category ? (
                                                                <span className="flex items-center gap-1.5 text-xs font-medium">
                                                                    <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                                                                    {product.category.name}
                                                                </span>
                                                            ) : (
                                                                <span className="text-muted-foreground">-</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell rowSpan={totalRows} className="border-b border-r bg-card px-4 align-middle font-medium">
                                                            {formatCurrency(product.base_price)}
                                                            {product.sale_price && (
                                                                <div className="text-[10px] text-red-500 line-through">
                                                                    {formatCurrency(product.sale_price)}
                                                                </div>
                                                            )}
                                                        </TableCell>
                                                    </>
                                                )}

                                                {/* Variant details */}
                                                <TableCell className={cn('px-4 font-medium', variantCellBorder)}>
                                                    {variant.name}
                                                </TableCell>
                                                <TableCell className={cn('px-4 font-mono text-xs text-muted-foreground', variantCellBorder)}>
                                                    {variant.sku || '-'}
                                                </TableCell>
                                                <TableCell className={cn('px-4', variantCellBorder)}>
                                                    <div className="flex items-center gap-1">
                                                        <span className={cn('mr-1 text-xs font-semibold sm:text-sm', variant.stock === 0 && 'text-red-500')}>
                                                            {variant.stock}
                                                        </span>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-6 w-6 text-muted-foreground [&_svg]:size-3.5"
                                                            onClick={() => openEditModal(product)}
                                                            title="Edit Detail Produk"
                                                        >
                                                            <Edit />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-6 w-6 text-muted-foreground [&_svg]:size-3.5"
                                                            onClick={() => handleSyncGinee(product.id, 'pull')}
                                                            disabled={isSyncing}
                                                            title="Tarik Stok Terkini dari Ginee"
                                                        >
                                                            <RefreshCw className={isSyncing ? 'animate-spin' : ''} />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                                <TableCell className={cn('px-4', variantCellBorder)}>
                                                    <div className="flex items-center gap-2">
                                                        <Badge variant="info" className="text-[10px]">
                                                            Warehouse
                                                        </Badge>
                                                        {product.status === 'active' ? (
                                                            <Badge variant="success" className="text-[10px]">
                                                                Enable
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="muted" className="text-[10px]">
                                                                Disable
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </TableCell>

                                                {isFirst && (
                                                    <TableCell rowSpan={totalRows} className="whitespace-nowrap border-b border-l bg-card px-4 text-right align-middle">
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            <Button
                                                                variant="outline"
                                                                size="icon"
                                                                className={cn(
                                                                    'h-8 w-8',
                                                                    product.is_new_arrival
                                                                        ? 'border-amber-300 bg-amber-50 text-amber-500 hover:bg-amber-100 hover:text-amber-600'
                                                                        : 'text-muted-foreground hover:text-amber-500',
                                                                )}
                                                                onClick={() => handleToggleNewArrival(product.id)}
                                                                title={product.is_new_arrival ? 'Hapus dari New Arrivals (Beranda)' : 'Tampilkan di New Arrivals (Beranda)'}
                                                            >
                                                                <Sparkles className={product.is_new_arrival ? 'fill-amber-400' : ''} />
                                                            </Button>
                                                            <Button
                                                                variant="outline"
                                                                size="icon"
                                                                className={cn(
                                                                    'h-8 w-8',
                                                                    product.is_promo
                                                                        ? 'border-red-300 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700'
                                                                        : 'text-muted-foreground hover:text-red-600',
                                                                )}
                                                                onClick={() => handleTogglePromo(product.id)}
                                                                title={product.is_promo ? 'Hapus dari Halaman Promo' : 'Tampilkan di Halaman Promo'}
                                                            >
                                                                <Percent />
                                                            </Button>
                                                            <Button
                                                                variant="outline"
                                                                size="icon"
                                                                className="h-8 w-8 text-muted-foreground"
                                                                onClick={() => handleSyncGinee(product.id, 'push')}
                                                                disabled={isSyncing}
                                                                title="Push / Sync ke Ginee"
                                                            >
                                                                <ArrowRightLeft className={isSyncing ? 'animate-spin' : ''} />
                                                            </Button>
                                                            <Button
                                                                variant="outline"
                                                                size="icon"
                                                                className="h-8 w-8 text-muted-foreground"
                                                                onClick={() => openEditModal(product)}
                                                                title="Edit Produk"
                                                            >
                                                                <Edit />
                                                            </Button>
                                                            <Button
                                                                variant="outline"
                                                                size="icon"
                                                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                                onClick={() => handleDeleteProduct(product.id)}
                                                                title="Hapus Produk"
                                                            >
                                                                <Trash2 />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                )}
                                            </TableRow>
                                        );
                                    });

                                    if (hasManyVariants) {
                                        rows.push(
                                            <TableRow key={`${product.id}-toggle`} className="border-b-0 hover:bg-muted/30">
                                                <TableCell colSpan={4} className="border-b px-4 py-2 text-left">
                                                    <Button
                                                        type="button"
                                                        variant="link"
                                                        size="sm"
                                                        className="h-auto p-0 text-xs font-semibold"
                                                        onClick={() => toggleExpandProduct(product.id)}
                                                    >
                                                        {isExpanded ? 'Tampilkan Lebih Sedikit' : `Tampilkan Semua Varian (+${variants.length - 3} Varian)`}
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    }

                                    return rows;
                                })
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination */}
                    {products.links && products.links.length > 3 && (
                        <div className="flex items-center justify-between border-t bg-muted/40 px-6 py-4">
                            <span className="text-xs text-muted-foreground">
                                Menampilkan {products.from || 0} - {products.to || 0} dari {products.total} produk
                            </span>
                            <div className="flex items-center gap-1">
                                {products.links.map((link) => (
                                    <Link
                                        key={link.label}
                                        href={link.url || '#'}
                                        disabled={!link.url}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className={cn(
                                            buttonVariants({ variant: link.active ? 'default' : 'outline', size: 'sm' }),
                                            'h-8 px-3',
                                            !link.url && 'pointer-events-none cursor-not-allowed border-transparent bg-transparent text-muted-foreground/50 shadow-none',
                                        )}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {/* CREATE / EDIT PRODUCT MODAL */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent
                    className="max-w-4xl"
                    onInteractOutside={(e) => {
                        // Don't close the form when the user dismisses a toast.
                        if (e.target?.closest?.('[data-sonner-toaster]')) e.preventDefault();
                    }}
                >
                    <DialogHeader>
                        <DialogTitle className="text-xl">
                            {editMode ? 'Ubah Detail Produk' : 'Tambah Produk Baru'}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSaveProduct} className="space-y-6 text-sm">
                        {/* General Fields */}
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="product-name" className={fieldLabelClass}>Nama Produk</Label>
                                <Input
                                    id="product-name"
                                    type="text"
                                    required
                                    value={data.name}
                                    onChange={e => setData('name', e.target.value)}
                                />
                                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="product-category" className={fieldLabelClass}>Kategori</Label>
                                <NativeSelect
                                    id="product-category"
                                    value={data.category_id}
                                    onChange={e => setData('category_id', e.target.value)}
                                >
                                    <option value="">Pilih Kategori</option>
                                    {categories.map(cat => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </NativeSelect>
                                {errors.category_id && <p className="text-xs text-destructive">{errors.category_id}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="product-sku" className={fieldLabelClass}>SKU Induk (Base SKU)</Label>
                                <Input
                                    id="product-sku"
                                    type="text"
                                    value={data.sku}
                                    onChange={e => setData('sku', e.target.value)}
                                    placeholder="Contoh: DRS-SATIN"
                                    className="font-mono"
                                />
                                {errors.sku && <p className="text-xs text-destructive">{errors.sku}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="product-status" className={fieldLabelClass}>Status Publikasi</Label>
                                <NativeSelect
                                    id="product-status"
                                    value={data.status}
                                    onChange={e => setData('status', e.target.value)}
                                >
                                    <option value="active">Aktif</option>
                                    <option value="inactive">Nonaktif</option>
                                    <option value="out_of_stock">Stok Habis</option>
                                </NativeSelect>
                                {errors.status && <p className="text-xs text-destructive">{errors.status}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="product-type" className={fieldLabelClass}>Tipe Produk</Label>
                                <NativeSelect
                                    id="product-type"
                                    value={data.product_type}
                                    onChange={e => setData('product_type', e.target.value)}
                                >
                                    <option value="ready">Ready Stock</option>
                                    <option value="pre_order">Pre-Order</option>
                                </NativeSelect>
                                {errors.product_type && <p className="text-xs text-destructive">{errors.product_type}</p>}
                                <p className="text-[11px] text-muted-foreground">Ready = bisa dikirim 1 hari setelah checkout. Pre-Order = bisa dikirim hingga 18 hari.</p>
                            </div>
                        </div>

                        {/* Logistics Details */}
                        <div className="space-y-4 rounded-lg border bg-muted/40 p-4">
                            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                                Detail Pengiriman & Dimensi (Raja Ongkir)
                            </h3>
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="product-weight" className={smallLabelClass}>Berat (Gram)</Label>
                                    <Input
                                        id="product-weight"
                                        type="number"
                                        required
                                        value={data.weight}
                                        onChange={e => setData('weight', parseInt(e.target.value) || 0)}
                                        className="bg-background"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="product-length" className={smallLabelClass}>Panjang (cm)</Label>
                                    <Input
                                        id="product-length"
                                        type="number"
                                        value={data.length}
                                        onChange={e => setData('length', e.target.value)}
                                        className="bg-background"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="product-width" className={smallLabelClass}>Lebar (cm)</Label>
                                    <Input
                                        id="product-width"
                                        type="number"
                                        value={data.width}
                                        onChange={e => setData('width', e.target.value)}
                                        className="bg-background"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="product-height" className={smallLabelClass}>Tinggi (cm)</Label>
                                    <Input
                                        id="product-height"
                                        type="number"
                                        value={data.height}
                                        onChange={e => setData('height', e.target.value)}
                                        className="bg-background"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Pricing Details */}
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="product-base-price" className={fieldLabelClass}>Harga Normal (IDR)</Label>
                                <Input
                                    id="product-base-price"
                                    type="number"
                                    required
                                    value={data.base_price}
                                    onChange={e => setData('base_price', parseFloat(e.target.value) || 0)}
                                />
                                {errors.base_price && <p className="text-xs text-destructive">{errors.base_price}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="product-sale-price" className={fieldLabelClass}>Harga Coret / Promo (IDR)</Label>
                                <Input
                                    id="product-sale-price"
                                    type="number"
                                    value={data.sale_price}
                                    onChange={e => setData('sale_price', e.target.value)}
                                    placeholder="Kosongkan jika tidak ada promo"
                                />
                                {errors.sale_price && <p className="text-xs text-destructive">{errors.sale_price}</p>}
                            </div>
                        </div>

                        {/* Description rich textarea */}
                        <div className="space-y-1.5">
                            <Label htmlFor="product-description" className={fieldLabelClass}>Deskripsi Produk (HTML format)</Label>
                            <Textarea
                                id="product-description"
                                rows="4"
                                value={data.description}
                                onChange={e => setData('description', e.target.value)}
                                placeholder="Tuliskan deskripsi lengkap produk..."
                            />
                            {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
                        </div>

                        {/* Images configuration */}
                        <div className="space-y-2">
                            <Label className={cn(fieldLabelClass, 'block')}>Foto Produk (Mock URL list)</Label>
                            <div className="grid grid-cols-2 gap-3">
                                <Input
                                    type="text"
                                    placeholder="Image URL 1"
                                    value={data.images[0] || ''}
                                    onChange={e => {
                                        const updated = [...data.images];
                                        updated[0] = e.target.value;
                                        setData('images', updated);
                                    }}
                                    className="text-xs"
                                />
                                <Input
                                    type="text"
                                    placeholder="Image URL 2"
                                    value={data.images[1] || ''}
                                    onChange={e => {
                                        const updated = [...data.images];
                                        updated[1] = e.target.value;
                                        setData('images', updated);
                                    }}
                                    className="text-xs"
                                />
                            </div>
                        </div>

                        {/* Video Configuration */}
                        <div className="space-y-4 rounded-lg border bg-muted/40 p-4">
                            <div className="flex items-center gap-2">
                                <Video className="h-4 w-4 text-muted-foreground" />
                                <h3 className="text-sm font-semibold">Video Produk</h3>
                            </div>
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="product-video-url" className={fieldLabelClass}>URL Video (YouTube / Direct Link)</Label>
                                    <Input
                                        id="product-video-url"
                                        type="text"
                                        placeholder="Contoh: https://www.youtube.com/watch?v=..."
                                        value={data.video_url || ''}
                                        onChange={e => setData('video_url', e.target.value)}
                                        className="bg-background"
                                    />
                                    {errors.video_url && <p className="text-xs text-destructive">{errors.video_url}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label className={fieldLabelClass}>Unggah File Video (.mp4, .mov, max 20MB)</Label>
                                    <div className="flex items-center gap-3">
                                        <label
                                            className={cn(
                                                buttonVariants({ variant: 'outline' }),
                                                'flex-1 cursor-pointer border-dashed',
                                                uploadingVideo && 'pointer-events-none opacity-60',
                                            )}
                                        >
                                            <Upload />
                                            <span>{uploadingVideo ? 'Mengunggah...' : 'Pilih & Unggah Video'}</span>
                                            <input
                                                type="file"
                                                accept="video/*"
                                                onChange={handleVideoUpload}
                                                disabled={uploadingVideo}
                                                className="hidden"
                                            />
                                        </label>
                                        {data.video_url && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setData('video_url', '')}
                                                className="text-destructive hover:text-destructive"
                                            >
                                                Hapus
                                            </Button>
                                        )}
                                    </div>
                                    {uploadProgress > 0 && uploadProgress < 100 && (
                                        <div className="mt-2 h-1.5 w-full rounded-full bg-muted">
                                            <div className="h-1.5 rounded-full bg-primary transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            {data.video_url && (
                                <div className="flex items-center gap-3 rounded-md border bg-background p-3">
                                    <span className="text-xs font-medium text-muted-foreground">Aktif:</span>
                                    <span className="flex-1 truncate font-mono text-xs">{data.video_url}</span>
                                    <div className="flex h-8 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded border bg-muted">
                                        <Video className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Dynamic Variants Setup */}
                        <div className="space-y-4 rounded-lg border bg-muted/40 p-4">
                            <div className="flex flex-col justify-between gap-2 border-b pb-3 sm:flex-row sm:items-center">
                                <div>
                                    <h3 className="text-sm font-semibold">Konfigurasi Varian Produk</h3>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground">Wajib memiliki minimal 1 varian (isi nama "Default" jika tidak ada opsi khusus)</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={applyDiscountToAllVariants}
                                        title="Hitung persentase dari Harga Normal & Harga Coret/Promo di atas, lalu terapkan potongan yang sama ke Harga Custom tiap varian (dari harga masing-masing saat ini)"
                                        className="text-red-600 hover:text-red-700"
                                    >
                                        <Percent />
                                        <span>Terapkan Diskon ke Semua Varian</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={autoGenerateSKU}
                                    >
                                        Auto-generate SKU Varian
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={addVariantRow}
                                    >
                                        <Plus />
                                        <span>Tambah Varian</span>
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {data.variants.map((variant, idx) => (
                                    <div key={idx} className="relative flex flex-col items-center gap-3 rounded-md border bg-background p-3 shadow-sm sm:flex-row">
                                        <div className="grid w-full flex-1 grid-cols-1 gap-3 sm:grid-cols-5">
                                            <div className="space-y-1">
                                                <Label className={smallLabelClass}>Nama Varian (Contoh: S / Hitam)</Label>
                                                <Input
                                                    type="text"
                                                    required
                                                    placeholder="Varian"
                                                    value={variant.name}
                                                    onChange={e => handleVariantChange(idx, 'name', e.target.value)}
                                                    className="h-8 text-xs"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className={smallLabelClass}>SKU Varian (Karakter Unik)</Label>
                                                <Input
                                                    type="text"
                                                    required
                                                    placeholder="SKU"
                                                    value={variant.sku}
                                                    onChange={e => handleVariantChange(idx, 'sku', e.target.value)}
                                                    className="h-8 font-mono text-xs"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className={smallLabelClass}>Harga Custom (Kosongkan = default)</Label>
                                                <Input
                                                    type="number"
                                                    placeholder="Harga custom"
                                                    value={variant.price}
                                                    onChange={e => handleVariantChange(idx, 'price', e.target.value)}
                                                    className="h-8 text-xs"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className={smallLabelClass}>Stok Gudang (Awal)</Label>
                                                <Input
                                                    type="number"
                                                    required
                                                    placeholder="Stok"
                                                    value={variant.stock}
                                                    onChange={e => handleVariantChange(idx, 'stock', parseInt(e.target.value) || 0)}
                                                    className="h-8 text-xs"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className={cn(smallLabelClass, 'flex items-center gap-1')}>
                                                    <ImageIcon className="h-3 w-3" /> Foto Varian (URL)
                                                </Label>
                                                <div className="flex items-center gap-1.5">
                                                    <Input
                                                        type="text"
                                                        placeholder="https://..."
                                                        value={variant.image || ''}
                                                        onChange={e => handleVariantChange(idx, 'image', e.target.value)}
                                                        className="h-8 font-mono text-xs"
                                                    />
                                                    {variant.image && (
                                                        <img
                                                            src={variant.image}
                                                            alt="preview"
                                                            className="h-8 w-8 flex-shrink-0 rounded border object-cover"
                                                            onError={e => e.target.style.display = 'none'}
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {data.variants.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                onClick={() => removeVariantRow(idx)}
                                                className="mt-4 h-8 w-8 text-destructive hover:text-destructive sm:mt-0"
                                                title="Hapus Varian"
                                            >
                                                <X />
                                            </Button>
                                        )}
                                    </div>
                                ))}
                                {errors.variants && <p className="text-xs font-semibold text-destructive">{errors.variants}</p>}
                            </div>
                        </div>

                        {/* Modal Footer Buttons */}
                        <DialogFooter className="border-t pt-4">
                            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {editMode ? 'Simpan Perubahan' : 'Tambah Produk'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* BULK STATUS CONFIRMATION */}
            <AlertDialog open={pendingBulkStatus !== null} onOpenChange={(open) => { if (!open) setPendingBulkStatus(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {pendingBulkStatus === 'active' ? 'Aktifkan Terpilih' : 'Nonaktifkan Terpilih'}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {`Yakin ingin ${pendingBulkStatus === 'active' ? 'mengaktifkan' : 'menonaktifkan'} ${selectedIds.length} produk terpilih?`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmBulkStatusUpdate}>
                            Ya, Lanjutkan
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* DELETE CONFIRMATION */}
            <AlertDialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open) setDeleteTargetId(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Produk</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus produk ini? Semua varian dan stok di dalamnya juga akan terhapus.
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
