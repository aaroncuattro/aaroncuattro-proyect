# Backend

## Repos y zona

`backend/aaroncuattro-service-auth` (Laravel, plataforma) y un backend FastAPI por cada microservicio (ver `02-repositorios.md`). Los edita Brigada Toye; los esquemas los define Lipton. El generador de presupuestos será `backend/aaroncuattro-microservice-generador-de-presupuestos` cuando se aborde.

Las normas de código del backend son reglas de Cursor en `.cursor/rules/backend/`. Se adjuntan solas cuando el archivo que se edita coincide con su patrón. Si planificas sin tener esos archivos abiertos, lee la regla que corresponda. Si un cambio altera una norma, propón el cambio de la regla al Capitán en el mismo trabajo; se aplica con aprobación del usuario (`workspace.mdc`).

## Tecnología de cada backend

Tecnologías soportadas por la biblioteca: `01-stack.md`. Se elige por repo con `node stack-config/configurar.mjs`, que deja aquí solo las secciones de las tecnologías del proyecto. Lo específico de cada una para su guía de repo: `.cursor/context/stacks/<tecnología>.md`. Comunes a los dos: un servicio = una BD (`07-datos.md`); sin llamadas HTTP entre servicios; visibilidad filtrada en el servidor por la empresa del usuario (`admin` y `user` solo ven la suya; `superuser` ve todas); mensajes en el idioma y tratamiento de `09-identidad.md`.

Detalle de cada tecnología (principios, índice de sus reglas e integraciones propias): `stacks/<tecnología>.md`, sección «Contexto del proyecto».

| Servicio | Tecnología | BD | Qué hace |
|---|---|---|---|
| `aaroncuattro-service-auth` | Laravel | `aaroncuattro-auth` | Login, contraseña argon2id, token Passport en cookie, empresas, roles, menú. Único que escribe usuarios. El `admin` gestiona y borra solo los `user` de su empresa, nunca a otro `admin` |
| `aaroncuattro-microservice-generador-de-presupuestos` | FastAPI | la suya | Generador de presupuestos, cuando se aborde. Valida el token de Passport en solo lectura. Sin login |

<!-- tech:login-propio -->
### Comunes a Flask, FastAPI y Node.js (login propio)

| Tema | Regla (`.cursor/rules/backend/`) | Se adjunta al tocar |
|---|---|---|
| Rutas, parámetros, sobre, errores, validación | `login-propio/api.mdc` | `backend/**/*.py`, `backend/**/src/**` |
| Login, sesión, CSRF, empresa activa, roles, permisos | `login-propio/auth-permisos.mdc` | Igual |
| Esquema, BD por servicio, FDW, BD compartida, modelo | `login-propio/datos.mdc` | `backend/**/db/**`, `docker-compose*.yml`, `.env.example` |
| Menú fijo por rol (lo define el front) | `login-propio/menu.mdc` | `menuClass.ts`, `src/router/menu.ts` |
<!-- /tech -->

Común a todas: `csv-import-utf8.mdc` (sección por tecnología).

## Norma del stack (biblioteca de CI/CD)

- Todas las rutas bajo `/api/`, incluida `GET /api/health`: `2xx` si el servicio puede atender, en menos de 5 s, sin autenticación, sin sobre ni datos sensibles. No se quita ni se mueve sin aprobación; Docker la comprueba dentro del contenedor tras cada despliegue y el gateway responde `404` a `/service-*/health`.
- El backend nunca depende de su prefijo público (`/service-auth`, `/service-<servicio>`): lo quita el gateway (`14-stack-despliegue.md`). Una ruta pública fuera de esa norma solo con aprobación y alta en el mapa del gateway.
- Detrás del gateway, la IP del cliente y la URL pública deben ser las reales (`TRUSTED_PROXIES` en Laravel, `ProxyFix` en Flask, `--proxy-headers` de uvicorn en FastAPI, `trust proxy` en Node.js); si no, los límites por IP afectan a todos. Wild Bill interviene en sesión y proxy.
- En contenedor, la BD es el componente `db` del stack (host `db`, puerto `5432`). Configuración siempre por variables de entorno, con `.env.example` en la raíz del repo (`13-ci-cd-metodologia.md`).

## Integraciones externas

- TestLab: recepción de resultados de tests (ver `11-convenciones.md`).
- Correo saliente de `service-auth` (`MAIL_*`): envía la contraseña inicial. TestLab aún no se usa. No hay pasarela de pago ni otra API de terceros; si más adelante se guarda una clave, va cifrada (`07-datos.md`).
