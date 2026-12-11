import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import {
    Plus,
    Edit,
    Trash2,
    Video,
    CheckCircle,
    XCircle,
    ExternalLink,
    Play,
    Info,
    Tv
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Badge } from '@/Components/ui/badge';
import { Switch } from '@/Components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert';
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

export default function Livestream({ livestreams }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentLivestreamId, setCurrentLivestreamId] = useState(null);
    const [deleteTargetId, setDeleteTargetId] = useState(null);

    const { data, setData, post, put, delete: destroy, errors, reset, processing } = useForm({
        title: '',
        tiktok_url: '',
        is_active: false,
    });

    const activeStream = livestreams.find(stream => stream.is_active);

    const openCreateModal = () => {
        reset();
        setEditMode(false);
        setCurrentLivestreamId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (stream) => {
        setEditMode(true);
        setCurrentLivestreamId(stream.id);
        setData({
            title: stream.title,
            tiktok_url: stream.tiktok_url,
            is_active: stream.is_active,
        });
        setIsModalOpen(true);
    };

    const handleSaveStream = (e) => {
        e.preventDefault();

        if (editMode) {
            put(route('admin.livestream.update', currentLivestreamId), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        } else {
            post(route('admin.livestream.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    reset();
                },
            });
        }
    };

    const handleDeleteStream = (id) => {
        setDeleteTargetId(id);
    };

    const confirmDeleteStream = () => {
        const id = deleteTargetId;
        setDeleteTargetId(null);
        destroy(route('admin.livestream.destroy', id));
    };

    const handleToggleStatus = (stream) => {
        router.put(route('admin.livestream.update', stream.id), {
            title: stream.title,
            tiktok_url: stream.tiktok_url,
            is_active: !stream.is_active,
        }, {
            preserveScroll: true,
        });
    };

    // Helper to identify if it is a livestream vs regular video
    const isLiveUrl = (url) => {
        return url.toLowerCase().includes('/live');
    };

    return (
        <AdminLayout>
            <Head title="Manajemen Livestream TikTok - iLook Fashion" />

            <div className="flex flex-col gap-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Video className="w-6 h-6 text-emerald-600" />
                            Manajemen Livestream TikTok
                        </h1>
                        <p className="text-muted-foreground text-sm mt-0.5">Kelola tautan Livestreaming atau video dari TikTok untuk disajikan di halaman awal toko.</p>
                    </div>
                    <Button variant="success" onClick={openCreateModal}>
                        <Plus className="w-4 h-4" />
                        <span>Tambah Livestream</span>
                    </Button>
                </div>

                {/* Info Card & Active Preview Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Instructions & Help */}
                    <div className="lg:col-span-2 flex flex-col gap-6">
                        <Alert variant="info">
                            <Info className="h-4 w-4" />
                            <AlertTitle>Panduan Tautan TikTok</AlertTitle>
                            <AlertDescription className="space-y-2">
                                <p className="text-xs leading-relaxed">
                                    Untuk menampilkan video atau livestreaming di halaman utama storefront, pastikan Anda menggunakan tautan dengan format berikut:
                                </p>
                                <ul className="list-disc list-inside text-xs space-y-1 pl-1">
                                    <li><strong>TikTok Live:</strong> <code>https://www.tiktok.com/@username/live</code></li>
                                    <li><strong>TikTok Video:</strong> <code>https://www.tiktok.com/@username/video/1234567890...</code></li>
                                </ul>
                                <p className="text-[11px] italic">
                                    Sistem akan otomatis memparsing link yang Anda masukkan menjadi format embed responsif.
                                </p>
                            </AlertDescription>
                        </Alert>

                        {/* Livestreams List Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Riwayat Livestream</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Judul / Label</TableHead>
                                            <TableHead>Tautan TikTok</TableHead>
                                            <TableHead className="text-center">Tipe</TableHead>
                                            <TableHead className="text-center">Status</TableHead>
                                            <TableHead className="text-right">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {livestreams.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan="5" className="text-center py-10 text-muted-foreground font-medium">
                                                    Belum ada livestream terdaftar. Klik "Tambah Livestream" untuk membuat.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            livestreams.map((stream) => (
                                                <TableRow key={stream.id}>
                                                    <TableCell className="py-4 font-semibold text-foreground">
                                                        {stream.title}
                                                    </TableCell>
                                                    <TableCell className="py-4 max-w-[200px] truncate text-muted-foreground">
                                                        <a href={stream.tiktok_url} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-600 inline-flex items-center gap-1.5 font-mono text-xs">
                                                            {stream.tiktok_url}
                                                            <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                                        </a>
                                                    </TableCell>
                                                    <TableCell className="py-4 text-center">
                                                        {isLiveUrl(stream.tiktok_url) ? (
                                                            <Badge variant="danger" className="rounded-full">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                                                Live Stream
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="indigo" className="rounded-full">
                                                                <Play />
                                                                Video Post
                                                            </Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="py-4 text-center">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleToggleStatus(stream)}
                                                            className={`h-7 rounded-full px-3 text-xs ${
                                                                stream.is_active
                                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-800'
                                                                    : 'text-muted-foreground'
                                                            }`}
                                                        >
                                                            {stream.is_active ? (
                                                                <>
                                                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                                                                    <span>Aktif</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <XCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                                                                    <span>Tidak Aktif</span>
                                                                </>
                                                            )}
                                                        </Button>
                                                    </TableCell>
                                                    <TableCell className="py-4 text-right">
                                                        <div className="flex justify-end items-center gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => openEditModal(stream)}
                                                                className="h-8 w-8 text-muted-foreground hover:text-emerald-600"
                                                                title="Edit"
                                                            >
                                                                <Edit className="w-4 h-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => handleDeleteStream(stream.id)}
                                                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                                title="Hapus"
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

                    {/* Preview Mockup Card */}
                    <div className="lg:col-span-1">
                        <Card className="p-6 flex flex-col items-center gap-4">
                            <div className="w-full flex items-center justify-between">
                                <h2 className="font-semibold text-foreground text-base flex items-center gap-1.5">
                                    <Tv className="w-4 h-4 text-red-500 animate-pulse" />
                                    Preview Aktif
                                </h2>
                                {activeStream && (
                                    <Badge variant="success" className="text-[10px] uppercase tracking-wider">
                                        ON STOREFRONT
                                    </Badge>
                                )}
                            </div>

                            {activeStream ? (
                                (() => {
                                    const activeIsTikTokLive = activeStream.tiktok_url.toLowerCase().includes('tiktok.com') && activeStream.tiktok_url.toLowerCase().includes('/live');
                                    const activeIsYoutubeLive = activeStream.tiktok_url.toLowerCase().includes('youtube.com') || activeStream.tiktok_url.toLowerCase().includes('youtu.be');
                                    const activeIsTwitchLive = activeStream.tiktok_url.toLowerCase().includes('twitch.tv');
                                    const activeIsAnyLive = activeIsTikTokLive || (activeIsYoutubeLive && activeStream.tiktok_url.toLowerCase().includes('live')) || activeIsTwitchLive;

                                    const getHandle = (url) => {
                                        if (url.includes('tiktok.com')) {
                                            const matches = url.match(/tiktok\.com\/@([a-zA-Z0-9_\.]+)/i);
                                            return matches ? `@${matches[1]}` : '@ilookstore';
                                        }
                                        if (url.includes('youtube.com') || url.includes('youtu.be')) {
                                            return 'YouTube Live';
                                        }
                                        if (url.includes('twitch.tv')) {
                                            const matches = url.match(/twitch\.tv\/([a-zA-Z0-9_]+)/i);
                                            return matches ? `Twitch: ${matches[1]}` : 'Twitch Live';
                                        }
                                        return 'iLOOK Channel';
                                    };

                                    return (
                                        <div className="w-full flex flex-col items-center gap-4 mt-2">
                                            <p className="text-xs text-muted-foreground font-semibold text-center truncate w-full">
                                                "{activeStream.title}"
                                            </p>
                                            
                                            {/* Smartphone Mockup */}
                                            <div className="relative mx-auto w-[240px] h-[426px] bg-[#111] rounded-[36px] border-[8px] border-gray-800 shadow-2xl overflow-hidden flex flex-col">
                                                {/* Phone Speaker & Camera Notch */}
                                                <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-4 bg-gray-800 rounded-b-xl z-20 flex items-center justify-center">
                                                    <div className="w-6 h-1 bg-gray-600 rounded-full" />
                                                </div>

                                                {/* Red pulsing live indicator */}
                                                {activeIsAnyLive && (
                                                    <div className="absolute top-8 left-4 z-20 bg-red-600 text-white text-[9px] font-black px-2 py-0.5 rounded-sm flex items-center gap-1 uppercase tracking-widest shadow">
                                                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                                                        LIVE
                                                    </div>
                                                )}

                                                {/* Frame Contents */}
                                                <div className="flex-1 w-full h-full relative">
                                                    {activeIsTikTokLive ? (
                                                        /* Custom High-Fidelity TikTok Live Mockup Screen */
                                                        <div className="absolute inset-0 bg-gradient-to-b from-[#161823] via-[#010101] to-[#161823] flex flex-col justify-between p-4 text-white font-sans select-none">
                                                            {/* Top Header Row */}
                                                            <div className="flex items-center justify-between mt-5">
                                                                <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10">
                                                                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#fe2c55] to-[#25f4ee] flex items-center justify-center font-bold text-white text-[8px] uppercase">
                                                                        {activeStream.title ? activeStream.title[0] : 'i'}
                                                                    </div>
                                                                    <div className="flex flex-col">
                                                                        <span className="text-[8px] font-bold leading-tight">iLOOK Store</span>
                                                                        <span className="text-[6px] text-gray-300 leading-none">{getHandle(activeStream.tiktok_url)}</span>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-1 bg-[#fe2c55] text-white text-[8px] font-bold px-1.5 py-1 rounded shadow">
                                                                    <span className="w-1 h-1 bg-white rounded-full animate-ping" />
                                                                    <span>LIVE</span>
                                                                </div>
                                                            </div>

                                                            {/* Center Visual: Large pulsing icon & wave */}
                                                            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-6">
                                                                <div className="relative">
                                                                    <div className="absolute inset-0 rounded-full bg-[#fe2c55]/20 animate-ping scale-125" />
                                                                    <div className="w-14 h-14 rounded-full border-2 border-[#fe2c55] bg-[#121212] flex items-center justify-center overflow-hidden relative shadow-2xl">
                                                                        <span className="text-white text-xl font-black italic tracking-tighter">iL</span>
                                                                    </div>
                                                                </div>
                                                                
                                                                <div className="text-center space-y-0.5">
                                                                    <p className="text-[10px] font-bold tracking-wide uppercase text-[#fe2c55] animate-pulse">Sedang Berlangsung</p>
                                                                    <p className="text-[8px] text-gray-400 max-w-[140px] mx-auto leading-normal">Preview visualisasi live stream pelanggan</p>
                                                                </div>

                                                                {/* Audio / visual wave indicators */}
                                                                <div className="flex items-end gap-1 h-4 mt-0.5">
                                                                    <span className="w-0.5 bg-[#fe2c55] rounded-full animate-bounce h-2" />
                                                                    <span className="w-0.5 bg-white rounded-full animate-bounce h-3.5" style={{ animationDelay: '0.2s' }} />
                                                                    <span className="w-0.5 bg-[#25f4ee] rounded-full animate-bounce h-3" style={{ animationDelay: '0.4s' }} />
                                                                    <span className="w-0.5 bg-white rounded-full animate-bounce h-1.5" style={{ animationDelay: '0.1s' }} />
                                                                </div>
                                                            </div>

                                                            {/* Bottom Action Area */}
                                                            <div className="flex flex-col gap-2 pb-2">
                                                                <div className="w-full bg-[#fe2c55] text-white py-2 text-[9px] font-bold rounded-lg text-center shadow-lg border border-red-400/10 uppercase tracking-widest flex items-center justify-center gap-1">
                                                                    <span>Tonton Live di TikTok</span>
                                                                    <ExternalLink className="w-2.5 h-2.5" />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <iframe
                                                            src={activeStream.embed_url}
                                                            className="w-full h-full border-none bg-black"
                                                            allowFullScreen
                                                            scrolling="no"
                                                            allow="autoplay; encrypted-media;"
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                            <span className="text-[10px] text-muted-foreground text-center px-4 leading-normal">
                                                Ini adalah visualisasi tampilan vertical di smartphone storefront pelanggan.
                                            </span>
                                        </div>
                                    );
                                })()
                            ) : (
                                <div className="py-20 flex flex-col items-center justify-center text-center gap-3">
                                    <div className="w-14 h-14 bg-muted border rounded-full flex items-center justify-center text-muted-foreground/50">
                                        <Video className="w-7 h-7" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-foreground text-sm">Tidak Ada Stream Aktif</p>
                                        <p className="text-xs text-muted-foreground mt-1 max-w-[200px] mx-auto">
                                            Aktifkan salah satu link livestreaming untuk menampilkan preview dan mempublikasikannya ke storefront.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </Card>
                    </div>
                </div>
            </div>

            {/* Modal Tambah / Edit */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editMode ? 'Edit Tautan Livestream' : 'Tambah Tautan Livestream Baru'}
                        </DialogTitle>
                    </DialogHeader>

                    {/* Form */}
                    <form onSubmit={handleSaveStream} className="flex flex-col gap-4">
                        {/* Title field */}
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="stream_title" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Judul / Label Identifikasi</Label>
                            <Input
                                id="stream_title"
                                type="text"
                                placeholder="Contoh: Live TikTok Promo Awal Bulan"
                                value={data.title}
                                onChange={e => setData('title', e.target.value)}
                                required
                            />
                            {errors.title && (
                                <span className="text-xs text-destructive font-medium">{errors.title}</span>
                            )}
                        </div>

                        {/* URL field */}
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="stream_url" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tautan TikTok (Live / Video)</Label>
                            <Input
                                id="stream_url"
                                type="url"
                                placeholder="https://www.tiktok.com/@username/live"
                                value={data.tiktok_url}
                                onChange={e => setData('tiktok_url', e.target.value)}
                                className="font-mono text-xs"
                                required
                            />
                            {errors.tiktok_url && (
                                <span className="text-xs text-destructive font-medium">{errors.tiktok_url}</span>
                            )}
                        </div>

                        {/* Active Toggle Switch */}
                        <div className="flex items-center justify-between p-3.5 bg-muted/50 rounded-lg border mt-2">
                            <div className="flex flex-col">
                                <Label htmlFor="stream_is_active" className="text-xs font-semibold text-foreground">Set Aktif Langsung</Label>
                                <span className="text-[10px] text-muted-foreground">Aktifkan link ini di storefront (menonaktifkan link lain).</span>
                            </div>
                            <Switch
                                id="stream_is_active"
                                checked={!!data.is_active}
                                onCheckedChange={(checked) => setData('is_active', checked)}
                                className="data-[state=checked]:bg-emerald-500"
                            />
                        </div>

                        {/* Submit Button */}
                        <DialogFooter className="pt-4 border-t mt-2">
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
                                className="min-w-[100px]"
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
                        <AlertDialogTitle>Hapus Livestream</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus link livestreaming ini?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={confirmDeleteStream}>
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AdminLayout>
    );
}
