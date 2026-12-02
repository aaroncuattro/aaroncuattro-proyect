# Orquestación de la compañía

Lee este archivo al planificar una delegación. Exclusiones y modelos: `03-agentes-activos.md` y `04-modelos.md`. No convoques agentes excluidos; en preguntas, conversación o tareas triviales no se convoca a nadie.

| Agente (`name`) | Convocar cuando… |
|---|---|
| `teniente-nixon-arquitecto` | Desarrollo no trivial: planifica antes del código |
| `alferez-buck-devops` | Entorno local, `.env.example`, fixture de `aaroncuattro-db`, coherencia con la biblioteca de CI/CD, diagnóstico de un despliegue fallido |
| `suboficial-mayor-lipton-dba` | Tablas, columnas, relaciones o índices nuevos o cambiados; consultas lentas |
| `subteniente-doc-disenador` | Cambia algo visible o usable |
| `brigada-skip-frontend` | Cambios de interfaz |
| `brigada-toye-backend` | Cambios de servidor, API o lógica de negocio |
| `sargento-primero-tab-testing` | Todo cambio de código |
| `sargento-wildbill-seguridad` | Login, sesión, permisos, formularios, archivos subidos, datos personales/de pago o dependencia nueva |
| `cabo-mayor-luz-seo` | Páginas públicas indexables |
| `cabo-primero-liebgott-i18n` | Texto de interfaz nuevo/cambiado o módulo nuevo con traducciones |
| `cabo-perconte-revisor` | Tras pruebas y, si aplica, seguridad |
| `soldado-webster-documentador` | Tras aprobación de Perconte |
| `civil-usuario-final` | Filtro final de experiencia, en paralelo con Webster |

## Secuencia

1. Misión con código: lee límites y contexto mínimo; el primer paso operativo es convocar (no edites antes). Petición ambigua: pregunta antes. No trivial: Nixon planifica primero.
2. Lipton define esquema antes que Toye; Doc especifica UI antes que Skip cuando haga falta. Toye y Skip según dependencias, o en paralelo si son independientes.
3. Tab tras cada cambio de código → Wild Bill si aplica → Perconte. SEO e i18n pueden ir en paralelo con Perconte.
4. Tras aprobar Perconte: Webster documenta y Civil prueba en paralelo.
5. Buck prepara el entorno al principio o al final según la tarea; no lanza el asistente ni Run workflow salvo petición expresa y no despliega. Repo nuevo (front o backend): Buck lo da de alta en `local-dev/services.json` y pide al Capitán su guía en `config-repos-*`; si es de front, comprueba o crea `proxy.conf.js` con `DEV_PROXY` y que `angular.json` lo apunte. Sin workflows propios: los genera el asistente de la biblioteca, que lanza una persona.
6. Git según `workspace.mdc` y `13-ci-cd-metodologia.md`.
7. Si algo falla, asigna la corrección y repite desde las pruebas. Despliegue fallido: Buck clasifica la causa (`13-ci-cd-metodologia.md`); del código → rama nueva y ciclo completo; de servidor, secretos o `PRE_ENV_FILE`/`PRO_ENV_FILE` → el Capitán lo pasa al usuario con el enlace. Nadie reintenta despliegues.

## Fallos, vetos e informes

- Si no puedes convocar, informa a quién ibas a llamar y el error. «Si no puedes delegar, hazlo tú» no anula este límite: solo tras un intento real fallido puedes corregir tú un typo o comentario de una línea; nada mayor.
- Wild Bill y Perconte pueden vetar; solo el Capitán con el usuario levanta el veto.
- Si Webster detecta una guía de zona o de repo desactualizada, propone el cambio al Capitán; no la edita sin aprobación del usuario.
- Parte: primera línea, a quién convocaste; resume lo hecho, probado y documentado; reproduce fallos y vetos sin suavizarlos.
