# Entorno y variables

Servidor, entornos PRE/PRO y despliegue: `14-stack-despliegue.md`. Arranque local: `local-dev/README.md`.

## Destino por situación

| Situación | Front | Backends | BD |
|---|---|---|---|
| Desarrollo local | `ng serve` en HTTPS (`https://127.0.0.1:[RELLENAR: puerto, p. ej. 4200]`) con `node local-dev/start.mjs` | Los de PRE, salvo los que se arrancan en el equipo con `--backend=<id>` | Sin `--backend`, ninguna en el equipo. Con `--backend`: la de PRE por túnel SSH (`DB_COMPARTIDA=true`) o, con `--db`, el fixture `postgres-dev` |
| PRE | Desplegado (stack) | Desplegados | Componente `db` de PRE |
| PRO | Desplegado (stack) | Desplegados | Componente `db` de PRO |

## Arranque local

Manual de `local-dev/` (uso, `DEV_PROXY`, túnel, secretos, runtimes, requisitos, parada y arranque sin orquestador): `local-dev/README.md`. Alta de repos y tecnología de cada uno: `stack-config/README.md`.

- Rutas de streaming (SSE) del proyecto, que el proxy de desarrollo y el gateway sirven sin timeout ni búfer: [RELLENAR, o «ninguna»]

## Variables de entorno (solo nombres, nunca valores)

Front (`src/environments/environment*.ts`; sin secretos): `production`, `endpoint` (base de la API; vacío en todos los entornos, porque las API van por el mismo origen), `timeout`, [RELLENAR: variables propias, por ejemplo `publicAppUrl`].

Back (`.env.example` en la raíz de cada repo, con valores de local; en servidor, el contenido de `PRE_ENV_FILE`/`PRO_ENV_FILE`, `15-guia-secretos-env.md`), según el patrón (`01-stack.md`):

<!-- tech:laravel -->
Opción Laravel:
- Comunes: `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL`, `DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `SESSION_*`, `FRONTEND_URL`, `MAIL_*`, `QUEUE_CONNECTION`, `CACHE_STORE`, `TZ`, `DB_COMPARTIDA`; `TRUSTED_PROXIES` para aceptar las cabeceras `X-Forwarded-*` del proxy y del gateway.
- En contenedor: `DB_HOST=db`, `DB_PORT=5432`, `DB_COMPARTIDA=false`. En local con túnel, el puerto es el del túnel y `DB_COMPARTIDA=true` (ver «BD compartida» en la regla `datos.mdc` de la tecnología).
- `service-auth`: `DB_DATABASE=<proyecto>-auth`; claves de Passport (`PASSPORT_PRIVATE_KEY`, `PASSPORT_PUBLIC_KEY`); `SAML_TENANT_KEY` (`key` del tenant de `saml2_tenants` que usa el entorno: `local`, `pre` o `pro`; la configuración del IdP está en la BD, no en el `.env`); `SESSION_DRIVER=array`; `ADMIN_GLOBAL_EMAIL` (email del primer `admin_global`, que da de alta el seeder); `FRONTEND_URLS` (orígenes del front admitidos como retorno tras el login); `AUTH_COOKIE_NAME`; [RELLENAR: conexiones de solo lectura a otras BD, por ejemplo la de `empresas`].
- Cada servicio de dominio: `DB_DATABASE=<proyecto>-<servicio>`; conexión de solo lectura a la BD de auth (`DB_AUTH_HOST`, `DB_AUTH_PORT`, `DB_AUTH_DATABASE=<proyecto>-auth`, `DB_AUTH_USERNAME`, `DB_AUTH_PASSWORD`), `PASSPORT_PUBLIC_KEY` y [RELLENAR: variables propias del servicio].
<!-- /tech -->

<!-- tech:login-propio -->
Opción Flask, FastAPI o Node.js (en local el entorno lo arma el orquestador):
- Comunes: `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `SESSION_SECURE` (`1`, también en local), `PORT` (solo local), `FLASK_DEBUG`, `TZ`, `DB_COMPARTIDA`. En contenedor: `POSTGRES_HOST=db`, `POSTGRES_PORT=5432`, `DB_COMPARTIDA=false`.
- `service-auth`: `POSTGRES_DB=<proyecto>-auth`, `POSTGRES_USER=<proyecto>_auth`, `ADMIN_USER`, `ADMIN_PASSWORD` y [RELLENAR].
- Cada servicio de dominio: `POSTGRES_DB=<proyecto>-<servicio>`, `POSTGRES_USER=<proyecto>_<servicio>` y [RELLENAR: propias, p. ej. una clave de cifrado que debe tener valor en cada entorno].
<!-- /tech -->

Todas las tecnologías:
- TestLab (aplicación de la compañía que recibe los resultados de tests; en el entorno de quien ejecuta los tests y en los secretos de GitHub del repo consumidor): `TESTLAB_URL`, `TESTLAB_API_KEY`.

## Comandos de repo

| Dónde | Comando | Uso |
|---|---|---|
| front | `npm run build` (Angular también `ng build --configuration development`) | Build de producción → `dist/` |
| front Angular | `ng test --watch=false` | Tests con Vitest (es el `test.command` del despliegue) | <!-- tech:angular -->
| front React / Vue | `npm test` (Vitest en modo `run`) | Tests (es el `test.command` del despliegue) | <!-- tech:react,vue -->
| back Laravel | `composer install` | Dependencias | <!-- tech:laravel -->
| back Laravel | `php artisan test` / `vendor/bin/pint --test` | Tests (es el `test.command` del despliegue) y estilo | <!-- tech:laravel -->
| back Flask | `pip install -r requirements.txt -r requirements-dev.txt` (en el `.venv` del repo) | Dependencias | <!-- tech:flask,fastapi -->
| back Flask / FastAPI | `pytest` | Tests | <!-- tech:flask,fastapi -->
| back Node.js | `npm ci` / `npm test` | Dependencias y tests | <!-- tech:nodejs -->

Requisitos del equipo para el arranque local: `local-dev/README.md` («Requisitos del equipo»).

## Servidores

- Tests y despliegue los hace GitHub Actions con la biblioteca de CI/CD (`13-ci-cd-metodologia.md`); los workflows y `deploy/` los genera el asistente de la biblioteca, que ejecuta una persona. Nadie despliega a mano.
- Patrón Laravel: **planificador de Laravel obligatorio** donde corre `service-auth` (borra el historial de accesos caducado, `07-datos.md`): [RELLENAR: cómo se ejecuta en el stack, p. ej. `php artisan schedule:work` en el contenedor o cron del host con `schedule:run`]. Buck lo deja documentado y lo comprueba con `php artisan schedule:list`. <!-- tech:laravel -->
- Credenciales de despliegue y claves (`TESTLAB_API_KEY`, claves de Passport) solo en los secretos de GitHub (`PRE_ENV_FILE`/`PRO_ENV_FILE`), nunca en el repo ni en el servidor. Con Laravel, los tenants SAML se crean en `<proyecto>-auth` de cada entorno.
- [RELLENAR: particularidades de los servidores del proyecto]
