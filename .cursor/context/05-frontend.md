# Frontend

## Repo y zona

Repos de front: `frontend/aaroncuattro-app-web-client` (Angular) y `frontend/aaroncuattro-app-movil-client` (Ionic sobre Angular). Los edita Brigada Skip. La tabla de `01-stack.md` se completa al ejecutar `node stack-config/configurar.mjs`. La guía de cada repo, `frontend/config-repos-front/AGENTS.<repo>.md`, contiene la forma de trabajar obligatoria (estructura, endpoints, rutas en 3 niveles, i18n y cosas que nunca).

Las normas de código del front son reglas de Cursor en `.cursor/rules/frontend/`: comunes en la raíz (`ui-base.mdc`, `shell.mdc`, `dominio.mdc`; sus valores en `aspecto/`) y por tecnología en `angular/`, `react/` y `vue/`. Se adjuntan solas cuando el archivo que se edita coincide con su patrón; `node stack-config/configurar.mjs` deja solo las de las tecnologías del proyecto y las limita a sus repos. Si planificas sin tener esos archivos abiertos, lee la regla que corresponda. Si un cambio altera una norma, propón el cambio de la regla al Capitán en el mismo trabajo; se aplica con aprobación del usuario (`workspace.mdc`).

## Estructura de interfaz

La de cada tecnología está en `stacks/<tecnología>.md` («Estructura» y «Contexto del proyecto»).

## Dónde está cada norma

Comunes a todos los fronts (`.cursor/rules/frontend/`):

| Tema | Regla | Se adjunta al tocar |
|---|---|---|
| Sistema visual: tokens y clases, iconos, botones, píldoras, pestañas, prohibiciones | `ui-base.mdc` | `*.html`, `*.css`, `*.scss`, `*.vue`, `*.tsx` |
| Layout sin scroll de documento, shell, menú lateral, login, página pública, logo | `shell.mdc` | `pages/main`, `pages/login`, `App.*`, `app.component.*`, hojas globales, `index.html` |
| Alta y edición, Guardar cierra, fechas, foco y teclado, fichas de página, modales, avisos y toasts | `formularios-modales.mdc` | `modal-*/`, `ficha-*/`, componentes de modal, datepicker y avisos |
| Paneles CRUD, AutoFilter, doble clic, paginación, verificación de borrado | `listados-crud.mdc` | `view-*/`, `grid-header-filter` |
| Valores (tokens, medidas y aspecto de cada clase) de las tres normas anteriores | `aspecto/ui-base.mdc`, `aspecto/formularios-modales.mdc`, `aspecto/listados-crud.mdc` | Hojas de estilo (`*.css`, `*.scss`; `src/tailwind.css`) y `*.vue` de esas carpetas |
| Voz, tratamiento y textos fijos | `textos-voz.mdc` | Traducciones, `index.html` |
| Fichas y componentes del dominio del producto | `dominio.mdc` | `modules/administracion/`, `modules/presupuestos/`, `pages/landing/` |

Por tecnología: la carpeta `.cursor/rules/frontend/<tecnología>/` (componentes y estado, formularios, listados, rutas y guards, HTTP, i18n); índice por tema en `stacks/<tecnología>.md` («Contexto del proyecto»).

Para que las reglas se apliquen, se respetan los nombres: listados en `view-x/`, modales en `modal-x/`, fichas en `ficha-x/`.

## Paso 0: preguntas antes de crear un panel CRUD

No se escribe código hasta que el usuario confirme (el Capitán pregunta):
1. Visibilidad por empresa: ¿el listado se limita a la empresa del usuario (o a la empresa activa)? (regla `auth-permisos.mdc` de la tecnología del backend).
2. Sección del menú (Principal, Administración u otra).
3. Roles con acceso: `superuser` (transversal, solo Aarón), `admin` (su empresa, por permiso de menú), `user` (su empresa, requiere `usuario_opcion_acceso.puede_acceder = true`). Si incluye `user`: ¿todos los de ese rol en la empresa o una lista de IDs o emails? <!-- tech:laravel -->
3. Roles con acceso, de los definidos en `.cursor/rules/backend/login-propio/auth-permisos.mdc` (p. ej. `superuser`, `admin`, `user`); y, si el proyecto lo usa, accesos por usuario o grupo. <!-- tech:login-propio -->
4. ¿Quién puede eliminar? Los datos de un módulo los borra solo `superuser`. Las cuentas `user` de una empresa las borra también el `admin` de esa empresa. Un `admin` no gestiona a otros `admin`.
5. Padre en el menú (opcional).
6. Título en el sidebar, si difiere del `<h1>`.
7. ¿Existen tabla y API? Si sí, nombre de tabla y endpoint; si no, hay que crearlos (migración, modelo, controlador).
8. Descripción del módulo (texto gris bajo el título).
9. Columnas del grid (lista explícita o «las de la tabla X»).
10. Campo activo/inactivo (`activa`, `activo`, `estado` o `deleted_at`) para el toggle «Incluir inactivos».
11. Usuarios y presupuestos se filtran por la empresa del token. El borrado de un presupuesto es solo de `superuser`. El `admin` borra cuentas `user` de su empresa y no gestiona a otros `admin`.

Quién puede eliminar datos de un módulo no se pregunta: solo `superuser`. En el módulo de usuarios, el `admin` gestiona y borra solo las cuentas `user` de su empresa. No gestiona a otros `admin`. <!-- tech:laravel -->

Cada panel nuevo deja lista su opción de menú (`.cursor/rules/backend/laravel/menu.mdc`) y su ruta `/main/<modulo>/<slug>` en `<modulo>.routes.ts`, coincidente con `opciones_menu.ruta`. <!-- tech:laravel -->
Cada panel nuevo añade su entrada al menú fijo por rol (`.cursor/rules/backend/login-propio/menu.mdc`) y su ruta `/main/<modulo>/<slug>`. <!-- tech:login-propio -->
