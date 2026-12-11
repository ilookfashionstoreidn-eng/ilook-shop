import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import InputError from '@/Components/InputError';
import SmartImage from '@/Components/storefront/SmartImage';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

const PERKS = ['Early access to new collections', 'Track orders in real time', 'Exclusive member discounts'];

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
function AuthShell({ image, quote, caption, aside, children }) {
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
                        {aside}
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

function PasswordToggle({ shown, onToggle }) {
    return (
        <button
            type="button"
            className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center text-muted-foreground transition-colors hover:text-foreground"
            onClick={onToggle}
            aria-label={shown ? 'Hide password' : 'Show password'}
        >
            {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
    );
}

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <>
            <Head title="Create Account — iLook Fashion" />

            <AuthShell
                image="family-1"
                quote="Mulai perjalanan gaya Anda bersama kami."
                caption="New member"
                aside={
                    <ul className="mt-6 space-y-2 border-t border-white/25 pt-5">
                        {PERKS.map((perk) => (
                            <li key={perk} className="flex items-center gap-2 text-sm text-white/85">
                                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                                {perk}
                            </li>
                        ))}
                    </ul>
                }
            >
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Akun baru</p>
                <h1 className="font-display text-4xl font-medium leading-tight md:text-5xl">Create account</h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Fill in your details to get started.</p>

                <form onSubmit={submit} className="mt-8 space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Full name</Label>
                        <Input
                            id="name"
                            type="text"
                            name="name"
                            value={data.name}
                            className="h-11"
                            placeholder="Your full name"
                            autoComplete="name"
                            autoFocus
                            onChange={(e) => setData('name', e.target.value)}
                            required
                        />
                        <InputError message={errors.name} className="text-xs" />
                    </div>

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
                            onChange={(e) => setData('email', e.target.value)}
                            required
                        />
                        <InputError message={errors.email} className="text-xs" />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <div className="relative">
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={data.password}
                                className="h-11 pr-10"
                                placeholder="Min. 8 characters"
                                autoComplete="new-password"
                                onChange={(e) => setData('password', e.target.value)}
                                required
                            />
                            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />
                        </div>
                        <InputError message={errors.password} className="text-xs" />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password_confirmation">Confirm password</Label>
                        <div className="relative">
                            <Input
                                id="password_confirmation"
                                type={showConfirm ? 'text' : 'password'}
                                name="password_confirmation"
                                value={data.password_confirmation}
                                className="h-11 pr-10"
                                placeholder="Re-enter your password"
                                autoComplete="new-password"
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                required
                            />
                            <PasswordToggle shown={showConfirm} onToggle={() => setShowConfirm(!showConfirm)} />
                        </div>
                        <InputError message={errors.password_confirmation} className="text-xs" />
                    </div>

                    <Button
                        type="submit"
                        size="lg"
                        className="!mt-6 h-12 w-full text-xs font-semibold uppercase tracking-[0.18em]"
                        disabled={processing}
                    >
                        {processing ? <Loader2 className="animate-spin" /> : null}
                        Create account
                    </Button>
                </form>

                <p className="mt-8 text-center text-sm text-muted-foreground">
                    Already have an account?{' '}
                    <Link
                        href={route('login')}
                        className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-70"
                    >
                        Sign in here
                    </Link>
                </p>

                <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
                    By creating an account you agree to our{' '}
                    <a href="#" className="underline underline-offset-4 hover:text-foreground">Terms of Service</a> and{' '}
                    <a href="#" className="underline underline-offset-4 hover:text-foreground">Privacy Policy</a>.
                </p>
            </AuthShell>
        </>
    );
}
