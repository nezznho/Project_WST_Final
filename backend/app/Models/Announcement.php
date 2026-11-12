<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Announcement extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected string $auditModule = 'announcements';

    protected $fillable = ['title', 'body', 'audience', 'priority', 'publish_at', 'expires_at', 'is_published', 'created_by'];

    protected function casts(): array
    {
        return ['publish_at' => 'datetime', 'expires_at' => 'datetime', 'is_published' => 'boolean'];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }

    /** draft | scheduled | live | expired */
    public function state(): string
    {
        if (! $this->is_published) {
            return 'draft';
        }
        if ($this->expires_at && $this->expires_at->isPast()) {
            return 'expired';
        }
        if ($this->publish_at && $this->publish_at->isFuture()) {
            return 'scheduled';
        }

        return 'live';
    }
}
