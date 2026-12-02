# Tecnología: Laravel (back)

Lo específico de un repo de backend Laravel. Lo leen los agentes y lo usa `node stack-config/configurar.mjs` para rellenar la guía `backend/config-repos-back/AGENTS.<repo>.md` (las secciones «(identidad)» sustituyen a las normales en el servicio de identidad). Reglas de la tecnología: `.cursor/rules/backend/laravel/`. Tipo en la biblioteca de CI/CD: «Backend Laravel» (PHP 8.3, Composer 2, php-fpm + nginx en el puerto 80).

## Stack

PHP 8.3, Laravel 13, sesión por cookie, PHPUnit 12.5, Pint.

## Stack (identidad)

PHP 8.3, Laravel 13, contraseñas argon2id, Laravel Passport, PHPUnit 12.5, Pint. Sin SAML.

## Estructura

| Carpeta | Contenido |
|---|---|
| `routes/api.php` | En este producto el único Laravel es `service-auth`: grupos en «Estructura (identidad)» |
| `app/Http/Controllers/Api/<Dominio>/` | CRUD de dominio, si algún día hay un segundo servicio Laravel |
| `app/Services/` | Servicios de dominio. Hoy no hay importadores CSV |
| `app/Support/` | `BusquedaTexto` y `CsvEncoding`, cuando haga falta un importador |
| `app/Models/` | Modelos Eloquent del servicio |
| `database/migrations/`, `database/seeders/` | Migraciones y seeders de catálogo base |

Es una API pura: sin vistas Blade, Vite ni assets de front. El `.env.example` solo lleva variables de este servicio.

## Estructura (identidad)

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

## Normas

- Formato, parámetros de listado y validación en la regla `backend/laravel/api.mdc`; comportamiento de listados en `frontend/listados-crud.mdc`. Un catálogo nuevo hereda de `<Dominio>ResourceController` y define modelo, búsqueda, reglas, orden por defecto, máximo por página y bloqueo de borrado.
- Persistencia y migraciones: único dueño de su BD y de su `php artisan migrate`. Esquema solo con migraciones (`make:migration`); nunca se edita una migración ya aplicada (`backend/laravel/datos.mdc`, con el bloqueo `DB_COMPARTIDA` desde la creación del servicio).
- BD de auth `aaroncuattro-auth`: segunda conexión de solo lectura (`DB_AUTH_*`) para validar la sesión (hash) y consultar roles, permisos, `usuario_opcion_acceso` y la empresa del usuario. Nunca migra ni escribe en ella (`backend/laravel/auth-permisos.mdc`).
- Permisos: cada ruta protegida exige el permiso de su opción de menú. `DELETE` de datos de negocio solo `superuser`. El `admin` gestiona y borra solo los `user` de su empresa, nunca a otro `admin`. Visibilidad: `admin` y `user` solo ven la suya; `superuser` ve todas.
- Datos de negocio por importadores CSV con `App\Support\CsvEncoding` (`backend/csv-import-utf8.mdc`); búsquedas de texto con `App\Support\BusquedaTexto`. Hoy no hay importadores. Límites de subida de PHP: `upload_max_filesize=10M` y `post_max_size=12M`.
- Menú: este servicio no tiene menú. Un panel nuevo deja su opción de menú y su permiso en `service-auth` en el mismo trabajo (`backend/laravel/menu.mdc`).

## Normas (identidad)

- Flujo: login con usuario y contraseña hasheada (argon2id), cookie de sesión, `me` y logout (`backend/laravel/auth-permisos.mdc` y `login-propio/auth-permisos.mdc`). No hay SAML ni proveedor externo.
- Persistencia: dueño de `aaroncuattro-auth` y de sus migraciones. Roles, permisos, opciones de menú y el primer administrador se cargan en el despliegue. Implementa el bloqueo `DB_COMPARTIDA` (`backend/laravel/datos.mdc`).
- Usuarios y empresa: administra alta, contraseña, empresa, rol y activación en `/api/auth/usuarios` (`08-contratos.md`) y el menú completo (`backend/laravel/menu.mdc`).
- RBAC: `superuser`, `admin` y `user`. Eliminar datos de negocio solo `superuser`. El `admin` gestiona y borra solo los `user` de su empresa, nunca a otro `admin`.
- Secretos: nunca en el repo. Todo cambio de contraseñas, sesión, roles o permisos pasa por Wild Bill.

## Nunca

- `migrate`, `db:seed` o `migrate:fresh` contra la BD compartida del túnel.
- Vistas Blade, Vite o assets de front en el servicio.
- Escribir en la BD de otro servicio.

## Despliegue y local

- Biblioteca de CI/CD: tipo «Backend Laravel» (`composer install --no-dev`, `php artisan optimize`, php-fpm + nginx en el puerto 80).
- Local: runtime `laravel` de `local-dev/` (`php artisan serve`; Laravel lee su `.env` y el orquestador fija la BD y `DB_COMPARTIDA`).

## Validación

- Tests según `test.command` de `deploy/deployment.yml` (`php artisan test`, el que pone el asistente) y estilo con `vendor/bin/pint --test`.

## Contexto del proyecto

Detalle de la tecnología para los agentes que trabajan en el proyecto (no se usa al generar guías).

### Stack y autenticación

| Capa | Tecnología |
|---|---|
| Backend | PHP 8.3, Laravel 13. Servicio API: `aaroncuattro-service-auth` |
| Tests back | PHPUnit 12.5 (`phpunit/phpunit` `^12.5`); estilo con Laravel Pint |
| BD desde la app | `DB_CONNECTION=pgsql`; esquema con migraciones de Laravel; identidad leída con una segunda conexión de solo lectura |

Autenticación (flujo en `.cursor/rules/backend/laravel/auth-permisos.mdc`):

- Identidad de la plataforma: usuarios propios y contraseña argon2id. No hay SAML ni proveedor externo.
- `aaroncuattro-service-auth` comprueba el hash y, si el usuario está activo, emite el token con Passport en una cookie `HttpOnly`, `Secure`, `SameSite`. El front no lee ni guarda el token.
- Cada microservicio es FastAPI: valida la firma con la clave pública y lee `aaroncuattro-auth` en solo lectura. No tiene login.
- Menú administrado en `service-auth` (regla `backend/laravel/menu.mdc`).

Dependencias: Composer (`composer.lock` versionado; auditoría con `composer audit`); `laravel/passport`. Sin `scaler-tech/laravel-saml2`.

### Principios, índice de reglas e integraciones

- APIs REST bajo `/api`, respuestas `{ data }` / `{ message }`, errores en JSON.
- Identidad en `service-auth`: usuarios, contraseñas argon2id, token de Passport en cookie y RBAC en `aaroncuattro-auth`. Los microservicios FastAPI solo implementan su dominio y validan ese token. No hay SAML.
- Cada servicio Laravel solo migra su propia BD. Los microservicios FastAPI migran la suya con su propio esquema.
- Detrás del gateway: `TRUSTED_PROXIES` acepta las cabeceras `X-Forwarded-*`. Sin vistas Blade, Vite ni assets.

| Tema | Regla (`.cursor/rules/backend/`) | Se adjunta al tocar |
|---|---|---|
| Rutas REST, listados y filtros, respuestas, errores, validación, controladores | `laravel/api.mdc` | `app/Http/`, `routes/` |
| Login con contraseña hasheada, cookie de sesión, validación entre servicios, CORS, RBAC | `laravel/auth-permisos.mdc` | Middleware, Policies, `config/auth.php`, `cors.php` (las rutas, en `api.mdc`) |
| Opción de menú por panel nuevo (en `service-auth`) | `laravel/menu.mdc` | `*Menu*` en `app/Support` y `app/Services`, seeders, `OpcionMenu` |
| Esquema, migraciones, bloqueo de la BD compartida, modelo de dominio | `laravel/datos.mdc` | `database/`, `app/Models/` |
| Importaciones CSV a UTF-8 | `csv-import-utf8.mdc` | `*Csv*.php`, `Importar*.php` |

Integraciones de identidad: ninguna externa. Las cuentas viven en `aaroncuattro-auth`.
