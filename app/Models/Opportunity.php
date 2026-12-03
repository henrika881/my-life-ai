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
        'description',
        'eligibility',
        'deadline',
        'source_url',
        'status',
        'ai_match_score',
        'ai_analysis',
    ];

    protected $casts = [
        'deadline' => 'date:Y-m-d',
        'ai_match_score' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
