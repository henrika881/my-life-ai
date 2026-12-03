<?php

namespace App\Http\Controllers;

use App\Models\Journal;
use App\Services\AI\AssistantService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class JournalController extends Controller
{
    public function __construct(private AssistantService $assistantService)
    {
    }

    public function index(Request $request): Response
    {
        $journals = $request->user()->journals()
            ->orderByDesc('entry_date')
            ->limit(60)
            ->get();

        return Inertia::render('Journal/Index', [
            'journals' => $journals,
            'today' => Carbon::today()->toDateString(),
            'aiReport' => $request->session()->get('ai_journal_report'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'entry_date' => ['required', 'date'],
            'activities_done' => ['required', 'string'],
            'time_spent_minutes' => ['nullable', 'integer', 'min:0', 'max:1440'],
            'learned' => ['nullable', 'string'],
            'difficulties' => ['nullable', 'string'],
            'projects_worked' => ['nullable', 'string', 'max:255'],
            'skills_developed' => ['nullable', 'string', 'max:255'],
            'results' => ['nullable', 'string'],
            'improvements' => ['nullable', 'string'],
        ]);

        $hours = round(($validated['time_spent_minutes'] ?? 0) / 60, 1);
        $aiSummary = sprintf(
            "Bilan du %s : %sh d'effort enregistré. %s%s",
            Carbon::parse($validated['entry_date'])->format('d/m/Y'),
            $hours,
            ! empty($validated['learned']) ? 'Apprentissages notés. ' : '',
            ! empty($validated['difficulties']) ? 'Points de blocage identifiés pour action.' : 'Aucun blocage majeur signalé.'
        );

        Journal::updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'entry_date' => $validated['entry_date'],
            ],
            [
                ...$validated,
                'time_spent_minutes' => $validated['time_spent_minutes'] ?? 0,
                'ai_summary' => $aiSummary,
            ]
        );

        return back()->with('success', 'Journal enregistré.');
    }

    public function destroy(Request $request, Journal $journal): RedirectResponse
    {
        abort_unless($journal->user_id === $request->user()->id, 403);
        $journal->delete();

        return back()->with('success', 'Entrée supprimée.');
    }

    public function generateAiReport(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'period' => ['required', 'in:week,month'],
        ]);

        $days = $validated['period'] === 'week' ? 7 : 30;
        $label = $validated['period'] === 'week' ? '7 derniers jours' : '30 derniers jours';

        $entries = $request->user()->journals()
            ->whereDate('entry_date', '>=', Carbon::today()->subDays($days)->toDateString())
            ->orderBy('entry_date')
            ->get();

        if ($entries->isEmpty()) {
            return back()->with('error', "Aucune entrée de journal sur les {$label} pour générer un bilan.");
        }

        $prompt = "Fais-moi un bilan honnête et structuré de mes {$label} (progrès, points forts, difficultés récurrentes et 3 actions concrètes d'amélioration) basé uniquement sur mes entrées de journal.";
        $result = $this->assistantService->reply($request->user(), $prompt);

        return back()->with('ai_journal_report', [
            'period' => $label,
            'content' => $result['content'],
            'generated_at' => now()->format('d/m/Y H:i'),
        ]);
    }
}
