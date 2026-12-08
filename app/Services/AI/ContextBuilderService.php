<?php

namespace App\Services\AI;

use App\Models\User;
use App\Services\Finance\FinanceAnalyticsService;
use Carbon\Carbon;

class ContextBuilderService
{
    public function __construct(private FinanceAnalyticsService $financeService)
    {
    }

    public function build(User $user): array
    {
        $profile = $user->profile;
        $finance = $this->financeService->getSummary($user);
        $today = Carbon::today()->toDateString();

        $goals = $user->goals()
            ->with('steps:id,goal_id,title,is_completed')
            ->whereIn('status', ['not_started', 'in_progress'])
            ->get()
            ->map(fn ($g) => [
                'id' => $g->id,
                'title' => $g->title,
                'category' => $g->category,
                'priority' => $g->priority,
                'progress' => $g->progress,
                'due_date' => optional($g->due_date)->format('Y-m-d'),
                'steps_remaining' => $g->steps->where('is_completed', false)->pluck('title')->values(),
            ]);

        $tasks = $user->tasks()
            ->whereDate('scheduled_date', '>=', Carbon::today()->subDays(3)->toDateString())
            ->whereDate('scheduled_date', '<=', Carbon::today()->addDays(7)->toDateString())
            ->get()
            ->map(fn ($t) => [
                'id' => $t->id,
                'title' => $t->title,
                'type' => $t->type,
                'priority' => $t->priority,
                'scheduled_date' => optional($t->scheduled_date)->format('Y-m-d'),
                'status' => $t->status,
            ]);

        $skills = $user->userSkills()
            ->with('skill:id,name,category')
            ->get()
            ->map(fn ($us) => [
                'name' => $us->skill?->name,
                'category' => $us->skill?->category,
                'current_level' => $us->current_level,
                'target_level' => $us->target_level,
            ]);

        $recentJournals = $user->journals()
            ->orderByDesc('entry_date')
            ->limit(7)
            ->get()
            ->map(fn ($j) => [
                'date' => optional($j->entry_date)->format('Y-m-d'),
                'time_spent_minutes' => $j->time_spent_minutes,
                'activities_done' => $j->activities_done,
                'learned' => $j->learned,
                'difficulties' => $j->difficulties,
            ]);

        $opportunities = $user->opportunities()
            ->whereIn('status', ['to_review', 'interesting'])
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn ($o) => [
                'id' => $o->id,
                'title' => $o->title,
                'organization' => $o->organization,
                'category' => $o->category,
                'scope' => $o->scope,
                'location_label' => $o->location_label,
                'deadline' => optional($o->deadline)->format('Y-m-d'),
                'ai_match_score' => $o->ai_match_score,
            ]);

        $projects = $user->projects()
            ->with('skills:id,name')
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn ($p) => [
                'title' => $p->title,
                'status' => $p->status,
                'skills' => $p->skills->pluck('name')->values(),
            ]);

        return [
            'user_name' => $user->name,
            'today' => $today,
            'currency' => $profile?->currency ?? 'FCFA',
            'profession_goal' => $profile?->profession_goal,
            'study_level' => $profile?->study_level,
            'location' => $profile?->location,
            'daily_availability_hours' => $profile?->daily_availability_hours ?? 4,
            'finance' => [
                'balance' => $finance['balance'],
                'monthly_income' => $finance['monthly_income'],
                'monthly_expense' => $finance['monthly_expense'],
                'total_savings' => $finance['total_savings'],
                'total_debts' => $finance['total_debts'],
                'exceeded_budgets' => collect($finance['budgets'])->where('is_exceeded', true)->values(),
                'top_expenses' => collect($finance['expenses_by_category'])->take(5)->values(),
            ],
            'active_goals' => $goals,
            'tasks_window' => $tasks,
            'skills' => $skills,
            'projects' => $projects,
            'open_opportunities' => $opportunities,
            'recent_journals' => $recentJournals,
            'personal_memories' => $user->memories()->latest()->limit(30)->get(['category', 'fact'])->toArray(),
        ];
    }
}
