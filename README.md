# MY LIFE AI — Application Personnelle Intelligente

Application personnelle SaaS de gestion de vie quotidienne, finances (**FCFA**), objectifs, planning, journal quotidien, compétences, opportunités et **Assistant IA personnel**.

## Stack Technique

- **Backend** : PHP 8.3 + Laravel 13 (MVC, Services `AI/` & `Finance/`, Policies d'isolation par utilisateur)
- **Frontend** : React + Inertia.js + Tailwind CSS v4 + Recharts + Lucide Icons
- **Base de données** : SQLite (prêt à l'emploi en local) ou MySQL (`my_life_ai`)

## Modules inclus (MVP)

1. **Tableau de bord** : Bienvenue, date, solde calculé, revenus/dépenses du mois, tâches du jour, objectifs, RDV, compétences récentes et conseils IA.
2. **Mes finances** : Revenus, dépenses par catégorie, budgets mensuels avec alerte de dépassement, besoins personnels, dettes/remboursements, objectifs d'épargne et graphiques Recharts.
3. **Mes objectifs** : Objectifs catégorisés avec étapes cochables et calcul automatique de la progression.
4. **Mon planning** : Tâches, rendez-vous, séances d'apprentissage (vues Jour / Semaine / Tout) et report à demain.
5. **Mon journal** : Enregistrement quotidien (activités, temps passé, apprentissages, difficultés, améliorations) + bilan IA.
6. **Compétences & Projets** : Suivi des niveaux actuel/cible, preuves de réalisation, projets liés et détection d'écarts.
7. **Assistant IA Personnel** : Accessible depuis toutes les pages (tiroir rapide + page dédiée), connecté aux données réelles de l'utilisateur et avec confirmation explicite avant toute écriture en base.
8. **Opportunités & Veille** : Suivi d'offres vérifiées (stages, bourses, formations, concours, freelance) avec score de pertinence.
9. **Notifications & Paramètres** : Alertes intelligentes (tâches en retard, dépassements budget, échéances), mode clair/sombre, changement de devise et export JSON complet.

## Installation & Lancement en local

```bash
cd my-life-ai
composer install
npm install
npm run build
php artisan migrate --seed
php artisan serve
```

Ouvrez ensuite : **http://127.0.0.1:8000**

## Activer l'API IA Générative (Gemini ou OpenAI)

Ajoutez votre clé dans le fichier `.env` (côté serveur uniquement, jamais exposée au frontend) :

```env
AI_PROVIDER=gemini
AI_API_KEY=votre_cle_api_ici
AI_MODEL=gemini-2.5-flash
```

*(Sans clé API, l'assistant utilise automatiquement son moteur analytique local fondé sur vos données réelles en base.)*

## Passer sur MySQL

1. Créez la base `my_life_ai` dans MySQL/WAMP/Laragon.
2. Activez l'extension `pdo_mysql` dans votre `php.ini`.
3. Modifiez `.env` :
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=my_life_ai
DB_USERNAME=root
DB_PASSWORD=
```
4. Exécutez `php artisan migrate --seed`.

## Tests automatisés

```bash
php artisan test tests/Feature/MyLifeAiTest.php
```

## Évolutions prévues (V1.1 – V2.0)

- **V1.1** : Synchronisation Google Calendar (OAuth2)
- **V1.2** : Notifications automatiques par Email / WhatsApp
- **V1.3** : Veille automatique web via API de recherche certifiée
- **V1.4 – V2.0** : Assistant vocal, rapports PDF avancés, application mobile Android


## Open Source & Contribution

Ce projet est **Open Source** sous licence **MIT** (voir [LICENSE](LICENSE)).

Les contributions (issues, améliorations UI/UX, nouveaux connecteurs IA ou modules) sont les bienvenues :
1. Forkez le dépôt (`https://github.com/henrika881/my-life-ai`).
2. Créez une branche (`git checkout -b feature/ma-fonctionnalite`).
3. Commitez vos modifications (`git commit -m "Ajout ..."`).
4. Ouvrez une Pull Request.

> **Sécurité** : Ne commitez jamais votre fichier `.env` ni votre base `database/database.sqlite`. Le `.gitignore` est déjà configuré pour les exclure.

## Licence

Distribué sous licence **MIT** — © 2026 Henrika Kemdom.
