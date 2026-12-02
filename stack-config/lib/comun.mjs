// Núcleo común de stack-config: rutas, tecnologías, utilidades de archivos y marcas <!-- tech:… -->.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const P = (...parts) => path.join(root, ...parts);
export const STACK_FILE = P('stack-config', 'stack.json');
export const GLOBS_FILE = P('stack-config', 'globs-base.json');
export const CATALOGO = P('stack-config', 'catalogo');
export const BLOQUES_FILE = path.join(CATALOGO, 'bloques.json');
export const SERVICES_FILE = P('local-dev', 'services.json');

// Tecnologías que despliega la biblioteca de CI/CD. `puerto`: local (local-dev); `interno`: el del
// contenedor según el asistente de la biblioteca; `runtime`: clave de `versiones` del lenguaje.
export const TECHS = {
  angular: { zona: 'frontend', nombre: 'Angular', puerto: 4200, interno: 80, runtime: 'node' },
  react: { zona: 'frontend', nombre: 'React', puerto: 5173, interno: 80, runtime: 'node' },
  vue: { zona: 'frontend', nombre: 'Vue', puerto: 5173, interno: 80, runtime: 'node' },
  laravel: { zona: 'backend', nombre: 'Laravel', puerto: 5001, interno: 80, runtime: 'php' },
  flask: { zona: 'backend', nombre: 'Flask', puerto: 5001, interno: 8000, runtime: 'python', grupo: 'login-propio' },
  fastapi: { zona: 'backend', nombre: 'FastAPI', puerto: 5001, interno: 8000, runtime: 'python', grupo: 'login-propio' },
  nodejs: { zona: 'backend', nombre: 'Node.js', puerto: 5001, interno: 3000, runtime: 'node', grupo: 'login-propio' },
};
export const ZONAS = ['frontend', 'backend'];
export const GRUPOS = {
  'login-propio': { zona: 'backend', techs: ['flask', 'fastapi', 'nodejs'] },
  vite: { zona: 'frontend', techs: ['react', 'vue'] },
};
export const SLUG = /^[a-z0-9][a-z0-9-]*$/;

// ---------- utilidades ----------
export const norm = (text) => text.split('\r\n').join('\n');
export const read = (file) => norm(readFileSync(file, 'utf8'));
export const rel = (file) => path.relative(root, file).split(path.sep).join('/');
export function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}
export function readJson(file, fallback) {
  if (!existsSync(file)) return fallback;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`${rel(file)} no es JSON válido (${error.message}).`);
  }
}
const SALTAR = new Set(['.git', 'node_modules', 'vendor', '.venv', 'venv', '__pycache__', 'dist', '.angular', '.run']);
export function walk(dir, filter, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (SALTAR.has(name)) continue;
    const abs = path.join(dir, name);
    if (statSync(abs).isDirectory()) walk(abs, filter, out);
    else if (filter(abs)) out.push(abs);
  }
  return out;
}

// Configuración del repo padre que el script mantiene (nunca el contenido de los repos hijos).
const topMd = (dir) => (existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.md')).map((n) => path.join(dir, n)) : []);
export function docsDelPadre() {
  return [
    ...walk(P('.cursor'), (f) => /\.(md|mdc)$/.test(f)),
    ...topMd(P('frontend')),
    ...topMd(P('frontend', 'config-repos-front')),
    ...topMd(P('backend')),
    ...topMd(P('backend', 'config-repos-back')),
    P('README.md'),
  ].filter((f) => existsSync(f));
}
// Plantillas genéricas: nunca se sustituyen ni se podan (se usan para generar guías).
export const esPlantillaGenerica = (file) => /AGENTS\.(nombredelrepositorio|proyecto-db|proyecto-gateway)\.md$/.test(file)
  || rel(file).startsWith('stack-config/plantillas/');

// Tecnologías (y grupos) que se conservan en .cursor/: las usadas y, en una zona sin repos, todas.
export function keepSet(repos) {
  const zonasConRepos = new Set(repos.map((r) => r.zona));
  const keep = new Set(repos.map((r) => r.tech));
  for (const [grupo, def] of Object.entries(GRUPOS)) if (def.techs.some((t) => keep.has(t))) keep.add(grupo);
  for (const [tech, def] of Object.entries(TECHS)) if (!zonasConRepos.has(def.zona)) keep.add(tech);
  for (const [grupo, def] of Object.entries(GRUPOS)) if (!zonasConRepos.has(def.zona)) keep.add(grupo);
  return keep;
}

// ---------- marcas <!-- tech:… --> ----------
const MARK = /<!--\s*tech:([\w,-]+)\s*-->/;
const END = /^\s*<!--\s*\/tech\s*-->\s*$/;
// Quita las líneas y bloques de tecnologías que no están en `keep`. Si se pasa `removed`,
// guarda cada trozo quitado con su ancla (línea anterior y siguiente que quedan) para
// poder reinsertarlo en su sitio cuando la tecnología vuelva (reinsertBlocks).
export function pruneTech(text, keep, removed = null) {
  const keeps = (list) => list.split(',').some((tech) => keep.has(tech.trim()));
  const out = [];
  const pending = [];
  let skipping = null; // null = copiando; true/false = dentro de un bloque
  let block = null;
  for (const line of text.split('\n')) {
    if (skipping !== null) {
      if (skipping) block.lineas.push(line);
      if (END.test(line)) {
        if (skipping) pending.push(block);
        else out.push(line);
        skipping = null;
        block = null;
      } else if (!skipping) out.push(line);
      continue;
    }
    const match = line.match(MARK);
    if (match && line.trim() === match[0]) {
      skipping = !keeps(match[1]);
      if (skipping) block = { techs: match[1].split(',').map((t) => t.trim()), lineas: [line], bloque: true, pos: out.length };
      else out.push(line);
      continue;
    }
    if (match && !keeps(match[1])) {
      pending.push({ techs: match[1].split(',').map((t) => t.trim()), lineas: [line], bloque: false, pos: out.length });
      continue;
    }
    out.push(line);
  }
  if (removed) {
    for (const item of pending) {
      let antes = null;
      for (let i = item.pos - 1; i >= 0; i -= 1) if (out[i].trim() !== '') { antes = out[i]; break; }
      let despues = null;
      for (let i = item.pos; i < out.length; i += 1) if (out[i].trim() !== '') { despues = out[i]; break; }
      removed.push({ techs: item.techs, texto: item.lineas.join('\n'), bloque: item.bloque, antes, despues });
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

// Reinserta trozos guardados por pruneTech. Busca la línea ancla (anterior y, si se puede,
// también la siguiente); si no está, se pone antes de la siguiente; si tampoco, al final y se avisa.
export function reinsertBlocks(text, entries, notes, file) {
  const lines = text.split('\n');
  const nextNonEmpty = (i) => {
    for (let k = i; k < lines.length; k += 1) if (lines[k].trim() !== '') return lines[k];
    return null;
  };
  // En orden inverso: dos trozos con la misma ancla quedan en su orden original.
  for (const entry of [...entries].reverse()) {
    let at = -1;
    if (entry.antes !== null) {
      const candidates = lines.map((l, i) => (l === entry.antes ? i : -1)).filter((i) => i >= 0);
      at = candidates.find((i) => entry.despues === null || nextNonEmpty(i + 1) === entry.despues) ?? candidates[0] ?? -1;
      if (at >= 0) at += 1;
    } else if (entry.despues === null || lines.includes(entry.despues)) {
      at = entry.despues === null ? 0 : lines.indexOf(entry.despues);
    }
    if (at < 0 && entry.despues !== null && lines.includes(entry.despues)) at = lines.indexOf(entry.despues);
    if (at < 0) {
      at = lines.length;
      notes.push(`${file}: no se encontró el sitio de un bloque de ${entry.techs.join(', ')}; se añade al final. Revísalo.`);
    }
    const piece = entry.texto.split('\n');
    if (entry.bloque) {
      if (at > 0 && lines[at - 1].trim() !== '') piece.unshift('');
      if (at < lines.length && lines[at].trim() !== '') piece.push('');
    }
    lines.splice(at, 0, ...piece);
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

// ---------- globs ----------
export const GLOBS_LINE = /^globs:[^\r\n]*/m;
export function readGlobs(text) {
  const match = text.match(GLOBS_LINE);
  return match ? match[0].slice('globs:'.length).trim() : null;
}
export function scopeGlobs(base, zona, repos) {
  const out = [];
  for (const raw of base.split(',').map((glob) => glob.trim()).filter(Boolean)) {
    if (!raw.startsWith(`${zona}/`)) {
      out.push(raw);
      continue;
    }
    const rest = raw.slice(zona.length + 1).replace(/^\*\*\//, '');
    for (const repo of repos) out.push(`${zona}/${repo}/**/${rest}`.replace('/**/**', '/**'));
  }
  return [...new Set(out)].join(', ');
}
// Carpeta de reglas de una tecnología o grupo, y sus repos.
export function reposDe(techOGrupo, repos) {
  const techs = GRUPOS[techOGrupo]?.techs ?? [techOGrupo];
  return repos.filter((r) => techs.includes(r.tech)).map((r) => r.nombre);
}
// Glob de Cursor → expresión regular (`**` cualquier ruta, `*` dentro de un segmento).
export function globRegex(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') {
        re += '(?:.*/)?';
        i += 2;
      } else {
        re += '.*';
        i += 1;
      }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}
