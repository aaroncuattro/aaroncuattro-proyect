# Tecnología: Node.js (back, login propio)

Lo específico de un repo de backend Node.js. Lo leen los agentes y lo usa `node stack-config/configurar.mjs` para rellenar la guía `backend/config-repos-back/AGENTS.<repo>.md`. Reglas: `.cursor/rules/backend/nodejs/` (implementación) y `.cursor/rules/backend/login-propio/` (normas comunes). Tipo en la biblioteca de CI/CD: «Backend Node.js» (Node 22; npm, pnpm, yarn o bun; `npm start` en el puerto 3000).

## Stack

Node [RELLENAR versión], TypeScript estricto, [RELLENAR: Fastify | Express 5 | NestJS], `pg`, validación con [RELLENAR: Zod | JSON Schema], tests con [RELLENAR: Vitest | node:test]. Gestor: [RELLENAR: npm | pnpm | yarn | bun] (el del asistente), lock versionado.

## Stack (identidad)

Node [RELLENAR versión], TypeScript estricto, [RELLENAR: Fastify | Express 5 | NestJS], `pg`, `argon2`, validación con [RELLENAR: Zod | JSON Schema], tests con [RELLENAR: Vitest | node:test].

## Estructura

| Ruta | Contenido |
|---|---|
| `src/server.ts` | Crea la app, registra rutas bajo `/api`, escucha en `0.0.0.0:$PORT` |
| `src/routes/` | Un módulo por recurso |
| `src/schemas/` | Validación de entrada |
| `src/services/` | Lógica de negocio (sin objetos del framework) |
| `src/db.ts` | Pool de `pg` y transacción por petición |
| `src/security.ts` | Sesión, CSRF y roles |
| `db/schema.sql` o `migrations/` | Esquema del servicio ([RELLENAR: el elegido]) |
| `test/` | Tests de rutas según el contrato |
| `.env.example` | En la raíz: todas las variables del servicio, sin valores secretos |

## Estructura (identidad)

Igual que un servicio Node.js, más `src/identidad.ts` (contraseñas argon2id, primer administrador, cookie de sesión) y las rutas de sesión y cuenta en `src/routes/`. Es el único servicio que escribe en `sessions`.

## Normas

- Normas de API, identidad y datos: `backend/login-propio/`; implementación Node.js en `backend/nodejs/` (validación por esquema, manejador de errores central con el sobre `{ code, mensaje, data }`, `trust proxy` de un solo salto).
- Scripts de `package.json`: `build`, `start` (lo usa el contenedor), `dev` y `test`.
- Variables: `POSTGRES_*`, `SESSION_SECURE`, `PORT`, `TZ`, `DB_COMPARTIDA`, [RELLENAR: propias].

## Normas (identidad)

- Rutas de sesión y cuenta: `/api/login`, `/api/logout`, `/api/me`, [RELLENAR], `/api/health`, registradas aparte de los hooks de sesión.
- Único servicio que crea, cambia o borra sesiones y usuarios (`backend/login-propio/auth-permisos.mdc`); dueño de `<proyecto>-auth`.
- Variables: además `ADMIN_USER`, `ADMIN_PASSWORD`. Todo cambio en login, sesión, CSRF o roles pasa por Wild Bill.

## Nunca

- SQL concatenado con datos del usuario.
- Dependencias de desarrollo en producción (`npm ci --omit=dev`).
- SQL de esquema o migraciones contra la BD compartida del túnel.

## Despliegue y local

- Biblioteca de CI/CD: tipo «Backend Node.js» (`npm ci` + `build`, `npm ci --omit=dev`, `npm start` en el puerto del asistente, 3000 por defecto). Si cambias `start` o el punto de entrada, avísalo en el PR.
- Local: runtime `nodejs` de `local-dev/` (`node --watch <entry>` con `PORT`; `entry` en `local-dev/services.json`).

## Validación

- Tests según `test.command` de `deploy/deployment.yml` (`npm test`). Nunca contra la BD de despliegue.

## Contexto del proyecto

Detalle de la tecnología para los agentes que trabajan en el proyecto (no se usa al generar guías).

### Stack y autenticación

Node [RELLENAR versión], TypeScript estricto, [RELLENAR: Fastify | Express 5 | NestJS], `pg`, Zod o JSON Schema, argon2. Identidad, datos y sobre: los comunes de login propio (`backend/login-propio/`); implementación en `backend/nodejs/`. Lock del gestor versionado; `npm audit` (o equivalente).

### Principios, índice de reglas e integraciones

- Normas comunes de login propio (`login-propio/`); implementación en TypeScript con [RELLENAR: Fastify | Express 5 | NestJS], `pg` y validación por esquema.

| Tema | Regla (`.cursor/rules/backend/`) | Se adjunta al tocar |
|---|---|---|
| Servidor, rutas `/api`, validación, sobre, errores, salud, scripts | `nodejs/api.mdc` | `backend/**/src/**`, `package.json`, `tsconfig*.json` |
| Sesión, CSRF y roles como hooks o middleware | `nodejs/auth-permisos.mdc` | `src/security*.ts`, `src/routes/`, `src/server.ts` |
| Esquema, migraciones SQL, BD compartida | `nodejs/datos.mdc` | `db/`, `migrations/`, `src/db*` |
