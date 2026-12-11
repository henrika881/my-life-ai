# Guide de Déploiement Production — MY LIFE AI

Pour que l'application soit **100 % opérationnelle** sur mobile (PWA installable, micro vocal) et envoie réellement les candidatures par e-mail :

## 1. Variables `.env` de production
```env
APP_NAME="MY LIFE AI"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://votre-domaine.com

# IA Gemini
AI_PROVIDER=gemini
AI_API_KEY=VOTRE_CLE_GEMINI
AI_MODEL=gemini-2.5-flash

# Envoi réel d'e-mails (Brevo, Resend, Mailgun ou SMTP Gmail)
MAIL_MAILER=smtp
MAIL_HOST=smtp-relay.brevo.com
MAIL_PORT=587
MAIL_USERNAME=votre_identifiant
MAIL_PASSWORD=votre_mot_de_passe_smtp
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="assistant@votre-domaine.com"
MAIL_FROM_NAME="MY LIFE AI"
```

## 2. HTTPS obligatoire
- Déployez derrière HTTPS (Railway, Render, Laravel Forge, Nginx + Let's Encrypt/Certbot ou Cloudflare).
- Sans HTTPS sur un domaine public, Android/iOS bloquent l'installation PWA et la dictée vocale au micro.

## 3. Planificateur automatique (offres & alertes quotidiennes)
Ajoutez une tâche Cron chaque minute sur le serveur :
```bash
* * * * * cd /chemin/vers/my-life-ai && php artisan schedule:run >> /dev/null 2>&1
```
Cela exécute automatiquement :
- `00:05` : `mylife:process-recurring` (transactions récurrentes)
- `07:00` : `mylife:fetch-opportunities` (import automatique d'offres publiques nationales/internationales)
- `07:30` : `mylife:scan-alerts` (alertes proactives tâches, budgets, objectifs et opportunités)

## 4. Commandes de mise à jour serveur
```bash
composer install --no-dev --optimize-autoloader
npm ci && npm run build
php artisan migrate --force
php artisan optimize
```
