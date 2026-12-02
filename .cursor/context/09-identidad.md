# Identidad

## Manual

Esta es la guía de identidad del producto. Las normas visuales detalladas (tokens, medidas y clases `.aaroncuattro-*` de cada componente) son reglas de Cursor en `.cursor/rules/frontend/`: `ui-base.mdc` (base), `shell.mdc` (shell, menú, login y logo), `formularios-modales.mdc`, `listados-crud.mdc` y `dominio.mdc`; los valores (tokens, medidas y aspecto de cada clase) de las tres primeras normas, en `aspecto/`. Si un cambio altera el contrato visual, propón el cambio de la regla al Capitán en el mismo trabajo; se aplica con aprobación del usuario (`workspace.mdc`).

Manual de marca: `D:\Trabajos\AaronCuattro\contexto_de_marca_para_agentes_ia.md`.

Marca personal **aaroncuattro** (minúsculas, junto, doble «a» y *quattro*). Eslogan: *Tu aliado tecnológico*. Titular: Aarón Fernández Moreno. Web `aaroncuattro.com`, correo `aaron@aaroncuattro.com`, teléfono y WhatsApp `+34 617 90 48 51`. Jurisdicción: Magán, Toledo, España.

Símbolo: ventana de terminal `> aa4 _`. El `>` es el prompt, `aa4` la marca y `_` el cursor de trabajo en curso. El color principal va en el marco, en `aa4`, en el nombre y en el eslogan. El secundario solo en el prompt `>` y en el cursor `_`.

Archivos de marca (en el repo front, servidos en la raíz del sitio): `public/logo.png` (símbolo `> aa4 _`) y `public/favicon.ico` (el mismo símbolo, reducido). Aún no están en el repo. Se usa siempre el PNG; no se recolorea ni se compone con una fuente.

## Sistema visual

Tailwind CSS 4 y clases propias con prefijo `aaroncuattro` (el mismo en variables CSS, clases y componentes; el valor se fija al arrancar el proyecto). Sin Angular Material ni Bootstrap.

Tema por defecto: **claro**, paleta verde y morado (la que el manual marca como principal para fondo claro). Cada tema usa una sola paleta entera: fondo, primario, acento, texto y semánticos salen de esa variante. Cambiar de tema sustituye el conjunto; no se mezclan colores de paletas distintas en la misma pantalla. El tema oscuro del producto es malva y lima (`data-theme="malva"`). Borgoña, gris y carbón están definidos y no se activan hasta que una pantalla lo pida.

| Seña | Valor |
|---|---|
| Color de interfaz | Principal `#10963F`; secundario `#8B5CF6` solo en `>` , `_` y acentos puntuales |
| Tema por defecto | Claro, en `:root`, paleta verde y morado. El oscuro es `data-theme="malva"` y cambia el conjunto entero |
| Tipografía | **Space Grotesk** (300–700) para eslogan, títulos y texto. **Space Mono** (400 y 700) para `aa4`, `aaroncuattro`, código y datos. Google Fonts |
| Radios | `0.5rem` en controles; `0.75rem` en superficies; píldora `999px` |
| Superficies | Capas de fondo, borde fino, sombra suave |
| Acento | El primario en marco, nombre, eslogan, foco, scroll y acción principal. El secundario no sustituye al primario |
| Densidad | Aplicación de escritorio: cabeceras fijas, datos con scroll interno, sin scroll de página |

Paletas oficiales (una por pieza; nunca mezcladas):

| Variante | Principal | Secundario | Fondo | Uso |
|---|---|---|---|---|
| Verde y morado | `#10963F` | `#8B5CF6` | `#E4F5EA` | Por defecto, fondo claro |
| Borgoña y azul eléctrico | `#B8325A` | `#3D66FF` | `#F4E8D8` | Variante |
| Gris y naranja | `#8F949B` | `#F26D12` | `#0F2F3A` | Variante |
| Carbón y amarillo neón | `#6C7077` | `#D6EB0A` | `#161442` | Variante de fondo oscuro |
| Malva y lima | `#8A7290` | `#9DD62B` | `#2D1F36` | Variante de fondo oscuro |

En cada paleta, el éxito es el principal, la info el secundario, el aviso un escalón del secundario y el peligro el tinta más oscuro de ese mismo fondo. El texto de la píldora dice el estado: el color no es el único aviso. Hover del principal: unos 15 % más oscuro en temas claros y más claro en temas oscuros, para que se distinga del fondo. Texto sobre el principal: blanco si el principal es oscuro; tinta del fondo si el principal es claro.

Tema por defecto (`:root`, verde y morado):

| Token | Valor |
|---|---|
| Primario / hover / texto sobre primario | `#10963F` / `#0C7A32` / `#FFFFFF` |
| Fondo / elevado / elevado 2 / borde | `#E4F5EA` / `#FFFFFF` / `#F4FBF6` / `#C5DECE` |
| Texto / texto atenuado | `#14261C` / `#4E6B59` |
| Éxito / info / aviso / peligro | `#10963F` / `#8B5CF6` / `#5C3D9E` / `#083D1A` |
| Acento | `#8B5CF6` |
| Sombra | `0 8px 24px rgb(20 38 28 / 0.12)` |

Tema oscuro (`data-theme="malva"`):

| Token | Valor |
|---|---|
| Primario / hover / texto sobre primario | `#8A7290` / `#74607A` / `#1A121C` |
| Fondo / elevado / elevado 2 / borde | `#2D1F36` / `#3A2946` / `#463352` / `#5C4A66` |
| Texto / texto atenuado | `#F4F0E8` / `#C4B6C8` |
| Éxito / info / aviso / peligro | `#9DD62B` / `#C4B0CA` / `#C6E86A` / `#1A121C` |
| Acento | `#9DD62B` |
| Sombra | `0 8px 24px rgb(0 0 0 / 0.45)` |

Variantes definidas, sin activar:

| Tema | `data-theme` | Principal / hover / contraste | Fondo | Secundario | Texto |
|---|---|---|---|---|---|
| Borgoña y azul eléctrico | `borgona` | `#B8325A` / `#9A294B` / `#FFFFFF` | `#F4E8D8` | `#3D66FF` | `#2A1A14` |
| Gris y naranja | `gris` | `#8F949B` / `#A7ABB1` / `#0F2F3A` | `#0F2F3A` | `#F26D12` | `#F4F0E8` |
| Carbón y amarillo neón | `carbon` | `#6C7077` / `#858990` / `#161442` | `#161442` | `#D6EB0A` | `#F4F0E8` |

## Voz e idiomas

Español de España, tratamiento de tú. Cuando habla la marca, primera persona del singular («me encargo», «te lo configuro»): nunca un «nosotros» de agencia. Tono técnico y cercano, sin jerga si no se explica, y orientado a quitarle al cliente la preocupación técnica. No hay segundo idioma en el manual. Normas de textos en `.cursor/rules/frontend/textos-voz.mdc` (y en la regla `i18n.mdc` de la tecnología del front).
