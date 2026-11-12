<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AuditLogResource;
use App\Services\Admin\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class DashboardController extends Controller
{
    public function __construct(private readonly DashboardService $dashboard) {}

    /** GET /admin/dashboard/summary */
    public function summary(): JsonResponse
    {
        return response()->json(['data' => $this->dashboard->summary()]);
    }

    /** GET /admin/dashboard/charts */
    public function charts(): JsonResponse
    {
        return response()->json(['data' => $this->dashboard->charts()]);
    }

    /** GET /admin/dashboard/recent-activity */
    public function recentActivity(): AnonymousResourceCollection
    {
        return AuditLogResource::collection($this->dashboard->recentActivity());
    }
}
