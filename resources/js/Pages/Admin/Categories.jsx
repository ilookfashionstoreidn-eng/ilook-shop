import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm } from '@inertiajs/react';
import {
    Plus,
    Edit,
    Trash2,
    Folder,
    ChevronRight,
    FolderOpen,
    Tag,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { NativeSelect } from '@/Components/ui/native-select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/Components/ui/card';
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

export default function Categories({ categories, parentCategories }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentCategoryId, setCurrentCategoryId] = useState(null);
    const [deleteTargetId, setDeleteTargetId] = useState(null);

    const { data, setData, post, put, delete: destroy, errors, reset, processing } = useForm({
        name: '',
        parent_id: '',
        sort_order: 0,
        image_url: '',
    });

    const openCreateModal = () => {
        reset();
        setEditMode(false);
        setCurrentCategoryId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (category) => {
        setEditMode(true);
        setCurrentCategoryId(category.id);
        setData({
            name: category.name,
            parent_id: category.parent_id || '',
            sort_order: category.sort_order,
            image_url: category.image_url || '',
        });
        setIsModalOpen(true);
    };

    const handleSaveCategory = (e) => {
        e.preventDefault();

        if (editMode) {
            put(route('admin.categories.update', currentCategoryId), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        } else {
            post(route('admin.categories.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        }
    };

    const handleDeleteCategory = (id) => {
        setDeleteTargetId(id);
    };

    const confirmDeleteCategory = () => {
        if (deleteTargetId !== null) {
            destroy(route('admin.categories.destroy', deleteTargetId));
        }
        setDeleteTargetId(null);
    };

    // Build categories nesting structure for display
    const buildCategoryTree = () => {
        const rootCategories = categories.filter((c) => !c.parent_id);

        return rootCategories.map((root) => {
            const children = categories.filter((c) => c.parent_id === root.id);
            return {
                ...root,
                children: children,
            };
        });
    };

    const categoryTree = buildCategoryTree();

    return (
        <AdminLayout>
            <Head title="Kelola Kategori iLook" />

            <div className="flex flex-col gap-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Manajemen Kategori</h1>
                        <p className="mt-0.5 text-sm text-muted-foreground">Kelola struktur kategori pakaian bertingkat untuk pembagian menu di toko iLook.</p>
                    </div>
                    <Button onClick={openCreateModal}>
                        <Plus />
                        <span>Tambah Kategori</span>
                    </Button>
                </div>

                {/* Categories Structure Layout */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Tree View Card */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Struktur Pohon Kategori</CardTitle>
                            <CardDescription>Struktur kategori hirarkis (Induk &gt; Anak)</CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            {categoryTree.length === 0 ? (
                                <div className="py-8 text-center text-sm font-medium text-muted-foreground">
                                    Belum ada kategori terdaftar.
                                </div>
                            ) : (
                                categoryTree.map((parent) => (
                                    <div key={parent.id} className="space-y-3 rounded-lg border bg-muted/40 p-4">
                                        {/* Parent Category Card */}
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                                                    <FolderOpen className="h-4 w-4" />
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-semibold">{parent.name}</h4>
                                                    <span className="font-mono text-[10px] text-muted-foreground">SLUG: {parent.slug} · Urutan: {parent.sort_order}</span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() => openEditModal(parent)}
                                                    title="Edit"
                                                >
                                                    <Edit className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-8 w-8 hover:text-destructive"
                                                    onClick={() => handleDeleteCategory(parent.id)}
                                                    title="Hapus"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Child Categories (Subcategories) */}
                                        {parent.children && parent.children.length > 0 && (
                                            <div className="space-y-2.5 border-l-2 pl-6">
                                                {parent.children.map((child) => (
                                                    <div key={child.id} className="flex items-center justify-between gap-4 rounded-md border bg-background p-2.5">
                                                        <div className="flex items-center gap-2.5">
                                                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                                            <Folder className="h-4 w-4 text-indigo-500" />
                                                            <div>
                                                                <span className="text-xs font-medium">{child.name}</span>
                                                                <span className="ml-2 font-mono text-[9px] text-muted-foreground">({child.slug}) · Urutan: {child.sort_order}</span>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7 text-muted-foreground"
                                                                onClick={() => openEditModal(child)}
                                                                title="Edit"
                                                            >
                                                                <Edit className="h-3.5 w-3.5" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                                onClick={() => handleDeleteCategory(child.id)}
                                                                title="Hapus"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    {/* Quick Info & Stats Panel */}
                    <Card className="flex flex-col">
                        <CardHeader>
                            <CardTitle>Informasi Kategori</CardTitle>
                            <CardDescription>Panduan penataan katalog toko</CardDescription>
                        </CardHeader>

                        <CardContent className="flex-1 space-y-4 text-xs text-muted-foreground">
                            <div className="space-y-2 rounded-lg border bg-muted/40 p-3.5">
                                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                                    <Tag className="h-4 w-4 text-emerald-600" /> Kategori Induk
                                </span>
                                <p className="leading-relaxed">Kategori induk berada di level teratas pohon kategori (contoh: Pakaian Pria, Pakaian Wanita). Digunakan sebagai navigasi utama header website.</p>
                            </div>

                            <div className="space-y-2 rounded-lg border bg-muted/40 p-3.5">
                                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                                    <ChevronRight className="h-4 w-4 text-indigo-500" /> Kategori Anak (Subkategori)
                                </span>
                                <p className="leading-relaxed">Kategori anak mengelompokkan produk secara spesifik (contoh: Dress, Kemeja) di bawah Kategori Induk. Wajib memilih kategori anak saat mendefinisikan detail produk.</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* CREATE / EDIT CATEGORY MODAL */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editMode ? 'Ubah Kategori' : 'Tambah Kategori'}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSaveCategory} className="space-y-4 text-sm">
                        <div className="space-y-1.5">
                            <Label htmlFor="category-name">Nama Kategori</Label>
                            <Input
                                id="category-name"
                                type="text"
                                required
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Contoh: Dress Premium"
                            />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="category-parent">Kategori Induk</Label>
                            <NativeSelect
                                id="category-parent"
                                value={data.parent_id}
                                onChange={(e) => setData('parent_id', e.target.value)}
                            >
                                <option value="">Tidak ada (Jadikan Kategori Induk)</option>
                                {parentCategories
                                    .filter((cat) => cat.id !== currentCategoryId)
                                    .map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                            </NativeSelect>
                            {errors.parent_id && <p className="text-xs text-destructive">{errors.parent_id}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="category-sort">Urutan Tampil (Sort Order)</Label>
                            <Input
                                id="category-sort"
                                type="number"
                                required
                                value={data.sort_order}
                                onChange={(e) => setData('sort_order', parseInt(e.target.value) || 0)}
                            />
                            {errors.sort_order && <p className="text-xs text-destructive">{errors.sort_order}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="category-image">Gambar / Ikon Kategori (Mock URL)</Label>
                            <Input
                                id="category-image"
                                type="text"
                                value={data.image_url}
                                onChange={(e) => setData('image_url', e.target.value)}
                                placeholder="Image URL..."
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={processing}>
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* DELETE CONFIRMATION */}
            <AlertDialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open) setDeleteTargetId(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Kategori</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus kategori ini? Semua kategori anak di dalamnya juga akan terhapus.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={confirmDeleteCategory}>
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AdminLayout>
    );
}
