<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\Opportunity;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MyLifeCoreTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Force local grounded fallback during tests so no external API call is made
        Config::set('ai.api_key', '');
    }

    public function test_authenticated_user_can_access_dashboard(): void
    {
        $user = User::factory()->create();
        $user->profile()->create(['currency' => 'FCFA']);

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertStatus(200);
    }

    public function test_user_can_create_opportunity_generate_application_and_apply(): void
    {
        $user = User::factory()->create();
        $user->profile()->create(['currency' => 'FCFA', 'location' => 'Abidjan']);

        $this->actingAs($user)->post('/opportunities', [
            'title' => 'Stage Data Analyst International',
            'organization' => 'Global Tech',
            'category' => 'internship',
            'scope' => 'international',
            'location_label' => 'Paris / Remote',
            'description' => 'Analyse de données et reporting.',
            'status' => 'to_review',
        ])->assertRedirect();

        $opp = Opportunity::where('user_id', $user->id)->firstOrFail();
        $this->assertSame('international', $opp->scope);

        $this->actingAs($user)
            ->post("/opportunities/{$opp->id}/generate-application")
            ->assertRedirect();

        $opp->refresh();
        $this->assertNotEmpty($opp->generated_cover_letter);

        $this->actingAs($user)
            ->post("/opportunities/{$opp->id}/apply", [
                'cover_letter' => 'Lettre confirmée pour le poste.',
            ])
            ->assertRedirect();

        $opp->refresh();
        $this->assertSame('applied', $opp->status);
        $this->assertNotNull($opp->applied_at);
    }

    public function test_users_are_strictly_isolated_from_each_other(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $opp = $owner->opportunities()->create([
            'title' => 'Offre privée',
            'category' => 'job',
            'scope' => 'national',
            'status' => 'to_review',
        ]);

        $this->actingAs($other)
            ->post("/opportunities/{$opp->id}/apply")
            ->assertStatus(403);
    }

    public function test_assistant_proposes_task_and_applies_only_after_confirmation(): void
    {
        $user = User::factory()->create();
        $user->profile()->create(['currency' => 'FCFA']);

        $this->actingAs($user)->post('/assistant/send', [
            'message' => 'Ajoute une tâche Préparer mon dossier de bourse',
        ])->assertRedirect();

        $conv = Conversation::where('user_id', $user->id)->firstOrFail();
        $assistantMsg = $conv->messages()->where('role', 'assistant')->firstOrFail();

        $this->assertNotNull($assistantMsg->pending_action_json);
        $this->assertSame('add_task', $assistantMsg->pending_action_json['type']);
        $this->assertDatabaseCount('tasks', 0);

        $this->actingAs($user)
            ->post("/assistant/confirm/{$assistantMsg->id}")
            ->assertRedirect();

        $this->assertDatabaseCount('tasks', 1);
        $this->assertDatabaseHas('tasks', [
            'user_id' => $user->id,
            'title' => 'Préparer mon dossier de bourse',
        ]);
    }

    public function test_public_opportunity_importer_imports_from_feed_and_deduplicates(): void
    {
        Http::fake([
            'https://remotive.com/*' => Http::response([
                'jobs' => [[
                    'title' => 'Junior Python Data Engineer',
                    'company_name' => 'DataCorp',
                    'job_type' => 'full_time',
                    'candidate_required_location' => 'Worldwide',
                    'description' => 'Python and SQL pipelines',
                    'tags' => ['python', 'sql'],
                    'url' => 'https://remotive.com/remote-jobs/test-123',
                ]],
            ], 200),
            'https://www.arbeitnow.com/*' => Http::response(['data' => []], 200),
        ]);

        $user = User::factory()->create();
        $user->profile()->create(['currency' => 'FCFA']);

        $this->actingAs($user)->post('/opportunities/import-public')->assertRedirect();
        $this->assertDatabaseCount('opportunities', 1);

        // Second import must not duplicate the same source_url
        $this->actingAs($user)->post('/opportunities/import-public')->assertRedirect();
        $this->assertDatabaseCount('opportunities', 1);
    }
}
