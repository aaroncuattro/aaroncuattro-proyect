# Stack y despliegue

Datos de servidor según la biblioteca. Los agentes los usan como referencia y no los cambian; donde falte un dato o diga `RELLENAR`, preguntar al Capitán (nunca inventar).

## Modo de este producto

El VPS de PRO es Linux **sin Docker**. El despliegue es el **modo nativo** de la biblioteca, no el modo stack. No hay Compose, ni red de contenedores, ni carpeta `/opt/docker/aaroncuattro`. PostgreSQL 16 es el del propio servidor, en `127.0.0.1:5432`. PHP, Python y los estáticos de la web corren en el host. HestiaCP termina TLS y hace de proxy inverso hacia esos procesos.

Las tablas `<!-- stack:… -->` de este archivo las genera `configurar.mjs` con las rutas del modo stack. En este servidor no aplican. La ruta concreta del modo nativo se copia de la biblioteca cuando el usuario deje ese repo accesible. Hasta entonces nadie inventa la ruta ni lanza el asistente.

## Arquitectura

Cada repo despliega solo su parte, en el orden de abajo. El despliegue no aplica SQL. En el servidor no queda un `.env` dentro del código publicado: el secreto llega por el mecanismo del modo nativo.

<!-- stack:componentes -->
| Componente | Repo | Carpeta | En la red | Salud |
|---|---|---|---|---|
| `db` | `aaroncuattro-db` | `/opt/docker/aaroncuattro/db/` | `db:5432` (host: solo `127.0.0.1:5432`) | `pg_isready` |
| `gateway` | `aaroncuattro-gateway` | `/opt/docker/aaroncuattro/gateway/` | Publica `bind_address:published_port` («Entornos») | `/gateway-health` |
| `app-web-client` | `aaroncuattro-app-web-client` | `/opt/docker/aaroncuattro/app-web-client/` | `app-web-client:80` | `/health` (nginx del scaffold) |
| `app-movil-client` | `aaroncuattro-app-movil-client` | `/opt/docker/aaroncuattro/app-movil-client/` | `app-movil-client:80` | `/health` (nginx del scaffold) |
| `service-auth` | `aaroncuattro-service-auth` | `/opt/docker/aaroncuattro/service-auth/` | `service-auth:80` | `/api/health` |
| `microservice-generador-de-presupuestos` | `aaroncuattro-microservice-generador-de-presupuestos` | `/opt/docker/aaroncuattro/microservice-generador-de-presupuestos/` | `microservice-generador-de-presupuestos:8000` | `/api/health` |
<!-- /stack:componentes -->

- Las carpetas de despliegue las crea el primer despliegue de cada repo. `db` y `gateway` no son nombres de aplicación.
- En el servidor los procesos escuchan en `127.0.0.1`. Laravel con el PHP de Hestia, FastAPI con uvicorn, la web como estáticos. `DB_HOST=127.0.0.1` y `DB_PORT=5432`. El hostname `db` no existe.
- Cadena pública: HTTPS `aaroncuattro.com:443` lo termina HestiaCP. Hestia hace de proxy inverso y oculta el puerto. No hay HAProxy ni gateway.
- La release actual de la biblioteca está pensada para Docker y publica un gateway. El usuario va a adaptarla al modo nativo y sin gateway. Hasta esa versión, no se lanza el asistente: crearía contenedores en un servidor que no los tiene.
- Orden (un despliegue por repo, verde antes del siguiente): SQL de `aaroncuattro-db` sobre el PostgreSQL del host → `service-auth` → microservicio de presupuestos → front. El gateway no se despliega.

## Mapa de rutas (gateway)

<!-- stack:mapa -->
| Ruta pública | Destino | Reescritura |
|---|---|---|
| `/` y resto de la SPA | `app-web-client:80` | Ninguna |
| La app móvil no tiene ruta en el dominio | — | Ionic se instala en el dispositivo y llama a los mismos prefijos |
| `/service-auth/<resto>` | `service-auth:80` | → `/api/<resto>` con la query |
| `/microservice-generador-de-presupuestos/<resto>` | `microservice-generador-de-presupuestos:8000` | → `/api/<resto>` con la query |
| `/service-*/health` | — | `404` |
<!-- /stack:mapa -->

- Rutas exactas fuera de la norma: ninguna. La landing y el login viven en la SPA (`/`).
- Prefijos de streaming (SSE): ninguno.
- Cabeceras: conserva `Host`, `Authorization` y cookies; una sola IP de cliente en `X-Forwarded-For`; añade `X-Forwarded-Proto`/`-Host`/`-Prefix`. Peer de confianza: `127.0.0.1` (Hestia está en el mismo VPS). Backends: `TRUSTED_PROXIES=127.0.0.1`.
- El mapa de arriba lo aplica el proxy de Hestia, no un `gateway.conf` de contenedor. Conserva `Host`, cookies y `Authorization`, y pasa la IP del cliente. Los destinos son `127.0.0.1` y el puerto de cada proceso, no nombres de contenedor.
- Cuerpo máximo: 10 MiB (`client_max_body_size 10m` en el proxy de Hestia, y el mismo tope en Laravel y FastAPI). Por encima, `413`. En PHP: `upload_max_filesize=10M` y `post_max_size=12M`.
- Una ruta pública nueva fuera de la norma solo con aprobación (Nixon + Wild Bill si es API de máquinas), añadida a este mapa y a `deploy/gateway.conf` por PR.

## Entornos

<!-- stack:entornos -->
| Entorno | Biblioteca | Host público | Servidor (SSH) | `bind_address` | `published_port` | Despliega |
|---|---|---|---|---|---|---|
| PRE | `pre` | aaroncuattro.com | Sin servidor todavía | — | — | Al fusionar en `develop` |
| PRO | `pro` | aaroncuattro.com | `57.131.153.197:22` | `127.0.0.1` | `443` lo publica Hestia | Al fusionar `develop`→`main`; Run workflow solo con commits de `main` (`restricted: true`) |
<!-- /stack:entornos -->

PRE no se elimina: aún no hay servidor de PRE, y el primer despliegue irá a PRO cuando el usuario lo apruebe. En cuanto exista el servidor, PRE vuelve al flujo normal (fusionar en `develop`).

Todos los repos desplegables habilitan `pre` y `pro`. El `remote_path` será el directorio del modo nativo; no es `/opt/docker/aaroncuattro`. El usuario SSH lo crea Aarón cuando haga falta el primer despliegue o un túnel, limitado a ese directorio. No se usan `testing` ni `production`. Hotfix a `main`: despliega PRO y también PRE; llevarlo a `develop` de inmediato o el siguiente despliegue de PRE lo quitará.

## Datos por repo

| Dato | `aaroncuattro-db` | `aaroncuattro-gateway` | Front | Backends |
|---|---|---|---|---|
| Tipo en el asistente | Base de datos del stack | Gateway del stack | Frontend + tecnología del repo | Backend + tecnología del repo (uno por repo: «Respuestas del asistente» de `15-guia-secretos-env.md`) |
| `stack` | `aaroncuattro` / `db` | `aaroncuattro` / `gateway` | `aaroncuattro` / `app-web-client` (el móvil: `app-movil-client`) | `aaroncuattro` / `service-auth` y `microservice-generador-de-presupuestos` |
| Prefijo público | — | — | `/` | `/service-<servicio>` |
| `test.command` | Sin tests | Sin tests | El del asistente para su tecnología: `npx ng test --watch=false` (Angular con Vitest), `npm test` (React, Vue) | El del asistente: `php artisan test` (Laravel), `pytest` (Flask, FastAPI), `npm test` (Node.js) |
| `env_secret` | `PRE_ENV_FILE` / `PRO_ENV_FILE` | No | No | `PRE_ENV_FILE` / `PRO_ENV_FILE` |
| Local | — | — | `https://127.0.0.1:4200` | Auth `127.0.0.1:5001`, presupuestos `127.0.0.1:5002` |

`aaroncuattro-db` y `aaroncuattro-gateway` solo tienen el workflow de despliegue; las apps, además, `ci.yml` en cada PR a `develop` o `main`. Secretos SSH: `PRE_SSH_*` / `PRO_SSH_*`. Nombres y contenido: `15-guia-secretos-env.md`.

## Base de datos

- PostgreSQL 16 del servidor, scram, zona del proyecto (resto de parámetros: `07-datos.md`). Escucha en `127.0.0.1:5432`, nunca en la LAN. No hay imagen ni volumen de Docker.
- Instancia nueva: los scripts de `aaroncuattro-db/db/` (`.sql` en `db/sql/`) los ejecuta una persona contra ese PostgreSQL, una sola vez, con la instancia vacía. Repetir el primer arranque solo con una base sin datos y solo una persona. Los agentes no aplican SQL en el servidor.
- Cambios de esquema posteriores: nunca en `aaroncuattro-db/db/` (no se re-ejecutan). Son migraciones de la aplicación, compatibles con la versión anterior (primero se añade; en otro despliegue se quita), en `commands.post_deploy` (añadirlo requiere aprobación). La vuelta atrás restaura código, no datos. Antes de migrar en PRO: copia de seguridad, mencionada en el PR.
- FastAPI versiona `db/schema.sql`. En la misma tanda de PR se copia a `aaroncuattro-db/db/sql/` para el primer arranque. Los cambios posteriores son SQL nuevo, aplicado con `commands.post_deploy` y aprobación: los scripts de primer arranque no se vuelven a ejecutar. Laravel sigue con migraciones.

## Configuración, salud y rollback

- El despliegue nativo aplica el secreto de entorno sin dejarlo en el código publicado. Un cambio de secreto entra en el siguiente despliegue de ese repo. Cambiar las contraseñas del secreto de `aaroncuattro-db` tras el primer arranque no cambia las ya grabadas en PostgreSQL.
- `.env.example` en la raíz de cada repo con todas las variables, valor de ejemplo o vacío y un comentario. Configuración siempre por variables de entorno.
- Salud de backends: `GET /api/health`, `2xx` si puede atender, < 5 s, sin autenticación ni sobre ni datos sensibles; no se quita ni se mueve sin aprobación. Se comprueba dentro del contenedor tras cada despliegue; si falla en 180 s, vuelve la versión anterior.
- Rollback: Run workflow con el commit anterior; `deploy-compose … reiniciar` sí está disponible (conserva la configuración); `volver`, no.
