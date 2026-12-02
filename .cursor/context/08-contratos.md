# Contratos

## Orden de cambio

1. Toye cambia el backend de forma retrocompatible (añadir antes que modificar o borrar).
2. Skip adapta el `RUTAS` del módulo y el servicio afectado del front.
3. Cuando ningún consumidor usa lo antiguo, se retira en el backend.

La fuente de verdad es `routes/api.php` del servicio. Romper un contrato exige aviso al Capitán y aprobación del usuario. Cambiar URLs públicas bajo `/main` del front también exige aviso explícito.

## Prefijos

En local los reescribe el proxy de desarrollo del front con `DEV_PROXY` (`proxy.conf.js` en Angular, `vite.config.ts` en React y Vue; `local-dev/README.md`); en servidor, el gateway del stack (`14-stack-despliegue.md`). El prefijo es el nombre del componente del backend:

<!-- stack:prefijos -->
| Prefijo del front | Destino | Uso |
|---|---|---|
| `/service-auth/…` | `/api/…` de `aaroncuattro-service-auth` | Login con contraseña, usuario, menú y gestión de usuarios |
| `/microservice-generador-de-presupuestos/…` | `/api/…` de `aaroncuattro-microservice-generador-de-presupuestos` | Presupuestos de la empresa del token |
<!-- /stack:prefijos -->

Rutas públicas exactas fuera de la norma: ninguna. No hay API de máquinas.

Ejemplo: `/service-auth/auth/me` → `GET /api/auth/me`. Ninguna ruta del front empieza por `service-` ni `api`.

## Contratos vigentes

<!-- tech:laravel -->
`aaroncuattro-service-auth` (Laravel; prefijo del front `/service-auth`, que el proxy reescribe a `/api`; flujo en `.cursor/rules/backend/laravel/auth-permisos.mdc`). Sin SAML: usuario, contraseña hasheada y token de Passport en cookie.

| Método | Ruta | Auth | Respuesta |
|---|---|---|---|
| POST | `/api/auth/login` | pública | Body `{ username, password }`. Si el usuario está activo y la contraseña coincide con el hash, Passport deja el token en la cookie y responde `{ data: { user, roles, permisos, menu } }`. Si no, el mismo error, sin revelar el motivo |
| GET | `/api/auth/me` | cookie | `{ data: { user, roles, permisos, menu } }` |
| POST | `/api/auth/logout` | cookie | `{ message }`; revoca el token, borra la cookie y registra el cierre |
| GET | `/api/menu/lateral` | cookie | `{ data: <árbol de opciones accesibles para el usuario> }` |
| GET, POST, PUT, DELETE | `/api/admin/opciones-menu[/{id}]` | cookie, `superuser` | CRUD de opciones de menú (`laravel/menu.mdc`) |
| GET | `/api/admin/usuarios/{id}/accesos-menu` | cookie, `superuser` | `{ data: [{ identificador_permiso, puede_acceder }] }` |
| PUT | `/api/admin/usuarios/{id}/accesos-menu` | cookie, `superuser` | Body `{ accesos: [{ identificador_permiso, puede_acceder }] }`; sustituye los accesos al menú del usuario |
| POST | `/api/admin/accesos-menu/asignar` | cookie, `superuser` | Body `{ identificador_permiso, user_ids }`; da acceso a una opción a varios usuarios (alta de panel con rol `usuario`, «Paso 0») |

El menú completo (opciones y accesos) solo se administra en `service-auth`. Las rutas protegidas se autentican con la cookie del token de Passport. Cada microservicio FastAPI usa el mismo token y no publica login.

Gestión de usuarios, bajo `/api/auth`. Sobre `{ data }` o `{ message }`. El `admin` solo alcanza filas con rol `user` de su empresa; el servidor rechaza el resto. El `superuser` alcanza `admin` y `user` de todas las empresas. Nadie crea otro `superuser` por aquí.

| Método | Ruta | Auth | Respuesta |
|---|---|---|---|
| GET | `/api/auth/usuarios` | cookie | `{ data: [usuarios visibles] }` |
| POST | `/api/auth/usuarios` | cookie | Body `{ nombre, apellidos, email, empresa_id, rol }`. El `admin` no envía empresa ni otro rol que `user`. El servidor genera la contraseña, la envía por correo y deja el cambio obligatorio. `{ data: usuario }` sin la contraseña |
| GET | `/api/auth/usuarios/{id}` | cookie | `{ data: usuario }` |
| PUT | `/api/auth/usuarios/{id}` | cookie | Body `{ nombre, apellidos, email, activo }`. `{ data: usuario }` |
| POST | `/api/auth/usuarios/{id}/activar` | cookie | `{ message }` |
| POST | `/api/auth/usuarios/{id}/desactivar` | cookie | `{ message }` |
| DELETE | `/api/auth/usuarios/{id}` | cookie | `{ message }`. Borra la cuenta, no los datos de negocio |
| POST | `/api/auth/usuarios/{id}/forzar-cambio` | cookie | Deja `forzar_cambio_contrasena`. `{ message }` |
| PUT | `/api/auth/usuarios/{id}/caducidad` | cookie | Body `{ dias: null \| 90 \| 180 \| 365 }`. `{ data: usuario }` |
| POST | `/api/auth/cambiar-contrasena` | cookie | Body `{ actual, nueva }`. La usa quien entra por primera vez y quien renueva. Revoca los tokens de ese usuario |
| GET | `/api/auth/accesos` | cookie | Historial de 6 meses visible para quien gestiona esas cuentas |

No hay importadores.
<!-- /tech -->

<!-- tech:login-propio -->
Los microservicios FastAPI no exponen login. Responden con el sobre `{ code, mensaje, data }` y aceptan la misma cookie de Passport. El detalle de cada uno se añade al nacer el servicio.
<!-- /tech -->

`aaroncuattro-microservice-generador-de-presupuestos` (prefijo del front `/microservice-generador-de-presupuestos`; sobre `{ code, mensaje, data }`). La empresa sale del token. Los totales los calcula el servidor a partir de las líneas y no se aceptan en el body.

Un presupuesto tiene `titulo`, `cliente_nombre`, `cliente_email`, `fecha`, `validez_dias`, `notas` y `estado` (`borrador`, `emitido`, `aceptado`, `rechazado`, `caducado`). Cada línea tiene `orden`, `descripcion`, `cantidad`, `precio_unitario`, `descuento_pct` e `impuesto_pct`. El `numero` lo asigna el servidor al emitir.

| Método | Ruta | Quién | Efecto |
|---|---|---|---|
| GET | `/api/presupuestos` | su empresa, o todas si es `superuser` | Listado. Query `page`, `per_page`, `q`, `estado` |
| GET | `/api/presupuestos/{id}` | la empresa del presupuesto | Detalle con líneas y totales |
| POST | `/api/presupuestos` | `admin` o `user` de su empresa | Crea un `borrador` con sus líneas |
| PUT | `/api/presupuestos/{id}` | `admin` o `user`, solo si sigue en `borrador` | Sustituye cabecera y líneas |
| POST | `/api/presupuestos/{id}/emitir` | `admin` o `user` de esa empresa | Pasa a `emitido`, asigna `numero` y congela los totales |
| DELETE | `/api/presupuestos/{id}` | solo `superuser` | Borra el presupuesto y sus líneas |

Aceptar, rechazar o caducar un emitido queda para cuando el módulo se construya; hasta entonces el servidor rechaza cualquier estado distinto de `borrador` y `emitido`.

Formato común, parámetros de listado y errores: ver `06-backend.md`.

## Compatibilidad

- Sin versionado de API: todo cambio en una ruta existente es retrocompatible hasta que todos sus consumidores se hayan adaptado.
- El front se construye sobre estos contratos. Si una pantalla necesita otro, se cambia primero el backend siguiendo el orden de arriba; se despliega primero el backend (compatible) y después el front.
- Salud: `GET /api/health` en cada servicio (`06-backend.md`). No se publica. En este servidor la comprueba el modo nativo, no un contenedor.
- Si una pantalla necesita datos de dos servicios, el front hace dos llamadas; ningún servicio llama a otro por HTTP.
