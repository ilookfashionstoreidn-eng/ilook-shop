<?php

namespace App\Providers;

use App\Models\ProductVariant;
use App\Observers\ProductVariantObserver;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // No global chunk prefetch: it downloaded every page bundle (incl.
        // admin charts and the Leaflet map) on each storefront visit, which
        // hurts low-end phones and metered connections.

        // Auto-deactivate a product once every variant's stock hits 0 —
        // applies regardless of which code path changed the stock (Ginee
        // sync, admin product edit, /admin/stocks adjustment, order
        // placement decrement).
        ProductVariant::observe(ProductVariantObserver::class);
    }
}
