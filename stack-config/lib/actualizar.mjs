// --actualizar <plantilla>: trae al proyecto las mejoras de la plantilla sin pisar sus datos.
//
// <plantilla> puede ser un remoto git del propio repo (p. ej. «plantilla»), la ruta de un clon de la
// plantilla o su URL. Compara tres versiones de cada archivo común (reglas, contexto, agentes, scripts…):
//   base  = la plantilla de la que partió el proyecto: el commit de la última actualización
//           (stack.json → plantilla.commit) o, si no hay, el último commit de la plantilla cuyo
//           stack.json tiene la versión del proyecto (plantilla.version); sin etiquetas. --desde la fuerza,
//   nueva = la plantilla actual (rama main del remoto, o HEAD del clon; otra con --rama),
//   proyecto = el archivo del proyecto.
// Antes de comparar, base y nueva se transforman como lo hizo el proyecto (marcadores sustituidos,
// tecnologías no usadas fuera, globs limitados a sus repos, tablas <!-- stack:… --> del proyecto), así
// solo se ven las mejoras reales. Si el proyecto no tocó el archivo, se actualiza; si lo tocó, se fusiona
// (git merge-file) y lo que choque queda con marcas de conflicto para resolver a mano.
// Nunca toca: stack.json (salvo la versión de la plantilla), local-dev/services.json, las guías
// AGENTS.<repo>.md ni los repos hijos.
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {
  root, P, STACK_FILE, GLOBS_FILE, CATALOGO, BLOQUES_FILE, TECHS, GRUPOS, read, fail, readJson, keepSet,
  pruneTech, GLOBS_LINE, readGlobs, scopeGlobs, reposDe, esPlantillaGenerica,
} from './comun.mjs';
import { cargarStack, serializarStack, sustituciones, sustituir, leerBloque, reemplazarBloque } from './proyecto.mjs';

// Material común de la plantilla (lo demás es del proyecto y no se toca).
const COMUNES = [
  /^\.cursor\//,
  /^stack-config\/(configurar\.mjs|README\.md|lib\/|plantillas\/)/,
  /^local-dev\/(lib\/|start\.mjs|stop\.mjs|README\.md|secrets\.local\.env\.example$)/,
  /^frontend\/(AGENTS\.front\.md|config-repos-front\/AGENTS\.nombredelrepositorio\.md)$/,
  /^backend\/(AGENTS\.back\.md|config-repos-back\/AGENTS\.(nombredelrepositorio|proyecto-db|proyecto-gateway)\.md)$/,
  /^\.github\//,
  /^(README\.md|CHANGELOG\.md|\.gitignore|\.cursorignore)$/,
];
const esComun = (p) => COMUNES.some((re) => re.test(p));
// Archivos a los que configurar.mjs sustituye marcadores y poda tecnologías.
const esDocDelProyecto = (p) => !esPlantillaGenerica(P(p))
  && (/^\.cursor\/.*\.(md|mdc)$/.test(p) || /^(frontend|backend)\/[^/]+\.md$/.test(p) || p === 'README.md');

function git(cwd, args, { permitirFallo = false } = {}) {
  const res = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (res.status !== 0 && !permitirFallo) fail(`git ${args.join(' ')}: ${(res.stderr || '').trim()}`);
  return res.status === 0 ? res.stdout : null;
}
const norm = (t) => t.split('\r\n').join('\n');

function origen(args) {
  const arg = args.actualizar;
  const tmp = [];
  if (git(root, ['remote', 'get-url', arg], { permitirFallo: true }) !== null) {
    console.log(`Trayendo la plantilla del remoto «${arg}»…`);
    git(root, ['fetch', '--quiet', '--no-tags', arg]);
    return { dir: root, nueva: `${arg}/${args.rama || 'main'}`, tmp };
  }
  if (existsSync(arg)) {
    if (git(arg, ['rev-parse', '--git-dir'], { permitirFallo: true }) === null) fail(`${arg} no es un clon git de la plantilla.`);
    return { dir: path.resolve(arg), nueva: args.rama || 'HEAD', tmp };
  }
  if (/^(https?:\/\/|git@|ssh:\/\/)/.test(arg)) {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'plantilla-'));
    tmp.push(dir);
    console.log('Clonando la plantilla…');
    const res = spawnSync('git', ['clone', '--quiet', arg, dir], { encoding: 'utf8' });
    if (res.status !== 0) fail(`no se pudo clonar ${arg}: ${(res.stderr || '').trim()}`);
    return { dir, nueva: args.rama ? `origin/${args.rama}` : 'HEAD', tmp };
  }
  fail(`«${arg}» no es un remoto de este repo, ni una carpeta, ni una URL git.`);
}

export async function actualizar(args) {
  const stack = cargarStack(readJson(STACK_FILE, {}));
  const src = origen(args);
  try {
    ejecutar(args, stack, src);
  } finally {
    for (const d of src.tmp) rmSync(d, { recursive: true, force: true });
  }
}

function ejecutar(args, stack, src) {
  const commit = (ref) => git(src.dir, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { permitirFallo: true })?.trim() ?? null;
  const nuevaCommit = commit(src.nueva);
  if (!nuevaCommit) fail(`no existe ${src.nueva} en la plantilla.`);
  const show = (ref, p) => {
    const out = git(src.dir, ['show', `${ref}:${p}`], { permitirFallo: true });
    return out === null ? null : norm(out);
  };
  const versionEn = (ref) => {
    try {
      return JSON.parse(show(ref, 'stack-config/stack.json') ?? '{}').plantilla?.version ?? '';
    } catch {
      return '';
    }
  };
  // Versión de partida sin etiquetas: el último commit de la plantilla (por su línea principal) cuyo
  // stack.json tiene esa versión. Una etiqueta plantilla-v<versión>, si existe, sirve de atajo.
  const buscarVersion = (version) => {
    const atajo = commit(`plantilla-v${version}`);
    if (atajo) return atajo;
    const commits = (git(src.dir, ['rev-list', '--first-parent', nuevaCommit]) ?? '').split('\n').filter(Boolean);
    return commits.find((c) => versionEn(c) === version) ?? null;
  };
  const SEMVER = /^\d+\.\d+\.\d+$/;
  let baseCommit = null;
  let baseRef = '';
  if (args.desde) {
    baseRef = SEMVER.test(args.desde) ? `versión ${args.desde}` : args.desde;
    baseCommit = SEMVER.test(args.desde) ? buscarVersion(args.desde) : commit(args.desde);
  } else if (stack.plantilla.commit && commit(stack.plantilla.commit)) {
    baseRef = 'commit de la última actualización';
    baseCommit = commit(stack.plantilla.commit);
  } else if (stack.plantilla.version) {
    baseRef = `versión ${stack.plantilla.version}`;
    baseCommit = buscarVersion(stack.plantilla.version);
  } else {
    fail('stack.json no dice de qué versión de la plantilla partió el proyecto (plantilla.version). Indícala con --desde <versión>, por ejemplo --desde 1.0.0 (la versión más reciente que aparece en el CHANGELOG.md del proyecto), o con --desde <commit de la plantilla>.');
  }
  if (!baseCommit) {
    fail(`no se encuentra la ${baseRef} en la historia de la plantilla (${src.nueva}). Comprueba que apuntas a la plantilla correcta y a su rama principal (--rama), o indica el commit de partida con --desde <commit>.`);
  }
  const lista = (ref) => new Set(git(src.dir, ['ls-tree', '-r', '--name-only', ref]).split('\n').filter(Boolean));
  const versionNueva = versionEn(nuevaCommit);
  console.log(`Plantilla: ${baseRef} (${baseCommit.slice(0, 8)}) → ${src.nueva} (${nuevaCommit.slice(0, 8)}${versionNueva ? `, versión ${versionNueva}` : ''}).`);
  if (baseCommit === nuevaCommit) {
    console.log('El proyecto ya está en esa versión de la plantilla: nada que actualizar.');
    return;
  }

  const keep = keepSet(stack.repos);
  const subs = sustituciones(stack);
  const globsBase = readJson(GLOBS_FILE, {});
  // Destino en el proyecto: el material de tecnologías no usadas vive en el catálogo.
  const destino = (p) => {
    let m = p.match(/^\.cursor\/rules\/(frontend|backend)\/([^/]+)\/(.+)$/);
    if (m && (TECHS[m[2]] || GRUPOS[m[2]]) && !keep.has(m[2])) return { rel: `stack-config/catalogo/rules/${m[1]}/${m[2]}/${m[3]}`, catalogo: true };
    m = p.match(/^\.cursor\/context\/stacks\/([^/]+)\.md$/);
    if (m && TECHS[m[1]] && !keep.has(m[1])) return { rel: `stack-config/catalogo/context/stacks/${m[1]}.md`, catalogo: true };
    return { rel: p, catalogo: false };
  };
  // Transforma un archivo de la plantilla como lo hizo configurar.mjs en el proyecto.
  const transformar = (texto, p, d, ours) => {
    if (texto === null) return null;
    let t = texto;
    if (!d.catalogo && esDocDelProyecto(p)) {
      t = pruneTech(sustituir(t, subs), keep);
      const m = p.match(/^\.cursor\/rules\/(frontend|backend)\/([^/]+)\//);
      if (m && (TECHS[m[2]] || GRUPOS[m[2]])) {
        const repos = reposDe(m[2], stack.repos);
        const globs = readGlobs(t);
        if (globs && repos.length > 0) t = t.replace(GLOBS_LINE, `globs: ${scopeGlobs(globs, m[1], repos)}`);
      }
      // Las tablas generadas son del proyecto: se comparan con las suyas.
      if (ours !== null) {
        for (const name of [...ours.matchAll(/<!-- stack:([\w-]+) -->/g)].map((x) => x[1])) {
          const suya = leerBloque(ours, name);
          if (suya !== null) t = reemplazarBloque(t, name, suya.replace(/\n$/, '')) ?? t;
        }
      }
    }
    return t;
  };

  const enBase = lista(baseCommit);
  const enNueva = lista(nuevaCommit);
  const rutas = [...new Set([...enBase, ...enNueva])].filter(esComun).sort();
  const res = { nuevos: [], actualizados: [], fusionados: [], conflictos: [], borrados: [], avisos: [] };
  const escrituras = new Map();
  const borrar = [];
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'actualizar-'));
  try {
    for (const p of rutas) {
      const d = destino(p);
      const abs = P(d.rel);
      const ours = existsSync(abs) ? read(abs) : null;
      const base = enBase.has(p) ? transformar(show(baseCommit, p), p, d, ours) : null;
      const nueva = enNueva.has(p) ? transformar(show(nuevaCommit, p), p, d, ours) : null;
      if (base === nueva) continue; // la plantilla no lo cambió
      if (nueva === null) {
        if (ours === null) continue;
        if (ours === base) {
          borrar.push(abs);
          res.borrados.push(d.rel);
        } else res.avisos.push(`${d.rel}: la plantilla lo elimina, pero el proyecto lo ha cambiado; se conserva. Bórralo a mano si ya no aplica.`);
        continue;
      }
      if (ours === null) {
        if (base !== null) {
          res.avisos.push(`${d.rel}: la plantilla lo cambia, pero el proyecto lo había borrado; no se recrea.`);
          continue;
        }
        escrituras.set(abs, nueva);
        res.nuevos.push(d.rel);
        continue;
      }
      if (ours === nueva) continue; // ya lo tenía
      if (ours === base) {
        escrituras.set(abs, nueva);
        res.actualizados.push(d.rel);
        continue;
      }
      // El proyecto y la plantilla lo cambiaron: fusión a tres bandas.
      const f = (n, t) => {
        const file = path.join(tmp, n);
        writeFileSync(file, t ?? '', 'utf8');
        return file;
      };
      const r = spawnSync('git', ['merge-file', '-p', '-L', 'proyecto', '-L', 'plantilla anterior', '-L', 'plantilla nueva',
        f('ours', ours), f('base', base), f('nueva', nueva)], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      if (r.status < 0 || r.status === null || r.status > 127) fail(`git merge-file falló con ${d.rel}: ${r.stderr}`);
      escrituras.set(abs, r.stdout);
      (r.status === 0 ? res.fusionados : res.conflictos).push(d.rel);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }

  // Globs base de las reglas por tecnología y trozos retirados del catálogo: los de la plantilla nueva.
  for (const p of enNueva) {
    const m = p.match(/^\.cursor\/rules\/((frontend|backend)\/([^/]+)\/.+\.mdc)$/);
    if (m && (TECHS[m[3]] || GRUPOS[m[3]])) {
      const g = readGlobs(show(nuevaCommit, p) ?? '');
      if (g) globsBase[m[1]] = g;
    }
  }
  const bloques = readJson(BLOQUES_FILE, []);
  const archivosActualizados = new Set([...res.nuevos, ...res.actualizados, ...res.fusionados, ...res.conflictos, ...res.borrados]);
  const nuevosBloques = bloques.filter((e) => !archivosActualizados.has(e.archivo));
  for (const r of archivosActualizados) {
    if (!enNueva.has(r) || !esDocDelProyecto(r)) continue;
    const removed = [];
    pruneTech(sustituir(show(nuevaCommit, r), subs), keep, removed);
    for (const item of removed) nuevosBloques.push({ archivo: r, ...item });
  }

  const imprimir = (titulo, items) => {
    if (items.length === 0) return;
    console.log(`${titulo} (${items.length}):`);
    for (const i of items) console.log(`  ${i}`);
  };
  imprimir('Nuevos', res.nuevos);
  imprimir('Actualizados (el proyecto no los había cambiado)', res.actualizados);
  imprimir('Fusionados sin conflicto (cambios del proyecto y de la plantilla)', res.fusionados);
  imprimir('CON CONFLICTO (quedan con marcas <<<<<<< ======= >>>>>>> para resolver a mano)', res.conflictos);
  imprimir('Borrados (la plantilla los quitó y el proyecto no los había cambiado)', res.borrados);
  for (const a of res.avisos) console.log(`Aviso: ${a}`);
  const total = archivosActualizados.size;
  if (total === 0) console.log('Ningún archivo común cambia para este proyecto.');
  if (args.dryRun) {
    console.log('--dry-run: no se ha escrito nada.');
    return;
  }

  for (const abs of borrar) rmSync(abs, { force: true });
  for (const [abs, texto] of escrituras) {
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, texto, 'utf8');
  }
  writeFileSync(GLOBS_FILE, `${JSON.stringify(globsBase, null, 2)}\n`, 'utf8');
  if (nuevosBloques.length > 0 || existsSync(BLOQUES_FILE)) {
    mkdirSync(CATALOGO, { recursive: true });
    writeFileSync(BLOQUES_FILE, `${JSON.stringify(nuevosBloques, null, 2)}\n`, 'utf8');
  }
  stack.plantilla = { version: versionNueva || stack.plantilla.version, commit: nuevaCommit };
  writeFileSync(STACK_FILE, serializarStack(stack), 'utf8');
  console.log(`stack.json: plantilla ${stack.plantilla.version || '(sin versión)'} @ ${nuevaCommit.slice(0, 8)}.`);

  if (res.conflictos.length > 0) {
    console.log('\nSiguiente: resuelve los conflictos (busca <<<<<<<), y después ejecuta');
    console.log('  node stack-config/configurar.mjs --aplicar --yes   (regenera tablas y guías con la versión nueva)');
    console.log('  node stack-config/configurar.mjs --verificar');
    process.exitCode = 2;
    return;
  }
  if (stack.proyecto) {
    console.log('\nAplicando la configuración con la versión nueva (configurar.mjs --aplicar --yes)…');
    const r = spawnSync(process.execPath, [P('stack-config', 'configurar.mjs'), '--aplicar', '--yes'], { stdio: 'inherit' });
    if (r.status !== 0) process.exitCode = r.status ?? 1;
  }
  console.log('Revisa los cambios con git diff, ejecuta --verificar y súbelos en una rama con un PR (CHANGELOG.md dice qué trae cada versión).');
}
