import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchCommunityDragonActiveSet } from './lib/cdragon.mjs';
import { reconcileMetaUpdate } from './lib/integrity.mjs';
import { collectRiotMetaComps } from './lib/riot-api.mjs';
import { validateFullDataset } from './lib/schema.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, '../src/data');

function readJsonIfExists(filePath) {
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

function writeJsonAtomic(filePath, payload) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');
}

export async function runMetaUpdate({
  dataDir = DATA_DIR,
  fetchStaticSet = fetchCommunityDragonActiveSet,
  fetchRiotComps = collectRiotMetaComps,
  dryRun = false,
} = {}) {
  const files = {
    metaVersion: resolve(dataDir, 'meta_version.json'),
    champions: resolve(dataDir, 'champions.json'),
    traits: resolve(dataDir, 'traits.json'),
    items: resolve(dataDir, 'items.json'),
    comps: resolve(dataDir, 'comps.json'),
  };

  const prevMeta = readJsonIfExists(files.metaVersion);
  const existingComps = readJsonIfExists(files.comps) ?? [];

  console.log(
    `[update-meta] Previous version: ${
      prevMeta ? `Set ${prevMeta.setNumber} (Patch ${prevMeta.patchVersion})` : 'none'
    }`,
  );

  // 1. Fetch slim active-set Vietnamese data from CommunityDragon
  const latest = await fetchStaticSet();
  console.log(
    `[update-meta] Active Set detected: Set ${latest.metaVersion.setNumber} (${latest.metaVersion.setName}) • Patch ${latest.metaVersion.patchVersion}`,
  );

  // 2. Optionally fetch Riot API high-elo comps (safe no-op if key absent/expired)
  let riotComps = null;
  try {
    riotComps = await fetchRiotComps({
      activeSetNumber: latest.metaVersion.setNumber,
      patchVersion: latest.metaVersion.patchVersion,
      champions: latest.champions,
      traits: latest.traits,
      completedItems: latest.items.completed,
    });
  } catch (err) {
    console.warn(`[update-meta] Riot API step skipped due to error: ${err.message}`);
  }

  // 3. Reconcile: hard-purge on Set change + strict Cross-Reference Integrity Check
  const reconciled = reconcileMetaUpdate({
    prevMeta,
    nextMeta: latest.metaVersion,
    nextChampions: latest.champions,
    nextTraits: latest.traits,
    nextItems: latest.items,
    existingComps,
    riotComps,
  });

  // 4. Schema validation gate before touching disk
  const validation = validateFullDataset(reconciled);
  if (!validation.valid) {
    throw new Error(`Schema validation failed:\n- ${validation.errors.join('\n- ')}`);
  }

  if (dryRun) {
    console.log('[update-meta] Dry-run complete. Report:', JSON.stringify(reconciled.report));
    return reconciled;
  }

  // 5. On Set change, explicitly unlink old files before writing fresh ones
  if (reconciled.purgedOldSet) {
    console.log(
      `[update-meta] SET CHANGE DETECTED (${prevMeta.setNumber} -> ${reconciled.metaVersion.setNumber}). Purging all old set files...`,
    );
    for (const key of ['champions', 'traits', 'items', 'comps']) {
      if (existsSync(files[key])) {
        rmSync(files[key], { force: true });
      }
    }
  }

  writeJsonAtomic(files.metaVersion, reconciled.metaVersion);
  writeJsonAtomic(files.champions, reconciled.champions);
  writeJsonAtomic(files.traits, reconciled.traits);
  writeJsonAtomic(files.items, reconciled.items);
  writeJsonAtomic(files.comps, reconciled.comps);

  console.log(
    `[update-meta] Done! Champions: ${reconciled.champions.length}, Traits: ${reconciled.traits.length}, Completed items: ${reconciled.items.completed.length}, Comps: ${reconciled.comps.length}.`,
  );
  console.log('[update-meta] Integrity report:', JSON.stringify(reconciled.report));
  return reconciled;
}

// Run when invoked directly via CLI
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const dryRun = process.argv.includes('--dry-run');
  runMetaUpdate({ dryRun }).catch((err) => {
    console.error('[update-meta] Fatal error:', err.message);
    process.exit(1);
  });
}
