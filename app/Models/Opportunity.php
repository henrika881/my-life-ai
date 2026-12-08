<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Opportunity extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'organization',
        'category',
        'scope',
        'location_label',
        'description',
        'eligibility',
        'deadline',
        'source_url',
        'contact_email',
        'status',
        'ai_match_score',
        'ai_analysis',
        'generated_cover_letter',
        'applied_at',
    ];

    protected $casts = [
        'deadline' => 'date:Y-m-d',
        'ai_match_score' => 'integer',
        'applied_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
