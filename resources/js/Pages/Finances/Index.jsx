import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { formatMoney } from '../../utils/formatMoney';
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
} from 'recharts';
import { Plus, Trash2, Pencil, CheckCircle, AlertTriangle, Wallet, PiggyBank, CreditCard, Download, Printer } from 'lucide-react';

export default function FinancesIndex({ summary, transactions, categories, needs, debts, savingsGoals, recurringTransactions = [] }) {
    const { auth } = usePage().props;
    const currency = auth?.user?.profile?.currency || 'FCFA';
    const [tab, setTab] = useState('transactions');
    const [editingTxId, setEditingTxId] = useState(null);

    const txForm = useForm({
        type: 'expense',
        category_id: '',
        amount: '',
        label: '',
        description: '',
        transaction_date: new Date().toISOString().slice(0, 10),
    });

    const budgetForm = useForm({
        category_id: '',
        month: summary.month,
        limit_amount: '',
    });

    const needForm = useForm({
        title: '',
        estimated_amount: '',
        priority: 'medium',
        target_date: '',
    });

    const debtForm = useForm({
        type: 'owed_by_me',
        person_or_entity: '',
        total_amount: '',
        due_date: '',
    });

    const savingsForm = useForm({
        title: '',
        target_amount: '',
        current_amount: '0',
        target_date: '',
    });

    const recurringForm = useForm({
        type: 'expense',
        category_id: '',
        amount: '',
        label: '',
        frequency: 'monthly',
        next_run_date: new Date().toISOString().slice(0, 10),
    });

    const submitRecurring = (e) => {
        e.preventDefault();
        recurringForm.post('/finances/recurring', { onSuccess: () => recurringForm.reset('amount', 'label') });
    };

    const submitTx = (e) => {
        e.preventDefault();
        if (editingTxId) {
            txForm.put(`/finances/transactions/${editingTxId}`, {
                onSuccess: () => {
                    setEditingTxId(null);
                    txForm.reset('amount', 'label', 'description');
                },
            });
        } else {
            txForm.post('/finances/transactions', { onSuccess: () => txForm.reset('amount', 'label', 'description') });
        }
    };

    const startEditTx = (tx) => {
        setEditingTxId(tx.id);
        txForm.setData({
            type: tx.type,
            category_id: tx.category_id || '',
            amount: String(tx.amount),
            label: tx.label,
            description: tx.description || '',
            transaction_date: tx.transaction_date,
        });
    };

    const submitBudget = (e) => {
        e.preventDefault();
        budgetForm.post('/finances/budgets', { onSuccess: () => budgetForm.reset('limit_amount') });
    };

    const submitNeed = (e) => {
        e.preventDefault();
        needForm.post('/finances/needs', { onSuccess: () => needForm.reset('title', 'estimated_amount') });
    };

    const submitDebt = (e) => {
        e.preventDefault();
        debtForm.post('/finances/debts', { onSuccess: () => debtForm.reset('person_or_entity', 'total_amount') });
    };

    const submitSavings = (e) => {
        e.preventDefault();
        savingsForm.post('/finances/savings', { onSuccess: () => savingsForm.reset('title', 'target_amount') });
    };

    const filteredCategories = categories.filter((c) => c.type === txForm.data.type);
    const expenseCategories = categories.filter((c) => c.type === 'expense');

    return (
        <AppLayout title="Mes finances">
            <Head title="Mes finances" />

            {/* Top Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <span className="text-xs text-slate-500 flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5 text-blue-600" /> Solde calculé</span>
                    <p className="text-2xl font-bold mt-1">{formatMoney(summary.balance, currency)}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <span className="text-xs text-slate-500">Revenus ({summary.month})</span>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">{formatMoney(summary.monthly_income, currency)}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <span className="text-xs text-slate-500">Dépenses ({summary.month})</span>
                    <p className="text-2xl font-bold text-rose-600 mt-1">{formatMoney(summary.monthly_expense, currency)}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <span className="text-xs text-slate-500 flex items-center gap-1.5"><PiggyBank className="w-3.5 h-3.5 text-amber-500" /> Épargne & Dettes</span>
                    <p className="text-sm font-semibold mt-2 text-emerald-600">Épargne : {formatMoney(summary.total_savings, currency)}</p>
                    <p className="text-xs text-rose-600">Dettes dues : {formatMoney(summary.total_debts, currency)}</p>
                </div>
            </div>

            {/* Tabs + Exports */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex flex-wrap gap-2">
                    {[
                        { id: 'transactions', label: 'Revenus & Dépenses' },
                        { id: 'budgets', label: 'Budgets' },
                        { id: 'needs', label: 'Besoins' },
                        { id: 'debts', label: 'Dettes & Épargne' },
                        { id: 'recurring', label: 'Récurrences' },
                        { id: 'stats', label: 'Statistiques' },
                    ].map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setTab(t.id)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                tab === t.id
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-2 print:hidden">
                    <a
                        href="/finances/export-csv"
                        className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                        <Download className="w-3.5 h-3.5" /> CSV (Excel)
                    </a>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                        <Printer className="w-3.5 h-3.5" /> Imprimer / PDF
                    </button>
                </div>
            </div>

            {/* TAB 1 : TRANSACTIONS */}
            {tab === 'transactions' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={submitTx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
                        <h3 className="font-semibold text-sm">Nouvelle opération ({currency})</h3>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => txForm.setData({ ...txForm.data, type: 'expense', category_id: '' })}
                                className={`py-2 rounded-lg text-xs font-semibold border ${txForm.data.type === 'expense' ? 'bg-rose-50 border-rose-500 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' : 'border-slate-200 dark:border-slate-700'}`}
                            >
                                Dépense
                            </button>
                            <button
                                type="button"
                                onClick={() => txForm.setData({ ...txForm.data, type: 'income', category_id: '' })}
                                className={`py-2 rounded-lg text-xs font-semibold border ${txForm.data.type === 'income' ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700'}`}
                            >
                                Revenu
                            </button>
                        </div>

                        <div>
                            <label className="block text-xs font-medium mb-1">Libellé</label>
                            <input
                                type="text"
                                required
                                placeholder="Ex: Transport, Salaire, Internet..."
                                value={txForm.data.label}
                                onChange={(e) => txForm.setData('label', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium mb-1">Montant ({currency})</label>
                            <input
                                type="number"
                                min="1"
                                required
                                placeholder="15000"
                                value={txForm.data.amount}
                                onChange={(e) => txForm.setData('amount', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium mb-1">Catégorie</label>
                            <select
                                value={txForm.data.category_id}
                                onChange={(e) => txForm.setData('category_id', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            >
                                <option value="">-- Choisir --</option>
                                {filteredCategories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-medium mb-1">Date</label>
                            <input
                                type="date"
                                required
                                value={txForm.data.transaction_date}
                                onChange={(e) => txForm.setData('transaction_date', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button
                                type="submit"
                                disabled={txForm.processing}
                                className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium flex items-center justify-center gap-2"
                            >
                                <Plus className="w-4 h-4" /> {editingTxId ? 'Mettre à jour' : 'Enregistrer'}
                            </button>
                            {editingTxId && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingTxId(null);
                                        txForm.reset('amount', 'label', 'description');
                                    }}
                                    className="px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                                >
                                    Annuler
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                        <h3 className="font-semibold text-sm mb-4">Historique des opérations</h3>
                        {transactions.length === 0 ? (
                            <p className="text-sm text-slate-500 py-8 text-center">Aucune transaction enregistrée pour le moment.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs text-slate-500">
                                            <th className="pb-2">Date</th>
                                            <th className="pb-2">Libellé</th>
                                            <th className="pb-2">Catégorie</th>
                                            <th className="pb-2 text-right">Montant</th>
                                            <th className="pb-2 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {transactions.map((tx) => (
                                            <tr key={tx.id}>
                                                <td className="py-2.5 text-xs text-slate-500">{tx.transaction_date}</td>
                                                <td className="py-2.5 font-medium">{tx.label}</td>
                                                <td className="py-2.5 text-xs">{tx.category?.name || 'Non classé'}</td>
                                                <td className={`py-2.5 text-right font-semibold ${tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                    {tx.type === 'income' ? '+' : '-'}{formatMoney(tx.amount, currency)}
                                                </td>
                                                <td className="py-2.5 text-right whitespace-nowrap">
                                                    <button
                                                        onClick={() => startEditTx(tx)}
                                                        className="text-slate-400 hover:text-blue-600 p-1 mr-1"
                                                        title="Modifier"
                                                    >
                                                        <Pencil className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => router.delete(`/finances/transactions/${tx.id}`)}
                                                        className="text-slate-400 hover:text-rose-600 p-1"
                                                        title="Supprimer"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 2 : BUDGETS */}
            {tab === 'budgets' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={submitBudget} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
                        <h3 className="font-semibold text-sm">Définir un budget mensuel</h3>
                        <div>
                            <label className="block text-xs font-medium mb-1">Catégorie de dépense</label>
                            <select
                                required
                                value={budgetForm.data.category_id}
                                onChange={(e) => budgetForm.setData('category_id', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            >
                                <option value="">-- Choisir --</option>
                                {expenseCategories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Mois</label>
                            <input
                                type="month"
                                required
                                value={budgetForm.data.month}
                                onChange={(e) => budgetForm.setData('month', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Plafond ({currency})</label>
                            <input
                                type="number"
                                min="1"
                                required
                                value={budgetForm.data.limit_amount}
                                onChange={(e) => budgetForm.setData('limit_amount', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>
                        <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                            Enregistrer le budget
                        </button>
                    </form>

                    <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                        <h3 className="font-semibold text-sm">Suivi des budgets ({summary.month})</h3>
                        {summary.budgets.length === 0 ? (
                            <p className="text-sm text-slate-500">Aucun budget défini pour ce mois.</p>
                        ) : (
                            summary.budgets.map((b) => (
                                <div key={b.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-medium text-sm flex items-center gap-2">
                                            {b.category_name}
                                            {b.is_exceeded && <AlertTriangle className="w-4 h-4 text-rose-500" />}
                                        </span>
                                        <span className="text-xs font-semibold">
                                            {formatMoney(b.spent, currency)} / {formatMoney(b.limit_amount, currency)} ({b.percent}%)
                                        </span>
                                    </div>
                                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${b.is_exceeded ? 'bg-rose-600' : 'bg-blue-600'}`}
                                            style={{ width: `${Math.min(100, b.percent)}%` }}
                                        />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* TAB 3 : BESOINS */}
            {tab === 'needs' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={submitNeed} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
                        <h3 className="font-semibold text-sm">Enregistrer un besoin personnel</h3>
                        <input
                            type="text"
                            required
                            placeholder="Ex: Disque SSD, Cours Python..."
                            value={needForm.data.title}
                            onChange={(e) => needForm.setData('title', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                        <input
                            type="number"
                            min="0"
                            required
                            placeholder={`Coût estimé (${currency})`}
                            value={needForm.data.estimated_amount}
                            onChange={(e) => needForm.setData('estimated_amount', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                        <select
                            value={needForm.data.priority}
                            onChange={(e) => needForm.setData('priority', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        >
                            <option value="high">Priorité Haute</option>
                            <option value="medium">Priorité Moyenne</option>
                            <option value="low">Priorité Basse</option>
                        </select>
                        <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                            Ajouter le besoin
                        </button>
                    </form>

                    <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                        <h3 className="font-semibold text-sm">Liste de mes besoins</h3>
                        {needs.length === 0 ? (
                            <p className="text-sm text-slate-500">Aucun besoin enregistré.</p>
                        ) : (
                            needs.map((n) => (
                                <div key={n.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                                    <div>
                                        <p className={`text-sm font-medium ${n.status === 'acquired' ? 'line-through text-slate-400' : ''}`}>{n.title}</p>
                                        <p className="text-xs text-slate-500">{formatMoney(n.estimated_amount, currency)} · Priorité {n.priority}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => router.patch(`/finances/needs/${n.id}/toggle`)}
                                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                                            title="Marquer acquis / en attente"
                                        >
                                            <CheckCircle className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => router.delete(`/finances/needs/${n.id}`)}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* TAB 4 : DETTES & ÉPARGNE */}
            {tab === 'debts' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                        <h3 className="font-semibold text-sm flex items-center gap-2"><CreditCard className="w-4 h-4 text-rose-500" /> Dettes & Remboursements</h3>
                        <form onSubmit={submitDebt} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                                value={debtForm.data.type}
                                onChange={(e) => debtForm.setData('type', e.target.value)}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            >
                                <option value="owed_by_me">Je dois</option>
                                <option value="owed_to_me">On me doit</option>
                            </select>
                            <input
                                type="text"
                                required
                                placeholder="Personne / Organisme"
                                value={debtForm.data.person_or_entity}
                                onChange={(e) => debtForm.setData('person_or_entity', e.target.value)}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                            <input
                                type="number"
                                min="1"
                                required
                                placeholder={`Montant (${currency})`}
                                value={debtForm.data.total_amount}
                                onChange={(e) => debtForm.setData('total_amount', e.target.value)}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                            <button type="submit" className="rounded-lg bg-blue-600 text-white text-sm font-medium py-2">
                                Ajouter
                            </button>
                        </form>
                        <div className="space-y-2.5">
                            {debts.map((d) => (
                                <div key={d.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm">
                                    <div>
                                        <p className="font-medium">{d.person_or_entity} ({d.type === 'owed_by_me' ? 'À payer' : 'À recevoir'})</p>
                                        <p className="text-xs text-slate-500">
                                            Payé : {formatMoney(d.paid_amount, currency)} / {formatMoney(d.total_amount, currency)}
                                        </p>
                                    </div>
                                    {d.status !== 'settled' && (
                                        <button
                                            onClick={() => {
                                                const amt = prompt(`Montant du remboursement (${currency}) :`);
                                                if (amt && Number(amt) > 0) router.post(`/finances/debts/${d.id}/repay`, { amount: Number(amt) });
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs"
                                        >
                                            Rembourser
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                        <h3 className="font-semibold text-sm flex items-center gap-2"><PiggyBank className="w-4 h-4 text-emerald-500" /> Objectifs d'épargne</h3>
                        <form onSubmit={submitSavings} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                                type="text"
                                required
                                placeholder="Ex: PC Portable"
                                value={savingsForm.data.title}
                                onChange={(e) => savingsForm.setData('title', e.target.value)}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                            <input
                                type="number"
                                min="1"
                                required
                                placeholder={`Cible (${currency})`}
                                value={savingsForm.data.target_amount}
                                onChange={(e) => savingsForm.setData('target_amount', e.target.value)}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                            <button type="submit" className="rounded-lg bg-emerald-600 text-white text-sm font-medium py-2">
                                Créer
                            </button>
                        </form>
                        <div className="space-y-3">
                            {savingsGoals.map((sg) => {
                                const pct = Math.min(100, Math.round((Number(sg.current_amount) / Number(sg.target_amount)) * 100));
                                return (
                                    <div key={sg.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                                        <div className="flex items-center justify-between text-sm mb-1.5">
                                            <span className="font-medium">{sg.title}</span>
                                            <button
                                                onClick={() => {
                                                    const amt = prompt(`Montant à ajouter à l'épargne (${currency}) :`);
                                                    if (amt && Number(amt) > 0) router.post(`/finances/savings/${sg.id}/add`, { amount: Number(amt) });
                                                }}
                                                className="text-xs text-blue-600 hover:underline"
                                            >
                                                + Verser
                                            </button>
                                        </div>
                                        <p className="text-xs text-slate-500 mb-1.5">{formatMoney(sg.current_amount, currency)} / {formatMoney(sg.target_amount, currency)} ({pct}%)</p>
                                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 4B : RÉCURRENCES */}
            {tab === 'recurring' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={submitRecurring} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
                        <h3 className="font-semibold text-sm">Opération récurrente ({currency})</h3>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => recurringForm.setData({ ...recurringForm.data, type: 'expense', category_id: '' })}
                                className={`py-2 rounded-lg text-xs font-semibold border ${recurringForm.data.type === 'expense' ? 'bg-rose-50 border-rose-500 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' : 'border-slate-200 dark:border-slate-700'}`}
                            >
                                Dépense fixe
                            </button>
                            <button
                                type="button"
                                onClick={() => recurringForm.setData({ ...recurringForm.data, type: 'income', category_id: '' })}
                                className={`py-2 rounded-lg text-xs font-semibold border ${recurringForm.data.type === 'income' ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700'}`}
                            >
                                Revenu fixe
                            </button>
                        </div>
                        <input
                            type="text"
                            required
                            placeholder="Ex: Loyer, Internet, Salaire..."
                            value={recurringForm.data.label}
                            onChange={(e) => recurringForm.setData('label', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                        <input
                            type="number"
                            min="1"
                            required
                            placeholder={`Montant (${currency})`}
                            value={recurringForm.data.amount}
                            onChange={(e) => recurringForm.setData('amount', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                                value={recurringForm.data.frequency}
                                onChange={(e) => recurringForm.setData('frequency', e.target.value)}
                                className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            >
                                <option value="monthly">Mensuelle</option>
                                <option value="weekly">Hebdomadaire</option>
                            </select>
                            <input
                                type="date"
                                required
                                value={recurringForm.data.next_run_date}
                                onChange={(e) => recurringForm.setData('next_run_date', e.target.value)}
                                className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>
                        <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                            Programmer
                        </button>
                    </form>

                    <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-sm">Opérations programmées</h3>
                            <button
                                type="button"
                                onClick={() => router.post('/finances/recurring/process')}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                            >
                                Générer les opérations dues
                            </button>
                        </div>
                        {recurringTransactions.length === 0 ? (
                            <p className="text-sm text-slate-500 py-6 text-center">Aucune opération récurrente programmée.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {recurringTransactions.map((r) => (
                                    <div key={r.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm">
                                        <div>
                                            <p className="font-medium">
                                                {r.label} · <span className={r.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}>{formatMoney(r.amount, currency)}</span>
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {r.frequency === 'monthly' ? 'Mensuelle' : 'Hebdomadaire'} · Prochaine exécution : {r.next_run_date}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => router.patch(`/finances/recurring/${r.id}/toggle`)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-medium ${r.is_active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}
                                            >
                                                {r.is_active ? 'Actif' : 'En pause'}
                                            </button>
                                            <button onClick={() => router.delete(`/finances/recurring/${r.id}`)} className="text-slate-400 hover:text-rose-600 p-1">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 5 : STATISTIQUES */}
            {tab === 'stats' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                        <h3 className="font-semibold text-sm mb-4">Dépenses par catégorie ({summary.month})</h3>
                        {summary.expenses_by_category.length === 0 ? (
                            <p className="text-sm text-slate-500 py-12 text-center">Aucune dépense enregistrée ce mois-ci.</p>
                        ) : (
                            <div className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={summary.expenses_by_category} dataKey="total" nameKey="name" outerRadius={100} label>
                                            {summary.expenses_by_category.map((entry, idx) => (
                                                <Cell key={idx} fill={entry.color || '#3b82f6'} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(val) => formatMoney(val, currency)} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                        <h3 className="font-semibold text-sm mb-4">Revenus vs Dépenses ({summary.month})</h3>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={[
                                    { name: 'Revenus', montant: summary.monthly_income },
                                    { name: 'Dépenses', montant: summary.monthly_expense },
                                ]}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip formatter={(val) => formatMoney(val, currency)} />
                                    <Bar dataKey="montant" fill="#2563eb" radius={[8, 8, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
