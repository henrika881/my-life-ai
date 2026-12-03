<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SettingsController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('Settings/Index', [
            'profile' => $request->user()->profile,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'currency' => ['required', 'string', 'max:10'],
            'dark_mode' => ['required', 'boolean'],
            'profession_goal' => ['nullable', 'string', 'max:255'],
            'study_level' => ['nullable', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'daily_availability_hours' => ['required', 'integer', 'min:1', 'max:16'],
            'bio' => ['nullable', 'string', 'max:1000'],
        ]);

        $user = $request->user();
        $user->update(['name' => $validated['name']]);
        $user->profile()->updateOrCreate(
            ['user_id' => $user->id],
            collect($validated)->except('name')->toArray()
        );

        return back()->with('success', 'Paramètres mis à jour.');
    }

    public function toggleDarkMode(Request $request): RedirectResponse
    {
        $profile = $request->user()->profile;
        if ($profile) {
            $profile->update(['dark_mode' => ! $profile->dark_mode]);
        }

        return back();
    }

    public function exportData(Request $request): StreamedResponse
    {
        $user = $request->user();
        $payload = [
            'exported_at' => now()->toIso8601String(),
            'user' => $user->only(['id', 'name', 'email']),
            'profile' => $user->profile,
            'transactions' => $user->transactions()->get(),
            'budgets' => $user->budgets()->get(),
            'needs' => $user->needs()->get(),
            'debts' => $user->debts()->get(),
            'savings_goals' => $user->savingsGoals()->get(),
            'goals' => $user->goals()->with('steps')->get(),
            'tasks' => $user->tasks()->get(),
            'journals' => $user->journals()->get(),
            'skills' => $user->userSkills()->with('skill')->get(),
            'projects' => $user->projects()->with('skills')->get(),
            'opportunities' => $user->opportunities()->get(),
        ];

        $filename = 'my-life-ai-export-' . now()->format('Y-m-d') . '.json';

        return response()->streamDownload(function () use ($payload) {
            echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        }, $filename, ['Content-Type' => 'application/json']);
    }
}
