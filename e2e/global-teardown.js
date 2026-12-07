import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUTH_DIR = path.join(__dirname, '.auth');

export default async function globalTeardown() {
  const phpHelper = path.join(__dirname, 'e2e-db-helper.php');
  try {
    execFileSync('php', [phpHelper, 'teardown'], {
      encoding: 'utf8',
      timeout: 30_000,
    });
  } finally {
    if (fs.existsSync(AUTH_DIR)) {
      fs.rmSync(AUTH_DIR, { recursive: true, force: true });
    }
  }
}
