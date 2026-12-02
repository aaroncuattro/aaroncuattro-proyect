# Cambios de la plantilla

Versiones de la plantilla de proyectos. Cada proyecto guarda en `stack-config/stack.json` (`plantilla`) la versión de la que viene y se actualiza con `node stack-config/configurar.mjs --actualizar plantilla` (paso a paso en `stack-config/README.md`). Publicar una versión es subir `plantilla.version` en `stack-config/stack.json` y añadir aquí su entrada; no hace falta etiquetar.

Formato: qué cambia y, si hace falta, **qué tiene que hacer el proyecto** tras actualizar.

## 1.0.1

- `--actualizar` localiza solo la versión de partida del proyecto en la historia de la plantilla (el último commit cuyo `stack.json` tiene su `plantilla.version`): ya no hacen falta etiquetas `plantilla-v<versión>`. `--desde` queda para casos raros.
- Publicar una versión: subir el número en `stack-config/stack.json` y añadir la entrada del CHANGELOG.

## 1.0.0

Primera versión con número. Recoge lo desarrollado hasta ahora en los proyectos de la compañía, en genérico y con `[RELLENAR]` para los datos de cada proyecto.

- Configuración agéntica: Capitán (`capitan.mdc`), subagentes, contexto `00`–`15` y reglas de Cursor por zona y por tecnología.
- Tecnologías de la biblioteca de CI/CD: front Angular, React y Vue; back Laravel, Flask, FastAPI y Node.js; componentes `db` (PostgreSQL) y `gateway` (nginx) del modo stack. Lo específico de cada una, en `.cursor/context/stacks/<tecnología>.md` y `.cursor/rules/<zona>/<tecnología>/`.
- `stack-config/configurar.mjs`:
  - asistente de arranque: datos del proyecto (organización, hosts PRE/PRO, prefijo CSS, zona horaria, versiones con los valores por defecto de la biblioteca, gestores de paquetes) y repos con su tecnología;
  - sustituye los marcadores del proyecto y rellena las tablas `<!-- stack:… -->` de `00`, `01`, `02`, `08`, `14` y `15`;
  - genera las guías `AGENTS.<repo>.md`, retira al catálogo las tecnologías no usadas (y las recupera) y limita los globs de las reglas a sus repos;
  - `--pendientes`, `--verificar` (también en el workflow `verificar-plantilla.yml` de cada PR) y `--actualizar`.
- `local-dev/`: orquestador del entorno local en Node (fronts, backends, túnel SSH a la BD de PRE, BD de pruebas, secretos desde Bitwarden o KeePass).
- CI/CD alineado con la biblioteca: se usa siempre su última release; la referencia de versión la escribe su asistente en los workflows de cada repo hijo (el desarrollador no la elige ni la guarda). Norma (`13-ci-cd-metodologia.md`, con `deployment.paths_ignore`), stack y despliegue (`14`), secretos y `ENV_FILE` (`15`); `test.command` por tecnología el que pone el asistente (`php artisan test` en Laravel); plantillas de PR del repo padre y de los repos hijos.
- Reglas comunes de front partidas en norma (se adjunta al tocar componentes) y valores (`frontend/aspecto/`, se adjuntan al tocar hojas de estilo).
- `.cursorignore`: Cursor no indexa el catálogo, los secretos, `local-dev/.run/` ni las dependencias de los repos hijos.
