# Tecnología: Flask (back, login propio)

Lo específico de un repo de backend Flask. Lo leen los agentes y lo usa `node stack-config/configurar.mjs` para rellenar la guía `backend/config-repos-back/AGENTS.<repo>.md` (las secciones «(identidad)» sustituyen a las normales en el servicio de identidad). Reglas: `.cursor/rules/backend/flask/` (implementación) y `.cursor/rules/backend/login-propio/` (normas comunes del login propio). Tipo en la biblioteca de CI/CD: «Backend Flask» (Python 3.12; pip, uv o Poetry; gunicorn `app:app` en el puerto 8000).

## Stack

Python [RELLENAR versión], Flask [RELLENAR versión], psycopg 3 (`dict_row`), gunicorn en Docker, PostgreSQL del stack, pytest. Gestor: [RELLENAR: pip | uv | poetry] (el del asistente).

## Stack (identidad)

Python [RELLENAR versión], Flask [RELLENAR versión], psycopg 3, argon2-cffi, gunicorn en Docker, PostgreSQL del stack, pytest.

## Estructura

| Ruta | Contenido |
|---|---|
| `app.py` | Arranque Flask, `ProxyFix(x_for=1, x_proto=1, x_host=1)`, hooks (protección de sesión y CSRF, errores, cookie CSRF) y rutas del dominio bajo `/api` |
| [RELLENAR: módulos de dominio] | Lógica propia del servicio. **No** vive en `comun.py` |
| `comun.py` | Utilidades comunes (`get_db`, sobre de respuesta, `take_arg`, validadores, `csrf_ok`, `session_user` de solo lectura), iguales en todos los servicios Flask del proyecto |
| `db/schema.sql` (y `db/fdw-auth.sql` si lee identidad) | Esquema de la BD del servicio y tablas externas por columnas; copia fiel en `<proyecto>-db/db/` |
| `requirements.txt`, `requirements-dev.txt` | Versiones fijadas (`==`), solo lo que usa el servicio; gunicorn en runtime; `pytest` en dev |
| `tests/` | pytest con el cliente de pruebas de Flask; un test por ruta según el contrato |
| `.env.example` | En la raíz: todas las variables del servicio, sin valores secretos |

Sin front en el servicio: sin rutas de página, `templates/` ni `static/`.

## Estructura (identidad)

| Ruta | Contenido |
|---|---|
| `app.py` | Arranque Flask, `ProxyFix`, hooks y rutas de sesión, cuenta y administración. Creación del primer administrador e invalidación de sesiones al arrancar, omitidas con `DB_COMPARTIDA=true` |
| `identidad.py` | Contraseñas argon2id, primer administrador, normalización, cookie de sesión, [RELLENAR: historial de accesos]. **No** vive en `comun.py` |
| [RELLENAR: p. ej. `administracion.py`] | Empresas, pertenencias, grupos, cupo… |
| `comun.py` | Utilidades comunes, iguales a las de los demás servicios Flask. Este servicio es el único que escribe en `sessions` |
| `db/schema.sql` | Tablas de identidad + `GRANT SELECT` **por columnas** a los usuarios de los servicios que leen por FDW |
| `requirements.txt`, `requirements-dev.txt` | Flask, Werkzeug, psycopg[binary], gunicorn, argon2-cffi; `pytest` en dev |
| `tests/` | pytest: comunes, identidad, sesión y cuenta, administración y esquema |
| `.env.example` | En la raíz: todas las variables del servicio, sin valores secretos |

## Normas

- Normas de API, identidad y datos: `backend/login-propio/` (sobre `{ code, mensaje, data }`, ids por query, `postgres_fdw`, `DB_COMPARTIDA`); implementación Flask en `backend/flask/`.
- Sesión: la valida leyendo identidad de `<proyecto>-auth` por `postgres_fdw`; no crea ni cambia sesiones. Si la sesión no vale, `401` sin tocarla.
- Con `DB_COMPARTIDA=true` no ejecuta nada que cambie el esquema o borre datos en bloque.
- Variables: `POSTGRES_*`, `SESSION_SECURE`, `PORT` (solo local), `TZ`, `DB_COMPARTIDA`, [RELLENAR: propias]. Flask no lee `.env`: en local lo arma el orquestador.

## Normas (identidad)

- Rutas de sesión y cuenta: `/api/login`, `/api/logout`, `/api/me`, [RELLENAR: `/api/me/company`, `/api/registro`…], `/api/health`. Rutas de administración: [RELLENAR].
- Es el **único** servicio que crea, cambia o borra sesiones, usuarios y [RELLENAR: empresas, pertenencias, grupos…] (`backend/login-propio/auth-permisos.mdc`).
- BD: dueño de `<proyecto>-auth` (usuario `<proyecto>_auth`). Un cambio de columnas que otro servicio lee por FDW se avisa a Lipton para alinear `GRANT` y **recrear** la tabla externa.
- Variables: `POSTGRES_*`, `ADMIN_USER`, `ADMIN_PASSWORD`, `SESSION_SECURE`, `PORT` (solo local), `TZ`, `DB_COMPARTIDA`, [RELLENAR]. Todo cambio en login, sesión, CSRF, roles o empresas pasa por Wild Bill.

## Nunca

- Quitar gunicorn de las dependencias.
- Rutas fuera de `/api` o dependientes del prefijo público.
- SQL de esquema o borrados en bloque contra la BD compartida del túnel.

## Despliegue y local

- Biblioteca de CI/CD: tipo «Backend Flask», arranque gunicorn `app:app` en el puerto 8000 (el del asistente). Si cambias el módulo o el objeto Flask, avísalo en el PR.
- Local: runtime `flask` de `local-dev/` (`python app.py` desde el `.venv`; el orquestador arma el entorno).

## Validación

- Tests según `test.command` de `deploy/deployment.yml` (`pytest`). Nunca contra la BD de despliegue.

## Contexto del proyecto

Detalle de la tecnología para los agentes que trabajan en el proyecto (no se usa al generar guías).

### Stack y autenticación

| Capa | Tecnología |
|---|---|
| Backend | Python [RELLENAR versión], Flask [RELLENAR versión], psycopg 3, gunicorn (Docker), argon2-cffi [RELLENAR: otras, p. ej. cryptography]. Servicios API: [RELLENAR] |
| Tests back | pytest con el cliente de pruebas de Flask |
| BD desde la app | `db/schema.sql` por servicio; identidad leída con `postgres_fdw` (tablas externas de solo lectura) |

Autenticación (flujo completo en `.cursor/rules/backend/login-propio/auth-permisos.mdc`):

- Usuario y contraseña propios (argon2id), política de contraseña y bloqueo por intentos; [RELLENAR: registro con solicitud que aprueba un administrador, o sin registro público].
- `<proyecto>-service-auth` abre y cierra la sesión; los demás servicios la validan leyendo `sessions` de `<proyecto>-auth` como tabla externa de solo lectura.
- Cookie de sesión `HttpOnly`, `SameSite=Lax`, `Secure` con `SESSION_SECURE=1`; en BD solo el hash del token, con la empresa activa. El front no lee la cookie: usa `withCredentials`.
- CSRF de doble envío: cookie legible + cabecera `X-CSRF-Token` en toda mutación.
- Roles y multiempresa: [RELLENAR]. Menú fijo por rol en el front (regla `backend/login-propio/menu.mdc`).

Dependencias: `requirements.txt` fijado (`==`) por servicio, cada uno solo con lo que usa; `pytest` en `requirements-dev.txt`. `ProxyFix` viene con Werkzeug.

### Principios, índice de reglas e integraciones

- Normas comunes de login propio en `login-propio/` (API, identidad, datos, menú): rutas bajo `/api`, ids por query, sobre `{ code, mensaje, data }`. Cada ruta vive en un solo servicio.
- `service-auth` abre y cierra sesiones y administra usuarios y roles; los demás leen las tablas de identidad que necesitan como tablas externas de solo lectura (`postgres_fdw`) y las usan en sus `JOIN`.
- Utilidades comunes (`comun.py`) iguales en todos los servicios, con tests que fijan su comportamiento; un paquete compartido lo decide Nixon.
- Comportamientos obligatorios: cookie CSRF en los `GET` de `/api/*` si falta; detrás del gateway `ProxyFix(x_for=1, x_proto=1, x_host=1)` para que `request.remote_addr` sea la IP real; con `DB_COMPARTIDA=true` no se crea el primer administrador ni se invalidan sesiones al arrancar (`flask/datos.mdc`); sin rutas de página, `templates/` ni `static/`; sin FK entre BD; pytest en cada servicio sobre sus rutas y estos comportamientos.

| Tema | Regla (`.cursor/rules/backend/`) | Se adjunta al tocar |
|---|---|---|
| Implementación de la API (Blueprint `/api`, `after_request`, `get_db`, gunicorn) | `flask/api.mdc` | `backend/**/*.py`, `requirements*.txt` |
| Implementación de login, sesión, CSRF y roles | `flask/auth-permisos.mdc` | `backend/**/*.py` |
| Implementación de datos (`db/schema.sql`, FDW, `DB_COMPARTIDA`) | `flask/datos.mdc` | `backend/**/db/**`, `comun.py` |

Reparto de rutas y lógica por servicio: [RELLENAR: tabla con rutas, lógica propia, BD/usuario y variables de cada servicio].
