<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Skill;
use App\Models\UserSkill;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SkillController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $userSkills = $user->userSkills()
            ->with('skill')
            ->orderByDesc('updated_at')
            ->get();

        $projects = $user->projects()
            ->with('skills')
            ->latest()
            ->get();

        $skillsGap = $userSkills
            ->filter(fn ($us) => $us->current_level < $us->target_level)
            ->map(fn ($us) => [
                'name' => $us->skill->name,
                'gap' => $us->target_level - $us->current_level,
                'current' => $us->current_level,
                'target' => $us->target_level,
            ])
            ->values();

        return Inertia::render('Skills/Index', [
            'userSkills' => $userSkills,
            'projects' => $projects,
            'skillsGap' => $skillsGap,
        ]);
    }

    public function storeSkill(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'category' => ['required', 'in:technical,personal'],
            'current_level' => ['required', 'integer', 'min:1', 'max:5'],
            'target_level' => ['required', 'integer', 'min:1', 'max:5'],
            'acquired_at' => ['nullable', 'date'],
            'proof_notes' => ['nullable', 'string'],
        ]);

        $skill = Skill::firstOrCreate(
            ['name' => trim($validated['name']), 'category' => $validated['category']]
        );

        UserSkill::updateOrCreate(
            ['user_id' => $request->user()->id, 'skill_id' => $skill->id],
            [
                'current_level' => $validated['current_level'],
                'target_level' => max($validated['current_level'], $validated['target_level']),
                'acquired_at' => $validated['acquired_at'] ?? now()->toDateString(),
                'proof_notes' => $validated['proof_notes'] ?? null,
            ]
        );

        return back()->with('success', 'Compétence enregistrée.');
    }

    public function destroySkill(Request $request, UserSkill $userSkill): RedirectResponse
    {
        abort_unless($userSkill->user_id === $request->user()->id, 403);
        $userSkill->delete();

        return back()->with('success', 'Compétence retirée.');
    }

    public function storeProject(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['required', 'in:idea,in_progress,completed,paused'],
            'github_url' => ['nullable', 'url', 'max:255'],
            'demo_url' => ['nullable', 'url', 'max:255'],
            'skill_ids' => ['nullable', 'array'],
            'skill_ids.*' => ['exists:skills,id'],
        ]);

        $project = $request->user()->projects()->create([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'status' => $validated['status'],
            'github_url' => $validated['github_url'] ?? null,
            'demo_url' => $validated['demo_url'] ?? null,
        ]);

        if (! empty($validated['skill_ids'])) {
            $project->skills()->sync($validated['skill_ids']);
        }

        return back()->with('success', 'Projet enregistré.');
    }

    public function destroyProject(Request $request, Project $project): RedirectResponse
    {
        abort_unless($project->user_id === $request->user()->id, 403);
        $project->delete();

        return back()->with('success', 'Projet supprimé.');
    }
}
