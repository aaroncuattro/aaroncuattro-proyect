# Zona frontend — [Nombre del proyecto]

Límites/repos: `.cursor/context/02-repositorios.md`. Normas de interfaz: reglas `.cursor/rules/frontend/` (índice y «Paso 0» en `05-frontend.md`); identidad: `09-identidad.md`; contratos: `08-contratos.md`. Cada repo clonado bajo `frontend/<repo>/` tiene su guía en `frontend/config-repos-front/AGENTS.<nombre>.md`. `config-repos-front/` no es un repo de código.

Si falta un dato o está en `RELLENAR`, pregunta al Capitán. Brigada Skip edita esta zona; no modifica `backend/`.

## Repos y estructura

Los repos de front, su tecnología y su guía (`config-repos-front/AGENTS.<repo>.md`) están en `.cursor/context/02-repositorios.md` y `01-stack.md` («Tecnología por repo»). Zona de edición de cada repo: `src/`, `public/`, `package.json`, configuración del build (`angular.json` + `proxy.conf.js` o `vite.config.ts`) y `tsconfig*.json`.

- Local: `node local-dev/start.mjs` desde la raíz (backends de PRE). Manual (uso, `DEV_PROXY`, problemas de arranque): `local-dev/README.md`.
- Llamadas solo relativas (`/service-auth/…`, `/service-<servicio>/…`). Sin secretos ni `PRE_ENV_FILE`/`PRO_ENV_FILE`. Ramas, PR, `deploy/` y fallos de despliegue: `13-ci-cd-metodologia.md`.

## Tecnología de cada front

Las tecnologías posibles son las que despliega la biblioteca de CI/CD (Angular, referencia de la compañía; React; Vue): tabla en `.cursor/context/01-stack.md`. Lo específico de cada una está en `.cursor/context/stacks/<tecnología>.md` y en sus reglas `.cursor/rules/frontend/<tecnología>/`; las reglas comunes a todos los fronts (`ui-base`, `shell`, `formularios-modales`, `listados-crud`, `textos-voz`, `dominio`) están en la raíz de `.cursor/rules/frontend/`.

Alta de un repo de front (lo prepara Buck; lo aprueba el usuario, porque cambia reglas y contexto):
1. `node stack-config/configurar.mjs` desde la raíz: registra el repo con su tecnología y genera su guía `AGENTS.<repo>.md`, su entrada en `local-dev/services.json` y las reglas que tocan (manual: `stack-config/README.md`).
2. Clonar el repo en `frontend/<repo>` (paso manual).
3. Completar los `[RELLENAR]` de la guía nueva y comprobar el proxy con `DEV_PROXY` (`proxy.conf.js` o `vite.config.ts`).

## Intervención

- Skip implementa la interfaz; Doc interviene en cambios visibles o usables y vela por `09-identidad.md` y las reglas visuales (`ui-base.mdc`, `shell.mdc`). Luz solo si hay páginas públicas indexables (`03-agentes-activos.md`).
- Liebgott interviene cuando hay textos visibles nuevos o cambiados: completa los idiomas secundarios y revisa el idioma por defecto (y `modulesDictionary.json` en Angular).
- Wild Bill interviene en sesión y SAML, permisos y guards, formularios, archivos subidos, páginas públicas o dependencias nuevas.
- Tab prueba cada cambio con el `test.command` del repo (`.cursor/context/stacks/<tecnología>.md`) y entrega los resultados según `.cursor/context/11-convenciones.md`. Si falta un dato, no inventa comando ni envío.

## No tocar

- Repos de `backend/`.
- Las URLs públicas bajo `/main` no cambian sin aviso explícito.

Pregunta al Capitán si cualquier otro límite sigue en `RELLENAR`.
