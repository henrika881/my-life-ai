<?php

namespace App\Http\Controllers;

use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PlanningController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $date = $request->query('date', Carbon::today()->toDateString());

        $tasks = $user->tasks()
            ->with('goal:id,title')
            ->orderBy('scheduled_date')
            ->orderBy('start_time')
            ->get();

        $goals = $user->goals()
            ->whereIn('status', ['not_started', 'in_progress'])
            ->select('id', 'title', 'priority', 'due_date')
            ->get();

        return Inertia::render('Planning/Index', [
            'tasks' => $tasks,
            'goals' => $goals,
            'selectedDate' => $date,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'goal_id' => ['nullable', 'exists:goals,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'type' => ['required', 'in:task,appointment,learning'],
            'priority' => ['required', 'in:low,medium,high'],
            'scheduled_date' => ['required', 'date'],
            'start_time' => ['nullable', 'date_format:H:i'],
            'end_time' => ['nullable', 'date_format:H:i'],
            'reminder_at' => ['nullable', 'date'],
        ]);

        if (! empty($validated['goal_id'])) {
            abort_unless(
                $request->user()->goals()->where('id', $validated['goal_id'])->exists(),
                403
            );
        }

        $request->user()->tasks()->create($validated);

        return back()->with('success', 'Activité planifiée.');
    }

    public function updateStatus(Request $request, Task $task): RedirectResponse
    {
        abort_unless($task->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'status' => ['required', 'in:todo,in_progress,done,postponed'],
            'scheduled_date' => ['nullable', 'date'],
        ]);

        $data = ['status' => $validated['status']];
        if (! empty($validated['scheduled_date'])) {
            $data['scheduled_date'] = $validated['scheduled_date'];
        } elseif ($validated['status'] === 'postponed') {
            $data['scheduled_date'] = Carbon::parse($task->scheduled_date)->addDay()->toDateString();
        }

        $task->update($data);

        return back()->with('success', 'Statut de la tâche mis à jour.');
    }

    public function destroy(Request $request, Task $task): RedirectResponse
    {
        abort_unless($task->user_id === $request->user()->id, 403);
        $task->delete();

        return back()->with('success', 'Tâche supprimée.');
    }
}
