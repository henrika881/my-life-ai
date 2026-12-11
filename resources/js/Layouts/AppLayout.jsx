import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    Wallet,
    Target,
    Calendar,
    BookOpen,
    Award,
    Bot,
    Compass,
    Bell,
    Settings,
    LogOut,
    Menu,
    X,
    Sun,
    Moon,
    Sparkles,
    Send,
    Download,
} from 'lucide-react';

const NAV_ITEMS = [
    { label: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Mes finances', href: '/finances', icon: Wallet },
    { label: 'Mes objectifs', href: '/goals', icon: Target },
    { label: 'Mon planning', href: '/planning', icon: Calendar },
    { label: 'Mon journal', href: '/journal', icon: BookOpen },
    { label: 'Compétences & Projets', href: '/skills', icon: Award },
    { label: 'Assistant IA', href: '/assistant', icon: Bot },
    { label: 'Opportunités', href: '/opportunities', icon: Compass },
    { label: 'Notifications', href: '/notifications', icon: Bell },
    { label: 'Paramètres', href: '/settings', icon: Settings },
];

export default function AppLayout({ title, children }) {
    const { auth, unreadNotificationsCount, flash } = usePage().props;
    const currentUrl = usePage().url;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
    const [quickPrompt, setQuickPrompt] = useState('');
    const [darkMode, setDarkMode] = useState(Boolean(auth?.user?.profile?.dark_mode));
    const [easyMode, setEasyMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('mylife_easy_mode') === '1';
        }
        return false;
    });
    const [installPrompt, setInstallPrompt] = useState(null);
    const [isStandalone, setIsStandalone] = useState(false);

    useEffect(() => {
        document.documentElement.classList.toggle('easy-mode', easyMode);
        if (typeof window !== 'undefined') {
            localStorage.setItem('mylife_easy_mode', easyMode ? '1' : '0');
        }
    }, [easyMode]);

    useEffect(() => {
        const standalone = window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
        setIsStandalone(Boolean(standalone));

        const handler = (e) => {
            e.preventDefault();
            setInstallPrompt(e);
        };
        window.addEventListener('beforeinstallprompt', handler);
        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    const handleInstallPwa = async () => {
        if (installPrompt) {
            installPrompt.prompt();
            await installPrompt.userChoice;
            setInstallPrompt(null);
        } else {
            alert("Pour installer MY LIFE AI sur votre téléphone :\n• Android (Chrome/Edge) : menu ⋮ → « Installer l'application ».\n• iPhone (Safari) : bouton Partager → « Sur l'écran d'accueil ».");
        }
    };

    useEffect(() => {
        document.documentElement.classList.toggle('dark', darkMode);
    }, [darkMode]);

    const handleToggleTheme = () => {
        setDarkMode((prev) => !prev);
        router.post('/settings/dark-mode', {}, { preserveScroll: true, preserveState: true });
    };

    const handleQuickAiSubmit = (e) => {
        e.preventDefault();
        if (!quickPrompt.trim()) return;
        router.post('/assistant/send', { message: quickPrompt }, {
            onSuccess: () => {
                setQuickPrompt('');
                setAiDrawerOpen(false);
            },
        });
    };

    return (
        <div className="min-h-screen flex overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                    <Link href="/dashboard" className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shadow-sm">
                            <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                            <span className="font-semibold text-sm tracking-tight block">MY LIFE AI</span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 block -mt-0.5">Centre Personnel</span>
                        </div>
                    </Link>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = currentUrl.startsWith(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setSidebarOpen(false)}
                                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                    active
                                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                                }`}
                            >
                                <span className="flex items-center gap-3">
                                    <Icon className="w-4 h-4 shrink-0" />
                                    {item.label}
                                </span>
                                {item.href === '/notifications' && unreadNotificationsCount > 0 && (
                                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-rose-500 text-white">
                                        {unreadNotificationsCount}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    {!isStandalone && (
                        <button
                            type="button"
                            onClick={handleInstallPwa}
                            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 dark:text-blue-300 text-xs font-medium transition-colors"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Installer l&apos;app (PWA)
                        </button>
                    )}
                    <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                        <p className="text-xs font-semibold truncate">{auth?.user?.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{auth?.user?.email}</p>
                    </div>
                    <button
                        onClick={() => router.post('/logout')}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                        Déconnexion
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <h1 className="text-lg font-semibold tracking-tight truncate">{title}</h1>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            onClick={() => setAiDrawerOpen(true)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-xs transition-colors"
                        >
                            <Bot className="w-4 h-4" />
                            <span className="hidden sm:inline">Demander à l'IA</span>
                        </button>

                        <Link
                            href="/notifications"
                            className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Notifications"
                        >
                            <Bell className="w-4 h-4" />
                            {unreadNotificationsCount > 0 && (
                                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center font-bold">
                                    {unreadNotificationsCount}
                                </span>
                            )}
                        </Link>

                        <button
                            type="button"
                            onClick={() => setEasyMode((prev) => !prev)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                                easyMode
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                            title="Agrandir le texte (Mode Facile)"
                        >
                            A+
                        </button>

                        <button
                            onClick={handleToggleTheme}
                            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Mode clair / sombre"
                        >
                            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                        </button>
                    </div>
                </header>

                {/* Flash alerts */}
                {(flash?.success || flash?.error) && (
                    <div className="px-4 sm:px-6 pt-4">
                        {flash.success && (
                            <div className="px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200 text-sm">
                                {flash.success}
                            </div>
                        )}
                        {flash.error && (
                            <div className="px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200 text-sm">
                                {flash.error}
                            </div>
                        )}
                    </div>
                )}

                <main className="flex-1 p-4 pb-24 sm:p-6 lg:pb-6 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>

            {/* Mobile Bottom Navigation Bar (gros boutons clairs pour téléphone & seniors) */}
            <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 h-16 px-1">
                {[
                    { label: 'Accueil', href: '/dashboard', icon: LayoutDashboard },
                    { label: 'Assistant', href: '/assistant', icon: Bot },
                    { label: 'Finances', href: '/finances', icon: Wallet },
                    { label: 'Planning', href: '/planning', icon: Calendar },
                ].map((tab) => {
                    const Icon = tab.icon;
                    const active = currentUrl.startsWith(tab.href);
                    return (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                                active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            <Icon className="w-5 h-5" />
                            <span>{tab.label}</span>
                        </Link>
                    );
                })}
                <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400"
                >
                    <Menu className="w-5 h-5" />
                    <span>Menu</span>
                </button>
            </nav>

            {/* Quick AI Drawer accessible from every page */}
            {aiDrawerOpen && (
                <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
                    <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
                        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Bot className="w-5 h-5 text-blue-600" />
                                <h2 className="font-semibold text-sm">Assistant Personnel MY LIFE AI</h2>
                            </div>
                            <button
                                onClick={() => setAiDrawerOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-4 flex-1 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                            <p>Posez une question ou demandez une analyse basée sur vos vraies données :</p>
                            <div className="space-y-2">
                                {[
                                    'Analyse mes dépenses du mois et mon solde.',
                                    'Fais-moi le bilan de cette semaine.',
                                    'Je veux devenir Data Engineer. Propose-moi un programme.',
                                    'Aide-moi à organiser ma journée de demain.',
                                ].map((suggestion) => (
                                    <button
                                        key={suggestion}
                                        type="button"
                                        onClick={() => setQuickPrompt(suggestion)}
                                        className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs transition-colors"
                                    >
                                        « {suggestion} »
                                    </button>
                                ))}
                            </div>
                        </div>
                        <form onSubmit={handleQuickAiSubmit} className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                            <input
                                type="text"
                                value={quickPrompt}
                                onChange={(e) => setQuickPrompt(e.target.value)}
                                placeholder="Écrivez à votre assistant..."
                                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                                type="submit"
                                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium flex items-center gap-1.5"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
