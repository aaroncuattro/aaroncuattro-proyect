import { spawn } from 'node:child_process';

import { runCaptured } from './run.mjs';
import { commandOnPath } from './which.mjs';

function fail(message) {
  throw new Error(message);
}

export function bitwardenItems(config) {
  const items = config.secrets?.providers?.bitwarden?.items;
  if (!items || typeof items !== 'object' || Array.isArray(items)) {
    fail('services.json: falta secrets.providers.bitwarden.items (clave → nombre de item o { item, field }).');
  }
  const map = new Map();
  for (const [key, value] of Object.entries(items)) {
    map.set(key, normalizeItem(value, `secrets.providers.bitwarden.items.${key}`));
  }
  if (map.size === 0) fail('services.json: secrets.providers.bitwarden.items está vacío.');
  return map;
}

function normalizeItem(value, label) {
  if (typeof value === 'string' && value.trim() !== '') {
    assertName(value.trim(), label);
    return { item: value.trim(), field: 'password' };
  }
  if (value && typeof value === 'object' && !Array.isArray(value) && typeof value.item === 'string' && value.item.trim() !== '') {
    const item = value.item.trim();
    const field = typeof value.field === 'string' && value.field.trim() !== '' ? value.field.trim() : 'password';
    assertName(item, label);
    assertName(field, `${label}.field`);
    return { item, field };
  }
  fail(`services.json: ${label} tiene que ser un nombre de item o { item, field }.`);
}

function assertName(value, label) {
  if (/[\r\n]/.test(value)) fail(`services.json: ${label} no puede tener saltos de línea.`);
}

function safeText(text, session) {
  let cleaned = String(text ?? '').trim();
  if (session) cleaned = cleaned.split(session).join('[sesión]');
  if (cleaned.length > 400) cleaned = `${cleaned.slice(0, 400)}…`;
  return cleaned;
}

function bwEnv(session) {
  if (!session) return process.env;
  return { ...process.env, BW_SESSION: session };
}

async function bwStatus(session) {
  const result = await runCaptured('bw', ['status'], { env: bwEnv(session) });
  if (result.code !== 0) {
    const detail = safeText(result.stderr, session);
    fail(detail ? `Bitwarden CLI no respondió a «bw status». ${detail}` : 'Bitwarden CLI no respondió a «bw status».');
  }
  try {
    const parsed = JSON.parse(result.stdout);
    if (typeof parsed.status !== 'string') fail('Bitwarden CLI devolvió un estado sin «status».');
    return parsed.status;
  } catch {
    fail('Bitwarden CLI devolvió un estado que no es JSON.');
  }
}

function unlockRaw() {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error(
        'La caja de Bitwarden está bloqueada y no hay BW_SESSION ni una terminal interactiva. Ejecuta «bw unlock --raw», exporta BW_SESSION y relanza, o usa --secrets=file.',
      ));
      return;
    }
    const child = spawn('bw', ['unlock', '--raw'], {
      env: process.env,
      windowsHide: true,
      shell: false,
      stdio: ['inherit', 'pipe', 'inherit'],
    });
    const out = [];
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.on('error', (error) => {
      reject(error.code === 'ENOENT' ? new Error('No se encuentra «bw» en PATH.') : error);
    });
    child.on('exit', (code) => {
      const session = Buffer.concat(out).toString('utf8').trim();
      if (code !== 0 || session === '') {
        reject(new Error('No se pudo desbloquear Bitwarden. La sesión no se imprime. Puedes usar --secrets=file.'));
        return;
      }
      resolve(session);
    });
  });
}

function fieldValue(item, field) {
  const login = item?.login && typeof item.login === 'object' ? item.login : {};
  const name = field.toLowerCase();
  if (name === 'password') return stringOrEmpty(login.password);
  if (name === 'username' || name === 'user') return stringOrEmpty(login.username);
  if (name === 'notes' || name === 'note') return stringOrEmpty(item.notes);
  if (name === 'uri' || name === 'url' || name === 'host') {
    const uri = Array.isArray(login.uris) ? login.uris.find((entry) => entry && typeof entry.uri === 'string') : undefined;
    if (uri?.uri) return uri.uri;
  }
  if (Array.isArray(item?.fields)) {
    const custom = item.fields.find((entry) => entry && entry.name === field);
    if (custom) return stringOrEmpty(custom.value);
  }
  return '';
}

function stringOrEmpty(value) {
  return typeof value === 'string' ? value : '';
}

async function readItem(session, ref) {
  const result = await runCaptured('bw', ['get', 'item', ref.item], { env: bwEnv(session) });
  if (result.code !== 0) {
    const detail = safeText(result.stderr, session);
    const extra = detail ? ` ${detail}` : '';
    fail(`Bitwarden no devolvió el item «${ref.item}».${extra}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(result.stdout);
  } catch {
    fail(`Bitwarden devolvió un item «${ref.item}» que no es JSON.`);
  }
  const value = fieldValue(parsed, ref.field);
  if (value === '') fail(`El item «${ref.item}» de Bitwarden no trae el campo «${ref.field}».`);
  return value;
}

export async function loadBitwardenSecrets(config) {
  if (!commandOnPath('bw')) {
    fail('No está la CLI «bw» en PATH. Instala Bitwarden CLI (bw) o usa --secrets=file.');
  }
  const items = bitwardenItems(config);
  let session = typeof process.env.BW_SESSION === 'string' ? process.env.BW_SESSION.trim() : '';
  if (!session) {
    const status = await bwStatus('');
    if (status === 'unauthenticated') {
      fail('Bitwarden CLI no tiene sesión. Ejecuta «bw login» en esta terminal y vuelve a lanzar el orquestador.');
    }
    console.error('[secrets] Bitwarden: desbloqueo con «bw unlock» (la sesión no se imprime).');
    session = await unlockRaw();
  }

  const secrets = {};
  for (const [key, ref] of items) {
    secrets[key] = await readItem(session, ref);
  }
  return secrets;
}
