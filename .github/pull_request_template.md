<!-- Plantilla de PR del repo padre (configuración agéntica). La de los repos hijos está en stack-config/plantillas/pull_request_template.hijo.md. -->

## Qué cambia

<!-- Una o dos frases. -->

## Comprobaciones

- [ ] Rama desde `develop`; PR contra `develop`. La rama se borra al fusionar.
- [ ] `node stack-config/configurar.mjs --verificar` en verde (lo comprueba también el workflow del PR).
- [ ] Sin secretos ni valores de `.env` en archivos, mensajes o capturas.
- [ ] Archivos marcados (E!) tocados solo si era estrictamente necesario, con la justificación aquí: <!-- archivo: motivo -->
- [ ] Cambios de reglas, subagentes o guías aprobados por el usuario.
- [ ] Si cambia algo común de la plantilla (reglas, contexto común, `local-dev/`, `stack-config/`), se ha llevado también a la plantilla o se ha anotado para hacerlo.
