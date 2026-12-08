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

        $matchingOpportunities = $user->opportunities()
            ->whereIn('status', ['to_review', 'interesting'])
            ->where('ai_match_score', '>=', 55)
            ->orderByDesc('ai_match_score')
            ->limit(3)
            ->get();

        // Conseil du jour basé uniquement sur les données réelles (sans inventer)
        $aiDailyAdvice = $this->buildRealDataAdvice($financeSummary, $todayTasks, $activeGoals, $todayJournal, $matchingOpportunities);

        // Tendance d'activité sur les 7 derniers jours (heures journal + tâches terminées)
        $habitTrend = collect(range(6, 0))->map(function ($daysAgo) use ($user) {
            $d = Carbon::today()->subDays($daysAgo);
            $dateStr = $d->toDateString();
            $minutes = (int) $user->journals()->whereDate('entry_date', $dateStr)->value('time_spent_minutes');
            $doneCount = $user->tasks()->whereDate('scheduled_date', $dateStr)->where('status', 'done')->count();

            return [
                'day' => $d->locale('fr')->isoFormat('ddd'),
                'hours' => round($minutes / 60, 1),
                'tasks_done' => $doneCount,
            ];
        })->values();

        // Série de jours consécutifs de journal (streak)
        $journalStreak = 0;
        for ($i = 0; $i < 30; $i++) {
            $checkDate = Carbon::today()->subDays($i)->toDateString();
            if ($user->journals()->whereDate('entry_date', $checkDate)->exists()) {
                $journalStreak++;
            } else {
                break;
            }
        }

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
            'habitTrend' => $habitTrend,
            'journalStreak' => $journalStreak,
        ]);
    }

    private function buildRealDataAdvice(array $finance, $todayTasks, $activeGoals, $todayJournal, $matchingOpportunities = null): array
    {
        $tips = [];

        if ($matchingOpportunities && $matchingOpportunities->isNotEmpty()) {
            $bestOpp = $matchingOpportunities->first();
            $scopeLabel = ($bestOpp->scope ?? 'national') === 'international' ? 'internationale' : 'nationale';
            $tips[] = "Opportunité {$scopeLabel} détectée ({$bestOpp->ai_match_score}%) : « {$bestOpp->title} »"
                . ($bestOpp->location_label ? " ({$bestOpp->location_label})" : '')
                . " — Ouvrez Opportunités pour rédiger votre candidature IA et postuler.";
        }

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
