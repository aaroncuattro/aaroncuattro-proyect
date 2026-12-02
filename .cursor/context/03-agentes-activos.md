# Agentes activos

## No convocar

Ninguno. La web del dominio es pública e indexable, así que Luz sigue en la secuencia.

Si esta sección sigue en [RELLENAR] o no contiene ningún name, el Capitán convoca según la tabla Agentes y disparadores de `12-orquestacion.md`.

## Notas de secuencia

Normas de la compañía:

- Cualquier cambio que toque un endpoint consumido por el front sigue el orden de `08-contratos.md`: Toye antes que Skip.
- Panel CRUD nuevo: antes de que Skip escriba código, el Capitán hace las preguntas del «Paso 0» de `05-frontend.md`.
- Textos visibles nuevos: Skip los crea en el idioma por defecto y Liebgott completa los demás idiomas del módulo (ver `.cursor/rules/frontend/textos-voz.mdc` y la regla `i18n.mdc` de la tecnología del front).
- Cambios en `service-auth` con login propio (login, sesión, CSRF, roles, permisos) pasan siempre por Wild Bill antes de Perconte. <!-- tech:login-propio -->
- Cambios en `service-auth` (login, contraseñas hasheadas, sesión, roles, permisos) pasan siempre por Wild Bill antes de Perconte. <!-- tech:laravel -->
- Cambios de esquema en cualquier BD: Lipton antes que Toye.
- `deploy/gateway.conf` (mapa de rutas público, repo `aaroncuattro-gateway`): lo prepara Buck y lo revisa Wild Bill antes de Perconte.
- SQL de primer arranque de `aaroncuattro-db`: lo diseña Lipton y lo coordina Buck; una persona decide adoptarlo.
- Alta y rotación de secretos de despliegue (`PRE_ENV_FILE`/`PRO_ENV_FILE`, claves SSH): una persona, nunca un agente (`15-guia-secretos-env.md`).

Propias del proyecto, solo si cambian el orden de la compañía:

La plataforma es Laravel y los microservicios son FastAPI. La identidad (contraseña argon2id y token de Passport en cookie) vive solo en `service-auth`. No hay flujo SAML.
