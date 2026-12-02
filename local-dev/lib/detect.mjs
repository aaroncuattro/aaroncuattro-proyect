import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ZONES = ['frontend', 'backend'];

function normalize(value) {
  return value.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/$/, '');
}

function knownPaths(config) {
  const known = new Set();
  for (const backend of config.backends ?? []) known.add(normalize(backend.path));
  for (const frontend of config.frontends ?? []) known.add(normalize(frontend.path));
  return known;
}

// config-repos-* y las carpetas de services.json → skipDirs (p. ej. los
// componentes db y gateway del stack) no son servicios que arrancar.
function skipped(name, config) {
  if (name.startsWith('config-repos-')) return true;
  const extra = Array.isArray(config?.skipDirs) ? config.skipDirs : [];
  return extra.includes(name);
}

// Carpetas hijas de frontend/ o backend/ que el catálogo no arranca.
export function findOrphans(root, config) {
  const known = knownPaths(config);
  const orphans = [];
  for (const zone of ZONES) {
    const dir = path.join(root, zone);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      if (skipped(name, config)) continue;
      const abs = path.join(dir, name);
      let info;
      try {
        info = statSync(abs);
      } catch {
        continue;
      }
      if (!info.isDirectory()) continue;
      const rel = `${zone}/${name}`;
      if (!known.has(rel)) orphans.push(rel);
    }
  }
  orphans.sort();
  return orphans;
}

export function warnOrphans(root, config) {
  const orphans = findOrphans(root, config);
  if (orphans.length === 0) return;
  console.error('Carpetas huérfanas (no están en local-dev/services.json; no se arrancan):');
  for (const rel of orphans) console.error(`  ${rel}`);
}
