import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Compass, ExternalLink, Trash2 } from 'lucide-react';

export default function OpportunitiesIndex({ opportunities }) {
    const form = useForm({
        title: '',
        organization: '',
        category: 'internship',
        description: '',
        eligibility: '',
        deadline: '',
        source_url: '',
        status: 'to_review',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post('/opportunities', { onSuccess: () => form.reset() });
    };

    return (
        <AppLayout title="Opportunités & Veille">
            <Head title="Opportunités" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
                    <h3 className="font-semibold text-sm flex items-center gap-2"><Compass className="w-4 h-4 text-blue-600" /> Ajouter une opportunité</h3>
                    <input
                        type="text"
                        required
                        placeholder="Intitulé (Stage Data, Bourse, Concours...)"
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <input
                        type="text"
                        placeholder="Organisme / Entreprise"
                        value={form.data.organization}
                        onChange={(e) => form.setData('organization', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                        <select
                            value={form.data.category}
                            onChange={(e) => form.setData('category', e.target.value)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        >
                            <option value="internship">Stage</option>
                            <option value="training">Formation</option>
                            <option value="scholarship">Bourse</option>
                            <option value="contest">Concours</option>
                            <option value="freelance">Mission Freelance</option>
                            <option value="job">Emploi</option>
                        </select>
                        <input
                            type="date"
                            value={form.data.deadline}
                            onChange={(e) => form.setData('deadline', e.target.value)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                    </div>
                    <textarea
                        rows={2}
                        placeholder="Description & compétences demandées..."
                        value={form.data.description}
                        onChange={(e) => form.setData('description', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <input
                        type="url"
                        placeholder="Lien vers la source officielle (https://...)"
                        value={form.data.source_url}
                        onChange={(e) => form.setData('source_url', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                        Enregistrer & Analyser
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-4">
                    {opportunities.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                            Aucune opportunité enregistrée. Ajoutez des offres vérifiées pour suivre vos candidatures et analyser leur pertinence.
                        </div>
                    ) : (
                        opportunities.map((opp) => (
                            <div key={opp.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2.5">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                            {opp.category}
                                        </span>
                                        <h4 className="font-semibold text-base mt-1">{opp.title}</h4>
                                        <p className="text-xs text-slate-500">{opp.organization || 'Organisme non précisé'} {opp.deadline ? `· Limite : ${opp.deadline}` : ''}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {opp.ai_match_score && (
                                            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-semibold">
                                                Pertinence {opp.ai_match_score}%
                                            </span>
                                        )}
                                        <button onClick={() => router.delete(`/opportunities/${opp.id}`)} className="text-slate-400 hover:text-rose-600">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                {opp.description && <p className="text-sm text-slate-600 dark:text-slate-300">{opp.description}</p>}
                                {opp.ai_analysis && <p className="text-xs text-blue-600 dark:text-blue-400">{opp.ai_analysis}</p>}
                                <div className="flex items-center justify-between pt-2">
                                    <select
                                        value={opp.status}
                                        onChange={(e) => router.patch(`/opportunities/${opp.id}/status`, { status: e.target.value })}
                                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs"
                                    >
                                        <option value="to_review">À consulter</option>
                                        <option value="interesting">Intéressant</option>
                                        <option value="applied">Candidature en cours</option>
                                        <option value="closed">Terminé</option>
                                    </select>
                                    {opp.source_url && (
                                        <a href={opp.source_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                                            Source officielle <ExternalLink className="w-3 h-3" />
                                        </a>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
