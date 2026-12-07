# Descripción del producto

## Qué es el producto

**aaroncuattro** es la marca personal de Aarón Fernández Moreno (Magán, Toledo). No es una agencia, ni una consultora, ni un equipo: una sola persona que actúa como departamento tecnológico externo de sus clientes. Eslogan: *Tu aliado tecnológico*. Web pública: `aaroncuattro.com`. Contacto: `aaron@aaroncuattro.com`, `+34 617 90 48 51`.

La primera entrega es la landing pública de `aaroncuattro.com`, en `aaroncuattro-app-web-client`. Se pule esa página antes de tocar identidad, base de datos o microservicios. El header puede reservar la acción Entrar; el login no se construye hasta que la landing esté cerrada. Después vendrán `aaroncuattro-service-auth`, su base y el resto. Los repos `aaroncuattro-app-web-client`, `aaroncuattro-service-auth` y `aaroncuattro-microservice-generador-de-presupuestos` ya existen, con `main` y `develop`, y están clonados. El móvil no se ha creado. El desarrollo del auth y del generador espera a que la landing esté cerrada.

La misma aplicación añadirá después un acceso con usuario y contraseña hasheada (argon2id) para que cada cliente use los microservicios que contrate, empezando por el generador de presupuestos. No hay SAML ni proveedor de identidad externo: las cuentas las gestiona la propia aplicación.

La web es Angular. El móvil será Ionic sobre Angular. Cada cliente es una empresa. Roles: `superuser` (Superusuario, solo Aarón, ve todas las empresas), `admin` (administrador de una empresa) y `user` (usuario de esa empresa). Una cuenta de administrador o de usuario pertenece a una sola empresa.

La plataforma integradora es Laravel. El primer servicio es `aaroncuattro-service-auth`: usuarios, empresas, roles, menú, contraseña hasheada con argon2id y token de Passport en cookie `HttpOnly`. Cada microservicio es un backend FastAPI con su base de datos; valida ese token y no tiene login propio. El generador de presupuestos, cuando se aborde, será `aaroncuattro-microservice-generador-de-presupuestos`.

Repos de front: `aaroncuattro-app-web-client` (Angular) y `aaroncuattro-app-movil-client` (Ionic sobre Angular). Un `admin` gestiona y puede borrar solo a los `user` de su empresa. No gestiona a otros `admin`, ni de la suya. El `superuser` gestiona `admin` y `user` en todas. Borrar datos de un microservicio sigue reservado al `superuser`.

PRE se conserva. Aún no hay servidor de PRE: el primer despliegue irá a PRO cuando se apruebe.

La marca habla en español de España, de tú, y en primera persona del singular. Manual: `D:\Trabajos\AaronCuattro\contexto_de_marca_para_agentes_ia.md`. Detalle visual y de voz: `09-identidad.md`.

## Piezas

Una fila por repo hijo (lista completa en `02-repositorios.md`). `db` y `gateway` son los componentes del stack de la biblioteca de CI/CD (`14-stack-despliegue.md`):

<!-- stack:piezas -->
| Pieza | Repo | Rol |
|---|---|---|
| Front (Angular) | `frontend/aaroncuattro-app-web-client` | Angular 21. Landing pública y, tras el login, el acceso de los clientes |
| Front (Angular) | `frontend/aaroncuattro-app-movil-client` | Ionic sobre Angular, registrado como Angular. La misma aplicación en el móvil |
| Identidad | `backend/aaroncuattro-service-auth` | Laravel. Identidad, sesión, usuarios, roles, permisos y menú. BD `aaroncuattro-auth` |
| Dominio | `backend/aaroncuattro-microservice-generador-de-presupuestos` | FastAPI. Generador de presupuestos. BD `aaroncuattro-microservice-generador-de-presupuestos` |
| Base de datos | `backend/aaroncuattro-db` | PostgreSQL 16 del producto, SQL de primer arranque, fixture de CI. Sin lógica de app |
| Gateway | `backend/aaroncuattro-gateway` | nginx (`deploy/gateway.conf`), único componente publicado en el host. Sin lógica de app |
<!-- /stack:piezas -->

Despliegue en modo nativo (`14-stack-despliegue.md`): el servidor no tiene Docker. PRE al fusionar en `develop`, PRO al fusionar `develop`→`main`.

## Identificadores

Los archivos del workspace usan estos marcadores. `node stack-config/configurar.mjs` los sustituye al arrancar el proyecto en `.cursor/`, `frontend/`, `backend/`, `local-dev/services.json` y el README, y rellena esta tabla y las marcadas `<!-- stack:… -->` de `00`, `01`, `02`, `08`, `14` y `15`:

<!-- stack:identificadores -->
| Marcador | Qué es | Valor |
|---|---|---|
| `[Nombre del proyecto]` | Nombre legible del producto | aaroncuattro |
| `<proyecto>` | Slug: repos (`<proyecto>-service-auth`, `<proyecto>-db`), BD (`<proyecto>-auth`), producto del stack y carpeta del servidor (`/opt/docker/<proyecto>/`) | `aaroncuattro` |
| `<prefijo>` | Prefijo de clases y variables CSS (`.<prefijo>-btn-primary`, `--<prefijo>-primary`), componentes compartidos (`app-<prefijo>-modal`) y claves de almacenamiento del navegador | `aaroncuattro` |
| Organización de GitHub | Dueña de los repos del proyecto y de la biblioteca de CI/CD | `aaroncuattro` |
| Host PRE / PRO | Dominio público HTTPS de cada entorno | aaroncuattro.com / aaroncuattro.com |
| Red Compose | La crea el despliegue | `aaroncuattro_default` |
| Biblioteca CI/CD | `aaroncuattro/github-actions-library` | Siempre la última release: la referencia de versión la escribe su asistente en los workflows de cada repo hijo |
| Zona horaria | `TZ` de servicios y BD | Europe/Madrid |

Prefijos públicos de los backends, que el gateway reescribe a `/api`: `/service-auth`, `/microservice-generador-de-presupuestos` (uso de cada uno en `08-contratos.md`).
<!-- /stack:identificadores -->

## Alcance

Dentro del producto (módulos y funcionalidades, incluidos los previstos):
- Web pública de presentación de la marca y de los servicios.
- Área con login para clientes (prevista): usuario y contraseña hasheada, sin SAML.
- Infraestructura que Aarón contrata y administra mientras dura el servicio: dominios, hosting y VPS, correo profesional, DNS, HTTPS, SPF, DKIM y DMARC.
- Páginas web a medida y microservicios o automatizaciones contratados. El primero previsto es el generador de presupuestos.
- Presencia digital básica de alta: ficha de Google Business y alta visual inicial de redes (Instagram, Facebook, LinkedIn, TikTok, YouTube).
- Mantenimiento anual desde el segundo año: renovaciones, copias, actualizaciones de seguridad y soporte básico.
- Si el cliente se marcha al corriente de pago: traspaso del dominio, copia de la web y migración del correo.

Fuera del alcance (se presupuesta aparte, salvo acuerdo expreso):
- Redacción continuada de contenidos, community management, campañas de anuncios, SEO avanzado, fotografía profesional y tiendas online complejas.
- SAML, Passport como flujo de entrada y cualquier proveedor de identidad externo.

## Superficies públicas

La web corporativa del dominio es indexable y se sirve sin login. No expone datos de clientes, correos, presupuestos ni credenciales.

El acceso de clientes y cada microservicio exigen sesión. No hay fichas públicas por GUID ni QR.
