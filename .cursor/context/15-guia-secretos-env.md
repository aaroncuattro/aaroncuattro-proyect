# Operativa de personas: secretos, `PRE_ENV_FILE`/`PRO_ENV_FILE`, SQL y asistente

Todo lo de este archivo lo ejecuta **una persona**; los agentes lo consultan para preparar o explicar, nunca lo ejecutan, y nunca leen, copian ni pegan valores. Arquitectura y datos: `14-stack-despliegue.md`.

Docs de la biblioteca (`aaroncuattro/github-actions-library`): `docs/puesta-en-marcha-stack.md` (primer despliegue, solución de problemas, alta del secreto de entorno), `docs/modo-stack.md`, `docs/clave-despliegue.md` y las guías de servidor de PRE y PRO.

## Secretos de GitHub Actions (solo nombres)

Mismo juego en todos los repos desplegables, con prefijo `PRE_` o `PRO_` según el entorno:

| Nombre | Para qué |
|---|---|
| `<ENT>_SSH_HOST`, `<ENT>_SSH_USER`, `<ENT>_SSH_PRIVATE_KEY`, `<ENT>_SSH_KNOWN_HOSTS` | Destino SSH del despliegue |
| `<ENT>_ENV_FILE` | `.env` del componente; solo `aaroncuattro-db` y los backends. No se guarda en el servidor |

La biblioteca los referencia como `host_secret`, `user_secret`, `ssh_key_secret`, `known_hosts_secret`, `env_secret`. Datos no secretos (host, puerto y usuario SSH, `bind_address`, `published_port`): «Entornos» de `14-stack-despliegue.md`; PRO es destino `restricted: true`. El repo raíz de configuración no lleva secretos (no se despliega). `TESTLAB_URL`/`TESTLAB_API_KEY` viven en los repos que envían resultados de tests y no hacen falta para desplegar. Comprobación: en GitHub, Settings → Secrets and variables → Actions de cada repo (nombres y fechas, no valores).

## Alta o rotación de la clave SSH

1. Infra genera el par en el servidor, autoriza la pública para el usuario de despliegue y entrega la privada una vez por el gestor de contraseñas (nunca por chat, PR ni archivo).
2. Una persona la pega en GitHub: Settings → Secrets and variables → Actions (`PRE_SSH_PRIVATE_KEY`/`PRO_SSH_PRIVATE_KEY`).
3. Desde un clon de `github-actions-library`, el script de configuración de secretos SSH de la biblioteca con la huella que Infra dio fuera del chat; primero en modo solo comprobación. Escribe host/user/known_hosts con prefijo `PRE_`/`PRO_`.
4. Confirmar en la lista de secretos del repo.

## Contenido de `PRE_ENV_FILE`/`PRO_ENV_FILE` (nombres)

Mismos nombres en los dos entornos; valores propios de cada uno. Alta: archivo temporal fuera de cualquier repo → secreto del repo en GitHub → borrar el temporal. Una variable por línea (`NOMBRE=valor`), sin comillas salvo espacios; otras líneas se rechazan.

<!-- stack:env -->
| Repo | Variables |
|---|---|
| `aaroncuattro-db` | `POSTGRES_PASSWORD` (superusuario) y una contraseña por rol de servicio: `POSTGRES_AUTH_PASSWORD`, `POSTGRES_MICROSERVICE_GENERADOR_DE_PRESUPUESTOS_PASSWORD` (solo se usan en el primer arranque) |
| `aaroncuattro-service-auth` | `APP_*`, `DB_CONNECTION=pgsql`, `DB_HOST=db`, `DB_PORT=5432`, `DB_DATABASE=aaroncuattro-auth`, `DB_USERNAME=aaroncuattro_auth`, `DB_PASSWORD`, `DB_COMPARTIDA=false`, `TZ=Europe/Madrid`, `PASSPORT_PRIVATE_KEY`, `PASSPORT_PUBLIC_KEY`, `AUTH_COOKIE_NAME`, `FRONTEND_URLS`, `ADMIN_GLOBAL_EMAIL`, `MAIL_*`, `TRUSTED_PROXIES` |
| `aaroncuattro-microservice-generador-de-presupuestos` | `POSTGRES_HOST=db`, `POSTGRES_PORT=5432`, `POSTGRES_DB=aaroncuattro-microservice-generador-de-presupuestos`, `POSTGRES_USER=aaroncuattro_microservice_generador_de_presupuestos`, `POSTGRES_PASSWORD`, `TZ=Europe/Madrid`, `DB_COMPARTIDA=false`, `PASSPORT_PUBLIC_KEY`, `AUTH_COOKIE_NAME`, conexión de solo lectura a `aaroncuattro-auth`, `SECRETOS_CIFRADO_CLAVE`, `TRUSTED_PROXIES` |
<!-- /stack:env -->

- Patrón Flask: en lugar de las `DB_*`/`APP_*` de Laravel, `POSTGRES_HOST=db`, `POSTGRES_PORT=5432`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `SESSION_SECURE=1`, `FLASK_DEBUG=0`, `TZ`, `DB_COMPARTIDA=false`; en `service-auth` además `ADMIN_USER` y `ADMIN_PASSWORD`. `PORT` no hace falta en servidor (gunicorn no lo usa). <!-- tech:login-propio -->
- Front y gateway no llevan `.env` ni secreto de entorno.
- `DB_PASSWORD` de cada backend = la de su rol en `aaroncuattro-db`. Los SQL de primer arranque crean esos usuarios con esas contraseñas y las bases de cada servicio.
- Orden: secreto de `aaroncuattro-db` → SQL de primer arranque en el PostgreSQL del host → secretos de backends → desplegar apps. No se despliega el gateway. En el servidor el host de base es `127.0.0.1`, no `db`. No queda un `.env` dentro del código publicado.

## SQL de una instancia nueva

PostgreSQL lo ejecuta una vez con el volumen vacío; el pipeline no lo reaplica. Contrato de referencia: `backend/aaroncuattro-db/fixtures/postgres-dev/README.md`.

1. Init: roles, bases, `REVOKE` de `PUBLIC`, permisos de solo lectura entre servicios y `pg_hba`. Sin tablas.
2. `service-auth` crea su esquema con migraciones de Laravel en el primer despliegue (`commands.post_deploy`, con aprobación) y después los seeders de roles, menú y el primer `superuser`.
3. El generador de presupuestos aplica `db/schema.sql` una vez, desde la copia en `aaroncuattro-db/db/sql/`, cuando el volumen está vacío. Los cambios posteriores van por `commands.post_deploy`, con aprobación. Depende de que `aaroncuattro-auth` ya exista, porque el microservicio la lee.

UTF-8, misma collation en todas las bases, zona del proyecto, scram, `5432` nunca a internet. Refrescos o copias de datos: los decide el usuario; Lipton y Buck preparan el procedimiento.

## Respuestas del asistente (referencia, no orden de lanzarlo)

<!-- stack:asistente -->
| Repo | Tipo | Producto / servicio | Notas |
|---|---|---|---|
| `aaroncuattro-db` | Base de datos del stack | `aaroncuattro` / `db` | Scripts de primer arranque en `db/` |
| `aaroncuattro-gateway` | Gateway del stack | `aaroncuattro` / `gateway` | `published_port` de «Entornos»; mapa en `deploy/gateway.conf` |
| `aaroncuattro-app-web-client` | Frontend Angular | `aaroncuattro` / `app-web-client` | Por gateway, sin publish ni secreto de entorno |
| `aaroncuattro-app-movil-client` | Frontend Angular | `aaroncuattro` / `app-movil-client` | Por gateway, sin publish ni secreto de entorno |
| `aaroncuattro-service-auth` | Backend Laravel | `aaroncuattro` / `service-auth` | Puerto interno 80; arranque y salud `/api/health` de `14-stack-despliegue.md` |
| `aaroncuattro-microservice-generador-de-presupuestos` | Backend FastAPI | `aaroncuattro` / `microservice-generador-de-presupuestos` | Puerto interno 8000; arranque y salud `/api/health` de `14-stack-despliegue.md` |
<!-- /stack:asistente -->

- Modalidad nativa, sin Docker en el servidor. `service-auth`: PHP 8.3 de Hestia. Generador de presupuestos: Python 3.12, uvicorn en `127.0.0.1`. Fronts: estáticos de la build (Node 22 solo al construir).
- Tests: el `test.command` de «Datos por repo» de `14-stack-despliegue.md`; `aaroncuattro-db` y gateway sin tests.
- Entornos `pre` y `pro`, en servidores distintos y habilitados en todos los repos desplegables; puertos SSH, `bind_address` y `published_port` de la tabla «Entornos» (nunca SSH `22` si el servidor usa otro). PRO con `restricted: true`.
- Apps: Hestia hace de proxy inverso hacia `127.0.0.1`. La salud no la comprueba un contenedor.
