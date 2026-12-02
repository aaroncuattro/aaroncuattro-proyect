# AGENTS.aaroncuattro-microservice-generador-de-presupuestos.md — repo backend `aaroncuattro-microservice-generador-de-presupuestos` (FastAPI)

Servicio del proyecto **aaroncuattro**, tecnología **FastAPI**. Lee el contexto pertinente en `../../.cursor/context/` (lo específico de la tecnología en `../../.cursor/context/stacks/fastapi.md`), las reglas comunes en `../AGENTS.back.md` y este archivo antes de editar. Si un dato necesario falta o está en `RELLENAR`, pregunta al Capitán; no supongas contratos, datos, autenticación ni comandos.

## Identificación y estructura

- Repo: `aaroncuattro-microservice-generador-de-presupuestos` (`git@github.com:aaroncuattro/aaroncuattro-microservice-generador-de-presupuestos.git`) | Componente del stack: `microservice-generador-de-presupuestos` | Rutas: `/api/*`, con `GET /api/health` (prefijo público en el gateway y en el proxy del front: `/microservice-generador-de-presupuestos`, con strip a `/api`) | Edición: Brigada Toye; esquema: Lipton
- Propósito: generador de presupuestos de la empresa del token; dueño de la BD `aaroncuattro-microservice-generador-de-presupuestos` (usuario `aaroncuattro_microservice_generador_de_presupuestos`).
- Stack: Python 3.12, FastAPI, Pydantic v2, uvicorn, psycopg 3 con pool, pytest + httpx. Sin SQLAlchemy. Gestor: pip (el del asistente). Norma en `../../.cursor/context/01-stack.md` y `06-backend.md`.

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

## API y datos

Reglas comunes de back (`../../.cursor/rules/backend/*.mdc`) y de la tecnología (`../../.cursor/rules/backend/fastapi/`), que Cursor adjunta solas a este repo; índice en `../../.cursor/context/06-backend.md`. Contrato en `../../.cursor/context/08-contratos.md` (avisa antes de romperlo); datos en `07-datos.md`.

- Normas de API, identidad y datos: `backend/login-propio/`; implementación FastAPI en `backend/fastapi/` (Pydantic con `extra="forbid"`, dependencias de sesión y CSRF en el router, sobre `{ code, mensaje, data }` en un único punto).
- Manejadores `async def` solo si todo lo que llaman es asíncrono.
- Variables: `POSTGRES_*`, `PORT` (solo local), `TZ`, `DB_COMPARTIDA`, `PASSPORT_PUBLIC_KEY`, `AUTH_COOKIE_NAME`, conexión de solo lectura a `aaroncuattro-auth` y `SECRETOS_CIFRADO_CLAVE`.
- Endpoints públicos: solo `GET /api/health`. El resto exige el token de Passport.
- Secretos: variables de entorno, nunca valores en el repo; `.env.example` en la raíz con todas las variables.

### Cosas que NUNCA

- Escribir secretos en código, logs o `.env.example`.
- Editar `.github/workflows/` o `deploy/` fuera de lo permitido en `13-ci-cd-metodologia.md`.
- Cambiar el frontend ni escribir en la BD de otro servicio.
- `CORSMiddleware` (front y API comparten origen) o documentación OpenAPI publicada en el gateway sin aprobación.
- `pytest` o `httpx` en las dependencias de producción.
- SQL de esquema o migraciones contra la BD compartida del túnel.

## Despliegue y local

- Despliegue: componente `microservice-generador-de-presupuestos` del stack (`../../.cursor/context/14-stack-despliegue.md`), `env_secret` `PRE_ENV_FILE`/`PRO_ENV_FILE`; la BD es el componente `db`.
- Biblioteca de CI/CD: tipo «Backend FastAPI», arranque `uvicorn main:app --host 0.0.0.0 --port 8000 --workers 2` (el del asistente; detrás del gateway con `--proxy-headers`). Si cambias `main:app`, avísalo en el PR.
- Local: runtime `fastapi` de `local-dev/` (`python -m uvicorn <entry> --reload` desde el `.venv`; `entry` en `local-dev/services.json`).
- Arranque local: `node local-dev/start.mjs --backend=microservice-generador-de-presupuestos` desde la raíz padre (puerto `5002`; `../../local-dev/README.md`).

## Validación y límites

- Tests según `test.command` de `deploy/deployment.yml` (`pytest`, con `httpx`). Nunca contra la BD de despliegue.
- Edita solo este servicio. Los cambios de esquema siguen `../../.cursor/context/07-datos.md` con Lipton. Dependencias nuevas requieren justificación al Capitán.
