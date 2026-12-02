# Zona backend — [Nombre del proyecto]

Límites/repos: `.cursor/context/02-repositorios.md`. Normas de servidor: reglas `.cursor/rules/backend/` (índice en `06-backend.md`); contratos: `08-contratos.md`; datos: `07-datos.md`. Cada repo clonado bajo `backend/<repo>/` tiene su guía en `backend/config-repos-back/AGENTS.<nombre>.md`. `config-repos-back/` no es un repo de código.

Si falta un dato o está en `RELLENAR`, pregunta al Capitán. Brigada Toye edita esta zona; no modifica `frontend/`.

## Tecnología de cada backend

Las tecnologías posibles son las que despliega la biblioteca de CI/CD: tabla en `.cursor/context/01-stack.md`. Laravel usa el patrón de identidad de la compañía (SAML y Passport, menú administrado); Flask, FastAPI y Node.js, login propio (sesión por cookie y CSRF, menú fijo por rol). Lo específico de cada tecnología está en `.cursor/context/stacks/<tecnología>.md` y en sus reglas `.cursor/rules/backend/<tecnología>/`. Lo normal es que todos los servicios compartan patrón de identidad.

Normas comunes del login propio: `.cursor/rules/backend/login-propio/`. <!-- tech:login-propio -->

Alta de un repo de backend (lo prepara Buck; lo aprueba el usuario, porque cambia reglas y contexto):
1. `node stack-config/configurar.mjs` desde la raíz: registra el repo con su tecnología y genera su guía `AGENTS.<repo>.md`, su entrada en `local-dev/services.json` y las reglas que tocan (manual: `stack-config/README.md`).
2. Clonar el repo en `backend/<repo>` (paso manual).
3. Completar los `[RELLENAR]` de la guía nueva.

## Servicios

| Servicio | Rutas | Responsabilidad |
|---|---|---|
| `<proyecto>-service-auth` | `/api/*`; gateway `/service-auth` (local: `127.0.0.1:[RELLENAR puerto]`) | Identidad, sesión, usuarios, roles y permisos (con Laravel, también el menú administrado de toda la aplicación). Dueño de la BD de auth |
| `[RELLENAR]` | `/api/*`; gateway `/service-[RELLENAR]` (local: `127.0.0.1:[RELLENAR puerto]`) | [RELLENAR]. Dueño de su BD de dominio; lee identidad de la BD de auth en solo lectura |
| `<proyecto>-db` | — | Componente `db` del stack: PostgreSQL, SQL de primer arranque, fixture de CI. Sin lógica de app (guía `AGENTS.<proyecto>-db.md`, desde `AGENTS.proyecto-db.md`) |
| `<proyecto>-gateway` | nginx | Componente `gateway` del stack: mapa de rutas público. Sin lógica de app (guía `AGENTS.<proyecto>-gateway.md`, desde `AGENTS.proyecto-gateway.md`) |

Contrato y autenticación según la tecnología (`06-backend.md`, `08-contratos.md`). Mensajes en el idioma y tratamiento de `09-identidad.md`. Ramas: `<tipo>/<descripcion>` → `develop` → `main` (`hotfix/` desde `main`); sin `master` (`02-repositorios.md`). Arranque local: `node local-dev/start.mjs --backend=<id>` desde la raíz (contra la BD de PRE por túnel, `DB_COMPARTIDA=true`; `--db` solo para el fixture); cada backend se registra en `local-dev/services.json` (`local-dev/README.md`). Despliegue y contenedor (salud `/api/health`, BD `db`): `14-stack-despliegue.md`; ramas, PR y `deploy/`: `13-ci-cd-metodologia.md`.

## Intervención

- Lipton interviene antes de Toye si cambia el esquema de cualquier BD. Cada esquema solo se cambia desde su servicio dueño (`07-datos.md`).
- Wild Bill interviene en identidad (SAML y tokens, o login, sesión y CSRF), roles y permisos, formularios, archivos subidos, endpoints públicos o dependencias nuevas.
- Tab prueba cada cambio con el `test.command` del repo (`.cursor/context/stacks/<tecnología>.md`) y entrega los resultados según `11-convenciones.md`. Si falta un dato, no inventa comando ni envío.
- Buck atiende `local-dev/`, `.env.example`, el fixture de `<proyecto>-db`, el mapa del gateway (con Wild Bill) y la coherencia con la biblioteca de CI/CD; no supone destinos ni credenciales ni aplica SQL en servidor.

## No tocar

- Repos de `frontend/`.
- Secretos y credenciales (identidad, BD, API keys) solo en variables de entorno o en los secretos de GitHub (`PRE_ENV_FILE`/`PRO_ENV_FILE`); nunca se lee ni copia un `.env`.
- `.github/workflows/` y `deploy/` fuera de lo permitido en `13-ci-cd-metodologia.md`.
- No cambiar esquema ni borrar datos contra la BD compartida del túnel; todo backend implementa el bloqueo `DB_COMPARTIDA` (regla `datos.mdc` de su tecnología).
- Los servicios de dominio nunca escriben en la BD de auth.

Pregunta al Capitán si otro límite está en `RELLENAR`.
