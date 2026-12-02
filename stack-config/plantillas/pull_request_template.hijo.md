<!-- Plantilla de PR para los repos hijos (frontend/ y backend/). Copiarla como .github/pull_request_template.md en cada repo hijo, con aprobación del usuario. Checklist de .cursor/context/13-ci-cd-metodologia.md del repo padre. -->

## Qué cambia

<!-- Una o dos frases. Si rompe compatibilidad con el front o con otro servicio, dilo aquí. -->

## Checklist de CI/CD

- [ ] Rama desde `develop`; PR contra `develop`. La rama se borra al fusionar.
- [ ] Tests nuevos o cambiados en verde en local con `test.command`; tras abrir, `test / Ejecutar los tests` en verde.
- [ ] Sin secretos ni `.env`; la app no los escribe en logs.
- [ ] Variables cambiadas: `.env.example` actualizado y mencionado aquí.
- [ ] Migraciones compatibles con la versión anterior; copia de seguridad mencionada si van a PRO.
- [ ] Workflows y `deploy/` sin cambios fuera de lo permitido.
- [ ] Backends: rutas bajo `/api/`, `/api/health` sigue respondiendo. Front: llama a `/service-auth/…` y `/service-<servicio>/…` en relativo, nunca a un host o puerto.
- [ ] Si cambia el comando de arranque o el punto de entrada de la app que registró el asistente, se avisa aquí: hay que volver a pasar el asistente.
