<?php

namespace App\Http\Controllers;

use App\Models\AppNotification;
use App\Services\Finance\FinanceAnalyticsService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function __construct(private FinanceAnalyticsService $financeService)
    {
    }

    public function index(Request $request): Response
    {
        $notifications = $request->user()->appNotifications()
            ->latest()
            ->limit(50)
            ->get();

        return Inertia::render('Notifications/Index', [
            'notifications' => $notifications,
        ]);
    }

    public function markRead(Request $request, AppNotification $notification): RedirectResponse
    {
        abort_unless($notification->user_id === $request->user()->id, 403);
        $notification->update(['read_at' => now()]);

        return back();
    }

    public function markAllRead(Request $request): RedirectResponse
    {
        $request->user()->appNotifications()->whereNull('read_at')->update(['read_at' => now()]);

        return back()->with('success', 'Toutes les notifications ont été marquées comme lues.');
    }

    public function scanAlerts(Request $request): RedirectResponse
    {
        $user = $request->user();
        $today = Carbon::today()->toDateString();
        $created = 0;

        // 1. Tâches en retard
        $overdueCount = $user->tasks()
            ->whereDate('scheduled_date', '<', $today)
            ->whereIn('status', ['todo', 'in_progress'])
            ->count();

        if ($overdueCount > 0) {
            $user->appNotifications()->create([
                'type' => 'task',
                'title' => 'Tâches en retard détectées',
                'body' => "Vous avez {$overdueCount} tâche(s) non terminée(s) des jours précédents. Pensez à les reporter ou les replanifier.",
                'action_url' => '/planning',
            ]);
            $created++;
        }

        // 2. Budgets dépassés
        $finance = $this->financeService->getSummary($user);
        foreach ($finance['budgets'] as $b) {
            if ($b['is_exceeded']) {
                $user->appNotifications()->create([
                    'type' => 'budget',
                    'title' => "Dépassement budget : {$b['category_name']}",
                    'body' => "Vos dépenses ({$b['spent']}) dépassent votre limite ({$b['limit_amount']}).",
                    'action_url' => '/finances',
                ]);
                $created++;
            }
        }

        // 3. Objectifs proches de l'échéance (7 jours)
        $soonGoals = $user->goals()
            ->whereIn('status', ['not_started', 'in_progress'])
            ->whereBetween('due_date', [$today, Carbon::today()->addDays(7)->toDateString()])
            ->get();

        foreach ($soonGoals as $g) {
            $user->appNotifications()->create([
                'type' => 'goal',
                'title' => "Échéance proche : {$g->title}",
                'body' => "Progression actuelle : {$g->progress}% — Date limite le " . $g->due_date->format('d/m/Y') . ".",
                'action_url' => '/goals',
            ]);
            $created++;
        }

        // Proactive scan for matching national & international opportunities
        $matchingOpps = \App\Models\Opportunity::where('user_id', $user->id)
            ->whereIn('status', ['saved', 'interested'])
            ->where('ai_match_score', '>=', 55)
            ->get();

        foreach ($matchingOpps as $opp) {
            $exists = AppNotification::where('user_id', $user->id)
                ->where('type', 'opportunity')
                ->where('title', 'like', "%{$opp->title}%")
                ->where('created_at', '>=', now()->subDays(3))
                ->exists();
            if ($exists) {
                continue;
            }
            $scopeLabel = ($opp->scope ?? 'national') === 'international' ? 'International' : 'National';
            AppNotification::create([
                'user_id' => $user->id,
                'type' => 'opportunity',
                'title' => "Opportunité {$scopeLabel} ({$opp->ai_match_score}%) : {$opp->title}",
                'body' => ($opp->organization ? "{$opp->organization} — " : '')
                    . ($opp->location_label ? "{$opp->location_label}. " : '')
                    . "Votre profil correspond. Ouvrez l'offre pour rédiger votre candidature IA et postuler.",
                'action_url' => '/opportunities',
            ]);
            $created++;
        }

        return back()->with('success', $created > 0
            ? "{$created} alerte(s) générée(s) à partir de vos données."
            : 'Aucune nouvelle alerte à signaler.');
    }
}
