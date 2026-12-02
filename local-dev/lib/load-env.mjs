import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;

function parseEnv(text, label) {
  let source = text;
  if (source.charCodeAt(0) === 0xfeff) source = source.slice(1);

  const env = {};
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i].trim();
    if (line === '' || line.startsWith('#')) continue;
    if (line.startsWith('export ')) line = line.slice('export '.length).trim();

    const eq = line.indexOf('=');
    if (eq < 1) {
      throw new Error(`${label}: la línea ${i + 1} no tiene forma CLAVE=valor.`);
    }
    const key = line.slice(0, eq).trim();
    if (!KEY.test(key)) {
      throw new Error(`${label}: la línea ${i + 1} tiene una clave no válida.`);
    }
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    // Vacío no cuenta: no pisa un valor ya resuelto ni se trata como secreto presente.
    if (value === '') continue;
    env[key] = value;
  }
  return env;
}

// Lee un .env a un objeto. No interpola, no escribe process.env y no registra valores.
export function loadEnvFile(file, label) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    if (error && error.code === 'ENOENT') throw new Error(`Falta ${label}.`);
    throw error;
  }
  return parseEnv(text, label);
}

// null si el archivo no existe. Presente pero sin claves útiles devuelve {}.
export function loadEnvFileIfPresent(file, label) {
  if (!existsSync(file)) return null;
  return loadEnvFile(file, label);
}

export function envFile(dir) {
  return path.join(dir, '.env');
}

export function hasEnvFile(dir) {
  return existsSync(envFile(dir));
}
