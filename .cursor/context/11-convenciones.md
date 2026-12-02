# Convenciones

## Nombres

- Dominio en [RELLENAR: idioma] en los dos lados: [RELLENAR: ejemplos de entidades].
- Front: variables en camelCase, clases en PascalCase con sufijo (`Component`, `Service`, `Guard`…), archivos y carpetas en kebab-case (`view-x.component.ts`; en React y Vue, componentes en PascalCase `ViewX.tsx` / `ViewX.vue` dentro de carpetas kebab-case `view-x/`, hooks `useX`). Rutas de módulo exportadas en camelCase (`<modulo>Routes`). Prefijo `<prefijo>` en clases CSS y variables. Las constantes de endpoints se llaman siempre `RUTAS`.
- Back Node.js: TypeScript estricto; camelCase en variables y funciones, PascalCase en tipos, archivos en kebab-case; tablas en snake_case; ESLint y Prettier si el repo los trae. <!-- tech:nodejs -->
- Back Flask y FastAPI: PEP 8; funciones y variables en inglés en snake_case; tablas en snake_case; textos para el usuario en el idioma de `09-identidad.md`. <!-- tech:flask,fastapi -->
- Back Laravel: PSR-4 de Laravel; controladores `XController` en `Api/<Dominio>/`; servicios `XService`; tablas en snake_case [RELLENAR: prefijo de tablas del dominio, si lo hay]; rutas REST en kebab-case y plural. <!-- tech:laravel -->
- Permisos de menú: `identificador_permiso` con formato `{modulo}.{slug}`.
- Ramas: `<tipo>/<descripcion-breve-en-kebab-case>` con los tipos de `02-repositorios.md` (`feature`, `add`, `task`, `fix`, `refactor`, `delete`, `test`, `docs`, `hotfix`).

## Tests

- Los escriben y ejecutan los agentes del proyecto (Tab). Los resultados se envían a **TestLab** (aplicación de la compañía que documenta los tests) autenticándose con API key (`TESTLAB_API_KEY`, en `TESTLAB_URL`) y en el formato JSON que define TestLab.
- [RELLENAR]: API key (la facilita TestLab), especificación del JSON de resultados, endpoint de envío e identificador del proyecto en TestLab. Mientras falte, Tab ejecuta en local, informa del resultado y no inventa el envío.
- Front: Vitest con la Testing Library de su tecnología (Angular: `ng test --watch=false`, `x.component.spec.ts`; React: `X.test.tsx`; Vue: `X.spec.ts`; los dos últimos con `npm test`). Tests junto al archivo. Se prueba comportamiento visible y se mockea HTTP con `HttpTestingController`. E2E con Playwright.
- Back Laravel: PHPUnit (`php artisan test`) en `tests/Feature` y `tests/Unit`; estilo con `vendor/bin/pint --test`. <!-- tech:laravel -->
- Back Node.js: `npm test` (Vitest o `node:test`) en `test/`; cada ruta con su test según el contrato. <!-- tech:nodejs -->
- Back Flask y FastAPI: pytest (`pytest`) en `tests/` de cada servicio, con el cliente de pruebas de Flask; cada ruta tiene un test que fija su respuesta según el contrato. Docstrings en español en funciones nuevas. <!-- tech:flask,fastapi -->
- Todo cambio de código lleva test. El comando de tests de cada repo es el `test.command` de `deploy/deployment.yml` y es el mismo en local y en CI (`13-ci-cd-metodologia.md`).
- BD de los tests de backend: el proyecto no la crea ni la gestiona. Los tests usan la conexión que aporta el entorno de ejecución, que `phpunit.xml` lee de variables de entorno; los agentes solo ejecutan las pruebas y envían los resultados a TestLab, que los guarda en su propia BD. Si el entorno no aporta la conexión, Tab ejecuta lo que no la necesita e informa de lo no ejecutado. En CI, la conexión es una PostgreSQL efímera; nunca se usa SQLite (el esquema usa funciones propias de PostgreSQL), la BD compartida del túnel ni una BD de despliegue. `skipped` no es verificado.

## Comentarios y commits

- Comentarios y JSDoc en español: JSDoc obligatorio en recursos nuevos, rutas agregadas y servicios transversales. Comentarios solo cuando expliquen el porqué.
- Sin `any` salvo en adaptadores de API todavía sin tipar; sin `window` en plantillas; sin `router.navigate()` para «refrescar»; composición antes que herencia.
- `console.log` de diagnóstico: permitido en ramas de trabajo, eliminado antes de llegar a `develop`.
- Cambio grande: plan de 3 pasos antes de ejecutar.
- Commits con [Conventional Commits](https://www.conventionalcommits.org/), en la rama de trabajo según el flujo Git de `workspace.mdc`.
- Nunca secretos ni tokens en el código ni en `package.json`.
