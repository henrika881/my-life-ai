import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Award, FolderGit2, Trash2, AlertCircle } from 'lucide-react';

export default function SkillsIndex({ userSkills, projects, skillsGap }) {
    const skillForm = useForm({
        name: '',
        category: 'technical',
        current_level: 2,
        target_level: 4,
        proof_notes: '',
    });

    const projectForm = useForm({
        title: '',
        description: '',
        status: 'in_progress',
        github_url: '',
        skill_ids: [],
    });

    const submitSkill = (e) => {
        e.preventDefault();
        skillForm.post('/skills', { onSuccess: () => skillForm.reset('name', 'proof_notes') });
    };

    const submitProject = (e) => {
        e.preventDefault();
        projectForm.post('/skills/projects', { onSuccess: () => projectForm.reset() });
    };

    return (
        <AppLayout title="Compétences & Projets">
            <Head title="Compétences & Projets" />

            {skillsGap.length > 0 && (
                <div className="mb-6 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4">
                    <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-2 mb-2">
                        <AlertCircle className="w-4 h-4" /> Écarts de compétences identifiés vers vos objectifs
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {skillsGap.map((g, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-xs">
                                {g.name} : Niveau {g.current} → {g.target}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Skills */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="font-semibold text-sm flex items-center gap-2"><Award className="w-4 h-4 text-blue-600" /> Mes compétences</h3>
                    <form onSubmit={submitSkill} className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                                type="text"
                                required
                                placeholder="Ex: Python, Laravel, SQL..."
                                value={skillForm.data.name}
                                onChange={(e) => skillForm.setData('name', e.target.value)}
                                className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                            <select
                                value={skillForm.data.category}
                                onChange={(e) => skillForm.setData('category', e.target.value)}
                                className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            >
                                <option value="technical">Technique</option>
                                <option value="personal">Personnelle</option>
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs">
                                Niveau actuel (1-5)
                                <input
                                    type="number"
                                    min="1"
                                    max="5"
                                    value={skillForm.data.current_level}
                                    onChange={(e) => skillForm.setData('current_level', e.target.value)}
                                    className="w-full mt-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm"
                                />
                            </label>
                            <label className="text-xs">
                                Niveau visé (1-5)
                                <input
                                    type="number"
                                    min="1"
                                    max="5"
                                    value={skillForm.data.target_level}
                                    onChange={(e) => skillForm.setData('target_level', e.target.value)}
                                    className="w-full mt-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm"
                                />
                            </label>
                        </div>
                        <input
                            type="text"
                            placeholder="Preuve / Réalisation associée..."
                            value={skillForm.data.proof_notes}
                            onChange={(e) => skillForm.setData('proof_notes', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                        <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
                            Enregistrer la compétence
                        </button>
                    </form>

                    <div className="space-y-2.5">
                        {userSkills.map((us) => (
                            <div key={us.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium">{us.skill?.name}</p>
                                    <p className="text-xs text-slate-500">
                                        Niveau {us.current_level}/5 (cible {us.target_level}/5) {us.proof_notes ? `· ${us.proof_notes}` : ''}
                                    </p>
                                </div>
                                <button onClick={() => router.delete(`/skills/${us.id}`)} className="text-slate-400 hover:text-rose-600">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Projects */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="font-semibold text-sm flex items-center gap-2"><FolderGit2 className="w-4 h-4 text-emerald-600" /> Mes projets</h3>
                    <form onSubmit={submitProject} className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <input
                            type="text"
                            required
                            placeholder="Nom du projet"
                            value={projectForm.data.title}
                            onChange={(e) => projectForm.setData('title', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                        <textarea
                            rows={2}
                            placeholder="Description..."
                            value={projectForm.data.description}
                            onChange={(e) => projectForm.setData('description', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                                value={projectForm.data.status}
                                onChange={(e) => projectForm.setData('status', e.target.value)}
                                className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            >
                                <option value="idea">Idée</option>
                                <option value="in_progress">En cours</option>
                                <option value="completed">Terminé</option>
                                <option value="paused">En pause</option>
                            </select>
                            <input
                                type="url"
                                placeholder="URL GitHub (optionnel)"
                                value={projectForm.data.github_url}
                                onChange={(e) => projectForm.setData('github_url', e.target.value)}
                                className="w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                            />
                        </div>
                        <button type="submit" className="w-full py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">
                            Ajouter le projet
                        </button>
                    </form>

                    <div className="space-y-2.5">
                        {projects.map((p) => (
                            <div key={p.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium">{p.title} <span className="text-xs text-slate-500">({p.status})</span></p>
                                    {p.description && <p className="text-xs text-slate-500">{p.description}</p>}
                                </div>
                                <button onClick={() => router.delete(`/skills/projects/${p.id}`)} className="text-slate-400 hover:text-rose-600">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
