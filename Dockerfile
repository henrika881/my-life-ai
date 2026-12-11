FROM php:8.3-cli

RUN apt-get update && apt-get install -y \
    git unzip curl libpq-dev libsqlite3-dev libzip-dev libonig-dev \
    && docker-php-ext-install pdo pdo_mysql pdo_pgsql pdo_sqlite mbstring zip bcmath \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app
COPY . .

RUN composer install --no-dev --optimize-autoloader --no-interaction \
    && rm -f package-lock.json \
    && npm install --no-audit --no-fund \
    && npm run build \
    && rm -rf node_modules \
    && mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache bootstrap/cache database \
    && chmod -R 775 storage bootstrap/cache

EXPOSE 8000

CMD sh -c "DB_PATH=\"\${DB_DATABASE:-database/database.sqlite}\"; mkdir -p \"\$(dirname \"\$DB_PATH\")\"; if [ ! -f \"\$DB_PATH\" ]; then touch \"\$DB_PATH\"; fi && php artisan migrate --force && php artisan optimize && php -S 0.0.0.0:\${PORT:-8000} -t public"
