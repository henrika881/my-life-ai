<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Goal extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'title',
        'description',
        'category',
        'horizon',
        'priority',
        'start_date',
        'due_date',
        'progress',
        'status',
    ];

    protected $casts = [
        'start_date' => 'date:Y-m-d',
        'due_date' => 'date:Y-m-d',
        'progress' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function steps()
    {
        return $this->hasMany(GoalStep::class)->orderBy('order_index');
    }

    public function tasks()
    {
        return $this->hasMany(Task::class);
    }

    public function recalculateProgress(): void
    {
        $total = $this->steps()->count();
        if ($total === 0) {
            return;
        }
        $completed = $this->steps()->where('is_completed', true)->count();
        $progress = (int) round(($completed / $total) * 100);
        $this->update([
            'progress' => $progress,
            'status' => $progress === 100 ? 'completed' : ($completed > 0 ? 'in_progress' : $this->status),
        ]);
    }
}
