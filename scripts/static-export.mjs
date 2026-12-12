import { spawn } from 'node:child_process';
import { access, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const api = path.join(root, 'app', 'api');
const stash = path.join(root, '.companion-api-stash');

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

if (await exists(stash)) {
  if (await exists(api)) await rm(stash, { recursive: true, force: true });
  else await rename(stash, api);
}

let moved = false;
if (await exists(api)) {
  await rename(api, stash);
  moved = true;
}

const code = await new Promise(resolve => {
  const child = spawn(process.execPath, [path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, STATIC_EXPORT: '1' },
  });
  child.on('exit', status => resolve(status ?? 1));
  child.on('error', () => resolve(1));
});

if (moved && await exists(stash)) {
  if (await exists(api)) await rm(api, { recursive: true, force: true });
  await rename(stash, api);
}

process.exit(code);
