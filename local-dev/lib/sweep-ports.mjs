// Barrido de puertos del catálogo. Lo usan stop.mjs y el Ctrl+C del orquestador.
// Solo mata líneas que classifyCommand reconoce. No tumba postgres-dev.
import { killPidTree } from './spawn.mjs';
import {
  backendDirNames,
  backendPorts,
  classifyCommand,
  listenersOnPorts,
  portsToScan,
} from './stop-targets.mjs';

function roleLabel(role, port) {
  if (role === 'orchestrator') return 'orquestador';
  if (role === 'frontend') return `front en el puerto ${port}`;
  if (role === 'backend') return `backend en el puerto ${port}`;
  if (role === 'tunnel') return `túnel en el puerto ${port}`;
  return `pid en el puerto ${port}`;
}

export async function sweepOwnedPorts(config, { skipPids = new Set(), log = console.error } = {}) {
  const ports = portsToScan(config);
  const backends = backendPorts(config);
  const backendDirs = backendDirNames(config);
  const tunnelPort = Number.isInteger(config?.tunnel?.localPort) ? config.tunnel.localPort : null;
  const classify = (command, port) => classifyCommand(command, {
    port,
    backendPorts: backends,
    backendDirs,
    tunnelPort,
  });

  let failed = false;
  let stopped = 0;
  let noted = false;
  const seen = new Set(skipPids);

  const listeners = await listenersOnPorts(ports);
  for (const item of listeners) {
    if (item.pid === process.pid || seen.has(item.pid)) continue;
    seen.add(item.pid);
    const role = classify(item.command, item.port);
    if (!role) {
      noted = true;
      if (!item.command) {
        log(`Puerto ${item.port}: pid ${item.pid} sin línea de comando visible. No se toca.`);
      } else {
        log(`Puerto ${item.port}: pid ${item.pid} no parece del orquestador. No se toca.`);
      }
      continue;
    }
    log(`Parando ${roleLabel(role, item.port)} (pid ${item.pid}).`);
    const result = await killPidTree(item.pid);
    if (result.ok || result.missing) stopped += 1;
    else {
      log(`No se pudo parar el pid ${item.pid}.`);
      failed = true;
    }
  }

  return { stopped, failed, noted, seen };
}
