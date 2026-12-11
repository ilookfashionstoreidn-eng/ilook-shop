import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import {
    Plus,
    Edit,
    Trash2,
    User,
    Mail,
    Phone,
    Shield,
    X,
    Search,
    Lock,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { NativeSelect } from '@/Components/ui/native-select';
import { Badge } from '@/Components/ui/badge';
import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
import { Card, CardContent } from '@/Components/ui/card';
import { toast } from '@/Components/ui/sonner';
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

export default function Users({ users, filters }) {
    const { auth } = usePage().props;
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || '');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [userToDelete, setUserToDelete] = useState(null);

    const { data, setData, post, put, delete: destroy, errors, reset, processing } = useForm({
        name: '',
        email: '',
        phone: '',
        role: 'buyer',
        password: '',
    });

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleRoleFilterChange = (e) => {
        const val = e.target.value;
        setRoleFilter(val);
        router.get(route('admin.users'), { search: searchTerm, role: val }, { preserveState: true });
    };

    const handleApplyFilters = () => {
        router.get(route('admin.users'), { search: searchTerm, role: roleFilter }, { preserveState: true });
    };

    const handleResetFilters = () => {
        setSearchTerm('');
        setRoleFilter('');
        router.get(route('admin.users'));
    };

    const openCreateModal = () => {
        reset();
        setEditMode(false);
        setCurrentUserId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (user) => {
        setEditMode(true);
        setCurrentUserId(user.id);
        setData({
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            role: user.role,
            password: '',
        });
        setIsModalOpen(true);
    };

    const handleSaveUser = (e) => {
        e.preventDefault();

        if (editMode) {
            put(route('admin.users.update', currentUserId), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        } else {
            post(route('admin.users.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        }
    };

    const handleDeleteUser = (user) => {
        if (user.id === auth.user.id) {
            toast.error('Anda tidak dapat menghapus akun Anda sendiri.');
            return;
        }

        setUserToDelete(user);
    };

    const confirmDeleteUser = () => {
        if (userToDelete) {
            destroy(route('admin.users.destroy', userToDelete.id));
        }
        setUserToDelete(null);
    };

    const getRoleBadge = (role) => {
        if (role === 'admin') {
            return <Badge variant="indigo">Admin</Badge>;
        }
        return <Badge variant="muted">Buyer</Badge>;
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    return (
        <AdminLayout>
            <Head title="Manajemen User — iLook Admin" />

            <div className="flex flex-col gap-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">Manajemen User</h1>
                        <p className="text-muted-foreground text-sm mt-0.5">Kelola data administrator dan pembeli toko iLook Fashion.</p>
                    </div>
                    <Button onClick={openCreateModal}>
                        <Plus />
                        <span>Tambah User</span>
                    </Button>
                </div>

                {/* Filters and List */}
                <Card>
                    <CardContent className="p-6 flex flex-col gap-5">
                        {/* Toolbar */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto">
                                {/* Search bar */}
                                <div className="relative flex items-center flex-1 sm:flex-initial">
                                    <Search className="absolute left-3 w-4 h-4 text-muted-foreground" />
                                    <Input
                                        type="text"
                                        placeholder="Cari nama, email, HP..."
                                        value={searchTerm}
                                        onChange={handleSearchChange}
                                        onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                                        className="pl-9 pr-8 w-full sm:w-64"
                                    />
                                    {searchTerm && (
                                        <button onClick={handleResetFilters} className="absolute right-3 text-muted-foreground hover:text-foreground">
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>

                                {/* Role filter */}
                                <div className="sm:w-40">
                                    <NativeSelect
                                        value={roleFilter}
                                        onChange={handleRoleFilterChange}
                                    >
                                        <option value="">Semua Peran</option>
                                        <option value="admin">Admin</option>
                                        <option value="buyer">Buyer</option>
                                    </NativeSelect>
                                </div>

                                <Button onClick={handleApplyFilters}>
                                    Terapkan
                                </Button>
                            </div>
                        </div>

                        {/* Users Table */}
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-12">User</TableHead>
                                        <TableHead>Nama</TableHead>
                                        <TableHead>Email</TableHead>
                                        <TableHead>Nomor HP</TableHead>
                                        <TableHead>Peran</TableHead>
                                        <TableHead>Terdaftar</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {users.data.length === 0 ? (
                                        <TableRow className="hover:bg-transparent">
                                            <TableCell colSpan="7" className="py-8 text-center text-muted-foreground font-medium">Tidak ada user ditemukan.</TableCell>
                                        </TableRow>
                                    ) : (
                                        users.data.map((user) => (
                                            <TableRow key={user.id}>
                                                <TableCell>
                                                    <Avatar className="h-9 w-9 shadow-sm">
                                                        <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 font-bold text-white uppercase">
                                                            {user.name ? user.name[0] : 'U'}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                </TableCell>
                                                <TableCell className="font-semibold text-foreground">
                                                    <div className="flex items-center gap-1.5">
                                                        {user.name}
                                                        {user.id === auth.user.id && (
                                                            <Badge variant="success" className="px-1.5 py-0 text-[10px]">Saya</Badge>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-muted-foreground font-mono text-xs">{user.email}</TableCell>
                                                <TableCell className="text-muted-foreground">{user.phone || '-'}</TableCell>
                                                <TableCell>{getRoleBadge(user.role)}</TableCell>
                                                <TableCell className="text-muted-foreground">{formatDate(user.created_at)}</TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            className="h-8 w-8"
                                                            onClick={() => openEditModal(user)}
                                                            title="Ubah Profil"
                                                        >
                                                            <Edit className="!size-3.5" />
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                            onClick={() => handleDeleteUser(user)}
                                                            disabled={user.id === auth.user.id}
                                                            title={user.id === auth.user.id ? "Tidak dapat menghapus diri sendiri" : "Hapus User"}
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
                        </div>

                        {/* Pagination */}
                        {users.links && users.links.length > 3 && (
                            <div className="flex items-center justify-between border-t pt-4 mt-2">
                                <span className="text-xs text-muted-foreground">
                                    Halaman {users.current_page} dari {users.last_page} (Total {users.total} user)
                                </span>
                                <div className="flex items-center gap-1">
                                    {users.links.map((link) => (
                                        <Button
                                            key={link.label}
                                            size="sm"
                                            variant={link.active ? 'default' : 'outline'}
                                            disabled={!link.url}
                                            onClick={() => router.get(link.url, { search: searchTerm, role: roleFilter }, { preserveState: true })}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* CREATE / EDIT USER MODAL */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editMode ? 'Ubah Akun User' : 'Tambah User Baru'}
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            {editMode ? 'Ubah Akun User' : 'Tambah User Baru'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSaveUser} className="space-y-4 text-sm">
                        {/* Name */}
                        <div className="space-y-1.5">
                            <Label htmlFor="user_name" className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5" /> Nama Lengkap
                            </Label>
                            <Input
                                id="user_name"
                                type="text"
                                required
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Contoh: Budi Santoso"
                            />
                            {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                        </div>

                        {/* Email */}
                        <div className="space-y-1.5">
                            <Label htmlFor="user_email" className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <Mail className="w-3.5 h-3.5" /> Alamat Email
                            </Label>
                            <Input
                                id="user_email"
                                type="email"
                                required
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="Contoh: budi@gmail.com"
                            />
                            {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
                        </div>

                        {/* Phone */}
                        <div className="space-y-1.5">
                            <Label htmlFor="user_phone" className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5" /> Nomor HP
                            </Label>
                            <Input
                                id="user_phone"
                                type="text"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                placeholder="Contoh: 081234567890"
                            />
                            {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
                        </div>

                        {/* Role */}
                        <div className="space-y-1.5">
                            <Label htmlFor="user_role" className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5" /> Hak Akses / Peran
                            </Label>
                            <NativeSelect
                                id="user_role"
                                value={data.role}
                                onChange={(e) => setData('role', e.target.value)}
                            >
                                <option value="buyer">Buyer (Customer)</option>
                                <option value="admin">Admin (Administrator)</option>
                            </NativeSelect>
                            {errors.role && <p className="text-xs text-destructive mt-1">{errors.role}</p>}
                        </div>

                        {/* Password */}
                        <div className="space-y-1.5">
                            <Label htmlFor="user_password" className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5" /> Password
                            </Label>
                            <Input
                                id="user_password"
                                type="password"
                                required={!editMode}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder={editMode ? "Kosongkan jika tidak ingin mengubah password" : "Masukkan password (min. 8 karakter)"}
                            />
                            {errors.password && <p className="text-xs text-destructive mt-1">{errors.password}</p>}
                        </div>

                        {/* Actions */}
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
                                {processing ? 'Menyimpan...' : 'Simpan User'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* DELETE CONFIRMATION */}
            <AlertDialog open={userToDelete !== null} onOpenChange={(open) => { if (!open) setUserToDelete(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus User</AlertDialogTitle>
                        <AlertDialogDescription>
                            {userToDelete ? `Apakah Anda yakin ingin menghapus user "${userToDelete.name}"?` : ''}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={confirmDeleteUser}>
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AdminLayout>
    );
}
