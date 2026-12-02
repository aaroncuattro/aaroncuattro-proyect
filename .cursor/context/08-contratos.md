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
| `/service-auth/…` | `/api/…` de `<proyecto>-service-auth` | Sesión SAML, usuario, menú y administración de identidad |
| `/service-[RELLENAR]/…` | `/api/…` de `<proyecto>-service-[RELLENAR]` | [RELLENAR] |
<!-- /stack:prefijos -->

Rutas públicas exactas fuera de la norma (p. ej. una API de máquinas): [RELLENAR, o «ninguna»]. Solo con aprobación (Nixon + Wild Bill) y alta en el mapa del gateway.

Ejemplo: `/service-auth/auth/me` → `GET /api/auth/me`. Ninguna ruta del front empieza por `service-` ni `api`.

## Contratos vigentes

<!-- tech:laravel -->
`<proyecto>-service-auth` (prefijo del front `/service-auth`, que el proxy reescribe a `/api`; flujo completo en `.cursor/rules/backend/laravel/auth-permisos.mdc`). Contrato de la compañía:

| Método | Ruta | Auth | Respuesta |
|---|---|---|---|
| GET | `/api/saml/login?return=<url>` | pública | Valida `return` contra `FRONTEND_URLS`, resuelve el tenant de `SAML_TENANT_KEY` y redirige a `/api/saml/{uuid}/login` |
| GET | `/api/saml/{uuid}/login` | pública | Del paquete: envía la petición SAML al IdP con `return` como `RelayState` |
| POST | `/api/saml/{uuid}/acs` | aserción SAML | Valida la aserción y el `RelayState`, comprueba que el usuario está dado de alta y activo, registra el acceso y redirige a `return?code=<código de un solo uso>`; si no, a `return?error=acceso_denegado` |
| GET | `/api/saml/{uuid}/metadata` | pública | XML de metadatos del SP del tenant |
| POST | `/api/auth/canje` | código | Body `{ code }`. Consume el código, deja la cookie de Passport y responde `{ data: { user, roles, permisos, menu } }` |
| GET | `/api/auth/me` | cookie | `{ data: { user, roles, permisos, menu } }` |
| POST | `/api/auth/logout` | cookie | `{ message }`; revoca el token, borra la cookie y registra el cierre |
| GET | `/api/menu/lateral` | cookie | `{ data: <árbol de opciones accesibles para el usuario> }` |
| GET, POST, PUT, DELETE | `/api/admin/opciones-menu[/{id}]` | cookie, `admin_global` | CRUD de opciones de menú (`laravel/menu.mdc`) |
| GET | `/api/admin/usuarios/{id}/accesos-menu` | cookie, `admin_global` | `{ data: [{ identificador_permiso, puede_acceder }] }` |
| PUT | `/api/admin/usuarios/{id}/accesos-menu` | cookie, `admin_global` | Body `{ accesos: [{ identificador_permiso, puede_acceder }] }`; sustituye los accesos al menú del usuario |
| POST | `/api/admin/accesos-menu/asignar` | cookie, `admin_global` | Body `{ identificador_permiso, user_ids }`; da acceso a una opción a varios usuarios (alta de panel con rol `usuario`, «Paso 0») |

`{uuid}` es el del tenant de `saml2_tenants`. Las rutas `logout` y `sls` del paquete solo se usan si el IdP ofrece cierre de sesión único; si no, el cierre es `POST /api/auth/logout`. El menú completo (opciones y accesos) solo se administra en `service-auth`. Todas las rutas protegidas de todos los servicios se autentican con la cookie de Passport.

[RELLENAR: rutas propias del proyecto en `service-auth` (gestión de usuarios, importadores…)]
<!-- /tech -->

<!-- tech:login-propio -->
`<proyecto>-service-auth` con login propio (prefijo del front `/service-auth`; flujo en `.cursor/rules/backend/login-propio/auth-permisos.mdc`): `POST /api/login`, `POST /api/logout`, `GET /api/me`, [RELLENAR: empresa activa, registro, administración de usuarios…]. Sobre `{ code, mensaje, data }`.
<!-- /tech -->

`<proyecto>-service-[RELLENAR]` (prefijo del front `/service-[RELLENAR]`; detalle en `routes/api.php`):

| Prefijo | Recursos |
|---|---|
| [RELLENAR] | [RELLENAR] |

Formato común, parámetros de listado y errores: ver `06-backend.md`.

## Compatibilidad

- Sin versionado de API: todo cambio en una ruta existente es retrocompatible hasta que todos sus consumidores se hayan adaptado.
- El front se construye sobre estos contratos. Si una pantalla necesita otro, se cambia primero el backend siguiendo el orden de arriba; se despliega primero el backend (compatible) y después el front.
- Salud: `GET /api/health` en cada servicio (`06-backend.md`); solo la usa Docker dentro del contenedor y no se publica.
- Si una pantalla necesita datos de dos servicios, el front hace dos llamadas; ningún servicio llama a otro por HTTP.
