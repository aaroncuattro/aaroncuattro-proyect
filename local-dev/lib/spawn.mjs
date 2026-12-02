import { spawn } from 'node:child_process';

// ng serve, Flask, docker compose y cualquiera que no deba leer la consola.
// En Cursor/ConPTY un hijo con stdin heredado se queda la consola y el padre
// no recibe Ctrl+C. El ssh del túnel tampoco hereda stdin.
export const stdioWithoutStdin = ['ignore', 'inherit', 'inherit'];

// Sin un lector de stdin, algunos hosts no entregan Ctrl+C al padre.
export function keepParentStdin() {
  if (process.stdin.isTTY) process.stdin.resume();
}

function childOptions(options = {}) {
  return {
    cwd: options.cwd,
    env: options.env,
    stdio: options.stdio ?? stdioWithoutStdin,
    windowsHide: true,
    shell: false,
    // En Unix, grupo propio para poder matar descendientes. En Windows un
    // detached abre otra consola; allí taskkill /T usa el árbol del pid.
    detached: process.platform !== 'win32',
  };
}

function taskkillTree(pid) {
  return new Promise((resolve) => {
    const killer = spawn('taskkill', ['/PID', String(pid), '/T', '/F'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stderr = '';
    killer.stdout?.on('data', () => {});
    killer.stderr?.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    killer.on('error', () => resolve({ ok: false, missing: false }));
    killer.on('exit', (code) => {
      if (code === 0) {
        resolve({ ok: true, missing: false });
        return;
      }
      const missing = code === 128 || /not found|no se encontr|no hay ninguna|no running/i.test(stderr);
      resolve({ ok: false, missing });
    });
  });
}

// Para stop.mjs: cierra el pid y sus hijos. En Windows espera a taskkill.
export function killPidTree(pid) {
  if (!pid) return Promise.resolve({ ok: false, missing: true });
  if (process.platform === 'win32') return taskkillTree(pid);
  const signal = 'SIGKILL';
  const tryKill = (target) => {
    try {
      process.kill(target, signal);
      return 'ok';
    } catch (error) {
      return error?.code === 'ESRCH' ? 'missing' : 'fail';
    }
  };
  const group = tryKill(-pid);
  if (group === 'ok') return Promise.resolve({ ok: true, missing: false });
  const own = tryKill(pid);
  if (own === 'ok') return Promise.resolve({ ok: true, missing: false });
  if (group === 'missing' && own === 'missing') return Promise.resolve({ ok: false, missing: true });
  return Promise.resolve({ ok: false, missing: false });
}

export function killTree(child) {
  if (!child?.pid) return Promise.resolve();
  if (process.platform === 'win32') {
    return taskkillTree(child.pid).then((result) => {
      if (!result.ok && !result.missing) {
        try {
          child.kill();
        } catch {
          // El proceso ya no existe.
        }
      }
    });
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, 4000);
    timer.unref?.();
    child.once('exit', done);
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      try {
        child.kill('SIGTERM');
      } catch {
        done();
      }
    }
  });
}

function commandError(command, error) {
  if (error?.code === 'ENOENT') return new Error(`No se encuentra «${command}» en PATH.`);
  return error;
}

export class ProcessTree {
  constructor() {
    this.live = new Set();
    this.shuttingDown = false;
    this.exitCode = 0;
    this.signalsBound = false;
    this.exitTimer = null;
    this.settleTimer = null;
    this.finished = false;
    this.killsSettled = false;
    this.shutdownStartedAt = 0;
    this.sigintCount = 0;
    this.afterKill = null;
  }

  bindSignals() {
    if (this.signalsBound) return;
    this.signalsBound = true;
    keepParentStdin();
    process.on('SIGINT', () => this.requestStop('SIGINT'));
    process.on('SIGTERM', () => this.requestStop('SIGTERM'));
    process.on('SIGHUP', () => this.requestStop('SIGHUP'));
  }

  // Tras matar los hijos registrados. start.mjs barre huérfanos del catálogo.
  setAfterKill(fn) {
    this.afterKill = fn;
  }

  // Una Ctrl+C o una q duplicada en el mismo instante no debe saltarse taskkill.
  // La segunda interrupción (Ctrl+C o q+Enter), ya con el cierre en marcha y
  // pasado un instante, sale sin esperar.
  requestStop(signal) {
    const interrupt = signal === 'SIGINT' || signal === 'quit';
    if (interrupt) this.sigintCount += 1;
    if (interrupt && this.shuttingDown && this.sigintCount >= 2) {
      const elapsed = Date.now() - this.shutdownStartedAt;
      if (elapsed >= 500) {
        console.error('Segunda interrupción. Saliendo ya.');
        this.forceExit();
        return;
      }
    }
    if (this.shuttingDown) return;
    const via = signal === 'quit' ? 'q: parada pedida. ' : 'Parada pedida. ';
    console.error(`${via}Cerrando el árbol de procesos…`);
    this.shutdown(130);
  }

  spawn(name, command, args, options) {
    let child;
    try {
      child = spawn(command, args, childOptions(options));
    } catch (error) {
      throw commandError(command, error);
    }
    this.live.add(child);
    child.on('error', (error) => {
      this.live.delete(child);
      if (this.shuttingDown) {
        this.finishIfIdle();
        return;
      }
      const wrapped = commandError(command, error);
      console.error(`[${name}] no se pudo arrancar: ${wrapped.message}`);
      this.shutdown(1);
    });
    return child;
  }

  // Proceso largo: si sale solo, se cierra el resto del árbol.
  launch(name, command, args, options) {
    const child = this.spawn(name, command, args, options);
    this.watchExit(name, child);
    return child;
  }

  // El túnel prueba ssh antes de armarlo. Hasta watchExit, una salida no tumba el árbol.
  watchExit(name, child) {
    child.on('exit', (code, signal) => {
      this.live.delete(child);
      if (this.shuttingDown) {
        this.finishIfIdle();
        return;
      }
      const status = signal ? `señal ${signal}` : `código ${code ?? 1}`;
      console.error(`[${name}] terminó (${status}). Parando el resto.`);
      this.shutdown(signal ? 130 : (code ?? 1));
    });
  }

  // Proceso corto. No tumba el árbol al terminar. null = parada pedida.
  runOnce(name, command, args, options) {
    return new Promise((resolve, reject) => {
      let child;
      try {
        child = this.spawn(name, command, args, options);
      } catch (error) {
        reject(error);
        return;
      }
      child.on('exit', (code) => {
        this.live.delete(child);
        if (this.shuttingDown) {
          this.finishIfIdle();
          resolve(null);
          return;
        }
        resolve(code ?? 1);
      });
    });
  }

  shutdown(code = 0) {
    if (this.shuttingDown) return;
    this.shuttingDown = true;
    this.exitCode = code;
    this.shutdownStartedAt = Date.now();
    const pending = [...this.live].map((child) => killTree(child));
    // El barrido de puertos (PowerShell/netstat) puede tardar más que taskkill.
    this.exitTimer = setTimeout(() => this.forceExit(), 15000);
    Promise.all(pending).then(async () => {
      if (typeof this.afterKill === 'function') {
        try {
          await this.afterKill();
        } catch (error) {
          console.error(error instanceof Error ? error.message : String(error));
        }
      }
      this.killsSettled = true;
      this.finishIfIdle();
      this.settleTimer = setTimeout(() => this.forceExit(), 300);
    });
  }

  finishIfIdle() {
    if (!this.shuttingDown || !this.killsSettled || this.live.size > 0) return;
    this.forceExit();
  }

  forceExit() {
    if (this.finished) return;
    this.finished = true;
    if (this.exitTimer) clearTimeout(this.exitTimer);
    if (this.settleTimer) clearTimeout(this.settleTimer);
    process.exit(this.exitCode);
  }
}
