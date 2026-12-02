# Tecnología: React (front)

Lo específico de un repo de front React. Lo leen los agentes y lo usa `node stack-config/configurar.mjs` para rellenar la guía `frontend/config-repos-front/AGENTS.<repo>.md`. Reglas de la tecnología: `.cursor/rules/frontend/react/`. Tipo en la biblioteca de CI/CD: «Frontend React» (Vite).

## Stack

React [RELLENAR versión] + TypeScript estricto + Vite, React Router, TanStack Query, React Hook Form + Zod, react-i18next, Tailwind CSS 4 con `.<prefijo>-*`, Vitest + Testing Library, Playwright. Gestor de paquetes: [RELLENAR: npm | pnpm | yarn | bun] (el del asistente), con el lock versionado.

## Estructura

Estructura de `src/`: `main.tsx` (providers), `router/` (rutas en 3 niveles y guards), `api/` (cliente HTTP y `RUTAS` general), `components/` (compartidos: `<Prefijo>Modal`, `<Prefijo>AlertDialog`, `<Prefijo>Datepicker`, `Spinner`, `GridHeaderFilter`…), `hooks/`, `modules/<modulo>/` (`view-x/`, `modal-x/`, `ficha-x/`, `hooks/`, `api/`), `pages/` (`login`, `main` y [RELLENAR: páginas públicas]), `locales/`, `utils/` y `models/`. Detalle en `.cursor/rules/frontend/react/componentes-estado.mdc`.

## Normas

- Endpoints: `RUTAS` general en `src/api/endpoints.ts` y por módulo en `modules/<modulo>/api/<modulo>.endpoints.ts`; un único cliente HTTP con `credentials: 'include'`.
- Componentes de función con hooks; datos del servidor con TanStack Query; `useEffect` solo para sincronizar con APIs externas, comentado.
- Formularios con React Hook Form + Zod; alta y edición como rutas hijas que pintan el modal; Guardar cierra.
- Autenticación: formulario de usuario y contraseña en `/login` contra `service-auth`; sesión en cookie. No hay SAML. Menú servido por `service-auth`. <!-- tech:laravel -->
- Autenticación con login propio: formulario de usuario y contraseña, cabecera CSRF en mutaciones; menú fijo por rol en `src/router/menu.ts`. <!-- tech:login-propio -->
- Variables `VITE_*`: solo valores públicos y no secretos; nada de URLs de API (van relativas).

## Nunca

- Secretos o tokens en `VITE_*` o en scripts de `package.json`.
- Kits de componentes (MUI, Ant, Bootstrap) o CSS-in-JS ajeno al sistema visual.
- `useEffect` para cargar datos o calcular derivados; textos visibles literales en el JSX.
- `dangerouslySetInnerHTML` con datos del usuario.

## Despliegue y local

- Proxy de desarrollo: `server.proxy` de `vite.config.ts` construido desde `DEV_PROXY` (contenido en `.cursor/rules/frontend/vite/proxy.mdc`); HTTPS en local con `@vitejs/plugin-basic-ssl` o `mkcert`.
- Biblioteca de CI/CD: tipo «Frontend React», `npm run build` → `dist/`, servido por el nginx del scaffold.

## Validación

- Tests según `test.command` de `deploy/deployment.yml` (`npm test`, Vitest en modo `run`); también `npm run build`.

## Contexto del proyecto

Detalle de la tecnología para los agentes que trabajan en el proyecto (no se usa al generar guías).

### Stack y autenticación

React [RELLENAR versión] + TypeScript estricto + Vite; React Router; TanStack Query; React Hook Form + Zod; react-i18next; Vitest + Testing Library. Reglas en `frontend/react/`.

### Estructura e índice de reglas

| React (`react/`) | Regla |
|---|---|
| Componentes, estado y estructura | `react/componentes-estado.mdc` |
| React Hook Form + Zod, modales y toasts | `react/formularios-modales.mdc` |
| Implementación de los listados | `react/listados-crud.mdc` |
| React Router y guards | `react/rutas-guards.mdc` |
| Cliente HTTP, proxy de Vite, sesión | `react/http-endpoints.mdc` |
| react-i18next | `react/i18n.mdc` |
