/**
 * Safe Riot Games TFT API client with dual sliding-window rate limiter
 * tailored for Development Keys: 20 req/1s and 100 req/2m.
 *
 * Security:
 * - Reads RIOT_API_KEY strictly from process.env inside Node scripts / GitHub Actions.
 * - NEVER logs the API key and NEVER fails the build if key is absent or expired.
 */

export const PLATFORM_TO_REGION = Object.freeze({
  // SEA / APAC
  vn2: 'sea',
  sg2: 'sea',
  tw2: 'sea',
  oc1: 'sea',
  ph2: 'sea',
  th2: 'sea',
  // ASIA
  kr: 'asia',
  jp1: 'asia',
  // AMERICAS
  na1: 'americas',
  br1: 'americas',
  la1: 'americas',
  la2: 'americas',
  // EUROPE
  euw1: 'europe',
  eun1: 'europe',
  tr1: 'europe',
  ru: 'europe',
  me1: 'europe',
});

const STANDARD_QUEUE_IDS = new Set([1100, 1090]); // 1100 = Ranked TFT, 1090 = Normal TFT
const TANK_ITEM_HINTS = [
  'Warmogs',
  'Gargoyle',
  'Sunfire',
  'Bramble',
  'DragonsClaw',
  'Evenshroud',
  'SpiritVisage',
  'ProtectorsVow',
  'SteadfastHeart',
  'IonicSpark',
  'Crownguard',
  'Redemption',
];

export function resolveRiotRouting(rawPlatform, rawRegion) {
  const platform = String(rawPlatform || 'vn2').trim().toLowerCase();
  const expectedRegion = PLATFORM_TO_REGION[platform] || 'sea';
  const requestedRegion = rawRegion ? String(rawRegion).trim().toLowerCase() : '';

  if (requestedRegion && requestedRegion !== expectedRegion && PLATFORM_TO_REGION[platform]) {
    console.warn(
      `[riot-api] RIOT_REGION="${requestedRegion}" mismatches platform "${platform}"; auto-correcting to "${expectedRegion}".`,
    );
  }

  return {
    platform,
    region: PLATFORM_TO_REGION[platform] ? expectedRegion : requestedRegion || expectedRegion,
  };
}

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

async function riotFetchJson(url, apiKey, limiter, fetchImpl = fetch) {
  await limiter.waitForSlot();
  try {
    const res = await fetchImpl(url, {
      headers: { 'X-Riot-Token': apiKey },
      signal: AbortSignal.timeout(15000),
    });

    if (res.status === 429) {
      const retryAfterSec = Number(res.headers.get('Retry-After') || '2');
      await new Promise((resolve) => setTimeout(resolve, Math.min(30, retryAfterSec) * 1000));
      await limiter.waitForSlot();
      const retryRes = await fetchImpl(url, {
        headers: { 'X-Riot-Token': apiKey },
        signal: AbortSignal.timeout(15000),
      });
      if (!retryRes.ok) return { ok: false, status: retryRes.status, data: null };
      return { ok: true, status: retryRes.status, data: await retryRes.json() };
    }

    if (!res.ok) return { ok: false, status: res.status, data: null };
    return { ok: true, status: res.status, data: await res.json() };
  } catch {
    return { ok: false, status: 'NETWORK_ERROR', data: null };
  }
}

function buildLookupIndex(entries, getKey = (x) => x.id) {
  const exact = new Map();
  const lower = new Map();
  const suffix = new Map();

  for (const item of entries) {
    const id = getKey(item);
    exact.set(id, item);
    lower.set(id.toLowerCase(), item);
    // Normalized suffix after TFT_Item_ / DA_ / TFT19_ / DA_19_ for cross-prefix matching
    const stripped = id
      .replace(/^(TFT\d*_|TFT_Item_|DA_Component_|DA_19_|DA_)/i, '')
      .toLowerCase();
    if (stripped && !suffix.has(stripped)) {
      suffix.set(stripped, item);
    }
  }

  return (rawId) => {
    if (typeof rawId !== 'string' || !rawId) return undefined;
    const direct = exact.get(rawId) ?? lower.get(rawId.toLowerCase());
    if (direct) return direct;
    const stripped = rawId
      .replace(/^(TFT\d*_|TFT_Item_|DA_Component_|DA_19_|DA_)/i, '')
      .toLowerCase();
    return suffix.get(stripped);
  };
}

/**
 * Evaluates whether a Riot TFT match belongs to the active Set and a standard game mode.
 * Note: Does NOT reject based on marketing patch string (e.g. "19.2") because Riot's
 * info.game_version carries the underlying LoL engine build (e.g. "Version 16.24...").
 */
export function evaluateMatchEligibility(info, activeSetNumber) {
  if (!info || typeof info !== 'object') {
    return { eligible: false, reason: 'missingInfo' };
  }

  const setNum = Number(info.tft_set_number);
  const coreName = String(info.tft_set_core_name ?? '');
  const setMatches =
    setNum === activeSetNumber || new RegExp(`set${activeSetNumber}\\b`, 'i').test(coreName);
  if (!setMatches) {
    return { eligible: false, reason: 'wrongSet' };
  }

  const gameType = String(info.tft_game_type ?? '').toLowerCase();
  const queueId = Number(info.queue_id);
  const isStandardType = !gameType || gameType === 'standard';
  const isStandardQueue = !Number.isFinite(queueId) || queueId === 0 || STANDARD_QUEUE_IDS.has(queueId);

  if (!isStandardType || !isStandardQueue) {
    return { eligible: false, reason: 'nonStandardQueue' };
  }

  return { eligible: true, reason: null };
}

function isTankItem(itemId) {
  return TANK_ITEM_HINTS.some((hint) => itemId.toLowerCase().includes(hint.toLowerCase()));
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

function formatStatusCounts(statusMap) {
  if (statusMap.size === 0) return 'none';
  return [...statusMap.entries()].map(([k, v]) => `${k}:${v}`).join(', ');
}

/**
 * Pure clustering & comp builder for a list of eligible match `info` objects.
 * Exported separately so unit tests can verify clustering directly.
 */
export function buildCompsFromMatches(
  matchInfos,
  { champions, traits, completedItems, minClusterSize = 2, maxComps = 24 },
) {
  const resolveChampion = buildLookupIndex(champions);
  const resolveTrait = buildLookupIndex(traits);
  const resolveItem = buildLookupIndex(completedItems);

  const clusters = new Map();
  let totalBoards = 0;
  let top4Boards = 0;
  let matchedTraitBoards = 0;
  let matchedUnitsTotal = 0;

  for (const info of matchInfos) {
    for (const p of info.participants ?? []) {
      const placement = Number(p.placement);
      if (!Number.isFinite(placement) || placement < 1 || placement > 8) continue;
      totalBoards += 1;
      if (placement <= 4) top4Boards += 1;

      const activeTraits = [];
      for (const t of p.traits ?? []) {
        if (Number(t.tier_current) <= 0) continue;
        const resolvedTrait = resolveTrait(t.name);
        if (!resolvedTrait) continue;
        activeTraits.push({
          id: resolvedTrait.id,
          name: resolvedTrait.name,
          numUnits: Number(t.num_units) || 1,
          tierCurrent: Number(t.tier_current) || 1,
          isUnique: resolvedTrait.breakpoints.length === 1 && resolvedTrait.breakpoints[0] === 1,
        });
      }

      // Prefer multi-unit band/class traits as primary signature over 1-unit unique traits
      activeTraits.sort(
        (a, b) =>
          Number(a.isUnique) - Number(b.isUnique) ||
          b.numUnits - a.numUnits ||
          b.tierCurrent - a.tierCurrent,
      );
      if (activeTraits.length === 0) continue;
      matchedTraitBoards += 1;

      const resolvedUnits = [];
      for (const u of p.units ?? []) {
        const champ = resolveChampion(u.character_id);
        if (!champ) continue;
        matchedUnitsTotal += 1;

        const cleanItems = [];
        for (const rawItem of u.itemNames ?? []) {
          const item = resolveItem(rawItem);
          if (item) cleanItems.push(item.id);
        }

        resolvedUnits.push({
          champ,
          tier: Number(u.tier) || 1,
          items: cleanItems,
        });
      }
      if (resolvedUnits.length < 4) continue;

      // Identify primary carry on this board (highest non-tank item count, then cost, then star tier)
      const rankedCarries = [...resolvedUnits].sort((a, b) => {
        const aOff = a.items.filter((id) => !isTankItem(id)).length;
        const bOff = b.items.filter((id) => !isTankItem(id)).length;
        return (
          bOff - aOff ||
          b.items.length - a.items.length ||
          b.champ.cost - a.champ.cost ||
          b.tier - a.tier
        );
      });
      const primaryTrait = activeTraits[0];
      const primaryCarry = rankedCarries[0];
      const clusterKey = `${primaryTrait.id}::${primaryCarry.champ.id}`;

      if (!clusters.has(clusterKey)) {
        clusters.set(clusterKey, {
          primaryTrait,
          carryChamp: primaryCarry.champ,
          placements: [],
          unitStats: new Map(),
          traitCounts: new Map(),
        });
      }

      const bucket = clusters.get(clusterKey);
      bucket.placements.push(placement);

      const weight = placement <= 4 ? 2 : 1;

      for (const tr of activeTraits.slice(0, 4)) {
        const prev = bucket.traitCounts.get(tr.id) ?? { sum: 0, count: 0, max: 0 };
        prev.sum += tr.numUnits;
        prev.count += 1;
        prev.max = Math.max(prev.max, tr.numUnits);
        bucket.traitCounts.set(tr.id, prev);
      }

      for (const u of resolvedUnits) {
        if (!bucket.unitStats.has(u.champ.id)) {
          bucket.unitStats.set(u.champ.id, {
            champ: u.champ,
            appearances: 0,
            threeStarCount: 0,
            totalItems: 0,
            tankItems: 0,
            offItems: 0,
            itemFreq: new Map(),
          });
        }
        const st = bucket.unitStats.get(u.champ.id);
        st.appearances += weight;
        if (u.tier >= 3) st.threeStarCount += weight;
        st.totalItems += u.items.length * weight;
        for (const itemId of u.items) {
          if (isTankItem(itemId)) st.tankItems += weight;
          else st.offItems += weight;
          st.itemFreq.set(itemId, (st.itemFreq.get(itemId) ?? 0) + weight);
        }
      }
    }
  }

  // Select clusters: prefer >= minClusterSize; if too few (< 10), include top-2 boards with >= 1
  const allBuckets = [...clusters.values()];
  let eligibleBuckets = allBuckets.filter((b) => b.placements.length >= minClusterSize);
  if (eligibleBuckets.length < 10) {
    const extraSingle = allBuckets
      .filter((b) => b.placements.length === 1 && b.placements[0] <= 2)
      .sort((a, b) => a.placements[0] - b.placements[0]);
    eligibleBuckets = [...eligibleBuckets, ...extraSingle];
  }

  const denomBoards = Math.max(1, totalBoards);

  const prelimComps = eligibleBuckets
    .map((bucket) => {
      const sampleCount = bucket.placements.length;
      const avgPlacement =
        bucket.placements.reduce((sum, pl) => sum + pl, 0) / sampleCount;
      const top1Rate =
        (bucket.placements.filter((pl) => pl === 1).length / sampleCount) * 100;
      const top4Rate =
        (bucket.placements.filter((pl) => pl <= 4).length / sampleCount) * 100;
      const pickRate = (sampleCount / denomBoards) * 100;

      const sortedUnits = [...bucket.unitStats.values()]
        .sort(
          (a, b) =>
            Number(b.champ.id === bucket.carryChamp.id) -
              Number(a.champ.id === bucket.carryChamp.id) ||
            b.appearances - a.appearances ||
            b.totalItems - a.totalItems ||
            b.champ.cost - a.champ.cost,
        )
        .slice(0, 8);

      if (sortedUnits.length < 4) return null;

      // Pick primary & optional secondary carry + primary tank
      const carryIds = new Set([bucket.carryChamp.id]);
      const secondCarry = sortedUnits.find(
        (u) => !carryIds.has(u.champ.id) && u.offItems >= u.tankItems && u.totalItems >= sampleCount,
      );
      if (secondCarry) carryIds.add(secondCarry.champ.id);

      const tankCandidate = [...sortedUnits]
        .filter((u) => !carryIds.has(u.champ.id))
        .sort((a, b) => b.tankItems - a.tankItems || b.appearances - a.appearances)[0];
      const tankIds = new Set(tankCandidate ? [tankCandidate.champ.id] : []);

      const units = sortedUnits.map((u) => {
        const role = carryIds.has(u.champ.id)
          ? 'carry'
          : tankIds.has(u.champ.id)
            ? 'tank'
            : 'support';
        const topItems = [...u.itemFreq.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([id]) => id);
        const isThreeStar = u.threeStarCount / Math.max(1, u.appearances) >= 0.5;
        return {
          championId: u.champ.id,
          role,
          ...(isThreeStar ? { starLevel: 3 } : role === 'carry' || role === 'tank' ? { starLevel: 2 } : {}),
          items: role === 'support' ? topItems.slice(0, 1) : topItems,
        };
      });

      const coreTraits = [...bucket.traitCounts.entries()]
        .sort((a, b) => b[1].count - a[1].count || b[1].sum - a[1].sum)
        .slice(0, 3)
        .map(([traitId, stat]) => ({
          traitId,
          count: Math.max(1, Math.round(stat.sum / stat.count)),
        }));

      const carryStat = bucket.unitStats.get(bucket.carryChamp.id);
      const isReroll =
        bucket.carryChamp.cost <= 3 &&
        Boolean(carryStat && carryStat.threeStarCount / Math.max(1, carryStat.appearances) >= 0.4);
      const fiveCostCount = sortedUnits.filter((u) => u.champ.cost >= 5).length;
      const fourCostCount = sortedUnits.filter((u) => u.champ.cost === 4).length;

      let playstyle = 'Cấp 7';
      if (isReroll) playstyle = 'Reroll';
      else if (fiveCostCount >= 3) playstyle = 'Fast 9';
      else if (fiveCostCount >= 1 || fourCostCount >= 2) playstyle = 'Fast 8';

      const difficulty =
        playstyle === 'Fast 9' || fiveCostCount >= 3
          ? 'Khó'
          : isReroll
            ? 'Dễ'
            : 'Trung bình';

      const primaryCount = coreTraits[0]?.count ?? bucket.primaryTrait.numUnits;
      const slug = `${bucket.primaryTrait.id}-${bucket.carryChamp.id}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');

      const augmentTags =
        playstyle === 'Fast 8' || playstyle === 'Fast 9'
          ? difficulty === 'Khó'
            ? ['Kinh tế', 'Trang bị', 'Giao tranh']
            : ['Kinh tế', 'Giao tranh']
          : playstyle === 'Reroll'
            ? ['Kinh tế', 'Trang bị']
            : ['Giao tranh', 'Trang bị'];

      return {
        id: slug,
        name: `${bucket.primaryTrait.name} ${primaryCount} — ${bucket.carryChamp.name}`,
        tier: 'A',
        difficulty,
        playstyle,
        augmentTags,
        coreTraits,
        units: buildDefaultBoardPositions(units),
        notes: {
          early: `Giữ máu đầu trận quanh khung ${bucket.primaryTrait.name} và ghép sớm đồ chủ lực cho ${bucket.carryChamp.name}.`,
          mid:
            playstyle === 'Reroll'
              ? `Slow-roll giữ mốc 50 vàng để nâng ${bucket.carryChamp.name} lên 3★ và hoàn thiện hàng trước.`
              : playstyle === 'Fast 9'
                ? `Giữ chuỗi và tích kinh tế lên cấp 8–9 sớm, ưu tiên ghép đồ đa dụng cầm tạm.`
                : `Ổn định đội hình ở cấp 7–8, roll tìm ${bucket.carryChamp.name} 2★ cùng chống chịu chính.`,
          late: `Hoàn thiện mốc ${primaryCount} ${bucket.primaryTrait.name} và đảo góc ${bucket.carryChamp.name} tránh khống chế.`,
        },
        avgPlacement: Number(avgPlacement.toFixed(2)),
        pickRate: Number(pickRate.toFixed(1)),
        top1Rate: Number(top1Rate.toFixed(1)),
        top4Rate: Number(top4Rate.toFixed(1)),
        _sampleSize: sampleCount,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.avgPlacement - b.avgPlacement || b._sampleSize - a._sampleSize)
    .slice(0, maxComps);

  // Assign balanced Tier S+ / S / A / B by percentile rank
  const total = prelimComps.length;
  const comps = prelimComps.map((comp, idx) => {
    const ratio = total > 1 ? idx / total : 0;
    const tier =
      total >= 4 && idx === 0
        ? 'S+'
        : ratio < 0.14
          ? 'S+'
          : ratio < 0.36
            ? 'S'
            : ratio < 0.74
              ? 'A'
              : 'B';
    const { _sampleSize, ...cleanComp } = comp;
    void _sampleSize;
    return { ...cleanComp, tier };
  });

  return {
    comps,
    stats: {
      totalBoards,
      top4Boards,
      matchedTraitBoards,
      matchedUnitsTotal,
      totalClusters: clusters.size,
      compsBuilt: comps.length,
    },
  };
}

/**
 * Optionally collects high-elo TFT matches for the active Set.
 * Returns null if RIOT_API_KEY is missing, expired (401/403), or insufficient matches found.
 */
export async function collectRiotMetaComps({
  activeSetNumber,
  champions,
  traits,
  completedItems,
  fetchImpl = fetch,
}) {
  const apiKey = process.env.RIOT_API_KEY?.trim();
  if (!apiKey) {
    console.log('[riot-api] RIOT_API_KEY not set — skipping live match sampling.');
    return null;
  }

  const { platform, region } = resolveRiotRouting(
    process.env.RIOT_PLATFORM,
    process.env.RIOT_REGION,
  );
  console.log(
    `[riot-api] Routing: platform=${platform} -> region=${region} (target Set ${activeSetNumber})`,
  );

  const limiter = new RiotRateLimiter();

  // 1. Fetch Challenger league (fallback to Grandmaster / Master if Challenger is empty early in patch)
  let leagueEntries = [];
  let leagueTierUsed = 'challenger';
  for (const tierName of ['challenger', 'grandmaster', 'master']) {
    const leagueUrl = `https://${platform}.api.riotgames.com/tft/league/v1/${tierName}`;
    const leagueRes = await riotFetchJson(leagueUrl, apiKey, limiter, fetchImpl);
    if (!leagueRes.ok) {
      console.warn(
        `[riot-api] Unable to fetch ${tierName} league on ${platform} (HTTP ${leagueRes.status}). Keeping static comps.`,
      );
      return null;
    }
    const entries = leagueRes.data?.entries ?? [];
    if (entries.length > 0) {
      leagueEntries = entries;
      leagueTierUsed = tierName;
      break;
    }
  }

  const sortedPlayers = [...leagueEntries]
    .sort((a, b) => (b.leaguePoints ?? 0) - (a.leaguePoints ?? 0))
    .slice(0, 12);
  console.log(
    `[riot-api] League (${leagueTierUsed}) players available: ${leagueEntries.length}, sampling: ${sortedPlayers.length}.`,
  );

  if (sortedPlayers.length === 0) {
    console.log('[riot-api] No high-elo players available yet — keeping static comps.');
    return null;
  }

  // 2. Gather recent match IDs via matched regional host
  const matchIds = new Set();
  const idErrorStatuses = new Map();
  let resolvedPuuids = 0;

  for (const entry of sortedPlayers) {
    let puuid = entry.puuid;
    if (!puuid && entry.summonerId) {
      const sumRes = await riotFetchJson(
        `https://${platform}.api.riotgames.com/tft/summoner/v1/summoners/${entry.summonerId}`,
        apiKey,
        limiter,
        fetchImpl,
      );
      if (sumRes.ok) puuid = sumRes.data?.puuid;
    }
    if (!puuid) continue;
    resolvedPuuids += 1;

    const idsRes = await riotFetchJson(
      `https://${region}.api.riotgames.com/tft/match/v1/matches/by-puuid/${puuid}/ids?count=10`,
      apiKey,
      limiter,
      fetchImpl,
    );
    if (idsRes.ok && Array.isArray(idsRes.data)) {
      for (const mid of idsRes.data) matchIds.add(mid);
    } else {
      idErrorStatuses.set(idsRes.status, (idErrorStatuses.get(idsRes.status) ?? 0) + 1);
    }
    if (matchIds.size >= 60) break;
  }

  console.log(
    `[riot-api] PUUIDs resolved: ${resolvedPuuids}/${sortedPlayers.length}, unique matchIds: ${matchIds.size} (id errors: ${formatStatusCounts(idErrorStatuses)}).`,
  );

  if (matchIds.size === 0) {
    console.log('[riot-api] 0 matchIds fetched — keeping static comps.');
    return null;
  }

  // 3. Fetch matches via the SAME regional host & inspect eligibility
  const matchList = [...matchIds].slice(0, 60);
  const eligibleInfos = [];
  const fetchErrorStatuses = new Map();
  const rejectionReasons = { missingInfo: 0, wrongSet: 0, nonStandardQueue: 0 };
  let loadedCount = 0;
  let loggedFirstSample = false;

  for (const matchId of matchList) {
    const matchRes = await riotFetchJson(
      `https://${region}.api.riotgames.com/tft/match/v1/matches/${matchId}`,
      apiKey,
      limiter,
      fetchImpl,
    );
    if (!matchRes.ok) {
      fetchErrorStatuses.set(matchRes.status, (fetchErrorStatuses.get(matchRes.status) ?? 0) + 1);
      continue;
    }

    loadedCount += 1;
    const info = matchRes.data?.info;

    if (!loggedFirstSample && info) {
      loggedFirstSample = true;
      console.log(
        `[riot-api] Sample match[0]: id=${matchId} tft_set_number=${info.tft_set_number} tft_set_core_name=${info.tft_set_core_name ?? 'n/a'} queue_id=${info.queue_id} tft_game_type=${info.tft_game_type ?? 'n/a'} game_version=${String(info.game_version ?? '').slice(0, 32)}`,
      );
    }

    const check = evaluateMatchEligibility(info, activeSetNumber);
    if (!check.eligible) {
      rejectionReasons[check.reason] = (rejectionReasons[check.reason] ?? 0) + 1;
      continue;
    }

    eligibleInfos.push(info);
  }

  console.log(
    `[riot-api] Matches loaded: ${loadedCount}/${matchList.length} (errors: ${formatStatusCounts(fetchErrorStatuses)}), eligible Set ${activeSetNumber}: ${eligibleInfos.length}, rejected: ${JSON.stringify(rejectionReasons)}.`,
  );

  if (eligibleInfos.length < 2) {
    console.log(
      `[riot-api] Only ${eligibleInfos.length} matching games found for Set ${activeSetNumber} — keeping static comps.`,
    );
    return null;
  }

  // 4. Cluster eligible top-4 boards into 15-24 Tier S/A/B comps
  const { comps, stats } = buildCompsFromMatches(eligibleInfos, {
    champions,
    traits,
    completedItems,
    minClusterSize: 2,
    maxComps: 24,
  });

  console.log(
    `[riot-api] Aggregation stats: top4Boards=${stats.top4Boards}, traitMatched=${stats.matchedTraitBoards}, unitsMatched=${stats.matchedUnitsTotal}, clusters=${stats.totalClusters}, compsBuilt=${stats.compsBuilt}.`,
  );

  return comps.length > 0 ? comps : null;
}
