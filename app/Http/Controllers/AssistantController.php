<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\UserMemory;
use App\Services\AI\AssistantService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AssistantController extends Controller
{
    public function __construct(private AssistantService $assistantService)
    {
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $conversations = $user->conversations()
            ->latest('updated_at')
            ->get();

        $activeConversation = $request->query('conversation_id')
            ? $user->conversations()->with('messages')->findOrFail($request->query('conversation_id'))
            : $user->conversations()->with('messages')->latest('updated_at')->first();

        $memories = $user->memories()->latest()->get();

        return Inertia::render('Assistant/Index', [
            'conversations' => $conversations,
            'activeConversation' => $activeConversation,
            'memories' => $memories,
        ]);
    }

    public function send(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'conversation_id' => ['nullable', 'exists:conversations,id'],
            'message' => ['required', 'string', 'max:4000'],
        ]);

        $user = $request->user();

        if (! empty($validated['conversation_id'])) {
            $conversation = $user->conversations()->findOrFail($validated['conversation_id']);
        } else {
            $conversation = $user->conversations()->create([
                'title' => mb_strimwidth($validated['message'], 0, 45, '...'),
            ]);
        }

        $history = $conversation->messages()
            ->orderBy('created_at')
            ->get(['role', 'content'])
            ->toArray();

        $conversation->messages()->create([
            'role' => 'user',
            'content' => $validated['message'],
        ]);

        $aiResult = $this->assistantService->reply($user, $validated['message'], $history);

        $conversation->messages()->create([
            'role' => 'assistant',
            'content' => $aiResult['content'],
            'pending_action_json' => $aiResult['pending_action'],
            'action_confirmed' => false,
        ]);

        $conversation->touch();

        return redirect()->route('assistant.index', ['conversation_id' => $conversation->id]);
    }

    public function confirmAction(Request $request, Message $message): RedirectResponse
    {
        $conversation = $message->conversation;
        abort_unless($conversation && $conversation->user_id === $request->user()->id, 403);

        if ($message->action_confirmed || empty($message->pending_action_json)) {
            return back();
        }

        $action = $message->pending_action_json;
        $user = $request->user();

        if (($action['type'] ?? null) === 'create_goal_with_steps') {
            $p = $action['payload'];
            $goal = $user->goals()->create([
                'title' => $p['title'],
                'category' => $p['category'] ?? 'professional',
                'horizon' => $p['horizon'] ?? 'long',
                'priority' => $p['priority'] ?? 'high',
                'start_date' => now()->toDateString(),
                'status' => 'in_progress',
            ]);
            foreach ($p['steps'] ?? [] as $idx => $title) {
                $goal->steps()->create(['title' => $title, 'order_index' => $idx + 1]);
            }
        } elseif (($action['type'] ?? null) === 'create_tasks_batch') {
            foreach ($action['payload']['tasks'] ?? [] as $taskData) {
                $user->tasks()->create([
                    'title' => $taskData['title'],
                    'type' => $taskData['type'] ?? 'task',
                    'priority' => $taskData['priority'] ?? 'medium',
                    'scheduled_date' => $taskData['scheduled_date'] ?? now()->addDay()->toDateString(),
                    'start_time' => $taskData['start_time'] ?? null,
                    'end_time' => $taskData['end_time'] ?? null,
                    'status' => 'todo',
                ]);
            }
        } elseif (($action['type'] ?? null) === 'save_memory') {
            $p = $action['payload'];
            $user->memories()->create([
                'category' => $p['category'] ?? 'preference',
                'fact' => $p['fact'],
                'source' => 'ai_learned',
            ]);
        } elseif (($action['type'] ?? null) === 'add_transaction') {
            $p = $action['payload'];
            $user->transactions()->create([
                'type' => $p['type'] ?? 'expense',
                'amount' => $p['amount'],
                'label' => $p['label'],
                'transaction_date' => $p['transaction_date'] ?? now()->toDateString(),
            ]);
        } elseif (($action['type'] ?? null) === 'add_task') {
            $p = $action['payload'];
            $user->tasks()->create([
                'title' => $p['title'],
                'type' => $p['type'] ?? 'task',
                'priority' => $p['priority'] ?? 'medium',
                'scheduled_date' => $p['scheduled_date'] ?? now()->toDateString(),
                'status' => 'todo',
            ]);
        } elseif (($action['type'] ?? null) === 'add_journal') {
            $p = $action['payload'];
            $date = $p['entry_date'] ?? now()->toDateString();
            $existing = $user->journalEntries()->whereDate('entry_date', $date)->first();
            if ($existing) {
                $existing->update([
                    'activities_done' => trim(($existing->activities_done ? $existing->activities_done . "\n" : '') . $p['activities_done']),
                ]);
            } else {
                $user->journalEntries()->create([
                    'entry_date' => $date,
                    'activities_done' => $p['activities_done'],
                ]);
            }
        }

        $message->update(['action_confirmed' => true]);

        return back()->with('success', 'Action IA confirmée et appliquée à votre espace.');
    }

    public function storeMemory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category' => ['required', 'in:preference,habit,learning,finance_rule,goal_context'],
            'fact' => ['required', 'string', 'max:500'],
        ]);

        $request->user()->memories()->create([
            ...$validated,
            'source' => 'manual',
        ]);

        return back()->with('success', 'Information ajoutée à la mémoire de votre IA.');
    }

    public function destroyMemory(Request $request, UserMemory $memory): RedirectResponse
    {
        abort_unless($memory->user_id === $request->user()->id, 403);
        $memory->delete();

        return back()->with('success', 'Mémoire supprimée.');
    }
}
