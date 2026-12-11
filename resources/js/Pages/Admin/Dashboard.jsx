import React from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import {
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import {
    DollarSign,
    ShoppingBag,
    Layers,
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    RefreshCw,
    TrendingUp,
    Package,
    ReceiptText,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/Components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/Components/ui/table';
import { Separator } from '@/Components/ui/separator';
import { cn } from '@/lib/utils';

export default function Dashboard({ stats, chartData, recentOrders, lowStockVariants, statusCounts, minStockThreshold }) {

    const formatCurrency = (val) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(val);

    const statCards = [
        {
            title: 'Total Pendapatan',
            value: formatCurrency(stats.total_sales),
            desc: 'Dari pesanan terbayar',
            icon: DollarSign,
            iconClass: 'bg-emerald-100 text-emerald-600',
        },
        {
            title: 'Total Pesanan',
            value: stats.total_orders,
            desc: 'Seluruh status pesanan',
            icon: ShoppingBag,
            iconClass: 'bg-indigo-100 text-indigo-600',
        },
        {
            title: 'Jumlah Produk',
            value: stats.total_products,
            desc: 'Terdaftar di katalog',
            icon: Layers,
            iconClass: 'bg-sky-100 text-sky-600',
        },
        {
            title: 'Stok Kritis',
            value: stats.critical_stock,
            desc: `Varian stok ≤ ${minStockThreshold}`,
            icon: AlertTriangle,
            iconClass: stats.critical_stock > 0 ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600',
        },
    ];

    const getStatusBadge = (status) => {
        const map = {
            pending_payment: ['warning', 'Pending'],
            paid:            ['info',    'Lunas'],
            processing:      ['indigo',  'Diproses'],
            shipped:         ['cyan',    'Dikirim'],
            delivered:       ['success', 'Selesai'],
            cancelled:       ['danger',  'Batal'],
            returned:        ['purple',  'Retur'],
        };
        const [variant, label] = map[status] || ['muted', status];
        return <Badge variant={variant}>{label}</Badge>;
    };

    /* ── Custom Tooltip ── */
    const ChartTooltip = ({ active, payload, label, formatter }) => {
        if (!active || !payload?.length) return null;
        return (
            <div className="rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
                <p className="mb-1 font-medium">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.color }} className="font-medium">
                        {formatter ? formatter(p.value) : p.value}
                    </p>
                ))}
            </div>
        );
    };

    return (
        <AdminLayout>
            <Head title="Dashboard — iLook Admin" />

            <div className="flex flex-col gap-6">

                {/* ═══ HERO ═══ */}
                <Card>
                    <CardContent className="flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center">
                        <div>
                            <p className="mb-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                                iLook Fashion · Panel Admin
                            </p>
                            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                                Selamat Datang di Dashboard
                            </h1>
                            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                                Pantau performa penjualan, stok produk, dan pesanan masuk — semuanya dalam satu tampilan terpadu.
                            </p>
                            <div className="mt-5 flex items-center gap-3">
                                <Button asChild>
                                    <Link href={route('admin.orders')}>
                                        <ReceiptText />
                                        Lihat Pesanan
                                    </Link>
                                </Button>
                                <Button variant="outline" onClick={() => window.location.reload()}>
                                    <RefreshCw />
                                    Refresh
                                </Button>
                            </div>
                        </div>

                        {/* Mini Stats */}
                        <div className="flex flex-wrap gap-4 md:flex-nowrap">
                            {[
                                { label: 'Pesanan Hari Ini', value: chartData?.[6]?.orders ?? 0, icon: Package },
                                { label: 'Pendapatan Hari Ini', value: formatCurrency(chartData?.[6]?.revenue ?? 0), icon: TrendingUp },
                            ].map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div key={item.label} className="min-w-[150px] rounded-lg border bg-muted/50 px-5 py-4">
                                        <div className="mb-2 flex items-center gap-2">
                                            <Icon className="h-4 w-4 text-muted-foreground" />
                                            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{item.label}</span>
                                        </div>
                                        <p className="text-xl font-bold">{item.value}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* ═══ STAT CARDS ═══ */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <Card key={card.title}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                                    <div className={cn('flex h-8 w-8 items-center justify-center rounded-md', card.iconClass)}>
                                        <Icon className="h-4 w-4" />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold tracking-tight">{card.value}</div>
                                    <p className="text-xs text-muted-foreground">{card.desc}</p>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* ═══ CHARTS ═══ */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    {/* Area Chart — Revenue */}
                    <Card className="lg:col-span-2">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0">
                            <div className="space-y-1.5">
                                <CardTitle>Performa Penjualan</CardTitle>
                                <CardDescription>Pendapatan 7 hari terakhir</CardDescription>
                            </div>
                            <Badge variant="success">
                                <TrendingUp />
                                Minggu Ini
                            </Badge>
                        </CardHeader>
                        <CardContent>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%"   stopColor="#10b981" stopOpacity={0.18} />
                                                <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                                        <XAxis
                                            dataKey="date"
                                            stroke="#d1d5db"
                                            tick={{ fill: '#9ca3af', fontSize: 11 }}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <YAxis
                                            stroke="#d1d5db"
                                            tick={{ fill: '#9ca3af', fontSize: 11 }}
                                            tickLine={false}
                                            axisLine={false}
                                            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                                        />
                                        <Tooltip
                                            content={<ChartTooltip formatter={(v) => formatCurrency(v)} />}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="revenue"
                                            stroke="#10b981"
                                            strokeWidth={2.5}
                                            fill="url(#revGrad)"
                                            dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }}
                                            activeDot={{ r: 5, fill: '#10b981' }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Bar Chart — Orders */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Volume Transaksi</CardTitle>
                            <CardDescription>Jumlah pesanan harian</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                                        <XAxis
                                            dataKey="date"
                                            stroke="#d1d5db"
                                            tick={{ fill: '#9ca3af', fontSize: 11 }}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <YAxis
                                            stroke="#d1d5db"
                                            tick={{ fill: '#9ca3af', fontSize: 11 }}
                                            tickLine={false}
                                            axisLine={false}
                                            allowDecimals={false}
                                        />
                                        <Tooltip content={<ChartTooltip formatter={(v) => `${v} pesanan`} />} />
                                        <Bar dataKey="orders" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={22} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Status summary pills */}
                            {statusCounts && Object.keys(statusCounts).length > 0 && (
                                <>
                                    <Separator className="my-4" />
                                    <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        Ringkasan Status
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {Object.entries(statusCounts).slice(0, 4).map(([status, count]) => (
                                            <Badge key={status} variant="outline" className="font-medium">
                                                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                                                {status} ({count})
                                            </Badge>
                                        ))}
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* ═══ BOTTOM GRID: Recent Orders + Low Stock ═══ */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

                    {/* Recent Orders Table */}
                    <Card className="overflow-hidden lg:col-span-2">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0">
                            <div className="space-y-1.5">
                                <CardTitle>Pesanan Terbaru</CardTitle>
                                <CardDescription>Transaksi masuk teranyar</CardDescription>
                            </div>
                            <Button asChild variant="ghost" size="sm">
                                <Link href={route('admin.orders')}>
                                    Lihat Semua
                                    <ArrowUpRight />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Invoice</TableHead>
                                        <TableHead>Pembeli</TableHead>
                                        <TableHead>Item</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {recentOrders.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                                                Belum ada pesanan masuk.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        recentOrders.map((order) => (
                                            <TableRow key={order.id}>
                                                <TableCell>
                                                    <Link
                                                        href={`${route('admin.orders')}?search=${order.order_number}`}
                                                        className="font-mono text-[13px] font-semibold text-foreground underline-offset-4 hover:underline"
                                                    >
                                                        {order.order_number}
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="font-medium">{order.buyer_name}</TableCell>
                                                <TableCell className="text-muted-foreground">{order.items_count} pcs</TableCell>
                                                <TableCell className="font-semibold">{formatCurrency(order.total_amount)}</TableCell>
                                                <TableCell>{getStatusBadge(order.status)}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    {/* Low Stock Alert */}
                    <Card className="flex flex-col">
                        <CardHeader>
                            <CardTitle>Alert Stok Kritis</CardTitle>
                            <CardDescription>Varian produk hampir habis</CardDescription>
                        </CardHeader>

                        <CardContent className="flex-1">
                            {lowStockVariants.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
                                        <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold">Semua Aman</p>
                                        <p className="mt-1 text-xs text-muted-foreground">Tidak ada varian dengan stok kritis.</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {lowStockVariants.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between gap-3 rounded-lg border bg-muted/40 p-3"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-[13px] font-semibold leading-tight">
                                                    {item.product_name}
                                                </p>
                                                <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{item.sku}</p>
                                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                    Varian: <span className="font-semibold text-foreground">{item.variant_name}</span>
                                                </p>
                                            </div>
                                            <div className="flex-shrink-0">
                                                <Badge variant={item.stock === 0 ? 'danger' : 'warning'}>
                                                    {item.stock} Pcs
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>

                        <CardFooter>
                            <Button asChild variant="outline" size="sm" className="w-full">
                                <Link href={route('admin.stocks')}>
                                    Kelola Inventori Stok
                                    <ArrowUpRight />
                                </Link>
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
