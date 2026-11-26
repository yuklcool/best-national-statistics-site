// Build script for ChinaStat Atlas (中数观象), using Node 22 standard library only.
// Copies static portal assets (app/) and rendered captures (screenshots/) into the
// target output directory, then emits a deterministic dossier.json via the vendored
// makefun-frontend builder.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

function copyCleanDirectory(sourcePath: string, targetPath: string): void {
  if (existsSync(targetPath)) {
    rmSync(targetPath, { recursive: true, force: true });
  }
  mkdirSync(targetPath, { recursive: true });
  if (existsSync(sourcePath)) {
    cpSync(sourcePath, targetPath, { recursive: true });
  }
}

function packageSite(): void {
  const appSource = join(repoRoot, 'app');
  if (!existsSync(join(appSource, 'index.html'))) {
    throw new Error('Missing app/index.html in repository root.');
  }

  mkdirSync(outputDir, { recursive: true });

  const appTarget = join(outputDir, 'app');
  const shotsSource = join(repoRoot, 'screenshots');
  const shotsTarget = join(outputDir, 'screenshots');

  copyCleanDirectory(appSource, appTarget);
  copyCleanDirectory(shotsSource, shotsTarget);

  const dossierBytes = buildDossier(outputDir, DOSSIER_LIMITS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
}

packageSite();
