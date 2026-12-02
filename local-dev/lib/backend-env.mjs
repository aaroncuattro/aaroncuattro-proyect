// Claves que fija el orquestador según el runtime del backend. Ganan siempre.
const OWNED_BY_RUNTIME = {
  flask: ['PORT', 'POSTGRES_HOST', 'POSTGRES_PORT', 'DB_COMPARTIDA', 'PYTHONUNBUFFERED'],
  fastapi: ['PORT', 'POSTGRES_HOST', 'POSTGRES_PORT', 'DB_COMPARTIDA', 'PYTHONUNBUFFERED'],
  nodejs: ['PORT', 'POSTGRES_HOST', 'POSTGRES_PORT', 'DB_COMPARTIDA'],
  // Laravel recibe el puerto por argumento (artisan serve --port).
  laravel: ['DB_HOST', 'DB_PORT', 'DB_AUTH_HOST', 'DB_AUTH_PORT', 'DB_COMPARTIDA'],
};
const OWNED = new Set(Object.values(OWNED_BY_RUNTIME).flat());

export function assertBackendEnvContract(backend) {
  const id = backend.id;
  if (!backend.envDefaults || typeof backend.envDefaults !== 'object' || Array.isArray(backend.envDefaults)) {
    throw new Error(`services.json: falta backends.${id}.envDefaults.`);
  }
  for (const [key, value] of Object.entries(backend.envDefaults)) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`services.json: backends.${id}.envDefaults.${key} tiene que ser texto no vacío.`);
    }
  }
  if (!backend.secretEnv || typeof backend.secretEnv !== 'object' || Array.isArray(backend.secretEnv)) {
    throw new Error(`services.json: falta backends.${id}.secretEnv.`);
  }
  for (const [key, aliases] of Object.entries(backend.secretEnv)) {
    if (!Array.isArray(aliases) || aliases.length === 0 || aliases.some((alias) => typeof alias !== 'string' || alias.trim() === '')) {
      throw new Error(`services.json: backends.${id}.secretEnv.${key} tiene que ser una lista de claves.`);
    }
  }
  if (!Array.isArray(backend.requiredEnv) || backend.requiredEnv.some((key) => typeof key !== 'string')) {
    throw new Error(`services.json: backends.${id}.requiredEnv tiene que ser una lista de claves.`);
  }
  for (const key of backend.requiredEnv) {
    if (OWNED.has(key)) continue;
    if (Object.prototype.hasOwnProperty.call(backend.envDefaults, key)) continue;
    if (Object.prototype.hasOwnProperty.call(backend.secretEnv, key)) continue;
    // Laravel lee su propio .env: una clave requerida puede venir solo de ahí.
    if (backend.runtime === 'laravel') continue;
    throw new Error(
      `services.json: ${id}.requiredEnv incluye ${key}, que no sale de envDefaults, secretEnv ni del orquestador.`,
    );
  }
}

function matchingAlias(secrets, aliases) {
  for (const alias of aliases) {
    const value = secrets?.[alias];
    if (typeof value === 'string' && value !== '') return alias;
  }
  return undefined;
}

function applyOverrides(target, runtime, { port, postgresPort, sharedDatabase }) {
  if (runtime === 'laravel') {
    target.DB_HOST = '127.0.0.1';
    target.DB_PORT = String(postgresPort);
    target.DB_AUTH_HOST = '127.0.0.1';
    target.DB_AUTH_PORT = String(postgresPort);
  } else {
    target.PORT = port;
    target.POSTGRES_HOST = '127.0.0.1';
    target.POSTGRES_PORT = String(postgresPort);
    if (runtime !== 'nodejs') target.PYTHONUNBUFFERED = '1';
  }
  if (sharedDatabase) target.DB_COMPARTIDA = 'true';
  else delete target.DB_COMPARTIDA;
}

// Fusiona defaults, .env opcional del repo y secretos. Los overrides del orquestador ganan.
// env = vista completa (para comprobar requiredEnv). processEnv = lo que se inyecta al
// proceso: en Laravel no se inyecta el .env del repo (Laravel lo lee solo y una
// variable del proceso ganaría a su propio .env, con comillas incluidas).
export function assembleBackendEnv({ backend, repoEnv, secrets, postgresPort, sharedDatabase }) {
  const runtime = backend.runtime;
  const injected = { ...backend.envDefaults };
  const env = { ...backend.envDefaults };
  for (const [key, value] of Object.entries(repoEnv ?? {})) {
    if (typeof value !== 'string' || value === '') continue;
    env[key] = value;
    if (runtime !== 'laravel') injected[key] = value;
  }
  const usedAliases = {};
  for (const [target, aliases] of Object.entries(backend.secretEnv)) {
    const alias = matchingAlias(secrets, aliases);
    if (alias !== undefined) {
      env[target] = secrets[alias];
      injected[target] = secrets[alias];
      usedAliases[target] = alias;
    }
  }

  const port = String(backend.port);
  const portNote = runtime !== 'laravel' && typeof env.PORT === 'string' && env.PORT !== port;
  const options = { port, postgresPort, sharedDatabase };
  applyOverrides(env, runtime, options);
  applyOverrides(injected, runtime, options);

  const missing = backend.requiredEnv.filter((key) => typeof env[key] !== 'string' || env[key].trim() === '');
  return { env: injected, missing, portNote, usedAliases };
}
