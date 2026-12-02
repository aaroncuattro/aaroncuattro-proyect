import { execFile } from 'node:child_process';

function addPort(ports, value) {
  if (!Number.isInteger(value) || value < 1 || value > 65535) return;
  ports.add(value);
}

// Puertos del orquestador: fronts, backends y el túnel. El puerto del fixture
// postgres-dev no entra salvo que ya sea uno de esos.
export function portsToScan(config) {
  const ports = new Set();
  for (const frontend of config?.frontends ?? []) addPort(ports, frontend?.port);
  for (const backend of config?.backends ?? []) addPort(ports, backend?.port);
  addPort(ports, config?.tunnel?.localPort);
  return [...ports];
}

// Nombres de carpeta de los backends del catálogo (en minúsculas), para
// reconocer su proceso por la línea de comando.
export function backendDirNames(config) {
  const names = [];
  for (const backend of config?.backends ?? []) {
    const name = normalize(backend?.path).split('/').filter(Boolean).pop();
    if (name) names.push(name);
  }
  return names;
}

export function backendPorts(config) {
  const ports = new Set();
  for (const backend of config?.backends ?? []) addPort(ports, backend?.port);
  return ports;
}

function normalize(value) {
  return String(value ?? '').replace(/\\/g, '/').toLowerCase();
}

function isProtected(commandLine) {
  const line = normalize(commandLine).trim();
  if (!line) return false;
  if (/(^|[\s"'])postgres(\.exe)?([\s"']|$)/.test(line)) return true;
  if (/(^|[\s"'])(docker|docker-proxy|com\.docker\.backend)(\.exe)?([\s"']|$)/.test(line)) return true;
  if (line.includes('postgres-dev')) return true;
  return false;
}

// null = no es del orquestador. No usa el texto para imprimir (puede llevar user@host).
export function classifyCommand(commandLine, { port = null, backendPorts: backends = new Set(), backendDirs = [], tunnelPort = null } = {}) {
  const raw = String(commandLine ?? '');
  const line = normalize(raw);
  if (!line.trim()) return null;
  if (isProtected(raw)) return null;

  const isNode = /\bnode(\.exe)?\b/.test(line);
  const isPython = /\bpython(\d+(\.\d+)?)?(\.exe)?\b/.test(line);
  const isPhp = /\bphp(\d+(\.\d+)*)?(\.exe)?\b/.test(line);
  const isSsh = /\bssh(\.exe)?\b/.test(line);

  if (isNode && line.includes('local-dev/start.mjs')) return 'orchestrator';
  if (isNode && (line.includes('@angular/cli') || line.includes('/ng.js') || /\bng(\.js|\.cmd)?\s+serve\b/.test(line))) {
    return 'frontend';
  }
  // React y Vue: servidor de desarrollo de Vite.
  if (isNode && (line.includes('vite/bin/vite.js') || /\bvite(\.js|\.cmd)?\b/.test(line))) return 'frontend';
  if (isPython && backendDirs.some((dir) => line.includes(dir))) {
    return 'backend';
  }
  if (isPython && (line.includes('app.py') || line.includes('uvicorn')) && port != null && backends.has(port)) {
    return 'backend';
  }
  // Node.js: node --watch <entry> (o el hijo que lanza) escuchando en un puerto
  // de backend del catálogo. El orquestador ya se ha descartado arriba.
  if (isNode && port != null && backends.has(port)) return 'backend';
  // Laravel: php artisan serve y el php -S (server.php) que lanza.
  if (isPhp && backendDirs.some((dir) => line.includes(dir))) return 'backend';
  if (isPhp && (line.includes('artisan') || line.includes('server.php')) && port != null && backends.has(port)) {
    return 'backend';
  }
  if (isSsh && tunnelPort != null && new RegExp(`-l\\s*${tunnelPort}:`, 'i').test(raw)) return 'tunnel';
  return null;
}

function execText(command, args) {
  return new Promise((resolve, reject) => {
    execFile(command, args, {
      windowsHide: true,
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
      timeout: 20000,
    }, (error, stdout, stderr) => {
      if (error?.code === 'ENOENT') {
        reject(error);
        return;
      }
      if (error && !stdout && error.killed) {
        reject(error);
        return;
      }
      resolve({ stdout: stdout ?? '', stderr: stderr ?? '', error });
    });
  });
}

function parseNetstat(stdout) {
  const found = [];
  for (const row of String(stdout).split(/\r?\n/)) {
    const parts = row.trim().split(/\s+/);
    if (parts.length < 5 || parts[0] !== 'TCP') continue;
    const state = parts[3].toUpperCase();
    if (state !== 'LISTENING' && state !== 'ESCUCHANDO') continue;
    const port = Number(parts[1].split(':').pop());
    const pid = Number(parts[4]);
    if (!Number.isInteger(port) || !Number.isInteger(pid) || pid <= 0) continue;
    found.push({ port, pid });
  }
  return found;
}

async function windowsCommandLines(pids) {
  const unique = [...new Set(pids)].filter((pid) => Number.isInteger(pid) && pid > 0);
  const lines = new Map();
  if (unique.length === 0) return lines;
  const script = [
    '[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false',
    `$ids = @(${unique.join(',')})`,
    'Get-CimInstance Win32_Process | Where-Object { $ids -contains $_.ProcessId } | ForEach-Object {',
    "  $cmd = ([string]$_.CommandLine) -replace '[\\r\\n\\t]+', ' '",
    "  Write-Output ($_.ProcessId.ToString() + [char]9 + $cmd)",
    '}',
  ].join('\n');
  const { stdout } = await execText('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script]);
  for (const row of stdout.split(/\r?\n/)) {
    if (!row.trim()) continue;
    const tab = row.indexOf('\t');
    if (tab < 0) continue;
    const pid = Number(row.slice(0, tab).trim());
    const command = row.slice(tab + 1).trim();
    if (!Number.isInteger(pid) || pid <= 0) continue;
    lines.set(pid, command);
  }
  return lines;
}

async function windowsListeners(ports) {
  const wanted = new Set(ports);
  const { stdout, error } = await execText('netstat', ['-ano', '-p', 'tcp']);
  if (error && !stdout) {
    throw new Error('No se pudo consultar los puertos en escucha (netstat).');
  }
  const hits = parseNetstat(stdout).filter((item) => wanted.has(item.port));
  const commands = await windowsCommandLines(hits.map((item) => item.pid));
  return hits.map((item) => ({ ...item, command: commands.get(item.pid) ?? '' }));
}

function parseSs(stdout, ports) {
  const wanted = new Set(ports);
  const found = [];
  for (const row of String(stdout).split(/\r?\n/)) {
    const portMatch = row.match(/:(\d+)\s/);
    const pidMatch = row.match(/pid=(\d+)/);
    if (!portMatch || !pidMatch) continue;
    const port = Number(portMatch[1]);
    const pid = Number(pidMatch[1]);
    if (!wanted.has(port) || !Number.isInteger(pid) || pid <= 0) continue;
    found.push({ port, pid });
  }
  return found;
}

async function unixCommandLine(pid) {
  try {
    const { stdout } = await execText('ps', ['-p', String(pid), '-o', 'args=']);
    return stdout.trim();
  } catch (error) {
    if (error?.code === 'ENOENT') return '';
    return '';
  }
}

async function unixListeners(ports) {
  let hits = [];
  try {
    const args = ['-nP', '-sTCP:LISTEN'];
    for (const port of ports) args.push(`-iTCP:${port}`);
    const { stdout } = await execText('lsof', args);
    const pids = new Set();
    for (const row of stdout.split(/\r?\n/)) {
      const columns = row.trim().split(/\s+/);
      if (columns.length < 2 || columns[0] === 'COMMAND') continue;
      const pid = Number(columns[1]);
      const address = columns.find((column) => /:\d+$/.test(column));
      if (!Number.isInteger(pid) || pid <= 0 || !address) continue;
      const port = Number(address.split(':').pop());
      if (!ports.includes(port) || pids.has(`${pid}:${port}`)) continue;
      pids.add(`${pid}:${port}`);
      hits.push({ port, pid });
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') throw new Error('No se pudo consultar los puertos en escucha (lsof).');
    try {
      const { stdout } = await execText('ss', ['-ltnp']);
      hits = parseSs(stdout, ports);
    } catch (ssError) {
      if (ssError?.code === 'ENOENT') {
        throw new Error('No se puede ver quién escucha: falta lsof o ss.');
      }
      throw new Error('No se pudo consultar los puertos en escucha (ss).');
    }
  }
  const withCommand = [];
  for (const item of hits) {
    withCommand.push({ ...item, command: await unixCommandLine(item.pid) });
  }
  return withCommand;
}

export async function listenersOnPorts(ports) {
  if (ports.length === 0) return [];
  if (process.platform === 'win32') return windowsListeners(ports);
  return unixListeners(ports);
}

export async function commandLineOf(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return '';
  if (process.platform === 'win32') {
    const lines = await windowsCommandLines([pid]);
    return lines.get(pid) ?? '';
  }
  return unixCommandLine(pid);
}
