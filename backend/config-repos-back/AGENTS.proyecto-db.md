# AGENTS.proyecto-db.md — repo `<proyecto>-db`

<!-- plantilla -->
Plantilla de la guía del componente `db` del stack. La genera `node stack-config/configurar.mjs` como `AGENTS.<proyecto>-db.md`, con el nombre del proyecto; no se copia a mano.
<!-- /plantilla -->

Componente `db` de **[Nombre del proyecto]** (`git@github.com:[RELLENAR: organización]/<proyecto>-db.git`; tipo de asistente «Base de datos del stack»; `/opt/docker/<proyecto>/db/`). Lee también `../AGENTS.back.md`, `../../.cursor/context/07-datos.md` y `14-stack-despliegue.md`. Dato ausente o `RELLENAR`: pregunta al Capitán; no inventes secretos.

Edita Buck (scaffold, coordinación con Infra); Lipton revisa todo lo de `db/`. Sin lógica de aplicación; no hay tests de aplicación (el fixture tiene sus tests de contrato).

| Sí | No |
|---|---|
| Fragmento `deploy/compose.yaml` del servicio `db` (volumen `db-data`), solo con petición expresa de una persona | Código de los servicios, del front o del gateway |
| `db/`: scripts de primer arranque (numerados en el primer nivel; `.sql` en `db/sql/`): roles, bases, `REVOKE` de `PUBLIC` y permisos de solo lectura entre servicios | Aplicar SQL a mano en servidor; scripts nuevos en `db/` para cambios posteriores al primer arranque (son migraciones de cada servicio) |
| `fixtures/postgres-dev/`: contrato de CI, solo con `--db` de `local-dev/` (README con el orden de aplicación) | Tratarlo como el `db` del servidor, copiar su `.env` o usarlo a diario |
| `127.0.0.1:5432:5432` en el host (túneles de `local-dev/`) | Publicar `5432` en la LAN o internet |
| Despliegue por GitHub Actions | Editar `.github/workflows/` o `deploy/` fuera de lo permitido; un `.env` en el servidor |

- Despliega primero (crea la red `<proyecto>_default`); cambiar la definición de `db` lo recrea con un corte breve, los datos siguen en el volumen.
- `PRE_ENV_FILE`/`PRO_ENV_FILE`: `POSTGRES_PASSWORD` (superusuario) y una contraseña por rol de servicio ([RELLENAR: p. ej. `POSTGRES_AUTH_PASSWORD`, `POSTGRES_<SERVICIO>_PASSWORD`]), solo usadas en el primer arranque (`15-guia-secretos-env.md`).
- Repetir el primer arranque (borrar el volumen) solo con una base sin datos y solo una persona.
- Salud: `pg_isready`.
- Ningún agente despliega, se conecta por SSH ni aplica SQL en servidor.
