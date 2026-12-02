// Orquestador local de la raíz. No imprime secretos.
//   node local-dev/start.mjs                         solo fronts; backends en PRE
//   node local-dev/start.mjs --backend=auth          front + auth local; túnel a la BD de PRE
//   node local-dev/start.mjs --backend=auth --db     front + auth local; fixture postgres-dev
//   node local-dev/start.mjs --pre                   igual que sin flags
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { assembleBackendEnv, assertBackendEnvContract } from './lib/backend-env.mjs';
import { describeProxy, buildProxy } from './lib/build-proxy.mjs';
import { startDatabase } from './lib/db.mjs';
import { warnOrphans } from './lib/detect.mjs';
import { envFile, hasEnvFile, loadEnvFile } from './lib/load-env.mjs';
import {
  assertImplemented,
  fastapiCommand,
  flaskCommand,
  frontendCommand,
  laravelCommand,
  nodejsCommand,
} from './lib/runtimes.mjs';
import { loadSecrets, SECRETS_FILE, secretsFilePath } from './lib/secrets.mjs';
import { bitwardenItems } from './lib/secrets-bitwarden.mjs';
import { keepassItems } from './lib/secrets-keepass.mjs';
import { acquireOrchestratorPid, releaseOrchestratorPid } from './lib/pid.mjs';
import { ProcessTree, stdioWithoutStdin } from './lib/spawn.mjs';
import { attachStopKeys } from './lib/stop-keys.mjs';
import { sweepOwnedPorts } from './lib/sweep-ports.mjs';
import { hostFromSecret, parseSshPort, startTunnel } from './lib/tunnel.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tree = new ProcessTree();
const PROVIDERS = new Set(['file', 'bitwarden', 'keepass', 'kaspersky']);

function usage() {
  console.error('Uso: node local-dev/start.mjs [opciones]');
  console.error('  (sin flags)     solo fronts; todos los backends en PRE');
  console.error('  --pre           igual que sin flags');
  console.error('  --backend=<id>  ese backend en local (repetible). El resto sigue en PRE');
  console.error('  --db            fixture postgres-dev. Exige al menos un --backend');
  console.error('  --secrets=file|bitwarden|keepass|kaspersky');
  console.error('                  de dónde salen los secretos (default: file)');
  console.error('Día a día, un backend local usa túnel SSH a la BD de PRE.');
  console.error('postgres-dev es el contrato de CI y solo arranca con --db.');
  console.error('Para parar: q+Enter cierra todo; Ctrl+C también; último plan: node local-dev/stop.mjs.');
}

function parseArgs(argv) {
  const localBackendIds = [];
  let db = false;
  let pre = false;
  let secrets = 'file';
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      usage();
      process.exit(0);
    }
    if (arg === '--pre') {
      pre = true;
      continue;
    }
    if (arg === '--db') {
      db = true;
      continue;
    }
    if (arg.startsWith('--backend=')) {
      const id = arg.slice('--backend='.length).trim();
      if (!id) {
        console.error('--backend= necesita un id.');
        usage();
        process.exit(1);
      }
      localBackendIds.push(id);
      continue;
    }
    if (arg.startsWith('--secrets=')) {
      secrets = arg.slice('--secrets='.length).trim();
      if (!PROVIDERS.has(secrets)) {
        console.error(`--secrets=${secrets} no vale. Usa file, bitwarden, keepass o kaspersky.`);
        usage();
        process.exit(1);
      }
      continue;
    }
    console.error(`Argumento no reconocido: ${arg}`);
    usage();
    process.exit(1);
  }
  if (pre && (localBackendIds.length > 0 || db)) {
    console.error('--pre es solo fronts (igual que el default). No lo combines con --backend ni --db.');
    process.exit(1);
  }
  if (db && localBackendIds.length === 0) {
    console.error('--db levanta el fixture postgres-dev para backends locales. Indica al menos un --backend=<id>. Sin backends locales el fixture no se usa.');
    process.exit(1);
  }
  return { localBackendIds: [...new Set(localBackendIds)], db, secrets };
}

function fail(message) {
  throw new Error(message);
}

function needString(value, label) {
  if (typeof value !== 'string' || value.trim() === '') fail(`services.json: falta ${label}.`);
}

function needPort(value, label) {
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    fail(`services.json: ${label} tiene que ser un puerto.`);
  }
}

function needUrl(value, label) {
  needString(value, label);
  let url;
  try {
    url = new URL(value);
  } catch {
    fail(`services.json: ${label} no es una URL.`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    fail(`services.json: ${label} tiene que ser http o https.`);
  }
  if (url.username || url.password) fail(`services.json: ${label} no puede llevar credenciales.`);
}

function validateSecretsCatalog(config) {
  if (config.secrets == null) return;
  if (typeof config.secrets !== 'object' || Array.isArray(config.secrets)) {
    fail('services.json: secrets tiene que ser un objeto.');
  }
  if (config.secrets.file != null && config.secrets.file !== SECRETS_FILE) {
    fail(`services.json: secrets.file tiene que ser ${SECRETS_FILE}.`);
  }
  const providers = config.secrets.providers;
  if (providers == null) return;
  if (typeof providers !== 'object' || Array.isArray(providers)) {
    fail('services.json: secrets.providers tiene que ser un objeto.');
  }
  if (providers.bitwarden != null) bitwardenItems(config);
  if (providers.keepass != null) {
    keepassItems(config);
    const database = providers.keepass.database;
    if (database != null && typeof database !== 'string') {
      fail('services.json: secrets.providers.keepass.database tiene que ser una ruta.');
    }
  }
}

function loadConfig() {
  const file = path.join(root, 'local-dev', 'services.json');
  let config;
  try {
    config = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if (error instanceof SyntaxError) fail('services.json no es JSON válido.');
    throw error;
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    fail('services.json tiene que ser un objeto.');
  }
  needUrl(config.publicOrigin, 'publicOrigin');
  if (!Array.isArray(config.backends) || config.backends.length === 0) {
    fail('services.json: falta backends.');
  }
  if (!Array.isArray(config.frontends) || config.frontends.length === 0) {
    fail('services.json: falta frontends.');
  }
  if (!config.database || typeof config.database !== 'object') {
    fail('services.json: falta database.');
  }
  if (!config.tunnel || typeof config.tunnel !== 'object') {
    fail('services.json: falta tunnel.');
  }

  const db = config.database;
  needString(db.id, 'database.id');
  needString(db.path, 'database.path');
  needString(db.engine, 'database.engine');
  needString(db.startWhen, 'database.startWhen');
  if (db.startWhen !== 'flag-db') fail(`«${db.startWhen}» no implementado. El fixture solo arranca con --db.`);
  needPort(db.port, 'database.port');

  const tunnel = config.tunnel;
  needPort(tunnel.localPort, 'tunnel.localPort');
  needPort(tunnel.remotePort, 'tunnel.remotePort');
  needString(tunnel.remoteHost, 'tunnel.remoteHost');
  if (/[@\s/]/.test(tunnel.remoteHost)) {
    fail('services.json: tunnel.remoteHost tiene que ser el loopback visto desde el host PRE (127.0.0.1), sin usuario ni ruta.');
  }

  const ids = new Set();
  for (const backend of config.backends) {
    needString(backend.id, 'backends.id');
    if (ids.has(backend.id)) fail(`services.json: id repetido «${backend.id}».`);
    ids.add(backend.id);
    needString(backend.runtime, `backends.${backend.id}.runtime`);
    needString(backend.path, `backends.${backend.id}.path`);
    needPort(backend.port, `backends.${backend.id}.port`);
    needString(backend.prefix, `backends.${backend.id}.prefix`);
    if (!backend.prefix.startsWith('/')) fail(`services.json: ${backend.id}.prefix tiene que empezar por /.`);
    needUrl(backend.localTarget, `backends.${backend.id}.localTarget`);
    needUrl(backend.preTarget, `backends.${backend.id}.preTarget`);
    const localPort = new URL(backend.localTarget).port;
    if (localPort !== String(backend.port)) {
      fail(`services.json: ${backend.id} localTarget no usa el puerto ${backend.port}.`);
    }
    if (backend.preTarget.endsWith('/api') || backend.preTarget.endsWith('/api/')) {
      fail(`services.json: ${backend.id}.preTarget no termina en /api (PRE ya hace el strip).`);
    }
    assertBackendEnvContract(backend);
  }
  for (const frontend of config.frontends) {
    needString(frontend.id, 'frontends.id');
    if (ids.has(frontend.id)) fail(`services.json: id repetido «${frontend.id}».`);
    ids.add(frontend.id);
    needString(frontend.runtime, `frontends.${frontend.id}.runtime`);
    needString(frontend.path, `frontends.${frontend.id}.path`);
    needPort(frontend.port, `frontends.${frontend.id}.port`);
    if (typeof frontend.needsDevProxy !== 'boolean') {
      fail(`services.json: frontends.${frontend.id}.needsDevProxy tiene que ser boolean.`);
    }
    if (!Array.isArray(frontend.serveArgs) || frontend.serveArgs.some((arg) => typeof arg !== 'string')) {
      fail(`services.json: frontends.${frontend.id}.serveArgs tiene que ser una lista de textos.`);
    }
    if (!frontend.serveArgs.includes(String(frontend.port))) {
      fail(`services.json: frontends.${frontend.id}.serveArgs no incluye el puerto ${frontend.port}.`);
    }
  }
  validateSecretsCatalog(config);
  return config;
}

function firstNonEmpty(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') return value.trim();
  }
  return '';
}

function repoEnv(backend) {
  const dir = path.resolve(root, backend.path);
  if (!existsSync(dir)) fail(`No existe ${backend.path} (${backend.id}).`);
  const file = envFile(dir);
  if (!hasEnvFile(dir)) return {};
  return loadEnvFile(file, `${backend.path}/.env`);
}

function secretSourceHint(provider) {
  if (provider === 'file') {
    const missing = existsSync(secretsFilePath(root)) ? '' : ' (el archivo no está; copia secrets.local.env.example)';
    return `--secrets=file → ${SECRETS_FILE}${missing}`;
  }
  return `--secrets=${provider}`;
}

function missingLine(backend, missing, provider) {
  const aliases = missing.map((key) => {
    const from = backend.secretEnv?.[key];
    if (!from) return key;
    return `${key} (claves: ${from.join(', ')})`;
  });
  return `[${backend.id}] Faltan ${aliases.join('; ')}. Origen: ${secretSourceHint(provider)}, o el .env del repo si existe. No se imprimen valores.`;
}

function warnSharedPassword(prepared) {
  const generic = prepared.filter((item) => item.usedAliases.POSTGRES_PASSWORD === 'POSTGRES_PASSWORD');
  if (generic.length < 2) return;
  const ids = generic.map((item) => item.backend.id).join(' y ');
  console.error(`[secrets] ${ids} usan la clave genérica POSTGRES_PASSWORD. Con roles distintos define la clave de rol de cada uno (la de su secretEnv en services.json).`);
}

function processEnvForBackend(env) {
  const merged = { ...process.env, ...env };
  if (!Object.prototype.hasOwnProperty.call(env, 'DB_COMPARTIDA')) delete merged.DB_COMPARTIDA;
  return merged;
}

function startBackend(backend, env) {
  const dir = path.resolve(root, backend.path);
  if (backend.runtime === 'laravel') {
    const laravel = laravelCommand(dir, backend.path);
    const args = [...laravel.args, '--host=127.0.0.1', `--port=${backend.port}`];
    console.error(`[${backend.id}] php artisan serve puerto ${backend.port}`);
    tree.launch(backend.id, laravel.command, args, {
      cwd: dir,
      env: processEnvForBackend(env),
      stdio: stdioWithoutStdin,
    });
    return;
  }
  if (backend.runtime === 'nodejs') {
    const node = nodejsCommand(dir, backend, backend.path);
    console.error(`[${backend.id}] node ${node.args.join(' ')} puerto ${backend.port}`);
    tree.launch(backend.id, node.command, node.args, {
      cwd: dir,
      env: processEnvForBackend(env),
      stdio: stdioWithoutStdin,
    });
    return;
  }
  if (backend.runtime === 'fastapi') {
    const fastapi = fastapiCommand(dir, backend);
    if (fastapi.via === 'PATH') console.error(`[${backend.id}] no hay .venv; se usa python del PATH.`);
    console.error(`[${backend.id}] python ${fastapi.args.join(' ')} (${fastapi.via})`);
    tree.launch(backend.id, fastapi.command, fastapi.args, {
      cwd: dir,
      env: processEnvForBackend(env),
      stdio: stdioWithoutStdin,
    });
    return;
  }
  const flask = flaskCommand(dir);
  if (flask.via === 'PATH') {
    console.error(`[${backend.id}] no hay .venv; se usa python del PATH.`);
  }
  console.error(`[${backend.id}] python app.py (${flask.via}) puerto ${backend.port}`);
  tree.launch(backend.id, flask.command, ['app.py'], {
    cwd: dir,
    env: processEnvForBackend(env),
    stdio: stdioWithoutStdin,
  });
}

function withSystemCa(env) {
  // Node suele no usar el almacén de Windows; los antivirus (Kaspersky, etc.)
  // instalan ahí su CA. --use-system-ca hace que el proxy a PRE confíe igual
  // que el navegador. Se combina con secure:false en proxy.conf.js del front.
  const flag = '--use-system-ca';
  const current = env.NODE_OPTIONS ? String(env.NODE_OPTIONS) : '';
  if (current.split(/\s+/).includes(flag)) return env;
  return {
    ...env,
    NODE_OPTIONS: current.trim() ? `${current.trim()} ${flag}` : flag,
  };
}

function startFrontend(frontend, proxy) {
  const dir = path.resolve(root, frontend.path);
  if (!existsSync(dir)) fail(`No existe ${frontend.path} (${frontend.id}).`);
  const cli = frontendCommand(frontend, dir);
  let env = { ...process.env };
  if (frontend.needsDevProxy) {
    if (process.env.DEV_PROXY) console.error(`[${frontend.id}] DEV_PROXY del entorno se sustituye.`);
    env.DEV_PROXY = JSON.stringify(proxy);
  }
  env = withSystemCa(env);
  console.error(`[${frontend.id}] ${cli.label} ${frontend.serveArgs.join(' ')} (NODE_OPTIONS incluye --use-system-ca)`);
  tree.launch(frontend.id, cli.command, [cli.script, ...frontend.serveArgs], {
    cwd: dir,
    env,
    stdio: stdioWithoutStdin,
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  process.chdir(root);
  tree.bindSignals();
  attachStopKeys(tree);
  process.on('exit', () => releaseOrchestratorPid(root));
  acquireOrchestratorPid(root);

  const config = loadConfig();
  tree.setAfterKill(() => sweepOwnedPorts(config, { skipPids: new Set([process.pid]) }));
  assertImplemented(config);
  warnOrphans(root, config);
  if (tree.shuttingDown) return;

  const known = new Set(config.backends.map((backend) => backend.id));
  for (const id of args.localBackendIds) {
    if (!known.has(id)) {
      throw new Error(`No hay backend «${id}» en services.json. Ids: ${[...known].join(', ')}.`);
    }
  }
  const localBackendIds = new Set(args.localBackendIds);

  if (localBackendIds.size === 0) {
    console.error('Fronts locales. Backends en PRE. Sin fixture y sin túnel.');
  } else if (args.db) {
    console.error(`Fronts locales. Backends locales: ${args.localBackendIds.join(', ')}. Base: fixture postgres-dev (sin túnel).`);
  } else {
    console.error(`Fronts locales. Backends locales: ${args.localBackendIds.join(', ')}. Base: túnel SSH a PRE. El resto de backends en PRE.`);
  }

  const prepared = [];
  if (localBackendIds.size > 0) {
    const secrets = await loadSecrets({ provider: args.secrets, root, config });
    if (tree.shuttingDown) return;

    const problems = [];
    let ssh = null;
    if (!args.db) {
      const sshHost = hostFromSecret(firstNonEmpty(secrets.SSH_HOST, process.env.SSH_HOST));
      const sshUser = firstNonEmpty(secrets.SSH_USER, process.env.SSH_USER);
      let sshPort = null;
      let sshPortInvalid = false;
      try {
        sshPort = parseSshPort(firstNonEmpty(secrets.SSH_PORT, process.env.SSH_PORT));
      } catch (error) {
        sshPortInvalid = true;
        problems.push(error instanceof Error ? error.message : String(error));
      }
      if (!sshHost || !sshUser) {
        problems.push('Faltan SSH_HOST y/o SSH_USER (proveedor de secretos o entorno). Hacen falta para el túnel a PRE. No se muestran los valores.');
      } else if (!sshPortInvalid) {
        ssh = { host: sshHost, user: sshUser, port: sshPort };
      }
    } else {
      const fixtureDir = path.resolve(root, config.database.path);
      if (!existsSync(fixtureDir)) problems.push(`No existe ${config.database.path}.`);
      else if (!hasEnvFile(fixtureDir)) {
        problems.push(`Falta ${config.database.path}/.env. Copia .env.example a .env en el fixture. El orquestador no imprime su contenido.`);
      }
    }

    const postgresPort = args.db ? config.database.port : config.tunnel.localPort;
    for (const backend of config.backends) {
      if (!localBackendIds.has(backend.id)) continue;
      const assembled = assembleBackendEnv({
        backend,
        repoEnv: repoEnv(backend),
        secrets,
        postgresPort,
        sharedDatabase: !args.db,
      });
      if (assembled.missing.length > 0) problems.push(missingLine(backend, assembled.missing, args.secrets));
      if (backend.runtime === 'laravel' || backend.runtime === 'nodejs') {
        // Herramientas y dependencias antes de abrir el túnel o el fixture.
        try {
          const dir = path.resolve(root, backend.path);
          if (backend.runtime === 'laravel') laravelCommand(dir, backend.path);
          else nodejsCommand(dir, backend, backend.path);
        } catch (error) {
          problems.push(error instanceof Error ? error.message : String(error));
        }
      }
      if (assembled.portNote) {
        console.error(`[${backend.id}] PORT del .env no coincide con services.json; el proceso usa ${backend.port}.`);
      }
      prepared.push({ backend, env: assembled.env, usedAliases: assembled.usedAliases });
    }
    warnSharedPassword(prepared);

    if (problems.length > 0) {
      throw new Error(problems.join('\n'));
    }

    if (args.db) {
      await startDatabase(tree, root, config.database);
      if (tree.shuttingDown) return;
    } else {
      if (!ssh) throw new Error('Falta el destino SSH del túnel.');
      const opened = await startTunnel(tree, config.tunnel, ssh.user, ssh.host, ssh.port);
      if (!opened || tree.shuttingDown) return;
    }

    for (const item of prepared) startBackend(item.backend, item.env);
  }

  const proxy = buildProxy(config, { localBackendIds });
  console.error(`DEV_PROXY: ${describeProxy(proxy)}`);
  for (const frontend of config.frontends) startFrontend(frontend, proxy);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  if (tree.live.size > 0) tree.shutdown(1);
  else process.exit(1);
});
