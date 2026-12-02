# aaroncuattro

Workspace de **aaroncuattro**, marca personal de Aarón Fernández Moreno (Magán, Toledo): web pública del dominio y, después, acceso de clientes con usuario y contraseña hasheada para los microservicios contratados. El repositorio de esta raíz contiene la configuración compartida; el código vive en repositorios independientes dentro de `frontend/` y `backend/`.

## Contexto

Decisiones del producto: [`.cursor/context/`](.cursor/context/). Normas de código como reglas de Cursor por tipo de archivo en [`.cursor/rules/frontend/`](.cursor/rules/frontend/) y [`.cursor/rules/backend/`](.cursor/rules/backend/) (comunes en la raíz de cada zona y por tecnología en subcarpetas), indexadas en `05-frontend.md` y `06-backend.md`. Antes de cambiar código, consulta lo pertinente y pregunta si falta información o sigue como `RELLENAR`. Repos, responsabilidades, ramas y límites: [`02-repositorios.md`](.cursor/context/02-repositorios.md).

## Arrancar un proyecto desde la plantilla

Cada paso remite a su manual; aquí solo va el orden.

0. **Crear el repo padre.** En GitHub, en la plantilla, «Use this template» → nuevo repo `aaroncuattro-project` (u otro nombre) en la organización. Clónalo en tu equipo, abre esa carpeta en Cursor y añade la plantilla como remoto para recibir sus mejoras: `git remote add plantilla <URL de la plantilla>`.
1. **Configurar el proyecto y su stack**: `node stack-config/configurar.mjs`. La primera vez pregunta nombre, slug, organización de GitHub, hosts PRE y PRO, prefijo CSS, versiones y los repos con su tecnología, sustituye los marcadores del proyecto (nombre, slug, prefijo CSS, organización, hosts, versiones) y deja el repo padre listo: guías, reglas de las tecnologías elegidas, tablas del contexto (`00`, `01`, `02`, `08`, `14`, `15`) y `local-dev/services.json`. Para agentes, todo va también por parámetros (`--help`). Manual: [`stack-config/README.md`](stack-config/README.md).
2. **Clonar los repos hijos** en `frontend/` y `backend/` con el nombre configurado (paso manual; el script no clona).
3. **Completar lo que falta**: `node stack-config/configurar.mjs --pendientes` lista los `[RELLENAR]` que quedan, por archivo. Son decisiones del proyecto (dominio, identidad visual, roles, servidores…).
4. **Arrancar en local**: copia `local-dev/secrets.local.env.example` a `local-dev/secrets.local.env`, rellénalo y `node local-dev/start.mjs`. Manual: [`local-dev/README.md`](local-dev/README.md).
5. **CI/CD de cada repo hijo**: una persona pasa el asistente de la biblioteca de CI/CD en cada repo y da de alta sus secretos (`PRE_*`/`PRO_*`, `PRE_ENV_FILE`/`PRO_ENV_FILE`). Norma y datos: `.cursor/context/13-ci-cd-metodologia.md`, `14-stack-despliegue.md` y `15-guia-secretos-env.md`. Copia en cada hijo la plantilla de PR `stack-config/plantillas/pull_request_template.hijo.md` como `.github/pull_request_template.md`.
6. **Primer despliegue**, un repo cada vez y en verde antes del siguiente: `aaroncuattro-db` → backends (identidad primero) → front → `aaroncuattro-gateway` (`14-stack-despliegue.md`).
7. **Mantener**: ver «Mantener el proyecto al día», abajo.

## Mantener el proyecto al día

| Para qué | Comando |
|---|---|
| Añadir o quitar repos, o cambiar datos del proyecto | `node stack-config/configurar.mjs` (`--quitar <repo>`, `--inicio`) |
| Ver lo que falta por rellenar | `node stack-config/configurar.mjs --pendientes` |
| Comprobar que la configuración está bien enlazada (lo hace también el workflow de cada PR) | `node stack-config/configurar.mjs --verificar` |
| Traer las mejoras de una versión nueva de la plantilla | `node stack-config/configurar.mjs --actualizar plantilla` |

### Versión de la plantilla

La plantilla tiene un número de versión (`1.0.1`, `1.1.0`…). Cada proyecto guarda en `stack-config/stack.json` (`plantilla.version`) la versión de la que viene, y [`CHANGELOG.md`](CHANGELOG.md) dice qué trae cada versión y si el proyecto tiene que hacer algo tras actualizar.

### Actualizar el proyecto a una versión nueva

No hay que buscar commits ni etiquetas: el script localiza solo, en la historia de la plantilla, la versión de la que partió el proyecto. Actualiza lo que el proyecto no tocó, fusiona lo que tocaron los dos y deja marcado lo que choca. Nunca toca los datos del proyecto (`stack.json`, `local-dev/services.json`, las guías `AGENTS.<repo>.md`, los repos hijos).

1. Una sola vez por proyecto, añade la plantilla como remoto (si no se hizo al crearlo):

   ```bash
   git remote add plantilla <URL de la plantilla>
   ```

2. Rama desde `develop`, con el árbol de trabajo limpio:

   ```bash
   git switch develop && git pull
   git switch -c chore/actualizar-plantilla
   ```

3. Mira qué cambiaría, sin escribir nada:

   ```bash
   node stack-config/configurar.mjs --actualizar plantilla --dry-run
   ```

4. Aplica:

   ```bash
   node stack-config/configurar.mjs --actualizar plantilla
   ```

   Sin conflictos, termina regenerando tablas y guías. Con conflictos, los lista: busca `<<<<<<<` en esos archivos, deja el texto correcto, borra las marcas y ejecuta `node stack-config/configurar.mjs --aplicar --yes`.

5. Comprueba y sube:

   ```bash
   node stack-config/configurar.mjs --verificar
   git diff
   ```

   Commit y PR contra `develop` («chore: actualiza a la plantilla <versión>»).

Solo si el script dice que no encuentra la versión de partida (un proyecto sin `plantilla.version` o una plantilla con otra historia), se indica a mano con `--desde <versión o commit>`. Detalle y otras formas de indicar la plantilla (ruta de un clon, URL, `--rama`): [`stack-config/README.md`](stack-config/README.md#actualizar-el-proyecto-a-una-versión-nueva-de-la-plantilla).

### Publicar una versión nueva de la plantilla (quien mantiene la plantilla)

En la rama del cambio que deban recibir los proyectos:

1. Sube `plantilla.version` en `stack-config/stack.json` (parche para correcciones, menor para mejoras compatibles, mayor si los proyectos tienen que hacer algo a mano).
2. Añade su entrada en `CHANGELOG.md`: qué cambia y, si hace falta, qué tiene que hacer cada proyecto.

Al llegar a `main`, la versión queda publicada. No hay que etiquetar nada.

### Versión de la biblioteca de CI/CD

No se gestiona aquí: se usa siempre la última release de la biblioteca, y la referencia de versión la escribe su asistente en los workflows de cada repo hijo. Nadie la elige, la guarda ni la cambia a mano.

## Repositorios y Git

Tabla de repos con su tecnología y su guía: `.cursor/context/02-repositorios.md` (la genera `stack-config/configurar.mjs`).

El `.gitignore` de esta raíz excluye las carpetas hijas de `frontend/` y `backend/`, salvo `config-repos-front/` y `config-repos-back/`. Esta raíz versiona `.cursor/`, `stack-config/`, `local-dev/` (salvo `secrets.local.env`, `.env` y `.run/`), este README, `frontend/AGENTS.front.md`, `backend/AGENTS.back.md` y las guías de cada repo. Cada repo de código conserva su propio remoto, historial y commits: ejecuta Git desde la carpeta del repo que estés cambiando.

## Estructura

Leyenda: (E) se edita; (E!) se edita solo cuando sea estrictamente necesario; (G) lo genera `stack-config/configurar.mjs` y después se completa a mano; (D) lo edita solo el desarrollador y no se versiona.

```
<repo padre>/
|-- .cursor/
|   |-- agents/            (E!) subagentes
|   |-- context/           (E) contexto del producto (00-15 y README; tablas <!-- stack --> generadas)
|   |   `-- stacks/        (E) lo específico de cada tecnología; se rellenan sus [RELLENAR] («Contexto del proyecto», versiones); el resto, (E!)
|   `-- rules/             (E) reglas de Cursor
|       |-- frontend/      comunes (norma) + aspecto/ (valores) + angular/, react/, vue/, vite/
|       |-- backend/       comunes + laravel/, flask/, fastapi/, nodejs/, login-propio/
|       |-- capitan.mdc    (E!)
|       `-- workspace.mdc
|-- stack-config/          configuración del stack del proyecto
|   |-- configurar.mjs     (E!) script de configuración (asistente, --pendientes, --verificar, --actualizar)
|   |-- lib/               (E!) módulos del script
|   |-- plantillas/        (E!) plantilla de PR de los repos hijos
|   |-- stack.json         (G) datos del proyecto, versión de la plantilla y repos con su tecnología
|   |-- globs-base.json    (G) globs originales de las reglas por tecnología
|   |-- catalogo/          (G) tecnologías no usadas, bloques retirados y guías de repos quitados; no se edita
|   `-- README.md
|-- frontend/
|   |-- AGENTS.front.md    (E)
|   `-- config-repos-front/
|       |-- AGENTS.nombredelrepositorio.md   (E!) plantilla genérica
|       `-- AGENTS.<repo>.md                 (G) una por repo de front
|-- backend/
|   |-- AGENTS.back.md     (E)
|   `-- config-repos-back/
|       |-- AGENTS.nombredelrepositorio.md   (E!) plantilla genérica (también identidad)
|       |-- AGENTS.proyecto-db.md, AGENTS.proyecto-gateway.md   (E!) plantillas de db y gateway
|       `-- AGENTS.<repo>.md                 (G) una por repo de back, db y gateway
|-- local-dev/             orquestador del entorno local (Node)
|   |-- lib/               módulos internos
|   |-- secrets.local.env  (D)
|   |-- secrets.local.env.example
|   |-- services.json      (G/E) catálogo local de cada repo
|   |-- start.mjs
|   `-- stop.mjs
|-- .github/            plantilla de PR y workflow de --verificar del repo padre
|-- .cursorignore       lo que Cursor no indexa (catálogo, secretos, dependencias)
|-- .gitignore
|-- CHANGELOG.md         (E!) cambios de la plantilla
`-- README.md              (E)
```

## Zonas

- `frontend/`: guía de zona en `AGENTS.front.md`; guías de repo en `config-repos-front/`. Web pública de aaroncuattro y, después, el acceso de clientes a los microservicios.
- `backend/`: guía de zona en `AGENTS.back.md`; guías de repo en `config-repos-back/`. Identidad con usuarios y contraseñas hasheadas, y un servicio por microservicio contratado.
- `stack-config/`: elección de tecnología por repo y generación de guías, reglas y contexto del proyecto (`stack-config/README.md`).
- `local-dev/`: orquestador del entorno local en Node (fronts, backends del disco, túnel SSH a la BD de PRE, fixture y secretos). Manual en [`local-dev/README.md`](local-dev/README.md). Al empezar, copia `local-dev/secrets.local.env.example` a `secrets.local.env` (no se versiona).

Abre esta carpeta raíz en Cursor para que encuentre `.cursor/rules/`, `.cursor/agents/` y el contexto compartido. Antes de editar un repo, lee su guía de zona y `AGENTS.<nombre>.md`.
