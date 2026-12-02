# Datos

Normas de esquema, BD compartida de desarrollo y modelo de dominio: la regla `datos.mdc` de la tecnología de cada backend (`.cursor/rules/backend/<tech>/`). Despliegue de la BD: `14-stack-despliegue.md` («Base de datos»).

Con login propio, normas comunes en `.cursor/rules/backend/login-propio/datos.mdc` (`db/schema.sql` por servicio y `postgres_fdw`). <!-- tech:login-propio -->

## Instancia y bases de datos

Una instancia PostgreSQL [RELLENAR: versión] por entorno (PRE y PRO), sin copia de datos entre ellas: componente `db` del stack (repo `<proyecto>-db`, servicio Compose `db`, `/opt/docker/<proyecto>/db/`). UTF-8, zona [RELLENAR: p. ej. `Europe/Madrid`], autenticación scram. En el host publica `5432` solo en `127.0.0.1` (túneles de `local-dev/`), nunca en la LAN. Backends en contenedor: `DB_HOST=db`, `DB_PORT=5432`.

Una base de datos y un usuario por servicio:

| BD | Dueño (migraciones) | Usuario | Contenido | Quién más la usa |
|---|---|---|---|---|
| `<proyecto>-auth` | `<proyecto>-service-auth` | `<proyecto>_auth` | Usuarios con su empresa, tenants SAML (`saml2_tenants`), tablas de Passport (`oauth_*`), códigos de login de un solo uso, roles, permisos, `rol_permiso`, opciones de menú (`opciones_menu`), `usuario_opcion_acceso` e historial de accesos | Los demás servicios, solo lectura, para validar tokens, permisos, accesos y la empresa del usuario | <!-- tech:laravel -->
| `<proyecto>-auth` | `<proyecto>-service-auth` | `<proyecto>_auth` | Usuarios, empresas y pertenencias, sesiones (hash del token), intentos de login, [RELLENAR: historial de accesos, solicitudes…] | Los demás servicios, solo lectura por `postgres_fdw` (columnas concedidas) | <!-- tech:login-propio -->
| `<proyecto>-[RELLENAR]` | `<proyecto>-service-[RELLENAR]` | `<proyecto>_[RELLENAR]` | [RELLENAR] | [RELLENAR: por ejemplo, `service-auth` en solo lectura sobre la tabla `empresas`] |

## Nombres y creación

- Toda BD se llama `<proyecto>-<servicio>` y su usuario `<proyecto>_<servicio>`, con el nombre corto del servicio dueño. Un servicio nuevo tiene su propia BD y su usuario con ese patrón. Si el nombre lleva guiones, en SQL va siempre entre comillas dobles (`"<proyecto>-auth"`).
- Cada servicio se conecta a su BD con su usuario y nunca escribe en la de otro; las lecturas cruzadas usan un usuario de solo lectura con `GRANT SELECT` sobre lo que necesitan.
- Instancia nueva: los scripts de primer arranque de `<proyecto>-db/db/` (roles, bases, `REVOKE` de `PUBLIC`, permisos de solo lectura) los ejecuta PostgreSQL una sola vez con el volumen vacío. No crean tablas: el esquema sale solo de las migraciones del servicio dueño. Nunca se cargan volcados ni se copian tablas o datos de otras BD.
- Cambios posteriores: migraciones del servicio, compatibles con la versión anterior, nunca un script nuevo en `<proyecto>-db/db/` (`14-stack-despliegue.md`). Los agentes nunca aplican SQL ni migraciones en una BD de servidor.
- Los datos de negocio entran por los importadores CSV de la aplicación (regla `.cursor/rules/backend/csv-import-utf8.mdc`). Los catálogos fijos (roles, permisos, opciones de menú) y el primer `admin_global` los cargan seeders de `service-auth` en el despliegue. <!-- tech:laravel -->
- [RELLENAR: BD antiguas o legadas que no se usan, si las hay]

## Esquema

Cada servicio es dueño de su BD y de sus migraciones. Las normas de esquema y el modelo de dominio (tablas, relaciones y reglas) están en `.cursor/rules/backend/laravel/datos.mdc`, que se adjunta al tocar `database/` o `app/Models/`. Las tablas de `<proyecto>-auth` y su uso están en `.cursor/rules/backend/laravel/auth-permisos.mdc`. Lipton lee ambas al planificar cualquier cambio de datos. <!-- tech:laravel -->

En local, un backend del disco usa la BD de PRE por el túnel SSH de `local-dev/` (`--backend=<id>` sin `--db`): es la misma que usan los servicios desplegados en PRE, así que desde un equipo nunca se migra ni se siembra (bloqueo `DB_COMPARTIDA` en la regla `datos.mdc` de la tecnología). Para probar una migración se usa el fixture `postgres-dev` (`--db`) u otra BD desechable.

PRE y PRO tienen datos operativos: refrescos, copias entre entornos o instancias nuevas los decide el usuario; Lipton y Buck preparan el procedimiento.

## Datos personales o de pago

- Personales: usuarios (nombre, apellidos, email del IdP y su empresa), historial de accesos (email, IP, fecha y resultado) y [RELLENAR: datos personales del dominio]. <!-- tech:laravel -->
- De pago: [RELLENAR, o «ninguno»].
- Secretos de terceros guardados en BD, si los hay, y cómo se cifran: [RELLENAR, o «ninguno»].
- [RELLENAR: qué no exponen las páginas públicas, si las hay]
- Retención del historial de accesos: [RELLENAR] meses. Un borrado programado diario (`model:prune`) elimina los registros más antiguos. **Requisito:** el planificador de Laravel debe estar activo donde corre `service-auth` (`10-entorno.md`). <!-- tech:laravel -->

## Copias de seguridad

- Frecuencia, retención y destino: [RELLENAR]
- Responsables: [RELLENAR]
- Antes de migrar en PRO: copia de seguridad, mencionada en el PR.
- Ningún agente hace, programa, borra ni restaura copias sin que el usuario lo pida.
