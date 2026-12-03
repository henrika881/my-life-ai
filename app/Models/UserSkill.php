<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserSkill extends Model
{
    protected $fillable = ['user_id', 'skill_id', 'current_level', 'target_level', 'acquired_at', 'proof_notes'];

    protected $casts = [
        'current_level' => 'integer',
        'target_level' => 'integer',
        'acquired_at' => 'date:Y-m-d',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function skill()
    {
        return $this->belongsTo(Skill::class);
    }
}
