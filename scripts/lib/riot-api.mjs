/**
 * Safe Riot Games TFT API client with dual sliding-window rate limiter
 * tailored for Development Keys: 20 req/1s and 100 req/2m.
 *
 * Security:
 * - Reads RIOT_API_KEY strictly from process.env inside Node scripts / GitHub Actions.
 * - NEVER logs the API key and NEVER fails the build if key is absent or expired.
 */

export class RiotRateLimiter {
  constructor({ maxPerSecond = 18, maxPerTwoMinutes = 95 } = {}) {
    this.maxPerSecond = maxPerSecond;
    this.maxPerTwoMinutes = maxPerTwoMinutes;
    this.secondTimestamps = [];
    this.twoMinTimestamps = [];
  }

  async waitForSlot() {
    while (true) {
      const now = Date.now();
      this.secondTimestamps = this.secondTimestamps.filter((ts) => now - ts < 1050);
      this.twoMinTimestamps = this.twoMinTimestamps.filter((ts) => now - ts < 121000);

      if (
        this.secondTimestamps.length < this.maxPerSecond &&
        this.twoMinTimestamps.length < this.maxPerTwoMinutes
      ) {
        this.secondTimestamps.push(now);
        this.twoMinTimestamps.push(now);
        return;
      }

      const waitSecond =
        this.secondTimestamps.length >= this.maxPerSecond
          ? 1050 - (now - this.secondTimestamps[0])
          : 0;
      const waitTwoMin =
        this.twoMinTimestamps.length >= this.maxPerTwoMinutes
          ? 121000 - (now - this.twoMinTimestamps[0])
          : 0;
      const delayMs = Math.max(50, waitSecond, waitTwoMin);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function riotFetchJson(url, apiKey, limiter) {
  await limiter.waitForSlot();
  const res = await fetch(url, {
    headers: { 'X-Riot-Token': apiKey },
    signal: AbortSignal.timeout(15000),
  });

  if (res.status === 429) {
    const retryAfterSec = Number(res.headers.get('Retry-After') || '2');
    await new Promise((resolve) => setTimeout(resolve, Math.min(30, retryAfterSec) * 1000));
    await limiter.waitForSlot();
    const retryRes = await fetch(url, {
      headers: { 'X-Riot-Token': apiKey },
      signal: AbortSignal.timeout(15000),
    });
    if (!retryRes.ok) return { ok: false, status: retryRes.status, data: null };
    return { ok: true, status: retryRes.status, data: await retryRes.json() };
  }

  if (!res.ok) return { ok: false, status: res.status, data: null };
  return { ok: true, status: res.status, data: await res.json() };
}

function buildDefaultBoardPositions(units) {
  const backRowCols = [6, 0, 5, 1, 4, 2, 3];
  const frontRowCols = [3, 4, 2, 5, 1, 6, 0];
  let frontIdx = 0;
  let backIdx = 0;

  return units.map((u) => {
    if (u.role === 'tank') {
      const col = frontRowCols[frontIdx % frontRowCols.length];
      const row = frontIdx < frontRowCols.length ? 0 : 1;
      frontIdx += 1;
      return { ...u, pos: [row, col] };
    }
    const col = backRowCols[backIdx % backRowCols.length];
    const row = backIdx < backRowCols.length ? 3 : 2;
    backIdx += 1;
    return { ...u, pos: [row, col] };
  });
}

/**
 * Optionally collects high-elo TFT matches for the active Set & Patch.
 * Returns null if RIOT_API_KEY is missing, expired (401/403), or insufficient matches found.
 */
export async function collectRiotMetaComps({
  activeSetNumber,
  patchVersion,
  champions,
  traits,
  completedItems,
}) {
  const apiKey = process.env.RIOT_API_KEY?.trim();
  if (!apiKey) {
    console.log('[riot-api] RIOT_API_KEY not set — skipping live match sampling.');
    return null;
  }

  const platform = process.env.RIOT_PLATFORM?.trim() || 'vn2';
  const region = process.env.RIOT_REGION?.trim() || 'sea';
  const limiter = new RiotRateLimiter();

  const champMap = new Map(champions.map((c) => [c.id, c]));
  const traitMap = new Map(traits.map((t) => [t.id, t]));
  const completedItemSet = new Set(completedItems.map((i) => i.id));

  // 1. Fetch Challenger league players (1 request)
  const leagueUrl = `https://${platform}.api.riotgames.com/tft/league/v1/challenger`;
  const leagueRes = await riotFetchJson(leagueUrl, apiKey, limiter);
  if (!leagueRes.ok) {
    console.warn(`[riot-api] Unable to fetch Challenger league (HTTP ${leagueRes.status}). Keeping static comps.`);
    return null;
  }

  const entries = (leagueRes.data?.entries ?? []).slice(0, 8);
  const matchIds = new Set();

  // 2. Gather recent match IDs (up to ~16 requests)
  for (const entry of entries) {
    let puuid = entry.puuid;
    if (!puuid && entry.summonerId) {
      const sumRes = await riotFetchJson(
        `https://${platform}.api.riotgames.com/tft/summoner/v1/summoners/${entry.summonerId}`,
        apiKey,
        limiter,
      );
      if (sumRes.ok) puuid = sumRes.data?.puuid;
    }
    if (!puuid) continue;

    const idsRes = await riotFetchJson(
      `https://${region}.api.riotgames.com/tft/match/v1/matches/by-puuid/${puuid}/ids?count=5`,
      apiKey,
      limiter,
    );
    if (idsRes.ok && Array.isArray(idsRes.data)) {
      for (const mid of idsRes.data) matchIds.add(mid);
    }
    if (matchIds.size >= 25) break;
  }

  // 3. Fetch matches & cluster top-4 boards strictly matching activeSetNumber
  const clusters = new Map();
  let sampledMatches = 0;

  for (const matchId of [...matchIds].slice(0, 25)) {
    const matchRes = await riotFetchJson(
      `https://${region}.api.riotgames.com/tft/match/v1/matches/${matchId}`,
      apiKey,
      limiter,
    );
    if (!matchRes.ok) continue;

    const info = matchRes.data?.info;
    if (!info || Number(info.tft_set_number) !== activeSetNumber) continue;
    if (patchVersion && info.game_version && !String(info.game_version).includes(patchVersion)) {
      continue;
    }
    sampledMatches += 1;

    for (const p of info.participants ?? []) {
      if (Number(p.placement) > 4) continue;
      const activeTraits = (p.traits ?? [])
        .filter((t) => t.tier_current > 0 && traitMap.has(t.name))
        .sort((a, b) => b.num_units - a.num_units);
      if (activeTraits.length === 0) continue;

      const primaryTrait = activeTraits[0];
      const key = `${primaryTrait.name}:${primaryTrait.num_units}`;
      if (!clusters.has(key)) {
        clusters.set(key, {
          primaryTrait,
          placements: [],
          unitCounts: new Map(),
          unitItems: new Map(),
          traitCounts: new Map(),
        });
      }
      const bucket = clusters.get(key);
      bucket.placements.push(Number(p.placement));

      for (const tr of activeTraits.slice(0, 3)) {
        bucket.traitCounts.set(tr.name, Math.max(bucket.traitCounts.get(tr.name) ?? 0, tr.num_units));
      }

      for (const u of p.units ?? []) {
        if (!champMap.has(u.character_id)) continue;
        bucket.unitCounts.set(u.character_id, (bucket.unitCounts.get(u.character_id) ?? 0) + 1);
        if (!bucket.unitItems.has(u.character_id)) bucket.unitItems.set(u.character_id, new Map());
        const itemFreq = bucket.unitItems.get(u.character_id);
        for (const itemName of u.itemNames ?? []) {
          if (completedItemSet.has(itemName)) {
            itemFreq.set(itemName, (itemFreq.get(itemName) ?? 0) + 1);
          }
        }
      }
    }
  }

  if (sampledMatches < 3 || clusters.size === 0) {
    console.log(`[riot-api] Only ${sampledMatches} matching games found for Set ${activeSetNumber}.`);
    return null;
  }

  // 4. Convert clusters into slim Meta Comps
  const rawComps = [...clusters.values()]
    .filter((b) => b.placements.length >= 2)
    .map((bucket) => {
      const avgPlace =
        bucket.placements.reduce((sum, p) => sum + p, 0) / bucket.placements.length;
      const winRate =
        (bucket.placements.filter((p) => p === 1).length / bucket.placements.length) * 100;

      const topUnits = [...bucket.unitCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([champId], idx) => {
          const itemFreq = bucket.unitItems.get(champId) ?? new Map();
          const topItems = [...itemFreq.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([id]) => id);
          const role = idx === 0 ? 'carry' : idx === 1 ? 'tank' : 'support';
          return {
            championId: champId,
            role,
            items: topItems,
          };
        });

      const primaryTraitName = traitMap.get(bucket.primaryTrait.name)?.name ?? bucket.primaryTrait.name;
      const carryName = champMap.get(topUnits[0]?.championId)?.name ?? '';
      const tier = avgPlace <= 3.9 ? 'S' : avgPlace <= 4.3 ? 'A' : 'B';

      return {
        id: `${bucket.primaryTrait.name.toLowerCase()}-${bucket.primaryTrait.num_units}`,
        name: `${primaryTraitName} ${bucket.primaryTrait.num_units} — ${carryName}`,
        tier,
        difficulty: 'Trung bình',
        playstyle: 'Fast 8',
        coreTraits: [...bucket.traitCounts.entries()].slice(0, 3).map(([traitId, count]) => ({
          traitId,
          count,
        })),
        units: buildDefaultBoardPositions(topUnits),
        notes: {
          early: `Giữ máu đầu trận quanh khung ${primaryTraitName} và ghép sớm đồ cho ${carryName}.`,
          mid: `Ổn định đội hình ở cấp 7–8, nâng cấp chủ lực ${carryName} lên 2★.`,
          late: `Hoàn thiện mốc ${bucket.primaryTrait.num_units} ${primaryTraitName} và tối ưu vị trí hàng sau.`,
        },
        avgPlace: Number(avgPlace.toFixed(2)),
        winRate: Number(winRate.toFixed(1)),
      };
    })
    .sort((a, b) => a.avgPlace - b.avgPlace)
    .slice(0, 12);

  console.log(`[riot-api] Built ${rawComps.length} comps from ${sampledMatches} high-elo matches.`);
  return rawComps.length > 0 ? rawComps : null;
}
