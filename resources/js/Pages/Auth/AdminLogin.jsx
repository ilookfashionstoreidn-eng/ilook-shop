import { useEffect } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Lock, Mail, ArrowLeft, Shield, Loader2 } from 'lucide-react';
import InputError from '@/Components/InputError';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Checkbox } from '@/Components/ui/checkbox';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

export default function AdminLogin({ status }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    useEffect(() => {
        return () => {
            reset('password');
        };
    }, []);

    const submit = (e) => {
        e.preventDefault();
        post(route('admin.login'));
    };

    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4 font-sans">
            <Head title="Admin Login — iLook Admin" />

            {/* Back to store link */}
            <div className="absolute left-6 top-6 z-10 sm:left-8 sm:top-8">
                <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
                    <Link href={route('storefront.home')}>
                        <ArrowLeft />
                        <span>Kembali ke Toko</span>
                    </Link>
                </Button>
            </div>

            {/* Login Card */}
            <Card className="z-10 w-full max-w-sm">
                <CardHeader className="items-center text-center">
                    <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <Shield className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-xl font-black uppercase tracking-[0.25em]">iLOOK</CardTitle>
                    <CardDescription className="text-[10px] font-semibold uppercase tracking-[0.25em]">
                        Admin Portal
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                    {status && (
                        <Alert variant="success">
                            <AlertDescription className="font-medium">{status}</AlertDescription>
                        </Alert>
                    )}

                    <form onSubmit={submit} className="space-y-4">
                        {/* Email Field */}
                        <div className="space-y-2">
                            <Label htmlFor="email">Email Address</Label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={data.email}
                                    className="pl-9"
                                    placeholder="admin@ilookfashion.com"
                                    autoComplete="username"
                                    onChange={(e) => setData('email', e.target.value)}
                                    required
                                    autoFocus
                                />
                            </div>
                            <InputError message={errors.email} className="text-xs" />
                        </div>

                        {/* Password Field */}
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="password"
                                    type="password"
                                    name="password"
                                    value={data.password}
                                    className="pl-9"
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    onChange={(e) => setData('password', e.target.value)}
                                    required
                                />
                            </div>
                            <InputError message={errors.password} className="text-xs" />
                        </div>

                        {/* Remember Me */}
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="remember"
                                name="remember"
                                checked={data.remember}
                                onCheckedChange={(checked) => setData('remember', checked === true)}
                            />
                            <Label htmlFor="remember" className="cursor-pointer font-normal text-muted-foreground">
                                Ingat saya di perangkat ini
                            </Label>
                        </div>

                        {/* Submit Button */}
                        <Button type="submit" disabled={processing} className="w-full">
                            {processing ? (
                                <Loader2 className="animate-spin" />
                            ) : (
                                <span>Masuk ke Dashboard</span>
                            )}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {/* Fine print footer */}
            <div className="mt-8 text-center text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                © {new Date().getFullYear()} iLOOK FASHION. SECURED ACCESS.
            </div>
        </div>
    );
}
