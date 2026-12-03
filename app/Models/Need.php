<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Need extends Model
{
    protected $fillable = ['user_id', 'title', 'estimated_amount', 'priority', 'status', 'target_date', 'notes'];

    protected $casts = [
        'estimated_amount' => 'decimal:2',
        'target_date' => 'date:Y-m-d',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
