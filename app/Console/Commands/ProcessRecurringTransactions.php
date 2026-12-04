<?php

namespace App\Console\Commands;

use App\Models\RecurringTransaction;
use Carbon\Carbon;
use Illuminate\Console\Command;

class ProcessRecurringTransactions extends Command
{
    protected $signature = 'mylife:process-recurring';

    protected $description = 'Génère automatiquement les revenus et dépenses récurrents arrivés à échéance';

    public function handle(): int
    {
        $today = Carbon::today()->toDateString();
        $count = 0;

        RecurringTransaction::where('is_active', true)
            ->whereDate('next_run_date', '<=', $today)
            ->chunk(50, function ($items) use ($today, &$count) {
                foreach ($items as $item) {
                    $runDate = Carbon::parse($item->next_run_date);

                    while ($runDate->toDateString() <= $today) {
                        $item->user->transactions()->create([
                            'category_id' => $item->category_id,
                            'type' => $item->type,
                            'amount' => $item->amount,
                            'label' => $item->label . ' (Récurrent)',
                            'transaction_date' => $runDate->toDateString(),
                        ]);

                        $runDate = $item->frequency === 'weekly'
                            ? $runDate->addWeek()
                            : $runDate->addMonthNoOverflow();

                        $count++;
                    }

                    $item->update(['next_run_date' => $runDate->toDateString()]);
                }
            });

        $this->info("{$count} transaction(s) récurrente(s) générée(s).");

        return self::SUCCESS;
    }
}
