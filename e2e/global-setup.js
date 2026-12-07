import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUTH_DIR = path.join(__dirname, '.auth');
const CREDS_FILE = path.join(AUTH_DIR, 'e2e-users.json');

export default async function globalSetup() {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  const phpHelper = path.join(__dirname, 'e2e-db-helper.php');

  const stdout = execFileSync('php', [phpHelper, 'setup'], {
    encoding: 'utf8',
    timeout: 30_000,
  });

  const users = JSON.parse(stdout.trim());
  fs.writeFileSync(CREDS_FILE, JSON.stringify(users, null, 2), 'utf8');
}
