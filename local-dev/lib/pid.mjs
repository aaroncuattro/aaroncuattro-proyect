import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function pidFilePath(root) {
  return path.join(root, 'local-dev', '.run', 'orchestrator.pid');
}

export function readOrchestratorPid(root) {
  const file = pidFilePath(root);
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
  const pid = Number(String(text).trim());
  if (!Number.isInteger(pid) || pid <= 0) return null;
  return pid;
}

export function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === 'EPERM';
  }
}

// Escribe el pid de este proceso. Si ya hay otro orquestador vivo, no lo pisa.
export function acquireOrchestratorPid(root) {
  const existing = readOrchestratorPid(root);
  if (existing && existing !== process.pid && processAlive(existing)) {
    throw new Error(`Ya hay un orquestador en marcha (pid ${existing}). En su terminal: q+Enter o, si no hace nada, Ctrl+C. Si no para: node local-dev/stop.mjs`);
  }
  const file = pidFilePath(root);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${process.pid}\n`, 'utf8');
}

// Solo borra el archivo si sigue anotando este proceso.
export function releaseOrchestratorPid(root) {
  const existing = readOrchestratorPid(root);
  if (existing !== process.pid) return;
  deletePidFile(root);
}

export function deletePidFile(root) {
  try {
    unlinkSync(pidFilePath(root));
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
}
