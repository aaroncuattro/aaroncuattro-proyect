#!/usr/bin/env node
// Configura el proyecto: sus datos y la tecnología de cada repo hijo.
//
//   node stack-config/configurar.mjs                 asistente (pregunta lo que falta)
//   node stack-config/configurar.mjs --proyecto acme --nombre "Acme" --organizacion acme-org \
//        --host-pre pre.acme.com --host-pro acme.com --prefijo acme \
//        --front acme-web:react --back acme-service-auth:fastapi:identidad --yes      sin preguntas
//   --inicio            vuelve a preguntar los datos del proyecto (organización, hosts, prefijo, versiones)
//   --version <clave>=<v>  versión (node, python, php, postgres, angular, react, vue, laravel, flask, fastapi)
//   --gestor-node <npm|pnpm|yarn|bun>  --gestor-python <pip|uv|poetry>  --zona-horaria <tz>
//   --quitar <repo>     quita un repo (repetible)
//   --pendientes        lista los [RELLENAR] que quedan, por archivo
//   --verificar         comprueba la configuración (referencias, frontmatter, globs, JSON, scripts, marcadores)
//   --aplicar           vuelve a aplicar stack.json tal cual, sin preguntas (tras editarlo o actualizar)
//   --actualizar <remoto, clon o URL de la plantilla> [--desde <versión o commit>] [--rama <rama>]
//                       trae las mejoras de la plantilla sin pisar los datos del proyecto
//   --dry-run           muestra el plan sin escribir nada
//   --yes               no pide confirmación antes de retirar tecnologías al catálogo
//
// Hace, a partir de stack-config/stack.json (y de lo que se le pase o conteste):
//   1. Guarda los datos del proyecto y sustituye sus marcadores (<proyecto>, <prefijo>, organización, hosts,
//      versiones…) en la configuración del repo padre; rellena las tablas <!-- stack:… --> del contexto.
//   2. Genera las guías AGENTS.<repo>.md (y las de <proyecto>-db y <proyecto>-gateway); no pisa las que existen.
//   3. Retira a stack-config/catalogo/ las reglas, el contexto y los bloques <!-- tech:… --> de las
//      tecnologías que no usa ningún repo; vuelven solos si se añade un repo que las use.
//   4. Limita los globs de las reglas de cada tecnología a las carpetas de sus repos.
//   5. Añade a local-dev/services.json la entrada local de cada repo nuevo.
// No clona repos: se clonan a mano en frontend/ y backend/.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import {
  root, P, STACK_FILE, GLOBS_FILE, CATALOGO, BLOQUES_FILE, SERVICES_FILE, TECHS, ZONAS, GRUPOS, SLUG,
  read, rel, fail, readJson, walk, docsDelPadre, esPlantillaGenerica, keepSet, pruneTech, reinsertBlocks,
  GLOBS_LINE, readGlobs, scopeGlobs, reposDe,
} from './lib/comun.mjs';
import {
  cargarStack, iniciado, serializarStack, completarPorDefecto, validarProyecto, preguntarProyecto,
  preguntarVersiones, sustituciones, sustituir, tablasDe, leerBloque, reemplazarBloque,
} from './lib/proyecto.mjs';

// ---------- argumentos ----------
function parseArgs(argv) {
  const args = { front: [], back: [], quitar: [], versiones: {}, yes: false, dryRun: false, help: false };
  const sencillos = {
    '--proyecto': 'proyecto', '--nombre': 'nombre', '--organizacion': 'organizacion', '--prefijo': 'prefijo',
    '--host-pre': 'hostPre', '--host-pro': 'hostPro', '--zona-horaria': 'zonaHoraria',
    '--gestor-node': 'gestorNode', '--gestor-python': 'gestorPython', '--actualizar': 'actualizar', '--desde': 'desde', '--rama': 'rama',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const value = () => {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) fail(`${arg} necesita un valor.`);
      i += 1;
      return next;
    };
    if (sencillos[arg]) args[sencillos[arg]] = value();
    else if (arg === '--front') args.front.push(value());
    else if (arg === '--back') args.back.push(value());
    else if (arg === '--quitar') args.quitar.push(value());
    else if (arg === '--version') {
      const [k, v] = value().split('=');
      if (!k || !v) fail('--version va como clave=valor (p. ej. --version angular=21).');
      args.versiones[k.trim()] = v.trim();
    } else if (arg === '--inicio') args.inicio = true;
    else if (arg === '--aplicar') args.aplicar = true;
    else if (arg === '--pendientes') args.pendientes = true;
    else if (arg === '--verificar') args.verificar = true;
    else if (arg === '--yes') args.yes = true;
    else if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else fail(`argumento desconocido: ${arg}`);
  }
  return args;
}

function repoFromSpec(spec, zona) {
  const [nombre, tech, extra] = spec.split(':').map((part) => part.trim());
  if (!nombre || !tech) fail(`«${spec}»: usa repo:tecnologia${zona === 'backend' ? '[:identidad]' : ''}.`);
  if (extra && (zona !== 'backend' || extra !== 'identidad')) fail(`«${spec}»: el tercer campo solo puede ser «identidad» (backend).`);
  const repo = { zona, nombre, tech };
  if (extra === 'identidad') repo.identidad = true;
  return repo;
}

function validate(stack) {
  if (!SLUG.test(stack.proyecto ?? '')) fail('el proyecto tiene que ser un slug en minúsculas con guiones (p. ej. acme).');
  if (!stack.nombre || typeof stack.nombre !== 'string') fail('falta el nombre legible del proyecto (--nombre).');
  const seen = new Set();
  let identidad = 0;
  for (const repo of stack.repos) {
    if (!ZONAS.includes(repo.zona)) fail(`${repo.nombre}: zona «${repo.zona}» desconocida.`);
    if (!SLUG.test(repo.nombre)) fail(`«${repo.nombre}» no es un nombre de repo válido (minúsculas, números y guiones).`);
    const tech = TECHS[repo.tech];
    if (!tech) fail(`${repo.nombre}: tecnología «${repo.tech}» desconocida. Válidas: ${Object.keys(TECHS).join(', ')}.`);
    if (tech.zona !== repo.zona) fail(`${repo.nombre}: «${repo.tech}» es de ${tech.zona}, no de ${repo.zona}.`);
    if (seen.has(repo.nombre)) fail(`repo repetido: ${repo.nombre}.`);
    if ([`${stack.proyecto}-db`, `${stack.proyecto}-gateway`].includes(repo.nombre)) fail(`${repo.nombre} es un componente del stack (db o gateway), no un repo de app.`);
    seen.add(repo.nombre);
    if (repo.identidad) identidad += 1;
  }
  if (identidad > 1) fail('solo puede haber un servicio de identidad.');
  validarProyecto(stack);
}

async function interactive(stack, preguntarDatos) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (question, fallback = '') => {
    const answer = (await rl.question(fallback ? `${question} [${fallback}]: ` : `${question}: `)).trim();
    return answer || fallback;
  };
  console.log('Configuración del proyecto. Tecnologías de front: angular, react, vue. De back: laravel, flask, fastapi, nodejs.');
  stack.proyecto = await ask('Slug del proyecto (minúsculas y guiones)', stack.proyecto);
  stack.nombre = await ask('Nombre legible del proyecto', stack.nombre);
  if (preguntarDatos) await preguntarProyecto(stack, ask);
  if (stack.repos.length > 0) console.log(`Repos ya configurados: ${stack.repos.map((r) => `${r.nombre} (${r.tech})`).join(', ')}`);
  const antes = stack.repos.length;
  for (const zona of ZONAS) {
    for (;;) {
      const spec = await ask(`Repo de ${zona} nuevo como nombre:tecnologia (vacío para terminar)`);
      if (!spec) break;
      stack.repos.push(repoFromSpec(spec, zona));
    }
  }
  const backs = stack.repos.filter((r) => r.zona === 'backend');
  if (backs.length > 0 && !backs.some((r) => r.identidad)) {
    const elegido = await ask(`Servicio de identidad (${backs.map((r) => r.nombre).join(', ')}; vacío si no hay)`);
    const repo = backs.find((r) => r.nombre === elegido);
    if (elegido && !repo) fail(`${elegido} no es un repo de backend configurado.`);
    if (repo) repo.identidad = true;
  }
  if (preguntarDatos || stack.repos.length > antes) await preguntarVersiones(stack, ask);
  rl.close();
}

async function confirm(message) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`${message} (s/N): `)).trim().toLowerCase();
  rl.close();
  return answer === 's' || answer === 'si' || answer === 'sí';
}

// ---------- plantillas de guía ----------
function sections(markdown) {
  const out = {};
  const parts = markdown.split(/^## (.+)$/m);
  for (let i = 1; i < parts.length; i += 2) out[parts[i].trim()] = parts[i + 1].trim();
  return out;
}
function renderGuide(template, vars, secs, identidad, keep, subs) {
  let text = template.replace(/<!-- plantilla -->[\s\S]*?<!-- \/plantilla -->\n*/g, '');
  text = text.replace(/\{\{#identidad\}\}\n?([\s\S]*?)\{\{\/identidad\}\}\n?/g, (_, body) => (identidad ? body : ''));
  text = text.replace(/\{\{\^identidad\}\}\n?([\s\S]*?)\{\{\/identidad\}\}\n?/g, (_, body) => (identidad ? '' : body));
  const missing = [];
  text = text.replace(/\{\{seccion:([^}]+)\}\}/g, (_, name) => {
    const value = (identidad && secs[`${name} (identidad)`]) || secs[name];
    if (value === undefined) {
      missing.push(name);
      return '';
    }
    return value;
  });
  text = text.replace(/\{\{(\w+)\}\}/g, (all, key) => (vars[key] !== undefined ? String(vars[key]) : all));
  return { text: `${sustituir(pruneTech(text, keep), subs).trim()}\n`, missing };
}

// ---------- servicios locales ----------
function shortName(stack, repo) {
  return repo.nombre.startsWith(`${stack.proyecto}-`) ? repo.nombre.slice(stack.proyecto.length + 1) : repo.nombre;
}
function repoVars(stack, repo, puerto) {
  const servicio = shortName(stack, repo);
  const corto = servicio.replace(/^service-/, '');
  const id = repo.identidad ? 'auth' : corto;
  return {
    repo: repo.nombre,
    proyecto: stack.proyecto,
    nombre: stack.nombre,
    tech: repo.tech,
    techNombre: TECHS[repo.tech].nombre,
    servicio,
    prefijo: `/${servicio}`,
    id,
    puerto,
    bd: `${stack.proyecto}-${repo.identidad ? 'auth' : corto}`,
    usuarioBd: `${stack.proyecto}_${(repo.identidad ? 'auth' : corto).replace(/-/g, '_')}`,
  };
}
function serviceEntry(stack, repo, vars) {
  const tech = repo.tech;
  const port = vars.puerto;
  if (repo.zona === 'frontend') {
    const serveArgs = tech === 'angular'
      ? ['serve', '--ssl', '--host', '127.0.0.1', '--port', String(port)]
      : ['--host', '127.0.0.1', '--port', String(port), '--strictPort'];
    return { id: vars.id, runtime: tech, path: `frontend/${repo.nombre}`, port, needsDevProxy: true, serveArgs };
  }
  const clave = vars.id.toUpperCase().replace(/-/g, '_');
  const base = {
    id: vars.id,
    runtime: tech,
    path: `backend/${repo.nombre}`,
    port,
    prefix: vars.prefijo,
    localTarget: `http://127.0.0.1:${port}/api`,
    preTarget: `https://${stack.hosts.pre || '[RELLENAR: host PRE]'}${vars.prefijo}`,
  };
  if (tech === 'fastapi') base.entry = 'main:app';
  if (tech === 'nodejs') base.entry = 'src/server.js';
  const tz = stack.zonaHoraria ? { TZ: stack.zonaHoraria } : {};
  if (tech === 'laravel') {
    return {
      ...base,
      envDefaults: { DB_CONNECTION: 'pgsql', DB_DATABASE: vars.bd, DB_USERNAME: vars.usuarioBd, ...tz },
      secretEnv: { DB_PASSWORD: [`${clave}_POSTGRES_PASSWORD`, `POSTGRES_${clave}_PASSWORD`, 'POSTGRES_PASSWORD'] },
      requiredEnv: ['DB_DATABASE', 'DB_USERNAME', 'DB_PASSWORD'],
    };
  }
  const envDefaults = { POSTGRES_DB: vars.bd, POSTGRES_USER: vars.usuarioBd, SESSION_SECURE: '1', ...tz };
  const secretEnv = { POSTGRES_PASSWORD: [`${clave}_POSTGRES_PASSWORD`, `POSTGRES_${clave}_PASSWORD`, 'POSTGRES_PASSWORD'] };
  const requiredEnv = ['POSTGRES_USER', 'POSTGRES_DB', 'POSTGRES_PASSWORD'];
  if (repo.identidad) {
    secretEnv.ADMIN_USER = ['ADMIN_USER'];
    secretEnv.ADMIN_PASSWORD = ['ADMIN_PASSWORD'];
    requiredEnv.push('ADMIN_USER', 'ADMIN_PASSWORD');
  }
  return { ...base, envDefaults, secretEnv, requiredEnv };
}

// ---------- plan ----------
export function buildPlan(stack, quitados = []) {
  const plan = { writes: new Map(), deletes: [], notes: [], restored: [], retired: [], missing: [] };
  const zonasConRepos = new Set(stack.repos.map((r) => r.zona));
  const keep = keepSet(stack.repos);
  const subs = sustituciones(stack);
  for (const zona of ZONAS) if (!zonasConRepos.has(zona)) plan.notes.push(`Sin repos de ${zona}: se conservan todas sus tecnologías.`);

  // 1. Material de cada tecnología: en .cursor/ si se usa, en stack-config/catalogo/ si no.
  //    Al retirar se guardan las reglas con sus globs base; al volver se limitan otra vez (paso 5).
  const base = readJson(GLOBS_FILE, {});
  const ruleSets = new Map(); // nombre → [{ file (destino en .cursor), content }]
  for (const zona of ZONAS) {
    const nombres = [
      ...Object.entries(TECHS).filter(([, d]) => d.zona === zona).map(([t]) => t),
      ...Object.entries(GRUPOS).filter(([, d]) => d.zona === zona).map(([g]) => g),
    ];
    for (const name of nombres) {
      const activo = P('.cursor', 'rules', zona, name);
      const archivado = path.join(CATALOGO, 'rules', zona, name);
      if (keep.has(name)) {
        if (existsSync(activo)) {
          ruleSets.set(name, walk(activo, (f) => f.endsWith('.mdc')).map((file) => ({ file, content: read(file) })));
        } else if (existsSync(archivado)) {
          const files = walk(archivado, (f) => f.endsWith('.mdc')).map((src) => ({ file: path.join(activo, path.relative(archivado, src)), content: read(src) }));
          for (const item of files) plan.writes.set(item.file, item.content);
          plan.deletes.push(archivado);
          plan.restored.push(rel(activo));
          ruleSets.set(name, files);
        } else if (TECHS[name] || stack.repos.some((r) => GRUPOS[name]?.techs.includes(r.tech))) {
          plan.missing.push(rel(activo));
        }
      } else if (existsSync(activo)) {
        for (const src of walk(activo, (f) => f.endsWith('.mdc'))) {
          const r = path.relative(P('.cursor', 'rules'), src).split(path.sep).join('/');
          let content = read(src);
          base[r] ??= readGlobs(content);
          if (base[r]) content = content.replace(GLOBS_LINE, `globs: ${base[r]}`);
          plan.writes.set(path.join(archivado, path.relative(activo, src)), content);
        }
        plan.deletes.push(activo);
        plan.retired.push(rel(activo));
      }
    }
  }
  const stackFiles = new Map(); // tech → contenido de stacks/<tech>.md
  for (const tech of Object.keys(TECHS)) {
    const activo = P('.cursor', 'context', 'stacks', `${tech}.md`);
    const archivado = path.join(CATALOGO, 'context', 'stacks', `${tech}.md`);
    if (keep.has(tech)) {
      if (existsSync(activo)) stackFiles.set(tech, read(activo));
      else if (existsSync(archivado)) {
        const content = read(archivado);
        plan.writes.set(activo, content);
        plan.deletes.push(archivado);
        plan.restored.push(rel(activo));
        stackFiles.set(tech, content);
      } else if (stack.repos.some((r) => r.tech === tech)) plan.missing.push(rel(activo));
    } else if (existsSync(activo)) {
      plan.writes.set(archivado, read(activo));
      plan.deletes.push(activo);
      plan.retired.push(rel(activo));
    }
  }
  if (plan.missing.length > 0) {
    fail(`no están ni en .cursor/ ni en stack-config/catalogo/: ${plan.missing.join(', ')}. Cópialos de la plantilla y vuelve a ejecutar.`);
  }
  const deleted = (file) => plan.deletes.some((d) => file === d || file.startsWith(d + path.sep)) && !plan.writes.has(file);

  // 2. Puertos y entradas de local-dev/services.json (con los marcadores del proyecto sustituidos).
  if (!existsSync(SERVICES_FILE)) fail('falta local-dev/services.json.');
  let services;
  try {
    services = JSON.parse(sustituir(readFileSync(SERVICES_FILE, 'utf8'), subs));
  } catch (error) {
    fail(`local-dev/services.json no es JSON válido (${error.message}).`);
  }
  const placeholder = (item) => String(item.path ?? '').includes('[RELLENAR');
  const fuera = new Set(quitados.map((r) => `${r.zona}/${r.nombre}`));
  const realFront = (services.frontends ?? []).filter((i) => !placeholder(i) && !fuera.has(i.path));
  const realBack = (services.backends ?? []).filter((i) => !placeholder(i) && !fuera.has(i.path));
  for (const r of quitados) {
    const guia = P(r.zona, r.zona === 'frontend' ? 'config-repos-front' : 'config-repos-back', `AGENTS.${r.nombre}.md`);
    if (existsSync(guia)) {
      plan.writes.set(path.join(CATALOGO, 'guias', `AGENTS.${r.nombre}.md`), read(guia));
      plan.deletes.push(guia);
    }
    plan.notes.push(`${r.nombre} quitado: sale de stack.json, de las tablas y de local-dev/services.json; su guía se guarda en stack-config/catalogo/guias/ (vuelve si se añade otra vez).`);
  }
  const usedPorts = new Set([...realFront, ...realBack].map((i) => i.port));
  const byPath = new Map([...realFront, ...realBack].map((i) => [i.path, i]));
  const nextPort = (start) => {
    let port = start;
    while (usedPorts.has(port)) port += 1;
    usedPorts.add(port);
    return port;
  };
  const varsByRepo = new Map();
  const added = [];
  for (const repo of stack.repos) {
    const existing = byPath.get(`${repo.zona}/${repo.nombre}`);
    const port = existing ? existing.port : nextPort(TECHS[repo.tech].puerto);
    const vars = repoVars(stack, repo, port);
    if (existing) vars.id = existing.id;
    varsByRepo.set(repo.nombre, vars);
    if (!existing) {
      const entry = serviceEntry(stack, repo, vars);
      (repo.zona === 'frontend' ? realFront : realBack).push(entry);
      added.push(`${entry.id} (${repo.tech}, puerto ${port})`);
    }
  }
  if (zonasConRepos.has('frontend') || quitados.some((r) => r.zona === 'frontend')) services.frontends = realFront;
  if (zonasConRepos.has('backend') || quitados.some((r) => r.zona === 'backend')) services.backends = realBack;
  services.skipDirs = [`${stack.proyecto}-db`, `${stack.proyecto}-gateway`];
  if (realFront.length > 0) services.publicOrigin = `https://127.0.0.1:${realFront[0].port}`;
  delete services._comentario;
  // Secretos locales: los ejemplos se quitan; cada backend tiene su contraseña de PostgreSQL en el gestor.
  for (const prov of Object.values(services.secrets?.providers ?? {})) {
    for (const key of Object.keys(prov.items ?? {})) if (key.includes('[RELLENAR')) delete prov.items[key];
  }
  for (const repo of stack.repos.filter((r) => r.zona === 'backend')) {
    const vars = varsByRepo.get(repo.nombre);
    const key = `${vars.id.toUpperCase().replace(/-/g, '_')}_POSTGRES_PASSWORD`;
    const nombre = `${stack.nombre} ${vars.servicio} postgres`;
    const bw = services.secrets?.providers?.bitwarden?.items;
    const kp = services.secrets?.providers?.keepass?.items;
    if (bw && !bw[key]) bw[key] = { item: nombre, field: 'password' };
    if (kp && !kp[key]) kp[key] = { entry: nombre, attribute: 'Password' };
  }
  plan.writes.set(SERVICES_FILE, `${JSON.stringify(services, null, 2)}\n`);
  if (added.length > 0) plan.notes.push(`local-dev/services.json: entradas nuevas ${added.join(', ')}.`);

  // 3. Guías de repo.
  const plantillas = {
    frontend: P('frontend', 'config-repos-front', 'AGENTS.nombredelrepositorio.md'),
    backend: P('backend', 'config-repos-back', 'AGENTS.nombredelrepositorio.md'),
  };
  for (const repo of stack.repos) {
    const dir = repo.zona === 'frontend' ? P('frontend', 'config-repos-front') : P('backend', 'config-repos-back');
    const dest = path.join(dir, `AGENTS.${repo.nombre}.md`);
    if (existsSync(dest)) {
      plan.notes.push(`${rel(dest)} ya existe: no se regenera (sí se le sustituyen los marcadores del proyecto).`);
      continue;
    }
    const guardada = path.join(CATALOGO, 'guias', `AGENTS.${repo.nombre}.md`);
    if (existsSync(guardada)) {
      plan.writes.set(dest, read(guardada));
      plan.deletes.push(guardada);
      plan.restored.push(rel(dest));
      continue;
    }
    if (!existsSync(plantillas[repo.zona])) fail(`falta la plantilla ${rel(plantillas[repo.zona])}.`);
    const { text, missing } = renderGuide(read(plantillas[repo.zona]), varsByRepo.get(repo.nombre), sections(stackFiles.get(repo.tech)), repo.identidad, keep, subs);
    if (missing.length > 0) plan.notes.push(`${repo.nombre}: .cursor/context/stacks/${repo.tech}.md no tiene las secciones ${missing.join(', ')}.`);
    plan.writes.set(dest, text);
  }
  for (const comp of ['db', 'gateway']) {
    const src = P('backend', 'config-repos-back', `AGENTS.proyecto-${comp}.md`);
    const dest = P('backend', 'config-repos-back', `AGENTS.${stack.proyecto}-${comp}.md`);
    if (existsSync(dest)) continue;
    if (!existsSync(src)) {
      plan.notes.push(`Falta ${rel(src)}: no se genera la guía de ${comp}.`);
      continue;
    }
    const vars = { proyecto: stack.proyecto, nombre: stack.nombre };
    plan.writes.set(dest, renderGuide(read(src), vars, {}, false, keep, subs).text.replace(`# AGENTS.proyecto-${comp}.md`, `# AGENTS.${stack.proyecto}-${comp}.md`));
  }

  // 4. Documentación: marcadores del proyecto, bloques tech y tablas del contexto.
  const docs = docsDelPadre().filter((f) => !deleted(f) && !plan.writes.has(f));
  for (const file of plan.writes.keys()) {
    const enPadre = file.startsWith(P('.cursor') + path.sep) || /config-repos-(front|back)[\\/]AGENTS\.[^\\/]+\.md$/.test(file);
    if (enPadre && /\.(md|mdc)$/.test(file) && !docs.includes(file)) docs.push(file);
  }
  // Los trozos guardados llevan los marcadores ya sustituidos, como el archivo del que salieron.
  const subsTexto = (t) => (t === null ? null : sustituir(t, subs));
  const bloques = readJson(BLOQUES_FILE, []).map((e) => ({ ...e, texto: subsTexto(e.texto), antes: subsTexto(e.antes), despues: subsTexto(e.despues) }));
  const restantes = [];
  const porArchivo = new Map();
  for (const entry of bloques) {
    if (entry.techs.some((t) => keep.has(t))) {
      if (!porArchivo.has(entry.archivo)) porArchivo.set(entry.archivo, []);
      porArchivo.get(entry.archivo).push(entry);
    } else restantes.push(entry);
  }
  const tablas = tablasDe(stack, (r) => varsByRepo.get(r.nombre));
  for (const file of docs) {
    if (esPlantillaGenerica(file)) continue;
    const r = rel(file);
    const before = plan.writes.get(file) ?? read(file);
    let after = sustituir(before, subs);
    const vuelven = porArchivo.get(r);
    if (vuelven) {
      after = reinsertBlocks(after, vuelven, plan.notes, r);
      porArchivo.delete(r);
    }
    const removed = [];
    after = pruneTech(after, keep, removed);
    for (const item of removed) restantes.push({ archivo: r, ...item });
    const deEsteArchivo = r.startsWith('.cursor/context/') && !r.includes('/stacks/') ? tablas[path.basename(file)] : null;
    for (const [name, gen] of Object.entries(deEsteArchivo ?? {})) {
      if (stack.repos.length === 0 && name !== 'identificadores' && name !== 'entornos') continue;
      after = reemplazarBloque(after, name, gen(leerBloque(after, name))) ?? after;
    }
    if (after !== before) plan.writes.set(file, after);
  }
  for (const entries of porArchivo.values()) restantes.push(...entries);
  if (restantes.length > 0 || existsSync(BLOQUES_FILE)) plan.writes.set(BLOQUES_FILE, `${JSON.stringify(restantes, null, 2)}\n`);

  // 5. Globs de las reglas por tecnología (y grupos) que se usan, limitados a sus repos.
  for (const [name, files] of ruleSets) {
    const zona = TECHS[name]?.zona ?? GRUPOS[name]?.zona;
    const repos = reposDe(name, stack.repos);
    for (const item of files) {
      const r = path.relative(P('.cursor', 'rules'), item.file).split(path.sep).join('/');
      base[r] ??= readGlobs(item.content);
      if (!base[r]) continue;
      const globs = repos.length > 0 ? scopeGlobs(base[r], zona, repos) : base[r];
      const current = plan.writes.get(item.file) ?? item.content;
      const updated = current.replace(GLOBS_LINE, `globs: ${globs}`);
      if (updated !== current || plan.writes.has(item.file)) plan.writes.set(item.file, updated);
    }
  }
  plan.writes.set(GLOBS_FILE, `${JSON.stringify(base, null, 2)}\n`);
  plan.writes.set(STACK_FILE, serializarStack(stack));
  return plan;
}

// Con --dry-run, la lista completa; si no, por carpeta (la lista completa la da git status).
function printPlan(plan, detalle) {
  const lista = (titulo, signo, files) => {
    if (files.length === 0) return;
    if (detalle || files.length <= 8) {
      console.log(`${titulo}:`);
      for (const f of files) console.log(`  ${signo} ${f}`);
      return;
    }
    const porCarpeta = new Map();
    for (const f of files) {
      const carpeta = f.includes('/') ? f.split('/').slice(0, f.startsWith('.cursor/') ? 2 : 1).join('/') : '(raíz)';
      porCarpeta.set(carpeta, (porCarpeta.get(carpeta) ?? 0) + 1);
    }
    console.log(`${titulo}: ${files.length} archivos (${[...porCarpeta].map(([c, n]) => `${c} ${n}`).join(', ')}). Lista completa con --dry-run.`);
  };
  lista('Se mueve a stack-config/catalogo/ (tecnologías que no usa ningún repo; vuelven solas si se añade un repo que las use)', '-', plan.retired);
  const creates = [...plan.writes.keys()].filter((f) => !existsSync(f));
  const updates = [...plan.writes.keys()].filter((f) => existsSync(f) && read(f) !== plan.writes.get(f));
  lista('Se crea', '+', creates.map(rel));
  lista('Se actualiza', '~', updates.map(rel));
  const yaExisten = plan.notes.filter((n) => n.includes('ya existe: no se regenera'));
  for (const note of plan.notes.filter((n) => !yaExisten.includes(n))) console.log(`Nota: ${note}`);
  if (yaExisten.length > 0) console.log(`Nota: ${yaExisten.length} guías AGENTS.<repo>.md ya existían: no se regeneran (sí se les sustituyen los marcadores).`);
}

export function applyPlan(plan) {
  for (const target of plan.deletes) rmSync(target, { recursive: true, force: true });
  for (const [file, text] of plan.writes) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text, 'utf8');
  }
}
export const leerStack = () => cargarStack(readJson(STACK_FILE, {}));

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 29).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return;
  }
  if (args.pendientes) return (await import('./lib/pendientes.mjs')).pendientes();
  if (args.verificar) return (await import('./lib/verificar.mjs')).verificar();
  if (args.actualizar) return (await import('./lib/actualizar.mjs')).actualizar(args);

  const stack = leerStack();
  const primeraVez = !iniciado(stack);
  const datos = {
    proyecto: args.proyecto, nombre: args.nombre, organizacion: args.organizacion, prefijo: args.prefijo, zonaHoraria: args.zonaHoraria,
  };
  let flags = Boolean(args.aplicar) || args.front.length > 0 || args.back.length > 0 || args.quitar.length > 0 || Object.keys(args.versiones).length > 0;
  for (const [k, v] of Object.entries(datos)) if (v !== undefined) { stack[k] = v; flags = true; }
  if (args.hostPre !== undefined) { stack.hosts.pre = args.hostPre; flags = true; }
  if (args.hostPro !== undefined) { stack.hosts.pro = args.hostPro; flags = true; }
  if (args.gestorNode !== undefined) { stack.gestores.node = args.gestorNode; flags = true; }
  if (args.gestorPython !== undefined) { stack.gestores.python = args.gestorPython; flags = true; }
  Object.assign(stack.versiones, args.versiones);
  for (const spec of args.front) stack.repos.push(repoFromSpec(spec, 'frontend'));
  for (const spec of args.back) stack.repos.push(repoFromSpec(spec, 'backend'));
  const quitados = [];
  for (const nombre of args.quitar) {
    const repo = stack.repos.find((r) => r.nombre === nombre);
    if (!repo) fail(`--quitar ${nombre}: no está en stack-config/stack.json.`);
    stack.repos = stack.repos.filter((r) => r !== repo);
    quitados.push(repo);
  }
  const interactivo = process.stdin.isTTY && (!flags || args.inicio);
  if (interactivo) await interactive(stack, primeraVez || args.inicio);
  else if (!flags && !args.inicio) fail('sin terminal interactiva: pasa --proyecto, --nombre, --front y --back (y los datos del proyecto: --help).');
  completarPorDefecto(stack);
  validate(stack);
  if (stack.repos.length === 0) console.log('Nota: aún no hay repos; se guardan los datos del proyecto. Añádelos con --front y --back.');

  const plan = buildPlan(stack, quitados);
  printPlan(plan, args.dryRun);
  if (args.dryRun) {
    console.log('--dry-run: no se ha escrito nada.');
    return;
  }
  for (const note of plan.restored.map((f) => `Vuelve del catálogo: ${f}`)) console.log(note);
  if (plan.retired.length > 0 && !args.yes) {
    if (!process.stdin.isTTY) fail('hay tecnologías que se retiran de .cursor/ al catálogo: confirma con --yes.');
    if (!(await confirm('¿Aplicar, incluido retirar esas tecnologías al catálogo?'))) {
      console.log('Cancelado: no se ha escrito nada.');
      return;
    }
  }
  applyPlan(plan);
  console.log('Hecho. Siguiente: clona los repos en frontend/ y backend/ con el nombre configurado (paso manual) y revisa lo que falta con --pendientes.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => fail(error instanceof Error ? error.stack ?? error.message : String(error)));
}
