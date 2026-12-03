import { Head, useForm, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Download, Save } from 'lucide-react';

export default function SettingsIndex({ profile }) {
    const { auth } = usePage().props;

    const form = useForm({
        name: auth?.user?.name || '',
        currency: profile?.currency || 'FCFA',
        dark_mode: Boolean(profile?.dark_mode),
        profession_goal: profile?.profession_goal || '',
        study_level: profile?.study_level || '',
        location: profile?.location || '',
        daily_availability_hours: profile?.daily_availability_hours || 4,
        bio: profile?.bio || '',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post('/settings');
    };

    return (
        <AppLayout title="Paramètres & Export">
            <Head title="Paramètres" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={submit} className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
                    <h2 className="font-semibold text-base">Profil & Préférences</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium mb-1">Nom complet</label>
                            <input
                                type="text"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Devise principale</label>
                            <select
                                value={form.data.currency}
                                onChange={(e) => form.setData('currency', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            >
                                <option value="FCFA">FCFA (Franc CFA)</option>
                                <option value="EUR">EUR (€)</option>
                                <option value="USD">USD ($)</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium mb-1">Objectif professionnel</label>
                            <input
                                type="text"
                                placeholder="Ex: Data Engineer & IA"
                                value={form.data.profession_goal}
                                onChange={(e) => form.setData('profession_goal', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Niveau d'études</label>
                            <input
                                type="text"
                                placeholder="Ex: Licence 3 Génie Logiciel"
                                value={form.data.study_level}
                                onChange={(e) => form.setData('study_level', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Disponibilité (h/jour)</label>
                            <input
                                type="number"
                                min="1"
                                max="16"
                                value={form.data.daily_availability_hours}
                                onChange={(e) => form.setData('daily_availability_hours', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium mb-1">Localisation</label>
                        <input
                            type="text"
                            placeholder="Ex: Douala, Cameroun"
                            value={form.data.location}
                            onChange={(e) => form.setData('location', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                    </div>

                    <button type="submit" disabled={form.processing} className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2">
                        <Save className="w-4 h-4" /> Enregistrer les paramètres
                    </button>
                </form>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 h-fit">
                    <h3 className="font-semibold text-base">Sécurité & Sauvegarde</h3>
                    <p className="text-sm text-slate-500">
                        Téléchargez à tout moment une copie complète de toutes vos données personnelles (finances, objectifs, tâches, journal, compétences) au format JSON.
                    </p>
                    <a
                        href="/settings/export"
                        className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2"
                    >
                        <Download className="w-4 h-4" /> Exporter mes données (JSON)
                    </a>
                </div>
            </div>
        </AppLayout>
    );
}
