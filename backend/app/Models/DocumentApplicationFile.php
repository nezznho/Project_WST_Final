<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Metadata of an uploaded requirement file. Admin endpoints never serve the file contents. */
class DocumentApplicationFile extends Model
{
    public $timestamps = false;

    protected $fillable = ['document_application_id', 'requirement_id', 'file_path', 'original_name', 'uploaded_at'];

    protected $hidden = ['file_path'];

    protected function casts(): array
    {
        return ['uploaded_at' => 'datetime'];
    }

    public function requirement(): BelongsTo
    {
        return $this->belongsTo(ServiceRequirement::class, 'requirement_id');
    }
}
