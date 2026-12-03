<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            // Revenus
            ['name' => 'Salaire / Bourse', 'type' => 'income', 'color' => '#10b981', 'icon' => 'Briefcase'],
            ['name' => 'Freelance / Projets', 'type' => 'income', 'color' => '#06b6d4', 'icon' => 'Laptop'],
            ['name' => 'Aide / Autres revenus', 'type' => 'income', 'color' => '#3b82f6', 'icon' => 'Coins'],

            // Dépenses
            ['name' => 'Nourriture', 'type' => 'expense', 'color' => '#f59e0b', 'icon' => 'Utensils'],
            ['name' => 'Transport', 'type' => 'expense', 'color' => '#6366f1', 'icon' => 'Bus'],
            ['name' => 'Internet & Télécom', 'type' => 'expense', 'color' => '#8b5cf6', 'icon' => 'Wifi'],
            ['name' => 'Logement & Énergie', 'type' => 'expense', 'color' => '#ec4899', 'icon' => 'Home'],
            ['name' => 'Formation & Livres', 'type' => 'expense', 'color' => '#14b8a6', 'icon' => 'BookOpen'],
            ['name' => 'Santé', 'type' => 'expense', 'color' => '#ef4444', 'icon' => 'HeartPulse'],
            ['name' => 'Loisirs & Divers', 'type' => 'expense', 'color' => '#64748b', 'icon' => 'Coffee'],
        ];

        foreach ($categories as $cat) {
            Category::firstOrCreate(
                ['user_id' => null, 'name' => $cat['name'], 'type' => $cat['type']],
                ['color' => $cat['color'], 'icon' => $cat['icon']]
            );
        }
    }
}
