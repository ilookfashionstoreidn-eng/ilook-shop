import { lazy, Suspense, useEffect, useState } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import { MapPin } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { NativeSelect } from '@/Components/ui/native-select';
import { Textarea } from '@/Components/ui/textarea';
import { cn } from '@/lib/utils';

// Leaflet (map picker) is heavy — split it out and only load it when the user asks for the map.
const AddressMapPicker = lazy(() => import('@/Components/AddressMapPicker'));

// Storefront quiet editorial look (thin borders, serif section title).
const labelCls = '';
const fieldCls = 'h-11';
const errorCls = 'text-xs text-destructive';

export default function UpdateShippingForm({ provinces = [], className = '' }) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm({
        address: user.address || '',
        kelurahan: user.kelurahan || '',
        kecamatan: user.kecamatan || '',
        rajaongkir_province_id: user.rajaongkir_province_id || '',
        province: user.province || '',
        rajaongkir_city_id: user.rajaongkir_city_id || '',
        city: user.city || '',
        postal_code: user.postal_code || '',
        latitude: user.latitude || '',
        longitude: user.longitude || '',
    });

    const [cities, setCities] = useState([]);
    const [loadingCities, setLoadingCities] = useState(false);
    // Track whether the city list load below was triggered by the user
    // picking a new province (should reset the city) vs. the initial load
    // for a province the user already had saved (should keep it selected).
    const [hasMountedCities, setHasMountedCities] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const hasPinnedLocation = Boolean(data.latitude && data.longitude);

    useEffect(() => {
        if (!data.rajaongkir_province_id) {
            setCities([]);
            return;
        }

        const loadCities = async () => {
            setLoadingCities(true);
            try {
                const res = await axios.get(`/api/shipping/cities/${data.rajaongkir_province_id}`);
                if (res.data && res.data.success) {
                    setCities(res.data.cities);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoadingCities(false);
            }
        };

        loadCities();
        // Only clear the previously-saved city when the province is
        // actively changed by the user, not on the initial mount.
        if (hasMountedCities) {
            setData((prev) => ({ ...prev, rajaongkir_city_id: '', city: '' }));
        }
        setHasMountedCities(true);
    }, [data.rajaongkir_province_id]);

    const handleProvinceChange = (e) => {
        const provId = e.target.value;
        const provObj = provinces.find((p) => p.province_id == provId);
        setData((prev) => ({ ...prev, rajaongkir_province_id: provId, province: provObj ? provObj.province : '' }));
    };

    const handleCityChange = (e) => {
        const cityId = e.target.value;
        const cityObj = cities.find((c) => c.city_id == cityId);
        setData((prev) => ({
            ...prev,
            rajaongkir_city_id: cityId,
            city: cityObj ? (cityObj.type ? `${cityObj.type} ${cityObj.city_name}` : cityObj.city_name) : '',
        }));
    };

    const handleMapLocationSelect = (lat, lng, addressText) => {
        setData((prev) => ({
            ...prev,
            latitude: lat,
            longitude: lng,
            address: addressText || prev.address,
        }));
    };

    const submit = (e) => {
        e.preventDefault();
        patch(route('profile.shipping.update'), { preserveScroll: true });
    };

    return (
        <Card className={cn('rounded-md shadow-none', className)}>
            <form onSubmit={submit}>
                <CardHeader className="p-6 sm:p-8">
                    <CardTitle className="font-display text-2xl font-medium tracking-normal">
                        Alamat Pengiriman
                    </CardTitle>
                    <CardDescription className="leading-relaxed">
                        Simpan alamat pengiriman utama Anda di sini.
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4 px-6 pb-8 sm:px-8">
                    {showMap ? (
                        <Suspense
                            fallback={<div className="flex h-64 items-center justify-center rounded-md border bg-muted text-sm text-muted-foreground">Memuat peta...</div>}
                        >
                            <AddressMapPicker
                                latitude={data.latitude}
                                longitude={data.longitude}
                                onLocationSelect={handleMapLocationSelect}
                            />
                        </Suspense>
                    ) : (
                        <div className="flex flex-col gap-3 rounded-md border bg-secondary/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                <div className="text-sm">
                                    <p className="font-medium text-foreground">Titik lokasi di peta</p>
                                    <p className="text-muted-foreground">
                                        {hasPinnedLocation
                                            ? `Tersimpan: ${Number(data.latitude).toFixed(5)}, ${Number(data.longitude).toFixed(5)}`
                                            : 'Belum ada titik lokasi.'}
                                    </p>
                                </div>
                            </div>
                            <Button type="button" variant="outline" onClick={() => setShowMap(true)} className="shrink-0">
                                {hasPinnedLocation ? 'Ubah di peta' : 'Pilih di peta'}
                            </Button>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="address" className={labelCls}>Alamat Lengkap</Label>
                        <Textarea
                            id="address"
                            rows="3"
                            required
                            placeholder="Tuliskan nama jalan, nomor rumah, RT/RW..."
                            value={data.address}
                            onChange={(e) => setData('address', e.target.value)}
                            className="font-sans"
                        />
                        {errors.address && <p className={errorCls}>{errors.address}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="kelurahan" className={labelCls}>Kelurahan / Desa</Label>
                            <Input
                                id="kelurahan"
                                type="text"
                                required
                                placeholder="Contoh: Kebon Jeruk"
                                value={data.kelurahan}
                                onChange={(e) => setData('kelurahan', e.target.value)}
                                className={fieldCls}
                            />
                            {errors.kelurahan && <p className={errorCls}>{errors.kelurahan}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="kecamatan" className={labelCls}>Kecamatan</Label>
                            <Input
                                id="kecamatan"
                                type="text"
                                required
                                placeholder="Contoh: Kebon Jeruk"
                                value={data.kecamatan}
                                onChange={(e) => setData('kecamatan', e.target.value)}
                                className={fieldCls}
                            />
                            {errors.kecamatan && <p className={errorCls}>{errors.kecamatan}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="province" className={labelCls}>Provinsi</Label>
                            <NativeSelect
                                id="province"
                                required
                                value={data.rajaongkir_province_id}
                                onChange={handleProvinceChange}
                                className={fieldCls}
                            >
                                <option value="">Pilih Provinsi</option>
                                {provinces.map((p) => (
                                    <option key={p.province_id} value={p.province_id}>{p.province}</option>
                                ))}
                            </NativeSelect>
                            {errors.rajaongkir_province_id && <p className={errorCls}>{errors.rajaongkir_province_id}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="city" className={labelCls}>Kota / Kabupaten</Label>
                            <NativeSelect
                                id="city"
                                required
                                disabled={!data.rajaongkir_province_id || loadingCities}
                                value={data.rajaongkir_city_id}
                                onChange={handleCityChange}
                                className={fieldCls}
                            >
                                <option value="">{loadingCities ? 'Memuat kota...' : 'Pilih Kota'}</option>
                                {cities.map((c) => (
                                    <option key={c.city_id} value={c.city_id}>{c.type ? `${c.type} ${c.city_name}` : c.city_name}</option>
                                ))}
                            </NativeSelect>
                            {errors.rajaongkir_city_id && <p className={errorCls}>{errors.rajaongkir_city_id}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="postal_code" className={labelCls}>Kode Pos</Label>
                            <Input
                                id="postal_code"
                                type="text"
                                required
                                value={data.postal_code}
                                onChange={(e) => setData('postal_code', e.target.value)}
                                className={fieldCls}
                            />
                            {errors.postal_code && <p className={errorCls}>{errors.postal_code}</p>}
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="flex-wrap gap-4 border-t px-6 pb-6 pt-6 sm:px-8">
                    <Button
                        type="submit"
                        disabled={processing}
                        className="h-11 px-6 text-xs font-semibold uppercase tracking-[0.18em]"
                    >
                        Simpan Alamat
                    </Button>

                    {recentlySuccessful && (
                        <span className="text-xs font-semibold text-emerald-700 animate-in fade-in">
                            Alamat berhasil disimpan!
                        </span>
                    )}
                </CardFooter>
            </form>
        </Card>
    );
}
