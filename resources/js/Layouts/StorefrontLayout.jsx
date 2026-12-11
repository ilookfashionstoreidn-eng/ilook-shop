import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import {
    ShoppingBag, Search, User, LogOut, Lock, Menu, X, Heart, MessageSquare, Send, Minus,
    ChevronRight, ChevronDown, Home as HomeIcon, LayoutGrid, Package, ArrowRight,
} from 'lucide-react';
import axios from 'axios';
import { cn } from '@/lib/utils';
import { formatCurrency, FALLBACK_PRODUCT_IMAGE } from '@/lib/format';
import { usePageVisible } from '@/hooks/useLowEndDevice';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/Components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/Components/ui/sheet';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem,
    DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/Components/ui/dropdown-menu';
import Container from '@/Components/storefront/Container';

const PROMOS = [
    'Gratis ongkir dengan minimal belanja Rp 500.000',
    'Diskon 10% untuk member baru — kode ILOOKNEW',
    'Click & Collect — belanja online, ambil di toko',
    'Pengiriman ekspres — estimasi 1–2 hari sampai',
];

const CHAT_TEMPLATES = [
    'Apakah produk ini ready?',
    'Berapa lama estimasi pengiriman?',
    'Apakah ada promo aktif?',
    'Bisa kirim hari ini?',
];

const TRENDING = ['Blouse', 'Linen Dress', 'Knitwear', 'Oversized Pants', 'Kemeja Pria'];
const POPULAR_CATEGORIES = [
    { name: 'Kasual & Santai', slug: '' },
    { name: 'Koleksi Dress', slug: 'dress' },
    { name: 'Pakaian Pria', slug: 'pakaian-pria' },
];

// Chat polling: fast only while the chat window is open; slow background
// check for the unread badge otherwise; paused entirely in hidden tabs.
const CHAT_POLL_OPEN_MS = 4000;
const CHAT_POLL_IDLE_MS = 30000;

function Wordmark({ className }) {
    return (
        <span className={cn('select-none text-[22px] font-semibold uppercase tracking-[0.32em] text-foreground md:text-2xl', className)}>
            iLook<span className="text-brand">.</span>
        </span>
    );
}

function AnnouncementBar() {
    const [idx, setIdx] = useState(0);
    const visible = usePageVisible();

    useEffect(() => {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!visible || reduce) return;
        const id = setInterval(() => setIdx((i) => (i + 1) % PROMOS.length), 5000);
        return () => clearInterval(id);
    }, [visible]);

    return (
        <div className="bg-primary text-primary-foreground">
            <Container className="flex h-8 items-center justify-center">
                <p key={idx} className="truncate text-[11px] font-medium tracking-[0.12em] animate-in fade-in duration-500">
                    {PROMOS[idx]}
                </p>
            </Container>
        </div>
    );
}

function FooterColumn({ title, children }) {
    return (
        <>
            {/* Mobile: collapsible (native <details>, zero JS) */}
            <details className="group border-b py-4 md:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-foreground [&::-webkit-details-marker]:hidden">
                    {title}
                    <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="pt-4">{children}</div>
            </details>
            {/* Desktop: always open */}
            <div className="hidden md:block">
                <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-foreground">{title}</h3>
                {children}
            </div>
        </>
    );
}

function FooterLinks({ items }) {
    return (
        <ul className="space-y-3 text-sm">
            {items.map((label) => (
                <li key={label}>
                    <a href="#" className="text-muted-foreground transition-colors hover:text-foreground">
                        {label}
                    </a>
                </li>
            ))}
        </ul>
    );
}

export default function StorefrontLayout({ children }) {
    const { auth, flash = {}, navCategories = [] } = usePage().props;
    const isHomePage = route().current('storefront.home');
    const categoryParam = route().params?.category;
    const pageVisible = usePageVisible();

    const [cartCount, setCartCount] = useState(0);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const searchInputRef = useRef(null);

    // Chat widget state
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [showChatAuthModal, setShowChatAuthModal] = useState(false);
    const [chatUnreadCount, setChatUnreadCount] = useState(0);
    const [isChatMinimized, setIsChatMinimized] = useState(false);
    const [showChatTemplates, setShowChatTemplates] = useState(true);
    const [chatProductContext, setChatProductContext] = useState(null);

    // Apply the storefront theme to <html> so portalled overlays share it.
    useEffect(() => {
        const root = document.documentElement;
        root.classList.add('theme-storefront');
        return () => root.classList.remove('theme-storefront');
    }, []);

    const scrollChatToBottom = (delay = 50) => {
        setTimeout(() => {
            const chatBody = document.getElementById('chat-body');
            if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
        }, delay);
    };

    const markChatAsRead = useCallback(() => {
        if (!auth?.user) return;
        axios.post('/api/chats/read')
            .then(() => setChatUnreadCount(0))
            .catch((err) => console.error('Error marking as read:', err));
    }, [auth?.user]);

    const fetchChatMessages = useCallback(() => {
        if (!auth?.user) return;
        axios.get('/api/chats/messages')
            .then((res) => {
                if (res.data.success) {
                    setChatMessages(res.data.messages);
                    const unread = res.data.messages.filter((m) => m.sender_id !== auth.user.id && !m.is_read).length;
                    setChatUnreadCount(unread);
                    if (isChatOpen && unread > 0) {
                        markChatAsRead();
                    }
                }
            })
            .catch((err) => console.error('Error fetching messages:', err));
    }, [auth?.user, isChatOpen, markChatAsRead]);

    const sendChat = (message) => {
        if (!message.trim() || !auth?.user) return Promise.resolve(false);
        return axios.post('/api/chats/messages', {
            message,
            product_id: chatProductContext?.id || null,
        })
            .then((res) => {
                if (res.data.success) {
                    setChatMessages((prev) => [...prev, res.data.message]);
                    scrollChatToBottom();
                    return true;
                }
                return false;
            })
            .catch((err) => {
                console.error('Error sending message:', err);
                return false;
            });
    };

    const handleSendChatMessage = (e) => {
        e.preventDefault();
        sendChat(newMessage).then((ok) => ok && setNewMessage(''));
    };

    // Polling — adaptive (see CHAT_POLL_* above).
    useEffect(() => {
        if (!auth?.user || !pageVisible) return;
        fetchChatMessages();
        const delay = isChatOpen && !isChatMinimized ? CHAT_POLL_OPEN_MS : CHAT_POLL_IDLE_MS;
        const interval = setInterval(fetchChatMessages, delay);
        return () => clearInterval(interval);
    }, [auth?.user, isChatOpen, isChatMinimized, pageVisible, fetchChatMessages]);

    useEffect(() => {
        if (isChatOpen && !isChatMinimized) {
            markChatAsRead();
            scrollChatToBottom(100);
        }
    }, [isChatOpen, isChatMinimized, markChatAsRead]);

    // Open chat from other pages (e.g. product detail "Chat Penjual")
    useEffect(() => {
        const handleOpenChat = (e) => {
            if (auth?.user) {
                setIsChatOpen(true);
                setIsChatMinimized(false);
                if (e.detail?.product) setChatProductContext(e.detail.product);
            } else {
                setShowChatAuthModal(true);
            }
        };
        window.addEventListener('open-system-chat', handleOpenChat);
        return () => window.removeEventListener('open-system-chat', handleOpenChat);
    }, [auth?.user]);

    // Cart badge (cart lives in localStorage)
    useEffect(() => {
        const updateCartCount = () => {
            try {
                const cart = JSON.parse(localStorage.getItem('ilook_cart') || '[]');
                setCartCount(cart.reduce((total, item) => total + item.quantity, 0));
            } catch (e) {
                setCartCount(0);
            }
        };
        updateCartCount();
        window.addEventListener('cart-updated', updateCartCount);
        window.addEventListener('storage', updateCartCount);
        return () => {
            window.removeEventListener('cart-updated', updateCartCount);
            window.removeEventListener('storage', updateCartCount);
        };
    }, []);

    const goSearch = (term) => {
        const q = (term ?? searchQuery).trim();
        if (!q) return;
        setShowSearch(false);
        setIsMenuOpen(false);
        router.get(route('storefront.products'), { search: q });
    };

    const handleSearchSubmit = (e) => {
        if (e) e.preventDefault();
        goSearch();
    };

    const handleLogout = (e) => {
        e.preventDefault();
        router.post(route('logout'));
    };

    const mainNavItems = [
        { label: 'Home', href: route('storefront.home'), active: isHomePage && !categoryParam },
        { label: 'Wanita', href: route('storefront.home', { category: 'pakaian-wanita' }), active: categoryParam === 'pakaian-wanita' },
        { label: 'Pria', href: route('storefront.home', { category: 'pakaian-pria' }), active: categoryParam === 'pakaian-pria' },
        { label: 'Anak', href: route('storefront.home', { category: 'pakaian-anak' }), active: categoryParam === 'pakaian-anak' },
        { label: 'Family', href: route('storefront.home', { category: 'family-set' }), active: categoryParam === 'family-set' },
    ];
    const isPromo = route().current('storefront.promo');
    const isCatalog = route().current('storefront.products');

    const iconBtn = 'h-10 w-10 rounded-full text-foreground hover:bg-accent [&_svg]:size-[19px]';
    const hasCategoryRow = navCategories.length > 0;

    return (
        <div
            className={cn(
                'storefront-root flex min-h-screen flex-col bg-background text-foreground',
                // Height of the sticky header stack, for pages that pin
                // their own toolbars beneath it: top-[var(--sf-header-h)]
                hasCategoryRow ? '[--sf-header-h:100px] md:[--sf-header-h:116px]' : '[--sf-header-h:56px] md:[--sf-header-h:72px]',
            )}
        >
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-background focus:px-4 focus:py-2">
                Langsung ke konten
            </a>

            <AnnouncementBar />

            {/* ───────── Sticky header stack ───────── */}
            <div className="sticky top-0 z-40 border-b bg-background">
                <Container className="grid h-14 grid-cols-[1fr_auto_1fr] items-center md:h-[72px]">
                    {/* Left */}
                    <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setIsMenuOpen(true)} className={cn(iconBtn, '-ml-2 md:hidden')}>
                            <Menu />
                            <span className="sr-only">Buka menu</span>
                        </Button>
                        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 md:flex">
                            {mainNavItems.map((item) => (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    className={cn(
                                        'relative py-2 text-[12px] font-medium uppercase tracking-[0.16em] transition-colors',
                                        'after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-foreground after:transition-transform after:duration-300',
                                        item.active
                                            ? 'text-foreground after:scale-x-100'
                                            : 'text-muted-foreground after:scale-x-0 hover:text-foreground hover:after:scale-x-100',
                                    )}
                                >
                                    {item.label}
                                </Link>
                            ))}
                            <Link
                                href={route('storefront.promo')}
                                className={cn(
                                    'py-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-brand transition-opacity hover:opacity-75',
                                    isPromo && 'underline underline-offset-[10px]',
                                )}
                            >
                                Promo
                            </Link>
                        </nav>
                    </div>

                    {/* Center: wordmark */}
                    <Link href={route('storefront.home')} aria-label="iLook Fashion — beranda" className="justify-self-center">
                        <Wordmark />
                    </Link>

                    {/* Right: actions */}
                    <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setShowSearch(true)} className={iconBtn}>
                            <Search />
                            <span className="sr-only">Cari</span>
                        </Button>

                        {auth?.user ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className={cn(iconBtn, 'hidden md:inline-flex')} title={auth.user.name}>
                                        <User />
                                        <span className="sr-only">Akun</span>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" sideOffset={10} className="w-60 p-1.5">
                                    <DropdownMenuLabel className="px-3 py-2.5 font-normal">
                                        <p className="text-xs text-muted-foreground">Masuk sebagai</p>
                                        <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{auth.user.name}</p>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuGroup>
                                        {auth.user.role === 'admin' && (
                                            <DropdownMenuItem asChild className="cursor-pointer gap-3 px-3 py-2">
                                                <Link href={route('admin.dashboard')}>
                                                    <Lock className="text-muted-foreground" /> Admin Panel
                                                </Link>
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuItem asChild className="cursor-pointer gap-3 px-3 py-2">
                                            <Link href={route('profile.edit')}>
                                                <User className="text-muted-foreground" /> Profil Saya
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild className="cursor-pointer gap-3 px-3 py-2">
                                            <Link href={route('storefront.my-orders')}>
                                                <Package className="text-muted-foreground" /> Pesanan Saya
                                            </Link>
                                        </DropdownMenuItem>
                                    </DropdownMenuGroup>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onSelect={handleLogout} className="cursor-pointer gap-3 px-3 py-2 text-brand focus:text-brand">
                                        <LogOut /> Keluar
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Button asChild variant="ghost" size="icon" className={cn(iconBtn, 'hidden md:inline-flex')}>
                                <Link href={route('login')} title="Masuk">
                                    <User />
                                    <span className="sr-only">Masuk</span>
                                </Link>
                            </Button>
                        )}

                        <Button variant="ghost" size="icon" className={cn(iconBtn, 'hidden md:inline-flex')}>
                            <Heart />
                            <span className="sr-only">Wishlist</span>
                        </Button>

                        <Button asChild variant="ghost" size="icon" className={cn(iconBtn, 'relative -mr-2 md:mr-0')}>
                            <Link href={route('storefront.cart')} title="Keranjang">
                                <ShoppingBag />
                                {cartCount > 0 && (
                                    <span className="absolute right-1 top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-brand-foreground">
                                        {cartCount}
                                    </span>
                                )}
                                <span className="sr-only">Keranjang ({cartCount})</span>
                            </Link>
                        </Button>
                    </div>
                </Container>

                {/* Category row */}
                {hasCategoryRow && (
                    <div className="border-t">
                        <Container className="flex h-11 items-center gap-6 overflow-x-auto no-scrollbar md:justify-center md:gap-9">
                            <button
                                type="button"
                                onClick={() => router.get(route('storefront.products'))}
                                className={cn(
                                    'shrink-0 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.14em] transition-colors',
                                    isCatalog && !categoryParam ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                Semua
                            </button>
                            {navCategories.map((cat) => {
                                const isActive = categoryParam === cat.slug || cat.children?.some((c) => c.slug === categoryParam);
                                return (
                                    <button
                                        type="button"
                                        key={cat.id}
                                        onClick={() => router.get(route('storefront.products'), { category: cat.slug })}
                                        className={cn(
                                            'shrink-0 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.14em] transition-colors',
                                            isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {cat.name}
                                    </button>
                                );
                            })}
                        </Container>
                    </div>
                )}
            </div>

            {/* Flash messages */}
            {(flash?.success || flash?.error) && (
                <div
                    role="status"
                    className={cn(
                        'px-4 py-3 text-center text-[13px] font-medium',
                        flash?.error ? 'bg-brand text-brand-foreground' : 'bg-secondary text-foreground',
                    )}
                >
                    {flash?.error || flash?.success}
                </div>
            )}

            {/* ───────── Search ───────── */}
            <Dialog open={showSearch} onOpenChange={setShowSearch}>
                <DialogContent
                    hideClose
                    onOpenAutoFocus={(e) => {
                        e.preventDefault();
                        searchInputRef.current?.focus();
                    }}
                    className="top-0 w-full max-w-none translate-y-0 gap-0 rounded-none border-x-0 border-t-0 p-0 sm:top-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2"
                >
                    <DialogHeader className="sr-only">
                        <DialogTitle>Cari Produk</DialogTitle>
                        <DialogDescription>Cari produk, dress, kemeja…</DialogDescription>
                    </DialogHeader>
                    <Container size="narrow" className="py-5 md:py-8">
                        <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border-b border-foreground pb-3">
                            <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
                            <Input
                                ref={searchInputRef}
                                type="search"
                                enterKeyHint="search"
                                placeholder="Cari produk, dress, kemeja…"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-11 flex-1 border-none bg-transparent px-0 font-display text-2xl shadow-none placeholder:text-muted-foreground/60 focus-visible:ring-0 md:text-3xl"
                            />
                            <Button type="button" variant="ghost" size="icon" onClick={() => setShowSearch(false)} className="shrink-0 rounded-full">
                                <X />
                                <span className="sr-only">Tutup</span>
                            </Button>
                        </form>

                        <div className="mt-7 grid gap-8 md:grid-cols-2">
                            <div>
                                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Pencarian Populer</p>
                                <div className="flex flex-wrap gap-2">
                                    {TRENDING.map((term) => (
                                        <button
                                            key={term}
                                            type="button"
                                            onClick={() => {
                                                setSearchQuery(term);
                                                goSearch(term);
                                            }}
                                            className="rounded-full border px-4 py-1.5 text-sm text-foreground transition-colors hover:border-foreground"
                                        >
                                            {term}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Kategori Terpopuler</p>
                                <ul className="divide-y border-y">
                                    {POPULAR_CATEGORIES.map((cat) => (
                                        <li key={cat.name}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    router.get(route('storefront.products'), cat.slug ? { category: cat.slug } : {});
                                                    setShowSearch(false);
                                                }}
                                                className="group flex w-full items-center justify-between py-3 text-left text-sm text-foreground"
                                            >
                                                {cat.name}
                                                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </Container>
                </DialogContent>
            </Dialog>

            {/* ───────── Mobile menu ───────── */}
            <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <SheetContent side="left" className="flex w-[86vw] max-w-sm flex-col gap-0 overflow-y-auto p-0">
                    <SheetHeader className="border-b px-6 py-5 text-left">
                        <SheetTitle asChild>
                            <div><Wordmark className="text-xl" /></div>
                        </SheetTitle>
                        <SheetDescription className="sr-only">Menu navigasi</SheetDescription>
                    </SheetHeader>

                    <nav className="flex flex-col px-6 py-4">
                        {mainNavItems.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                onClick={() => setIsMenuOpen(false)}
                                className={cn(
                                    'flex items-center justify-between py-3 font-display text-[26px] leading-tight',
                                    item.active ? 'text-foreground' : 'text-foreground/80',
                                )}
                            >
                                {item.label}
                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            </Link>
                        ))}
                        <Link
                            href={route('storefront.promo')}
                            onClick={() => setIsMenuOpen(false)}
                            className="flex items-center justify-between py-3 font-display text-[26px] italic leading-tight text-brand"
                        >
                            Promo
                            <ChevronRight className="h-4 w-4" />
                        </Link>
                    </nav>

                    {hasCategoryRow && (
                        <div className="border-t px-6 py-5">
                            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Kategori</p>
                            <div className="flex flex-wrap gap-2">
                                {navCategories.map((cat) => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => {
                                            setIsMenuOpen(false);
                                            router.get(route('storefront.products'), { category: cat.slug });
                                        }}
                                        className="rounded-full border px-3.5 py-1.5 text-[13px] text-foreground"
                                    >
                                        {cat.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="mt-auto border-t bg-secondary/60 px-6 py-5">
                        {auth?.user ? (
                            <div className="space-y-1">
                                <p className="mb-2 truncate text-sm font-semibold">{auth.user.name}</p>
                                {auth.user.role === 'admin' && (
                                    <Link href={route('admin.dashboard')} className="flex items-center gap-3 py-2 text-sm text-foreground">
                                        <Lock className="h-4 w-4 text-muted-foreground" /> Admin Panel
                                    </Link>
                                )}
                                <Link href={route('profile.edit')} className="flex items-center gap-3 py-2 text-sm text-foreground">
                                    <User className="h-4 w-4 text-muted-foreground" /> Profil Saya
                                </Link>
                                <Link href={route('storefront.my-orders')} className="flex items-center gap-3 py-2 text-sm text-foreground">
                                    <Package className="h-4 w-4 text-muted-foreground" /> Pesanan Saya
                                </Link>
                                <button type="button" onClick={handleLogout} className="flex items-center gap-3 py-2 text-sm text-brand">
                                    <LogOut className="h-4 w-4" /> Keluar
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                <Button asChild>
                                    <Link href={route('login')}>Masuk</Link>
                                </Button>
                                <Button asChild variant="outline">
                                    <Link href={route('register')}>Daftar</Link>
                                </Button>
                            </div>
                        )}
                    </div>
                </SheetContent>
            </Sheet>

            {/* ───────── Content ───────── */}
            <main id="main" className="flex-grow pb-[calc(60px+env(safe-area-inset-bottom))] md:pb-0">
                {children}
            </main>

            {/* ───────── Footer ───────── */}
            <footer className="cv-auto border-t bg-secondary/50 pb-[calc(60px+env(safe-area-inset-bottom))] md:pb-0">
                <Container className="grid gap-10 py-14 md:grid-cols-12 md:gap-8 md:py-20">
                    <div className="md:col-span-4">
                        <Wordmark />
                        <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-foreground">
                            Membawa tren fashion modern klasik terdepan untuk gaya elegan Anda yang tak lekang oleh waktu.
                        </p>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                const val = e.target.elements.orderNum.value.trim();
                                if (val) router.get(route('storefront.home'), { search: val });
                            }}
                            className="mt-8 max-w-xs"
                        >
                            <label htmlFor="footer-order" className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-foreground">
                                Lacak Pesanan
                            </label>
                            <div className="flex items-center border-b border-foreground/40 focus-within:border-foreground">
                                <input
                                    id="footer-order"
                                    name="orderNum"
                                    type="text"
                                    required
                                    placeholder="Nomor order Anda"
                                    className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                                />
                                <button type="submit" className="p-2 text-muted-foreground hover:text-foreground" aria-label="Lacak">
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </form>
                    </div>

                    <div className="md:col-span-8 md:grid md:grid-cols-3 md:gap-8">
                        <FooterColumn title="Temukan Kami">
                            <FooterLinks items={['Instagram', 'Facebook', 'TikTok', 'YouTube Channel']} />
                        </FooterColumn>
                        <FooterColumn title="Informasi">
                            <FooterLinks items={['Tentang iLook Fashion', 'Kontak Layanan', 'Kebijakan Privasi', 'Ketentuan Layanan', 'Lokasi Butik & Store']} />
                        </FooterColumn>
                        <FooterColumn title="Bantuan">
                            <FooterLinks items={['FAQ & Bantuan', 'Kebijakan Pengiriman & Retur', 'Layanan Click & Collect']} />
                            <div className="mt-6 flex gap-2">
                                <span className="rounded-sm border px-3 py-1.5 text-[11px] font-medium text-muted-foreground">App Store</span>
                                <span className="rounded-sm border px-3 py-1.5 text-[11px] font-medium text-muted-foreground">Play Store</span>
                            </div>
                        </FooterColumn>
                    </div>
                </Container>
                <div className="border-t">
                    <Container className="flex flex-col items-center justify-between gap-3 py-6 text-xs text-muted-foreground md:flex-row">
                        <p>© {new Date().getFullYear()} iLook Fashion. Hak cipta dilindungi.</p>
                        <div className="flex gap-5">
                            <span>IDR — Indonesia</span>
                            <span>OMS: Ginee</span>
                        </div>
                    </Container>
                </div>
            </footer>

            {/* ───────── Mobile bottom tab bar ───────── */}
            <nav
                aria-label="Navigasi bawah"
                className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-background md:hidden"
            >
                <div className="grid h-[60px] grid-cols-5">
                    {[
                        { label: 'Beranda', icon: HomeIcon, href: route('storefront.home'), active: isHomePage && !categoryParam },
                        { label: 'Kategori', icon: LayoutGrid, onClick: () => setIsMenuOpen(true), active: isCatalog },
                        { label: 'Cari', icon: Search, onClick: () => setShowSearch(true) },
                        { label: 'Keranjang', icon: ShoppingBag, href: route('storefront.cart'), active: route().current('storefront.cart'), badge: cartCount },
                        auth?.user
                            ? { label: 'Akun', icon: User, href: route('profile.edit'), active: route().current('profile.edit') || route().current('storefront.my-orders') }
                            : { label: 'Masuk', icon: User, href: route('login') },
                    ].map(({ label, icon: Icon, href, onClick, active, badge }) => {
                        const inner = (
                            <>
                                <span className="relative">
                                    <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.6} />
                                    {badge > 0 && (
                                        <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-semibold text-brand-foreground">
                                            {badge}
                                        </span>
                                    )}
                                </span>
                                <span className="text-[10px] tracking-wide">{label}</span>
                            </>
                        );
                        const cls = cn(
                            'flex flex-col items-center justify-center gap-1 transition-colors',
                            active ? 'text-foreground' : 'text-muted-foreground',
                        );
                        return href ? (
                            <Link key={label} href={href} className={cls}>{inner}</Link>
                        ) : (
                            <button key={label} type="button" onClick={onClick} className={cls}>{inner}</button>
                        );
                    })}
                </div>
            </nav>

            {/* ───────── Chat: login required ───────── */}
            <Dialog open={showChatAuthModal} onOpenChange={setShowChatAuthModal}>
                <DialogContent className="max-w-sm gap-0 p-8 text-center">
                    <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border text-foreground">
                        <MessageSquare className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <DialogHeader className="space-y-2 text-center sm:text-center">
                        <DialogTitle className="font-display text-2xl font-medium">Login Diperlukan</DialogTitle>
                        <DialogDescription className="text-sm leading-relaxed">
                            Silakan masuk atau daftar terlebih dahulu untuk menggunakan fitur chat di sistem.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-6 flex flex-col gap-2">
                        <Button asChild className="w-full">
                            <Link href={route('login')}>Masuk Sekarang</Link>
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => setShowChatAuthModal(false)} className="w-full text-muted-foreground">
                            Batal
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ───────── Chat widget ───────── */}
            {auth?.user && isChatOpen && (
                <div
                    onClick={() => isChatMinimized && setIsChatMinimized(false)}
                    className={cn(
                        'fixed z-[90] flex flex-col overflow-hidden border bg-card text-card-foreground shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300',
                        isChatMinimized
                            ? 'bottom-[76px] right-3 h-14 w-64 cursor-pointer rounded-full md:bottom-6 md:right-6'
                            : 'inset-x-2 bottom-[68px] top-[72px] rounded-lg md:inset-auto md:bottom-6 md:right-6 md:h-[520px] md:w-[380px]',
                    )}
                >
                    <div className={cn('flex shrink-0 select-none items-center justify-between bg-primary px-4 text-primary-foreground', isChatMinimized ? 'h-14' : 'h-16')}>
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="relative shrink-0">
                                <Avatar className="h-9 w-9 border border-primary-foreground/15">
                                    <AvatarFallback className="bg-primary-foreground/10 text-xs font-semibold text-primary-foreground">CS</AvatarFallback>
                                </Avatar>
                                {isChatMinimized && chatUnreadCount > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-brand-foreground">
                                        {chatUnreadCount}
                                    </span>
                                )}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold">CS iLook Fashion</p>
                                <p className="flex items-center gap-1.5 text-[11px] text-primary-foreground/70">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Online
                                </p>
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsChatMinimized(!isChatMinimized);
                                }}
                                className="h-8 w-8 rounded-full text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                                title={isChatMinimized ? 'Perbesar' : 'Perkecil'}
                            >
                                <Minus />
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsChatOpen(false);
                                    setIsChatMinimized(false);
                                }}
                                className="h-8 w-8 rounded-full text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                                title="Tutup"
                            >
                                <X />
                            </Button>
                        </div>
                    </div>

                    {!isChatMinimized && (
                        <>
                            {chatProductContext && (
                                <div className="relative flex items-center gap-3 border-b bg-secondary/60 p-3 pr-9">
                                    <img
                                        src={chatProductContext.images?.[0] || FALLBACK_PRODUCT_IMAGE}
                                        alt={chatProductContext.name}
                                        loading="lazy"
                                        className="h-12 w-10 shrink-0 rounded-sm object-cover"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Bertanya tentang</p>
                                        <p className="truncate text-sm font-medium">{chatProductContext.name}</p>
                                        <p className="text-xs font-semibold">{formatCurrency(chatProductContext.base_price)}</p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setChatProductContext(null);
                                        }}
                                        className="absolute right-1.5 top-1.5 h-7 w-7 rounded-full text-muted-foreground [&_svg]:size-3.5"
                                        title="Hapus konteks"
                                    >
                                        <X />
                                    </Button>
                                </div>
                            )}

                            <div id="chat-body" className="flex flex-1 flex-col space-y-3 overflow-y-auto overscroll-contain bg-secondary/40 p-4">
                                {chatMessages.length === 0 ? (
                                    <div className="flex flex-1 flex-col items-center justify-center p-4 text-center">
                                        <MessageSquare className="mb-3 h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
                                        <p className="font-display text-xl">Mulai Obrolan</p>
                                        <p className="mx-auto mt-1 max-w-[220px] text-xs leading-relaxed text-muted-foreground">
                                            Hubungi admin untuk detail ketersediaan produk, ukuran, atau pengiriman.
                                        </p>
                                    </div>
                                ) : (
                                    chatMessages.map((msg) => {
                                        const isMe = msg.sender_id === auth.user.id;
                                        return (
                                            <div key={msg.id} className={cn('flex max-w-full flex-col', isMe ? 'items-end' : 'items-start')}>
                                                <div
                                                    className={cn(
                                                        'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed',
                                                        isMe ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-bl-sm border bg-card text-foreground',
                                                    )}
                                                >
                                                    {msg.message}
                                                </div>
                                                <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                                                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            <div className="flex shrink-0 select-none items-center justify-between border-t bg-card px-4 py-2">
                                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Tanya Cepat</span>
                                <button
                                    type="button"
                                    onClick={() => setShowChatTemplates(!showChatTemplates)}
                                    className="text-[11px] font-medium text-foreground underline-offset-4 hover:underline"
                                >
                                    {showChatTemplates ? 'Sembunyikan' : 'Tampilkan'}
                                </button>
                            </div>

                            {showChatTemplates && (
                                <div className="flex shrink-0 gap-1.5 overflow-x-auto bg-card px-4 pb-3 no-scrollbar">
                                    {CHAT_TEMPLATES.map((template) => (
                                        <button
                                            key={template}
                                            type="button"
                                            onClick={() => sendChat(template).then((ok) => ok && setShowChatTemplates(false))}
                                            className="shrink-0 rounded-full border px-3 py-1.5 text-xs text-foreground transition-colors hover:border-foreground"
                                        >
                                            {template}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <form onSubmit={handleSendChatMessage} className="flex shrink-0 gap-2 border-t bg-card p-3">
                                <Input
                                    type="text"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleSendChatMessage(e);
                                        }
                                    }}
                                    placeholder="Ketik pesan…"
                                    className="h-10 flex-1 rounded-full px-4 text-sm"
                                />
                                <Button type="submit" size="icon" className="h-10 w-10 shrink-0 rounded-full" title="Kirim">
                                    <Send />
                                </Button>
                            </form>
                        </>
                    )}
                </div>
            )}

            {auth?.user && !isChatOpen && (
                <Button
                    size="icon"
                    onClick={() => setIsChatOpen(true)}
                    className={cn(
                        'fixed bottom-[76px] right-4 z-[80] h-12 w-12 rounded-full shadow-lg md:bottom-6 md:right-6 [&_svg]:size-5',
                        // Checkout has its own fixed pay bar on mobile; keep the FAB off it.
                        route().current('storefront.checkout') && 'hidden md:inline-flex',
                    )}
                    title="Buka Chat CS"
                >
                    <MessageSquare />
                    {chatUnreadCount > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-brand-foreground ring-2 ring-background">
                            {chatUnreadCount}
                        </span>
                    )}
                    <span className="sr-only">Buka Chat CS</span>
                </Button>
            )}
        </div>
    );
}
