import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '../Layouts/AppLayout';
import { formatMoney } from '../utils/formatMoney';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
} from 'recharts';
import {
    Wallet,
    TrendingUp,
    TrendingDown,
    Target,
    CheckCircle2,
    Clock,
    Sparkles,
    Award,
    Calendar,
    ArrowRight,
    Flame,
} from 'lucide-react';

export default function Dashboard({
    today,
    financeSummary,
    todayTasks,
    upcomingAppointments,
    activeGoals,
    recentSkills,
    todayJournal,
    aiDailyAdvice,
    habitTrend = [],
    journalStreak = 0,
}) {
    const { auth } = usePage().props;
    const currency = auth?.user?.profile?.currency || 'FCFA';

    return (
        <AppLayout title="Tableau de bord">
            <Head title="Tableau de bord" />

            {/* Welcome Banner */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
                <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        {today}
                    </p>
                    <h2 className="text-2xl font-bold tracking-tight mt-1">
                        Bonjour, {auth?.user?.name} 👋
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Voici l'état réel de vos finances, objectifs et priorités du jour.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/finances"
                        className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                        + Transaction
                    </Link>
                    <Link
                        href="/planning"
                        className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                        + Tâche
                    </Link>
                    <Link
                        href="/journal"
                        className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                    >
                        {todayJournal ? 'Voir mon journal' : 'Écrire mon journal'}
                    </Link>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                        <span>Solde calculé</span>
                        <Wallet className="w-4 h-4 text-blue-600" />
                    </div>
                    <p className="text-2xl font-bold mt-2">{formatMoney(financeSummary.balance, currency)}</p>
                    <p className="text-xs text-slate-500 mt-1">Revenus - Dépenses</p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                        <span>Revenus du mois</span>
                        <TrendingUp className="w-4 h-4 text-emerald-600" />
                    </div>
                    <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
                        {formatMoney(financeSummary.monthly_income, currency)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Mois : {financeSummary.month}</p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                        <span>Dépenses du mois</span>
                        <TrendingDown className="w-4 h-4 text-rose-600" />
                    </div>
                    <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-2">
                        {formatMoney(financeSummary.monthly_expense, currency)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        Épargne : {formatMoney(financeSummary.total_savings, currency)}
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
                        <span>Objectifs actifs</span>
                        <Target className="w-4 h-4 text-indigo-600" />
                    </div>
                    <p className="text-2xl font-bold mt-2">{activeGoals.length}</p>
                    <p className="text-xs text-slate-500 mt-1">
                        {todayTasks.filter((t) => t.status === 'done').length}/{todayTasks.length} tâches faites aujourd'hui
                    </p>
                </div>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 cols */}
                <div className="lg:col-span-2 space-y-6">
                    {/* AI Daily Summary */}
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200/80 dark:border-blue-900/60 rounded-2xl p-5">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2 font-semibold text-sm text-blue-900 dark:text-blue-200">
                                <Sparkles className="w-4 h-4 text-blue-600" />
                                Conseils & Résumé IA du jour
                            </div>
                            <Link href="/assistant" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                                Ouvrir l'assistant <ArrowRight className="w-3 h-3" />
                            </Link>
                        </div>
                        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                            {aiDailyAdvice.map((tip, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                                    <span>{tip}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Today's Tasks */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                Tâches & Activités du jour
                            </h3>
                            <Link href="/planning" className="text-xs text-blue-600 hover:underline">
                                Voir le planning
                            </Link>
                        </div>
                        {todayTasks.length === 0 ? (
                            <p className="text-sm text-slate-500 py-4">Aucune tâche planifiée pour aujourd'hui.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {todayTasks.map((task) => (
                                    <div
                                        key={task.id}
                                        className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40"
                                    >
                                        <div>
                                            <p className={`text-sm font-medium ${task.status === 'done' ? 'line-through text-slate-400' : ''}`}>
                                                {task.title}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {task.start_time ? `${task.start_time.slice(0, 5)}` : 'Journée'} · Priorité {task.priority}
                                            </p>
                                        </div>
                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                            task.status === 'done'
                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                        }`}>
                                            {task.status === 'done' ? 'Terminée' : 'À faire'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Active Goals */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <Target className="w-4 h-4 text-blue-600" />
                                Progression des objectifs
                            </h3>
                            <Link href="/goals" className="text-xs text-blue-600 hover:underline">
                                Gérer mes objectifs
                            </Link>
                        </div>
                        {activeGoals.length === 0 ? (
                            <p className="text-sm text-slate-500 py-4">Aucun objectif actif. Créez votre premier objectif !</p>
                        ) : (
                            <div className="space-y-4">
                                {activeGoals.map((goal) => (
                                    <div key={goal.id}>
                                        <div className="flex items-center justify-between text-sm mb-1.5">
                                            <span className="font-medium">{goal.title}</span>
                                            <span className="text-xs font-semibold text-blue-600">{goal.progress}%</span>
                                        </div>
                                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                            <div
                                                className="h-full bg-blue-600 rounded-full transition-all"
                                                style={{ width: `${goal.progress}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Col */}
                <div className="space-y-6">
                    {/* Upcoming Appointments */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                        <h3 className="font-semibold text-sm flex items-center gap-2 mb-4">
                            <Calendar className="w-4 h-4 text-purple-600" />
                            Prochains rendez-vous
                        </h3>
                        {upcomingAppointments.length === 0 ? (
                            <p className="text-sm text-slate-500">Aucun rendez-vous à venir.</p>
                        ) : (
                            <div className="space-y-3">
                                {upcomingAppointments.map((rdv) => (
                                    <div key={rdv.id} className="flex items-start gap-3 text-sm">
                                        <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                                        <div>
                                            <p className="font-medium">{rdv.title}</p>
                                            <p className="text-xs text-slate-500">
                                                {rdv.scheduled_date} {rdv.start_time ? `à ${rdv.start_time.slice(0, 5)}` : ''}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Recent Skills */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <Award className="w-4 h-4 text-amber-500" />
                                Compétences récentes
                            </h3>
                            <Link href="/skills" className="text-xs text-blue-600 hover:underline">
                                Tout voir
                            </Link>
                        </div>
                        {recentSkills.length === 0 ? (
                            <p className="text-sm text-slate-500">Aucune compétence enregistrée.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {recentSkills.map((us) => (
                                    <div key={us.id} className="flex items-center justify-between text-sm">
                                        <span>{us.skill?.name}</span>
                                        <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                                            Niv. {us.current_level}/{us.target_level}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Habit & Productivity 7-Day Chart */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold text-sm">Régularité (7 jours)</h3>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full">
                                <Flame className="w-3.5 h-3.5" /> {journalStreak}j série
                            </span>
                        </div>
                        <div className="h-44">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={habitTrend}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                                    <YAxis tick={{ fontSize: 11 }} width={26} />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="hours" name="Heures journal" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
