import { useForm } from '@inertiajs/react';
import { useRef } from 'react';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { cn } from '@/lib/utils';

export default function UpdatePasswordForm({ className = '', isAdmin = false }) {
    const passwordInput = useRef();
    const currentPasswordInput = useRef();

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current.focus();
                }
            },
        });
    };

    // Storefront uses the quiet editorial look (thin borders, serif titles); admin keeps the default card styling.
    const sf = !isAdmin;
    const labelCls = '';
    const inputCls = cn(sf && 'h-11');
    const errorCls = 'text-xs text-destructive';

    return (
        <Card className={cn(sf && 'rounded-md shadow-none', className)}>
            <form onSubmit={updatePassword}>
                <CardHeader className={cn(sf && 'p-6 sm:p-8')}>
                    <CardTitle className={cn(sf ? 'font-display text-2xl font-medium tracking-normal' : 'text-base')}>
                        Perbarui Kata Sandi
                    </CardTitle>
                    <CardDescription className={cn(sf && 'leading-relaxed')}>
                        {isAdmin
                            ? 'Pastikan akun Anda menggunakan kata sandi yang panjang dan acak agar tetap aman.'
                            : 'Pastikan akun Anda menggunakan kata sandi yang aman dan tidak mudah ditebak.'}
                    </CardDescription>
                </CardHeader>

                <CardContent className={cn(sf ? 'grid gap-4 px-6 pb-8 sm:grid-cols-2 sm:px-8' : 'max-w-xl space-y-5')}>
                    <div className={cn('space-y-2', sf && 'sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]')}>
                        <Label htmlFor="current_password" className={labelCls}>Kata Sandi Saat Ini</Label>
                        <Input
                            id="current_password"
                            type="password"
                            ref={currentPasswordInput}
                            className={inputCls}
                            value={data.current_password}
                            onChange={(e) => setData('current_password', e.target.value)}
                            autoComplete="current-password"
                        />
                        {errors.current_password && <p className={errorCls}>{errors.current_password}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password" className={labelCls}>Kata Sandi Baru</Label>
                        <Input
                            id="password"
                            type="password"
                            ref={passwordInput}
                            className={inputCls}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoComplete="new-password"
                        />
                        {errors.password && <p className={errorCls}>{errors.password}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password_confirmation" className={labelCls}>Konfirmasi Kata Sandi Baru</Label>
                        <Input
                            id="password_confirmation"
                            type="password"
                            className={inputCls}
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                        />
                        {errors.password_confirmation && <p className={errorCls}>{errors.password_confirmation}</p>}
                    </div>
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
                            Kata sandi berhasil diperbarui!
                        </span>
                    )}
                </CardFooter>
            </form>
        </Card>
    );
}
