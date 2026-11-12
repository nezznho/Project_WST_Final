<?php

use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Services\SettingsService;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

/*
|--------------------------------------------------------------------------
| Session auth endpoints for the SPA
|--------------------------------------------------------------------------
| These run through the "web" middleware group (session + CSRF), which is
| what Sanctum SPA authentication needs. The SPA must first call
| GET /sanctum/csrf-cookie.
*/

Route::get('/', fn () => response()->json([
    'app' => config('app.name'),
    'api' => url('/api/v1'),
]));

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:login')
    ->name('login');

Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

// Public: the MHO logo uploaded in System Settings (sidebar, login page, reports)
Route::get('/branding/logo', function (SettingsService $settings) {
    $path = $settings->get('general.logo_path');
    abort_unless($path && Storage::disk('public')->exists($path), 404);

    return Storage::disk('public')->response($path, null, ['Cache-Control' => 'public, max-age=86400']);
})->name('branding.logo');

// Public: office name + whether a logo exists (used by the login page)
Route::get('/branding', fn (SettingsService $settings) => response()->json(['data' => [
    'mho_name' => $settings->get('general.mho_name', 'Municipal Health Office of Bongabong'),
    'logo_url' => $settings->get('general.logo_path') ? url('/branding/logo').'?v='.md5((string) $settings->get('general.logo_path')) : null,
    'maintenance_mode' => (bool) $settings->get('maintenance.maintenance_mode', false),
]]))->name('branding');
