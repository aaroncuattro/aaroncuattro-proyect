import path from 'node:path';

import { loadEnvFileIfPresent } from './load-env.mjs';
import { loadBitwardenSecrets } from './secrets-bitwarden.mjs';
import { loadKeePassSecrets } from './secrets-keepass.mjs';

export const SECRETS_FILE = 'local-dev/secrets.local.env';

const PROVIDERS = new Set(['file', 'bitwarden', 'keepass', 'kaspersky']);

export function assertSecretsProvider(provider) {
  if (!PROVIDERS.has(provider)) {
    throw new Error(`--secrets=${provider} no vale. Usa file, bitwarden, keepass o kaspersky.`);
  }
}

export function secretsFilePath(root) {
  return path.join(root, 'local-dev', 'secrets.local.env');
}

function loadFileSecrets(root) {
  const file = secretsFilePath(root);
  const values = loadEnvFileIfPresent(file, SECRETS_FILE);
  if (values === null) return {};
  return values;
}

function loadKasperskySecrets() {
  throw new Error('Kaspersky Password Manager no expone CLI; exporta a secrets.local.env y usa --secrets=file');
}

// Objeto plano clave → valor. No escribe ningún valor en consola.
export async function loadSecrets({ provider, root, config }) {
  assertSecretsProvider(provider);
  switch (provider) {
    case 'file':
      return loadFileSecrets(root);
    case 'bitwarden':
      return loadBitwardenSecrets(config);
    case 'keepass':
      return loadKeePassSecrets(root, config);
    case 'kaspersky':
      return loadKasperskySecrets();
    default:
      throw new Error(`--secrets=${provider} no vale. Usa file, bitwarden, keepass o kaspersky.`);
  }
}
