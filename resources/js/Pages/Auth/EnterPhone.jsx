import { Head, Link, useForm } from '@inertiajs/react';
import InputError from '@/Components/InputError';
import { Phone, LogOut, ArrowRight, Loader2 } from 'lucide-react';
import SmartImage from '@/Components/storefront/SmartImage';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

function Wordmark({ className = '' }) {
    return (
        <Link
            href="/"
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
                        <figcaption className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">{caption}</figcaption>
                    </figure>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-14 items-center justify-center border-b px-4 lg:hidden">
                    <Wordmark />
                </header>
                <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
                    <div className="w-full max-w-[400px]">{children}</div>
                </main>
            </div>
        </div>
    );
}

export default function EnterPhone() {
    const { data, setData, post, processing, errors } = useForm({
        phone: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('phone.store'));
    };

    return (
        <>
            <Head title="Lengkapi Nomor HP — iLook Fashion" />

            <AuthShell
                image="family-1"
                quote="Langkah terakhir."
                caption="Nomor HP Anda digunakan untuk konfirmasi pesanan, kemudahan pengiriman, serta update resi otomatis."
            >
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Langkah terakhir</p>
                <h1 className="font-display text-4xl font-medium leading-tight md:text-5xl">Lengkapi nomor HP</h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Silakan masukkan nomor handphone aktif Anda untuk menyelesaikan proses masuk ke akun belanja iLook.
                </p>

                <form onSubmit={submit} className="mt-8 space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="phone">Nomor handphone</Label>
                        <div className="relative">
                            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="phone"
                                type="text"
                                className="h-11 pl-10"
                                placeholder="Contoh: 081234567890"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                required
                                autoFocus
                                autoComplete="tel"
                            />
                        </div>
                        <InputError message={errors.phone} className="text-xs" />
                    </div>

                    <Button
                        type="submit"
                        size="lg"
                        className="h-12 w-full text-xs font-semibold uppercase tracking-[0.18em]"
                        disabled={processing}
                    >
                        {processing ? (
                            <>
                                <Loader2 className="animate-spin" />
                                Memproses...
                            </>
                        ) : (
                            <>
                                Simpan & lanjutkan
                                <ArrowRight />
                            </>
                        )}
                    </Button>
                </form>

                <div className="mt-8 flex justify-center">
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        Keluar / Logout
                    </Link>
                </div>
            </AuthShell>
        </>
    );
}
