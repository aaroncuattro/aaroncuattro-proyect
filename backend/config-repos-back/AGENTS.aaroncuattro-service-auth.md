# AGENTS.aaroncuattro-service-auth.md — repo backend `aaroncuattro-service-auth` (Laravel)

Servicio del proyecto **aaroncuattro**, tecnología **Laravel**. Lee el contexto pertinente en `../../.cursor/context/` (lo específico de la tecnología en `../../.cursor/context/stacks/laravel.md`), las reglas comunes en `../AGENTS.back.md` y este archivo antes de editar. Si un dato necesario falta o está en `RELLENAR`, pregunta al Capitán; no supongas contratos, datos, autenticación ni comandos.

## Identificación y estructura

- Repo: `aaroncuattro-service-auth` (`git@github.com:aaroncuattro/aaroncuattro-service-auth.git`) | Componente del stack: `service-auth` | Rutas: `/api/*`, con `GET /api/health` (prefijo público en el gateway y en el proxy del front: `/service-auth`, con strip a `/api`) | Edición: Brigada Toye; esquema: Lipton
- Propósito: **servicio de identidad** del proyecto (sesión, usuarios, roles y permisos); dueño de la BD `aaroncuattro-auth`. Se despliega antes que los servicios de dominio.
- Stack: PHP 8.3, Laravel 13, contraseñas argon2id, Laravel Passport, PHPUnit 12.5, Pint. Sin SAML. Norma en `../../.cursor/context/01-stack.md` y `06-backend.md`.

| Carpeta | Contenido |
|---|---|
| `routes/api.php` | Rutas `/api/auth/*` (login, me, logout), `/api/menu/lateral` y `/api/admin/*` (opciones de menú y accesos) |
| `app/Http/Controllers/Api/` | Login con contraseña hasheada, `me`, logout, menú lateral y administración de opciones y accesos |
| `app/Services/` | Comprobación del usuario dado de alta, verificación del hash, cálculo de permisos y menú accesible, y sincronización del menú (`MenuSyncService`) |
| `app/Support/` | Árbol de opciones por módulo (`<Modulo>MenuTreeDefinition.php`) de todos los servicios |
| `app/Models/` | `User` (hash de contraseña y `empresa_id`), roles, permisos, opciones de menú, acceso a opciones de menú e historial de accesos (`Prunable`) |
| `bootstrap/app.php` | JSON en `api/*`, sin redirección a login y `trustProxies` |
| `config/cors.php` | CORS cerrado: front y API comparten origen |
| `database/migrations/`, `database/seeders/` | Esquema de `aaroncuattro-auth`; seeders de roles, permisos, menú y primer administrador |
| `routes/console.php` | Borrado diario del historial de accesos (`model:prune`); requiere el planificador de Laravel en el servidor |

Es una API pura: sin vistas Blade, Vite ni assets de front. El `.env.example` solo lleva variables de este servicio.

## API y datos

Reglas comunes de back (`../../.cursor/rules/backend/*.mdc`) y de la tecnología (`../../.cursor/rules/backend/laravel/`), que Cursor adjunta solas a este repo; índice en `../../.cursor/context/06-backend.md`. Contrato en `../../.cursor/context/08-contratos.md` (avisa antes de romperlo); datos en `07-datos.md`.

- Flujo: login con usuario y contraseña hasheada (argon2id), cookie de sesión, `me` y logout (`backend/laravel/auth-permisos.mdc` y `login-propio/auth-permisos.mdc`). No hay SAML ni proveedor externo.
- Persistencia: dueño de `aaroncuattro-auth` y de sus migraciones. Roles, permisos, opciones de menú y el primer administrador se cargan en el despliegue. Implementa el bloqueo `DB_COMPARTIDA` (`backend/laravel/datos.mdc`).
- Usuarios y empresa: administra alta, contraseña, empresa, rol y activación en `/api/auth/usuarios` (`08-contratos.md`) y el menú completo (`backend/laravel/menu.mdc`).
- RBAC: `superuser`, `admin` y `user`. Eliminar datos de negocio solo `superuser`. El `admin` gestiona y borra solo los `user` de su empresa, nunca a otro `admin`.
- Secretos: nunca en el repo. Todo cambio de contraseñas, sesión, roles o permisos pasa por Wild Bill.
- Endpoints públicos: `POST /api/auth/login` y `GET /api/health`. El resto exige la cookie. Sin datos personales en la respuesta de error.
- Secretos: variables de entorno, nunca valores en el repo; `.env.example` en la raíz con todas las variables.

### Cosas que NUNCA

- Escribir secretos en código, logs o `.env.example`.
- Editar `.github/workflows/` o `deploy/` fuera de lo permitido en `13-ci-cd-metodologia.md`.
- Cambiar el frontend ni escribir en la BD de otro servicio.
- `migrate`, `db:seed` o `migrate:fresh` contra la BD compartida del túnel.
- Vistas Blade, Vite o assets de front en el servicio.
- Escribir en la BD de otro servicio.

## Despliegue y local

- Despliegue: componente `service-auth` del stack (`../../.cursor/context/14-stack-despliegue.md`), `env_secret` `PRE_ENV_FILE`/`PRO_ENV_FILE`; la BD es el componente `db`.
- Biblioteca de CI/CD: tipo «Backend Laravel» (`composer install --no-dev`, `php artisan optimize`, php-fpm + nginx en el puerto 80).
- Local: runtime `laravel` de `local-dev/` (`php artisan serve`; Laravel lee su `.env` y el orquestador fija la BD y `DB_COMPARTIDA`).
- Arranque local: `node local-dev/start.mjs --backend=auth` desde la raíz padre (puerto `5001`; `../../local-dev/README.md`).

## Validación y límites

- Tests según `test.command` de `deploy/deployment.yml` (`php artisan test`, el que pone el asistente) y estilo con `vendor/bin/pint --test`.
- Edita solo este servicio. Los cambios de esquema siguen `../../.cursor/context/07-datos.md` con Lipton. Dependencias nuevas requieren justificación al Capitán.
- Todo cambio en login, sesión, tokens, CSRF, roles o permisos pasa por Wild Bill.
