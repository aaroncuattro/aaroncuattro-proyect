# AGENTS.proyecto-gateway.md — repo `<proyecto>-gateway`

<!-- plantilla -->
Plantilla de la guía del componente `gateway` del stack. La genera `node stack-config/configurar.mjs` como `AGENTS.<proyecto>-gateway.md`, con el nombre del proyecto; no se copia a mano.
<!-- /plantilla -->

Componente `gateway` de **[Nombre del proyecto]** (`git@github.com:[RELLENAR: organización]/<proyecto>-gateway.git`; tipo de asistente «Gateway del stack»; `/opt/docker/<proyecto>/gateway/`). Lee también `../AGENTS.back.md` y `../../.cursor/context/14-stack-despliegue.md` (mapa de rutas y reglas del `gateway.conf`). Dato ausente o `RELLENAR`: pregunta al Capitán.

Edita Buck (scaffold); Wild Bill revisa todo cambio del mapa de rutas, que se hace en una rama con aprobación del usuario. Sin lógica de aplicación.

| Sí | No |
|---|---|
| `deploy/gateway.conf` y el fragmento `deploy/compose.yaml` del servicio `gateway` | Código de los servicios, del front o de PostgreSQL |
| Publicar solo el gateway (`published_port` de «Entornos» en `14-stack-despliegue.md`); alcanzar las apps por nombre en `<proyecto>_default` | Publicar las apps en el host |
| Prefijos `/service-<servicio>` → `/api/<resto>`; rutas exactas fuera de la norma solo si están en el mapa aprobado | Rutas públicas nuevas sin aprobación (Nixon + Wild Bill si es API de máquinas) |
| Salud `/gateway-health`; `404` a `/service-*/health` | `.env` o secreto de entorno (no los lleva) |
| Despliegue por GitHub Actions | Editar `.github/workflows/` o `deploy/` fuera de lo permitido |

- Despliega el último; arranca aunque falten apps (`502` para ellas) y no toca la BD. Cada despliegue lo recrea (corte de segundos).
- Ningún agente despliega ni se conecta por SSH.
