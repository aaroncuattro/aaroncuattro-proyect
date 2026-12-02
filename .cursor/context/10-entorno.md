# Entorno y variables

Servidor, entornos PRE/PRO y despliegue: `14-stack-despliegue.md`. Arranque local: `local-dev/README.md`.

## Destino por situación

| Situación | Front | Backends | BD |
|---|---|---|---|
| Desarrollo local | `ng serve` en HTTPS (`https://127.0.0.1:4200`) con `node local-dev/start.mjs` | Los de PRE, salvo los que se arrancan en el equipo con `--backend=<id>` | Sin `--backend`, ninguna en el equipo. Con `--backend`: la de PRE por túnel SSH (`DB_COMPARTIDA=true`) o, con `--db`, el fixture `postgres-dev` |
| PRE | Desplegado (stack) | Desplegados | Componente `db` de PRE |
| PRO | Desplegado (stack) | Desplegados | Componente `db` de PRO |

## Arranque local

Manual de `local-dev/` (uso, `DEV_PROXY`, túnel, secretos, runtimes, requisitos, parada y arranque sin orquestador): `local-dev/README.md`. Alta de repos y tecnología de cada uno: `stack-config/README.md`.

- Rutas de streaming (SSE): ninguna.

## Variables de entorno (solo nombres, nunca valores)

Front (`src/environments/environment*.ts`; sin secretos): `production`, `endpoint` (base de la API; vacío en todos los entornos, porque las API van por el mismo origen) y `timeout`. No hay variables propias.

Back (`.env.example` en la raíz de cada repo, con valores de local; en servidor, el contenido de `PRE_ENV_FILE`/`PRO_ENV_FILE`, `15-guia-secretos-env.md`), según el patrón (`01-stack.md`):

<!-- tech:laravel -->
Opción Laravel:
- Comunes: `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL`, `DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `SESSION_*`, `FRONTEND_URL`, `MAIL_*`, `QUEUE_CONNECTION`, `CACHE_STORE`, `TZ`, `DB_COMPARTIDA`; `TRUSTED_PROXIES` para aceptar las cabeceras `X-Forwarded-*` del proxy y del gateway.
- En el servidor (sin Docker): `DB_HOST=127.0.0.1`, `DB_PORT=5432`, `DB_COMPARTIDA=false`. En local con túnel, el puerto es el del túnel y `DB_COMPARTIDA=true` (ver «BD compartida» en la regla `datos.mdc` de la tecnología).
- `service-auth`: `DB_DATABASE=aaroncuattro-auth`; claves de Passport (`PASSPORT_PRIVATE_KEY`, `PASSPORT_PUBLIC_KEY`); `ADMIN_GLOBAL_EMAIL` (email del primer `superuser`); `AUTH_COOKIE_NAME`. Las empresas viven en esta misma BD. Sin SAML.
- Cada microservicio FastAPI: su `POSTGRES_*`, conexión de solo lectura a `aaroncuattro-auth` y `PASSPORT_PUBLIC_KEY`. Sin `PASSPORT_PRIVATE_KEY` y sin login.
<!-- /tech -->

<!-- tech:login-propio -->
Opción Flask, FastAPI o Node.js (en local el entorno lo arma el orquestador):
- Comunes: `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `SESSION_SECURE` (`1`, también en local), `PORT` (solo local), `FLASK_DEBUG`, `TZ`, `DB_COMPARTIDA`. En contenedor: `POSTGRES_HOST=db`, `POSTGRES_PORT=5432`, `DB_COMPARTIDA=false`.
- En este producto `service-auth` es Laravel: sus variables están en el bloque de arriba, no en `ADMIN_USER` ni `ADMIN_PASSWORD`.
- Cada microservicio FastAPI: `POSTGRES_*` de su base, `PASSPORT_PUBLIC_KEY`, `AUTH_COOKIE_NAME`, la conexión de solo lectura a `aaroncuattro-auth` y `SECRETOS_CIFRADO_CLAVE` (con valor en cada entorno).
<!-- /tech -->

Todas las tecnologías:
- TestLab (aplicación de la compañía que recibe los resultados de tests; en el entorno de quien ejecuta los tests y en los secretos de GitHub del repo consumidor): `TESTLAB_URL`, `TESTLAB_API_KEY`.

## Comandos de repo

| Dónde | Comando | Uso |
|---|---|---|
| front | `npm run build` (Angular también `ng build --configuration development`) | Build de producción → `dist/` |
| front Angular | `ng test --watch=false` | Tests con Vitest (es el `test.command` del despliegue) | <!-- tech:angular -->
| back Laravel | `composer install` | Dependencias | <!-- tech:laravel -->
| back Laravel | `php artisan test` / `vendor/bin/pint --test` | Tests (es el `test.command` del despliegue) y estilo | <!-- tech:laravel -->
| back Flask | `pip install -r requirements.txt -r requirements-dev.txt` (en el `.venv` del repo) | Dependencias | <!-- tech:flask,fastapi -->
| back Flask / FastAPI | `pytest` | Tests | <!-- tech:flask,fastapi -->

Requisitos del equipo para el arranque local: `local-dev/README.md` («Requisitos del equipo»).

## Servidores

- Tests y despliegue los hace GitHub Actions con la biblioteca de CI/CD (`13-ci-cd-metodologia.md`); los workflows y `deploy/` los genera el asistente de la biblioteca, que ejecuta una persona. Nadie despliega a mano.
- Patrón Laravel: **planificador de Laravel obligatorio** donde corre `service-auth` (borra el historial de accesos caducado, `07-datos.md`): cron de Hestia, cada minuto, `php artisan schedule:run` dentro del contenedor de `service-auth`. Buck lo comprueba con `php artisan schedule:list`. <!-- tech:laravel -->
- Credenciales de despliegue y claves (`TESTLAB_API_KEY`, claves de Passport) solo en los secretos de GitHub (`PRE_ENV_FILE`/`PRO_ENV_FILE`), nunca en el repo ni en el servidor. Las contraseñas de usuario solo existen como hash argon2id. No hay tenants SAML.
- PRO es el VPS `57.131.153.197`, Linux sin Docker, SSH en el puerto 22. El despliegue es modo nativo. HestiaCP termina TLS, publica `aaroncuattro.com:443` y hace de proxy inverso. Aún no hay servidor de PRE. El usuario SSH se crea al preparar el primer despliegue o un túnel, limitado al directorio nativo (`14-stack-despliegue.md`). Las copias las hace Hestia (`07-datos.md`). La biblioteca se adaptará a ese modo, sin gateway (`13-ci-cd-metodologia.md`).
