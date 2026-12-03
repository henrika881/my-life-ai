import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Bot, Send, CheckCircle2, Plus, MessageSquare, Mic, MicOff, Volume2 } from 'lucide-react';

export default function AssistantIndex({ conversations, activeConversation }) {
    const [prompt, setPrompt] = useState('');
    const [sending, setSending] = useState(false);
    const [listening, setListening] = useState(false);

    const handleSend = (e) => {
        e.preventDefault();
        if (!prompt.trim() || sending) return;
        setSending(true);
        router.post(
            '/assistant/send',
            {
                conversation_id: activeConversation?.id || null,
                message: prompt,
            },
            {
                onFinish: () => setSending(false),
                onSuccess: () => setPrompt(''),
            }
        );
    };

    const toggleVoiceInput = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert('La dictée vocale nécessite un navigateur compatible (Chrome / Edge).');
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
            setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        };
        recognition.onerror = () => setListening(false);
        recognition.onend = () => setListening(false);
        recognition.start();
    };

    const speakText = (text) => {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ''));
        utterance.lang = 'fr-FR';
        window.speechSynthesis.speak(utterance);
    };

    const quickPrompts = [
        'Analyse mes dépenses du mois et mon solde.',
        'Fais-moi le bilan de cette semaine.',
        'Je veux devenir Data Engineer. Construis-moi un programme adapté.',
        'Aide-moi à organiser ma journée de demain.',
    ];

    return (
        <AppLayout title="Assistant IA Personnel">
            <Head title="Assistant IA" />

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-11rem)]">
                {/* Conversations Sidebar */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col">
                    <Link
                        href="/assistant"
                        className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 mb-4"
                    >
                        <Plus className="w-3.5 h-3.5" /> Nouvelle discussion
                    </Link>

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

                {/* Chat Window */}
                <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col overflow-hidden">
                    <div className="flex-1 p-5 overflow-y-auto space-y-4">
                        {!activeConversation || activeConversation.messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-4">
                                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center">
                                    <Bot className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-base">Discutez avec MY LIFE AI (Texte ou Voix)</h3>
                                    <p className="text-sm text-slate-500 mt-1">
                                        Votre assistant consulte vos vraies données (finances, tâches, objectifs, journal) et demande toujours confirmation avant toute modification.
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

                    <form onSubmit={handleSend} className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                        <button
                            type="button"
                            onClick={toggleVoiceInput}
                            className={`px-3 py-2.5 rounded-xl border text-sm flex items-center justify-center ${
                                listening
                                    ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                            title="Dicter au micro"
                        >
                            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </button>
                        <input
                            type="text"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Posez une question ou dictez au micro..."
                            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="submit"
                            disabled={sending}
                            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-60"
                        >
                            <Send className="w-4 h-4" />
                            <span>{sending ? 'Analyse...' : 'Envoyer'}</span>
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
