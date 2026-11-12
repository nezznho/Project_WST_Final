<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\RunBackup;
use App\Models\Backup;
use App\Services\AuditLogger;
use App\Support\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Backup and Recovery.
 *  - Creating, downloading and deleting a backup require the admin's password.
 *  - Downloads go through a signed URL that expires after 5 minutes.
 *  - RESTORE is intentionally not available here; see README "Restoring a backup".
 */
class BackupController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    /** GET /admin/backups */
    public function index(Request $request): JsonResponse
    {
        $page = ListQuery::for(Backup::query()->with('creator:id,first_name,middle_name,last_name,suffix'), $request)
            ->filter('status')
            ->filter('type')
            ->sort(['created_at' => 'created_at', 'size_bytes' => 'size_bytes'], 'created_at')
            ->paginate();

        $page->getCollection()->transform(fn (Backup $b) => $this->present($b));

        return response()->json($page);
    }

    /** POST /admin/backups  { password } */
    public function store(Request $request): JsonResponse
    {
        $this->confirmPassword($request);
        abort_if(Backup::where('status', 'running')->where('created_at', '>', now()->subMinutes(15))->exists(), 422, 'A backup is already running.');

        $backup = Backup::create(['type' => 'manual', 'status' => 'running', 'created_by' => $request->user()->id, 'disk' => config('backup.backup.destination.disks')[0] ?? 'local']);
        RunBackup::dispatch($backup->id);

        $this->audit->log('backup_created', 'backups', $backup, description: 'Started a manual database backup');

        return response()->json(['data' => $this->present($backup->load('creator')), 'message' => 'Backup started. It runs in the background queue.'], 202);
    }

    /** POST /admin/backups/{id}/download-link  { password }  -> temporary signed URL */
    public function downloadLink(Request $request, Backup $backup): JsonResponse
    {
        $this->confirmPassword($request);
        abort_unless($backup->status === 'success' && $backup->file_name, 422, 'This backup has no file to download.');

        $url = URL::temporarySignedRoute('admin.backups.download', now()->addMinutes(5), ['backup' => $backup->id]);

        return response()->json(['data' => ['url' => $url, 'expires_in_seconds' => 300]]);
    }

    /** GET /admin/backups/{id}/download?signature=...  (signed, temporary) */
    public function download(Backup $backup): StreamedResponse
    {
        abort_unless($backup->file_name && Storage::disk($backup->disk)->exists($backup->file_name), 404, 'Backup file not found.');
        $this->audit->log('backup_downloaded', 'backups', $backup, description: 'Downloaded backup '.basename($backup->file_name));

        return Storage::disk($backup->disk)->download($backup->file_name, basename($backup->file_name));
    }

    /** DELETE /admin/backups/{id}  { password } */
    public function destroy(Request $request, Backup $backup): Response
    {
        $this->confirmPassword($request);

        if ($backup->file_name && Storage::disk($backup->disk)->exists($backup->file_name)) {
            Storage::disk($backup->disk)->delete($backup->file_name);
        }
        $this->audit->log('backup_deleted', 'backups', $backup, ['file_name' => $backup->file_name], [], 'Deleted backup '.basename((string) $backup->file_name));
        $backup->delete();

        return response()->noContent();
    }

    private function confirmPassword(Request $request): void
    {
        $request->validate(['password' => ['required', 'string', 'current_password:web']], [
            'password.current_password' => 'The password is incorrect.',
        ]);
    }

    private function present(Backup $b): array
    {
        return [
            'id' => $b->id,
            'file_name' => $b->file_name ? basename($b->file_name) : null,
            'disk' => $b->disk,
            'size_bytes' => $b->size_bytes,
            'type' => $b->type,
            'status' => $b->status,
            'error' => $b->error,
            'created_by' => $b->creator?->full_name ?? ($b->type === 'scheduled' ? 'Scheduler' : null),
            'created_at' => $b->created_at?->toIso8601String(),
            'completed_at' => $b->completed_at?->toIso8601String(),
        ];
    }
}
