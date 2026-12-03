<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Profile extends Model
{
    protected $fillable = [
        'user_id',
        'currency',
        'dark_mode',
        'profession_goal',
        'study_level',
        'location',
        'daily_availability_hours',
        'bio',
    ];

    protected $casts = [
        'dark_mode' => 'boolean',
        'daily_availability_hours' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
