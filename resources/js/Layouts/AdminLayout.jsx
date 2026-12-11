import React, { useState } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import {
    LayoutDashboard,
    ShoppingBag,
    FolderTree,
    Boxes,
    ReceiptText,
    Settings,
    LogOut,
    Menu,
    X,
    User,
    Bell,
    ChevronRight,
    ChevronDown,
    Search,
    Sparkles,
    Star,
    Tag,
    MessageSquare,
    CreditCard,
    Video,
    Percent,
    AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/Components/ui/button';
import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import { Separator } from '@/Components/ui/separator';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/Components/ui/dropdown-menu';

export default function AdminLayout({ children }) {
    const { auth, flash = {} } = usePage().props;
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const url = usePage().url;

    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, route: 'admin.dashboard', path: '/admin' },
        { name: 'Produk iLook', icon: ShoppingBag, route: 'admin.products', path: '/admin/products' },
        { name: 'Flash Sale', icon: Sparkles, route: 'admin.flash-sales', path: '/admin/flash-sales' },
        { name: 'Kategori', icon: FolderTree, route: 'admin.categories', path: '/admin/categories' },
        { name: 'Manajemen Stok', icon: Boxes, route: 'admin.stocks', path: '/admin/stocks' },
        { name: 'Pesanan Masuk', icon: ReceiptText, route: 'admin.orders', path: '/admin/orders' },
        { name: 'Manajemen User', icon: User, route: 'admin.users', path: '/admin/users' },
        { name: 'Review Pembeli', icon: Star, route: 'admin.reviews', path: '/admin/reviews' },
        { name: 'Kupon Diskon', icon: Tag, route: 'admin.coupons', path: '/admin/coupons' },
        { name: 'Chat Pembeli', icon: MessageSquare, route: 'admin.chats', path: '/admin/chats' },
        { name: 'Manajemen Rekening', icon: CreditCard, route: 'admin.payments', path: '/admin/payments' },
        { name: 'Livestream', icon: Video, route: 'admin.livestream', path: '/admin/livestream' },
        { name: 'PPN & Biaya Admin', icon: Percent, route: 'admin.tax-settings', path: '/admin/tax-settings' },
        { name: 'Pengaturan Toko', icon: Settings, route: 'admin.settings', path: '/admin/settings' },
    ];

    const handleLogout = (e) => {
        e.preventDefault();
        router.post(route('logout'));
    };

    const currentPageName = () => {
        const seg = url.split('/')[2];
        if (!seg) return 'Dashboard';
        return seg.charAt(0).toUpperCase() + seg.slice(1);
    };

    const userInitial = auth?.user?.name ? auth.user.name[0] : 'A';

    return (
        <div className="admin-nowrap min-h-screen flex overflow-x-hidden bg-muted/40 font-sans text-foreground" style={{ fontFamily: "'Inter', sans-serif" }}>

            {/* ── Overlay mobile ── */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/40 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* ═══════════════════════════════
                SIDEBAR
            ═══════════════════════════════ */}
            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground',
                    'transform transition-transform duration-300 ease-in-out',
                    'lg:static lg:h-screen lg:translate-x-0',
                    isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
                )}
            >
                {/* Logo */}
                <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
                    <Link href="/admin" className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <span className="text-sm font-bold">iL</span>
                        </div>
                        <div className="grid leading-tight">
                            <span className="text-sm font-semibold tracking-tight text-sidebar-accent-foreground">
                                iLook Fashion
                            </span>
                            <span className="text-xs text-muted-foreground">Admin Panel</span>
                        </div>
                    </Link>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsSidebarOpen(false)}
                        className="h-7 w-7 text-muted-foreground lg:hidden"
                    >
                        <X />
                        <span className="sr-only">Tutup sidebar</span>
                    </Button>
                </div>

                {/* Nav */}
                <nav className="flex-1 overflow-y-auto px-3 py-4">
                    <p className="mb-2 px-2 text-xs font-medium text-muted-foreground">
                        Store Manager
                    </p>

                    <ul className="flex flex-col gap-0.5">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = item.path === '/admin'
                                ? (url === '/admin' || url.startsWith('/admin?'))
                                : (url === item.path || url.startsWith(item.path + '/') || url.startsWith(item.path + '?'));
                            return (
                                <li key={item.name}>
                                    <Link
                                        href={route(item.route)}
                                        data-active={isActive}
                                        className={cn(
                                            'flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-sm transition-colors',
                                            'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                            isActive && 'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
                                        )}
                                    >
                                        <Icon className={cn('h-4 w-4 flex-shrink-0', isActive ? 'text-sidebar-accent-foreground' : 'text-muted-foreground')} />
                                        <span className="flex-1 truncate">{item.name}</span>
                                        {isActive && (
                                            <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500" />
                                        )}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                {/* User Footer */}
                <div className="border-t border-sidebar-border p-3">
                    <div className="mb-3 flex items-center gap-3 px-1">
                        <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-primary text-xs font-semibold uppercase text-primary-foreground">
                                {userInitial}
                            </AvatarFallback>
                        </Avatar>
                        <div className="grid min-w-0 flex-1 leading-tight">
                            <span className="truncate text-sm font-semibold text-sidebar-accent-foreground">
                                {auth?.user?.name || 'Administrator'}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">
                                {auth?.user?.email || 'admin@ilookfashion.com'}
                            </span>
                        </div>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleLogout}
                        className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                        <LogOut />
                        <span>Keluar Panel</span>
                    </Button>
                </div>
            </aside>

            {/* ═══════════════════════════════
                MAIN AREA
            ═══════════════════════════════ */}
            <div className="flex min-w-0 flex-1 flex-col lg:h-screen lg:overflow-hidden">

                {/* TOP BAR */}
                <header className="z-30 flex h-16 flex-shrink-0 items-center justify-between gap-4 border-b bg-background px-4 md:px-6">
                    {/* Left */}
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="text-muted-foreground"
                        >
                            <Menu />
                            <span className="sr-only">Toggle sidebar</span>
                        </Button>

                        <Separator orientation="vertical" className="mr-1 hidden h-4 sm:block" />

                        {/* Breadcrumb */}
                        <nav className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:flex">
                            <span>Admin</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                            <span className="font-medium text-foreground">{currentPageName()}</span>
                        </nav>
                    </div>

                    {/* Right */}
                    <div className="flex items-center gap-2">
                        {/* Search */}
                        <div className="hidden h-9 w-52 items-center gap-2 rounded-md border border-input bg-muted/50 px-3 text-sm text-muted-foreground md:flex">
                            <Search className="h-4 w-4 flex-shrink-0" />
                            <span className="text-xs">Cari sesuatu...</span>
                        </div>

                        {/* Notif Bell */}
                        <Button variant="ghost" size="icon" className="relative text-muted-foreground">
                            <Bell />
                            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-background" />
                            <span className="sr-only">Notifikasi</span>
                        </Button>

                        {/* Profile Dropdown */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="h-9 gap-2 px-2">
                                    <Avatar className="h-6 w-6">
                                        <AvatarFallback className="bg-primary text-[11px] font-semibold uppercase text-primary-foreground">
                                            {userInitial}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span className="hidden text-sm font-medium md:inline">
                                        {auth?.user?.name || 'Admin'}
                                    </span>
                                    <ChevronDown className="hidden text-muted-foreground md:inline" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuLabel className="grid font-normal leading-tight">
                                    <span className="truncate text-sm font-semibold">{auth?.user?.name || 'Admin'}</span>
                                    {auth?.user?.email && (
                                        <span className="truncate text-xs text-muted-foreground">{auth.user.email}</span>
                                    )}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href={route('profile.edit')} className="cursor-pointer">
                                        <User className="h-4 w-4 text-muted-foreground" />
                                        <span>Profil Saya</span>
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onSelect={handleLogout}
                                    className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                                >
                                    <LogOut className="h-4 w-4" />
                                    <span>Logout</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                {/* CONTENT */}
                <main className="relative flex-1 overflow-y-auto bg-muted/40 p-4 md:p-6">
                    {/* Flash success */}
                    {flash?.success && (
                        <Alert variant="success" className="mb-5">
                            <Sparkles className="h-4 w-4" />
                            <AlertDescription className="font-medium">{flash.success}</AlertDescription>
                        </Alert>
                    )}
                    {/* Flash error */}
                    {flash?.error && (
                        <Alert variant="destructive" className="mb-5 bg-destructive/5">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription className="font-medium">{flash.error}</AlertDescription>
                        </Alert>
                    )}

                    {children}
                </main>
            </div>
        </div>
    );
}
