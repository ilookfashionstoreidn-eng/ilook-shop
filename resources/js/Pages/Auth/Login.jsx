import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import InputError from '@/Components/InputError';
import SmartImage from '@/Components/storefront/SmartImage';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import { Button } from '@/Components/ui/button';
import { Checkbox } from '@/Components/ui/checkbox';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Separator } from '@/Components/ui/separator';

function GoogleIcon(props) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
    );
}

function Wordmark({ className = '' }) {
    return (
        <Link
            href={route('storefront.home')}
            className={`select-none text-xl font-semibold uppercase tracking-[0.32em] ${className}`}
            aria-label="iLook Fashion — Beranda"
        >
            iLook<span className="text-brand">.</span>
        </Link>
    );
}

/** Split auth layout: editorial photo panel on desktop, minimal top bar on mobile. */
function AuthShell({ image, quote, caption, children }) {
    return (
        <div className="flex min-h-screen bg-background text-foreground">
            <aside className="relative hidden w-[44%] max-w-[680px] shrink-0 lg:block">
                <div className="sticky top-0 h-screen">
                    <SmartImage
                        src={`/images/banners/opt/${image}-800.webp`}
                        srcSet={`/images/banners/opt/${image}-480.webp 480w, /images/banners/opt/${image}-800.webp 800w`}
                        sizes="44vw"
                        alt=""
                    />
                    <div className="absolute inset-0 bg-black/30" />
                    <div className="absolute left-10 top-8">
                        <Wordmark className="text-white [&>span]:text-white" />
                    </div>
                    <figure className="absolute inset-x-10 bottom-12 text-white">
                        <blockquote className="max-w-md font-display text-3xl font-medium italic leading-snug xl:text-4xl">
                            “{quote}”
                        </blockquote>
                        <figcaption className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">
                            {caption}
                        </figcaption>
                    </figure>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-14 items-center justify-center border-b px-4 lg:hidden">
                    <Wordmark />
                </header>
                <div className="hidden justify-end px-10 pt-8 lg:flex">
                    <Link
                        href={route('storefront.home')}
                        className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                        Kembali ke beranda
                    </Link>
                </div>
                <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
                    <div className="w-full max-w-[400px]">{children}</div>
                </main>
            </div>
        </div>
    );
}

export default function Login({ status, canResetPassword }) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Sign In — iLook Fashion" />

            <AuthShell
                image="women-3"
                quote="Keanggunan adalah kesederhanaan yang dikenakan dengan percaya diri."
                caption="iLook Fashion"
            >
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Akun</p>
                <h1 className="font-display text-4xl font-medium leading-tight md:text-5xl">Welcome back</h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Please enter your details to sign in.</p>

                {status && (
                    <Alert variant="success" className="mt-6">
                        <AlertDescription>{status}</AlertDescription>
                    </Alert>
                )}

                <form onSubmit={submit} className="mt-8 space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email address</Label>
                        <Input
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            className="h-11"
                            placeholder="your@email.com"
                            autoComplete="username"
                            autoFocus
                            onChange={(e) => setData('email', e.target.value)}
                        />
                        <InputError message={errors.email} className="text-xs" />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="password">Password</Label>
                            {canResetPassword && (
                                <Link
                                    href={route('password.request')}
                                    className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                                >
                                    Forgot password?
                                </Link>
                            )}
                        </div>
                        <div className="relative">
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={data.password}
                                className="h-11 pr-10"
                                placeholder="••••••••"
                                autoComplete="current-password"
                                onChange={(e) => setData('password', e.target.value)}
                            />
                            <button
                                type="button"
                                className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center text-muted-foreground transition-colors hover:text-foreground"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                        <InputError message={errors.password} className="text-xs" />
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                        <Checkbox
                            id="remember"
                            name="remember"
                            checked={data.remember}
                            onCheckedChange={(checked) => setData('remember', checked === true)}
                        />
                        <Label htmlFor="remember" className="cursor-pointer text-sm font-normal text-muted-foreground">
                            Remember me
                        </Label>
                    </div>

                    <Button
                        type="submit"
                        size="lg"
                        className="h-12 w-full text-xs font-semibold uppercase tracking-[0.18em]"
                        disabled={processing}
                    >
                        {processing ? <Loader2 className="animate-spin" /> : null}
                        Sign in
                    </Button>
                </form>

                <div className="my-6 flex items-center gap-3">
                    <Separator className="flex-1" />
                    <span className="whitespace-nowrap text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                        or continue with
                    </span>
                    <Separator className="flex-1" />
                </div>

                <Button variant="outline" size="lg" asChild className="h-12 w-full text-sm font-medium">
                    <a href={route('auth.google')}>
                        <GoogleIcon className="!size-4" />
                        Google
                    </a>
                </Button>

                <p className="mt-8 text-center text-sm text-muted-foreground">
                    Don't have an account yet?{' '}
                    <Link
                        href={route('register')}
                        className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-70"
                    >
                        Create new account
                    </Link>
                </p>
            </AuthShell>
        </>
    );
}
