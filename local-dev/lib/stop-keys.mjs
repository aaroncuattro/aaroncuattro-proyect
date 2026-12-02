import { keepParentStdin } from './spawn.mjs';

const HELP = 'Para parar: q + Enter cierra todo el árbol. Ctrl+C también. Último plan, en otra terminal: node local-dev/stop.mjs';

let onData = null;
let buffer = '';
let paused = false;

export function interpretStopLine(text) {
  const line = String(text).replace(/^\uFEFF/, '').trim().toLowerCase();
  if (line === 'q') return 'quit';
  if (line === 'h') return 'help';
  return null;
}

// Parte un trozo de stdin en líneas. El resto, sin Enter, vuelve en buffer.
export function consumeStopLines(buffer, chunk) {
  const piece = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
  let text = buffer + piece;
  if (text.length > 2048) text = text.slice(-2048);
  const parts = text.split(/\r\n|\n|\r/);
  const rest = parts.pop() ?? '';
  const actions = [];
  for (const part of parts) {
    const action = interpretStopLine(part);
    if (action) actions.push(action);
  }
  return { buffer: rest, actions };
}

export function attachStopKeys(tree) {
  if (!process.stdin.isTTY || onData) return;
  onData = (chunk) => {
    const consumed = consumeStopLines(buffer, chunk);
    buffer = consumed.buffer;
    for (const action of consumed.actions) {
      if (action === 'help') {
        console.error(HELP);
        continue;
      }
      if (action === 'quit') tree.requestStop('quit');
    }
  };
  resumeStopKeys();
}

export function pauseStopKeys() {
  if (!onData || paused) return;
  process.stdin.removeListener('data', onData);
  buffer = '';
  paused = true;
}

export function resumeStopKeys() {
  if (!onData) return;
  buffer = '';
  process.stdin.removeListener('data', onData);
  process.stdin.on('data', onData);
  paused = false;
  keepParentStdin();
}
