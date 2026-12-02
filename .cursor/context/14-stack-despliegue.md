# Stack y despliegue

Datos de servidor según la biblioteca (modo stack). Los agentes los usan como referencia y no los cambian; donde falte un dato o diga `RELLENAR`, preguntar al Capitán (nunca inventar).

## Arquitectura

Producto `<proyecto>` en `/opt/docker/<proyecto>/`: un `docker-compose.yml` generado por el despliegue (no se edita), proyecto Compose `<proyecto>`, red `<proyecto>_default`. Cada repo despliega solo su componente (`up -d --no-deps --wait <servicio>`); nunca `down` ni `--remove-orphans`; el despliegue no aplica SQL ni toca volúmenes. En el servidor no hay ningún `.env`.

<!-- stack:componentes -->
| Componente | Repo | Carpeta | En la red | Salud |
|---|---|---|---|---|
| `db` | `<proyecto>-db` | `/opt/docker/<proyecto>/db/` | `db:5432` (host: solo `127.0.0.1:5432`) | `pg_isready` |
| `gateway` | `<proyecto>-gateway` | `/opt/docker/<proyecto>/gateway/` | Publica `bind_address:published_port` («Entornos») | `/gateway-health` |
| `[RELLENAR: front, p. ej. app-web-client]` | `[RELLENAR]` | `/opt/docker/<proyecto>/[RELLENAR]/` | `[RELLENAR]:80` | `/health` (nginx del scaffold) |
| `service-auth` | `<proyecto>-service-auth` | `/opt/docker/<proyecto>/service-auth/` | `service-auth:[RELLENAR: puerto interno]` | `/api/health` |
| `service-[RELLENAR]` | `<proyecto>-service-[RELLENAR]` | `/opt/docker/<proyecto>/service-[RELLENAR]/` | `service-[RELLENAR]:[RELLENAR]` | `/api/health` |
<!-- /stack:componentes -->

- Las carpetas las crea el primer despliegue de cada repo; no se crean a mano. Nombres reservados: `data`, `releases`; `db` y `gateway` no pueden ser nombres de aplicación.
- Apps sin puertos publicados. Backends: comando de arranque el que registra el asistente para su tecnología (por defecto: php-fpm + nginx en Laravel, gunicorn `app:app` en Flask, uvicorn `main:app` en FastAPI, `npm start` en Node.js; `01-stack.md`); `DB_HOST=db`, `DB_PORT=5432`.
- Cadena pública: HTTPS `<host>:443` → [RELLENAR: proxy de entrada con TLS, p. ej. HAProxy] → gateway `bind_address:published_port` → componentes por nombre.
- Orden para levantar o redesplegar todo (un despliegue por repo, verde antes del siguiente): `<proyecto>-db` → backends (auth primero) → front → `<proyecto>-gateway`. El gateway arranca aunque falten apps (`502` para ellas) y no toca la BD; recrearlo corta unos segundos.

## Mapa de rutas (gateway)

<!-- stack:mapa -->
| Ruta pública | Destino | Reescritura |
|---|---|---|
| `/` y resto de la SPA | `[RELLENAR: front]:80` | Ninguna |
| `/service-auth/<resto>` | `service-auth:[RELLENAR]` | → `/api/<resto>` con la query |
| `/service-[RELLENAR]/<resto>` | `service-[RELLENAR]:[RELLENAR]` | → `/api/<resto>` con la query |
| `/service-*/health` | — | `404` |
<!-- /stack:mapa -->

- Rutas exactas fuera de la norma (destino y reescritura): [RELLENAR, o «ninguna»].
- Prefijos sin búfer y con timeout largo solo si sirven streaming (SSE): [RELLENAR, o «ninguno»].
- Cabeceras: conserva `Host`, `Authorization` y cookies; una sola IP de cliente en `X-Forwarded-For`; añade `X-Forwarded-Proto`/`-Host`/`-Prefix`. Peer de confianza (`set_real_ip_from`): [RELLENAR: IP del proxy de entrada]. Backends: `TRUSTED_PROXIES` acorde.
- Reglas del `gateway.conf`: resolver el nombre en cada petición (`resolver` de Docker con `valid=10s` y variable en `proxy_pass`); `real_ip` con `set_real_ip_from` del peer y `X-Forwarded-For $remote_addr`; ningún `proxy_set_header` dentro de una `location`; resto de la ruta desde `$request_uri`, sin `rewrite`; upstreams sin alias.
- Cuerpo máximo: [RELLENAR: p. ej. 4 MiB, el del mapa de la biblioteca] (mapa del gateway y límite de la app; por encima, `413`).
- Una ruta pública nueva fuera de la norma solo con aprobación (Nixon + Wild Bill si es API de máquinas), añadida a este mapa y a `deploy/gateway.conf` por PR.

## Entornos

<!-- stack:entornos -->
| Entorno | Biblioteca | Host público | Servidor (SSH) | `bind_address` | `published_port` | Despliega |
|---|---|---|---|---|---|---|
| PRE | `pre` | [RELLENAR] | [RELLENAR: host:puerto] | [RELLENAR] | [RELLENAR] | Al fusionar en `develop` |
| PRO | `pro` | [RELLENAR] | [RELLENAR: host:puerto] | [RELLENAR] | [RELLENAR] | Al fusionar `develop`→`main`; Run workflow solo con commits de `main` (`restricted: true`) |
<!-- /stack:entornos -->

Todos los repos desplegables habilitan `pre` y `pro`, con `remote_path` `/opt/docker/<proyecto>` y usuario SSH de despliegue [RELLENAR]; no se usan `testing` ni `production`. Hotfix a `main`: despliega PRO y también PRE; llevarlo a `develop` de inmediato o el siguiente despliegue de PRE lo quitará.

## Datos por repo

| Dato | `<proyecto>-db` | `<proyecto>-gateway` | Front | Backends |
|---|---|---|---|---|
| Tipo en el asistente | Base de datos del stack | Gateway del stack | Frontend + tecnología del repo | Backend + tecnología del repo (uno por repo: «Respuestas del asistente» de `15-guia-secretos-env.md`) |
| `stack` | `<proyecto>` / `db` | `<proyecto>` / `gateway` | `<proyecto>` / `[RELLENAR]` | `<proyecto>` / `service-<servicio>` |
| Prefijo público | — | — | `/` | `/service-<servicio>` |
| `test.command` | Sin tests | Sin tests | El del asistente para su tecnología: `npx ng test --watch=false` (Angular con Vitest), `npm test` (React, Vue) | El del asistente: `php artisan test` (Laravel), `pytest` (Flask, FastAPI), `npm test` (Node.js) |
| `env_secret` | `PRE_ENV_FILE` / `PRO_ENV_FILE` | No | No | `PRE_ENV_FILE` / `PRO_ENV_FILE` |
| Local | — | — | `https://127.0.0.1:[RELLENAR]` | Puertos de `local-dev/services.json` |

`<proyecto>-db` y `<proyecto>-gateway` solo tienen el workflow de despliegue; las apps, además, `ci.yml` en cada PR a `develop` o `main`. Secretos SSH: `PRE_SSH_*` / `PRO_SSH_*`. Nombres y contenido: `15-guia-secretos-env.md`.

## Base de datos

- `db`: `postgres:[RELLENAR versión]-alpine` o imagen con scripts de primer arranque, volumen `<proyecto>_db-data`, scram, zona del proyecto (resto de parámetros: `07-datos.md`). Sin puerto a la LAN.
- Instancia nueva: scripts numerados en el primer nivel de `db/` de `<proyecto>-db` (`.sql` en `db/sql/`), por socket y con contraseñas solo del entorno; PostgreSQL los ejecuta una vez con el volumen vacío. Repetir el primer arranque (borrar el volumen) solo con una base sin datos y solo una persona.
- Cambios de esquema posteriores: nunca en `<proyecto>-db/db/` (no se re-ejecutan). Son migraciones de la aplicación, compatibles con la versión anterior (primero se añade; en otro despliegue se quita), en `commands.post_deploy` (añadirlo requiere aprobación). La vuelta atrás restaura código, no datos. Antes de migrar en PRO: copia de seguridad, mencionada en el PR.
- [RELLENAR: si algún servicio versiona un `schema.sql` de referencia, se copia a `<proyecto>-db/db/` en la misma tanda de PR]

## Configuración, salud y rollback

- El despliegue envía el `.env` del secreto por SSH, lo deja en `/dev/shm` mientras Compose crea los contenedores y lo borra; un cambio de secreto aplica en el siguiente despliegue de ese repo. Cambiar las contraseñas del secreto de `<proyecto>-db` tras el primer arranque no cambia las ya grabadas.
- `.env.example` en la raíz de cada repo con todas las variables, valor de ejemplo o vacío y un comentario. Configuración siempre por variables de entorno.
- Salud de backends: `GET /api/health`, `2xx` si puede atender, < 5 s, sin autenticación ni sobre ni datos sensibles; no se quita ni se mueve sin aprobación. Se comprueba dentro del contenedor tras cada despliegue; si falla en 180 s, vuelve la versión anterior.
- Rollback: Run workflow con el commit anterior; `deploy-compose … reiniciar` sí está disponible (conserva la configuración); `volver`, no.
