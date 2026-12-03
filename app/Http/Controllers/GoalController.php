<?php

namespace App\Http\Controllers;

use App\Models\Goal;
use App\Models\GoalStep;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GoalController extends Controller
{
    public function index(Request $request): Response
    {
        $goals = $request->user()->goals()
            ->with('steps')
            ->latest()
            ->get();

        return Inertia::render('Goals/Index', [
            'goals' => $goals,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category' => ['required', 'in:professional,academic,financial,personal,technical'],
            'horizon' => ['required', 'in:short,medium,long'],
            'priority' => ['required', 'in:low,medium,high'],
            'start_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'steps' => ['nullable', 'array'],
            'steps.*' => ['string', 'max:255'],
        ]);

        $goal = $request->user()->goals()->create([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'category' => $validated['category'],
            'horizon' => $validated['horizon'],
            'priority' => $validated['priority'],
            'start_date' => $validated['start_date'] ?? now()->toDateString(),
            'due_date' => $validated['due_date'] ?? null,
            'status' => 'in_progress',
            'progress' => 0,
        ]);

        if (! empty($validated['steps'])) {
            foreach (array_values($validated['steps']) as $index => $stepTitle) {
                if (trim($stepTitle) !== '') {
                    $goal->steps()->create([
                        'title' => trim($stepTitle),
                        'order_index' => $index + 1,
                    ]);
                }
            }
        }

        return back()->with('success', 'Objectif créé avec succès.');
    }

    public function update(Request $request, Goal $goal): RedirectResponse
    {
        abort_unless($goal->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category' => ['required', 'in:professional,academic,financial,personal,technical'],
            'horizon' => ['required', 'in:short,medium,long'],
            'priority' => ['required', 'in:low,medium,high'],
            'due_date' => ['nullable', 'date'],
            'status' => ['required', 'in:not_started,in_progress,completed,paused'],
        ]);

        $goal->update($validated);

        return back()->with('success', 'Objectif mis à jour.');
    }

    public function destroy(Request $request, Goal $goal): RedirectResponse
    {
        abort_unless($goal->user_id === $request->user()->id, 403);
        $goal->delete();

        return back()->with('success', 'Objectif archivé.');
    }

    public function storeStep(Request $request, Goal $goal): RedirectResponse
    {
        abort_unless($goal->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'due_date' => ['nullable', 'date'],
        ]);

        $nextOrder = ($goal->steps()->max('order_index') ?? 0) + 1;
        $goal->steps()->create([
            'title' => $validated['title'],
            'due_date' => $validated['due_date'] ?? null,
            'order_index' => $nextOrder,
        ]);

        $goal->recalculateProgress();

        return back()->with('success', 'Étape ajoutée.');
    }

    public function toggleStep(Request $request, GoalStep $step): RedirectResponse
    {
        $goal = $step->goal;
        abort_unless($goal && $goal->user_id === $request->user()->id, 403);

        $step->update(['is_completed' => ! $step->is_completed]);
        $goal->recalculateProgress();

        return back()->with('success', 'Progression mise à jour.');
    }

    public function destroyStep(Request $request, GoalStep $step): RedirectResponse
    {
        $goal = $step->goal;
        abort_unless($goal && $goal->user_id === $request->user()->id, 403);

        $step->delete();
        $goal->recalculateProgress();

        return back()->with('success', 'Étape supprimée.');
    }
}
