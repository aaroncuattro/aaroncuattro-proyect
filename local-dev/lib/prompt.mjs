import readline from 'node:readline';

import { pauseStopKeys, resumeStopKeys } from './stop-keys.mjs';

// Pide un secreto por TTY. No escribe el valor ni lo devuelve a la consola.
// Mientras pregunta, q+Enter no cuenta: esa línea es el secreto.
export function promptHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      reject(new Error(
        'Hace falta una terminal interactiva para escribir la contraseña. No se lee por un pipe ni se anota en el log.',
      ));
      return;
    }
    pauseStopKeys();
    let settled = false;
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    const finish = (cb, value) => {
      if (settled) return;
      settled = true;
      rl.close();
      resumeStopKeys();
      cb(value);
    };
    const write = rl.output.write.bind(rl.output);
    rl._writeToOutput = (stringToWrite) => {
      if (stringToWrite.startsWith(question) || /[\r\n]/.test(stringToWrite)) write(stringToWrite);
    };
    rl.on('SIGINT', () => {
      finish(resolve, '');
      process.kill(process.pid, 'SIGINT');
    });
    rl.question(question, (answer) => finish(resolve, answer));
  });
}
