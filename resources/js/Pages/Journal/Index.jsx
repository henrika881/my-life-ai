import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { BookOpen, Sparkles, Trash2 } from 'lucide-react';

export default function JournalIndex({ journals, today, aiReport }) {
    const [generating, setGenerating] = useState(false);

    const form = useForm({
        entry_date: today,
        activities_done: '',
        time_spent_minutes: 120,
        learned: '',
        difficulties: '',
        projects_worked: '',
        skills_developed: '',
        results: '',
        improvements: '',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post('/journal', { onSuccess: () => form.reset('activities_done', 'learned', 'difficulties', 'results', 'improvements') });
    };

    const requestAiReport = (period) => {
        setGenerating(true);
        router.post('/journal/ai-report', { period }, {
            preserveScroll: true,
            onFinish: () => setGenerating(false),
        });
    };

    return (
        <AppLayout title="Mon journal personnel">
            <Head title="Mon journal" />

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <div>
                    <h2 className="font-semibold text-sm">Bilans automatiques par l'IA</h2>
                    <p className="text-xs text-slate-500">Synthèse basée uniquement sur vos journaux réellement enregistrés.</p>
                </div>
                <div className="flex gap-2">
                    <button
                        type="button"
                        disabled={generating}
                        onClick={() => requestAiReport('week')}
                        className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                        <Sparkles className="w-3.5 h-3.5" /> {generating ? 'Analyse...' : 'Bilan 7 jours'}
                    </button>
                    <button
                        type="button"
                        disabled={generating}
                        onClick={() => requestAiReport('month')}
                        className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
                    >
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Bilan 30 jours
                    </button>
                </div>
            </div>

            {aiReport && (
                <div className="mb-6 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/30 border border-blue-200 dark:border-blue-900 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-blue-800 dark:text-blue-200 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4" /> Bilan IA ({aiReport.period})
                        </span>
                        <span className="text-[11px] text-slate-500">{aiReport.generated_at}</span>
                    </div>
                    <p className="text-sm whitespace-pre-line text-slate-800 dark:text-slate-100">{aiReport.content}</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
                    <h3 className="font-semibold text-sm flex items-center gap-2"><BookOpen className="w-4 h-4 text-blue-600" /> Bilan quotidien</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                            type="date"
                            required
                            value={form.data.entry_date}
                            onChange={(e) => form.setData('entry_date', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                        <input
                            type="number"
                            min="0"
                            placeholder="Minutes travaillées"
                            value={form.data.time_spent_minutes}
                            onChange={(e) => form.setData('time_spent_minutes', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                    </div>

                    <textarea
                        rows={3}
                        required
                        placeholder="Ce que j'ai fait aujourd'hui..."
                        value={form.data.activities_done}
                        onChange={(e) => form.setData('activities_done', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <textarea
                        rows={2}
                        placeholder="Ce que j'ai appris..."
                        value={form.data.learned}
                        onChange={(e) => form.setData('learned', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <textarea
                        rows={2}
                        placeholder="Difficultés rencontrées..."
                        value={form.data.difficulties}
                        onChange={(e) => form.setData('difficulties', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <input
                        type="text"
                        placeholder="Projets travaillés"
                        value={form.data.projects_worked}
                        onChange={(e) => form.setData('projects_worked', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <input
                        type="text"
                        placeholder="Compétences développées"
                        value={form.data.skills_developed}
                        onChange={(e) => form.setData('skills_developed', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <textarea
                        rows={2}
                        placeholder="Ce que je dois améliorer..."
                        value={form.data.improvements}
                        onChange={(e) => form.setData('improvements', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />

                    <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                        Enregistrer la journée
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-4">
                    {journals.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                            Aucune entrée de journal enregistrée.
                        </div>
                    ) : (
                        journals.map((j) => (
                            <div key={j.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-blue-600">{j.entry_date} · {Math.round((j.time_spent_minutes / 60) * 10) / 10}h</span>
                                    <button onClick={() => router.delete(`/journal/${j.id}`)} className="text-slate-400 hover:text-rose-600">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                                <p className="text-sm font-medium">{j.activities_done}</p>
                                {j.learned && <p className="text-xs text-slate-600 dark:text-slate-400"><strong>Appris :</strong> {j.learned}</p>}
                                {j.difficulties && <p className="text-xs text-rose-600 dark:text-rose-400"><strong>Difficultés :</strong> {j.difficulties}</p>}
                                {j.ai_summary && (
                                    <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-2">
                                        <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                        <span>{j.ai_summary}</span>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
