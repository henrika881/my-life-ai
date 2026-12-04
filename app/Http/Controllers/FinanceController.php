<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Models\Category;
use App\Models\Debt;
use App\Models\Need;
use App\Models\RecurringTransaction;
use App\Models\SavingsGoal;
use App\Models\Transaction;
use App\Services\Finance\FinanceAnalyticsService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class FinanceController extends Controller
{
    public function __construct(private FinanceAnalyticsService $financeService)
    {
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $month = $request->query('month');

        $summary = $this->financeService->getSummary($user, $month);

        $transactions = $user->transactions()
            ->with('category')
            ->latest('transaction_date')
            ->latest('id')
            ->limit(100)
            ->get();

        $categories = Category::whereNull('user_id')
            ->orWhere('user_id', $user->id)
            ->orderBy('type')
            ->orderBy('name')
            ->get();

        $needs = $user->needs()->latest()->get();
        $debts = $user->debts()->latest()->get();
        $savingsGoals = $user->savingsGoals()->latest()->get();
        $recurringTransactions = $user->recurringTransactions()->with('category')->latest()->get();

        return Inertia::render('Finances/Index', [
            'summary' => $summary,
            'transactions' => $transactions,
            'categories' => $categories,
            'needs' => $needs,
            'debts' => $debts,
            'savingsGoals' => $savingsGoals,
            'recurringTransactions' => $recurringTransactions,
        ]);
    }

    public function storeTransaction(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['nullable', 'exists:categories,id'],
            'type' => ['required', 'in:income,expense'],
            'amount' => ['required', 'numeric', 'min:1'],
            'label' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'transaction_date' => ['required', 'date'],
        ]);

        $request->user()->transactions()->create($validated);

        return back()->with('success', 'Transaction enregistrée avec succès.');
    }

    public function updateTransaction(Request $request, Transaction $transaction): RedirectResponse
    {
        abort_unless($transaction->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'category_id' => ['nullable', 'exists:categories,id'],
            'type' => ['required', 'in:income,expense'],
            'amount' => ['required', 'numeric', 'min:1'],
            'label' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'transaction_date' => ['required', 'date'],
        ]);

        $transaction->update($validated);

        return back()->with('success', 'Transaction mise à jour.');
    }

    public function destroyTransaction(Request $request, Transaction $transaction): RedirectResponse
    {
        abort_unless($transaction->user_id === $request->user()->id, 403);
        $transaction->delete();

        return back()->with('success', 'Transaction supprimée (archivée).');
    }

    public function storeBudget(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'month' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'limit_amount' => ['required', 'numeric', 'min:1'],
        ]);

        Budget::updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'category_id' => $validated['category_id'],
                'month' => $validated['month'],
            ],
            ['limit_amount' => $validated['limit_amount']]
        );

        return back()->with('success', 'Budget enregistré.');
    }

    public function destroyBudget(Request $request, Budget $budget): RedirectResponse
    {
        abort_unless($budget->user_id === $request->user()->id, 403);
        $budget->delete();

        return back()->with('success', 'Budget supprimé.');
    }

    public function storeNeed(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'estimated_amount' => ['required', 'numeric', 'min:0'],
            'priority' => ['required', 'in:low,medium,high'],
            'target_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $request->user()->needs()->create($validated);

        return back()->with('success', 'Besoin ajouté.');
    }

    public function toggleNeed(Request $request, Need $need): RedirectResponse
    {
        abort_unless($need->user_id === $request->user()->id, 403);
        $need->update(['status' => $need->status === 'pending' ? 'acquired' : 'pending']);

        return back()->with('success', 'Statut du besoin mis à jour.');
    }

    public function destroyNeed(Request $request, Need $need): RedirectResponse
    {
        abort_unless($need->user_id === $request->user()->id, 403);
        $need->delete();

        return back()->with('success', 'Besoin supprimé.');
    }

    public function storeDebt(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'in:owed_by_me,owed_to_me'],
            'person_or_entity' => ['required', 'string', 'max:255'],
            'total_amount' => ['required', 'numeric', 'min:1'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $paid = (float) ($validated['paid_amount'] ?? 0);
        $total = (float) $validated['total_amount'];
        $status = $paid >= $total ? 'settled' : ($paid > 0 ? 'partial' : 'open');

        $request->user()->debts()->create([
            ...$validated,
            'paid_amount' => $paid,
            'status' => $status,
        ]);

        return back()->with('success', 'Dette enregistrée.');
    }

    public function repayDebt(Request $request, Debt $debt): RedirectResponse
    {
        abort_unless($debt->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
        ]);

        $newPaid = min((float) $debt->total_amount, (float) $debt->paid_amount + (float) $validated['amount']);
        $debt->update([
            'paid_amount' => $newPaid,
            'status' => $newPaid >= (float) $debt->total_amount ? 'settled' : 'partial',
        ]);

        return back()->with('success', 'Remboursement enregistré.');
    }

    public function storeSavings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'target_amount' => ['required', 'numeric', 'min:1'],
            'current_amount' => ['nullable', 'numeric', 'min:0'],
            'target_date' => ['nullable', 'date'],
        ]);

        $request->user()->savingsGoals()->create([
            ...$validated,
            'current_amount' => $validated['current_amount'] ?? 0,
        ]);

        return back()->with('success', 'Objectif d\'épargne créé.');
    }

    public function addSavingsAmount(Request $request, SavingsGoal $savingsGoal): RedirectResponse
    {
        abort_unless($savingsGoal->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
        ]);

        $savingsGoal->increment('current_amount', (float) $validated['amount']);

        return back()->with('success', 'Épargne mise à jour.');
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $user = $request->user();
        $currency = $user->profile?->currency ?? 'FCFA';
        $transactions = $user->transactions()
            ->with('category')
            ->orderByDesc('transaction_date')
            ->get();

        $filename = 'my-life-ai-finances-' . now()->format('Y-m-d') . '.csv';

        return response()->streamDownload(function () use ($transactions, $currency) {
            $out = fopen('php://output', 'w');
            // UTF-8 BOM pour Excel
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Date', 'Type', 'Libellé', 'Catégorie', "Montant ({$currency})", 'Description'], ';');

            foreach ($transactions as $tx) {
                fputcsv($out, [
                    optional($tx->transaction_date)->format('Y-m-d'),
                    $tx->type === 'income' ? 'Revenu' : 'Dépense',
                    $tx->label,
                    $tx->category?->name ?? 'Non classé',
                    (string) $tx->amount,
                    $tx->description ?? '',
                ], ';');
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function storeRecurring(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['nullable', 'exists:categories,id'],
            'type' => ['required', 'in:income,expense'],
            'amount' => ['required', 'numeric', 'min:1'],
            'label' => ['required', 'string', 'max:255'],
            'frequency' => ['required', 'in:weekly,monthly'],
            'next_run_date' => ['required', 'date'],
        ]);

        $request->user()->recurringTransactions()->create($validated);

        return back()->with('success', 'Opération récurrente programmée.');
    }

    public function toggleRecurring(Request $request, RecurringTransaction $recurringTransaction): RedirectResponse
    {
        abort_unless($recurringTransaction->user_id === $request->user()->id, 403);
        $recurringTransaction->update(['is_active' => ! $recurringTransaction->is_active]);

        return back()->with('success', 'Statut de récurrence mis à jour.');
    }

    public function destroyRecurring(Request $request, RecurringTransaction $recurringTransaction): RedirectResponse
    {
        abort_unless($recurringTransaction->user_id === $request->user()->id, 403);
        $recurringTransaction->delete();

        return back()->with('success', 'Opération récurrente supprimée.');
    }

    public function processRecurringDue(Request $request): RedirectResponse
    {
        $today = Carbon::today()->toDateString();
        $count = 0;

        $items = $request->user()->recurringTransactions()
            ->where('is_active', true)
            ->whereDate('next_run_date', '<=', $today)
            ->get();

        foreach ($items as $item) {
            $runDate = Carbon::parse($item->next_run_date);
            while ($runDate->toDateString() <= $today) {
                $request->user()->transactions()->create([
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

        return back()->with('success', $count > 0
            ? "{$count} opération(s) récurrente(s) générée(s)."
            : 'Aucune opération récurrente due aujourd\'hui.');
    }
}
