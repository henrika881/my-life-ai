<?php

namespace App\Http\Controllers;

use App\Models\Opportunity;
use App\Services\AI\AssistantService;
use App\Services\OpportunityFeedService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class OpportunityController extends Controller
{
    public function __construct(private AssistantService $assistantService)
    {
    }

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
            'scope' => ['required', 'in:national,international'],
            'location_label' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'eligibility' => ['nullable', 'string'],
            'deadline' => ['nullable', 'date'],
            'source_url' => ['nullable', 'url', 'max:255'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'status' => ['required', 'in:to_review,interesting,applied,closed'],
        ]);

        $user = $request->user();
        $keywords = $user->userSkills()->with('skill')->get()->pluck('skill.name')
            ->merge($user->goals()->pluck('title'))
            ->filter()
            ->map(fn ($s) => Str::lower($s));

        $haystack = Str::lower(
            ($validated['title'] ?? '') . ' ' . ($validated['description'] ?? '') . ' ' . ($validated['eligibility'] ?? '')
        );
        $matches = $keywords->filter(fn ($kw) => Str::contains($haystack, $kw))->values();

        $score = min(98, 45 + ($matches->count() * 15));
        $scopeLabel = $validated['scope'] === 'international' ? 'Internationale' : 'Nationale';
        $analysis = $matches->isNotEmpty()
            ? "Offre {$scopeLabel} compatible avec votre profil : " . $matches->implode(', ') . '.'
            : "Offre {$scopeLabel} enregistrée. Vérifiez les critères d'éligibilité avec vos objectifs actuels.";

        $opportunity = $user->opportunities()->create([
            ...$validated,
            'ai_match_score' => $score,
            'ai_analysis' => $analysis,
        ]);

        // Alerte proactive immédiate si l'offre correspond fortement au profil
        if ($score >= 60 && in_array($validated['status'], ['to_review', 'interesting'], true)) {
            $user->appNotifications()->create([
                'type' => 'opportunity',
                'title' => "Nouvelle offre {$scopeLabel} compatible ({$score}%)",
                'body' => "« {$opportunity->title} »" . ($opportunity->organization ? " chez {$opportunity->organization}" : '') . " correspond à votre profil. Vous pouvez préparer votre candidature avec l'IA.",
                'action_url' => '/opportunities',
            ]);
        }

        return back()->with('success', 'Opportunité enregistrée et analysée.');
    }

    public function importPublic(Request $request, OpportunityFeedService $feedService): RedirectResponse
    {
        $created = $feedService->importForUser($request->user(), 5);

        return back()->with('success', $created > 0
            ? "{$created} nouvelle(s) offre(s) publique(s) importée(s) et analysée(s) selon votre profil !"
            : "Aucune nouvelle offre publique trouvée pour le moment (ou flux momentanément indisponible).");
    }

    public function generateApplication(Request $request, Opportunity $opportunity): RedirectResponse
    {
        abort_unless($opportunity->user_id === $request->user()->id, 403);

        $user = $request->user();
        $prompt = "Rédige une lettre de motivation / email de candidature professionnel, concis et honnête pour l'offre suivante :\n"
            . "- Poste / Opportunité : {$opportunity->title}\n"
            . "- Organisme : " . ($opportunity->organization ?: 'Non précisé') . "\n"
            . "- Portée : {$opportunity->scope} (" . ($opportunity->location_label ?: 'Non précisé') . ")\n"
            . "- Description : " . ($opportunity->description ?: 'Non précisée') . "\n"
            . "Utilise uniquement mes vraies compétences, projets et niveau d'études présents dans mon contexte. N'invente aucune expérience.";

        $result = $this->assistantService->reply($user, $prompt);
        $opportunity->update([
            'generated_cover_letter' => $result['content'],
        ]);

        return back()->with('success', 'Lettre de candidature générée par votre Assistant IA. Relisez-la puis cliquez sur Confirmer & Postuler.');
    }

    public function apply(Request $request, Opportunity $opportunity): RedirectResponse
    {
        abort_unless($opportunity->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'cover_letter' => ['required', 'string', 'min:20'],
        ]);

        $opportunity->update([
            'generated_cover_letter' => $validated['cover_letter'],
            'status' => 'applied',
            'applied_at' => now(),
        ]);

        $mailSent = false;
        if (! empty($opportunity->contact_email) && config('mail.default') !== 'log') {
            try {
                Mail::raw($validated['cover_letter'], function ($msg) use ($opportunity, $request) {
                    $msg->to($opportunity->contact_email)
                        ->replyTo($request->user()->email, $request->user()->name)
                        ->subject("Candidature : {$opportunity->title} — {$request->user()->name}");
                });
                $mailSent = true;
            } catch (\Throwable) {
                $mailSent = false;
            }
        }

        return back()->with('success', $mailSent
            ? "Candidature envoyée par email à {$opportunity->contact_email} et marquée comme envoyée !"
            : 'Candidature confirmée et enregistrée ! Vous pouvez maintenant ouvrir le lien officiel ou envoyer par votre messagerie.');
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
