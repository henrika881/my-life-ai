<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Skill extends Model
{
    protected $fillable = ['name', 'category'];

    public function userSkills()
    {
        return $this->hasMany(UserSkill::class);
    }

    public function projects()
    {
        return $this->belongsToMany(Project::class, 'project_skill');
    }
}
