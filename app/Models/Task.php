<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'goal_id',
        'title',
        'description',
        'type',
        'priority',
        'scheduled_date',
        'start_time',
        'end_time',
        'status',
        'reminder_at',
    ];

    protected $casts = [
        'scheduled_date' => 'date:Y-m-d',
        'reminder_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function goal()
    {
        return $this->belongsTo(Goal::class);
    }
}
