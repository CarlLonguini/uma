import umamoeAffinity from '../data/umamoe_affinity.json';

const UMA_MOE_CHAR_INDEX = new Map();
(umamoeAffinity.chars || []).forEach((charId, idx) => {
  UMA_MOE_CHAR_INDEX.set(Number(charId), idx);
});
const UMA_MOE_CHAR_COUNT = (umamoeAffinity.chars || []).length;

export const UMA_MOE_BLUE_FACTORS = {
  Speed: { factorId: 10, label: 'Speed' },
  Stamina: { factorId: 20, label: 'Stamina' },
  Power: { factorId: 30, label: 'Power' },
  Guts: { factorId: 40, label: 'Guts' },
  Wit: { factorId: 50, label: 'Wit' },
  Wisdom: { factorId: 50, label: 'Wit' },
};

export const UMA_MOE_PINK_FACTORS = {
  Turf: { factorId: 110, label: 'Turf', category: 'Pista' },
  Dirt: { factorId: 120, label: 'Dirt', category: 'Pista' },
  FrontRunner: { factorId: 210, label: 'Front Runner', category: 'Posição' },
  PaceChaser: { factorId: 220, label: 'Pace Chaser', category: 'Posição' },
  LateBloomer: { factorId: 230, label: 'Late Surger', category: 'Posição' },
  EndRunner: { factorId: 240, label: 'End Closer', category: 'Posição' },
  Sprint: { factorId: 310, label: 'Sprint', category: 'Distância' },
  Mile: { factorId: 320, label: 'Mile', category: 'Distância' },
  Medium: { factorId: 330, label: 'Medium', category: 'Distância' },
  Long: { factorId: 340, label: 'Long', category: 'Distância' },
};

export const UMA_MOE_SCENARIO_FACTORS = {
  scenario_ura: { factorId: 300010, label: 'URA Finale' },
  scenario_aoharu: { factorId: 300020, label: 'Unity Cup' },
  scenario_climax: { factorId: 300030, label: 'TS Climax Scenario' },
  scenario_grand_live: { factorId: 300040, label: 'Our Grand Concert' },
  scenario_grandmasters: { factorId: 300050, label: 'Grandmasters' },
};

export const UMA_MOE_WHITE_SKILL_FACTORS = {
  Groundwork: 201600,
  'Early Lead': 200530,
  'Tail Held High': 201610,
  'Front Runner Corners ○': 201250,
  'Dodging Danger': 201260,
  'Prepared to Pass': 200580,
  'Head-On': 201900,
  Slipstream: 201650,
  'Pace Chaser Corners ○': 201320,
  'Slick Surge': 200600,
  'Ramp Up': 200460,
  'Late Surger Corners ○': 201390,
  Updrafters: 200700,
  'Straightaway Spurt': 200640,
  'Uma Stan': 201590,
  'End Closer Corners ○': 201460,
  'Corner Recovery ○': 200350,
  'Down in the Dirt ○': 202300,
};

export function getUmaMoeCharacterId(umaOrId) {
  if (!umaOrId) return null;
  if (typeof umaOrId === 'object') {
    const raw = Number(umaOrId.rawId);
    if (Number.isFinite(raw) && raw >= 1000) return raw;
    if (typeof umaOrId.id === 'string') {
      const parsed = Number(umaOrId.id.replace(/^uma_/, ''));
      if (Number.isFinite(parsed) && parsed >= 1000) return parsed;
    }
    return null;
  }
  const parsed = Number(String(umaOrId).replace(/^uma_/, ''));
  return Number.isFinite(parsed) && parsed >= 1000 ? parsed : null;
}

export function getUmaMoeBaseId(umaOrId) {
  const charId = getUmaMoeCharacterId(umaOrId);
  if (!charId) return null;
  return charId >= 10000 ? Math.floor(charId / 100) : charId;
}

export function getUmaMoeUniqueFactorId(umaOrId) {
  const charId = getUmaMoeCharacterId(umaOrId);
  if (!charId || charId < 10000) return null;
  return charId * 10;
}

export function getUmaMoeSupportCardId(cardOrId) {
  if (!cardOrId) return null;
  if (typeof cardOrId === 'object') {
    const raw = Number(cardOrId.rawId);
    if (Number.isFinite(raw) && raw > 0) return raw;
    if (typeof cardOrId.id === 'string') {
      const parsed = Number(cardOrId.id.replace(/^card_/, ''));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return null;
  }
  const parsed = Number(String(cardOrId).replace(/^card_/, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function getUmaMoePairAffinity(umaA, umaB) {
  const baseA = getUmaMoeBaseId(umaA);
  const baseB = getUmaMoeBaseId(umaB);
  if (!baseA || !baseB || baseA === baseB) return 0;
  const idxA = UMA_MOE_CHAR_INDEX.get(baseA);
  const idxB = UMA_MOE_CHAR_INDEX.get(baseB);
  if (idxA === undefined || idxB === undefined || !UMA_MOE_CHAR_COUNT) return 0;
  return Number(umamoeAffinity.aff2[idxA * UMA_MOE_CHAR_COUNT + idxB]) || 0;
}

export function getAffinityTierInfo(basePairSum) {
  if (basePairSum >= 72) {
    return {
      symbol: '◎',
      label: 'Afinidade Base Alta',
      tone: 'emerald',
    };
  }
  if (basePairSum >= 50) {
    return {
      symbol: '○',
      label: 'Boa Base (◎ c/ G1)',
      tone: 'sky',
    };
  }
  return {
    symbol: '△',
    label: 'Base Moderada (Use avós/G1)',
    tone: 'amber',
  };
}

export function scoreUmaMoeParentPair(targetUma, parent1Uma, parent2Uma) {
  const targetToP1 = getUmaMoePairAffinity(targetUma, parent1Uma);
  const targetToP2 = getUmaMoePairAffinity(targetUma, parent2Uma);
  const p1ToP2 = parent1Uma && parent2Uma ? getUmaMoePairAffinity(parent1Uma, parent2Uma) : 0;
  const baseSum = targetToP1 + targetToP2 + p1ToP2;
  return {
    targetToP1,
    targetToP2,
    p1ToP2,
    baseSum,
    tier: getAffinityTierInfo(baseSum),
  };
}

export function encodeUmaMoeCompactFilters(compactObj) {
  if (!compactObj || Object.keys(compactObj).length === 0) return '';
  const json = JSON.stringify(compactObj);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(binary);
}

export function buildUmaMoeDatabaseUrl({
  targetUmaId = null,
  mainParentId = null,
  includeMainParentIds = [],
  blueSparks = [],
  pinkSparks = [],
  optionalWhiteFactorIds = [],
  supportCardId = null,
} = {}) {
  const compact = {};

  if (targetUmaId || mainParentId) {
    compact.t = [targetUmaId || null, mainParentId || null, null, null];
  }

  if (!mainParentId && Array.isArray(includeMainParentIds) && includeMainParentIds.length > 0) {
    compact.imp = includeMainParentIds.filter((id) => Number.isFinite(Number(id))).map(Number);
  }

  if (Array.isArray(blueSparks) && blueSparks.length > 0) {
    compact.b = blueSparks.map(([factorId, minStars = 3, maxStars = 9]) => [
      Number(factorId),
      Math.max(1, Math.min(9, Number(minStars) || 1)),
      Math.max(1, Math.min(9, Number(maxStars) || 9)),
    ]);
  }

  if (Array.isArray(pinkSparks) && pinkSparks.length > 0) {
    compact.p = pinkSparks.map(([factorId, minStars = 1, maxStars = 9]) => [
      Number(factorId),
      Math.max(1, Math.min(9, Number(minStars) || 1)),
      Math.max(1, Math.min(9, Number(maxStars) || 9)),
    ]);
  }

  if (Array.isArray(optionalWhiteFactorIds) && optionalWhiteFactorIds.length > 0) {
    compact.ow = optionalWhiteFactorIds
      .filter((id) => Number.isFinite(Number(id)) && Number(id) > 0)
      .map((id) => Number(id));
  }

  if (supportCardId) {
    compact.sc = String(supportCardId);
  }

  const encoded = encodeUmaMoeCompactFilters(compact);
  if (!encoded) return 'https://uma.moe/database';
  return `https://uma.moe/database?filters=${encodeURIComponent(encoded)}`;
}

export function buildUmaMoeTrainerUrl(trainerId) {
  const clean = String(trainerId || '').trim();
  if (!clean) return 'https://uma.moe/database';
  return `https://uma.moe/database?trainer_id=${encodeURIComponent(clean)}`;
}

export function buildUmaMoeCharacterUrl(umaOrId) {
  const charId = getUmaMoeCharacterId(umaOrId);
  if (!charId) return 'https://uma.moe/database';
  return `https://uma.moe/umamusume/characters/${charId}`;
}

export const UMA_MOE_LINEAGE_PLANNER_URL = 'https://uma.moe/tools/lineage-planner';
