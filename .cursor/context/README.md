# Contexto del proyecto

Usa esta carpeta como fuente de decisiones del producto. No cargues todo: empieza por `00-descripcion.md` y `02-repositorios.md` y lee solo lo pertinente a la tarea. Dato ausente o `RELLENAR`: pregunta.

| Archivo | Cuándo leerlo |
|---|---|
| `00-descripcion.md` | Qué es el producto, piezas, identificadores, alcance |
| `01-stack.md` | Tecnologías, autenticación, dependencias permitidas/prohibidas |
| `02-repositorios.md` | Repos, ramas, quién edita, lectura cruzada |
| `03-agentes-activos.md`, `04-modelos.md` | Solo al delegar |
| `05-frontend.md` / `06-backend.md` | Arquitectura por zona, índice de reglas de código (`.cursor/rules/frontend/`, `.cursor/rules/backend/`), «Paso 0», norma del stack para backends |
| `07-datos.md` | Instancia, BD por servicio, datos sensibles, copias (modelo de dominio en la regla `datos.mdc` de la tecnología de cada backend) |
| `08-contratos.md` | Prefijos, contratos que consume el front y orden de cambio |
| `09-identidad.md` | Marca, colores, voz (detalle visual en `rules/frontend/`) |
| `10-entorno.md` | Destino por entorno (local, PRE, PRO), variables de entorno por tecnología, comandos de repo, servidores |
| `11-convenciones.md` | Nombres, tests, comentarios, commits |
| `12-orquestacion.md` | Secuencia, disparadores y vetos de agentes |
| `13-ci-cd-metodologia.md` | Ramas, PR, archivos de despliegue editables, fallos de despliegue, checklist de PR |
| `14-stack-despliegue.md` | Servidor, entornos PRE/PRO, componentes, mapa de rutas del gateway, datos por repo, BD, salud, rollback |
| `15-guia-secretos-env.md` | Operativa de personas: secretos SSH, `PRE_ENV_FILE`/`PRO_ENV_FILE`, SQL de instancia nueva, asistente. Los agentes la consultan; no la ejecutan |
| `stacks/<tecnología>.md` | Lo específico de cada tecnología del proyecto (stack, estructura, normas, despliegue, tests); base de las guías `AGENTS.<repo>.md` que genera `stack-config/configurar.mjs` |

Manuales de herramientas (fuera de esta carpeta; léelos solo cuando la tarea los necesite):

| Manual | Cuándo leerlo |
|---|---|
| `local-dev/README.md` | Arrancar o parar el entorno local, `DEV_PROXY`, túnel, secretos, runtimes, alta de un servicio en `services.json`, arranque sin orquestador |
| `stack-config/README.md` | Elegir o cambiar la tecnología de un repo, añadir o quitar repos, generar guías `AGENTS.<repo>.md` |
