import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const IGNORED_DIRS = new Set(['node_modules', '.git']);
const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.yml',
  '.yaml',
  '.html',
  '.css',
  '.md',
  '.webmanifest',
  '.example',
]);

const SECRET_PATTERNS = [
  { name: 'Riot API Key literal', regex: /RGAPI-[0-9a-fA-F]{8,}-[0-9a-fA-F-]{10,}/ },
  { name: 'Hardcoded RIOT_API_KEY value', regex: /RIOT_API_KEY\s*=\s*['"]?[A-Za-z0-9_-]{12,}/ },
  { name: 'Private key block', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'Exposed VITE_RIOT secret', regex: /VITE_RIOT_API_KEY/ },
];

const FRONTEND_FORBIDDEN_PATTERNS = [
  { name: 'RIOT_API_KEY referenced in client/build', regex: /RIOT_API_KEY/ },
  { name: 'X-Riot-Token header in client/build', regex: /X-Riot-Token/ },
  { name: 'CommunityDragon 23MB JSON fetched in client', regex: /cdragon\/tft\/vi_vn\.json/ },
];

function walkFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    if (IGNORED_DIRS.has(entry)) continue;
    const full = resolve(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFiles(full, acc);
    } else {
      acc.push(full);
    }
  }
  return acc;
}

const violations = [];

// 1. Ensure no real .env files exist in repo root or dist/
for (const forbiddenFile of ['.env', '.env.local', '.env.production', 'dist/.env']) {
  const full = resolve(ROOT, forbiddenFile);
  if (existsSync(full)) {
    violations.push(`Forbidden secret file present: ${forbiddenFile}`);
  }
}

// 2. Verify .gitignore protects .env, node_modules, dist
const gitignorePath = resolve(ROOT, '.gitignore');
if (!existsSync(gitignorePath)) {
  violations.push('Missing .gitignore file');
} else {
  const gitignore = readFileSync(gitignorePath, 'utf-8');
  for (const rule of ['.env', 'node_modules/', 'dist/']) {
    if (!gitignore.includes(rule)) {
      violations.push(`.gitignore missing required entry: ${rule}`);
    }
  }
}

// 3. Scan all project files + dist/ + .github/workflows/
for (const filePath of walkFiles(ROOT)) {
  const rel = relative(ROOT, filePath).replace(/\\/g, '/');
  if (rel === 'scripts/security-audit.mjs') continue;
  const ext = extname(filePath);
  if (!TEXT_EXTENSIONS.has(ext) && !rel.endsWith('.gitignore')) continue;

  const content = readFileSync(filePath, 'utf-8');

  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(content)) {
      violations.push(`${pat.name} detected in ${rel}`);
    }
  }

  if (rel.startsWith('src/') || rel.startsWith('dist/') || rel.startsWith('public/')) {
    for (const pat of FRONTEND_FORBIDDEN_PATTERNS) {
      if (pat.regex.test(content)) {
        violations.push(`${pat.name} detected in ${rel}`);
      }
    }
  }
}

// 4. Verify GitHub Actions workflow uses secrets.RIOT_API_KEY safely
const workflowPath = resolve(ROOT, '.github/workflows/update-meta.yml');
if (!existsSync(workflowPath)) {
  violations.push('Missing .github/workflows/update-meta.yml');
} else {
  const wf = readFileSync(workflowPath, 'utf-8');
  if (!wf.includes('secrets.RIOT_API_KEY')) {
    violations.push('Workflow should wire RIOT_API_KEY via GitHub Secrets');
  }
  if (/echo\s+.*RIOT_API_KEY/i.test(wf)) {
    violations.push('Workflow must never echo RIOT_API_KEY');
  }
}

if (violations.length > 0) {
  console.error('[security-audit] FAILED with violations:');
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log('[security-audit] PASSED — 0 secret leaks, 0 frontend key references, .gitignore & workflow verified.');
