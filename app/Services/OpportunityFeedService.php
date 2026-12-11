<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class OpportunityFeedService
{
    /**
     * Importe des offres publiques réelles (Remotive / Arbeitnow) adaptées au profil utilisateur.
     * N'invente jamais d'offres : retourne 0 si les flux sont inaccessibles.
     */
    public function importForUser(User $user, int $maxPerRun = 5): int
    {
        $items = $this->fetchPublicItems();
        if (empty($items)) {
            return 0;
        }

        $profile = $user->profile;
        $userLocation = Str::lower((string) ($profile->location ?? ''));
        $keywords = $user->userSkills()->with('skill')->get()->pluck('skill.name')
            ->merge($user->goals()->pluck('title'))
            ->filter()
            ->map(fn ($s) => Str::lower((string) $s))
            ->values();

        $scored = collect($items)->map(function (array $item) use ($keywords, $userLocation) {
            $haystack = Str::lower(($item['title'] ?? '') . ' ' . ($item['description'] ?? '') . ' ' . ($item['tags'] ?? ''));
            $matches = $keywords->filter(fn ($kw) => $kw !== '' && Str::contains($haystack, $kw))->values();
            $score = min(98, 45 + ($matches->count() * 15));

            $loc = (string) ($item['location_label'] ?? '');
            $scope = ($userLocation !== '' && Str::contains(Str::lower($loc), $userLocation))
                ? 'national'
                : 'international';

            return [
                ...$item,
                'scope' => $scope,
                'ai_match_score' => $score,
                'ai_analysis' => $matches->isNotEmpty()
                    ? 'Offre publique compatible avec votre profil : ' . $matches->implode(', ') . '.'
                    : 'Offre publique importée automatiquement. Consultez la source officielle.',
            ];
        })->sortByDesc('ai_match_score')->values();

        $created = 0;
        foreach ($scored as $offer) {
            if ($created >= $maxPerRun) {
                break;
            }
            if (empty($offer['source_url'])) {
                continue;
            }

            $exists = $user->opportunities()
                ->where('source_url', $offer['source_url'])
                ->exists();
            if ($exists) {
                continue;
            }

            $opp = $user->opportunities()->create([
                'title' => mb_strimwidth($offer['title'], 0, 250, '...'),
                'organization' => mb_strimwidth($offer['organization'] ?: 'Organisme public', 0, 250, '...'),
                'category' => $offer['category'] ?? 'job',
                'scope' => $offer['scope'],
                'location_label' => mb_strimwidth($offer['location_label'] ?: 'International / Remote', 0, 115, '...'),
                'description' => mb_strimwidth(strip_tags((string) ($offer['description'] ?? '')), 0, 1200, '...'),
                'source_url' => mb_strimwidth($offer['source_url'], 0, 250, ''),
                'status' => 'to_review',
                'ai_match_score' => $offer['ai_match_score'],
                'ai_analysis' => $offer['ai_analysis'],
            ]);

            if ($opp->ai_match_score >= 60) {
                $scopeLabel = $opp->scope === 'international' ? 'Internationale' : 'Nationale';
                $user->appNotifications()->create([
                    'type' => 'opportunity',
                    'title' => "Nouvelle offre {$scopeLabel} ({$opp->ai_match_score}%)",
                    'body' => "« {$opp->title} » ({$opp->location_label}) a été détectée. Ouvrez Opportunités pour rédiger votre candidature IA.",
                    'action_url' => '/opportunities',
                ]);
            }

            $created++;
        }

        return $created;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function fetchPublicItems(): array
    {
        $verifyOption = ! app()->environment('local');
        $items = [];

        try {
            $res = Http::connectTimeout(10)
                ->timeout(15)
                ->withOptions(['verify' => $verifyOption, 'force_ip_resolve' => 'v4'])
                ->get('https://remotive.com/api/remote-jobs', ['limit' => 15]);

            if ($res->successful()) {
                foreach ($res->json('jobs', []) as $job) {
                    $items[] = [
                        'title' => (string) ($job['title'] ?? ''),
                        'organization' => (string) ($job['company_name'] ?? ''),
                        'category' => Str::contains(Str::lower((string) ($job['job_type'] ?? '')), 'intern') ? 'internship' : 'job',
                        'location_label' => (string) ($job['candidate_required_location'] ?? 'Remote / International'),
                        'description' => (string) ($job['description'] ?? ''),
                        'tags' => implode(' ', (array) ($job['tags'] ?? [])),
                        'source_url' => (string) ($job['url'] ?? ''),
                    ];
                }
            }
        } catch (\Throwable $e) {
            Log::warning('OpportunityFeedService Remotive fetch failed', ['message' => $e->getMessage()]);
        }

        try {
            $res = Http::connectTimeout(10)
                ->timeout(15)
                ->withOptions(['verify' => $verifyOption, 'force_ip_resolve' => 'v4'])
                ->get('https://www.arbeitnow.com/api/job-board-api');

            if ($res->successful()) {
                foreach (array_slice($res->json('data', []), 0, 15) as $job) {
                    $items[] = [
                        'title' => (string) ($job['title'] ?? ''),
                        'organization' => (string) ($job['company_name'] ?? ''),
                        'category' => 'job',
                        'location_label' => (string) ($job['location'] ?? 'International'),
                        'description' => (string) ($job['description'] ?? ''),
                        'tags' => implode(' ', (array) ($job['tags'] ?? [])),
                        'source_url' => (string) ($job['url'] ?? ''),
                    ];
                }
            }
        } catch (\Throwable $e) {
            Log::warning('OpportunityFeedService Arbeitnow fetch failed', ['message' => $e->getMessage()]);
        }

        return array_values(array_filter($items, fn ($i) => ! empty($i['title']) && ! empty($i['source_url'])));
    }
}
