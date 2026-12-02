# AGENTS.{{repo}}.md — repo frontend `{{repo}}` ({{techNombre}})

<!-- plantilla -->
Plantilla genérica de la guía de un repo de front, para cualquier tecnología. No se copia a mano: `node stack-config/configurar.mjs` genera `AGENTS.<repo>.md` por cada repo de front de `stack-config/stack.json`, sustituye los `{{…}}` con los datos del repo y rellena los huecos `{{seccion:…}}` con las secciones de `.cursor/context/stacks/<tecnología>.md`.
<!-- /plantilla -->

Repo del proyecto **{{nombre}}**, tecnología **{{techNombre}}**. Lee el contexto pertinente en `../../.cursor/context/` (lo específico de la tecnología en `../../.cursor/context/stacks/{{tech}}.md`), las reglas comunes en `../AGENTS.front.md` y este archivo antes de editar. Si un dato necesario falta o está en `RELLENAR`, pregunta al Capitán; no supongas arquitectura, rutas, diseño, idiomas ni comandos.

## Identificación y estructura

- Repo: `{{repo}}` (`git@github.com:[RELLENAR: organización]/{{repo}}.git`) | Propósito: [RELLENAR] | Edición: Brigada Skip
- Stack: {{seccion:Stack}} Norma en `../../.cursor/context/01-stack.md` y `05-frontend.md`.

{{seccion:Estructura}}

Módulos del producto: [RELLENAR]

## Normas

Reglas comunes de front (`../../.cursor/rules/frontend/*.mdc`: sistema visual, shell, formularios, listados, voz, dominio) y de la tecnología (`../../.cursor/rules/frontend/{{tech}}/`), que Cursor adjunta solas a este repo; índice en `../../.cursor/context/05-frontend.md`. Identidad: `../../.cursor/context/09-identidad.md`; contratos backend: `../../.cursor/context/08-contratos.md`.

{{seccion:Normas}}
- Llamadas a los backends solo relativas a su prefijo (`/service-auth/…`, [RELLENAR: `/service-<servicio>/…`]), nunca con host ni puerto.
- Páginas públicas: [RELLENAR: reglas de seguridad propias, o «no hay»].
- Commits: [Conventional Commits](https://www.conventionalcommits.org/) (flujo Git en `workspace.mdc` y `13-ci-cd-metodologia.md`).
- [RELLENAR: otras decisiones propias del repo]

### Cosas que NUNCA

- Secretos o credenciales en el código, en variables de compilación o en scripts de `package.json`.
- Textos visibles literales en lugar de claves i18n.
- Cambiar URLs públicas bajo `/main` sin aviso explícito.
- Editar repos de `backend/` desde este frontend.
- Instalar dependencias nuevas sin justificación al Capitán o al usuario.
{{seccion:Nunca}}

## Despliegue y local

- Despliegue: componente `{{servicio}}` del stack (`../../.cursor/context/14-stack-despliegue.md`): el nginx del scaffold solo sirve la SPA (salud `/health`), puerto interno `80`, sin publish ni secreto de entorno. Ninguna ruta del front empieza por `service-` ni `api`. `.github/workflows/` y `deploy/` los genera el asistente de la biblioteca (`13-ci-cd-metodologia.md`).
{{seccion:Despliegue y local}}
- Arranque local: `node local-dev/start.mjs` desde la raíz padre (id `{{id}}` en `local-dev/services.json`; `../../local-dev/README.md`). La app queda en `https://127.0.0.1:{{puerto}}`.

## Validación y límites

{{seccion:Validación}}
- Entrega de resultados de tests según `../../.cursor/context/11-convenciones.md`.
- Edita solo este repo; no cambies backend, dependencias ni contratos sin seguir `../../.cursor/context/08-contratos.md`. Nunca escribas credenciales ni datos de despliegue en el repo.
