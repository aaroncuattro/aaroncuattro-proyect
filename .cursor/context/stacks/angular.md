# Tecnología: Angular (front)

Lo específico de un repo de front Angular. Lo leen los agentes y lo usa `node stack-config/configurar.mjs` para rellenar la guía `frontend/config-repos-front/AGENTS.<repo>.md` (cada sección `##` rellena el hueco del mismo nombre de la plantilla). Reglas de la tecnología: `.cursor/rules/frontend/angular/`. Tipo en la biblioteca de CI/CD: «Frontend Angular».

## Stack

Angular [RELLENAR versión] standalone y zoneless, Signals, Signal Forms, Tailwind CSS 4 con `.<prefijo>-*`, `@ngx-translate`, Vitest + Angular Testing Library, Playwright. Gestor de paquetes: [RELLENAR: npm | pnpm | yarn | bun] (el del asistente), con el lock versionado.

## Estructura

Estructura de `src/app`:

| Carpeta | Contenido |
|---------|-----------|
| `components/` | Componentes compartidos (`<prefijo>-modal`, `<prefijo>-alert-dialog`, `<prefijo>-datepicker`, `spinner`, `grid-header-filter`…) |
| `directives/` | Directivas compartidas (`<prefijo>AutofocusFirst`…) |
| `guards/` | Guards de ruta (`auth-guard`, guards de permiso por módulo, superusuario…) |
| `modules/` | Funcionalidad por dominio |
| `pages/` | Páginas de shell y públicas (`login`, `main`, [RELLENAR: páginas públicas]) |
| `resources/` | Endpoints generales, menú, modelos y utilidades compartidas (`read-api-error-message`, `busqueda-texto`) |
| `services/` | Servicios HTTP y de dominio, planos, **no** dentro de cada módulo (por ejemplo el loader i18n en `translateloader.service.ts`) |
| `utils/` | Funciones puras compartidas (`signal-bindings.util.ts`) |

En cada módulo: `resources/<modulo>.endpoints.ts` con la constante `RUTAS` y `<modulo>.routes.ts` exportado en camelCase (`<modulo>Routes`). Agregador: `modules/modules.routes.ts` → `modulesRoutes`.

Rutas en 3 niveles: `app.routes.ts` (rutas públicas y `{ path: 'main', component: MainComponent, canActivate: [LoginGuard], children: [ … ] }`), `modules/modules.routes.ts` (spread de todas las rutas de módulo) y `<modulo>.routes.ts` con path prefijado (`<modulo>/<slug>`), de modo que las URLs quedan `/main/<modulo>/…` sin `loadChildren`. `LoginGuard` es un reexport de `authGuard` en `pages/login/login.guard.ts`; los guards de permiso van detrás.

i18n: `src/assets/i18n/<idioma>.json` (COMMON, TOOLBAR, LOGIN, PAGINATOR), `modulesDictionary.json` (lista de carpetas de módulo) y `<modulo>/<idioma>.json`. `CustomTranslateLoaderService` los fusiona; un 404 en un módulo no tumba el idioma. Módulo nuevo: carpeta en `assets/i18n/<modulo>/` **y** su nombre en `modulesDictionary.json`.

## Normas

- Endpoints: `RUTAS` general en `src/app/resources/endpoints.ts` y por módulo en `src/app/modules/<modulo>/resources/<modulo>.endpoints.ts`; se mantiene el nombre `RUTAS`; prohibido concentrar los endpoints de un módulo en el archivo general.
- `app.config.ts`: `provideBrowserGlobalErrorListeners()`, `provideZonelessChangeDetection()`, `provideRouter(routes)`, `provideHttpClient(withFetch(), withInterceptors([credentialsInterceptor, errorInterceptor]))` y la configuración de ngx-translate. Sin `provideAnimations()` salvo que un componente lo requiera.
- Estado con signals (`signal`, `computed`, `input`, `output`, `model`, `viewChild`); `effect()` solo excepcional y comentado; sin `ChangeDetectorRef`.
- Formularios con **Signal Forms** (`@angular/forms/signals`): modelo en `signal()`, `form(modelo, esquema)` y `[formField]`; controles propios con `FormValueControl`. Mientras la API sea experimental, versión menor de Angular fijada en `package.json`.
- Alta en `app-<prefijo>-modal`, Guardar cierra el formulario y fechas con `app-<prefijo>-datepicker`.
- Autenticación SAML: login a través de `service-auth` con canje de un código de un solo uso en `/auth/callback`; sesión en cookie `HttpOnly` de Passport. Menú servido por `service-auth`, con rutas que coinciden con `opciones_menu.ruta`. <!-- tech:laravel -->
- Autenticación con login propio: formulario de usuario y contraseña, CSRF con `withXsrfConfiguration`, sesión en cookie `HttpOnly`; menú fijo por rol en `resources/menuClass.ts`. <!-- tech:login-propio -->
- El front no lee ni guarda tokens; `credentialsInterceptor` envía `withCredentials: true` y `errorInterceptor` lleva a `/login` ante un 401. `AuthService.logout()` centraliza el cierre de sesión.
- Variables de entorno: `src/environments/environment.ts` (producción, por defecto) y `environment.development.ts` (`production`, `endpoint` vacío, `timeout`, [RELLENAR: variables propias]). Sin secretos.
- JSDoc en **español** en archivos nuevos de recursos, rutas agregadas y servicios transversales.

## Nunca

- Rutas de módulo sueltas en `app.routes.ts`.
- Endpoints de módulo en `src/app/resources/endpoints.ts`.
- Un módulo con textos en i18n sin registrarlo en `modulesDictionary.json`.
- `ngModel`, Reactive Forms, Angular Material, Bootstrap u otro kit de componentes.
- Tokens (Sonar u otros) dentro de scripts de `package.json`.

## Despliegue y local

- Proxy de desarrollo: `ng serve` (HTTPS) usa `proxy.conf.js`, que lee `DEV_PROXY` y está definido en `angular.json` (contenido en `.cursor/rules/frontend/angular/http-endpoints.mdc`). Este repo no tiene `start:local`.
- Biblioteca de CI/CD: tipo «Frontend Angular», `npm run build` → `dist/`, servido por el nginx del scaffold.

## Validación

- Tests según `test.command` de `deploy/deployment.yml` (`npx ng test --watch=false`, Vitest, sin `--browsers`; Karma si el repo lo usa); también `ng build` (producción, por defecto) y `ng build --configuration development`.

## Contexto del proyecto

Detalle de la tecnología para los agentes que trabajan en el proyecto (no se usa al generar guías).

### Stack y autenticación

| Capa | Tecnología |
|---|---|
| Base | Angular [RELLENAR versión]: componentes standalone, Signals, zoneless (`provideZonelessChangeDetection`), `provideHttpClient(withFetch())`, sin SSR. TypeScript estricto |
| Formularios | Signal Forms (`@angular/forms/signals`: `form()`, esquema de validación, `[formField]`). Sin `ngModel` ni Reactive Forms (regla `frontend/angular/formularios-modales.mdc`). Mientras la API sea experimental, versión menor fijada |
| i18n | `@ngx-translate` con `CustomTranslateLoaderService`, JSON por módulo. Idiomas: [RELLENAR] |
| Tests | Vitest + Angular Testing Library |

### Estructura e índice de reglas

Angular (la de React y Vue está en su regla `componentes-estado.mdc`):

```
src/app/
├── components/   compartidos: <prefijo>-modal, <prefijo>-alert-dialog, <prefijo>-datepicker, spinner, grid-header-filter…
├── directives/   <prefijo>AutofocusFirst…
├── guards/       authGuard (reexportado como LoginGuard) y guards de permiso
├── modules/      [RELLENAR: módulos del producto]
├── pages/        login (SAML), auth-callback (canje del código), main (shell)[RELLENAR: páginas públicas, si las hay]
├── resources/    endpoints.ts general, menuClass, read-api-error-message, busqueda-texto, prevent-backspace-navigation, modelos compartidos
├── services/     servicios planos (no dentro de cada módulo): auth, toast, alert-dialog, shell-back-nav, language, translateloader…
└── utils/        funciones puras compartidas (signal-bindings…)
```

### Estructura e índice de reglas

| Angular (`angular/`) | Regla |
|---|---|
| Standalone, signals, `effect()` excepcional, búsqueda de texto, pantalla con lógica anexa | `angular/componentes-estado.mdc` |
| Signal Forms y controles propios | `angular/formularios-modales.mdc` |
| Rutas en 3 niveles, guards, rutas del menú | `angular/rutas-guards.mdc` |
| `RUTAS`, prefijos, `proxy.conf.js`, sesión, interceptores | `angular/http-endpoints.mdc` |
| Traducciones con ngx-translate | `angular/i18n.mdc` |
