<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\Finance\FinanceAnalyticsService;
use Carbon\Carbon;
use Illuminate\Console\Command;

class ScanDailyAlerts extends Command
{
    protected $signature = 'mylife:scan-alerts';

    protected $description = 'Génère les alertes quotidiennes (tâches en retard, budgets dépassés, échéances d\'objectifs)';

    public function handle(FinanceAnalyticsService $financeService): int
    {
        $today = Carbon::today()->toDateString();
        $totalCreated = 0;

        User::chunk(50, function ($users) use ($today, $financeService, &$totalCreated) {
            foreach ($users as $user) {
                $overdueCount = $user->tasks()
                    ->whereDate('scheduled_date', '<', $today)
                    ->whereIn('status', ['todo', 'in_progress'])
                    ->count();

                if ($overdueCount > 0) {
                    $user->appNotifications()->create([
                        'type' => 'task',
                        'title' => 'Tâches en retard détectées',
                        'body' => "Vous avez {$overdueCount} tâche(s) non terminée(s) des jours précédents.",
                        'action_url' => '/planning',
                    ]);
                    $totalCreated++;
                }

                $finance = $financeService->getSummary($user);
                foreach ($finance['budgets'] as $b) {
                    if ($b['is_exceeded']) {
                        $user->appNotifications()->create([
                            'type' => 'budget',
                            'title' => "Dépassement budget : {$b['category_name']}",
                            'body' => "Vos dépenses ({$b['spent']}) dépassent votre limite ({$b['limit_amount']}).",
                            'action_url' => '/finances',
                        ]);
                        $totalCreated++;
                    }
                }

                $soonGoals = $user->goals()
                    ->whereIn('status', ['not_started', 'in_progress'])
                    ->whereBetween('due_date', [$today, Carbon::today()->addDays(7)->toDateString()])
                    ->get();

                foreach ($soonGoals as $g) {
                    $user->appNotifications()->create([
                        'type' => 'goal',
                        'title' => "Échéance proche : {$g->title}",
                        'body' => "Progression : {$g->progress}% — Date limite le " . $g->due_date->format('d/m/Y') . '.',
                        'action_url' => '/goals',
                    ]);
                    $totalCreated++;
                }

                // 4. Opportunités nationales & internationales pertinentes non encore postulées
                $matchingOpps = $user->opportunities()
                    ->whereIn('status', ['to_review', 'interesting'])
                    ->where('ai_match_score', '>=', 55)
                    ->where(function ($q) use ($today) {
                        $q->whereNull('deadline')->orWhereDate('deadline', '>=', $today);
                    })
                    ->get();

                if ($matchingOpps->isNotEmpty()) {
                    $natCount = $matchingOpps->where('scope', 'national')->count();
                    $intCount = $matchingOpps->where('scope', 'international')->count();
                    $user->appNotifications()->create([
                        'type' => 'opportunity',
                        'title' => "Opportunités compatibles détectées ({$matchingOpps->count()})",
                        'body' => "Vous avez {$natCount} offre(s) nationale(s) et {$intCount} offre(s) internationale(s) correspondant à votre profil. Vous pouvez préparer et envoyer votre candidature en 1 clic.",
                        'action_url' => '/opportunities',
                    ]);
                    $totalCreated++;
                }
            }
        });

        $this->info("Scan terminé : {$totalCreated} notification(s) générée(s).");

        return self::SUCCESS;
    }
}
