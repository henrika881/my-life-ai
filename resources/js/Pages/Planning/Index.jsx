import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Calendar as CalendarIcon, Plus, CheckCircle2, Clock, Trash2, ArrowRightCircle, Sparkles } from 'lucide-react';

export default function PlanningIndex({ tasks, goals, selectedDate }) {
    const [viewMode, setViewMode] = useState('day'); // day | week | all
    const [filterDate, setFilterDate] = useState(selectedDate);

    const form = useForm({
        goal_id: '',
        title: '',
        type: 'task',
        priority: 'medium',
        scheduled_date: selectedDate,
        start_time: '',
        end_time: '',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post('/planning', { onSuccess: () => form.reset('title', 'start_time', 'end_time') });
    };

    const visibleTasks = tasks.filter((t) => {
        if (viewMode === 'day') return t.scheduled_date === filterDate;
        if (viewMode === 'week') {
            const d = new Date(t.scheduled_date);
            const base = new Date(filterDate);
            const diffDays = (d - base) / (1000 * 60 * 60 * 24);
            return diffDays >= 0 && diffDays < 7;
        }
        return true;
    });

    return (
        <AppLayout title="Mon planning">
            <Head title="Mon planning" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold text-sm flex items-center gap-2">
                            <CalendarIcon className="w-4 h-4 text-blue-600 shrink-0" /> Nouvelle activité
                        </h3>
                        <button
                            type="button"
                            onClick={() => router.post('/assistant/send', { message: 'Aide-moi à organiser ma journée de demain selon mes priorités.' })}
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        >
                            <Sparkles className="w-3.5 h-3.5" /> Proposer via l&apos;IA
                        </button>
                    </div>

                    <input
                        type="text"
                        required
                        placeholder="Titre de la tâche ou rendez-vous"
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                            value={form.data.type}
                            onChange={(e) => form.setData('type', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm"
                        >
                            <option value="task">Tâche</option>
                            <option value="appointment">Rendez-vous</option>
                            <option value="learning">Apprentissage</option>
                        </select>
                        <select
                            value={form.data.priority}
                            onChange={(e) => form.setData('priority', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm"
                        >
                            <option value="high">Haute</option>
                            <option value="medium">Moyenne</option>
                            <option value="low">Basse</option>
                        </select>
                    </div>

                    <select
                        value={form.data.goal_id}
                        onChange={(e) => form.setData('goal_id', e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm"
                    >
                        <option value="">-- Lier à un objectif (optionnel) --</option>
                        {goals.map((g) => (
                            <option key={g.id} value={g.id}>{g.title}</option>
                        ))}
                    </select>

                    <input
                        type="date"
                        required
                        value={form.data.scheduled_date}
                        onChange={(e) => form.setData('scheduled_date', e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                            type="time"
                            value={form.data.start_time}
                            onChange={(e) => form.setData('start_time', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm"
                        />
                        <input
                            type="time"
                            value={form.data.end_time}
                            onChange={(e) => form.setData('end_time', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm"
                        />
                    </div>

                    <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium flex items-center justify-center gap-2">
                        <Plus className="w-4 h-4" /> Planifier
                    </button>
                </form>

                <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div className="flex gap-1.5">
                            {[
                                { id: 'day', label: 'Jour' },
                                { id: 'week', label: 'Semaine (7j)' },
                                { id: 'all', label: 'Tout' },
                            ].map((m) => (
                                <button
                                    key={m.id}
                                    onClick={() => setViewMode(m.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${viewMode === m.id ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                        <input
                            type="date"
                            value={filterDate}
                            onChange={(e) => setFilterDate(e.target.value)}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                        />
                    </div>

                    {visibleTasks.length === 0 ? (
                        <p className="text-sm text-slate-500 py-8 text-center">Aucune activité sur cette période.</p>
                    ) : (
                        <div className="space-y-3">
                            {visibleTasks.map((t) => (
                                <div key={t.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <p className={`text-sm font-medium break-words ${t.status === 'done' ? 'line-through text-slate-400' : ''}`}>
                                            {t.title}
                                        </p>
                                        <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                                            <Clock className="w-3 h-3 shrink-0" /> <span>{t.scheduled_date}</span> {t.start_time ? <span>· {t.start_time.slice(0, 5)}</span> : ''} <span>· {t.type} · Priorité {t.priority}</span>
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        {t.status !== 'done' && (
                                            <>
                                                <button
                                                    onClick={() => router.patch(`/planning/${t.id}/status`, { status: 'done' }, { preserveScroll: true })}
                                                    className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                                                    title="Marquer terminée"
                                                >
                                                    <CheckCircle2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => router.patch(`/planning/${t.id}/status`, { status: 'postponed' }, { preserveScroll: true })}
                                                    className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                                                    title="Reporter à demain"
                                                >
                                                    <ArrowRightCircle className="w-4 h-4" />
                                                </button>
                                            </>
                                        )}
                                        <button
                                            onClick={() => router.delete(`/planning/${t.id}`, { preserveScroll: true })}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
