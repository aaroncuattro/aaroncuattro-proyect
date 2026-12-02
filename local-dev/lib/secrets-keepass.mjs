import { existsSync } from 'node:fs';
import path from 'node:path';

import { promptHidden } from './prompt.mjs';
import { runCaptured } from './run.mjs';
import { commandOnPath } from './which.mjs';

const MISSING_CLI = 'No está keepassxc-cli en PATH. KeePass 2 clásico no tiene una CLI útil: exporta las claves a local-dev/secrets.local.env y usa --secrets=file, o instala KeePassXC.';

function fail(message) {
  throw new Error(message);
}

export function keepassItems(config) {
  const items = config.secrets?.providers?.keepass?.items;
  if (!items || typeof items !== 'object' || Array.isArray(items)) {
    fail('services.json: falta secrets.providers.keepass.items (clave → nombre de entrada o { entry, attribute }).');
  }
  const map = new Map();
  for (const [key, value] of Object.entries(items)) {
    map.set(key, normalizeEntry(value, `secrets.providers.keepass.items.${key}`));
  }
  if (map.size === 0) fail('services.json: secrets.providers.keepass.items está vacío.');
  return map;
}

function normalizeEntry(value, label) {
  if (typeof value === 'string' && value.trim() !== '') {
    assertName(value.trim(), label);
    return { entry: value.trim(), attribute: 'Password' };
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const entryRaw = typeof value.entry === 'string' ? value.entry : value.item;
    const attributeRaw = typeof value.attribute === 'string' ? value.attribute : value.field;
    if (typeof entryRaw === 'string' && entryRaw.trim() !== '') {
      const entry = entryRaw.trim();
      const attribute = typeof attributeRaw === 'string' && attributeRaw.trim() !== '' ? attributeRaw.trim() : 'Password';
      assertName(entry, label);
      assertName(attribute, `${label}.attribute`);
      return { entry, attribute };
    }
  }
  fail(`services.json: ${label} tiene que ser un nombre de entrada o { entry, attribute }.`);
}

function assertName(value, label) {
  if (/[\r\n]/.test(value)) fail(`services.json: ${label} no puede tener saltos de línea.`);
}

export function keepassDatabasePath(root, config) {
  const fromEnv = typeof process.env.KEEPASS_DB === 'string' ? process.env.KEEPASS_DB.trim() : '';
  const configured = config.secrets?.providers?.keepass?.database;
  const fromConfig = typeof configured === 'string' ? configured.trim() : '';
  const raw = fromEnv || fromConfig;
  if (!raw) {
    fail('Falta la ruta del .kdbx. Define KEEPASS_DB en el entorno (recomendado) o secrets.providers.keepass.database en services.json.');
  }
  return path.resolve(root, raw);
}

function trimTrailingNewline(value) {
  return value.replace(/\r?\n$/, '');
}

export async function loadKeePassSecrets(root, config) {
  if (!commandOnPath('keepassxc-cli')) fail(MISSING_CLI);
  const database = keepassDatabasePath(root, config);
  if (!existsSync(database)) {
    fail(`No existe el .kdbx indicado por KEEPASS_DB o secrets.providers.keepass.database (${database}).`);
  }
  const items = keepassItems(config);
  console.error('[secrets] KeePassXC: se pide la contraseña maestra por la terminal. No se muestra ni se guarda en el log.');
  const password = await promptHidden('Contraseña maestra de KeePassXC: ');
  if (password === '') fail('La contraseña maestra de KeePassXC está vacía.');
  if (/[\r\n]/.test(password)) fail('La contraseña maestra de KeePassXC no puede llevar saltos de línea.');

  const secrets = {};
  for (const [key, ref] of items) {
    const result = await runCaptured(
      'keepassxc-cli',
      ['show', '-q', '-s', '-a', ref.attribute, database, ref.entry],
      { input: `${password}\n` },
    );
    if (result.code !== 0) {
      fail(`KeePassXC no pudo leer «${ref.entry}» (${ref.attribute}). Revisa la entrada, el atributo, la base o la contraseña maestra. La contraseña no se imprime.`);
    }
    const value = trimTrailingNewline(result.stdout);
    if (value === '') fail(`KeePassXC devolvió vacío «${ref.entry}» (${ref.attribute}).`);
    secrets[key] = value;
  }
  return secrets;
}
