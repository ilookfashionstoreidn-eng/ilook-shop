import { Link, useForm, usePage } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import { cn } from '@/lib/utils';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
    isAdmin = false,
}) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            name: user.name,
            email: user.email,
            phone: user.phone || '',
        });

    const submit = (e) => {
        e.preventDefault();
        patch(route('profile.update'));
    };

    // Storefront uses the quiet editorial look (thin borders, serif titles); admin keeps the default card styling.
    const sf = !isAdmin;
    const labelCls = '';
    const inputCls = cn(sf && 'h-11');
    const errorCls = 'text-xs text-destructive';

    return (
        <Card className={cn(sf && 'rounded-md shadow-none', className)}>
            <form onSubmit={submit}>
                <CardHeader className={cn(sf && 'p-6 sm:p-8')}>
                    <CardTitle className={cn(sf ? 'font-display text-2xl font-medium tracking-normal' : 'text-base')}>
                        Informasi Profil
                    </CardTitle>
                    <CardDescription className={cn(sf && 'leading-relaxed')}>
                        {isAdmin
                            ? 'Perbarui nama dan alamat email akun administrator Anda.'
                            : 'Perbarui nama dan alamat email akun belanja Anda.'}
                    </CardDescription>
                </CardHeader>

                <CardContent className={cn(sf ? 'grid gap-4 px-6 pb-8 sm:grid-cols-2 sm:px-8' : 'max-w-xl space-y-5')}>
                    <div className={cn('space-y-2', sf && 'sm:col-span-2')}>
                        <Label htmlFor="name" className={labelCls}>Nama Lengkap</Label>
                        <Input
                            id="name"
                            type="text"
                            className={inputCls}
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                            autoComplete="name"
                        />
                        {errors.name && <p className={errorCls}>{errors.name}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="email" className={labelCls}>Alamat Email</Label>
                        <Input
                            id="email"
                            type="email"
                            className={inputCls}
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            required
                            autoComplete="username"
                        />
                        {errors.email && <p className={errorCls}>{errors.email}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="phone" className={labelCls}>Nomor HP</Label>
                        <Input
                            id="phone"
                            type="text"
                            className={inputCls}
                            value={data.phone}
                            onChange={(e) => setData('phone', e.target.value)}
                            required={!isAdmin}
                            autoComplete="tel"
                            placeholder="Contoh: 081234567890"
                        />
                        {errors.phone && <p className={errorCls}>{errors.phone}</p>}
                    </div>

                    {mustVerifyEmail && user.email_verified_at === null && (
                        <Alert variant="warning" className={cn('text-xs', sf && 'sm:col-span-2')}>
                            <AlertDescription className="text-xs">
                                <p>
                                    Alamat email Anda belum terverifikasi.
                                    <Link
                                        href={route('verification.send')}
                                        method="post"
                                        as="button"
                                        className={cn(
                                            'ml-1 font-semibold text-foreground underline hover:opacity-75',
                                            sf && 'underline-offset-4',
                                        )}
                                    >
                                        Klik di sini untuk mengirim ulang email verifikasi.
                                    </Link>
                                </p>

                                {status === 'verification-link-sent' && (
                                    <div className="mt-1 font-semibold text-green-700">
                                        Tautan verifikasi baru telah dikirim ke alamat email Anda.
                                    </div>
                                )}
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>

                <CardFooter className={cn('gap-4 border-t pt-6', sf && 'flex-wrap px-6 pb-6 sm:px-8')}>
                    <Button
                        type="submit"
                        disabled={processing}
                        className={cn(sf && 'h-11 px-6 text-xs font-semibold uppercase tracking-[0.18em]')}
                    >
                        Simpan Perubahan
                    </Button>

                    {recentlySuccessful && (
                        <span className={cn('text-xs font-semibold', sf ? 'text-emerald-700 animate-in fade-in' : 'animate-pulse text-green-600')}>
                            Profil berhasil disimpan!
                        </span>
                    )}
                </CardFooter>
            </form>
        </Card>
    );
}
