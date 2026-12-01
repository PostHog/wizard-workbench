<?php

namespace App\Providers;

use App\Models\Subscription;
use App\Support\Branding;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;
use Laravel\Cashier\Cashier;

class AppServiceProvider extends ServiceProvider
{
    private static bool $warnedMissingPostHogKey = false;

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

        Cashier::useSubscriptionModel(Subscription::class);

        config([
            'app.name' => Branding::name(),
            'mail.from.address' => Branding::supportEmail() ?? config('mail.from.address'),
            'mail.from.name' => Branding::name(),
        ]);

        View::share('brand', Branding::all());

        $apiKey = trim((string) config('posthog.api_key', ''));
        if ($apiKey === '' && ! $this->app->isProduction() && ! self::$warnedMissingPostHogKey) {
            self::$warnedMissingPostHogKey = true;
            Log::warning(
                'POSTHOG_API_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_API_KEY is configured'
            );
        }
    }
}
