import { existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { commandOnPath } from './which.mjs';

// Runtimes = tecnologías de la biblioteca de CI/CD (perfiles del asistente).
export const BACKENDS = new Set(['flask', 'fastapi', 'laravel', 'nodejs']);
export const FRONTENDS = new Set(['angular', 'react', 'vue']);
const ENGINES = new Set(['postgres']);
// Runtimes de backend en Python: misma resolución de intérprete y variables POSTGRES_*.
export const PYTHON_BACKENDS = new Set(['flask', 'fastapi']);

export function assertImplemented(config) {
  if (config.database && !ENGINES.has(config.database.engine)) {
    throw new Error(`«${config.database.engine}» no implementado.`);
  }
  for (const backend of config.backends ?? []) {
    if (!BACKENDS.has(backend.runtime)) {
      throw new Error(`«${backend.runtime}» no implementado.`);
    }
  }
  for (const frontend of config.frontends ?? []) {
    if (!FRONTENDS.has(frontend.runtime)) {
      throw new Error(`«${frontend.runtime}» no implementado.`);
    }
  }
}

function pythonCandidates(serviceDir) {
  const bins = process.platform === 'win32' ? ['Scripts'] : ['bin'];
  const names = process.platform === 'win32' ? ['python.exe', 'python'] : ['python'];
  const found = [];
  for (const rootName of ['.venv', 'venv']) {
    for (const bin of bins) {
      for (const name of names) {
        found.push(path.join(serviceDir, rootName, bin, name));
      }
    }
  }
  return found;
}

// venv Scripts/python (o bin/python) y, si no hay venv, python del PATH.
export function pythonCommand(serviceDir) {
  for (const candidate of pythonCandidates(serviceDir)) {
    if (existsSync(candidate)) return { command: candidate, via: 'venv' };
  }
  return { command: 'python', via: 'PATH' };
}

export const flaskCommand = pythonCommand;

// FastAPI: python -m uvicorn <entry> con recarga. entry = "modulo:objeto" (main:app por defecto,
// el del asistente). uvicorn tiene que estar en el entorno del repo.
export function fastapiCommand(serviceDir, backend) {
  const python = pythonCommand(serviceDir);
  const entry = typeof backend.entry === 'string' && backend.entry.trim() !== '' ? backend.entry.trim() : 'main:app';
  if (!/^[\w.]+:[\w]+$/.test(entry)) {
    throw new Error(`services.json: ${backend.id}.entry tiene que ser modulo:objeto (p. ej. main:app).`);
  }
  return {
    ...python,
    args: ['-m', 'uvicorn', entry, '--host', '127.0.0.1', '--port', String(backend.port), '--reload'],
  };
}

// Node.js: node --watch <entry> con PORT en el entorno. entry relativo al repo
// (src/server.js por defecto). Un .ts necesita un Node que ejecute TypeScript
// (eliminación de tipos) o compilar antes y apuntar a dist/.
export function nodejsCommand(serviceDir, backend, label) {
  const entry = typeof backend.entry === 'string' && backend.entry.trim() !== '' ? backend.entry.trim() : 'src/server.js';
  if (path.isAbsolute(entry) || entry.split(/[\\/]/).includes('..')) {
    throw new Error(`services.json: ${backend.id}.entry tiene que ser una ruta dentro del repo.`);
  }
  if (!existsSync(path.join(serviceDir, entry))) {
    throw new Error(`No existe ${label}/${entry} (entry de ${backend.id}).`);
  }
  if (!existsSync(path.join(serviceDir, 'node_modules'))) {
    throw new Error(`Faltan las dependencias de ${label}. En ese repo: npm install (o el gestor del repo).`);
  }
  return { command: process.execPath, args: ['--watch', entry] };
}

// php artisan serve en el repo Laravel. Comprueba php en PATH, artisan y las
// dependencias de Composer (vendor/autoload.php); no instala nada.
export function laravelCommand(serviceDir, label) {
  if (!existsSync(path.join(serviceDir, 'artisan'))) {
    throw new Error(`${label} no es un proyecto Laravel (falta artisan).`);
  }
  if (!commandOnPath('php')) {
    throw new Error('No se encuentra «php» en PATH. Hace falta para los backends Laravel.');
  }
  if (!existsSync(path.join(serviceDir, 'vendor', 'autoload.php'))) {
    const hint = commandOnPath('composer') ? 'composer install' : 'instala Composer y ejecuta composer install';
    throw new Error(`Faltan las dependencias de ${label}. En ese repo: ${hint}.`);
  }
  return { command: 'php', args: ['artisan', 'serve'] };
}

function resolveInRepo(serviceDir, request) {
  const require = createRequire(path.join(serviceDir, 'package.json'));
  return require.resolve(request);
}

export function angularCommand(serviceDir, label) {
  let ngJs;
  try {
    ngJs = resolveInRepo(serviceDir, '@angular/cli/bin/ng.js');
  } catch {
    throw new Error(`No está @angular/cli en ${label}. En ese repo: npm install.`);
  }
  return { command: process.execPath, script: ngJs, label: 'ng' };
}

// React y Vue: servidor de desarrollo de Vite (la biblioteca construye con Vite).
export function viteCommand(serviceDir, label) {
  let viteJs;
  try {
    viteJs = resolveInRepo(serviceDir, 'vite/bin/vite.js');
  } catch {
    throw new Error(`No está vite en ${label}. En ese repo: npm install.`);
  }
  return { command: process.execPath, script: viteJs, label: 'vite' };
}

export function frontendCommand(frontend, serviceDir) {
  if (frontend.runtime === 'angular') return angularCommand(serviceDir, frontend.path);
  return viteCommand(serviceDir, frontend.path);
}
