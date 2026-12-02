# local-dev: arranque local

Orquestador del entorno local del proyecto (Node, sin dependencias). Arranca los fronts y, si se pide, los backends del disco, el túnel SSH a la BD de PRE o el fixture `postgres-dev`, y fija `DEV_PROXY`. Es solo para trabajar en local: la tecnología de cada repo y sus reglas se configuran con `stack-config/` (`stack-config/README.md`). Contexto del producto (destino por entorno, variables, comandos de cada repo): `.cursor/context/10-entorno.md`.

## Contenido

| Archivo | Para qué |
|---|---|
| `start.mjs` | Arranca fronts, backends locales, túnel o fixture y fija `DEV_PROXY`. `--help` imprime el uso |
| `stop.mjs` | Parada de último recurso |
| `lib/*.mjs` | Módulos de los dos scripts (entorno, proxy, túnel, secretos, pid, parada). Genéricos: no llevan nombres del proyecto |
| `services.json` | Catálogo del proyecto: fronts, backends (`localTarget`, `preTarget`, puerto, `envDefaults`, `secretEnv`, `requiredEnv`, `entry`), `tunnel`, `database` (`startWhen = "flag-db"`), `secrets.providers` y `skipDirs` (carpetas de `frontend/`/`backend/` que no son servicios, p. ej. `<proyecto>-db` y `<proyecto>-gateway`). La entrada de cada repo la añade `stack-config/configurar.mjs`; aquí se ajustan puertos, variables y secretos |
| `secrets.local.env.example` | Plantilla sin valores de `secrets.local.env` |
| `secrets.local.env` | Secretos personales (no versionado). Al empezar, copia el `.example` |
| `.run/orchestrator.pid` | Pid del orquestador en marcha; `start.mjs` crea `.run/` solo (no versionado) |

## Uso diario (desde la raíz)

| Comando | Efecto |
|---|---|
| `node local-dev/start.mjs` (= `--pre`) | Solo fronts en local; todos los backends de PRE. Sin túnel, fixture ni secretos. Día a día del front |
| `node local-dev/start.mjs --backend=<id>` (repetible; ids de `local-dev/services.json`) | Esos backends en el equipo, el resto en PRE. Sin `--db`: túnel SSH a la BD de PRE (`127.0.0.1:<tunnel.localPort>` → `127.0.0.1:5432` del host PRE) y `DB_COMPARTIDA=true` |
| `--backend=<id> --db` | Fixture `backend/<proyecto>-db/fixtures/postgres-dev` (contrato de CI, no el día a día; sin túnel). `--db` solo da error |
| `--secrets=file\|bitwarden\|keepass\|kaspersky` | Origen de secretos (por defecto `file` → `local-dev/secrets.local.env`); solo con `--backend` |
| `q`+Enter / Ctrl+C / `node local-dev/stop.mjs` | Parar (en ese orden; `stop.mjs` es el último recurso y no tumba `postgres-dev`) |

- `--pre` no se combina con `--backend` ni `--db`. No hay `start:local` en el front ni `scripts/` en la raíz.
- HTTPS obligatorio (retorno SAML en `https://` y cookies `Secure`): abrir `https://127.0.0.1:<puerto>`, no `localhost`.
- El orquestador arma el entorno de cada backend local (ver «Entorno de cada backend local») y no imprime valores.
- Túnel: requiere `SSH_HOST` y `SSH_USER` (y `SSH_PORT` si no es el 22) del proveedor de secretos o del entorno. Cada persona usa su usuario.
- Una carpeta huérfana bajo `frontend/` o `backend/` (no está en `services.json`) solo se avisa; `config-repos-*` y las de `skipDirs` no cuentan.

## Alta de un servicio

- Todo front o backend nuevo se da de alta con `node stack-config/configurar.mjs`, que añade su entrada a `services.json` (Buck, en el mismo trabajo en que aparece el repo y con aprobación del usuario; el prefijo nuevo se registra también en `.cursor/context/08-contratos.md`).
- Todo front nuevo lleva su proxy de desarrollo leyendo `DEV_PROXY`: `proxy.conf.js` y `angular.json` apuntándolo en Angular; `server.proxy` de `vite.config.ts` en React y Vue (regla `http-endpoints.mdc` de su tecnología). Buck pide al Capitán lo que falte (backends que consume, prefijos, puerto).
- No se crea `start:local` en el front ni `scripts/` en la raíz.

## `DEV_PROXY`

El proxy de desarrollo del front hace `JSON.parse(process.env.DEV_PROXY)`; sin ella el servidor de desarrollo no arranca. El orquestador la fija a partir de `services.json` (sustituye la existente); a mano también vale (ver «Arranque sin orquestador»).

| Campo | Valor |
|---|---|
| `publicOrigin` | `https://127.0.0.1:<puerto>` (origen de `X-Forwarded-Host`/`-Proto`) |
| `backends[].prefix` | `/service-auth`, `/service-<servicio>` |
| `backends[].target` | Local: `http://127.0.0.1:<puerto>/api` (termina en `/api`). PRE: `https://<host PRE>/service-<servicio>` (sin `/api`: el gateway hace el strip) |
| `backends[].remote` | `false` local; `true` hacia PRE |

Ejemplo (auth local, el otro servicio en PRE):

```json
{"publicOrigin":"https://127.0.0.1:4200","backends":[{"prefix":"/service-auth","target":"http://127.0.0.1:[RELLENAR: puerto]/api","remote":false},{"prefix":"/service-[RELLENAR]","target":"https://[RELLENAR: host PRE]/service-[RELLENAR]","remote":true}]}
```

- Cómo se construye: `buildProxy(config, { localBackendIds })`: id en el set → `localTarget` y `remote: false`; si no, `preTarget` y `remote: true`.
- En desarrollo el proxy usa `secure: false` y el orquestador añade `NODE_OPTIONS=--use-system-ca` al lanzar el front (antivirus que interceptan HTTPS). No afecta a PRE/PRO.
- Rutas de streaming (SSE): se registran antes del prefijo, sin timeout ni búfer (las del proyecto, en `10-entorno.md`).

## Base de datos

| Modo | Base | Cuándo |
|---|---|---|
| Sin `--backend` | La de PRE a través del gateway; el proceso no conecta a PostgreSQL | Día a día del front |
| `--backend` sin `--db` | PostgreSQL de PRE en el loopback del host PRE, por túnel | Backend del disco contra datos compartidos (`DB_COMPARTIDA=true`) |
| `--backend` y `--db` | Fixture `backend/<proyecto>-db/fixtures/postgres-dev` | Contrato de CI o un proyecto sin PRE |

No aplica migraciones ni `schema.sql` ni espera el healthcheck del fixture.

## Túnel

- `SSH_HOST`, `SSH_USER` y `SSH_PORT` salen del proveedor de secretos y, si no, del entorno. Faltan host o usuario: para sin imprimir valores. Sin `SSH_PORT`, el 22 (o `~/.ssh/config`). `SSH_HOST` puede ser una URL (se usa el host).
- Reenvío en `services.json` → `tunnel` (`localPort`, `remoteHost` `127.0.0.1`, `remotePort` `5432`). `remoteHost` es el loopback visto desde el host PRE, donde `db` publica `127.0.0.1:5432`.
- Comando: `ssh -N -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -L <localPort>:127.0.0.1:5432 usuario@host`, con stdin `ignore`.
- Autenticación: primero clave o agente. Si falla, pide la contraseña en la terminal del orquestador (sin mostrarla ni guardarla) y la pasa con `SSH_ASKPASS` y `SSH_ASKPASS_REQUIRE=force`. Si ese OpenSSH no admite el prompt, el arranque para: hace falta clave o `ssh-agent`.
- Primera conexión: guarda la clave del host (`accept-new`); si cambió, el túnel falla (revisar `known_hosts`).

## Secretos (`--secrets`)

`lib/secrets.mjs` devuelve un objeto plano y nunca escribe valores. Solo se consulta si hay algún backend local.

| Proveedor | Comportamiento |
|---|---|
| `file` (por defecto) | `local-dev/secrets.local.env` (si no existe, `{}`). Si faltan claves, las cubre el `.env` del backend o sale citando los nombres que faltan |
| `bitwarden` | CLI `bw` en PATH con `bw login` previo; usa `BW_SESSION` o `bw unlock`. Cada clave de `secrets.providers.bitwarden.items` es un item o `{ "item", "field" }` (`password`, `username`, `uri`, `notes` o campo custom) |
| `keepass` | `keepassxc-cli` y un `.kdbx` (`KEEPASS_DB` o `secrets.providers.keepass.database`; mejor la variable). Contraseña maestra por TTY, pasada por stdin. Mapa `{ "entry", "attribute" }`. KeePass 2 clásico: exportar a `secrets.local.env` |
| `kaspersky` | Siempre falla: sin CLI; exportar a `secrets.local.env` y usar `file` |

- Nombres de item/entrada en `services.json` (`[Nombre del proyecto] PRE SSH`, `[Nombre del proyecto] <servicio> postgres`…): convenio, ajustables. [RELLENAR: nombres reales del gestor del equipo]
- Contraseña de la BD por rol (va a `DB_PASSWORD` en Laravel y a `POSTGRES_PASSWORD` en Flask, FastAPI y Node.js, según el `secretEnv` del backend): `<ID>_POSTGRES_PASSWORD` o `POSTGRES_<ID>_PASSWORD` (en mayúsculas, con el id del backend). `POSTGRES_PASSWORD` es el último alias y, si es la única, va a todos los backends locales; con varios roles, define las de rol.

## Entorno de cada backend local

Fusión, de menos a más prioridad:
1. `envDefaults` del backend en `services.json` (usuario, base, zona…).
2. `.env` del repo del backend, si existe (si una línea no es `CLAVE=valor`, no arranca y cita la línea, no el valor).
3. Secretos del proveedor, solo las claves de su `secretEnv`.
4. Overrides, que ganan siempre.

En `laravel` el orquestador **no** inyecta el `.env` del repo (Laravel lo lee solo y una variable del proceso ganaría a su `.env`): inyecta `envDefaults`, los secretos de `secretEnv` y estos overrides. `requiredEnv` se comprueba sobre la vista completa (incluido el `.env`). El puerto va por argumento (`artisan serve --port`).

| Clave (`laravel`) | Túnel | `--db` |
|---|---|---|
| `DB_HOST`, `DB_AUTH_HOST` | `127.0.0.1` | `127.0.0.1` |
| `DB_PORT`, `DB_AUTH_PORT` | `tunnel.localPort` | `database.port` |
| `DB_COMPARTIDA` | `true` | Se quita, también del shell |

En `flask`, `fastapi` y `nodejs` (no leen `.env` por sí solos, así que el `.env` del repo sí se inyecta; `nodejs` no recibe `PYTHONUNBUFFERED`):

| Clave (`flask`, `fastapi`, `nodejs`) | Túnel | `--db` |
|---|---|---|
| `PORT` | El de `services.json` | Igual |
| `POSTGRES_HOST` | `127.0.0.1` | `127.0.0.1` |
| `POSTGRES_PORT` | `tunnel.localPort` | `database.port` |
| `DB_COMPARTIDA` | `true` | Se quita, también del shell |

Con `--db` el `.env` del fixture lo lee Compose (no pasa al backend); la contraseña del rol sale del proveedor o del `.env` del backend.

## Runtimes

Campo `runtime` de cada repo en `services.json`, uno por tecnología de la biblioteca de CI/CD:

| Runtime | Cómo arranca | Requisitos y comprobaciones | Al parar |
|---|---|---|---|
| `angular` | `ng serve` con `serveArgs` (`--ssl --host 127.0.0.1 --port <puerto>`) | `@angular/cli` instalado en el repo (`npm install`) | `ng serve` |
| `react`, `vue` | Servidor de Vite del repo con `serveArgs` (sin `serve`, p. ej. `--host 127.0.0.1 --port 5173 --strictPort`) | `vite` instalado en el repo; su `vite.config.ts` lee `DEV_PROXY` | Proceso de Vite |
| `laravel` | `php artisan serve --host=127.0.0.1 --port=<puerto>` | `php` en PATH, `artisan` en la raíz del repo y `vendor/autoload.php` (si falta, `composer install`); se comprueba antes de abrir el túnel o el fixture | `php artisan serve` y el `php -S` que lanza |
| `flask` | `python app.py` | Python del `.venv` (`Scripts/python` en Windows, `bin/python` en Unix; si no hay, `python` del PATH); entrada `app.py` | Por el puerto y la carpeta del repo |
| `fastapi` | `python -m uvicorn <entry> --reload` (con `--host 127.0.0.1 --port <puerto>`) | Python del `.venv` con `uvicorn`; `entry` en `services.json` (`modulo:objeto`, `main:app` por defecto) | Por `uvicorn` y el puerto |
| `nodejs` | `node --watch <entry>` con `PORT` | `node_modules` instalado y `entry` en `services.json` (archivo del repo, `src/server.js` por defecto; un `.ts` necesita un Node que ejecute TypeScript o compilar antes) | Por el puerto |
| `postgres` (fixture) | `docker compose up -d` en el fixture | Docker Compose v2 y `.env` del fixture | No se para nunca |

Cualquier otro (MySQL…) responde «no implementado». Añadirlo es un cambio de `lib/runtimes.mjs` (comando y comprobaciones), `start.mjs` (arranque), `lib/backend-env.mjs` (claves que fija el orquestador) y `lib/stop-targets.mjs` (reconocer el proceso al parar), con aprobación.

## Requisitos del equipo

- Node con ESM nativo (el orquestador no instala npm); `npm install` en cada front.
- Con `--backend`: el runtime del backend (tabla anterior) y el cliente OpenSSH para el túnel.
- Con `--db`: Docker Compose v2 y el `.env` del fixture (contraseñas; no se suben ni se pegan).
- Bitwarden o KeePassXC solo si se elige ese proveedor.
- Edge o Chrome.

## Parar

1. `q`+Enter en la terminal del orquestador: cierra todo el árbol (front, backends, túnel). Ningún hijo hereda stdin. `h`+Enter muestra la ayuda.
2. Ctrl+C en la misma terminal: misma parada. Cierra front, backends y `ssh` (`taskkill /T` en Windows) y barre huérfanos en los puertos del catálogo (fronts, backends y `tunnel.localPort`) si la línea de comando es del orquestador. Una segunda interrupción, pasado un instante, fuerza la salida.
3. `node local-dev/stop.mjs` en otra consola: usa `.run/orchestrator.pid` y los mismos puertos (`taskkill /T /F` en Windows). Si el pid sigue vivo y no es el orquestador, retira el archivo y no mata el proceso. Cierra quien escuche esos puertos si es el orquestador, el servidor de desarrollo de un front, un backend del catálogo o el `ssh` del túnel. Sin nada que parar, sale con 0.

El contenedor `postgres-dev` no se para en ningún caso.

## Arranque sin orquestador

Solo si hay que arrancar una pieza a mano o el runtime aún no está en el orquestador; el camino normal es `node local-dev/start.mjs`. `npm start` en el front no exporta `DEV_PROXY` ni pasa `--ssl`.

### Fixture (solo `--db`)

En `backend/<proyecto>-db/fixtures/postgres-dev`: copia `.env.example` a `.env`, cambia las contraseñas (no las subas ni las pegues) y `docker compose up -d`. Las tablas no vienen en el init: aplícalas como diga el README de esa carpeta (migraciones de cada servicio). Backend: host `127.0.0.1`, puerto `5432`, `DB_COMPARTIDA` vacía o `false`.

### Backend

Cada uno en su repo, en `127.0.0.1` y en el puerto de `services.json`, con su `.env` (copiado de `.env.example`, sin subirlo).

- Laravel: `php artisan serve --host=127.0.0.1 --port=<puerto>`. Laravel lee su `.env`; contra la BD de PRE por túnel, `DB_PORT` al puerto local del túnel y `DB_COMPARTIDA=true` (abre el túnel con `ssh -N -L <localPort>:127.0.0.1:5432 usuario@host`, ver «Túnel»).
- Flask: con su `.venv` activado y el `.env` cargado en el entorno (Flask no lee `.env`), `python app.py`.
- FastAPI: con su `.venv` activado y el `.env` cargado, `python -m uvicorn main:app --host 127.0.0.1 --port <puerto> --reload`.
- Node.js: con el `.env` cargado y `PORT=<puerto>`, `npm run dev` (o `node --watch <entry>`).

PowerShell, para cargar un `.env` en el entorno sin imprimir valores:

```powershell
Get-Content .env | ForEach-Object {
  $line = $_.Trim()
  if ($line -eq '' -or $line.StartsWith('#')) { return }
  $eq = $line.IndexOf('=')
  if ($eq -lt 1) { return }
  Set-Item -Path "Env:$($line.Substring(0, $eq).Trim())" -Value $line.Substring($eq + 1).Trim()
}
```

Git Bash (si `source` se queja de `$'\r'`, el `.env` está en CRLF: `sed -i 's/\r$//' .env`): `set -a; source .env; set +a`.

Comprobación: `http://127.0.0.1:<puerto>/api/health`.

### Front

Con los backends del disco (no uses `start.mjs` sin `--backend` si ya tienes backends locales: apunta a PRE):

```bash
export DEV_PROXY='{"publicOrigin":"https://127.0.0.1:4200","backends":[{"prefix":"/service-auth","target":"http://127.0.0.1:[RELLENAR: puerto]/api","remote":false},{"prefix":"/service-[RELLENAR]","target":"http://127.0.0.1:[RELLENAR: puerto]/api","remote":false}]}'
npx ng serve --ssl --host 127.0.0.1 --port 4200
```

En React o Vue, el servidor de Vite del repo (`npx vite --host 127.0.0.1 --port <puerto>`) con la misma variable. En PowerShell, `$env:DEV_PROXY = '…'` con el mismo JSON. Abre `https://127.0.0.1:<puerto>` y acepta el certificado autofirmado.
