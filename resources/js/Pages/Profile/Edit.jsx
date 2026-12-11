import AdminLayout from '@/Layouts/AdminLayout';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import { LogOut, Package, User } from 'lucide-react';
import Container from '@/Components/storefront/Container';
import PageHeader from '@/Components/storefront/PageHeader';
import { cn } from '@/lib/utils';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import UpdateShippingForm from './Partials/UpdateShippingForm';

export default function Edit({ mustVerifyEmail, status, provinces = [] }) {
    const { auth } = usePage().props;
    const isAdmin = auth?.user?.role === 'admin';

    if (isAdmin) {
        return (
            <AdminLayout>
                <Head title="Profil Saya - Admin Panel" />

                <div className="flex max-w-4xl flex-col gap-6">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">Profil Saya</h1>
                        <p className="mt-0.5 text-sm text-muted-foreground">Kelola informasi pribadi, email, dan kata sandi akun administrator Anda.</p>
                    </div>

                    <div className="space-y-6">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                            isAdmin={true}
                        />

                        <UpdatePasswordForm isAdmin={true} />

                        <DeleteUserForm isAdmin={true} />
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <StorefrontLayout>
            <Head title="Profil Saya - iLook Fashion" />

            <PageHeader
                breadcrumbs={[{ label: 'Beranda', href: route('storefront.home') }, { label: 'Profil Saya' }]}
                eyebrow="Akun"
                title="Profil Saya"
                description="Perbarui informasi profil dan kata sandi akun Anda."
            />

            <Container className="py-10 md:py-14">
                <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
                    <AccountNav user={auth?.user} />

                    <div className="min-w-0 space-y-6">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                            isAdmin={false}
                        />

                        <UpdateShippingForm provinces={provinces} />

                        <UpdatePasswordForm isAdmin={false} />

                        <DeleteUserForm isAdmin={false} />
                    </div>
                </div>
            </Container>
        </StorefrontLayout>
    );
}

const navItemCls =
    'flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors hover:bg-secondary hover:text-foreground';

function AccountNav({ user }) {
    return (
        <aside className="lg:sticky lg:top-[calc(var(--sf-header-h)+24px)] lg:self-start">
            <nav aria-label="Akun" className="rounded-md border bg-card p-2">
                {user?.name && (
                    <div className="border-b px-3 pb-3 pt-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Akun saya</p>
                        <p className="mt-1 truncate font-display text-xl font-medium text-foreground">{user.name}</p>
                    </div>
                )}
                <ul className="flex gap-1 overflow-x-auto pt-2 lg:flex-col lg:overflow-visible">
                    <li className="shrink-0 lg:shrink">
                        <Link
                            href={route('profile.edit')}
                            aria-current="page"
                            className={cn(navItemCls, 'bg-secondary font-medium text-foreground')}
                        >
                            <User className="h-4 w-4" />
                            Profil
                        </Link>
                    </li>
                    <li className="shrink-0 lg:shrink">
                        <Link href={route('storefront.my-orders')} className={cn(navItemCls, 'text-muted-foreground')}>
                            <Package className="h-4 w-4" />
                            Pesanan Saya
                        </Link>
                    </li>
                    <li className="shrink-0 lg:shrink">
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className={cn(navItemCls, 'text-muted-foreground')}
                        >
                            <LogOut className="h-4 w-4" />
                            Keluar
                        </Link>
                    </li>
                </ul>
            </nav>
        </aside>
    );
}
