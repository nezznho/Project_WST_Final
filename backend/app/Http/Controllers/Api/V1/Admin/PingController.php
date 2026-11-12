<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

/**
 * Tiny endpoint that proves the admin route group (auth + role guard) works.
 * Used by the feature tests and handy when checking CORS/Sanctum setup.
 */
class PingController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json(['message' => 'pong', 'time' => now()->toIso8601String()]);
    }
}
