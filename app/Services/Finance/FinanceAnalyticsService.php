<?php

namespace App\Services\Finance;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class FinanceAnalyticsService
{
    public function getSummary(User $user, ?string $month = null): array
    {
        $targetMonth = $month ?: Carbon::now()->format('Y-m');
        $startOfMonth = Carbon::createFromFormat('Y-m', $targetMonth)->startOfMonth()->toDateString();
        $endOfMonth = Carbon::createFromFormat('Y-m', $targetMonth)->endOfMonth()->toDateString();

        // Solde global calculé dynamiquement (règle métier stricte)
        $totalIncome = (float) $user->transactions()->where('type', 'income')->sum('amount');
        $totalExpense = (float) $user->transactions()->where('type', 'expense')->sum('amount');
        $balance = $totalIncome - $totalExpense;

        // Revenus et dépenses du mois sélectionné
        $monthlyIncome = (float) $user->transactions()
            ->where('type', 'income')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        $monthlyExpense = (float) $user->transactions()
            ->where('type', 'expense')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        // Répartition des dépenses par catégorie sur le mois
        $expensesByCategory = $user->transactions()
            ->select('categories.id as category_id', 'categories.name', 'categories.color', DB::raw('SUM(transactions.amount) as total'))
            ->leftJoin('categories', 'transactions.category_id', '=', 'categories.id')
            ->where('transactions.type', 'expense')
            ->whereBetween('transactions.transaction_date', [$startOfMonth, $endOfMonth])
            ->groupBy('categories.id', 'categories.name', 'categories.color')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'category_id' => $row->category_id,
                'name' => $row->name ?? 'Non classé',
                'color' => $row->color ?? '#64748b',
                'total' => (float) $row->total,
            ])
            ->values();

        // Suivi des budgets du mois
        $spentMap = $expensesByCategory->pluck('total', 'category_id');
        $budgets = $user->budgets()
            ->with('category')
            ->where('month', $targetMonth)
            ->get()
            ->map(function ($budget) use ($spentMap) {
                $spent = (float) ($spentMap[$budget->category_id] ?? 0);
                $limit = (float) $budget->limit_amount;
                $percent = $limit > 0 ? min(999, (int) round(($spent / $limit) * 100)) : 0;

                return [
                    'id' => $budget->id,
                    'category_id' => $budget->category_id,
                    'category_name' => $budget->category?->name ?? 'Catégorie',
                    'color' => $budget->category?->color ?? '#3b82f6',
                    'limit_amount' => $limit,
                    'spent' => $spent,
                    'percent' => $percent,
                    'is_exceeded' => $spent > $limit,
                ];
            });

        $totalSavings = (float) $user->savingsGoals()->sum('current_amount');
        $totalDebtsOwedByMe = (float) $user->debts()
            ->where('type', 'owed_by_me')
            ->where('status', '!=', 'settled')
            ->selectRaw('COALESCE(SUM(total_amount - paid_amount), 0) as remaining')
            ->value('remaining');

        return [
            'month' => $targetMonth,
            'balance' => $balance,
            'total_income' => $totalIncome,
            'total_expense' => $totalExpense,
            'monthly_income' => $monthlyIncome,
            'monthly_expense' => $monthlyExpense,
            'monthly_net' => $monthlyIncome - $monthlyExpense,
            'total_savings' => $totalSavings,
            'total_debts' => $totalDebtsOwedByMe,
            'expenses_by_category' => $expensesByCategory,
            'budgets' => $budgets,
        ];
    }
}
