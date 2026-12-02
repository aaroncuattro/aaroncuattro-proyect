import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { promptHidden } from './prompt.mjs';
import { killTree } from './spawn.mjs';
import { commandOnPath } from './which.mjs';

const USER = /^[A-Za-z0-9._-]+$/;
const HOST = /^[A-Za-z0-9._-]+$/;
const ASKPASS_ENV = 'LOCAL_DEV_SSH_ASKPASS_SECRET';
const ATTEMPT_MS = 20000;

const helperPath = fileURLToPath(new URL('./ssh-askpass.mjs', import.meta.url));

export function hostFromSecret(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed.includes('://')) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname) return url.hostname;
  } catch {
    // El texto no era una URL: se usa tal cual y lo valida assertSshEndpoint.
  }
  return trimmed;
}

export function assertSshEndpoint(user, host) {
  if (!USER.test(user) || !HOST.test(host)) {
    throw new Error('SSH_USER o SSH_HOST no tienen forma de usuario y host. No se muestran los valores.');
  }
}

/** Puerto SSH opcional (el de PRE si no es el 22). Vacío → 22 (default de ssh). */
export function parseSshPort(value) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  if (trimmed === '') return null;
  if (!/^\d+$/.test(trimmed)) {
    throw new Error('SSH_PORT tiene que ser un número de puerto. No se muestra el valor.');
  }
  const port = Number(trimmed);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SSH_PORT fuera de rango (1–65535). No se muestra el valor.');
  }
  return port;
}

export function classifyTunnelFailure(text) {
  const note = String(text ?? '');
  if (/host key verification failed|identification has changed|host key has changed/i.test(note)) {
    return 'hostkey';
  }
  if (/askpass|createprocess|posix_spawn|not a valid win32 application|enoexec/i.test(note)) {
    return 'askpass';
  }
  if (/permission denied|authentication failed|no more authentication methods|too many authentication failures|permiso denegado/i.test(note)) {
    return 'auth';
  }
  return 'other';
}

function failureError(kind) {
  if (kind === 'hostkey') {
    return new Error('El túnel SSH rechazó la clave del host. Revísala en known_hosts. El orquestador no pide confirmación en esta terminal.');
  }
  if (kind === 'askpass') {
    return new Error('Este OpenSSH no pudo usar el prompt interno (SSH_ASKPASS). Configura una clave SSH o ssh-agent; Ctrl+C no puede convivir con la contraseña interactiva de ssh en la misma consola.');
  }
  if (kind === 'auth') {
    return new Error('El túnel SSH no autenticó. Revisa la contraseña o configura una clave en el agente.');
  }
  if (kind === 'timeout') {
    return new Error('El túnel no aceptó conexiones a tiempo.');
  }
  return new Error('El túnel SSH no llegó a abrirse. El mensaje de ssh está arriba; no incluye la contraseña.');
}

function sshBaseArgs(sshPort) {
  const args = [
    '-N',
    '-o', 'ExitOnForwardFailure=yes',
    '-o', 'ServerAliveInterval=30',
    '-o', 'ServerAliveCountMax=3',
    '-o', 'ConnectTimeout=15',
    '-o', 'StrictHostKeyChecking=accept-new',
    '-o', 'UpdateHostKeys=no',
  ];
  if (sshPort) args.push('-p', String(sshPort));
  return args;
}

function childEnv(extra) {
  const env = { ...process.env };
  delete env.SSH_ASKPASS;
  delete env.SSH_ASKPASS_REQUIRE;
  delete env[ASKPASS_ENV];
  if (extra) Object.assign(env, extra);
  return env;
}

function createAskpassLauncher() {
  const dir = mkdtempSync(path.join(tmpdir(), 'local-dev-askpass-'));
  const node = process.execPath;
  let script;
  if (process.platform === 'win32') {
    script = path.join(dir, 'askpass.cmd');
    writeFileSync(script, `@echo off\r\n"${node}" "${helperPath}"\r\n`, 'utf8');
  } else {
    script = path.join(dir, 'askpass.sh');
    writeFileSync(script, `#!/bin/sh\nexec "${node}" "${helperPath}"\n`, 'utf8');
    chmodSync(script, 0o700);
  }
  let removed = false;
  const cleanup = () => {
    if (removed) return;
    removed = true;
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // El temporal ya no está.
    }
  };
  process.once('exit', cleanup);
  return { script, cleanup };
}

function localPortOpen(port, timeoutMs = 400) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    let settled = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

function waitForOpenOrExit(port, child, timeoutMs, shouldStop) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish('timeout'), timeoutMs);
    child.once('exit', () => finish('exit'));
    const started = Date.now();
    const attempt = () => {
      if (settled) return;
      if (shouldStop()) {
        finish('stop');
        return;
      }
      const socket = net.connect({ host: '127.0.0.1', port });
      const retry = () => {
        socket.destroy();
        if (settled) return;
        if (Date.now() - started >= timeoutMs) {
          finish('timeout');
          return;
        }
        setTimeout(attempt, 250);
      };
      socket.once('connect', () => {
        socket.end();
        finish('open');
      });
      socket.once('error', retry);
    };
    attempt();
  });
}

function forward(chunk, dest, hidden) {
  if (hidden.value && chunk.toString('utf8').includes(hidden.value)) return;
  dest.write(chunk);
}

async function runTunnelAttempt(tree, args, env, port, timeoutMs, secret) {
  const child = tree.spawn('tunnel', 'ssh', args, {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (Object.prototype.hasOwnProperty.call(env, ASKPASS_ENV)) env[ASKPASS_ENV] = '';
  const hidden = { value: secret };
  let note = '';
  const take = (chunk) => {
    const text = chunk.toString('utf8');
    if (hidden.value && text.includes(hidden.value)) return;
    note += text;
    if (note.length > 12000) note = note.slice(-8000);
  };
  child.stdout?.on('data', (chunk) => {
    take(chunk);
    forward(chunk, process.stdout, hidden);
  });
  child.stderr?.on('data', (chunk) => {
    take(chunk);
    forward(chunk, process.stderr, hidden);
  });
  const onProbeExit = () => {
    tree.live.delete(child);
  };
  child.on('exit', onProbeExit);

  try {
    const result = await waitForOpenOrExit(port, child, timeoutMs, () => tree.shuttingDown);
    if (result === 'open' && child.exitCode == null && child.signalCode == null) {
      child.removeListener('exit', onProbeExit);
      tree.watchExit('tunnel', child);
      return { ok: true };
    }
    child.removeListener('exit', onProbeExit);
    if (result !== 'exit') {
      await killTree(child);
      tree.live.delete(child);
    }
    if (result === 'stop' || tree.shuttingDown) return { ok: false, stopped: true };
    if (result === 'timeout') return { ok: false, kind: 'timeout', note };
    return { ok: false, kind: classifyTunnelFailure(note), note };
  } finally {
    hidden.value = '';
  }
}

// ssh no hereda stdin. true = túnel arriba. false = parada pedida.
export async function startTunnel(tree, tunnel, user, host, sshPort = null) {
  if (!commandOnPath('ssh')) {
    throw new Error('No se encuentra «ssh» en PATH. Hace falta el cliente OpenSSH para el túnel a PRE.');
  }
  assertSshEndpoint(user, host);
  const bind = `${tunnel.localPort}:${tunnel.remoteHost}:${tunnel.remotePort}`;
  const portNote = sshPort ? ` -p ${sshPort}` : '';
  console.error(`[tunnel] ssh -N${portNote} -L ${bind} hacia PRE. La consola se queda en el orquestador.`);
  console.error('[tunnel] Primero la clave o el agente. Si hace falta, la contraseña se pide aquí y no se guarda.');
  if (await localPortOpen(tunnel.localPort)) {
    throw new Error(`127.0.0.1:${tunnel.localPort} ya acepta conexiones. Ciérralo antes de abrir el túnel (último plan: node local-dev/stop.mjs).`);
  }
  if (tree.shuttingDown) return false;

  const target = `${user}@${host}`;
  const batchArgs = [
    ...sshBaseArgs(sshPort),
    '-o', 'BatchMode=yes',
    '-o', 'PreferredAuthentications=publickey',
    '-L', bind,
    target,
  ];
  const batch = await runTunnelAttempt(tree, batchArgs, childEnv(), tunnel.localPort, ATTEMPT_MS, '');
  if (batch.stopped || tree.shuttingDown) return false;
  if (batch.ok) return true;
  if (batch.kind !== 'auth') throw failureError(batch.kind);

  console.error('[tunnel] La clave no autenticó. Escribe la contraseña SSH (no se muestra ni se anota).');
  let password = await promptHidden('Contraseña SSH: ');
  try {
    if (tree.shuttingDown) return false;
    if (password === '') throw new Error('La contraseña SSH está vacía.');
    if (/[\r\n]/.test(password)) throw new Error('La contraseña SSH no puede llevar saltos de línea.');
    const launcher = createAskpassLauncher();
    const passArgs = [
      ...sshBaseArgs(sshPort),
      '-o', 'BatchMode=no',
      '-o', 'NumberOfPasswordPrompts=1',
      '-o', 'PreferredAuthentications=publickey,keyboard-interactive,password',
      '-L', bind,
      target,
    ];
    const env = childEnv({
      SSH_ASKPASS: launcher.script,
      SSH_ASKPASS_REQUIRE: 'force',
      DISPLAY: 'localhost:0',
      [ASKPASS_ENV]: password,
    });
    const second = await runTunnelAttempt(tree, passArgs, env, tunnel.localPort, ATTEMPT_MS, password);
    if (second.stopped || tree.shuttingDown) return false;
    if (second.ok) return true;
    if (!second.ok) launcher.cleanup();
    throw failureError(second.kind);
  } finally {
    password = '';
  }
}
