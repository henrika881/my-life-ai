import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Compass, ExternalLink, Trash2, Sparkles, Send, Globe2, MapPin, CheckCircle2, Mail } from 'lucide-react';

export default function OpportunitiesIndex({ opportunities }) {
    const [scopeFilter, setScopeFilter] = useState('all');
    const [drafts, setDrafts] = useState({});
    const [generatingId, setGeneratingId] = useState(null);
    const [applyingId, setApplyingId] = useState(null);
    const [importing, setImporting] = useState(false);

    const importPublicOffers = () => {
        setImporting(true);
        router.post('/opportunities/import-public', {}, {
            preserveScroll: true,
            onFinish: () => setImporting(false),
        });
    };

    const form = useForm({
        title: '',
        organization: '',
        category: 'internship',
        scope: 'national',
        location_label: '',
        contact_email: '',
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

    const generateApplication = (opp) => {
        setGeneratingId(opp.id);
        router.post(
            `/opportunities/${opp.id}/generate-application`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setGeneratingId(null),
            }
        );
    };

    const confirmAndApply = (opp) => {
        const letter = drafts[opp.id] ?? opp.generated_cover_letter ?? '';
        setApplyingId(opp.id);
        router.post(
            `/opportunities/${opp.id}/apply`,
            { cover_letter: letter },
            {
                preserveScroll: true,
                onFinish: () => setApplyingId(null),
            }
        );
    };

    const filteredOpportunities = opportunities.filter((opp) => {
        if (scopeFilter === 'all') return true;
        return (opp.scope || 'national') === scopeFilter;
    });

    return (
        <AppLayout title="Opportunités &amp; Veille">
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                            value={form.data.category}
                            onChange={(e) => form.setData('category', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        >
                            <option value="internship">Stage</option>
                            <option value="training">Formation</option>
                            <option value="scholarship">Bourse</option>
                            <option value="contest">Concours</option>
                            <option value="freelance">Mission Freelance</option>
                            <option value="job">Emploi</option>
                        </select>
                        <select
                            value={form.data.scope}
                            onChange={(e) => form.setData('scope', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        >
                            <option value="national">National</option>
                            <option value="international">International</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                            type="text"
                            placeholder="Pays / Ville / Remote"
                            value={form.data.location_label}
                            onChange={(e) => form.setData('location_label', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                        <input
                            type="date"
                            value={form.data.deadline}
                            onChange={(e) => form.setData('deadline', e.target.value)}
                            className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                    </div>
                    <input
                        type="email"
                        placeholder="Email de candidature (optionnel, pour envoi direct)"
                        value={form.data.contact_email}
                        onChange={(e) => form.setData('contact_email', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <textarea
                        rows={2}
                        placeholder="Description &amp; compétences demandées..."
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
                        Enregistrer &amp; Analyser
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                Portée ({filteredOpportunities.length}) :
                            </span>
                            <div className="flex items-center gap-1.5">
                                {[
                                    { id: 'all', label: 'Toutes' },
                                    { id: 'national', label: 'National' },
                                    { id: 'international', label: 'International' },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setScopeFilter(tab.id)}
                                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                                            scopeFilter === tab.id
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <button
                            type="button"
                            disabled={importing}
                            onClick={importPublicOffers}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium disabled:opacity-50"
                        >
                            <Globe2 className="w-3.5 h-3.5" />
                            {importing ? 'Recherche en cours...' : 'Importer offres publiques'}
                        </button>
                    </div>

                    {filteredOpportunities.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                            Aucune opportunité enregistrée dans cette vue. Ajoutez des offres vérifiées pour recevoir des alertes proactives et générer vos candidatures IA.
                        </div>
                    ) : (
                        filteredOpportunities.map((opp) => {
                            const currentLetter = drafts[opp.id] ?? opp.generated_cover_letter ?? '';
                            const isInternational = (opp.scope || 'national') === 'international';
                            return (
                                <div key={opp.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                                    {opp.category}
                                                </span>
                                                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md ${
                                                    isInternational
                                                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                                                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                                }`}>
                                                    {isInternational ? <Globe2 className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                                                    {isInternational ? 'International' : 'National'}
                                                </span>
                                                {opp.applied_at && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                                        <CheckCircle2 className="w-3 h-3" /> Postulé
                                                    </span>
                                                )}
                                            </div>
                                            <h4 className="font-semibold text-base mt-1.5">{opp.title}</h4>
                                            <p className="text-xs text-slate-500">
                                                {opp.organization || 'Organisme non précisé'}
                                                {opp.location_label ? ` · ${opp.location_label}` : ''}
                                                {opp.deadline ? ` · Limite : ${opp.deadline}` : ''}
                                            </p>
                                            {opp.contact_email && (
                                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                                    <Mail className="w-3 h-3" /> {opp.contact_email}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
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

                                    {/* Zone candidature assistée par IA */}
                                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={generatingId === opp.id}
                                                onClick={() => generateApplication(opp)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 text-xs font-medium disabled:opacity-50"
                                            >
                                                <Sparkles className="w-3.5 h-3.5" />
                                                {generatingId === opp.id ? 'Rédaction IA en cours...' : (currentLetter ? 'Régénérer candidature (IA)' : 'Rédiger candidature (IA)')}
                                            </button>

                                            {currentLetter && (
                                                <button
                                                    type="button"
                                                    disabled={applyingId === opp.id}
                                                    onClick={() => confirmAndApply(opp)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium disabled:opacity-50"
                                                >
                                                    <Send className="w-3.5 h-3.5" />
                                                    {applyingId === opp.id ? 'Envoi...' : (opp.contact_email ? 'Confirmer &amp; Envoyer par email' : 'Confirmer &amp; Marquer postulé')}
                                                </button>
                                            )}
                                        </div>

                                        {currentLetter && (
                                            <textarea
                                                rows={5}
                                                value={currentLetter}
                                                onChange={(e) => setDrafts((prev) => ({ ...prev, [opp.id]: e.target.value }))}
                                                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs leading-relaxed"
                                            />
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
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
                            );
                        })
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
