# Modelos de la compañía

En este workspace de aaroncuattro se usan estos slugs.

Esta tabla es norma de la compañía y vale igual para todos los productos. El proyecto puede cambiarla.

El Capitán pasa a la herramienta el slug de la columna «Slug». El `model:` del frontmatter de cada agente es ese mismo slug, el que Cursor acepta. Tienen que ser el mismo modelo. `inherit` solo se usa si el agente no está en la tabla, o si la herramienta rechaza el slug: en ese caso se repite la convocatoria con `inherit` y se dice en el parte.

## Cómo se usa

Antes de convocar, el Capitán lee este archivo. No hay otra tabla de modelos en `.cursor/rules/capitan.mdc`.

## Tabla

| Agente | Slug | Frontmatter `model:` | Motivo |
|---|---|---|---|
| `teniente-nixon-arquitecto` | `claude-opus-5-5-medium` | Claude Opus 5.5 Medium | Arquitectura y decisiones que cruzan repos: pocas llamadas y mucho impacto. |
| `alferez-buck-devops` | `grok-4.7-high-fast` | `grok-4.7-high-fast` | Entorno local, `.env.example` y coherencia con la biblioteca de CI/CD: trabajo acotado. |
| `subteniente-doc-disenador` | `claude-sonnet-5-5-high` | Claude Sonnet 5.5 High | Criterio visual con el manual de marca y las reglas de UI. |
| `suboficial-mayor-lipton-dba` | `claude-opus-5-5-medium` | Claude Opus 5.5 Medium | Diseña el esquema desde la primera migración y una BD por servicio: un error aquí lo arrastra todo. |
| `brigada-skip-frontend` | `grok-4.7-high-fast` | `grok-4.7-high-fast` | Mucho volumen de código guiado por reglas detalladas. |
| `brigada-toye-backend` | `grok-4.7-high-fast` | `grok-4.7-high-fast` | Mucho volumen de código Laravel guiado por reglas detalladas. |
| `sargento-primero-tab-testing` | `grok-4.7-high-fast` | `grok-4.7-high-fast` | Escribe y ejecuta tests y envía resultados a TestLab. |
| `sargento-wildbill-seguridad` | `claude-opus-5-5-medium` | Claude Opus 5.5 Medium | Contraseñas argon2id, token de Passport en cookie y permisos: pocas llamadas y riesgo alto. |
| `cabo-mayor-luz-seo` | `cursor-grok-4.6-high-fast` | `cursor-grok-4.6-high-fast` | Solo con páginas públicas indexables; queda con el modelo más barato. |
| `cabo-primero-liebgott-i18n` | `cursor-grok-4.6-high-fast` | `cursor-grok-4.6-high-fast` | Claves y traducciones `es`/`en`: tarea mecánica. |
| `cabo-perconte-revisor` | `claude-sonnet-5-5-high` | Claude Sonnet 5.5 High | Revisa casi todo el código; otra familia de modelo que la que lo escribe detecta más errores. |
| `soldado-webster-documentador` | `cursor-grok-4.6-high-fast` | `cursor-grok-4.6-high-fast` | Redacción de README y documentación. |
| `civil-usuario-final` | `cursor-grok-4.6-high-fast` | `cursor-grok-4.6-high-fast` | Recorre la aplicación como usuario y da opinión. |

## Criterio

- Grok es el modelo por defecto: más barato y con más uso disponible. `grok-4.7-high-fast` para el código y las tareas de volumen; `cursor-grok-4.6-high-fast` para tareas mecánicas o de redacción.
- `Claude Sonnet 5.5 High` donde hace falta criterio (diseño, revisión) a coste medio.
- `Claude Opus 5.5 Medium` solo donde un error es caro de deshacer: arquitectura, esquema de datos y seguridad.
- Si un agente de Grok falla de forma repetida en un tipo de tarea, el Capitán lo dice en el parte y el usuario decide si se sube de modelo.
