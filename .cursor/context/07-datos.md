# Datos

Normas de esquema, BD compartida de desarrollo y modelo de dominio: la regla `datos.mdc` de la tecnología de cada backend (`.cursor/rules/backend/<tech>/`). Despliegue de la BD: `14-stack-despliegue.md` («Base de datos»).

Con login propio, normas comunes en `.cursor/rules/backend/login-propio/datos.mdc` (`db/schema.sql` por servicio y `postgres_fdw`). <!-- tech:login-propio -->

## Instancia y bases de datos

Una instancia PostgreSQL 16 por entorno (PRE y PRO), la del propio Linux, sin copia de datos entre ellas. El repo `aaroncuattro-db` guarda el SQL de primer arranque y el fixture de CI; no es un contenedor. UTF-8, zona `Europe/Madrid`, autenticación scram. Escucha solo en `127.0.0.1:5432`, nunca en la LAN. En el servidor, `DB_HOST=127.0.0.1` y `DB_PORT=5432`.

Una base de datos y un usuario por servicio:

| BD | Dueño (migraciones) | Usuario | Contenido | Quién más la usa |
|---|---|---|---|---|
| `aaroncuattro-auth` | `aaroncuattro-service-auth` (Laravel) | `aaroncuattro_auth` | Empresas (cada cliente), usuarios con contraseña argon2id, tokens de Passport (`oauth_*`), roles (`superuser`, `admin`, `user`), permisos, `rol_permiso`, `opciones_menu`, `usuario_opcion_acceso` e historial de accesos | Cada microservicio FastAPI, solo lectura, para validar el token, el rol y la empresa | <!-- tech:laravel -->
| `aaroncuattro-auth` | `aaroncuattro-service-auth` | `aaroncuattro_auth` | La fila de Laravel de arriba es la que vale. Esta fila de plantilla no describe otra base | Cada microservicio FastAPI, solo lectura del token, el rol y la empresa | <!-- tech:login-propio -->
| `aaroncuattro-microservice-generador-de-presupuestos` | `aaroncuattro-microservice-generador-de-presupuestos` | `aaroncuattro_microservice_generador_de_presupuestos` | Presupuestos y sus líneas. Esquema en `db/schema.sql` | Lee `aaroncuattro-auth` en solo lectura (token, rol, empresa). No escribe en ella |

## Nombres y creación

- Toda BD se llama `aaroncuattro-<servicio>` y su usuario `aaroncuattro_<servicio>`, con el nombre corto del servicio dueño. Un servicio nuevo tiene su propia BD y su usuario con ese patrón. Si el nombre lleva guiones, en SQL va siempre entre comillas dobles (`"aaroncuattro-auth"`).
- Cada servicio se conecta a su BD con su usuario y nunca escribe en la de otro; las lecturas cruzadas usan un usuario de solo lectura con `GRANT SELECT` sobre lo que necesitan.
- Instancia nueva: los scripts de primer arranque de `aaroncuattro-db/db/` (roles, bases, `REVOKE` de `PUBLIC`, permisos de solo lectura) los ejecuta PostgreSQL una sola vez con el volumen vacío. No crean tablas: el esquema sale solo de las migraciones del servicio dueño. Nunca se cargan volcados ni se copian tablas o datos de otras BD.
- Cambios posteriores: migraciones del servicio, compatibles con la versión anterior, nunca un script nuevo en `aaroncuattro-db/db/` (`14-stack-despliegue.md`). Los agentes nunca aplican SQL ni migraciones en una BD de servidor.
- Los datos de negocio entran por los importadores CSV de la aplicación (regla `.cursor/rules/backend/csv-import-utf8.mdc`). Los catálogos fijos (roles, permisos, opciones de menú) y el primer `superuser` los cargan seeders de `service-auth` en el despliegue. <!-- tech:laravel -->
- No hay bases antiguas ni legadas.

## Esquema

Cada servicio es dueño de su BD y de sus migraciones. Las normas de esquema y el modelo de dominio (tablas, relaciones y reglas) están en `.cursor/rules/backend/laravel/datos.mdc`, que se adjunta al tocar `database/` o `app/Models/`. Las tablas de `aaroncuattro-auth` y su uso están en `.cursor/rules/backend/laravel/auth-permisos.mdc`. Lipton lee ambas al planificar cualquier cambio de datos. <!-- tech:laravel -->

En local, un backend del disco usa la BD de PRE por el túnel SSH de `local-dev/` (`--backend=<id>` sin `--db`): es la misma que usan los servicios desplegados en PRE, así que desde un equipo nunca se migra ni se siembra (bloqueo `DB_COMPARTIDA` en la regla `datos.mdc` de la tecnología). Para probar una migración se usa el fixture `postgres-dev` (`--db`) u otra BD desechable.

PRE y PRO tienen datos operativos: refrescos, copias entre entornos o instancias nuevas los decide el usuario; Lipton y Buck preparan el procedimiento.

## Datos personales o de pago

- Personales: usuarios (nombre, apellidos, email y su empresa), historial de accesos (email, IP, fecha y resultado) y, en un presupuesto, el nombre y el email del cliente. <!-- tech:laravel -->
- De pago: el producto puede guardar forma de pago, IBAN y datos de facturación de la empresa o del presupuesto. No se guarda el PAN ni el CVV. Esos campos son sensibles: los ven el `superuser` y el `admin` de esa empresa.
- Secretos de terceros: puede haber claves de API de una integración del cliente. Se guardan cifradas en reposo (en Laravel con `APP_KEY`; en FastAPI con `SECRETOS_CIFRADO_CLAVE`), nunca en claro, nunca en logs y nunca en el front.
- La landing pública solo muestra la marca y el contacto de aaroncuattro (correo y teléfono). No muestra usuarios, empresas de clientes, presupuestos, IBAN ni secretos.
- Retención del historial de accesos: 6 meses. Un borrado programado diario (`model:prune`) elimina los registros más antiguos. **Requisito:** el planificador de Laravel debe estar activo donde corre `service-auth` (`10-entorno.md`). <!-- tech:laravel -->

## Copias de seguridad

- Frecuencia, retención y destino: HestiaCP copia el servidor cada noche y conserva las 7 últimas. El destino es el Google Drive de Aarón.
- Responsables: Aarón. Ningún agente lanza, borra ni restaura esas copias.
- Antes de migrar en PRO: copia de seguridad, mencionada en el PR.
- Ningún agente hace, programa, borra ni restaura copias sin que el usuario lo pida.
