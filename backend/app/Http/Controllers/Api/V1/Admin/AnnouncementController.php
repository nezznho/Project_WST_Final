<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Support\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

/** Announcements for staff and/or citizens (create/update/delete are audit-logged by the model). */
class AnnouncementController extends Controller
{
    /** GET /admin/announcements?audience=&state=draft|scheduled|live|expired */
    public function index(Request $request): JsonResponse
    {
        $page = ListQuery::for(Announcement::query()->with('author:id,first_name,middle_name,last_name,suffix'), $request)
            ->search(['title', 'body'])
            ->filter('audience')
            ->filter('priority')
            ->when('state', fn ($q, $state) => match ($state) {
                'draft' => $q->where('is_published', false),
                'scheduled' => $q->where('is_published', true)->where('publish_at', '>', now()),
                'expired' => $q->where('is_published', true)->where('expires_at', '<', now()),
                'live' => $q->where('is_published', true)
                    ->where(fn ($w) => $w->whereNull('publish_at')->orWhere('publish_at', '<=', now()))
                    ->where(fn ($w) => $w->whereNull('expires_at')->orWhere('expires_at', '>=', now())),
                default => $q,
            })
            ->sort(['created_at' => 'created_at', 'publish_at' => 'publish_at', 'title' => 'title'], 'created_at')
            ->paginate();

        $page->getCollection()->transform(fn (Announcement $a) => $this->present($a));

        return response()->json($page);
    }

    public function show(Announcement $announcement): JsonResponse
    {
        return response()->json(['data' => $this->present($announcement->load('author'))]);
    }

    public function store(Request $request): JsonResponse
    {
        $announcement = Announcement::create([...$this->validated($request), 'created_by' => $request->user()->id]);

        return response()->json(['data' => $this->present($announcement->load('author'))], 201);
    }

    public function update(Request $request, Announcement $announcement): JsonResponse
    {
        $announcement->update($this->validated($request));

        return response()->json(['data' => $this->present($announcement->load('author'))]);
    }

    public function destroy(Announcement $announcement): Response
    {
        $announcement->delete(); // soft delete

        return response()->noContent();
    }

    /** PATCH /admin/announcements/{id}/publish  { is_published } */
    public function publish(Request $request, Announcement $announcement): JsonResponse
    {
        $announcement->update($request->validate(['is_published' => ['required', 'boolean']]));

        return response()->json(['data' => $this->present($announcement->load('author'))]);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:5000'],
            'audience' => ['required', Rule::in(['all', 'staff', 'citizens'])],
            'priority' => ['required', Rule::in(['low', 'normal', 'high'])],
            'publish_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after:publish_at'],
            'is_published' => ['sometimes', 'boolean'],
        ]);
    }

    private function present(Announcement $a): array
    {
        return [
            'id' => $a->id,
            'title' => $a->title,
            'body' => $a->body,
            'audience' => $a->audience,
            'priority' => $a->priority,
            'publish_at' => $a->publish_at?->toIso8601String(),
            'expires_at' => $a->expires_at?->toIso8601String(),
            'is_published' => $a->is_published,
            'state' => $a->state(),
            'author' => $a->author?->full_name,
            'created_at' => $a->created_at?->toIso8601String(),
            'updated_at' => $a->updated_at?->toIso8601String(),
        ];
    }
}
