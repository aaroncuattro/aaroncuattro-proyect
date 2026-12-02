import { existsSync } from 'node:fs';
import path from 'node:path';

import { hasEnvFile } from './load-env.mjs';
import { stdioWithoutStdin } from './spawn.mjs';

// Solo con --db. No abre túnel y no lee el .env del fixture hacia el proceso Flask.
export async function startDatabase(tree, root, database) {
  if (database.engine !== 'postgres') {
    throw new Error(`«${database.engine}» no implementado.`);
  }
  if (database.startWhen !== 'flag-db') {
    throw new Error(`«${database.startWhen}» no implementado. El fixture solo arranca con --db (startWhen «flag-db»).`);
  }

  const dir = path.resolve(root, database.path);
  if (!existsSync(dir)) {
    throw new Error(`No existe el fixture ${database.path}.`);
  }
  if (!existsSync(path.join(dir, 'docker-compose.yml')) && !existsSync(path.join(dir, 'compose.yaml'))) {
    throw new Error(`No hay un compose en ${database.path}.`);
  }
  if (!hasEnvFile(dir)) {
    throw new Error(
      `Falta ${database.path}/.env. Copia .env.example a .env en el fixture. El orquestador no imprime su contenido.`,
    );
  }

  console.error(`[${database.id}] docker compose up -d (fixture de CI/contrato; sin túnel)`);
  const code = await tree.runOnce(database.id, 'docker', ['compose', 'up', '-d'], {
    cwd: dir,
    env: process.env,
    stdio: stdioWithoutStdin,
  });
  if (tree.shuttingDown) return;
  if (code !== 0) {
    throw new Error(`docker compose up -d falló en ${database.path} (código ${code}).`);
  }
}
