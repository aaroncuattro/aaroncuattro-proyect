# AGENTS.aaroncuattro-app-movil-client.md — repo frontend `aaroncuattro-app-movil-client` (Angular)

Repo del proyecto **aaroncuattro**, tecnología **Angular**. Lee el contexto pertinente en `../../.cursor/context/` (lo específico de la tecnología en `../../.cursor/context/stacks/angular.md`), las reglas comunes en `../AGENTS.front.md` y este archivo antes de editar. Si un dato necesario falta o está en `RELLENAR`, pregunta al Capitán; no supongas arquitectura, rutas, diseño, idiomas ni comandos.

## Identificación y estructura

- Repo: `aaroncuattro-app-movil-client` (`git@github.com:aaroncuattro/aaroncuattro-app-movil-client.git`) | Propósito: app Ionic sobre Angular para los mismos clientes | Edición: Brigada Skip
- Stack: Angular 21 standalone y zoneless, Signals, Signal Forms, Tailwind CSS 4 con `.aaroncuattro-*`, `@ngx-translate`, Vitest + Angular Testing Library, Playwright. Gestor de paquetes: npm (el del asistente), con el lock versionado. Norma en `../../.cursor/context/01-stack.md` y `05-frontend.md`.

Estructura de `src/app`:

| Carpeta | Contenido |
|---------|-----------|
| `components/` | Componentes compartidos (`aaroncuattro-modal`, `aaroncuattro-alert-dialog`, `aaroncuattro-datepicker`, `spinner`, `grid-header-filter`…) |
| `directives/` | Directivas compartidas (`aaroncuattroAutofocusFirst`…) |
| `guards/` | Guards de ruta (`auth-guard`, guards de permiso por módulo, superusuario…) |
| `modules/` | Funcionalidad por dominio |
| `pages/` | `login` y `main`. La landing pública vive en la web, no en esta app |
| `resources/` | Endpoints generales, menú, modelos y utilidades compartidas (`read-api-error-message`, `busqueda-texto`) |
| `services/` | Servicios HTTP y de dominio, planos, **no** dentro de cada módulo (por ejemplo el loader i18n en `translateloader.service.ts`) |
| `utils/` | Funciones puras compartidas (`signal-bindings.util.ts`) |

En cada módulo: `resources/<modulo>.endpoints.ts` con la constante `RUTAS` y `<modulo>.routes.ts` exportado en camelCase (`<modulo>Routes`). Agregador: `modules/modules.routes.ts` → `modulesRoutes`.

Rutas en 3 niveles: `app.routes.ts` (rutas públicas y `{ path: 'main', component: MainComponent, canActivate: [LoginGuard], children: [ … ] }`), `modules/modules.routes.ts` (spread de todas las rutas de módulo) y `<modulo>.routes.ts` con path prefijado (`<modulo>/<slug>`), de modo que las URLs quedan `/main/<modulo>/…` sin `loadChildren`. `LoginGuard` es un reexport de `authGuard` en `pages/login/login.guard.ts`; los guards de permiso van detrás.

i18n: `src/assets/i18n/<idioma>.json` (COMMON, TOOLBAR, LOGIN, PAGINATOR), `modulesDictionary.json` (lista de carpetas de módulo) y `<modulo>/<idioma>.json`. `CustomTranslateLoaderService` los fusiona; un 404 en un módulo no tumba el idioma. Módulo nuevo: carpeta en `assets/i18n/<modulo>/` **y** su nombre en `modulesDictionary.json`.

Módulos del producto: `administracion` (usuarios) y `presupuestos`. El repo es Ionic; el asistente lo tiene como Angular.

## Normas

Reglas comunes de front (`../../.cursor/rules/frontend/*.mdc`: sistema visual, shell, formularios, listados, voz, dominio) y de la tecnología (`../../.cursor/rules/frontend/angular/`), que Cursor adjunta solas a este repo; índice en `../../.cursor/context/05-frontend.md`. Identidad: `../../.cursor/context/09-identidad.md`; contratos backend: `../../.cursor/context/08-contratos.md`.

- Endpoints: `RUTAS` general en `src/app/resources/endpoints.ts` y por módulo en `src/app/modules/<modulo>/resources/<modulo>.endpoints.ts`; se mantiene el nombre `RUTAS`; prohibido concentrar los endpoints de un módulo en el archivo general.
- `app.config.ts`: `provideBrowserGlobalErrorListeners()`, `provideZonelessChangeDetection()`, `provideRouter(routes)`, `provideHttpClient(withFetch(), withInterceptors([credentialsInterceptor, errorInterceptor]))` y la configuración de ngx-translate. Sin `provideAnimations()` salvo que un componente lo requiera.
- Estado con signals (`signal`, `computed`, `input`, `output`, `model`, `viewChild`); `effect()` solo excepcional y comentado; sin `ChangeDetectorRef`.
- Formularios con **Signal Forms** (`@angular/forms/signals`): modelo en `signal()`, `form(modelo, esquema)` y `[formField]`; controles propios con `FormValueControl`. Mientras la API sea experimental, versión menor de Angular fijada en `package.json`.
- Alta en `app-aaroncuattro-modal`, Guardar cierra el formulario y fechas con `app-aaroncuattro-datepicker`.
- Autenticación: formulario de usuario y contraseña contra `service-auth`; sesión en cookie `HttpOnly`. No hay SAML. Menú servido por `service-auth`, con rutas que coinciden con `opciones_menu.ruta`. <!-- tech:laravel -->
- Autenticación con login propio: formulario de usuario y contraseña, CSRF con `withXsrfConfiguration`, sesión en cookie `HttpOnly`; menú fijo por rol en `resources/menuClass.ts`. <!-- tech:login-propio -->
- El front no lee ni guarda tokens; `credentialsInterceptor` envía `withCredentials: true` y `errorInterceptor` lleva a `/login` ante un 401. `AuthService.logout()` centraliza el cierre de sesión.
- Variables de entorno: `src/environments/environment.ts` (producción, por defecto) y `environment.development.ts` (`production`, `endpoint` vacío, `timeout`). Sin secretos ni variables propias.
- JSDoc en **español** en archivos nuevos de recursos, rutas agregadas y servicios transversales.
- Llamadas a los backends solo relativas a su prefijo (`/service-auth/…`, `/microservice-generador-de-presupuestos/…`), nunca con host ni puerto.
- Páginas públicas: no hay. Si el origen no es el de la web, el mismo token puede ir en `Authorization`.
- Commits: [Conventional Commits](https://www.conventionalcommits.org/) (flujo Git en `workspace.mdc` y `13-ci-cd-metodologia.md`).
- No se publica en el dominio. Las tiendas quedan fuera de este stack.

### Cosas que NUNCA

- Secretos o credenciales en el código, en variables de compilación o en scripts de `package.json`.
- Textos visibles literales en lugar de claves i18n.
- Cambiar URLs públicas bajo `/main` sin aviso explícito.
- Editar repos de `backend/` desde este frontend.
- Instalar dependencias nuevas sin justificación al Capitán o al usuario.
- Rutas de módulo sueltas en `app.routes.ts`.
- Endpoints de módulo en `src/app/resources/endpoints.ts`.
- Un módulo con textos en i18n sin registrarlo en `modulesDictionary.json`.
- `ngModel`, Reactive Forms, Angular Material, Bootstrap u otro kit de componentes.
- Tokens (Sonar u otros) dentro de scripts de `package.json`.

## Despliegue y local

- Despliegue: componente `app-movil-client` del stack (`../../.cursor/context/14-stack-despliegue.md`): el nginx del scaffold solo sirve la SPA (salud `/health`), puerto interno `80`, sin publish ni secreto de entorno. Ninguna ruta del front empieza por `service-` ni `api`. `.github/workflows/` y `deploy/` los genera el asistente de la biblioteca (`13-ci-cd-metodologia.md`).
- Proxy de desarrollo: `ng serve` (HTTPS) usa `proxy.conf.js`, que lee `DEV_PROXY` y está definido en `angular.json` (contenido en `.cursor/rules/frontend/angular/http-endpoints.mdc`). Este repo no tiene `start:local`.
- Biblioteca de CI/CD: tipo «Frontend Angular», `npm run build` → `dist/`, servido por el nginx del scaffold.
- Arranque local: `node local-dev/start.mjs` desde la raíz padre (id `app-movil-client` en `local-dev/services.json`; `../../local-dev/README.md`). La app queda en `https://127.0.0.1:4201`.

## Validación y límites

- Tests según `test.command` de `deploy/deployment.yml` (`npx ng test --watch=false`, Vitest, sin `--browsers`; Karma si el repo lo usa); también `ng build` (producción, por defecto) y `ng build --configuration development`.
- Entrega de resultados de tests según `../../.cursor/context/11-convenciones.md`.
- Edita solo este repo; no cambies backend, dependencias ni contratos sin seguir `../../.cursor/context/08-contratos.md`. Nunca escribas credenciales ni datos de despliegue en el repo.
