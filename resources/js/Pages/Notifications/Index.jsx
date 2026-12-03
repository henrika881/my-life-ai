import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';

export default function NotificationsIndex({ notifications }) {
    return (
        <AppLayout title="Notifications & Rappels">
            <Head title="Notifications" />

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <h2 className="font-semibold text-base flex items-center gap-2">
                        <Bell className="w-4 h-4 text-blue-600" /> Centre de notifications
                    </h2>
                    <div className="flex gap-2">
                        <button
                            onClick={() => router.post('/notifications/scan')}
                            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                            <RefreshCw className="w-3.5 h-3.5" /> Analyser mes alertes
                        </button>
                        <button
                            onClick={() => router.post('/notifications/read-all')}
                            className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium flex items-center gap-1.5"
                        >
                            <CheckCheck className="w-3.5 h-3.5" /> Tout marquer lu
                        </button>
                    </div>
                </div>

                {notifications.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                        Aucune notification. Cliquez sur « Analyser mes alertes » pour vérifier vos tâches, budgets et échéances.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {notifications.map((n) => (
                            <div
                                key={n.id}
                                className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                                    n.read_at
                                        ? 'border-slate-100 dark:border-slate-800 opacity-70'
                                        : 'border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20'
                                }`}
                            >
                                <div>
                                    <p className="text-sm font-semibold">{n.title}</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.body}</p>
                                    {n.action_url && (
                                        <Link href={n.action_url} className="inline-block text-xs text-blue-600 hover:underline mt-2">
                                            Voir le module concerné →
                                        </Link>
                                    )}
                                </div>
                                {!n.read_at && (
                                    <button
                                        onClick={() => router.patch(`/notifications/${n.id}/read`)}
                                        className="text-xs text-blue-600 hover:underline shrink-0"
                                    >
                                        Marquer lu
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
