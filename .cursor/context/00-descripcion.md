# Descripción del producto

## Qué es el producto

Una o dos frases: qué hace, para quién (cliente final) y cómo entran los usuarios (identidad, rol y visibilidad por empresa; ver `06-backend.md`).
[RELLENAR]

## Piezas

Una fila por repo hijo (lista completa en `02-repositorios.md`). `db` y `gateway` son los componentes del stack de la biblioteca de CI/CD (`14-stack-despliegue.md`):

<!-- stack:piezas -->
| Pieza | Repo | Rol |
|---|---|---|
| Panel web | `frontend/[RELLENAR]` | Angular [RELLENAR versión] |
| Identidad | `backend/<proyecto>-service-auth` | Identidad, sesión, usuarios, roles, permisos y menú. BD `<proyecto>-auth` |
| Dominio | `backend/<proyecto>-service-[RELLENAR]` | [RELLENAR]. BD `<proyecto>-[RELLENAR]` |
| Base de datos | `backend/<proyecto>-db` | PostgreSQL del producto, SQL de primer arranque, fixture de CI. Sin lógica de app |
| Gateway | `backend/<proyecto>-gateway` | nginx (`deploy/gateway.conf`), único componente publicado en el host. Sin lógica de app |
<!-- /stack:piezas -->

Despliegue en modo stack (`14-stack-despliegue.md`): PRE al fusionar en `develop`, PRO al fusionar `develop`→`main`.

## Identificadores

Los archivos del workspace usan estos marcadores. `node stack-config/configurar.mjs` los sustituye al arrancar el proyecto en `.cursor/`, `frontend/`, `backend/`, `local-dev/services.json` y el README, y rellena esta tabla y las marcadas `<!-- stack:… -->` de `00`, `01`, `02`, `08`, `14` y `15`:

<!-- stack:identificadores -->
| Marcador | Qué es | Valor |
|---|---|---|
| `[Nombre del proyecto]` | Nombre legible del producto | [RELLENAR] |
| `<proyecto>` | Slug en minúsculas con guiones: repos (`<proyecto>-service-auth`, `<proyecto>-db`), BD (`<proyecto>-auth`), producto del stack y carpeta del servidor (`/opt/docker/<proyecto>/`) | [RELLENAR] |
| `<prefijo>` | Prefijo de clases y variables CSS (`.<prefijo>-btn-primary`, `--<prefijo>-primary`), componentes compartidos (`app-<prefijo>-modal`) y claves de almacenamiento del navegador | [RELLENAR] |
| Organización de GitHub | Dueña de los repos del proyecto y de la biblioteca de CI/CD | [RELLENAR] |
| Host PRE / PRO | Dominio público HTTPS de cada entorno | [RELLENAR] / [RELLENAR] |
| Red Compose | `<proyecto>_default` (la crea el despliegue) | [RELLENAR] |
| Biblioteca CI/CD | `[RELLENAR: organización]/github-actions-library` | Siempre la última release: la referencia de versión la escribe su asistente en los workflows de cada repo hijo |

Prefijos públicos de los backends, que el gateway reescribe a `/api`: `/service-auth` → identidad, `/service-[RELLENAR]` → [RELLENAR] (`08-contratos.md`).
<!-- /stack:identificadores -->

## Alcance

Dentro del producto (módulos y funcionalidades, incluidos los previstos):
- [RELLENAR]

Fuera del alcance:
- [RELLENAR]

## Superficies públicas

Páginas indexables y páginas públicas de acceso directo sin login (por ejemplo, fichas por GUID o QR), con lo que exponen. Si no hay, se escribe «ninguna».
[RELLENAR]
