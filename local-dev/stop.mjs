// Último plan si q+Enter y Ctrl+C en la terminal del orquestador no paran el árbol.
//   node local-dev/stop.mjs
// Si el pid de .run/orchestrator.pid sigue vivo y no es el orquestador, se retira el archivo y no se mata.
// No tumba el contenedor postgres-dev. No imprime secretos ni destinos SSH.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { deletePidFile, pidFilePath, processAlive, readOrchestratorPid } from './lib/pid.mjs';
import { killPidTree } from './lib/spawn.mjs';
import { classifyCommand, commandLineOf } from './lib/stop-targets.mjs';
import { sweepOwnedPorts } from './lib/sweep-ports.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function usage() {
  console.error('Uso: node local-dev/stop.mjs');
  console.error('Último plan, en otra consola, si en la del orquestador q+Enter y Ctrl+C no paran el árbol.');
  console.error('q+Enter lo lee el orquestador y cierra todo. Ctrl+C también. ssh no hereda esa consola.');
  console.error('Cierra ese proceso y lo que siga en los puertos de fronts, backends y túnel.');
  console.error('Si el pid de local-dev/.run/orchestrator.pid sigue vivo y no es el orquestador, se retira el archivo y no se mata ese proceso.');
  console.error('No tumba el contenedor postgres-dev. Si no hay nada que parar, sale con código 0.');
}

function loadConfig() {
  const file = path.join(root, 'local-dev', 'services.json');
  let config;
  try {
    config = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') throw new Error('No está local-dev/services.json.');
    if (error instanceof SyntaxError) throw new Error('services.json no es JSON válido.');
    throw error;
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('services.json tiene que ser un objeto.');
  }
  return config;
}

async function stopPid(pid, label) {
  console.error(`Parando ${label} (pid ${pid}).`);
  const result = await killPidTree(pid);
  if (result.ok || result.missing) return true;
  console.error(`No se pudo parar el pid ${pid}.`);
  return false;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    usage();
    process.exit(0);
  }
  if (args.length > 0) {
    console.error(`Argumento no reconocido: ${args[0]}`);
    usage();
    process.exit(1);
  }

  const config = loadConfig();

  let failed = false;
  let stopped = 0;
  let noted = false;
  const seen = new Set();
  const recorded = readOrchestratorPid(root);
  const pidPath = path.relative(root, pidFilePath(root)).replace(/\\/g, '/');

  if (recorded) {
    if (!processAlive(recorded)) {
      deletePidFile(root);
      noted = true;
      console.error(`El pid ${recorded} ya no existe. Se retira ${pidPath}.`);
    } else {
      const command = await commandLineOf(recorded);
      if (classifyCommand(command) === 'orchestrator') {
        const ok = await stopPid(recorded, 'el orquestador');
        seen.add(recorded);
        if (ok) {
          deletePidFile(root);
          stopped += 1;
        } else {
          failed = true;
        }
      } else {
        deletePidFile(root);
        noted = true;
        console.error(`El pid ${recorded} de ${pidPath} sigue vivo y no es el orquestador. No se mata. Se retira el archivo.`);
      }
    }
  }

  const sweep = await sweepOwnedPorts(config, { skipPids: seen });
  stopped += sweep.stopped;
  failed = failed || sweep.failed;
  noted = noted || sweep.noted;

  if (stopped === 0 && !failed && !noted) console.error('No hay nada que parar.');
  if (failed) process.exit(1);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
