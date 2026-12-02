# stack-config

Configuración del proyecto: sus datos (nombre, organización, hosts, prefijo, versiones), qué repos tiene y con qué tecnología se programa cada uno. También comprueba la configuración y la actualiza a versiones nuevas de la plantilla. Es configuración del proyecto, no del arranque local (`local-dev/`).

Todo se hace con un solo script, sin dependencias (Node 18 o superior):

| Para qué | Comando |
|---|---|
| Arrancar el proyecto o añadir repos (asistente) | `node stack-config/configurar.mjs` |
| Volver a preguntar los datos del proyecto | `node stack-config/configurar.mjs --inicio` |
| Ver lo que falta por rellenar | `node stack-config/configurar.mjs --pendientes` |
| Comprobar que todo está bien enlazado | `node stack-config/configurar.mjs --verificar` |
| Traer las mejoras de la plantilla | `node stack-config/configurar.mjs --actualizar plantilla` |
| Ayuda con todos los parámetros | `node stack-config/configurar.mjs --help` |

## Archivos

| Archivo | Para qué |
|---|---|
| `configurar.mjs` | El script. Los módulos están en `lib/` (`comun`, `proyecto`, `pendientes`, `verificar`, `actualizar`) |
| `stack.json` | Datos del proyecto, versión de la plantilla de la que viene y repos (`zona`, `nombre`, `tech`, `identidad` opcional en back). Lo escribe el script; versionado |
| `globs-base.json` | Globs originales de las reglas por tecnología, para volver a limitarlos al añadir repos. Lo crea el script |
| `catalogo/` | Lo de las tecnologías que el proyecto no usa: `rules/<zona>/<tecnología>/`, `context/stacks/<tecnología>.md`, `bloques.json` (trozos retirados de la documentación, con su sitio) y `guias/` (guías de repos quitados). Cursor no lo carga. Lo gestiona el script; no se edita a mano |
| `plantillas/` | Plantilla de PR de los repos hijos (`pull_request_template.hijo.md`) |

## Arrancar un proyecto

La primera vez (con `stack.json` sin proyecto), el asistente pregunta:

1. Slug (`acme`) y nombre legible (`Acme`).
2. Organización de GitHub, host público de PRE y de PRO (solo el dominio), prefijo CSS (por defecto, el slug sin guiones) y zona horaria. La versión de la biblioteca de CI/CD no se pregunta ni se guarda (ver «Versión de la biblioteca de CI/CD»).
3. Repos de front y de back como `nombre:tecnología` y cuál es el servicio de identidad.
4. Versiones (por defecto, las de la biblioteca de CI/CD: Node 22, Python 3.12, PHP 8.3, PostgreSQL 16, Angular 21) y gestor de paquetes (npm, pnpm, yarn o bun; pip, uv o poetry).

Lo que se deja vacío queda como `[RELLENAR]`. Las respuestas se guardan en `stack.json`; para cambiarlas después, `--inicio` o el parámetro correspondiente.

Sin preguntas (agentes o CI), lo mismo por parámetros:

```bash
node stack-config/configurar.mjs --proyecto acme --nombre "Acme" --organizacion acme-org \
  --host-pre pre.acme.com --host-pro acme.com --prefijo acme \
  --front acme-web:react \
  --back acme-service-auth:fastapi:identidad \
  --back acme-service-pedidos:fastapi \
  --version react=19 --gestor-python uv --yes
```

- `--front <repo>:<tecnología>`: `angular`, `react` o `vue`. Repetible.
- `--back <repo>:<tecnología>[:identidad]`: `laravel`, `flask`, `fastapi` o `nodejs`; `identidad` marca el servicio de identidad (uno como mucho). Repetible.
- `--organizacion`, `--host-pre`, `--host-pro`, `--prefijo`, `--zona-horaria`: datos del proyecto.
- `--version <clave>=<versión>` (repetible; claves `node`, `python`, `php`, `postgres`, `angular`, `react`, `vue`, `laravel`, `flask`, `fastapi`), `--gestor-node`, `--gestor-python`.
- `--quitar <repo>`: quita un repo (repetible). Sale de `stack.json`, de las tablas y de `local-dev/services.json`; su guía se guarda en `catalogo/guias/` y las tecnologías que se quedan sin uso se retiran al catálogo.
- `--aplicar`: vuelve a aplicar `stack.json` tal cual, sin preguntas (por ejemplo, tras editarlo a mano o resolver una actualización).
- `--dry-run`: muestra lo que se crearía, actualizaría, retiraría y recuperaría, sin escribir nada.
- `--yes`: retira tecnologías al catálogo sin pedir confirmación (obligatorio sin terminal interactiva).

Después: clonar los repos en `frontend/` y `backend/` con el nombre configurado (el script no clona) y completar lo que falta (`--pendientes`).

## Qué hace

1. Guarda la configuración en `stack.json` (añade los repos nuevos a los ya configurados).
2. Sustituye los marcadores del proyecto en la configuración del repo padre (`.cursor/`, guías de zona y de repo, README y `local-dev/services.json`): `<proyecto>`, `[Nombre del proyecto]`, `<prefijo>`, organización, hosts, zona horaria, gestores y versiones (`Angular [RELLENAR versión]` → `Angular 21`). No toca las plantillas genéricas (`AGENTS.nombredelrepositorio.md`, `AGENTS.proyecto-db.md`, `AGENTS.proyecto-gateway.md`, `plantillas/`) ni los manuales de herramientas. Una versión ya sustituida no se vuelve a cambiar: si sube, se edita en los archivos.
3. Rellena las tablas marcadas `<!-- stack:… -->` del contexto: repos (`01`, `02`), piezas e identificadores (`00`), prefijos (`08`), componentes, mapa del gateway y entornos (`14`), variables de `PRE_ENV_FILE`/`PRO_ENV_FILE` y respuestas del asistente de CI/CD (`15`). Al regenerarlas conserva lo que ya se rellenó a mano en una fila que sigue existiendo (por ejemplo, el propósito de un repo o el servidor SSH de PRE).
4. Genera `frontend/config-repos-front/AGENTS.<repo>.md` y `backend/config-repos-back/AGENTS.<repo>.md` desde las plantillas genéricas, con las secciones de `.cursor/context/stacks/<tecnología>.md` (en el servicio de identidad, las «(identidad)»), y `AGENTS.<proyecto>-db.md` y `AGENTS.<proyecto>-gateway.md`. **No pisa** una guía que ya existe.
5. Retira a `catalogo/` las reglas (`.cursor/rules/<zona>/<tecnología>/`, `backend/login-propio/` sin Flask, FastAPI ni Node.js, `frontend/vite/` sin React ni Vue) y el contexto (`stacks/<tecnología>.md`) de las tecnologías que no usa ningún repo de su zona. Si una zona aún no tiene repos, conserva todas sus tecnologías.
6. Saca de la documentación los bloques y líneas marcados `<!-- tech:… -->` de las tecnologías retiradas y los guarda en `catalogo/bloques.json` con su sitio. Si después se añade un repo de esa tecnología, todo vuelve del catálogo y los bloques se reinsertan en su sitio (si alguien cambió la zona y no se encuentra, se pone antes de la línea siguiente o al final del archivo, y se avisa).
7. Limita los globs de las reglas de cada tecnología a las carpetas de sus repos.
8. Añade a `local-dev/services.json` la entrada local de cada repo nuevo (puerto, prefijo `/service-*`, runtime, variables por defecto con la zona horaria, `preTarget` con el host de PRE) y el secreto de PostgreSQL de cada backend en los gestores de contraseñas; quita los ejemplos.

## Versión de la biblioteca de CI/CD

Norma: siempre la última release; la referencia de versión la escribe el asistente de la biblioteca en los workflows de cada repo hijo (el desarrollador no la elige ni la guarda). La plantilla no fija ningún número de versión de la biblioteca. Si una release nueva pide cambios en los repos, sus notas lo dicen y una persona vuelve a pasar el asistente en cada repo.

## Lo que falta: `--pendientes`

Lista, por archivo y línea, los `[RELLENAR]` que quedan en la configuración del proyecto (sin contar plantillas genéricas ni manuales). Son decisiones del proyecto: dominio, identidad visual, roles, IdP, servidores… Lo que no esté decidido se deja en `[RELLENAR]`; los agentes preguntan antes de inventarlo.

## Comprobar: `--verificar`

Sale con error (código 1) si encuentra:

- Reglas `.mdc` sin frontmatter válido (`description`, `alwaysApply`).
- Referencias rotas a reglas, carpetas de reglas, `stacks/<tecnología>.md`, archivos de `.cursor/context/` o plantillas de guía.
- Marcas `<!-- stack:… -->` o `<!-- tech:… -->` sin cerrar.
- JSON no válido (`stack-config/`, `local-dev/`, `.cursor/`) o scripts `.mjs` con errores de sintaxis.
- Con el proyecto arrancado: marcadores sin sustituir y guías o reglas que faltan para un repo de `stack.json`.

Avisa (sin error) de repos aún sin clonar y de reglas cuyos globs no coinciden con ningún archivo de los repos clonados (no se adjuntarían nunca). El workflow `.github/workflows/verificar-plantilla.yml` lo ejecuta en cada PR y en cada push a `develop` o `main`, con Node 22 y sin secretos.

## Actualizar el proyecto a una versión nueva de la plantilla

La plantilla tiene versión (`plantilla.version` en su `stack.json`, cambios en `CHANGELOG.md` de la raíz). Cada proyecto guarda en su `stack.json` la versión de la que viene; `--actualizar` localiza esa versión solo en la historia de la plantilla (el último commit cuyo `stack.json` la tiene), sin etiquetas ni datos que buscar a mano. `--actualizar` compara tres versiones de cada archivo común (reglas, contexto, agentes, scripts de `stack-config/` y `local-dev/`, plantillas, `.github/`, README, `.gitignore`, `.cursorignore`, `CHANGELOG.md`):

- la versión de la plantilla de la que partió el proyecto,
- la versión nueva,
- la del proyecto.

Antes de comparar, adapta las dos versiones de la plantilla al proyecto (sus marcadores, sus tecnologías, sus globs y sus tablas), así que solo ve las mejoras reales:

- Si el proyecto no tocó el archivo, lo actualiza.
- Si lo tocaron los dos en zonas distintas, fusiona los cambios.
- Si chocan en las mismas líneas, deja el archivo con marcas de conflicto (`<<<<<<<`, `=======`, `>>>>>>>`) para resolverlo a mano.
- Archivos nuevos de la plantilla: se añaden. Los que la plantilla borra: se borran si el proyecto no los cambió; si no, se avisa.
- Lo de tecnologías que el proyecto no usa se actualiza en `catalogo/`.

Nunca toca los datos del proyecto: `stack.json` (salvo la versión de la plantilla), `local-dev/services.json`, `local-dev/secrets.local.env`, las guías `AGENTS.<repo>.md` ni los repos hijos.

Paso a paso:

1. Una vez por proyecto, añade la plantilla como remoto del repo padre (si no se hizo al crearlo):

   ```bash
   git remote add plantilla <URL de la plantilla>
   ```

2. Crea una rama desde `develop` con el árbol de trabajo limpio:

   ```bash
   git switch develop && git pull
   git switch -c chore/actualizar-plantilla
   ```

3. Lee en el `CHANGELOG.md` de la plantilla qué trae cada versión, y mira qué cambiaría sin escribir nada:

   ```bash
   node stack-config/configurar.mjs --actualizar plantilla --dry-run
   ```

4. Aplica:

   ```bash
   node stack-config/configurar.mjs --actualizar plantilla
   ```

   Si no hay conflictos, al terminar vuelve a aplicar la configuración (`--aplicar --yes`) para regenerar tablas y guías con la versión nueva. Si hay conflictos, termina con código 2 y los lista.

5. Si hubo conflictos: busca `<<<<<<<` en los archivos listados, deja el texto correcto (lo del proyecto, lo de la plantilla o una mezcla) y borra las marcas. Después:

   ```bash
   node stack-config/configurar.mjs --aplicar --yes
   ```

6. Comprueba y revisa:

   ```bash
   node stack-config/configurar.mjs --verificar
   git diff
   ```

7. Commit y PR contra `develop` como cualquier cambio («chore: actualiza a la plantilla <versión>»).

Otras formas de indicar la plantilla: la ruta de un clon (`--actualizar ../workspace-repo-IA-template`) o su URL (se clona en una carpeta temporal). `--rama <rama>` usa otra rama de la plantilla (por defecto `main` del remoto, o lo que tenga el clon). Tras cada actualización se guarda en `stack.json` el commit exacto de la plantilla, que es la base de la siguiente. Solo si el script no encuentra la versión de partida (un proyecto sin `plantilla.version` o una plantilla con otra historia) se indica a mano con `--desde <versión o commit>`, por ejemplo `--desde 1.0.0`.

### Publicar una versión de la plantilla (mantenedores)

En el repo de la plantilla, en la misma rama del cambio que deban recibir los proyectos (dos pasos, sin etiquetas):

1. Sube `plantilla.version` en `stack-config/stack.json` (semver: parche para correcciones, menor para mejoras compatibles, mayor si el proyecto tiene que hacer algo a mano).
2. Añade la entrada en `CHANGELOG.md` con lo que cambia y, si hace falta, qué tiene que hacer cada proyecto.

Al llegar a `main`, la versión queda publicada.

## Marcas para el script

- Línea con `<!-- tech:a,b -->`: se borra si no se usa ninguna de esas tecnologías.
- Bloque entre `<!-- tech:a,b -->` y `<!-- /tech -->` (cada uno en su línea): igual, para varias líneas.
- Grupos: `login-propio` cuenta como usado si hay algún backend Flask, FastAPI o Node.js; `vite`, si hay algún front React o Vue.
- Bloque entre `<!-- stack:<nombre> -->` y `<!-- /stack:<nombre> -->`: tabla que genera el script (no se añaden filas a mano dentro; lo que se rellena en sus celdas se conserva).
- En las plantillas de guía: `{{repo}}`, `{{nombre}}`, `{{tech}}`, `{{techNombre}}`, `{{servicio}}`, `{{prefijo}}`, `{{id}}`, `{{puerto}}`, `{{bd}}`, `{{usuarioBd}}`, `{{seccion:<título de la sección en stacks/<tecnología>.md>}}` y los bloques `{{#identidad}}…{{/identidad}}` / `{{^identidad}}…{{/identidad}}`.
