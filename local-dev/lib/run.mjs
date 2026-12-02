import { spawn } from 'node:child_process';

// stdout/stderr quedan en memoria. No los escribe en consola.
export function runCaptured(command, args, { env, input, stdin = 'pipe', stderr = 'pipe' } = {}) {
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(command, args, {
        env: env ?? process.env,
        windowsHide: true,
        shell: false,
        stdio: [stdin, 'pipe', stderr],
      });
    } catch (error) {
      reject(error.code === 'ENOENT' ? new Error(`No se encuentra «${command}» en PATH.`) : error);
      return;
    }

    const out = [];
    const err = [];
    child.stdout?.on('data', (chunk) => out.push(chunk));
    child.stderr?.on('data', (chunk) => err.push(chunk));
    child.on('error', (error) => {
      reject(error.code === 'ENOENT' ? new Error(`No se encuentra «${command}» en PATH.`) : error);
    });
    child.on('exit', (code) => {
      resolve({
        code: code ?? 1,
        stdout: Buffer.concat(out).toString('utf8'),
        stderr: Buffer.concat(err).toString('utf8'),
      });
    });
    if (input != null) {
      child.stdin?.write(input);
      child.stdin?.end();
    }
  });
}
