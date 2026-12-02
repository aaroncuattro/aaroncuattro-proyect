# Identidad

## Manual

Esta es la guía de identidad del producto. Las normas visuales detalladas (tokens, medidas y clases `.<prefijo>-*` de cada componente) son reglas de Cursor en `.cursor/rules/frontend/`: `ui-base.mdc` (base), `shell.mdc` (shell, menú, login y logo), `formularios-modales.mdc`, `listados-crud.mdc` y `dominio.mdc`; los valores (tokens, medidas y aspecto de cada clase) de las tres primeras normas, en `aspecto/`. Si un cambio altera el contrato visual, propón el cambio de la regla al Capitán en el mismo trabajo; se aplica con aprobación del usuario (`workspace.mdc`).

Manual de marca: [RELLENAR: dónde está, o «no hay»].

Archivos de marca (en el repo front, servidos en la raíz del sitio): `public/logo.png` ([RELLENAR: descripción]) y `public/favicon.ico` ([RELLENAR: descripción]). Se usa siempre el PNG; no se recolorea ni se compone con una fuente.

## Sistema visual

Tailwind CSS 4 y clases propias con prefijo `<prefijo>` = [RELLENAR] (el mismo en variables CSS, clases y componentes). Sin Angular Material ni Bootstrap.

| Seña | Valor |
|---|---|
| Color de interfaz | [RELLENAR]; texto sobre él [RELLENAR] |
| Tema por defecto | [RELLENAR: oscuro o claro], en `:root`. El otro con `data-theme` en `<html>`; primario y semánticos no cambian |
| Tipografía | Pila de sistema, sin webfont |
| Radios | `0.5rem` en controles; `0.75rem` en superficies; píldora `999px` |
| Superficies | Capas de fondo, borde fino, sombra suave |
| Acento | El primario solo en lo activo, el foco, el scroll y la acción principal; el resto es neutro |
| Densidad | Aplicación de escritorio: cabeceras fijas, datos con scroll interno, sin scroll de página |

Colores clave: primario [RELLENAR] (hover [RELLENAR]), acento [RELLENAR], éxito [RELLENAR], peligro [RELLENAR], aviso [RELLENAR], info [RELLENAR].

## Voz e idiomas

[RELLENAR: idioma por defecto, variante y tratamiento (por ejemplo, español de España con tratamiento de usted); segundos idiomas]. Normas de textos en `.cursor/rules/frontend/textos-voz.mdc` (y en la regla `i18n.mdc` de la tecnología del front).
