<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\OpportunityFeedService;
use Illuminate\Console\Command;

class FetchPublicOpportunities extends Command
{
    protected $signature = 'mylife:fetch-opportunities';

    protected $description = 'Importe automatiquement des offres publiques nationales/internationales adaptées aux utilisateurs';

    public function handle(OpportunityFeedService $feedService): int
    {
        $total = 0;

        foreach (User::with(['profile', 'userSkills.skill', 'goals'])->cursor() as $user) {
            $total += $feedService->importForUser($user, 5);
        }

        $this->info("Import terminé : {$total} nouvelle(s) opportunité(s) ajoutée(s).");

        return self::SUCCESS;
    }
}
