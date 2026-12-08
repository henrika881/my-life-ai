<?php

namespace App\Services\AI;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class AssistantService
{
    public function __construct(private ContextBuilderService $contextBuilder)
    {
    }

    /**
     * Retourne ['content' => string, 'pending_action' => array|null]
     */
    public function reply(User $user, string $prompt, array $history = []): array
    {
        $context = $this->contextBuilder->build($user);
        $apiKey = config('ai.api_key');
        $provider = config('ai.provider', 'gemini');

        // Détection d'actions structurées nécessitant confirmation utilisateur
        $pendingAction = $this->detectProposedAction($prompt, $context);

        if (! empty($apiKey)) {
            $llmReply = $this->callExternalLlm($provider, $apiKey, $prompt, $context, $history);
            if ($llmReply !== null) {
                [$cleanReply, $aiAction] = $this->extractTaggedAction($llmReply);
                return [
                    'content' => $cleanReply,
                    'pending_action' => $pendingAction ?? $aiAction,
                ];
            }
        }

        // Moteur analytique local fondé 100% sur les données réelles de l'utilisateur
        return [
            'content' => $this->buildGroundedLocalResponse($prompt, $context, $pendingAction),
            'pending_action' => $pendingAction,
        ];
    }

    private function callExternalLlm(string $provider, string $apiKey, string $prompt, array $context, array $history): ?string
    {
        $systemPrompt = "Tu es MY LIFE AI, l'assistant personnel humain, proactif et bienveillant de {$context['user_name']}. "
            . "Tu parles comme un véritable assistant humain : chaleureux, clair, concret et orienté action. "
            . "RÈGLE ABSOLUE : N'invente JAMAIS de chiffres, de tâches, d'offres ou d'informations absentes du contexte JSON ci-dessous. "
            . "Si une donnée manque, dis-le clairement. Devise : {$context['currency']}. "
            . "Tiens toujours compte de `personal_memories`, `skills`, `study_level`, `location` et `projects` pour personnaliser tes réponses. "
            . "PROACTIVITÉ OPPORTUNITÉS : Regarde toujours `open_opportunities` dans le contexte JSON. Si des offres nationales ou internationales correspondent au profil (ou ont un `ai_match_score` >= 55 ou une date limite proche), signale-le proactivement à l'utilisateur, mentionne leur portée (national/international) et propose-lui d'aller dans Opportunités pour générer sa lettre de motivation IA et postuler en un clic (sans jamais prétendre avoir postulé sans son clic de confirmation). "
            . "Si l'utilisateur te révèle une information durable importante sur lui (préférence, habitude, niveau scolaire/langue, règle financière, objectif), tu peux proposer de la mémoriser en ajoutant tout à la fin de ta réponse : [ACTION:MEMORY|preference|texte court à retenir].\n\n"
            . "CONTEXTE RÉEL DE L'UTILISATEUR :\n" . json_encode($context, JSON_UNESCAPED_UNICODE);

        $verifyOption = app()->environment('local') ? false : true;

        try {
            if ($provider === 'openai') {
                $messages = [['role' => 'system', 'content' => $systemPrompt]];
                foreach (array_slice($history, -8) as $msg) {
                    $messages[] = ['role' => $msg['role'], 'content' => $msg['content']];
                }
                $messages[] = ['role' => 'user', 'content' => $prompt];

                $response = Http::connectTimeout(30)
                    ->timeout(60)
                    ->withOptions(['verify' => $verifyOption, 'force_ip_resolve' => 'v4'])
                    ->withToken($apiKey)
                    ->post('https://api.openai.com/v1/chat/completions', [
                        'model' => config('ai.model', 'gpt-4o-mini'),
                        'messages' => $messages,
                        'temperature' => 0.4,
                    ]);

                if ($response->successful()) {
                    return $response->json('choices.0.message.content');
                }
            } else {
                // Gemini API
                $model = config('ai.model', 'gemini-2.5-flash');
                $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

                $contents = [];
                foreach (array_slice($history, -8) as $msg) {
                    $contents[] = [
                        'role' => $msg['role'] === 'assistant' ? 'model' : 'user',
                        'parts' => [['text' => $msg['content']]],
                    ];
                }
                $contents[] = [
                    'role' => 'user',
                    'parts' => [['text' => $prompt]],
                ];

                $response = Http::connectTimeout(30)
                    ->timeout(60)
                    ->withOptions(['verify' => $verifyOption, 'force_ip_resolve' => 'v4'])
                    ->post($url, [
                        'systemInstruction' => ['parts' => [['text' => $systemPrompt]]],
                        'contents' => $contents,
                    ]);

                if ($response->successful()) {
                    return $response->json('candidates.0.content.parts.0.text');
                }
                \Illuminate\Support\Facades\Log::warning('Gemini API non-200 response', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('AI API exception', [
                'message' => $e->getMessage(),
            ]);
            return null;
        }

        return null;
    }

    private function extractTaggedAction(string $reply): array
    {
        if (preg_match('/\[ACTION:MEMORY\|([a-z_]+)\|([^\]]+)\]/i', $reply, $m)) {
            $clean = trim(str_replace($m[0], '', $reply));
            $allowed = ['preference', 'habit', 'learning', 'finance_rule', 'goal_context'];
            $cat = in_array(strtolower($m[1]), $allowed, true) ? strtolower($m[1]) : 'preference';
            $fact = trim($m[2]);

            return [
                $clean,
                [
                    'type' => 'save_memory',
                    'label' => "Mémoriser : « {$fact} »",
                    'payload' => ['category' => $cat, 'fact' => $fact],
                ],
            ];
        }

        return [$reply, null];
    }

    private function detectProposedAction(string $prompt, array $context): ?array
    {
        $lower = Str::lower($prompt);

        // Détection explicite d'une demande de mémorisation ("retiens que...", "souviens-toi...")
        if (preg_match('/(?:retiens|souviens[- ]toi|note)\s+que\s+(.+)/iu', $prompt, $m)) {
            $fact = trim($m[1], " .!");
            return [
                'type' => 'save_memory',
                'label' => "Enregistrer dans votre mémoire IA : « {$fact} »",
                'payload' => [
                    'category' => 'preference',
                    'fact' => mb_strimwidth($fact, 0, 480, '...'),
                ],
            ];
        }

        // Détection vocale/textuelle d'une dépense ou d'un revenu ("j'ai dépensé 2500 pour le transport")
        if (preg_match('/(?:dépensé|depense|payé|paye|acheté|achete)\s+(\d[\d\s]*)\s*(?:fcfa|f)?\s*(?:pour|en|de)?\s*(.+)?/iu', $prompt, $m)) {
            $amount = (float) preg_replace('/\s+/', '', $m[1]);
            $label = ! empty(trim($m[2] ?? '')) ? mb_strimwidth(trim($m[2], " .!"), 0, 100, '') : 'Dépense vocale';
            if ($amount > 0) {
                return [
                    'type' => 'add_transaction',
                    'label' => "Enregistrer dépense : {$label} ({$amount} {$context['currency']})",
                    'payload' => [
                        'type' => 'expense',
                        'amount' => $amount,
                        'label' => ucfirst($label),
                        'transaction_date' => now()->toDateString(),
                    ],
                ];
            }
        }

        if (preg_match('/(?:reçu|recu|gagné|gagne|encaisse)\s+(\d[\d\s]*)\s*(?:fcfa|f)?\s*(?:pour|de)?\s*(.+)?/iu', $prompt, $m)) {
            $amount = (float) preg_replace('/\s+/', '', $m[1]);
            $label = ! empty(trim($m[2] ?? '')) ? mb_strimwidth(trim($m[2], " .!"), 0, 100, '') : 'Revenu';
            if ($amount > 0) {
                return [
                    'type' => 'add_transaction',
                    'label' => "Enregistrer revenu : {$label} ({$amount} {$context['currency']})",
                    'payload' => [
                        'type' => 'income',
                        'amount' => $amount,
                        'label' => ucfirst($label),
                        'transaction_date' => now()->toDateString(),
                    ],
                ];
            }
        }

        if (Str::contains($lower, ['data engineer', 'ingénieur data', 'ingenieur data', 'python']) &&
            Str::contains($lower, ['objectif', 'programme', 'plan', 'étapes', 'etapes', 'devenir'])) {
            return [
                'type' => 'create_goal_with_steps',
                'label' => 'Créer l\'objectif « Devenir Data Engineer » avec 6 étapes progressives',
                'payload' => [
                    'title' => 'Devenir Data Engineer',
                    'category' => 'professional',
                    'horizon' => 'long',
                    'priority' => 'high',
                    'steps' => [
                        'Maîtriser Python (structures de données, pandas, scripts)',
                        'Apprendre SQL avancé (jointures, fenêtres, optimisation)',
                        'Comprendre la modélisation de bases de données (3NF, Data Warehouse)',
                        'Découvrir les pipelines ETL / ELT et orchestration',
                        'Développer 2 projets pratiques Data Engineering',
                        'Publier les projets dans le portfolio',
                    ],
                ],
            ];
        }

        if (Str::contains($lower, ['organiser ma journée', 'planning', 'organiser ma semaine', 'priorités'])) {
            $topGoals = collect($context['active_goals'])->take(2);
            $tasks = [];
            $tomorrow = now()->addDay()->toDateString();

            if ($topGoals->isNotEmpty()) {
                $g = $topGoals->first();
                $tasks[] = [
                    'title' => "Avancer sur : {$g['title']}",
                    'type' => 'learning',
                    'priority' => 'high',
                    'scheduled_date' => $tomorrow,
                    'start_time' => '09:00',
                    'end_time' => '11:00',
                ];
            } else {
                $tasks[] = [
                    'title' => 'Session de travail ciblée (Bloc Focus 90 min)',
                    'type' => 'task',
                    'priority' => 'high',
                    'scheduled_date' => $tomorrow,
                    'start_time' => '09:00',
                    'end_time' => '10:30',
                ];
            }

            $tasks[] = [
                'title' => 'Bilan journalier et mise à jour des finances',
                'type' => 'task',
                'priority' => 'medium',
                'scheduled_date' => $tomorrow,
                'start_time' => '18:30',
                'end_time' => '19:00',
            ];

            return [
                'type' => 'create_tasks_batch',
                'label' => 'Ajouter ces ' . count($tasks) . ' activités au planning de demain (' . $tomorrow . ')',
                'payload' => ['tasks' => $tasks],
            ];
        }

        // Détection vocale/textuelle d'une tâche simple ("ajoute une tâche ...", "rappelle-moi de ...")
        if (preg_match('/^(?:ajoute|ajouter|crée|creer|planifie|planifier|rappelle[- ]moi)\s+(?:une\s+tâche\s+|une\s+tache\s+|de\s+|d\')?(.+)/iu', trim($prompt), $m)) {
            $title = mb_strimwidth(trim($m[1], " .!"), 0, 140, '');
            if ($title !== '') {
                return [
                    'type' => 'add_task',
                    'label' => "Ajouter la tâche : « {$title} »",
                    'payload' => [
                        'title' => ucfirst($title),
                        'type' => 'task',
                        'priority' => Str::contains($lower, ['urgent', 'important', 'prioritaire']) ? 'high' : 'medium',
                        'scheduled_date' => Str::contains($lower, ['demain']) ? now()->addDay()->toDateString() : now()->toDateString(),
                    ],
                ];
            }
        }

        // Détection d'une entrée de journal ("note dans mon journal ...", "journal : ...")
        if (preg_match('/^(?:note\s+dans\s+mon\s+journal|journal\s*:|bilan\s+du\s+jour\s*:)\s*(.+)/iu', trim($prompt), $m)) {
            $content = mb_strimwidth(trim($m[1], " .!"), 0, 800, '');
            if ($content !== '') {
                return [
                    'type' => 'add_journal',
                    'label' => "Enregistrer dans votre journal du jour",
                    'payload' => [
                        'entry_date' => now()->toDateString(),
                        'activities_done' => $content,
                    ],
                ];
            }
        }

        return null;
    }

    private function buildGroundedLocalResponse(string $prompt, array $context, ?array $pendingAction): string
    {
        $lower = Str::lower($prompt);
        $currency = $context['currency'];
        $f = $context['finance'];

        if (Str::contains($lower, ['dépense', 'depense', 'finance', 'budget', 'argent', 'solde'])) {
            $lines = [
                "📊 **Analyse financière réelle ({$context['today']}) :**",
                "- Solde global calculé : **" . number_format($f['balance'], 0, ',', ' ') . " {$currency}**",
                "- Revenus du mois : **" . number_format($f['monthly_income'], 0, ',', ' ') . " {$currency}**",
                "- Dépenses du mois : **" . number_format($f['monthly_expense'], 0, ',', ' ') . " {$currency}**",
                "- Épargne cumulée : **" . number_format($f['total_savings'], 0, ',', ' ') . " {$currency}**",
            ];

            if (! empty($f['exceeded_budgets'])) {
                $lines[] = "\n⚠️ **Budgets dépassés :**";
                foreach ($f['exceeded_budgets'] as $b) {
                    $lines[] = "- {$b['category_name']} : " . number_format($b['spent'], 0, ',', ' ') . " / " . number_format($b['limit_amount'], 0, ',', ' ') . " {$currency}";
                }
            }

            if ($f['monthly_expense'] > $f['monthly_income'] && $f['monthly_income'] > 0) {
                $lines[] = "\n💡 **Conseil :** Vos dépenses mensuelles dépassent vos revenus ce mois-ci. Identifiez vos postes non essentiels dans l'onglet *Mes finances*.";
            } else {
                $lines[] = "\n💡 **Conseil :** Pensez à fixer un budget mensuel sur vos principales catégories (Nourriture, Transport, Internet) pour sécuriser votre épargne.";
            }

            return implode("\n", $lines);
        }

        if (Str::contains($lower, ['bilan', 'semaine', 'journée', 'journee', 'journal'])) {
            $journals = collect($context['recent_journals']);
            $totalMins = $journals->sum('time_spent_minutes');
            $doneTasks = collect($context['tasks_window'])->where('status', 'done')->count();
            $pendingTasks = collect($context['tasks_window'])->where('status', '!=', 'done')->count();

            return "📝 **Bilan basé sur vos données enregistrées :**\n"
                . "- Entrées de journal récentes : **{$journals->count()}** (" . round($totalMins / 60, 1) . "h enregistrées)\n"
                . "- Tâches terminées (fenêtre actuelle) : **{$doneTasks}**\n"
                . "- Tâches restantes : **{$pendingTasks}**\n\n"
                . ($journals->isEmpty()
                    ? "Aucune entrée de journal récente trouvée. Prenez 3 minutes ce soir dans *Mon journal* pour noter ce que vous avez accompli."
                    : "Dernière activité notée ({$journals->first()['date']}) : « {$journals->first()['activities_done']} ».");
        }

        $goalsCount = count($context['active_goals']);
        $skillsCount = count($context['skills']);
        $todayTasks = collect($context['tasks_window'])->where('scheduled_date', $context['today']);
        $pendingToday = $todayTasks->where('status', '!=', 'done')->count();
        $openOpps = collect($context['open_opportunities'] ?? []);

        $reply = "Bonjour **{$context['user_name']}** ! Voici votre point proactif basé sur vos données réelles :\n"
            . "- 💰 Solde actuel : **" . number_format($f['balance'], 0, ',', ' ') . " {$currency}**\n"
            . "- 🎯 Objectifs actifs : **{$goalsCount}** | 🧠 Compétences suivies : **{$skillsCount}**\n"
            . "- 📅 Tâches du jour restantes : **{$pendingToday}**\n";

        if ($openOpps->isNotEmpty()) {
            $topOpp = $openOpps->first();
            $scopeText = ($topOpp['scope'] ?? 'national') === 'international' ? 'International' : 'National';
            $reply .= "- 🌍 Opportunité {$scopeText} à surveiller : **{$topOpp['title']}**"
                . (! empty($topOpp['ai_match_score']) ? " ({$topOpp['ai_match_score']}% de correspondance)" : '')
                . " — Rendez-vous dans *Opportunités* pour rédiger votre candidature IA et postuler.\n";
        }

        if ($pendingAction) {
            $reply .= "\n✨ Je peux appliquer l'action proposée ci-dessous si vous cliquez sur **Confirmer** (je ne modifie rien sans votre accord).";
        } else {
            $reply .= "\n💬 Demandez-moi votre **briefing du matin**, vos **opportunités nationales/internationales**, vos **finances** ou dites *« Ajoute une tâche ... »*. *(Astuce : configurez `AI_API_KEY` dans `.env` pour activer Gemini complet.)*";
        }

        return $reply;
    }
}
