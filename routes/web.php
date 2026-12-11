<?php

use App\Http\Controllers\AssistantController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\GoalController;
use App\Http\Controllers\JournalController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\OpportunityController;
use App\Http\Controllers\PlanningController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\SkillController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return auth()->check()
        ? redirect()->route('dashboard')
        : redirect()->route('login');
});

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('/login', [AuthenticatedSessionController::class, 'store']);
    Route::get('/register', [RegisteredUserController::class, 'create'])->name('register');
    Route::post('/register', [RegisteredUserController::class, 'store']);
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])->name('logout');

    // Module 1 : Tableau de bord
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Module 2 : Gestion financière
    Route::prefix('finances')->name('finances.')->group(function () {
        Route::get('/', [FinanceController::class, 'index'])->name('index');
        Route::post('/transactions', [FinanceController::class, 'storeTransaction'])->name('transactions.store');
        Route::put('/transactions/{transaction}', [FinanceController::class, 'updateTransaction'])->name('transactions.update');
        Route::delete('/transactions/{transaction}', [FinanceController::class, 'destroyTransaction'])->name('transactions.destroy');
        Route::post('/budgets', [FinanceController::class, 'storeBudget'])->name('budgets.store');
        Route::delete('/budgets/{budget}', [FinanceController::class, 'destroyBudget'])->name('budgets.destroy');
        Route::post('/needs', [FinanceController::class, 'storeNeed'])->name('needs.store');
        Route::patch('/needs/{need}/toggle', [FinanceController::class, 'toggleNeed'])->name('needs.toggle');
        Route::delete('/needs/{need}', [FinanceController::class, 'destroyNeed'])->name('needs.destroy');
        Route::post('/debts', [FinanceController::class, 'storeDebt'])->name('debts.store');
        Route::post('/debts/{debt}/repay', [FinanceController::class, 'repayDebt'])->name('debts.repay');
        Route::post('/savings', [FinanceController::class, 'storeSavings'])->name('savings.store');
        Route::post('/savings/{savingsGoal}/add', [FinanceController::class, 'addSavingsAmount'])->name('savings.add');
        Route::post('/recurring', [FinanceController::class, 'storeRecurring'])->name('recurring.store');
        Route::patch('/recurring/{recurringTransaction}/toggle', [FinanceController::class, 'toggleRecurring'])->name('recurring.toggle');
        Route::delete('/recurring/{recurringTransaction}', [FinanceController::class, 'destroyRecurring'])->name('recurring.destroy');
        Route::post('/recurring/process', [FinanceController::class, 'processRecurringDue'])->name('recurring.process');
        Route::get('/export-csv', [FinanceController::class, 'exportCsv'])->name('exportCsv');
    });

    // Module 3 : Objectifs
    Route::prefix('goals')->name('goals.')->group(function () {
        Route::get('/', [GoalController::class, 'index'])->name('index');
        Route::post('/', [GoalController::class, 'store'])->name('store');
        Route::put('/{goal}', [GoalController::class, 'update'])->name('update');
        Route::delete('/{goal}', [GoalController::class, 'destroy'])->name('destroy');
        Route::post('/{goal}/steps', [GoalController::class, 'storeStep'])->name('steps.store');
        Route::patch('/steps/{step}/toggle', [GoalController::class, 'toggleStep'])->name('steps.toggle');
        Route::delete('/steps/{step}', [GoalController::class, 'destroyStep'])->name('steps.destroy');
    });

    // Module 4 : Planning
    Route::prefix('planning')->name('planning.')->group(function () {
        Route::get('/', [PlanningController::class, 'index'])->name('index');
        Route::post('/', [PlanningController::class, 'store'])->name('store');
        Route::patch('/{task}/status', [PlanningController::class, 'updateStatus'])->name('status');
        Route::delete('/{task}', [PlanningController::class, 'destroy'])->name('destroy');
    });

    // Module 5 : Journal personnel
    Route::prefix('journal')->name('journal.')->group(function () {
        Route::get('/', [JournalController::class, 'index'])->name('index');
        Route::post('/', [JournalController::class, 'store'])->name('store');
        Route::post('/ai-report', [JournalController::class, 'generateAiReport'])->name('aiReport');
        Route::delete('/{journal}', [JournalController::class, 'destroy'])->name('destroy');
    });

    // Module 6 : Compétences & Projets
    Route::prefix('skills')->name('skills.')->group(function () {
        Route::get('/', [SkillController::class, 'index'])->name('index');
        Route::post('/', [SkillController::class, 'storeSkill'])->name('store');
        Route::delete('/{userSkill}', [SkillController::class, 'destroySkill'])->name('destroy');
        Route::post('/projects', [SkillController::class, 'storeProject'])->name('projects.store');
        Route::delete('/projects/{project}', [SkillController::class, 'destroyProject'])->name('projects.destroy');
    });

    // Module 7 : Assistant IA
    Route::prefix('assistant')->name('assistant.')->group(function () {
        Route::get('/', [AssistantController::class, 'index'])->name('index');
        Route::post('/send', [AssistantController::class, 'send'])->name('send');
        Route::post('/confirm/{message}', [AssistantController::class, 'confirmAction'])->name('confirm');
        Route::post('/memories', [AssistantController::class, 'storeMemory'])->name('memories.store');
        Route::delete('/memories/{memory}', [AssistantController::class, 'destroyMemory'])->name('memories.destroy');
    });

    // Module 8 : Opportunités
    Route::prefix('opportunities')->name('opportunities.')->group(function () {
        Route::get('/', [OpportunityController::class, 'index'])->name('index');
        Route::post('/', [OpportunityController::class, 'store'])->name('store');
        Route::post('/import-public', [OpportunityController::class, 'importPublic'])->name('importPublic');
        Route::post('/{opportunity}/generate-application', [OpportunityController::class, 'generateApplication'])->name('generateApplication');
        Route::post('/{opportunity}/apply', [OpportunityController::class, 'apply'])->name('apply');
        Route::patch('/{opportunity}/status', [OpportunityController::class, 'updateStatus'])->name('status');
        Route::delete('/{opportunity}', [OpportunityController::class, 'destroy'])->name('destroy');
    });

    // Module 9 : Notifications
    Route::prefix('notifications')->name('notifications.')->group(function () {
        Route::get('/', [NotificationController::class, 'index'])->name('index');
        Route::patch('/{notification}/read', [NotificationController::class, 'markRead'])->name('read');
        Route::post('/read-all', [NotificationController::class, 'markAllRead'])->name('readAll');
        Route::post('/scan', [NotificationController::class, 'scanAlerts'])->name('scan');
    });

    // Paramètres & Export
    Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
    Route::post('/settings', [SettingsController::class, 'update'])->name('settings.update');
    Route::post('/settings/dark-mode', [SettingsController::class, 'toggleDarkMode'])->name('settings.darkMode');
    Route::get('/settings/export', [SettingsController::class, 'exportData'])->name('settings.export');
});
