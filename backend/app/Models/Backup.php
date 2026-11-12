<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Backup extends Model
{
    use SoftDeletes;

    protected $fillable = ['file_name', 'disk', 'size_bytes', 'type', 'status', 'error', 'created_by', 'completed_at'];

    protected function casts(): array
    {
        return ['completed_at' => 'datetime', 'size_bytes' => 'integer'];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }
}
