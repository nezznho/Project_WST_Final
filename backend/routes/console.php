<?php

use App\Jobs\RunBackup;
use App\Models\Backup;
use Illuminate\Support\Facades\Schedule;

/*
|--------------------------------------------------------------------------
| Scheduler  (run `php artisan schedule:work` locally, or a cron / Task
| Scheduler entry for `php artisan schedule:run` every minute in production)
|--------------------------------------------------------------------------
*/

// Daily database backup at 1:00 AM, recorded in the backups table
Schedule::call(function () {
    $backup = Backup::create(['type' => 'scheduled', 'status' => 'running', 'disk' => config('backup.backup.destination.disks')[0] ?? 'local']);
    RunBackup::dispatch($backup->id);
})->dailyAt('01:00')->name('healthup-daily-backup')->withoutOverlapping();

// Remove old backup files according to config/backup.php "cleanup" rules
Schedule::command('backup:clean --disable-notifications')->dailyAt('01:30');
