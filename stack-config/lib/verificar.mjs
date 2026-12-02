// --verificar: comprueba que la configuración del repo padre es coherente. Sale con código 1 si hay errores.
// Lo ejecuta también el workflow .github/workflows/verificar-plantilla.yml en cada PR.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import {
  P, STACK_FILE, TECHS, GRUPOS, read, rel, readJson, walk, docsDelPadre, globRegex,
} from './comun.mjs';
import { cargarStack, iniciado } from './proyecto.mjs';
import { archivosDelProyecto } from './pendientes.mjs';

export function verificar() {
  const errores = [];
  const avisos = [];
  const E = (msg) => errores.push(msg);
  const A = (msg) => avisos.push(msg);
  const rulesDir = P('.cursor', 'rules');
  const mdc = walk(rulesDir, (f) => f.endsWith('.mdc'));
  const docs = docsDelPadre();

  // 1. Frontmatter de las reglas.
  const globsDe = new Map();
  for (const f of mdc) {
    const t = read(f);
    const m = t.match(/^---\n([\s\S]*?)\n---\n/);
    if (!m) {
      E(`${rel(f)}: sin frontmatter.`);
      continue;
    }
    const desc = m[1].match(/^description:\s*(.+)$/m);
    const globs = m[1].match(/^globs:\s*(.*)$/m);
    const always = m[1].match(/^alwaysApply:\s*(true|false)\s*$/m);
    if (!desc) E(`${rel(f)}: frontmatter sin description.`);
    if (!always) E(`${rel(f)}: frontmatter sin alwaysApply: true|false.`);
    if (desc && desc[1].startsWith('"') && !desc[1].trim().endsWith('"')) E(`${rel(f)}: description con comillas sin cerrar.`);
    if (globs && globs[1].trim()) globsDe.set(f, globs[1].split(',').map((g) => g.trim()).filter(Boolean));
  }

  // 2. Referencias entre archivos: reglas, carpetas de reglas, stacks, contexto y plantillas de guía.
  const ruleFiles = mdc.map((f) => path.relative(rulesDir, f).split(path.sep).join('/'));
  const nombres = new Set(ruleFiles.map((r) => r.split('/').pop()));
  const guias = new Set(walk(P('frontend'), (f) => /AGENTS\.[^\\/]*\.md$/.test(f)).concat(walk(P('backend'), (f) => /AGENTS\.[^\\/]*\.md$/.test(f))).map((f) => path.basename(f)));
  const contexto = new Set(existsSync(P('.cursor', 'context')) ? readdirSync(P('.cursor', 'context')) : []);
  for (const f of docs) {
    const t = read(f);
    const r = rel(f);
    for (const m of t.matchAll(/([\w./-]*?)([\w-]+\.mdc)/g)) {
      const full = m[1] + m[2];
      const tail = full.replace(/^.*\.cursor\/rules\//, '').replace(/^(\.\.\/)+/, '').replace(/^rules\//, '');
      if (tail.includes('*') || tail.includes('<')) continue;
      const ok = ruleFiles.some((x) => x === tail || x.endsWith(`/${tail}`)) || (!tail.includes('/') && nombres.has(tail));
      if (!ok) E(`${r}: referencia rota a la regla ${full}.`);
    }
    for (const m of t.matchAll(/AGENTS\.(nombredelrepositorio|proyecto-db|proyecto-gateway)\.md/g)) {
      if (!guias.has(m[0])) E(`${r}: referencia a la plantilla ${m[0]}, que no existe.`);
    }
    for (const m of t.matchAll(/stacks\/([a-z]+)\.md/g)) {
      if (!existsSync(P('.cursor', 'context', 'stacks', `${m[1]}.md`))) E(`${r}: referencia rota a ${m[0]}.`);
    }
    for (const m of t.matchAll(/rules\/(frontend|backend)\/([a-z-]+)\//g)) {
      if (!existsSync(path.join(rulesDir, m[1], m[2]))) E(`${r}: referencia rota a la carpeta ${m[0]}.`);
    }
    for (const m of t.matchAll(/(?<![\w/.-])(angular|react|vue|laravel|flask|fastapi|nodejs|login-propio|vite)\/[\w*-]+\.mdc/g)) {
      const zona = TECHS[m[1]]?.zona ?? GRUPOS[m[1]].zona;
      if (!existsSync(path.join(rulesDir, zona, m[1]))) E(`${r}: referencia a ${m[0]}, cuya tecnología no está en .cursor/rules/.`);
    }
    for (const m of t.matchAll(/(?<![\w/-])(\d\d-[a-z0-9-]+\.md)/g)) {
      if (!contexto.has(m[1])) E(`${r}: referencia rota a .cursor/context/${m[1]}.`);
    }
    // Marcas balanceadas.
    const abre = [...t.matchAll(/<!-- stack:([\w-]+) -->/g)].map((x) => x[1]);
    const cierra = [...t.matchAll(/<!-- \/stack:([\w-]+) -->/g)].map((x) => x[1]);
    if (abre.join() !== cierra.join()) E(`${r}: bloques <!-- stack:… --> sin cerrar o desparejados.`);
    let dentro = false;
    for (const linea of t.split('\n')) {
      if (/^\s*<!--\s*tech:[\w,-]+\s*-->\s*$/.test(linea)) {
        if (dentro) E(`${r}: bloque <!-- tech:… --> abierto dentro de otro.`);
        dentro = true;
      } else if (/^\s*<!--\s*\/tech\s*-->\s*$/.test(linea)) {
        if (!dentro) E(`${r}: <!-- /tech --> sin apertura.`);
        dentro = false;
      }
    }
    if (dentro) E(`${r}: bloque <!-- tech:… --> sin cerrar.`);
  }

  // 3. JSON válidos.
  const jsons = [
    ...walk(P('stack-config'), (f) => f.endsWith('.json')),
    ...walk(P('local-dev'), (f) => f.endsWith('.json')),
    ...walk(P('.cursor'), (f) => f.endsWith('.json')),
  ];
  for (const f of jsons) {
    try {
      JSON.parse(read(f));
    } catch (error) {
      E(`${rel(f)}: JSON no válido (${error.message}).`);
    }
  }

  // 4. Sintaxis de los scripts.
  for (const f of [...walk(P('stack-config'), (x) => x.endsWith('.mjs')), ...walk(P('local-dev'), (x) => x.endsWith('.mjs'))]) {
    const res = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    if (res.status !== 0) E(`${rel(f)}: error de sintaxis (${(res.stderr || '').split('\n').find((l) => l.trim()) ?? 'node --check'}).`);
  }

  // 5. Proyecto arrancado: marcadores sin sustituir, guías, reglas de las tecnologías usadas.
  const stack = cargarStack(readJson(STACK_FILE, {}));
  if (iniciado(stack)) {
    const marcas = ['<proyecto>', '[Nombre del proyecto]', '[RELLENAR: proyecto]', '[RELLENAR: Nombre del proyecto]', '{{'];
    if (stack.prefijo) marcas.push('<prefijo>');
    if (stack.organizacion) marcas.push('[RELLENAR: organización');
    if (stack.hosts.pre) marcas.push('[RELLENAR: host PRE]');
    if (stack.hosts.pro) marcas.push('[RELLENAR: host PRO]');
    for (const f of archivosDelProyecto()) {
      const t = read(f).replace(/<!-- stack:identificadores -->[\s\S]*?<!-- \/stack:identificadores -->/, '');
      const quedan = marcas.filter((m) => t.includes(m));
      if (quedan.length > 0) E(`${rel(f)}: marcadores sin sustituir (${quedan.join(', ')}). Ejecuta node stack-config/configurar.mjs --aplicar --yes.`);
    }
    for (const repo of stack.repos) {
      const guia = P(repo.zona, repo.zona === 'frontend' ? 'config-repos-front' : 'config-repos-back', `AGENTS.${repo.nombre}.md`);
      if (!existsSync(guia)) E(`${repo.nombre}: falta su guía ${rel(guia)}. Ejecuta node stack-config/configurar.mjs --aplicar --yes.`);
      if (!existsSync(path.join(rulesDir, repo.zona, repo.tech))) E(`${repo.nombre}: faltan las reglas .cursor/rules/${repo.zona}/${repo.tech}/.`);
      if (!existsSync(P(repo.zona, repo.nombre))) A(`${repo.zona}/${repo.nombre}: aún no está clonado.`);
    }
  } else {
    A('Proyecto sin arrancar (stack-config/stack.json sin proyecto): no se comprueban marcadores ni guías.');
  }

  // 6. Globs que no coinciden con ningún archivo de los repos clonados (aviso).
  const clones = ['frontend', 'backend'].flatMap((zona) => (existsSync(P(zona)) ? readdirSync(P(zona)) : [])
    .filter((n) => !n.startsWith('config-repos-') && statSync(P(zona, n)).isDirectory())
    .map((n) => `${zona}/${n}`));
  if (clones.length > 0) {
    const archivos = clones.flatMap((c) => walk(P(c), () => true).map((f) => rel(f)));
    let sinUso = 0;
    for (const [f, globs] of globsDe) {
      const aplicables = globs.filter((g) => clones.some((c) => g.startsWith(`${c}/`) || g.startsWith(`${c.split('/')[0]}/**`)));
      sinUso += aplicables.filter((g) => !archivos.some((a) => globRegex(g).test(a))).length;
      // Aviso solo si la regla no se adjuntaría nunca: ninguno de sus globs coincide con nada.
      if (aplicables.length > 0 && !aplicables.some((g) => archivos.some((a) => globRegex(g).test(a)))) {
        A(`${rel(f)}: ninguno de sus globs coincide con archivos de los repos clonados (¿ruta cambiada o repo vacío?).`);
      }
    }
    if (sinUso > 0) console.log(`Globs sin archivos que coincidan (normal en repos recién creados): ${sinUso}.`);
  } else A('Sin repos clonados: no se comprueba si los globs de las reglas coinciden con archivos.');

  for (const a of avisos) console.log(`AVISO  ${a}`);
  for (const e of errores) console.log(`ERROR  ${e}`);
  console.log(`\nReglas: ${mdc.length}; documentos: ${docs.length}; JSON: ${jsons.length}. Errores: ${errores.length}; avisos: ${avisos.length}.`);
  if (errores.length > 0) process.exitCode = 1;
}
