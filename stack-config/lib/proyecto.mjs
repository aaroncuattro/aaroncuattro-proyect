// Datos del proyecto (stack.json), sustitución de marcadores y bloques <!-- stack:… --> generados.
import { TECHS, ZONAS, SLUG, fail } from './comun.mjs';

// La versión de la biblioteca de CI/CD no se guarda: la escribe su asistente en los workflows de cada
// repo hijo (siempre la última release). Aquí solo se nombra el repo: <organización>/github-actions-library.
const repoBiblioteca = (stack) => `${stack.organizacion || '[RELLENAR: organización]'}/github-actions-library`;

// Valores por defecto de la biblioteca de CI/CD (asistente): runtimes y gestor de paquetes.
export const VERSIONES_BIBLIOTECA = { node: '22', python: '3.12', php: '8.3', postgres: '16', angular: '21' };
export const GESTORES = { node: ['npm', 'pnpm', 'yarn', 'bun'], python: ['pip', 'uv', 'poetry'] };
// Versiones que se preguntan: runtimes y framework de cada tecnología usada.
const VERSION_ETIQUETA = {
  node: 'Node', python: 'Python', php: 'PHP', postgres: 'PostgreSQL',
  angular: 'Angular', react: 'React', vue: 'Vue', laravel: 'Laravel', flask: 'Flask', fastapi: 'FastAPI',
};

export function stackVacio() {
  return {
    plantilla: { version: '' },
    proyecto: '',
    nombre: '',
    organizacion: '',
    prefijo: '',
    hosts: { pre: '', pro: '' },
    zonaHoraria: '',
    versiones: {},
    gestores: {},
    repos: [],
  };
}
// Une lo guardado con los campos nuevos (proyectos creados con una versión anterior de la plantilla).
export function cargarStack(saved) {
  const s = { ...stackVacio(), ...saved };
  s.plantilla = { ...stackVacio().plantilla, ...(saved.plantilla ?? {}) };
  s.hosts = { pre: '', pro: '', ...(saved.hosts ?? {}) };
  delete s.biblioteca; // campo de versiones anteriores de la plantilla: ya no se usa
  s.versiones = { ...(saved.versiones ?? {}) };
  s.gestores = { ...(saved.gestores ?? {}) };
  s.repos = Array.isArray(saved.repos) ? saved.repos : [];
  return s;
}
export const iniciado = (stack) => Boolean(stack.proyecto);
// Orden fijo de las claves al guardar stack.json.
export function serializarStack(stack) {
  const { plantilla, proyecto, nombre, organizacion, prefijo, hosts, zonaHoraria, versiones, gestores, repos } = stack;
  return `${JSON.stringify({ plantilla, proyecto, nombre, organizacion, prefijo, hosts, zonaHoraria, versiones, gestores, repos }, null, 2)}\n`;
}

// Versiones que tiene sentido preguntar para el stack actual (runtimes de las tecnologías usadas + frameworks).
export function versionesRelevantes(stack) {
  const claves = new Set(['postgres']);
  for (const repo of stack.repos) {
    claves.add(TECHS[repo.tech].runtime);
    claves.add(repo.tech === 'nodejs' ? 'node' : repo.tech);
  }
  return [...claves].filter((k) => VERSION_ETIQUETA[k]);
}
export function gestoresRelevantes(stack) {
  const out = new Set();
  for (const repo of stack.repos) {
    const rt = TECHS[repo.tech].runtime;
    if (GESTORES[rt]) out.add(rt);
  }
  return [...out];
}

// Aplica los valores por defecto de la biblioteca a lo que siga vacío (no pisa nada).
export function completarPorDefecto(stack) {
  if (!stack.prefijo && stack.proyecto) stack.prefijo = stack.proyecto.replace(/-/g, '');
  if (!stack.zonaHoraria) stack.zonaHoraria = 'Europe/Madrid';
  for (const k of versionesRelevantes(stack)) if (!stack.versiones[k] && VERSIONES_BIBLIOTECA[k]) stack.versiones[k] = VERSIONES_BIBLIOTECA[k];
  for (const k of gestoresRelevantes(stack)) if (!stack.gestores[k]) stack.gestores[k] = GESTORES[k][0];
}

export function validarProyecto(stack) {
  if (stack.prefijo && !/^[a-z][a-z0-9]*$/.test(stack.prefijo)) fail('el prefijo CSS tiene que ser minúsculas y números, empezando por letra (p. ej. acme).');
  if (stack.organizacion && !/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(stack.organizacion)) fail('la organización de GitHub solo admite letras, números y guiones.');
  for (const [ent, host] of Object.entries(stack.hosts)) {
    if (host && !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) fail(`host ${ent.toUpperCase()} «${host}»: solo el dominio (sin https:// ni ruta).`);
  }
  for (const [k, v] of Object.entries(stack.gestores)) {
    if (GESTORES[k] && !GESTORES[k].includes(v)) fail(`gestor de ${k} «${v}»: usa ${GESTORES[k].join(', ')}.`);
  }
}

// Preguntas del arranque del proyecto (modo interactivo). `ask(pregunta, porDefecto)`.
export async function preguntarProyecto(stack, ask) {
  console.log('\nDatos del proyecto (Enter acepta el valor entre corchetes; vacío deja [RELLENAR]).');
  stack.organizacion = await ask('Organización de GitHub dueña de los repos y de la biblioteca', stack.organizacion);
  stack.hosts.pre = await ask('Host público de PRE (solo dominio)', stack.hosts.pre);
  stack.hosts.pro = await ask('Host público de PRO (solo dominio)', stack.hosts.pro);
  stack.prefijo = await ask('Prefijo CSS de clases y componentes (.<prefijo>-btn-primary, app-<prefijo>-modal)', stack.prefijo || stack.proyecto.replace(/-/g, ''));
  stack.zonaHoraria = await ask('Zona horaria del proyecto', stack.zonaHoraria || 'Europe/Madrid');
}
export async function preguntarVersiones(stack, ask) {
  for (const k of versionesRelevantes(stack)) {
    stack.versiones[k] = await ask(`Versión de ${VERSION_ETIQUETA[k]}`, stack.versiones[k] || VERSIONES_BIBLIOTECA[k] || '');
  }
  for (const k of gestoresRelevantes(stack)) {
    stack.gestores[k] = await ask(`Gestor de paquetes de ${k === 'node' ? 'Node' : 'Python'} (${GESTORES[k].join(', ')})`, stack.gestores[k] || GESTORES[k][0]);
  }
}

// ---------- sustitución de marcadores ----------
// Pares [marcador, valor] y reglas por expresión regular; solo los que tienen valor.
export function sustituciones(stack) {
  const pares = [];
  const add = (marca, valor) => {
    if (valor) pares.push([marca, valor]);
  };
  add('[RELLENAR: Nombre del proyecto]', stack.nombre);
  add('[Nombre del proyecto]', stack.nombre);
  add('[RELLENAR: proyecto]', stack.proyecto);
  add('<proyecto>', stack.proyecto);
  add('<prefijo>', stack.prefijo);
  add('[RELLENAR: organización de GitHub]', stack.organizacion);
  add('[RELLENAR: organización]', stack.organizacion);
  add('[RELLENAR: host PRE]', stack.hosts.pre);
  add('[RELLENAR: host PRO]', stack.hosts.pro);
  add('[RELLENAR: p. ej. Europe/Madrid]', stack.zonaHoraria);
  add('[RELLENAR: npm | pnpm | yarn | bun]', stack.gestores.node);
  add('[RELLENAR: pip | uv | poetry]', stack.gestores.python);
  const versiones = Object.entries(VERSION_ETIQUETA)
    .filter(([k]) => stack.versiones[k])
    .map(([k, etiqueta]) => [new RegExp(`\\b${etiqueta.replace('.', '\\.')} \\[RELLENAR versión\\]`, 'g'), `${etiqueta} ${stack.versiones[k]}`]);
  if (stack.versiones.postgres) versiones.push([/postgres:\[RELLENAR versión\]/g, `postgres:${stack.versiones.postgres}`]);
  return { pares, regex: versiones };
}
export function sustituir(text, subs) {
  let out = text;
  for (const [marca, valor] of subs.pares) out = out.split(marca).join(valor);
  for (const [re, valor] of subs.regex) out = out.replace(re, valor);
  return out;
}

// ---------- tablas generadas ----------
// Celdas de una fila de tabla markdown (respeta `\|`).
function celdas(linea) {
  return linea.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
}
const fila = (cells) => `| ${cells.join(' | ')} |`;
// Regenera las filas de una tabla conservando lo que una persona ya rellenó: en una fila con la misma
// clave (columna `clave`), una celda generada con [RELLENAR] se queda con el valor anterior.
export function fusionarTabla(anterior, cabecera, filas, clave = 0) {
  const previas = new Map();
  for (const linea of (anterior ?? '').split('\n')) {
    if (!linea.trim().startsWith('|') || /^\|[\s:|-]+\|$/.test(linea.trim())) continue;
    const c = celdas(linea);
    previas.set(c[clave], c);
  }
  const out = filas.map((cells) => {
    const previa = previas.get(cells[clave]);
    if (!previa) return fila(cells);
    return fila(cells.map((cell, i) => (cell.includes('[RELLENAR') && previa[i] && !previa[i].includes('[RELLENAR') ? previa[i] : cell)));
  });
  return [fila(cabecera), `|${cabecera.map(() => '---').join('|')}|`, ...out].join('\n');
}
export function leerBloque(text, name) {
  const m = text.match(new RegExp(`<!-- stack:${name} -->\\n([\\s\\S]*?)<!-- /stack:${name} -->`));
  return m ? m[1] : null;
}
export function reemplazarBloque(text, name, body) {
  const re = new RegExp(`(<!-- stack:${name} -->\\n)[\\s\\S]*?(<!-- /stack:${name} -->)`);
  if (!re.test(text)) return null;
  return text.replace(re, (_, a, b) => `${a}${body}\n${b}`);
}

const porZona = (repos) => ZONAS.flatMap((zona) => repos.filter((r) => r.zona === zona));
const R = (v) => v || '[RELLENAR]';
const ver = (stack, k) => stack.versiones[k] || '[RELLENAR versión]';

// Tablas de cada archivo de contexto: nombre del bloque → función (stack, varsDe, anterior) → texto.
// `varsDe(repo)` da servicio, id, prefijo, bd y puerto local de cada repo (configurar.mjs).
export function tablasDe(stack, varsDe) {
  const p = stack.proyecto;
  const backs = stack.repos.filter((r) => r.zona === 'backend');
  const fronts = stack.repos.filter((r) => r.zona === 'frontend');
  const clave = (r) => varsDe(r).id.toUpperCase().replace(/-/g, '_');
  return {
    '01-stack.md': {
      repos: (prev) => fusionarTabla(prev, ['Repo', 'Tecnología', 'Reglas'], porZona(stack.repos).map((r) => [
        `\`${r.zona}/${r.nombre}\`${r.identidad ? ' (identidad)' : ''}`,
        TECHS[r.tech].nombre,
        r.zona === 'frontend'
          ? `\`.cursor/rules/frontend/${r.tech}/\` + comunes`
          : `\`.cursor/rules/backend/${r.tech}/\`${TECHS[r.tech].grupo ? ` + \`${TECHS[r.tech].grupo}/\`` : ''} + comunes`,
      ])),
    },
    '02-repositorios.md': {
      repos: (prev) => fusionarTabla(prev, ['Ruta', 'Tipo', 'Propósito', 'Edita', 'Guía'], [
        ...porZona(stack.repos).map((r) => [
          `\`${r.zona}/${r.nombre}\``,
          `${r.zona === 'frontend' ? 'SPA' : 'API'} ${TECHS[r.tech].nombre}`,
          r.identidad ? `Identidad: sesión, usuarios, roles y permisos. Dueño de \`${p}-auth\`` : '[RELLENAR]',
          r.zona === 'frontend' ? 'Brigada Skip' : 'Brigada Toye (esquema: Lipton)',
          `\`${r.zona === 'frontend' ? 'frontend/config-repos-front' : 'backend/config-repos-back'}/AGENTS.${r.nombre}.md\``,
        ]),
        [`\`backend/${p}-db\``, 'Componente `db` del stack', 'PostgreSQL, SQL de primer arranque en `db/`, fixture `fixtures/postgres-dev/`. Sin lógica de app', 'Alférez Buck; Lipton revisa el SQL', `\`backend/config-repos-back/AGENTS.${p}-db.md\``],
        [`\`backend/${p}-gateway\``, 'Componente `gateway` del stack', 'nginx, `deploy/gateway.conf`; único componente publicado en el host. Sin lógica de app', 'Alférez Buck; Wild Bill revisa el mapa', `\`backend/config-repos-back/AGENTS.${p}-gateway.md\``],
      ]),
    },
    '00-descripcion.md': {
      piezas: (prev) => fusionarTabla(prev, ['Pieza', 'Repo', 'Rol'], [
        ...fronts.map((r) => [`Front (${TECHS[r.tech].nombre})`, `\`frontend/${r.nombre}\``, `${TECHS[r.tech].nombre} ${ver(stack, r.tech)}. [RELLENAR: para quién]`]),
        ...backs.map((r) => (r.identidad
          ? ['Identidad', `\`backend/${r.nombre}\``, `${TECHS[r.tech].nombre}. Identidad, sesión, usuarios, roles${r.tech === 'laravel' ? ', permisos y menú' : ' y permisos'}. BD \`${varsDe(r).bd}\``]
          : ['Dominio', `\`backend/${r.nombre}\``, `${TECHS[r.tech].nombre}. [RELLENAR]. BD \`${varsDe(r).bd}\``])),
        ['Base de datos', `\`backend/${p}-db\``, `PostgreSQL ${ver(stack, 'postgres')} del producto, SQL de primer arranque, fixture de CI. Sin lógica de app`],
        ['Gateway', `\`backend/${p}-gateway\``, 'nginx (`deploy/gateway.conf`), único componente publicado en el host. Sin lógica de app'],
      ], 1),
      identificadores: () => [
        fusionarTabla(null, ['Marcador', 'Qué es', 'Valor'], [
          ['`[Nombre del proyecto]`', 'Nombre legible del producto', R(stack.nombre)],
          ['`<proyecto>`', 'Slug: repos (`<proyecto>-service-auth`, `<proyecto>-db`), BD (`<proyecto>-auth`), producto del stack y carpeta del servidor (`/opt/docker/<proyecto>/`)', p ? `\`${p}\`` : '[RELLENAR]'],
          ['`<prefijo>`', 'Prefijo de clases y variables CSS (`.<prefijo>-btn-primary`, `--<prefijo>-primary`), componentes compartidos (`app-<prefijo>-modal`) y claves de almacenamiento del navegador', stack.prefijo ? `\`${stack.prefijo}\`` : '[RELLENAR]'],
          ['Organización de GitHub', 'Dueña de los repos del proyecto y de la biblioteca de CI/CD', stack.organizacion ? `\`${stack.organizacion}\`` : '[RELLENAR]'],
          ['Host PRE / PRO', 'Dominio público HTTPS de cada entorno', `${R(stack.hosts.pre)} / ${R(stack.hosts.pro)}`],
          ['Red Compose', 'La crea el despliegue', p ? `\`${p}_default\`` : '[RELLENAR]'],
          ['Biblioteca CI/CD', `\`${repoBiblioteca(stack)}\``, 'Siempre la última release: la referencia de versión la escribe su asistente en los workflows de cada repo hijo'],
          ['Zona horaria', '`TZ` de servicios y BD', R(stack.zonaHoraria)],
        ]),
        '',
        `Prefijos públicos de los backends, que el gateway reescribe a \`/api\`: ${backs.length > 0 ? backs.map((r) => `\`${varsDe(r).prefijo}\``).join(', ') : '`/service-auth`, `/service-[RELLENAR]`'} (uso de cada uno en \`08-contratos.md\`).`,
      ].join('\n'), // documenta los marcadores: quedan literales (--verificar no mira este bloque)
    },
    '08-contratos.md': {
      prefijos: (prev) => fusionarTabla(prev, ['Prefijo del front', 'Destino', 'Uso'], backs.map((r) => [
        `\`${varsDe(r).prefijo}/…\``,
        `\`/api/…\` de \`${r.nombre}\``,
        r.identidad ? `Sesión${r.tech === 'laravel' ? ' SAML' : ''}, usuario, menú y administración de identidad` : '[RELLENAR]',
      ])),
    },
    '14-stack-despliegue.md': {
      componentes: (prev) => fusionarTabla(prev, ['Componente', 'Repo', 'Carpeta', 'En la red', 'Salud'], [
        ['`db`', `\`${p}-db\``, `\`/opt/docker/${p}/db/\``, '`db:5432` (host: solo `127.0.0.1:5432`)', '`pg_isready`'],
        ['`gateway`', `\`${p}-gateway\``, `\`/opt/docker/${p}/gateway/\``, 'Publica `bind_address:published_port` («Entornos»)', '`/gateway-health`'],
        ...porZona(stack.repos).map((r) => {
          const s = varsDe(r).servicio;
          return [`\`${s}\``, `\`${r.nombre}\``, `\`/opt/docker/${p}/${s}/\``, `\`${s}:${TECHS[r.tech].interno}\``, r.zona === 'frontend' ? '`/health` (nginx del scaffold)' : '`/api/health`'];
        }),
      ]),
      mapa: (prev) => fusionarTabla(prev, ['Ruta pública', 'Destino', 'Reescritura'], [
        ...fronts.map((r, i) => [i === 0 ? '`/` y resto de la SPA' : `[RELLENAR: ruta de ${r.nombre}]`, `\`${varsDe(r).servicio}:${TECHS[r.tech].interno}\``, 'Ninguna']),
        ...backs.map((r) => [`\`${varsDe(r).prefijo}/<resto>\``, `\`${varsDe(r).servicio}:${TECHS[r.tech].interno}\``, '→ `/api/<resto>` con la query']),
        ['`/service-*/health`', '—', '`404`'],
      ]),
      entornos: (prev) => fusionarTabla(prev, ['Entorno', 'Biblioteca', 'Host público', 'Servidor (SSH)', '`bind_address`', '`published_port`', 'Despliega'], [
        ['PRE', '`pre`', R(stack.hosts.pre), '[RELLENAR: host:puerto]', '[RELLENAR]', '[RELLENAR]', 'Al fusionar en `develop`'],
        ['PRO', '`pro`', R(stack.hosts.pro), '[RELLENAR: host:puerto]', '[RELLENAR]', '[RELLENAR]', 'Al fusionar `develop`→`main`; Run workflow solo con commits de `main` (`restricted: true`)'],
      ]),
    },
    '15-guia-secretos-env.md': {
      env: (prev) => fusionarTabla(prev, ['Repo', 'Variables'], [
        [`\`${p}-db\``, `\`POSTGRES_PASSWORD\` (superusuario) y una contraseña por rol de servicio: ${backs.length > 0 ? backs.map((r) => `\`POSTGRES_${clave(r)}_PASSWORD\``).join(', ') : '`POSTGRES_[RELLENAR]_PASSWORD`'} (solo se usan en el primer arranque)`],
        ...backs.map((r) => [`\`${r.nombre}\``, variablesEnv(r, varsDe(r), stack)]),
      ]),
      asistente: (prev) => fusionarTabla(prev, ['Repo', 'Tipo', 'Producto / servicio', 'Notas'], [
        [`\`${p}-db\``, 'Base de datos del stack', `\`${p}\` / \`db\``, 'Scripts de primer arranque en `db/`'],
        [`\`${p}-gateway\``, 'Gateway del stack', `\`${p}\` / \`gateway\``, '`published_port` de «Entornos»; mapa en `deploy/gateway.conf`'],
        ...porZona(stack.repos).map((r) => [
          `\`${r.nombre}\``,
          `${r.zona === 'frontend' ? 'Frontend' : 'Backend'} ${TECHS[r.tech].nombre}`,
          `\`${p}\` / \`${varsDe(r).servicio}\``,
          r.zona === 'frontend'
            ? 'Por gateway, sin publish ni secreto de entorno'
            : `Puerto interno ${TECHS[r.tech].interno}; arranque y salud \`/api/health\` de \`14-stack-despliegue.md\``,
        ]),
      ]),
    },
  };
}
function variablesEnv(repo, vars, stack) {
  const tz = stack.zonaHoraria ? `\`TZ=${stack.zonaHoraria}\`` : '`TZ`';
  if (repo.tech === 'laravel') {
    const comunes = `\`APP_*\`, \`DB_CONNECTION=pgsql\`, \`DB_HOST=db\`, \`DB_PORT=5432\`, \`DB_DATABASE=${vars.bd}\`, \`DB_USERNAME=${vars.usuarioBd}\`, \`DB_PASSWORD\`, \`DB_COMPARTIDA=false\`, ${tz}`;
    return repo.identidad
      ? `${comunes}, claves de Passport, \`SAML_TENANT_KEY\`, \`FRONTEND_URLS\`, \`ADMIN_GLOBAL_EMAIL\`, [RELLENAR]`
      : `${comunes}, conexión de solo lectura a auth (\`DB_AUTH_*\`), \`PASSPORT_PUBLIC_KEY\`, [RELLENAR]`;
  }
  const extra = repo.tech === 'flask' ? ', `FLASK_DEBUG=0`' : '';
  const base = `\`POSTGRES_HOST=db\`, \`POSTGRES_PORT=5432\`, \`POSTGRES_DB=${vars.bd}\`, \`POSTGRES_USER=${vars.usuarioBd}\`, \`POSTGRES_PASSWORD\`, \`SESSION_SECURE=1\`${extra}, ${tz}, \`DB_COMPARTIDA=false\``;
  return repo.identidad ? `${base}, \`ADMIN_USER\`, \`ADMIN_PASSWORD\`, [RELLENAR]` : `${base}, [RELLENAR]`;
}
