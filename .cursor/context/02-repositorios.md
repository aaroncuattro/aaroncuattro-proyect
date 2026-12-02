# Repositorios

## Tabla de repos

Una fila por repo de código, clonado como carpeta hija directa de `frontend/` o `backend/`. La guía del repo es `frontend/config-repos-front/AGENTS.<repo>.md` o `backend/config-repos-back/AGENTS.<repo>.md` (la genera `node stack-config/configurar.mjs` desde la plantilla genérica de su carpeta y `.cursor/context/stacks/<tecnología>.md`). Remoto: `git@github.com:[RELLENAR: organización]/<repo>.git`.

La tabla la genera `node stack-config/configurar.mjs` desde `stack-config/stack.json` (no se edita a mano; la columna Propósito sí se completa).

<!-- stack:repos -->
| Ruta | Tipo | Propósito | Edita | Guía |
|---|---|---|---|---|
| `frontend/[RELLENAR]` | SPA [RELLENAR: Angular \| React \| Vue] | [RELLENAR] | Brigada Skip | `frontend/config-repos-front/AGENTS.[RELLENAR].md` (desde `AGENTS.nombredelrepositorio.md`) |
| `backend/<proyecto>-service-auth` | API [RELLENAR: Laravel \| Flask \| FastAPI \| Node.js] | Identidad, sesión, usuarios, roles y permisos (en Laravel, también el menú administrado de todos los servicios). Dueño de `<proyecto>-auth` | Brigada Toye (esquema: Lipton) | `backend/config-repos-back/AGENTS.<proyecto>-service-auth.md` (desde `AGENTS.template-service-auth.<laravel|flask>.md`, o `AGENTS.nombredelrepositorio.<fastapi|nodejs>.md`) |
| `backend/<proyecto>-service-[RELLENAR]` | API [RELLENAR: Laravel \| Flask \| FastAPI \| Node.js] | [RELLENAR]. Dueño de su BD de dominio | Brigada Toye (esquema: Lipton) | `backend/config-repos-back/AGENTS.[RELLENAR].md` (desde `AGENTS.nombredelrepositorio.<tech>.md`) |
| `backend/<proyecto>-db` | Componente `db` del stack | PostgreSQL, SQL de primer arranque en `db/`, fixture `fixtures/postgres-dev/`. Sin lógica de app | Alférez Buck; Lipton revisa el SQL | `backend/config-repos-back/AGENTS.<proyecto>-db.md` (desde `AGENTS.proyecto-db.md`) |
| `backend/<proyecto>-gateway` | Componente `gateway` del stack | nginx, `deploy/gateway.conf`; único componente publicado en el host. Sin lógica de app | Alférez Buck; Wild Bill revisa el mapa | `backend/config-repos-back/AGENTS.<proyecto>-gateway.md` (desde `AGENTS.proyecto-gateway.md`) |
<!-- /stack:repos -->

Repo raíz de configuración: [RELLENAR] (no se despliega ni lleva secretos).

La tecnología de cada repo es una de las que despliega la biblioteca de CI/CD (`01-stack.md`). Se declara en `stack-config/stack.json` con `node stack-config/configurar.mjs`, que deja solo las reglas y el contexto de las tecnologías usadas y limita las reglas de cada una a sus repos. Los repos se clonan a mano en `frontend/` y `backend/` con el nombre configurado.

- Si el comportamiento de un repo y una regla de la compañía difieren, el agente lo anota y el Capitán pregunta al usuario.
- [RELLENAR: excepciones del proyecto, si las hay]

## Ramas

Ramas principales (la rama de despliegue que la guía de nomenclatura de la compañía llama «master» es `main` en estos repos):

| Rama | Uso |
|---|---|
| `main` | Rama por defecto. Recibe `develop` (siempre **merge commit**, nunca squash) y `hotfix/*`. Fusionar aquí despliega PRO |
| `develop` | Integración: se incorporan aquí los cambios de todos los desarrolladores y se comprueba que todo encaja antes de subir a `main`. Fusionar aquí despliega PRE |

Todo repo arranca con `main` como rama por defecto y `develop` creada desde ella.

Ramas de trabajo, con formato `<tipo>/<descripcion-breve-en-kebab-case>` (por ejemplo `feature/alta-usuarios`), siempre por PR:

| Tipo | Sale de → vuelve a | Uso |
|---|---|---|
| `feature/` | `develop` → `develop` | Funcionalidad nueva, desde cero, que se incluye en el proyecto |
| `add/` | `develop` → `develop` | Añadir funcionalidad a una feature existente |
| `task/` | `develop` → `develop` | Tarea puntual sobre una feature existente |
| `fix/` | `develop` → `develop` | Corrección de bugs, esperados o inesperados, en features concretas |
| `refactor/` | `develop` → `develop` | Refactorización o mejora de una feature existente, sin cambio grande de lo que hace |
| `delete/` | `develop` → `develop` | Eliminación de funciones o archivos |
| `test/` | `develop` → `develop` | Añadir tests a una feature existente que no los tiene |
| `docs/` | `develop` → `develop` | Crear o actualizar documentación |
| `hotfix/` | `main` → `main` y `develop` | Corrección urgente sobre producción. Despliega PRO y también PRE; se lleva a `develop` de inmediato o el siguiente despliegue de PRE lo quita |

Flujo de PR, comprobaciones y despliegue: `13-ci-cd-metodologia.md`.

## Git del workspace raíz

El `.gitignore` raíz excluye las carpetas hijas directas de `frontend/` y `backend/`, salvo `config-repos-front/` y `config-repos-back/`. Cada carpeta excluida es un repo Git independiente. Esta raíz versiona `.cursor/`, `local-dev/` (salvo `secrets.local.env`, `.env` y `.run/`), README, `frontend/AGENTS.front.md`, `backend/AGENTS.back.md` y las guías de cada repo. No fuerces la inclusión de repos de código en el Git raíz.

## Lectura cruzada

| Quién | Puede leer | No puede editar |
|---|---|---|
| Skip (frontend) | Rutas y controladores de los backends para consumir el contrato | Nada de `backend/` |
| Toye (backend) | `endpoints` y `services/` del front para conocer consumidores | Nada de `frontend/` |
| Lipton (DBA) | Todos los backends y `db/` de `<proyecto>-db` | Front; cada esquema solo en su servicio dueño |
| Resto de agentes | Todo el workspace | Solo lo que su rol indique |
