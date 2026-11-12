# HealthUP Backend (Laravel API)

The Laravel 13 API for the HealthUP Super Admin module of MHO Bongabong.

See the [main README](../README.md) for setup, default accounts, the Sanctum/CORS configuration,
the backup restore procedure and the database diagram, and [docs/API.md](../docs/API.md) for the
endpoint reference.

```bash
composer install
copy .env.example .env      # then set the DB_* values and SUPER_ADMIN_PASSWORD
php artisan key:generate
php artisan migrate --seed
php artisan serve           # http://localhost:8080
php artisan test
```
