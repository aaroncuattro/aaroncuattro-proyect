# Repositorios

## Tabla de repos

Una fila por repo de código, clonado como carpeta hija directa de `frontend/` o `backend/`. La guía del repo es `frontend/config-repos-front/AGENTS.<repo>.md` o `backend/config-repos-back/AGENTS.<repo>.md` (la genera `node stack-config/configurar.mjs` desde la plantilla genérica de su carpeta y `.cursor/context/stacks/<tecnología>.md`). Remoto: `git@github.com:aaroncuattro/<repo>.git`.

La tabla la genera `node stack-config/configurar.mjs` desde `stack-config/stack.json` (no se edita a mano; la columna Propósito sí se completa).

<!-- stack:repos -->
| Ruta | Tipo | Propósito | Edita | Guía |
|---|---|---|---|---|
| `frontend/aaroncuattro-app-web-client` | SPA Angular | Landing pública y acceso de clientes | Brigada Skip | `frontend/config-repos-front/AGENTS.aaroncuattro-app-web-client.md` |
| `frontend/aaroncuattro-app-movil-client` | SPA Angular | App Ionic sobre Angular para los mismos clientes | Brigada Skip | `frontend/config-repos-front/AGENTS.aaroncuattro-app-movil-client.md` |
| `backend/aaroncuattro-service-auth` | API Laravel | Identidad: sesión, usuarios, roles y permisos. Dueño de `aaroncuattro-auth` | Brigada Toye (esquema: Lipton) | `backend/config-repos-back/AGENTS.aaroncuattro-service-auth.md` |
| `backend/aaroncuattro-microservice-generador-de-presupuestos` | API FastAPI | Generador de presupuestos. Sin login | Brigada Toye (esquema: Lipton) | `backend/config-repos-back/AGENTS.aaroncuattro-microservice-generador-de-presupuestos.md` |
| `backend/aaroncuattro-db` | Componente `db` del stack | PostgreSQL, SQL de primer arranque en `db/`, fixture `fixtures/postgres-dev/`. Sin lógica de app | Alférez Buck; Lipton revisa el SQL | `backend/config-repos-back/AGENTS.aaroncuattro-db.md` |
| `backend/aaroncuattro-gateway` | Componente `gateway` del stack | Lo genera la biblioteca. En este producto la entrada es HestiaCP, no este nginx | Alférez Buck; Wild Bill revisa el mapa | `backend/config-repos-back/AGENTS.aaroncuattro-gateway.md` |
<!-- /stack:repos -->

Repo raíz de configuración: `aaroncuattro-proyect` (no se despliega ni lleva secretos). Remoto actual: `aaroncuattro/aaroncuattro-proyect`.

Esos repos ya están en `stack-config/stack.json`. El móvil es Ionic y el asistente lo tiene como Angular.

La tecnología de cada repo es una de las que despliega la biblioteca de CI/CD (`01-stack.md`). Se declara en `stack-config/stack.json` con `node stack-config/configurar.mjs`, que deja solo las reglas y el contexto de las tecnologías usadas y limita las reglas de cada una a sus repos. Los repos se clonan a mano en `frontend/` y `backend/` con el nombre configurado.

- Si el comportamiento de un repo y una regla de la compañía difieren, el agente lo anota y el Capitán pregunta al usuario.
- El microservicio de presupuestos no se llama `aaroncuattro-service-presupuestos`: el repo es `aaroncuattro-microservice-generador-de-presupuestos`.
- El front móvil es Ionic. El catálogo del asistente solo admite Angular, React o Vue; está registrado como Angular.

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
| Lipton (DBA) | Todos los backends y `db/` de `aaroncuattro-db` | Front; cada esquema solo en su servicio dueño |
| Resto de agentes | Todo el workspace | Solo lo que su rol indique |
