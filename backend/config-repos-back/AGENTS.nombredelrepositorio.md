# AGENTS.{{repo}}.md — repo backend `{{repo}}` ({{techNombre}})

<!-- plantilla -->
Plantilla genérica de la guía de un repo de backend, para cualquier tecnología y también para el servicio de identidad. No se copia a mano: `node stack-config/configurar.mjs` genera `AGENTS.<repo>.md` por cada repo de back de `stack-config/stack.json`, sustituye los `{{…}}` con los datos del repo y rellena los huecos `{{seccion:…}}` con las secciones de `.cursor/context/stacks/<tecnología>.md` (en el servicio de identidad, con sus secciones «(identidad)» si existen). Los bloques `{{#identidad}}…{{/identidad}}` solo quedan en el servicio de identidad y los `{{^identidad}}…{{/identidad}}` en los demás.
<!-- /plantilla -->

Servicio del proyecto **{{nombre}}**, tecnología **{{techNombre}}**. Lee el contexto pertinente en `../../.cursor/context/` (lo específico de la tecnología en `../../.cursor/context/stacks/{{tech}}.md`), las reglas comunes en `../AGENTS.back.md` y este archivo antes de editar. Si un dato necesario falta o está en `RELLENAR`, pregunta al Capitán; no supongas contratos, datos, autenticación ni comandos.

## Identificación y estructura

- Repo: `{{repo}}` (`git@github.com:[RELLENAR: organización]/{{repo}}.git`) | Componente del stack: `{{servicio}}` | Rutas: `/api/*`, con `GET /api/health` (prefijo público en el gateway y en el proxy del front: `{{prefijo}}`, con strip a `/api`) | Edición: Brigada Toye; esquema: Lipton
{{#identidad}}
- Propósito: **servicio de identidad** del proyecto (sesión, usuarios, roles y permisos); dueño de la BD `<proyecto>-auth`. Se despliega antes que los servicios de dominio.
{{/identidad}}
{{^identidad}}
- Propósito: [RELLENAR]; dueño de la BD `{{bd}}` (usuario `{{usuarioBd}}`).
{{/identidad}}
- Stack: {{seccion:Stack}} Norma en `../../.cursor/context/01-stack.md` y `06-backend.md`.

{{seccion:Estructura}}

## API y datos

Reglas comunes de back (`../../.cursor/rules/backend/*.mdc`) y de la tecnología (`../../.cursor/rules/backend/{{tech}}/`), que Cursor adjunta solas a este repo; índice en `../../.cursor/context/06-backend.md`. Contrato en `../../.cursor/context/08-contratos.md` (avisa antes de romperlo); datos en `07-datos.md`.

{{seccion:Normas}}
- Endpoints públicos: [RELLENAR: rutas públicas y su validación, o «ninguno»]; sin datos personales.
- Secretos: variables de entorno, nunca valores en el repo; `.env.example` en la raíz con todas las variables.

### Cosas que NUNCA

- Escribir secretos en código, logs o `.env.example`.
- Editar `.github/workflows/` o `deploy/` fuera de lo permitido en `13-ci-cd-metodologia.md`.
- Cambiar el frontend ni escribir en la BD de otro servicio.
{{seccion:Nunca}}

## Despliegue y local

- Despliegue: componente `{{servicio}}` del stack (`../../.cursor/context/14-stack-despliegue.md`), `env_secret` `PRE_ENV_FILE`/`PRO_ENV_FILE`; la BD es el componente `db`.
{{seccion:Despliegue y local}}
- Arranque local: `node local-dev/start.mjs --backend={{id}}` desde la raíz padre (puerto `{{puerto}}`; `../../local-dev/README.md`).

## Validación y límites

{{seccion:Validación}}
- Edita solo este servicio. Los cambios de esquema siguen `../../.cursor/context/07-datos.md` con Lipton. Dependencias nuevas requieren justificación al Capitán.
{{#identidad}}
- Todo cambio en login, sesión, tokens, CSRF, roles o permisos pasa por Wild Bill.
{{/identidad}}
