<?php

namespace App\Jobs;

use App\Models\Backup;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Creates a database backup with spatie/laravel-backup and records the result
 * in the `backups` table. Runs on the queue (php artisan queue:work).
 */
class RunBackup implements ShouldQueue
{
    use Queueable;

    public int $timeout = 900;
    public int $tries = 1;

    public function __construct(public readonly int $backupId) {}

    public function handle(): void
    {
        $backup = Backup::findOrFail($this->backupId);
        $disk = config('backup.backup.destination.disks')[0] ?? 'local';
        $folder = config('backup.backup.name');
        $before = collect(Storage::disk($disk)->files($folder));

        try {
            $exitCode = Artisan::call('backup:run', ['--only-db' => true, '--disable-notifications' => true]);
            $newFile = collect(Storage::disk($disk)->files($folder))->diff($before)->sort()->last();

            if ($exitCode !== 0 || ! $newFile) {
                throw new \RuntimeException(trim(Artisan::output()) ?: 'Backup command did not produce a file.');
            }

            $backup->update([
                'status' => 'success',
                'disk' => $disk,
                'file_name' => $newFile,
                'size_bytes' => Storage::disk($disk)->size($newFile),
                'completed_at' => now(),
            ]);
        } catch (Throwable $e) {
            $backup->update(['status' => 'failed', 'error' => mb_substr($e->getMessage(), 0, 2000), 'completed_at' => now()]);
            report($e);
        }
    }
}
