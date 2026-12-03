<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Journal extends Model
{
    protected $fillable = [
        'user_id',
        'entry_date',
        'activities_done',
        'time_spent_minutes',
        'learned',
        'difficulties',
        'projects_worked',
        'skills_developed',
        'results',
        'improvements',
        'ai_summary',
    ];

    protected $casts = [
        'entry_date' => 'date:Y-m-d',
        'time_spent_minutes' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
