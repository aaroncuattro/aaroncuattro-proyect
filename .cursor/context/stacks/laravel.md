# Tecnología: Laravel (back, patrón de identidad de la compañía)

Lo específico de un repo de backend Laravel. Lo leen los agentes y lo usa `node stack-config/configurar.mjs` para rellenar la guía `backend/config-repos-back/AGENTS.<repo>.md` (las secciones «(identidad)» sustituyen a las normales en el servicio de identidad). Reglas de la tecnología: `.cursor/rules/backend/laravel/`. Tipo en la biblioteca de CI/CD: «Backend Laravel» (PHP 8.3, Composer 2, php-fpm + nginx en el puerto 80).

## Stack

PHP [RELLENAR versión], Laravel [RELLENAR versión], validación de tokens de Passport, PHPUnit [RELLENAR versión], Pint.

## Stack (identidad)

PHP [RELLENAR versión], Laravel [RELLENAR versión], Laravel Passport, `scaler-tech/laravel-saml2`, PHPUnit [RELLENAR versión], Pint.

## Estructura

| Carpeta | Contenido |
|---|---|
| `routes/api.php` | [RELLENAR: grupos de rutas] |
| `app/Http/Controllers/Api/<Dominio>/` | CRUD de dominio; los catálogos heredan de `Concerns/<Dominio>ResourceController` |
| `app/Services/` | [RELLENAR: importadores CSV y servicios de dominio] |
| `app/Support/` | `BusquedaTexto`, `CsvEncoding` y constantes de dominio [RELLENAR] |
| `app/Models/` | Modelos Eloquent [RELLENAR] |
| `database/migrations/`, `database/seeders/` | Migraciones y seeders de catálogo base |

Es una API pura: sin vistas Blade, Vite ni assets de front. El `.env.example` solo lleva variables de este servicio.

## Estructura (identidad)

| Carpeta | Contenido |
|---|---|
| `routes/api.php` | Rutas `/api/saml/login`, `/api/auth/*`, `/api/menu/lateral` y `/api/admin/*` (opciones de menú y accesos); las de `/api/saml/{uuid}/*` las registra el paquete con prefijo `api/saml` |
| `app/Http/Controllers/Api/` | Inicio SAML (validación de `return` y resolución del tenant), ACS propio sobre el del paquete, canje del código, `me`, logout, menú lateral y administración de opciones y accesos |
| `app/Services/` | Comprobación del usuario dado de alta, códigos de un solo uso, emisión de tokens, cálculo de permisos y menú accesible, y sincronización del menú (`MenuSyncService`) |
| `app/Support/` | Árbol de opciones por módulo (`<Modulo>MenuTreeDefinition.php`) de todos los servicios |
| `app/Models/` | `User` (con `HasApiTokens` de Passport y `empresa_id`), roles, permisos, opciones de menú, acceso a opciones de menú e historial de accesos (`Prunable`) |
| `bootstrap/app.php` | JSON en `api/*`, sin redirección a login, `trustProxies` y exclusión de la cookie del token en `EncryptCookies` |
| `config/cors.php`, `config/passport.php`, `config/saml2.php` | CORS con credenciales, Passport y SP SAML (prefijo de rutas, middleware, controlador) |
| `database/migrations/`, `database/seeders/` | Esquema de `<proyecto>-auth`, más las migraciones de Passport y de `saml2_tenants`; seeders de roles, permisos, menú y primer `admin_global` |
| `routes/console.php` | Borrado diario del historial de accesos (`model:prune`); requiere el planificador de Laravel en el servidor |

Es una API pura: sin vistas Blade, Vite ni assets de front. El `.env.example` solo lleva variables de este servicio.

## Normas

- Formato, parámetros de listado y validación en la regla `backend/laravel/api.mdc`; comportamiento de listados en `frontend/listados-crud.mdc`. Un catálogo nuevo hereda de `<Dominio>ResourceController` y define modelo, búsqueda, reglas, orden por defecto, máximo por página y bloqueo de borrado.
- Persistencia y migraciones: único dueño de su BD y de su `php artisan migrate`. Esquema solo con migraciones (`make:migration`); nunca se edita una migración ya aplicada (`backend/laravel/datos.mdc`, con el bloqueo `DB_COMPARTIDA` desde la creación del servicio).
- BD de auth `<proyecto>-auth`: segunda conexión de solo lectura (`DB_AUTH_*`) para validar el token de Passport de la cookie (firma con `PASSPORT_PUBLIC_KEY` y estado en `oauth_access_tokens`) y consultar roles, permisos, `usuario_opcion_acceso` y la empresa del usuario. Nunca migra ni escribe en ella. La cookie del token (`AUTH_COOKIE_NAME`) se excluye de `EncryptCookies` (`backend/laravel/auth-permisos.mdc`).
- Permisos: cada ruta protegida exige el permiso de su opción de menú; `DELETE` solo `admin_global`. Visibilidad por empresa: el servidor limita los datos a la empresa del usuario en los módulos que lo decidan.
- Datos de negocio por importadores CSV con `App\Support\CsvEncoding` (`backend/csv-import-utf8.mdc`); búsquedas de texto con `App\Support\BusquedaTexto`. Límites de subida de PHP: [RELLENAR].
- Menú: este servicio no tiene menú. Un panel nuevo deja su opción de menú y su permiso en `service-auth` en el mismo trabajo (`backend/laravel/menu.mdc`).

## Normas (identidad)

- Flujo: login SAML con `return` validado contra `FRONTEND_URLS`, ACS que solo deja pasar a usuarios dados de alta y activos y redirige con un código de un solo uso, canje del código que deja la cookie de Passport, `me` y logout (`backend/laravel/auth-permisos.mdc`). La configuración de cada IdP es un tenant de `saml2_tenants`; solo cambian `SAML_TENANT_KEY` y `FRONTEND_URLS` entre entornos. [RELLENAR] (lo prepara la compañía): mapeo de atributos o grupos del IdP a roles.
- Persistencia: dueño de `<proyecto>-auth` y de sus migraciones. Roles, permisos, opciones de menú y el primer `admin_global` (`ADMIN_GLOBAL_EMAIL`) se cargan con seeders en el despliegue. Implementa el bloqueo `DB_COMPARTIDA` (`backend/laravel/datos.mdc`).
- Usuarios y empresa: administra empresa, rol y activación de cada usuario ([RELLENAR: módulos de alta de usuarios]) y el menú completo (`backend/laravel/menu.mdc`). El ACS no crea usuarios ni cambia `activo`, rol o empresa.
- RBAC: `admin_global`, `superusuario` y `usuario`. Eliminar solo `admin_global`.
- Secretos: claves de Passport en variables de entorno, nunca en el repo; los tenants SAML se crean solo en el servidor con los comandos `saml2:*` y aprobación del usuario. Todo cambio en SAML, tokens, sesión, roles o permisos pasa por Wild Bill.

## Nunca

- `migrate`, `db:seed`, `migrate:fresh` o comandos `saml2:*` contra la BD compartida del túnel.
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
| Backend | PHP [RELLENAR versión], Laravel [RELLENAR versión]. Servicios API: [RELLENAR] |
| Tests back | PHPUnit [RELLENAR versión]; estilo con Laravel Pint |
| BD desde la app | `DB_CONNECTION=pgsql`; esquema con migraciones de Laravel; identidad leída con una segunda conexión de solo lectura |

Autenticación (flujo completo en `.cursor/rules/backend/laravel/auth-permisos.mdc`):

- Identidad: **SAML 2.0** con [RELLENAR: IdP] como IdP. Los usuarios vienen del IdP; la aplicación no gestiona contraseñas.
- Paquete SAML: **`scaler-tech/laravel-saml2`** (sucesor mantenido de `24slides/laravel-saml2`; espacio de nombres `Slides\Saml2`). La configuración de cada IdP es un *tenant* en la tabla `saml2_tenants` de `<proyecto>-auth`, no variables de entorno; cada entorno elige el suyo con `SAML_TENANT_KEY`.
- `<proyecto>-service-auth` es el Service Provider. Tras validar la aserción, comprueba que el usuario está dado de alta y activo en `<proyecto>-auth` (no crea usuarios) y emite el token de acceso con **Laravel Passport**.
- El front recibe el token en una **cookie** (`HttpOnly`, `Secure`, `SameSite`) gestionada por Passport. El front nunca lee ni guarda el token: sus peticiones van con credenciales (`withCredentials`). El token se entrega canjeando un código de un solo uso tras el ACS, para que la cookie la fije el origen del front.
- Los demás servicios validan el token contra `<proyecto>-auth` (tokens de Passport, roles y permisos) mediante una conexión de solo lectura.
- Una aplicación SAML en el IdP por entorno (local, PRE, PRO), cada una con su tenant. [RELLENAR: restricciones del IdP, por ejemplo una sola URL de ACS por aplicación y en `https://`]
- [RELLENAR]: atributos y grupos del IdP que se mapean y su traducción a roles.
- Menú administrado en `service-auth` (regla `backend/laravel/menu.mdc`).

Dependencias: Composer (`composer.lock` versionado; auditoría con `composer audit`); `laravel/passport`, `scaler-tech/laravel-saml2`.

### Principios, índice de reglas e integraciones

- APIs REST bajo `/api`, respuestas `{ data }` / `{ message }`, errores en JSON.
- Identidad SAML en `service-auth`, tokens de Passport en cookie y RBAC en `<proyecto>-auth`. `service-auth` administra los usuarios (empresa, rol, activación) y el menú completo: opciones y accesos de todos los servicios. Los demás backends solo implementan su lógica de negocio y validan contra esa BD con una conexión de solo lectura.
- Cada servicio solo migra su propia BD con migraciones de Laravel.
- Detrás del gateway: `TRUSTED_PROXIES` acepta las cabeceras `X-Forwarded-*`. Sin vistas Blade, Vite ni assets.

| Tema | Regla (`.cursor/rules/backend/`) | Se adjunta al tocar |
|---|---|---|
| Rutas REST, listados y filtros, respuestas, errores, validación, controladores | `laravel/api.mdc` | `app/Http/`, `routes/` |
| Flujo SAML, canje de código, cookie de Passport, validación entre servicios, CORS, RBAC | `laravel/auth-permisos.mdc` | Middleware, Policies, `config/auth.php`, `passport.php`, `cors.php`, `saml*` (las rutas, en `api.mdc`) |
| Opción de menú por panel nuevo (en `service-auth`) | `laravel/menu.mdc` | `*Menu*` en `app/Support` y `app/Services`, seeders, `OpcionMenu` |
| Esquema, migraciones, bloqueo de la BD compartida, modelo de dominio | `laravel/datos.mdc` | `database/`, `app/Models/` |
| Importaciones CSV a UTF-8 | `csv-import-utf8.mdc` | `*Csv*.php`, `Importar*.php` |

Integraciones: IdP SAML ([RELLENAR: proveedor]): una aplicación por entorno (local, PRE, PRO), registrada como tenant en `saml2_tenants` de `<proyecto>-auth` (`laravel/auth-permisos.mdc`). [RELLENAR]: entity ID, SSO URL y certificado de cada una, que entrega la compañía para crear el tenant.
