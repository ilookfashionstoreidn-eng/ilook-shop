import React from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm } from '@inertiajs/react';
import {
    Save,
    Settings as SettingsIcon,
    Smartphone,
    MapPin,
    AlertTriangle,
    RefreshCw,
    Truck,
    Video,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
import { Switch } from '@/Components/ui/switch';
import { NativeSelect } from '@/Components/ui/native-select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { cn } from '@/lib/utils';

const fieldLabel = 'text-xs font-semibold text-muted-foreground uppercase';

function SectionHeader({ icon: Icon, title, description }) {
    return (
        <CardHeader className="flex flex-row items-center gap-2 space-y-0 border-b pb-4">
            <Icon className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <div>
                <CardTitle className="text-base">{title}</CardTitle>
                {description && (
                    <CardDescription className="text-xs mt-0.5">{description}</CardDescription>
                )}
            </div>
        </CardHeader>
    );
}

export default function Settings({ settings, cities }) {

    // Form setup with initial database settings values
    const { data, setData, post, processing, errors, recentlySuccessful } = useForm({
        shop_name: settings.shop_name || 'iLook Fashion',
        whatsapp_number: settings.whatsapp_number || '081234567890',
        origin_city_id: settings.origin_city_id || 152,
        min_stock_alert: settings.min_stock_alert || 5,
        ginee_sync_enabled: settings.ginee_sync_enabled === '1' || settings.ginee_sync_enabled === true,
        couriers_active: settings.couriers_active || ['jne', 'jnt', 'sicepat'],
        tiktok_profile_url: settings.tiktok_profile_url || '',
    });

    const handleSaveSettings = (e) => {
        e.preventDefault();
        post(route('admin.settings.update'));
    };

    const handleCourierToggle = (courierId) => {
        const current = [...data.couriers_active];
        const index = current.indexOf(courierId);

        if (index > -1) {
            current.splice(index, 1);
        } else {
            current.push(courierId);
        }

        setData('couriers_active', current);
    };

    const couriersList = [
        { id: 'jne', name: 'JNE Express' },
        { id: 'jnt', name: 'J&T Express' },
        { id: 'sicepat', name: 'SiCepat' },
        { id: 'anteraja', name: 'Anteraja' },
        { id: 'pos', name: 'POS Indonesia' },
        { id: 'tiki', name: 'TIKI' },
    ];

    return (
        <AdminLayout>
            <Head title="Pengaturan Toko iLook" />

            <div className="flex flex-col gap-6 max-w-4xl">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Pengaturan Toko</h1>
                    <p className="text-muted-foreground text-sm mt-0.5">Konfigurasi data dasar iLook Fashion, integrasi kurir pengiriman Raja Ongkir, dan sync omnichannel Ginee.</p>
                </div>

                {/* Form Card */}
                <form onSubmit={handleSaveSettings} className="space-y-6">
                    {/* General Settings */}
                    <Card>
                        <SectionHeader icon={SettingsIcon} title="Informasi Toko Umum" />
                        <CardContent className="pt-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-1.5">
                                    <Label htmlFor="shop_name" className={fieldLabel}>Nama Toko Online</Label>
                                    <Input
                                        id="shop_name"
                                        type="text"
                                        required
                                        value={data.shop_name}
                                        onChange={(e) => setData('shop_name', e.target.value)}
                                    />
                                    {errors.shop_name && <p className="text-xs text-destructive mt-1">{errors.shop_name}</p>}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="whatsapp_number" className={cn(fieldLabel, 'flex items-center gap-1.5')}>
                                        <Smartphone className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp CS / Admin
                                    </Label>
                                    <Input
                                        id="whatsapp_number"
                                        type="text"
                                        required
                                        value={data.whatsapp_number}
                                        onChange={(e) => setData('whatsapp_number', e.target.value)}
                                        placeholder="Contoh: 081234567890"
                                    />
                                    {errors.whatsapp_number && <p className="text-xs text-destructive mt-1">{errors.whatsapp_number}</p>}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* TikTok Presence */}
                    <Card>
                        <SectionHeader
                            icon={Video}
                            title="Kehadiran TikTok"
                            description={'Tombol di hero beranda mengarah ke sini. Kalau ada Livestream aktif (menu Livestream) yang berupa TikTok Live, tombol otomatis menampilkan "LIVE di TikTok" dan mengarah ke link live itu — link di bawah ini hanya dipakai sebagai fallback saat sedang tidak live.'}
                        />
                        <CardContent className="pt-6">
                            <div className="space-y-1.5">
                                <Label htmlFor="tiktok_profile_url" className={fieldLabel}>Link Profil TikTok</Label>
                                <Input
                                    id="tiktok_profile_url"
                                    type="text"
                                    value={data.tiktok_profile_url}
                                    onChange={(e) => setData('tiktok_profile_url', e.target.value)}
                                    placeholder="https://www.tiktok.com/@ilookfashion"
                                />
                                {errors.tiktok_profile_url && <p className="text-xs text-destructive mt-1">{errors.tiktok_profile_url}</p>}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Raja Ongkir Logistics */}
                    <Card>
                        <SectionHeader
                            icon={MapPin}
                            title="Gudang Pengiriman & Logistik"
                            description="Asal pengiriman paket untuk integrasi Raja Ongkir"
                        />
                        <CardContent className="pt-6">
                            <div className="space-y-1.5">
                                <Label htmlFor="origin_city_id" className={fieldLabel}>Kota Asal Gudang</Label>
                                <NativeSelect
                                    id="origin_city_id"
                                    value={data.origin_city_id}
                                    onChange={(e) => setData('origin_city_id', parseInt(e.target.value))}
                                >
                                    {cities.map((city) => (
                                        <option key={city.id} value={city.id}>
                                            {city.name}
                                        </option>
                                    ))}
                                </NativeSelect>
                                {errors.origin_city_id && <p className="text-xs text-destructive mt-1">{errors.origin_city_id}</p>}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Couriers Config */}
                    <Card>
                        <SectionHeader
                            icon={Truck}
                            title="Metode Pengiriman Aktif"
                            description="Kurir yang akan ditampilkan kepada pembeli di halaman checkout"
                        />
                        <CardContent className="pt-6">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                {couriersList.map((courier) => {
                                    const isChecked = data.couriers_active.includes(courier.id);
                                    return (
                                        <label
                                            key={courier.id}
                                            htmlFor={`courier_${courier.id}`}
                                            className={cn(
                                                'flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition-colors',
                                                isChecked
                                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                                                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                                            )}
                                        >
                                            <span className="text-xs font-semibold">{courier.name}</span>
                                            <Checkbox
                                                id={`courier_${courier.id}`}
                                                checked={isChecked}
                                                onCheckedChange={() => handleCourierToggle(courier.id)}
                                                className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600 data-[state=checked]:text-white"
                                            />
                                        </label>
                                    );
                                })}
                            </div>
                            {errors.couriers_active && <p className="text-xs text-destructive mt-2">{errors.couriers_active}</p>}
                        </CardContent>
                    </Card>

                    {/* Stock Alert & Ginee Sync Settings */}
                    <Card>
                        <SectionHeader icon={AlertTriangle} title="Alert Stok & Omnichannel" />
                        <CardContent className="pt-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-1.5">
                                    <Label htmlFor="min_stock_alert" className={fieldLabel}>Ambang Batas Alert Stok Kritis</Label>
                                    <Input
                                        id="min_stock_alert"
                                        type="number"
                                        required
                                        min="0"
                                        value={data.min_stock_alert}
                                        onChange={(e) => setData('min_stock_alert', parseInt(e.target.value) || 0)}
                                    />
                                    {errors.min_stock_alert && <p className="text-xs text-destructive mt-1">{errors.min_stock_alert}</p>}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="ginee_sync_enabled" className={cn(fieldLabel, 'block')}>Koneksi Otomatis Ginee</Label>
                                    <label
                                        htmlFor="ginee_sync_enabled"
                                        className={cn(
                                            'w-full flex items-center justify-between h-9 px-3 rounded-md border cursor-pointer transition-colors',
                                            data.ginee_sync_enabled
                                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                                : 'text-muted-foreground hover:bg-muted/50'
                                        )}
                                    >
                                        <span className="text-xs font-semibold flex items-center gap-1.5">
                                            <RefreshCw className={`w-4 h-4 ${data.ginee_sync_enabled ? 'animate-spin' : ''}`} />
                                            <span>Sinkronisasi Ginee Dua Arah</span>
                                        </span>
                                        <Switch
                                            id="ginee_sync_enabled"
                                            checked={!!data.ginee_sync_enabled}
                                            onCheckedChange={(checked) => setData('ginee_sync_enabled', checked)}
                                            className="data-[state=checked]:bg-indigo-600"
                                        />
                                    </label>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Submit Row */}
                    <div className="flex items-center justify-between">
                        {recentlySuccessful && (
                            <span className="text-xs text-emerald-600 font-semibold animate-pulse-soft">
                                Pengaturan berhasil disimpan ke database!
                            </span>
                        )}
                        <Button
                            type="submit"
                            variant="success"
                            disabled={processing}
                            className="ml-auto"
                        >
                            <Save className="w-4 h-4" />
                            <span>Simpan Pengaturan</span>
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
