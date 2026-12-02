# Tecnología: FastAPI (back, login propio)

Lo específico de un repo de backend FastAPI. Lo leen los agentes y lo usa `node stack-config/configurar.mjs` para rellenar la guía `backend/config-repos-back/AGENTS.<repo>.md`. Reglas: `.cursor/rules/backend/fastapi/` (implementación) y `.cursor/rules/backend/login-propio/` (normas comunes). Tipo en la biblioteca de CI/CD: «Backend FastAPI» (Python 3.12; pip, uv o Poetry; uvicorn `main:app` en el puerto 8000).

## Stack

Python 3.12, FastAPI, Pydantic v2, uvicorn, psycopg 3 con `psycopg_pool`, pytest + httpx. Sin SQLAlchemy. Gestor: pip (el del asistente).

## Stack (identidad)

No aplica: en este producto la identidad es Laravel. Un microservicio FastAPI no hashea contraseñas ni abre sesión.

## Estructura

| Ruta | Contenido |
|---|---|
| `main.py` | `app = FastAPI(...)`, router `/api` y `lifespan` |
| `app/api/` | Routers por recurso (`APIRouter`), montados bajo `prefix="/api"` |
| `app/schemas/` | Modelos Pydantic v2 de entrada y salida |
| `app/services/` | Lógica de negocio (sin FastAPI dentro) |
| `app/db.py` | Pool de conexiones y transacción por petición |
| `app/security.py` | Dependencias de sesión, CSRF y roles |
| `db/schema.sql` | Esquema del servicio. Fuente de verdad. Sin Alembic |
| `tests/` | pytest + `TestClient` |
| `.env.example` | En la raíz: todas las variables del servicio, sin valores secretos |

## Estructura (identidad)

Igual que un servicio FastAPI, más `app/identidad.py` (contraseñas argon2id, primer administrador, cookie de sesión) y las rutas de sesión y cuenta en `app/api/`. Es el único servicio que escribe en `sessions`.

## Normas

- Normas de API, identidad y datos: `backend/login-propio/`; implementación FastAPI en `backend/fastapi/` (Pydantic con `extra="forbid"`, dependencias de sesión y CSRF en el router, sobre `{ code, mensaje, data }` en un único punto).
- Manejadores `async def` solo si todo lo que llaman es asíncrono.
- Variables: `POSTGRES_*`, `PORT` (solo local), `TZ`, `DB_COMPARTIDA`, `PASSPORT_PUBLIC_KEY`, `AUTH_COOKIE_NAME`, conexión de solo lectura a `aaroncuattro-auth` y `SECRETOS_CIFRADO_CLAVE`.

## Normas (identidad)

- En este producto un microservicio FastAPI no tiene login. La ruta pública es `/api/health`. La identidad está en `stacks/laravel.md`.
- Único servicio que crea, cambia o borra sesiones y usuarios (`backend/login-propio/auth-permisos.mdc`); dueño de `aaroncuattro-auth`.
- Variables: además `ADMIN_USER`, `ADMIN_PASSWORD`. Todo cambio en login, sesión, CSRF o roles pasa por Wild Bill.

## Nunca

- `CORSMiddleware` (front y API comparten origen) o documentación OpenAPI publicada en el gateway sin aprobación.
- `pytest` o `httpx` en las dependencias de producción.
- SQL de esquema o migraciones contra la BD compartida del túnel.

## Despliegue y local

- Biblioteca de CI/CD: tipo «Backend FastAPI», arranque `uvicorn main:app --host 0.0.0.0 --port 8000 --workers 2` (el del asistente; detrás del gateway con `--proxy-headers`). Si cambias `main:app`, avísalo en el PR.
- Local: runtime `fastapi` de `local-dev/` (`python -m uvicorn <entry> --reload` desde el `.venv`; `entry` en `local-dev/services.json`).

## Validación

- Tests según `test.command` de `deploy/deployment.yml` (`pytest`, con `httpx`). Nunca contra la BD de despliegue.

## Contexto del proyecto

Detalle de la tecnología para los agentes que trabajan en el proyecto (no se usa al generar guías).

### Stack y autenticación

Python 3.12, FastAPI, Pydantic v2, uvicorn, psycopg 3 con `psycopg_pool`, pytest + httpx. En este producto un servicio FastAPI es un microservicio: no crea usuarios ni emite tokens. Valida el token de Passport (`PASSPORT_PUBLIC_KEY` y lectura de `aaroncuattro-auth`) y aplica la empresa y el rol. Dependencias fijadas en `requirements.txt` o `pyproject.toml` con lock.

### Principios, índice de reglas e integraciones

- La identidad está en Laravel (`01-stack.md`). Aquí solo el dominio del microservicio, bajo `/api`, con Pydantic v2. El sobre de respuesta es el de FastAPI (`{ code, mensaje, data }`). `DB_COMPARTIDA` se respeta igual.

| Tema | Regla (`.cursor/rules/backend/`) | Se adjunta al tocar |
|---|---|---|
| Routers, Pydantic, sobre, errores, salud, uvicorn | `fastapi/api.mdc` | `backend/**/*.py`, `pyproject.toml`, `requirements*.txt` |
| Sesión, CSRF y roles como dependencias | `fastapi/auth-permisos.mdc` | `app/security*.py`, `app/api/`, `main.py` |
| Esquema, migraciones (SQL o Alembic), BD compartida | `fastapi/datos.mdc` | `db/`, `alembic/`, `app/models/`, `app/db.py` |
