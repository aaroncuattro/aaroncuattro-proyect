import { spawnSync } from 'node:child_process';

export function commandOnPath(command) {
  const locator = process.platform === 'win32' ? 'where' : 'which';
  const result = spawnSync(locator, [command], { windowsHide: true, stdio: 'ignore' });
  return result.status === 0;
}
