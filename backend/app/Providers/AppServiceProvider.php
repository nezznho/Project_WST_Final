<?php

namespace App\Providers;

use App\Services\SettingsService;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Catch N+1 query problems during development.
        Model::preventLazyLoading(! $this->app->isProduction());

        // Idle session timeout comes from System Settings > Security
        if (! $this->app->runningInConsole()) {
            $minutes = (int) app(SettingsService::class)->get('security.session_timeout_minutes', 0);
            if ($minutes > 0) {
                config(['session.lifetime' => $minutes]);
            }
        }

        // Login throttle: 5 attempts per minute per login+IP, 20 per minute per IP.
        // (Account lockout after N failures is handled separately in AuthService.)
        RateLimiter::for('login', function (Request $request) {
            $login = strtolower((string) $request->input('login'));

            return [
                Limit::perMinute(5)->by($login.'|'.$request->ip())->response(fn () => response()->json([
                    'message' => 'Too many login attempts. Please wait a minute and try again.',
                ], 429)),
                Limit::perMinute(20)->by($request->ip()),
            ];
        });
    }
}
