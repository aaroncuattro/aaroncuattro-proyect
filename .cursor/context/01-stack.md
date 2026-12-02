# Stack

## Lenguajes y frameworks

Stack de referencia de la compañía. Ajusta versiones y quita o añade capas según el proyecto. Cada repo de front o back usa una de las tecnologías que despliega la biblioteca de CI/CD («Tecnologías soportadas»); la elige el desarrollador con `node stack-config/configurar.mjs`, que deja en el proyecto solo las reglas y el contexto de las tecnologías usadas (`stack-config/README.md`).

| Capa | Tecnología |
|---|---|
| Frontend | Web: Angular. Móvil: Ionic sobre Angular. El asistente de CI/CD no tiene tipo Ionic; el repo móvil se tratará como Angular si su artefacto es una build web. Las tiendas quedan fuera de este stack |
| Estilos | Tailwind CSS 4 y clases propias `.aaroncuattro-*` en todos los fronts (`09-identidad.md` y regla `frontend/ui-base.mdc`). Sin kits de componentes (Angular Material, MUI, Vuetify, Bootstrap) |
| Tests front | Vitest con la Testing Library de su tecnología; E2E con Playwright |
| Backend | Según la tecnología de cada repo (abajo). Referencia de la compañía: Laravel |
| Datos | PostgreSQL 16, UTF-8: una instancia por entorno (componente `db` del stack, repo `aaroncuattro-db`), una BD y un usuario por servicio, `aaroncuattro-<servicio>` (`07-datos.md`). Fixture de CI en `backend/aaroncuattro-db/fixtures/postgres-dev` (solo `--db` de `local-dev/`) |
| Despliegue | GitHub Actions con la biblioteca `aaroncuattro/github-actions-library` en modo nativo. El VPS no tiene Docker (`13-ci-cd-metodologia.md`, `14-stack-despliegue.md`) |
| Entorno local | Orquestador `local-dev/` (Node) en la raíz (`local-dev/README.md`). Runtimes: `angular`, `react` y `vue` (fronts), `laravel`, `flask`, `fastapi` y `nodejs` (backends) y `postgres` (fixture) |
| Resultados de tests | TestLab (aplicación de la compañía que documenta los tests; API key y JSON propio; ver `11-convenciones.md`) |

## Tecnologías soportadas (biblioteca de CI/CD)

Son los perfiles del asistente de la biblioteca. Valores por defecto del asistente; el repo puede cambiarlos al pasarlo.

| Zona | Tecnología (`tech`) | Tipo en el asistente | Runtime y gestor | Build / artefacto | `test.command` por defecto | Contenedor (modo stack) |
|---|---|---|---|---|---|---|
| Front | `angular` | Frontend Angular | Node 22; npm, pnpm, yarn o bun | `npm run build` → `dist/` (nginx del scaffold) | Vitest o Karma según `angular.json` | nginx, puerto 80, salud `/health` |
| Front | `react` | Frontend React (Vite) | Node 22; npm, pnpm, yarn o bun | `npm run build` → `dist/` | `npm test` | nginx, puerto 80, salud `/health` |
| Front | `vue` | Frontend Vue (Vite) | Node 22; npm, pnpm, yarn o bun | `npm run build` → `dist/` | `npm test` | nginx, puerto 80, salud `/health` |
| Back | `laravel` | Backend Laravel | PHP 8.3, Composer 2 | `composer install --no-dev` + `php artisan optimize` | `php artisan test` | php-fpm + nginx, puerto 80 |
| Back | `flask` | Backend Flask | Python 3.12; pip, uv o Poetry | `requirements.txt` / `pyproject.toml` | `pytest` | gunicorn `app:app`, puerto 8000, salud `/api/health` |
| Back | `fastapi` | Backend FastAPI | Python 3.12; pip, uv o Poetry | `requirements.txt` / `pyproject.toml` | `pytest` (con `httpx`) | uvicorn `main:app`, puerto 8000, salud `/api/health` |
| Back | `nodejs` | Backend Node.js | Node 22; npm, pnpm, yarn o bun (corepack) | `npm ci` + `build` opcional; `npm ci --omit=dev` | `npm test` | `npm start`, puerto 3000, salud `/api/health` |
| Stack | `postgres` | Base de datos del stack | PostgreSQL | Scripts de primer arranque en `db/` | Sin tests | `db:5432` |
| Stack | `nginx` | Gateway del stack | nginx | `deploy/gateway.conf` | Sin tests | Publica `bind_address:published_port` |

## Tecnología por repo

La genera `node stack-config/configurar.mjs` desde `stack-config/stack.json`; no se edita a mano.

<!-- stack:repos -->
| Repo | Tecnología | Reglas |
|---|---|---|
| `frontend/aaroncuattro-app-web-client` | Angular | `.cursor/rules/frontend/angular/` + comunes |
| `frontend/aaroncuattro-app-movil-client` | Angular | `.cursor/rules/frontend/angular/` + comunes |
| `backend/aaroncuattro-service-auth` (identidad) | Laravel | `.cursor/rules/backend/laravel/` + comunes |
| `backend/aaroncuattro-microservice-generador-de-presupuestos` | FastAPI | `.cursor/rules/backend/fastapi/` + `login-propio/` + comunes |
<!-- /stack:repos -->

## Detalle por tecnología

El detalle de cada tecnología que usa el proyecto (capas, versiones, librerías, autenticación y dependencias) está en `stacks/<tecnología>.md`, sección «Contexto del proyecto». Cómo elegir el framework: `backend/AGENTS.back.md`.

## Identidad de este producto

Cerrado. La plataforma integradora es Laravel y cada microservicio es FastAPI. No hay SAML ni proveedor de identidad externo.

- `aaroncuattro-service-auth` (Laravel) es el único que crea usuarios y empresas. La contraseña se guarda con argon2id. Tras el login, Passport emite el token y lo deja en una cookie `HttpOnly`, `Secure`, `SameSite=Lax`. El front no lee ni guarda el token.
- Cada microservicio (FastAPI) tiene su base de datos y no implementa login. Comprueba la firma del token con `PASSPORT_PUBLIC_KEY` y lee en `aaroncuattro-auth`, en solo lectura, que el token siga vigente y cuál es la empresa y el rol. No hay llamadas HTTP entre servicios.
- Cada cliente es una empresa, dueña en `aaroncuattro-auth`. Roles: `superuser` (solo Aarón, ve todas), `admin` y `user` (una empresa, solo la suya).
- En Ionic, si el origen no es el de la web, el mismo token podrá ir en `Authorization`. No hay un segundo registro de usuarios.

Repos registrados en `stack.json`: `aaroncuattro-app-web-client`, `aaroncuattro-app-movil-client` (Ionic, dado de alta como Angular), `aaroncuattro-service-auth` y `aaroncuattro-microservice-generador-de-presupuestos`. En el servidor, la entrada pública es HestiaCP, no el gateway de la biblioteca (`14-stack-despliegue.md`).

Normas comunes del login propio: `.cursor/rules/backend/login-propio/`. <!-- tech:login-propio -->

### Común a todas las tecnologías

- Front y APIs comparten origen en todos los entornos: en local, el proxy del servidor de desarrollo del front (HTTPS y `DEV_PROXY`: `proxy.conf.js` de `ng serve` en Angular, `server.proxy` de `vite.config.ts` en React y Vue); en el servidor, el proxy inverso de Hestia con los mismos prefijos. El nginx del contenedor del front solo sirve la SPA.

## Dependencias ya decididas

- Gestores de paquetes: el que registra el asistente para cada repo (npm por defecto en los fronts y en Node.js; Composer en Laravel; pip, uv o Poetry en Python), siempre con el lock versionado y su auditoría (`npm audit`, `composer audit`, `pip-audit`).
- Front (todas las tecnologías): `tailwindcss` 4, `date-fns`, Vitest, la Testing Library de su tecnología, Playwright. Angular: `@ngx-translate/core` (+ loader propio), `rxjs`. React: `react-router`, `@tanstack/react-query`, `react-hook-form`, `zod`, `react-i18next`. Vue: `vue-router`, `pinia`, `@tanstack/vue-query`, `vee-validate`, `zod`, `vue-i18n`. Prohibidos: kits de componentes (`@angular/material`, MUI, Vuetify, `bootstrap`), `jquery`, `moment`, kits de iconos de pago.
- Propias del proyecto: Laravel 13 y Passport en `service-auth`; PHPUnit 12.5. En cada microservicio FastAPI, psycopg 3 con pool y el esquema en SQL, sin SQLAlchemy ni Alembic.
- Dependencia nueva: justificar al Capitán y pasar por Wild Bill.
