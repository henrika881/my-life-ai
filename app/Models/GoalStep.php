<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GoalStep extends Model
{
    protected $fillable = ['goal_id', 'title', 'description', 'is_completed', 'order_index', 'due_date'];

    protected $casts = [
        'is_completed' => 'boolean',
        'order_index' => 'integer',
        'due_date' => 'date:Y-m-d',
    ];

    public function goal()
    {
        return $this->belongsTo(Goal::class);
    }
}
