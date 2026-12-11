import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Bot, Send, CheckCircle2, Plus, MessageSquare, Mic, MicOff, Volume2, Headphones, Brain, Trash2 } from 'lucide-react';

export default function AssistantIndex({ conversations, activeConversation, memories = [] }) {
    const [prompt, setPrompt] = useState('');
    const [sending, setSending] = useState(false);
    const [listening, setListening] = useState(false);
    const [showMemoryPanel, setShowMemoryPanel] = useState(false);
    const memoryForm = useForm({
        category: 'preference',
        fact: '',
    });

    const submitMemory = (e) => {
        e.preventDefault();
        memoryForm.post('/assistant/memories', {
            preserveScroll: true,
            onSuccess: () => memoryForm.reset('fact'),
        });
    };
    const [handsFree, setHandsFree] = useState(() => {
        if (typeof window !== 'undefined') {
            return new URLSearchParams(window.location.search).get('voice') === '1';
        }
        return false;
    });
    const lastSpokenMessageId = useRef(null);

    const speakText = (text) => {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ''));
        utterance.lang = 'fr-FR';
        window.speechSynthesis.speak(utterance);
    };

    const sendMessage = (text) => {
        const clean = text.trim();
        if (!clean || sending) return;
        setSending(true);
        router.post(
            '/assistant/send',
            {
                conversation_id: activeConversation?.id || null,
                message: clean,
            },
            {
                preserveScroll: true,
                onFinish: () => setSending(false),
                onSuccess: () => setPrompt(''),
            }
        );
    };

    const handleSend = (e) => {
        e.preventDefault();
        sendMessage(prompt);
    };

    const toggleVoiceInput = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert('La dictée vocale nécessite Chrome, Edge ou un navigateur compatible.');
            return;
        }
        if (listening) return;

        const recognition = new SpeechRecognition();
        recognition.lang = 'fr-FR';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        setListening(true);
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            if (handsFree) {
                setPrompt(transcript);
                sendMessage(transcript);
            } else {
                setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
            }
        };
        recognition.onerror = () => setListening(false);
        recognition.onend = () => setListening(false);
        recognition.start();
    };

    // Lecture vocale automatique de la dernière réponse IA en Mode Mains Libres
    useEffect(() => {
        if (!handsFree || !activeConversation?.messages?.length) return;
        const lastMsg = activeConversation.messages[activeConversation.messages.length - 1];
        if (lastMsg.role === 'assistant' && lastMsg.id !== lastSpokenMessageId.current) {
            lastSpokenMessageId.current = lastMsg.id;
            speakText(lastMsg.content);
        }
    }, [handsFree, activeConversation]);

    // Si ouvert avec ?voice=1, démarre l'écoute au chargement
    useEffect(() => {
        if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('voice') === '1') {
            toggleVoiceInput();
        }
    }, []);

    const quickPrompts = [
        'Fais-moi mon briefing proactif du matin : tâches du jour, alertes finances/objectifs et opportunités nationales ou internationales qui correspondent à mon profil.',
        'Analyse mes dépenses du mois et mon solde.',
        'Fais-moi le bilan de cette semaine.',
        'Aide-moi à organiser ma journée de demain.',
    ];

    return (
        <AppLayout title="Assistant IA Personnel">
            <Head title="Assistant IA" />

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 lg:gap-6 min-h-[75vh] lg:h-[calc(100vh-11rem)]">
                {/* Conversations Sidebar */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col max-h-64 lg:max-h-none">
                    <Link
                        href="/assistant"
                        className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 mb-3"
                    >
                        <Plus className="w-3.5 h-3.5" /> Nouvelle discussion
                    </Link>

                    <button
                        type="button"
                        onClick={() => sendMessage('Fais-moi mon briefing proactif du matin : tâches du jour, alertes finances/objectifs et opportunités nationales ou internationales qui correspondent à mon profil.')}
                        disabled={sending}
                        className="w-full py-2 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300 text-xs font-medium flex items-center justify-center gap-1.5 mb-2 transition-colors disabled:opacity-50"
                    >
                        <Bot className="w-3.5 h-3.5" />
                        Briefing Proactif du Matin
                    </button>

                    <button
                        type="button"
                        onClick={() => setHandsFree((prev) => !prev)}
                        className={`w-full py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 mb-2 transition-colors ${
                            handsFree
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        <Headphones className="w-3.5 h-3.5" />
                        Mode Mains Libres : {handsFree ? 'ACTIF' : 'OFF'}
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowMemoryPanel((prev) => !prev)}
                        className={`w-full py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 mb-4 transition-colors ${
                            showMemoryPanel
                                ? 'bg-indigo-50 border-indigo-500 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        <Brain className="w-3.5 h-3.5" />
                        Mémoire IA ({memories.length})
                    </button>

                    <div className="flex-1 overflow-y-auto space-y-1.5">
                        {conversations.map((c) => (
                            <Link
                                key={c.id}
                                href={`/assistant?conversation_id=${c.id}`}
                                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs truncate ${
                                    activeConversation?.id === c.id
                                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-medium'
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{c.title}</span>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Chat Window or Memory Training Panel */}
                <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col overflow-hidden">
                    {showMemoryPanel ? (
                        <div className="flex-1 p-5 overflow-y-auto space-y-5">
                            <div>
                                <h3 className="font-semibold text-base flex items-center gap-2">
                                    <Brain className="w-5 h-5 text-indigo-600" /> Entraînement &amp; Mémoire Personnelle de votre IA
                                </h3>
                                <p className="text-xs text-slate-500 mt-1">
                                    Ajoutez ici vos préférences, habitudes, niveaux ou règles. Votre assistant utilise cette mémoire isolée pour s'adapter à vous à chaque échange (ou dites-lui simplement « Retiens que... »).
                                </p>
                            </div>

                            <form onSubmit={submitMemory} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                <select
                                    value={memoryForm.data.category}
                                    onChange={(e) => memoryForm.setData('category', e.target.value)}
                                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                                >
                                    <option value="preference">Préférence</option>
                                    <option value="habit">Habitude</option>
                                    <option value="learning">Apprentissage / Niveau</option>
                                    <option value="finance_rule">Règle financière</option>
                                    <option value="goal_context">Contexte objectif</option>
                                </select>
                                <input
                                    type="text"
                                    required
                                    placeholder="Ex: Je suis débutant en anglais, libre de 6h à 8h..."
                                    value={memoryForm.data.fact}
                                    onChange={(e) => memoryForm.setData('fact', e.target.value)}
                                    className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                                />
                                <button type="submit" className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium py-2">
                                    + Mémoriser
                                </button>
                            </form>

                            <div className="space-y-2">
                                {memories.length === 0 ? (
                                    <p className="text-sm text-slate-500 py-6 text-center">Aucune mémoire enregistrée pour l'instant.</p>
                                ) : (
                                    memories.map((mem) => (
                                        <div key={mem.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                                            <div>
                                                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                                    {mem.category}
                                                </span>
                                                <p className="text-sm mt-1">{mem.fact}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => router.delete(`/assistant/memories/${mem.id}`, { preserveScroll: true })}
                                                className="text-slate-400 hover:text-rose-600 p-1"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    ) : (
                    <>
                    <div className="flex-1 p-5 overflow-y-auto space-y-4">
                        {!activeConversation || activeConversation.messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-4">
                                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center">
                                    <Bot className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-base">Discutez avec MY LIFE AI (Texte ou Voix)</h3>
                                    <p className="text-sm text-slate-500 mt-1">
                                        Activez le <strong>Mode Mains Libres</strong> : parlez au micro, votre message est envoyé et enregistré automatiquement, et l'IA vous répond à voix haute.
                                    </p>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                                    {quickPrompts.map((q) => (
                                        <button
                                            key={q}
                                            type="button"
                                            onClick={() => setPrompt(q)}
                                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            activeConversation.messages.map((m) => (
                                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div
                                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                                            m.role === 'user'
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                                        }`}
                                    >
                                        {m.content}

                                        {m.role === 'assistant' && (
                                            <div className="mt-2 flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => speakText(m.content)}
                                                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-600"
                                                    title="Écouter la réponse"
                                                >
                                                    <Volume2 className="w-3.5 h-3.5" /> Écouter
                                                </button>
                                            </div>
                                        )}

                                        {m.pending_action_json && (
                                            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                                                <p className="text-xs font-medium mb-2">
                                                    Action proposée : {m.pending_action_json.label}
                                                </p>
                                                {m.action_confirmed ? (
                                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                                        <CheckCircle2 className="w-3.5 h-3.5" /> Action confirmée et appliquée
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => router.post(`/assistant/confirm/${m.id}`)}
                                                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                                                    >
                                                        Confirmer et appliquer
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap sm:flex-nowrap gap-2">
                        <button
                            type="button"
                            onClick={toggleVoiceInput}
                            className={`px-3.5 py-3 min-h-[46px] rounded-xl border text-sm font-medium flex items-center justify-center gap-1.5 ${
                                listening
                                    ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                            title={handsFree ? 'Parler (envoi automatique)' : 'Dicter au micro'}
                        >
                            {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-blue-600" />}
                            <span className="text-xs sm:hidden">{listening ? 'Écoute...' : 'Parler'}</span>
                        </button>
                        <input
                            type="text"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder={handsFree ? 'Mode Mains Libres actif : appuyez sur Parler...' : 'Écrivez ou appuyez sur Parler...'}
                            className="flex-1 min-w-[160px] min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="submit"
                            disabled={sending}
                            className="px-4 py-3 min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-60"
                        >
                            <Send className="w-4 h-4" />
                            <span>{sending ? 'Analyse...' : 'Envoyer'}</span>
                        </button>
                    </form>
                    </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
