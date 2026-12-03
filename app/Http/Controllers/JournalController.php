<?php

namespace App\Http\Controllers;

use App\Models\Journal;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class JournalController extends Controller
{
    public function index(Request $request): Response
    {
        $journals = $request->user()->journals()
            ->orderByDesc('entry_date')
            ->limit(60)
            ->get();

        return Inertia::render('Journal/Index', [
            'journals' => $journals,
            'today' => Carbon::today()->toDateString(),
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
}
