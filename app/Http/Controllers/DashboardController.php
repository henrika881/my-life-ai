<?php

namespace App\Http\Controllers;

use App\Services\Finance\FinanceAnalyticsService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(private FinanceAnalyticsService $financeService)
    {
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $today = Carbon::today()->toDateString();

        $financeSummary = $this->financeService->getSummary($user);

        $todayTasks = $user->tasks()
            ->with('goal:id,title')
            ->whereDate('scheduled_date', $today)
            ->orderByRaw("CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END")
            ->orderBy('start_time')
            ->get();

        $upcomingAppointments = $user->tasks()
            ->where('type', 'appointment')
            ->whereDate('scheduled_date', '>=', $today)
            ->where('status', '!=', 'done')
            ->orderBy('scheduled_date')
            ->orderBy('start_time')
            ->limit(5)
            ->get();

        $activeGoals = $user->goals()
            ->withCount(['steps', 'steps as completed_steps_count' => fn ($q) => $q->where('is_completed', true)])
            ->whereIn('status', ['not_started', 'in_progress'])
            ->orderByRaw("CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END")
            ->limit(4)
            ->get();

        $recentSkills = $user->userSkills()
            ->with('skill')
            ->latest('updated_at')
            ->limit(5)
            ->get();

        $todayJournal = $user->journals()->whereDate('entry_date', $today)->first();

        $recentNotifications = $user->appNotifications()
            ->whereNull('read_at')
            ->latest()
            ->limit(5)
            ->get();

        // Conseil du jour basé uniquement sur les données réelles (sans inventer)
        $aiDailyAdvice = $this->buildRealDataAdvice($financeSummary, $todayTasks, $activeGoals, $todayJournal);

        return Inertia::render('Dashboard', [
            'today' => Carbon::now()->locale('fr')->isoFormat('dddd D MMMM YYYY'),
            'financeSummary' => $financeSummary,
            'todayTasks' => $todayTasks,
            'upcomingAppointments' => $upcomingAppointments,
            'activeGoals' => $activeGoals,
            'recentSkills' => $recentSkills,
            'todayJournal' => $todayJournal,
            'recentNotifications' => $recentNotifications,
            'aiDailyAdvice' => $aiDailyAdvice,
        ]);
    }

    private function buildRealDataAdvice(array $finance, $todayTasks, $activeGoals, $todayJournal): array
    {
        $tips = [];

        $exceededBudgets = collect($finance['budgets'])->where('is_exceeded', true);
        if ($exceededBudgets->isNotEmpty()) {
            $first = $exceededBudgets->first();
            $tips[] = "Attention budget : la catégorie « {$first['category_name']} » dépasse sa limite mensuelle.";
        }

        $pendingToday = $todayTasks->where('status', '!=', 'done')->count();
        if ($pendingToday > 0) {
            $tips[] = "Vous avez {$pendingToday} tâche(s) prévue(s) aujourd'hui. Commencez par celles de priorité haute.";
        } else {
            $tips[] = "Aucune tâche en attente pour aujourd'hui. Profitez-en pour avancer sur un objectif ou planifier demain.";
        }

        if ($activeGoals->isNotEmpty()) {
            $topGoal = $activeGoals->first();
            $tips[] = "Objectif prioritaire : « {$topGoal->title} » ({$topGoal->progress}% complété).";
        }

        if (! $todayJournal) {
            $tips[] = "Pensez à remplir votre journal du jour ce soir pour garder un suivi précis de vos progrès.";
        }

        return $tips;
    }
}
