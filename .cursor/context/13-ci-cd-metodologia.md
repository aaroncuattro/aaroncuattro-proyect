# CI/CD: flujo de trabajo de los agentes

Norma canónica: `aaroncuattro/github-actions-library` (`docs/agentes/metodologia-despliegue-ci-cd.md`; modo stack en `docs/modo-stack.md`). Este archivo y `14-stack-despliegue.md` solo añaden los datos del proyecto. Si divergen, prevalece la biblioteca: el agente lo dice y Webster propone alinear.

Excepción aprobada por el usuario: el VPS es Linux sin Docker. Al pasar el asistente de la biblioteca se responde modalidad **Native**, sin stack Docker y sin gateway. La entrada pública es HestiaCP (`14-stack-despliegue.md`). La biblioteca está en `C:\Users\Aaron.Cuattro\Desktop\PROYECTOS\github-actions-library` y no se modifica. Con el remoto de este proyecto se usa git en la terminal, no `gh`.

## Normas

- Tests y despliegue los ejecuta GitHub Actions. Nadie despliega a mano ni por SSH; los agentes no se conectan a servidores.
- Rama de trabajo (tipos en `02-repositorios.md`) desde `develop` actualizada, sin pedirlo. PR siempre contra `develop` (`--base develop`). **El usuario fusiona siempre.** Nadie hace push a `develop`/`main`, abre PR `develop`→`main` ni crea etiquetas.
- Versión de la biblioteca: siempre la última release; la referencia de versión la escribe el asistente de la biblioteca en los workflows de cada repo hijo (el desarrollador no la elige ni la guarda). Para pasar a una release nueva que pida cambios, una persona vuelve a pasar el asistente en el repo, como indique la biblioteca. Nadie cambia a mano la referencia de versión en `.github/workflows/`.
- Fusionar en `develop` despliega PRE; `develop`→`main` (merge commit, nunca squash) despliega PRO.
- Un push que solo cambia rutas de `deployment.paths_ignore` (documentación, datos de prueba…) no despliega ni reinicia contenedores («Entornos y versiones» de la metodología de la biblioteca). Si un cambio crea una carpeta o tipo de archivo que no entra en la imagen, se indica en el PR para que una persona lo añada a `paths_ignore` con el asistente.
- No se fusiona ni se pide fusionar con una comprobación en rojo o en curso (norma, aunque GitHub no lo impida).
- Sin tests no hay despliegue: toda funcionalidad nueva o cambiada lleva sus tests en la misma rama.
- Nunca secretos en repo, tests, docs, commits ni logs.
- Si una tarea parece necesitar algo prohibido, el agente se detiene y consulta a una persona diciendo qué y por qué.

## Qué hacer en cada momento

| Situación | Qué hace el agente |
|---|---|
| Empieza una tarea | Rama desde `develop` actualizada en el repo que toca |
| Termina el código | Tests añadidos/actualizados, `test.command` en local en verde, PR contra `develop` con la checklist de abajo |
| PR en rojo | Lee el log en **Checks**, corrige en la misma rama y sube. No pide fusionar |
| PR en verde | Informa la URL y que la rama se borra al fusionar. No fusiona. Tras el merge, borra la rama remota si sigue y la local |
| Cambian variables de entorno | Actualiza `.env.example` en la misma rama y lo menciona en el PR (una persona actualiza `PRE_ENV_FILE`/`PRO_ENV_FILE`) |
| Cambia el esquema | Migración compatible con la versión anterior (`14-stack-despliegue.md`, «Base de datos») |
| Parece necesario tocar `deploy/` o `.github/` | Se detiene y consulta a una persona |
| Falla un despliegue | No lo arregla desplegando: lee la ejecución e informa con enlace y causa (abajo) |
| Se habla de secretos SSH, `PRE_ENV_FILE`/`PRO_ENV_FILE`, `bind_address`, permisos o el gateway | Es configuración de servidor o repo: la comunica a una persona, no la cambia |

## Archivos de despliegue

`.github/workflows/{ci,deploy}.yml` y `deploy/` (`deployment.yml`, `Dockerfile`, `Dockerfile.dockerignore`, `compose.yaml`, `nginx.conf` del front, `gateway.conf` del gateway, `.scaffold/manifest.json`) los genera el asistente de la biblioteca; lo ejecuta una persona.

| Archivo | ¿Lo edita un agente? |
|---|---|
| `.github/workflows/*`, `deploy/.scaffold/manifest.json` | No |
| `deploy/Dockerfile*`, `deploy/compose.yaml`, `deploy/nginx.conf` | No, salvo petición expresa de una persona (el servidor rechaza un `compose.yaml` que no cumpla sus reglas) |
| `deploy/gateway.conf` (`aaroncuattro-gateway`) | Solo Buck, en una rama, con aprobación del usuario y revisión de Wild Bill |
| `deploy/deployment.yml` | Solo `test`, `build`, `runtime.version` y `commands`, con aprobación. Nunca `targets`, `environments`, `stack`, `release`, `process`, `docker`, `services` ni `deployment` (`paths_ignore` se cambia con el asistente) |

Si una persona pide tocar `compose.yaml` (modo stack): el servicio se llama como el componente; sin `ports` detrás del gateway; sin claves de primer nivel (`volumes`, `networks`, `secrets`, `include`…) ni volúmenes con nombre salvo en `db`; sin `network_mode`, `volumes_from` ni `depends_on` a otros repos; montajes solo de `/opt/docker/aaroncuattro/<componente>/data/`; si la app arranca antes que la BD, reintenta o `restart: unless-stopped`.

## Cuando falla algo

| Dónde | Qué hace el agente |
|---|---|
| Tests en local | Corrige en la misma rama; no abre el PR hasta que pasen |
| Tests del PR | Lee **Checks**, corrige y sube |
| CI de `develop` tras fusionar | Informa a una persona; corrección en rama nueva desde `develop` |
| Despliegue | En este producto el modo es nativo, no «Desplegar con Docker». El nombre del job se copia de la biblioteca cuando esté adaptada. Informa con enlace y causa; el estado y las últimas líneas están en la ejecución |

| Qué se ve | Causa probable | Quién |
|---|---|---|
| Test que falla, o `is unhealthy` con excepción de la app | El código | El agente, en rama nueva |
| `is unhealthy`, falta una variable o no conecta a la BD | `PRE_ENV_FILE`/`PRO_ENV_FILE` u orden de despliegue | Persona con Infra |
| `El compose.yaml no cumple las reglas del servidor` | Se editó `deploy/compose.yaml` | Persona, volviendo a pasar el asistente |
| `El entorno "…" no existe` | `deployment.yml` con entorno distinto de `pre`/`pro` | Persona |
| `Permission denied`, `Host key verification failed`, `debe declarar bind_address`, `restricted` | Secretos, permisos o servidor | Persona de CI/CD o Infra |

Nadie reintenta despliegues ni cambia configuración para que pasen. `deploy-compose aaroncuattro/<componente> estado|logs|reiniciar` es de Infra. Rollback: **Actions → Despliegue → Run workflow** con el commit anterior (`deploy-compose … volver` no está disponible: el secreto no queda en el servidor).

## Checklist antes de abrir un PR

En cada repo hijo va como plantilla de PR: `stack-config/plantillas/pull_request_template.hijo.md` del repo padre, copiada como `.github/pull_request_template.md` del hijo (con aprobación del usuario).

- [ ] Rama desde `develop`; PR contra `develop`; el cuerpo dice que la rama se borra al fusionar.
- [ ] Tests nuevos o cambiados en verde en local con `test.command`; tras abrir, `test / Ejecutar los tests` en verde.
- [ ] Sin secretos ni `.env`; la app no los escribe en logs.
- [ ] Variables cambiadas: `.env.example` actualizado y mencionado.
- [ ] Migraciones compatibles con la versión anterior; copia de seguridad mencionada si van a PRO.
- [ ] Workflows y `deploy/` sin cambios fuera de lo permitido.
- [ ] Backends: rutas bajo `/api/`, `/api/health` sigue respondiendo. Front: llama a `/service-auth/…` y `/service-<servicio>/…` en relativo, nunca a un host o puerto.
- [ ] Si cambia el comando de arranque o el punto de entrada de la app que registró el asistente, se avisa en el PR: hay que volver a pasar el asistente.
