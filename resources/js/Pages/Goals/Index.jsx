import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Plus, Trash2, Pencil, CheckSquare, Square, Target, Sparkles } from 'lucide-react';

export default function GoalsIndex({ goals }) {
    const [newStepText, setNewStepText] = useState({});
    const [editingGoalId, setEditingGoalId] = useState(null);
    const form = useForm({
        title: '',
        description: '',
        category: 'professional',
        horizon: 'medium',
        priority: 'high',
        due_date: '',
        status: 'in_progress',
        steps: [],
    });

    const submit = (e) => {
        e.preventDefault();
        if (editingGoalId) {
            form.put(`/goals/${editingGoalId}`, {
                onSuccess: () => {
                    setEditingGoalId(null);
                    form.reset();
                },
            });
        } else {
            form.post('/goals', { onSuccess: () => form.reset() });
        }
    };

    const startEditGoal = (goal) => {
        setEditingGoalId(goal.id);
        form.setData({
            title: goal.title,
            description: goal.description || '',
            category: goal.category,
            horizon: goal.horizon,
            priority: goal.priority,
            due_date: goal.due_date || '',
            status: goal.status,
            steps: [],
        });
    };

    const handleAddStep = (goalId) => {
        const title = (newStepText[goalId] || '').trim();
        if (!title) return;
        router.post(`/goals/${goalId}/steps`, { title }, {
            preserveScroll: true,
            onSuccess: () => setNewStepText((prev) => ({ ...prev, [goalId]: '' })),
        });
    };

    return (
        <AppLayout title="Mes objectifs">
            <Head title="Mes objectifs" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Create Goal */}
                <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold text-sm flex items-center gap-2"><Target className="w-4 h-4 text-blue-600 shrink-0" /> Nouvel objectif</h3>
                        <button
                            type="button"
                            onClick={() => router.post('/assistant/send', { message: 'Je veux devenir Data Engineer. Construis-moi un programme adapté avec des étapes.' })}
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        >
                            <Sparkles className="w-3.5 h-3.5" /> Générer via l&apos;IA
                        </button>
                    </div>

                    <input
                        type="text"
                        required
                        placeholder="Ex: Devenir Data Engineer"
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />

                    <textarea
                        rows={2}
                        placeholder="Description / motivation..."
                        value={form.data.description}
                        onChange={(e) => form.setData('description', e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                            value={form.data.category}
                            onChange={(e) => form.setData('category', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        >
                            <option value="professional">Professionnel</option>
                            <option value="academic">Académique</option>
                            <option value="financial">Financier</option>
                            <option value="technical">Technique</option>
                            <option value="personal">Personnel</option>
                        </select>
                        <select
                            value={form.data.horizon}
                            onChange={(e) => form.setData('horizon', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        >
                            <option value="short">Court terme</option>
                            <option value="medium">Moyen terme</option>
                            <option value="long">Long terme</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                            value={form.data.priority}
                            onChange={(e) => form.setData('priority', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        >
                            <option value="high">Priorité Haute</option>
                            <option value="medium">Priorité Moyenne</option>
                            <option value="low">Priorité Basse</option>
                        </select>
                        <input
                            type="date"
                            value={form.data.due_date}
                            onChange={(e) => form.setData('due_date', e.target.value)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                    </div>

                    <div className="flex gap-2">
                        <button type="submit" disabled={form.processing} className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium flex items-center justify-center gap-2">
                            <Plus className="w-4 h-4" /> {editingGoalId ? 'Mettre à jour' : "Créer l'objectif"}
                        </button>
                        {editingGoalId && (
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingGoalId(null);
                                    form.reset();
                                }}
                                className="px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                            >
                                Annuler
                            </button>
                        )}
                    </div>
                </form>

                {/* Goals List */}
                <div className="lg:col-span-2 space-y-4">
                    {goals.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                            Aucun objectif enregistré. Créez un objectif ou demandez à l'Assistant IA de vous bâtir un plan d'action !
                        </div>
                    ) : (
                        goals.map((goal) => (
                            <div key={goal.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                                {goal.category}
                                            </span>
                                            <span className="text-[11px] text-slate-500">Priorité {goal.priority} · {goal.horizon}</span>
                                            {goal.due_date && <span className="text-[11px] text-slate-500">Échéance : {goal.due_date}</span>}
                                        </div>
                                        <h3 className="font-semibold text-base">{goal.title}</h3>
                                        {goal.description && <p className="text-sm text-slate-500 mt-1">{goal.description}</p>}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => startEditGoal(goal)} className="text-slate-400 hover:text-blue-600 p-1" title="Modifier">
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button onClick={() => router.delete(`/goals/${goal.id}`)} className="text-slate-400 hover:text-rose-600 p-1" title="Supprimer">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="text-slate-500">Progression</span>
                                        <span className="font-semibold text-blue-600">{goal.progress}%</span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                                        <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${goal.progress}%` }} />
                                    </div>
                                </div>

                                {/* Steps */}
                                <div className="mt-4 space-y-2">
                                    {goal.steps?.map((step) => (
                                        <div key={step.id} className="flex items-center justify-between text-sm py-1.5 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                            <button
                                                onClick={() => router.patch(`/goals/steps/${step.id}/toggle`, {}, { preserveScroll: true })}
                                                className="flex items-center gap-2.5 text-left"
                                            >
                                                {step.is_completed ? (
                                                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                                                ) : (
                                                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                                                )}
                                                <span className={step.is_completed ? 'line-through text-slate-400' : ''}>{step.title}</span>
                                            </button>
                                            <button
                                                onClick={() => router.delete(`/goals/steps/${step.id}`, { preserveScroll: true })}
                                                className="text-slate-400 hover:text-rose-600"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))}

                                    <div className="flex gap-2 pt-2">
                                        <input
                                            type="text"
                                            placeholder="Ajouter une étape..."
                                            value={newStepText[goal.id] || ''}
                                            onChange={(e) => setNewStepText((prev) => ({ ...prev, [goal.id]: e.target.value }))}
                                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddStep(goal.id))}
                                            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleAddStep(goal.id)}
                                            className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-medium"
                                        >
                                            + Étape
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
