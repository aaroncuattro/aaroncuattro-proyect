# Tecnología: Vue (front)

Lo específico de un repo de front Vue. Lo leen los agentes y lo usa `node stack-config/configurar.mjs` para rellenar la guía `frontend/config-repos-front/AGENTS.<repo>.md`. Reglas de la tecnología: `.cursor/rules/frontend/vue/`. Tipo en la biblioteca de CI/CD: «Frontend Vue» (Vite).

## Stack

Vue [RELLENAR versión] + TypeScript estricto + Vite, `<script setup>` y Composition API, Vue Router, Pinia, TanStack Query para Vue, VeeValidate + Zod, vue-i18n, Tailwind CSS 4 con `.<prefijo>-*`, Vitest + `@vue/test-utils`, Playwright. Gestor de paquetes: [RELLENAR: npm | pnpm | yarn | bun] (el del asistente), con el lock versionado.

## Estructura

Estructura de `src/`: `main.ts` (plugins), `router/` (rutas en 3 niveles y guards), `api/` (cliente HTTP y `RUTAS` general), `components/` (compartidos: `<Prefijo>Modal`, `<Prefijo>AlertDialog`, `<Prefijo>Datepicker`, `Spinner`, `GridHeaderFilter`…), `composables/`, `stores/` (Pinia, solo estado global), `modules/<modulo>/` (`view-x/`, `modal-x/`, `ficha-x/`, `composables/`, `api/`), `pages/` (`login`, `main` y [RELLENAR: páginas públicas]), `locales/`, `utils/` y `models/`. Detalle en `.cursor/rules/frontend/vue/componentes-estado.mdc`.

## Normas

- Endpoints: `RUTAS` general en `src/api/endpoints.ts` y por módulo en `modules/<modulo>/api/<modulo>.endpoints.ts`; un único cliente HTTP con `credentials: 'include'`.
- SFC con `<script setup lang="ts">`; derivados con `computed`; datos del servidor con TanStack Query o composables; `watch` solo para APIs externas, comentado.
- Formularios con VeeValidate + Zod; alta y edición como rutas hijas que pintan el modal; Guardar cierra.
- Autenticación: formulario de usuario y contraseña en `/login` contra `service-auth`; sesión en cookie. No hay SAML. Menú servido por `service-auth`. <!-- tech:laravel -->
- Autenticación con login propio: formulario de usuario y contraseña, cabecera CSRF en mutaciones; menú fijo por rol en `src/router/menu.ts`. <!-- tech:login-propio -->
- Variables `VITE_*`: solo valores públicos y no secretos; nada de URLs de API (van relativas).

## Nunca

- Secretos o tokens en `VITE_*` o en scripts de `package.json`.
- Options API, kits de componentes (Vuetify, Element, Bootstrap) o estilos ajenos al sistema visual.
- `watch` para cargar datos o calcular derivados; textos visibles literales en las plantillas.
- `v-html` con datos del usuario.

## Despliegue y local

- Proxy de desarrollo: `server.proxy` de `vite.config.ts` construido desde `DEV_PROXY` (contenido en `.cursor/rules/frontend/vite/proxy.mdc`); HTTPS en local con `@vitejs/plugin-basic-ssl` o `mkcert`.
- Biblioteca de CI/CD: tipo «Frontend Vue», `npm run build` → `dist/`, servido por el nginx del scaffold.

## Validación

- Tests según `test.command` de `deploy/deployment.yml` (`npm test`, Vitest en modo `run`); también `npm run build`.

## Contexto del proyecto

Detalle de la tecnología para los agentes que trabajan en el proyecto (no se usa al generar guías).

### Stack y autenticación

Vue [RELLENAR versión] + TypeScript estricto + Vite; `<script setup>` y Composition API; Vue Router; Pinia; TanStack Query; VeeValidate + Zod; vue-i18n; Vitest + `@vue/test-utils`. Reglas en `frontend/vue/`.

### Estructura e índice de reglas

| Vue (`vue/`) | Regla |
|---|---|
| Componentes, estado y estructura | `vue/componentes-estado.mdc` |
| VeeValidate + Zod, modales y toasts | `vue/formularios-modales.mdc` |
| Implementación de los listados | `vue/listados-crud.mdc` |
| Vue Router y guards | `vue/rutas-guards.mdc` |
| Cliente HTTP, proxy de Vite, sesión | `vue/http-endpoints.mdc` |
| vue-i18n | `vue/i18n.mdc` |
