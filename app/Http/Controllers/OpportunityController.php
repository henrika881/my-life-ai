<?php

namespace App\Http\Controllers;

use App\Models\Opportunity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class OpportunityController extends Controller
{
    public function index(Request $request): Response
    {
        $opportunities = $request->user()->opportunities()
            ->latest()
            ->get();

        return Inertia::render('Opportunities/Index', [
            'opportunities' => $opportunities,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'organization' => ['nullable', 'string', 'max:255'],
            'category' => ['required', 'in:internship,training,scholarship,contest,freelance,job'],
            'description' => ['nullable', 'string'],
            'eligibility' => ['nullable', 'string'],
            'deadline' => ['nullable', 'date'],
            'source_url' => ['nullable', 'url', 'max:255'],
            'status' => ['required', 'in:to_review,interesting,applied,closed'],
        ]);

        // Calcul objectif de correspondance basé sur les compétences et objectifs réels de l'utilisateur
        $user = $request->user();
        $keywords = $user->userSkills()->with('skill')->get()->pluck('skill.name')
            ->merge($user->goals()->pluck('title'))
            ->filter()
            ->map(fn ($s) => Str::lower($s));

        $haystack = Str::lower(($validated['title'] ?? '') . ' ' . ($validated['description'] ?? ''));
        $matches = $keywords->filter(fn ($kw) => Str::contains($haystack, $kw))->values();

        $score = min(98, 40 + ($matches->count() * 15));
        $analysis = $matches->isNotEmpty()
            ? 'Correspondance détectée avec votre profil : ' . $matches->implode(', ') . '.'
            : 'Opportunité enregistrée. Comparez les critères d\'éligibilité avec vos objectifs actuels.';

        $user->opportunities()->create([
            ...$validated,
            'ai_match_score' => $score,
            'ai_analysis' => $analysis,
        ]);

        return back()->with('success', 'Opportunité enregistrée et analysée.');
    }

    public function updateStatus(Request $request, Opportunity $opportunity): RedirectResponse
    {
        abort_unless($opportunity->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'status' => ['required', 'in:to_review,interesting,applied,closed'],
        ]);

        $opportunity->update($validated);

        return back()->with('success', 'Statut mis à jour.');
    }

    public function destroy(Request $request, Opportunity $opportunity): RedirectResponse
    {
        abort_unless($opportunity->user_id === $request->user()->id, 403);
        $opportunity->delete();

        return back()->with('success', 'Opportunité supprimée.');
    }
}
