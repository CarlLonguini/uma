import metaWeights from '../data/meta_weights.json';
import {
  analyzeCardBestSkills,
  buildBuildParentRecommendations,
  buildTeamTrialsUmaGuide,
  classifySkill,
  evaluateCardGoldSkillsForBuild,
  evaluateSkillFit,
  evaluateSkillInMetaContext,
  getEvolvedSkillsForUma,
  getSkillTier,
  recommendSkillsForBuild,
  scoreCardSkillSynergy,
} from './SkillRecommender';

const RANK_SCORES = { S: 100, A: 90, B: 70, C: 50, D: 30, E: 20, F: 15, G: 10 };

const GROUP_CARD_MEMBERS_BY_ID = {
  card_30081: [
    'special week',
    'silence suzuka',
    'narita brian',
    'mejiro mcqueen',
    'winning ticket',
    'rice shower',
  ],
  card_30067: ['symboli rudolf', 'tokai teio', 'tsurumaru tsuyoshi'],
};

const GROUP_CARD_MEMBERS_BY_NAME = {
  'team sirius': GROUP_CARD_MEMBERS_BY_ID.card_30081,
  "the throne's assemblage": GROUP_CARD_MEMBERS_BY_ID.card_30067,
  'heirs to the throne': GROUP_CARD_MEMBERS_BY_ID.card_30067,
};

function normalizeCharacterKey(name) {
  return String(name || '')
    .replace(/\s*\((SSR|SR|R)\)\s*$/i, '')
    .replace(/[.']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function getUmaCharacterKey(uma) {
  return normalizeCharacterKey(uma?.name);
}

function getCardCharacterKeys(card) {
  if (!card) return [];
  const byId = GROUP_CARD_MEMBERS_BY_ID[card.id];
  if (byId) return byId.map((n) => normalizeCharacterKey(n)).filter(Boolean);
  const rawBaseName = String(card.name || '')
    .replace(/\s*\((SSR|SR|R)\)\s*$/i, '')
    .trim()
    .toLowerCase();
  const byName = GROUP_CARD_MEMBERS_BY_NAME[rawBaseName];
  if (byName) return byName.map((n) => normalizeCharacterKey(n)).filter(Boolean);
  const baseKey = normalizeCharacterKey(card.name);
  return baseKey ? [baseKey] : [];
}

function cardConflictsWithUsedChars(card, usedCharKeys) {
  return getCardCharacterKeys(card).some((k) => usedCharKeys.has(k));
}

function markCardCharsUsed(card, usedCharKeys) {
  getCardCharacterKeys(card).forEach((k) => usedCharKeys.add(k));
}

export class RecommendationEngine {
  constructor(repo) {
    this.repo = repo;
  }

  getCardPowerBreakdown(cardInstance, distance, uma = null, options = {}) {
    const cardData = this.repo.getSupportCard(cardInstance.cardId);
    const emptyStats = {
      friendshipBonus: 0,
      specialtyRate: 0,
      trainingBonus: 0,
      moodEffect: 0,
      initialStatGauge: 0,
      hintLevelBonus: 0,
      raceBonus: 0,
      fanBonus: 0,
      skillPointBonus: 0,
      statBonus: {},
      statBonusEntries: [],
      energyCostReduction: 0,
      failureProtection: 0,
      eventRecovery: 0,
      eventEffectiveness: 0,
      witFriendshipRecovery: 0,
    };
    if (!cardData) {
      return { powerScore: 0, stats: emptyStats, contributions: {} };
    }

    const lb = Math.max(0, Math.min(4, Number(cardInstance.uncapLevel ?? 4) || 0));
    const lbEffect =
      cardData.effectsByLB?.[String(lb)] ||
      cardData.effectsByLB?.[lb] ||
      cardData.effectsByLB?.['0'] ||
      cardData.effectsByLB?.[0] ||
      {};

    const multipliers = metaWeights.cardWeightMultipliers || {};
    const distanceStatWeights =
      metaWeights.statPriorityByDistance[distance] || metaWeights.statPriorityByDistance['Mile'];

    const isMntScenario = options.scenarioId === 'scenario_mnt';
    const isTeamTrials = options.goalMode === 'team_trials';

    const stats = {
      friendshipBonus: Number(lbEffect.friendshipBonus) || 0,
      specialtyRate: Number(lbEffect.specialtyRate) || 0,
      trainingBonus: Number(lbEffect.trainingBonus) || 0,
      moodEffect: Number(lbEffect.moodEffect) || 0,
      initialStatGauge: Number(lbEffect.initialStatGauge) || 0,
      hintLevelBonus: Number(lbEffect.hintLevelBonus) || 0,
      raceBonus: Number(lbEffect.raceBonus) || 0,
      fanBonus: Number(lbEffect.fanBonus) || 0,
      skillPointBonus: Number(lbEffect.skillPointBonus) || 0,
      statBonus: lbEffect.statBonus || {},
      statBonusEntries: Object.entries(lbEffect.statBonus || {}).filter(
        ([, val]) => (Number(val) || 0) > 0
      ),
      energyCostReduction: Number(lbEffect.energyCostReduction) || 0,
      failureProtection: Number(lbEffect.failureProtection) || 0,
      eventRecovery: Number(lbEffect.eventRecovery) || 0,
      eventEffectiveness: Number(lbEffect.eventEffectiveness) || 0,
      witFriendshipRecovery: Number(lbEffect.witFriendshipRecovery) || 0,
    };

    const hintMult = isTeamTrials
      ? (multipliers.hintLevelBonus || 4.2) * 1.3
      : multipliers.hintLevelBonus || 4.2;
    const raceMult = isMntScenario
      ? (multipliers.raceBonus || 1.5) * 1.9
      : isTeamTrials
        ? (multipliers.raceBonus || 1.5) * 1.2
        : multipliers.raceBonus || 1.5;
    const fanMult = isMntScenario
      ? (multipliers.fanBonus || 0.35) * 1.55
      : multipliers.fanBonus || 0.35;
    const spMult = isTeamTrials
      ? (multipliers.skillPointBonus || 9.0) * 1.45
      : multipliers.skillPointBonus || 9.0;

    const friendshipPts = stats.friendshipBonus * (multipliers.friendshipBonus || 1.35);
    const specialtyPts = stats.specialtyRate * (multipliers.specialtyRate || 0.85);
    const trainingPts = stats.trainingBonus * (multipliers.trainingBonus || 2.2);
    const moodPts = stats.moodEffect * (multipliers.moodEffect || 0.48);
    const initialGaugePts = stats.initialStatGauge * (multipliers.initialStatGauge || 0.65);
    const hintLevelPts = stats.hintLevelBonus * hintMult;
    const racePts = stats.raceBonus * raceMult;
    const fanPts = stats.fanBonus * fanMult;
    const spPts = stats.skillPointBonus * spMult;

    let statBonusPts = 0;
    const statBonusPerPoint = multipliers.statBonusPerPoint || 15;
    stats.statBonusEntries.forEach(([stat, bonus]) => {
      const weight = distanceStatWeights[stat] || 0.5;
      statBonusPts += (Number(bonus) || 0) * weight * statBonusPerPoint;
    });

    const passivePts =
      stats.energyCostReduction * (multipliers.energyCostReduction || 0.85) +
      stats.failureProtection * (multipliers.failureProtection || 0.5) +
      stats.eventRecovery * (multipliers.eventRecovery || 0.28) +
      stats.eventEffectiveness * (multipliers.eventEffectiveness || 0.22) +
      stats.witFriendshipRecovery * (multipliers.witFriendshipRecovery || 1.5);

    let score =
      friendshipPts +
      specialtyPts +
      trainingPts +
      moodPts +
      initialGaugePts +
      hintLevelPts +
      racePts +
      fanPts +
      spPts +
      statBonusPts +
      passivePts;

    // Card type alignment with distance & Uma stat gains
    const typeWeight =
      cardData.cardType === 'Friend' || cardData.cardType === 'Group'
        ? 0.72
        : distanceStatWeights[cardData.cardType] || 0.65;
    score *= 0.88 + typeWeight * 0.18;

    if (uma?.statGains && cardData.cardType in uma.statGains) {
      const gain = Number(uma.statGains[cardData.cardType]) || 0;
      score += gain * 0.6;
    }

    if (cardData.rarity === 'SSR') score *= 1.15;
    else if (cardData.rarity === 'SR') score *= 1.0;
    else score *= 0.85;

    if (cardInstance.cardLevel !== undefined && cardInstance.cardLevel !== null) {
      const base = cardData.rarity === 'SSR' ? 30 : cardData.rarity === 'SR' ? 25 : 20;
      const lbCap = base + lb * 5;
      const clampedLv = Math.max(1, Math.min(lbCap, Number(cardInstance.cardLevel) || lbCap));
      const levelRatio = lbCap > 1 ? (clampedLv - 1) / (lbCap - 1) : 1;
      const levelFactor = 0.45 + 0.55 * levelRatio;
      score *= levelFactor;
    }

    return {
      powerScore: Math.round(score),
      uncapLevel: lb,
      stats,
      contributions: {
        friendship: Math.round(friendshipPts),
        specialty: Math.round(specialtyPts),
        training: Math.round(trainingPts),
        mood: Math.round(moodPts),
        initialGauge: Math.round(initialGaugePts),
        hintLevel: Math.round(hintLevelPts),
        raceAndFan: Math.round(racePts + fanPts),
        statAndSp: Math.round(statBonusPts + spPts),
        passives: Math.round(passivePts),
      },
    };
  }

  calculateCardPowerScore(cardInstance, distance, uma = null, options = {}) {
    return this.getCardPowerBreakdown(cardInstance, distance, uma, options).powerScore;
  }

  evaluateCardEventsAndEnergy(master, uncapLevel = 4, options = {}) {
    const { distance = 'ALL', style = 'ALL' } = options || {};
    const defaultGoldInfo = {
      goldSkills: [],
      goldSkillStatus: 'none',
      isGoldRng: false,
      isGoldGuaranteed: false,
      hintLevelVaries: false,
      chainBreakRisk: false,
      fallbackWhiteSkills: [],
      summaryNote: '',
    };
    const defaultGoldTradeoff = {
      hasGold: false,
      isRng: false,
      goldSkillStatus: 'none',
      bestGoldSkillName: null,
      bestGoldMetaScore: 0,
      bestGoldTier: null,
      bestGoldCompatible: false,
      worthDespiteRng: false,
      verdictLabel: 'Sem Gold Skill',
      verdictNote: '',
    };
    const empty = {
      eventEnergyScore: 45,
      goldSkillScoreDelta: 0,
      statusKey: 'no_data',
      statusLabel: 'Sem Eventos Mapeados',
      tone: 'slate',
      hasGuaranteedLoss: false,
      hasOptionalLoss: false,
      losesEnergy: false,
      goldSkillInfo: defaultGoldInfo,
      goldTradeoff: defaultGoldTradeoff,
      passives: {
        eventRecovery: 0,
        eventEffectiveness: 0,
        failureProtection: 0,
        energyCostReduction: 0,
        witFriendshipRecovery: 0,
        moodEffect: 0,
        skillPointBonus: 0,
      },
      summary: {
        eventCount: 0,
        hasGuaranteedLoss: false,
        hasOptionalLoss: false,
        guaranteedLossCount: 0,
        optionalLossCount: 0,
        worstEnergyLoss: 0,
        bestEnergyGain: 0,
        totalBestEnergy: 0,
        moodBoostEvents: 0,
        maxEnergyEvents: 0,
        safeRecoveryCount: 0,
      },
      events: [],
      highlights: [],
    };
    if (!master) return empty;

    const lb = Math.max(0, Math.min(4, Number(uncapLevel ?? 4) || 0));
    const lbStats =
      master.effectsByLB?.[String(lb)] ||
      master.effectsByLB?.[lb] ||
      master.effectsByLB?.['4'] ||
      master.effectsByLB?.['0'] ||
      {};

    const passives = {
      eventRecovery: Number(lbStats.eventRecovery) || 0,
      eventEffectiveness: Number(lbStats.eventEffectiveness) || 0,
      failureProtection: Number(lbStats.failureProtection) || 0,
      energyCostReduction: Number(lbStats.energyCostReduction) || 0,
      witFriendshipRecovery: Number(lbStats.witFriendshipRecovery) || 0,
      moodEffect: Number(lbStats.moodEffect) || 0,
      skillPointBonus: Number(lbStats.skillPointBonus) || 0,
    };

    const events = Array.isArray(master.events) ? master.events : [];
    const goldSkillInfo = master.goldSkillInfo
      ? { ...defaultGoldInfo, ...master.goldSkillInfo }
      : defaultGoldInfo;

    let guaranteedLossCount = 0;
    let optionalLossCount = 0;
    let worstEnergyLoss = 0;
    let bestEnergyGain = 0;
    let totalBestEnergy = 0;
    let moodBoostEvents = 0;
    let maxEnergyEvents = 0;
    let safeRecoveryCount = 0;

    events.forEach((ev) => {
      const choices = Array.isArray(ev.choices) ? ev.choices : [];
      if (choices.length === 0) return;

      const groups = new Map();
      choices.forEach((ch) => {
        const baseOpt = String(ch.option || 'Única').replace(/\s*\(RNG \d+\/\d+\)$/i, '');
        if (!groups.has(baseOpt)) groups.set(baseOpt, []);
        groups.get(baseOpt).push(ch);
      });

      const groupArrs = Array.from(groups.values());
      const everyChoiceLoses = groupArrs.every((arr) =>
        arr.every((ch) => (Number(ch.energy) || 0) < 0)
      );
      const minE = Math.min(...choices.map((ch) => Number(ch.energy) || 0));
      const maxE = Math.max(...choices.map((ch) => Number(ch.energy) || 0));

      if (everyChoiceLoses) guaranteedLossCount += 1;
      else if (minE < 0) optionalLossCount += 1;

      if (minE < worstEnergyLoss) worstEnergyLoss = minE;
      if (maxE > bestEnergyGain) bestEnergyGain = maxE;
      if (maxE > 0) {
        totalBestEnergy += maxE;
        safeRecoveryCount += 1;
      }
      if (choices.some((ch) => (Number(ch.mood) || 0) > 0)) moodBoostEvents += 1;
      if (choices.some((ch) => (Number(ch.maxEnergy) || 0) > 0)) maxEnergyEvents += 1;
    });

    const summary = {
      eventCount: events.length,
      hasGuaranteedLoss: guaranteedLossCount > 0,
      hasOptionalLoss: optionalLossCount > 0,
      guaranteedLossCount,
      optionalLossCount,
      worstEnergyLoss,
      bestEnergyGain,
      totalBestEnergy,
      moodBoostEvents,
      maxEnergyEvents,
      safeRecoveryCount,
    };

    let statusKey = 'no_data';
    let statusLabel = 'Sem Eventos Mapeados';
    let tone = 'slate';

    if (summary.hasGuaranteedLoss) {
      statusKey = 'guaranteed_loss';
      statusLabel = 'Perde Energia (Evento Fixo)';
      tone = 'rose';
    } else if (summary.hasOptionalLoss) {
      statusKey = 'optional_loss';
      statusLabel =
        bestEnergyGain > 0 ? 'Escolha Opcional (Pode Evitar Perda)' : 'Tem Escolha que Perde Energia';
      tone = 'amber';
    } else if (
      bestEnergyGain > 0 ||
      passives.witFriendshipRecovery > 0 ||
      passives.eventRecovery > 0
    ) {
      statusKey = 'no_loss_recovery';
      statusLabel = 'Sem Perda · Recupera Energia';
      tone = 'emerald';
    } else if (events.length > 0) {
      statusKey = 'no_loss_safe';
      statusLabel = 'Sem Perda de Energia';
      tone = 'sky';
    }

    let score = 45;
    score += Math.min(28, Math.max(0, totalBestEnergy) * 0.75);
    score += safeRecoveryCount * 4;
    score += Math.min(16, moodBoostEvents * 5);
    score += Math.min(10, maxEnergyEvents * 5);
    score += passives.eventRecovery * 0.55;
    score += passives.eventEffectiveness * 0.35;
    score += passives.energyCostReduction * 1.4;
    score += passives.failureProtection * 0.7;
    score += passives.witFriendshipRecovery * 3.5;

    if (summary.hasGuaranteedLoss) {
      score -= Math.min(26, Math.abs(worstEnergyLoss) * 1.05 + guaranteedLossCount * 4);
    } else if (summary.hasOptionalLoss) {
      score -= Math.min(9, Math.abs(worstEnergyLoss) * 0.35);
    }

    const evaluatedGolds = (goldSkillInfo.goldSkills || [])
      .map((name) =>
        evaluateSkillInMetaContext(name, {
          distance,
          style,
          isGoldHint: true,
        })
      )
      .sort((a, b) => (b.effectiveScore || b.metaScore) - (a.effectiveScore || a.metaScore));
    const bestGoldSkill = evaluatedGolds[0] || null;
    const bestGoldMetaScore = bestGoldSkill?.metaScore || 0;

    let goldSkillScoreDelta = 0;
    if (goldSkillInfo.goldSkillStatus === 'guaranteed') {
      const strengthBonus = bestGoldMetaScore >= 98 ? 5 : bestGoldMetaScore >= 90 ? 2 : 0;
      goldSkillScoreDelta = (goldSkillInfo.hintLevelVaries ? 12 : 14) + strengthBonus;
    } else if (goldSkillInfo.goldSkillStatus === 'rng_skill') {
      // Risk-vs-reward: S+/S RNG gold skills keep most of their value on the balance
      const rewardOffset =
        bestGoldMetaScore >= 98
          ? 11
          : bestGoldMetaScore >= 90
            ? 8
            : bestGoldMetaScore >= 84
              ? 4
              : 0;
      goldSkillScoreDelta = -14 + rewardOffset;
    } else if (goldSkillInfo.goldSkillStatus === 'rng_chain_and_skill') {
      const rewardOffset =
        bestGoldMetaScore >= 96
          ? 14
          : bestGoldMetaScore >= 90
            ? 11
            : bestGoldMetaScore >= 84
              ? 5
              : 0;
      goldSkillScoreDelta = -22 + rewardOffset;
    }
    score += goldSkillScoreDelta;

    const isRngGold =
      goldSkillInfo.goldSkillStatus === 'rng_skill' ||
      goldSkillInfo.goldSkillStatus === 'rng_chain_and_skill';
    const worthDespiteRng = isRngGold && bestGoldMetaScore >= 90;
    const goldTradeoff = {
      hasGold: goldSkillInfo.goldSkills.length > 0,
      isRng: isRngGold,
      goldSkillStatus: goldSkillInfo.goldSkillStatus,
      bestGoldSkillName: bestGoldSkill?.skillName || goldSkillInfo.goldSkills[0] || null,
      bestGoldMetaScore,
      bestGoldTier: bestGoldSkill?.tier || null,
      bestGoldCompatible: Boolean(bestGoldSkill?.compatible),
      worthDespiteRng,
      verdictLabel:
        goldSkillInfo.goldSkills.length === 0
          ? 'Sem Gold Skill'
          : !isRngGold
            ? goldSkillInfo.hintLevelVaries
              ? 'Gold Garantida (Hint ±)'
              : 'Gold 100% Garantida'
            : worthDespiteRng
              ? `RNG · Gold Tier ${bestGoldSkill.tier} Compensa`
              : goldSkillInfo.goldSkillStatus === 'rng_chain_and_skill'
                ? 'Alto RNG (Cadeia + Gold)'
                : 'RNG na Gold Skill',
      verdictNote:
        goldSkillInfo.goldSkills.length === 0
          ? ''
          : !isRngGold
            ? `${bestGoldSkill?.skillName || goldSkillInfo.goldSkills[0]} garantida nos eventos sem depender de RNG.`
            : worthDespiteRng
              ? `${bestGoldSkill.skillName} (Tier ${bestGoldSkill.tier}, ${bestGoldMetaScore} pts) depende de RNG, mas seu alto impacto coloca a carta na balança.`
              : `${bestGoldSkill?.skillName || goldSkillInfo.goldSkills[0]} (${bestGoldSkill?.tier || 'B'}) depende de RNG — avalie se os status de treino justificam o risco.`,
    };

    const eventEnergyScore = Math.max(5, Math.min(150, Math.round(score)));

    const highlights = [];
    if (goldSkillInfo.goldSkills.length > 0 && goldSkillInfo.summaryNote) {
      highlights.push(goldSkillInfo.summaryNote);
    }
    if (worthDespiteRng && goldTradeoff.verdictNote) {
      highlights.push(`Balança Risco x Recompensa: ${goldTradeoff.verdictNote}`);
    }
    if (events.length > 0 && !summary.hasGuaranteedLoss && !summary.hasOptionalLoss) {
      highlights.push('Nenhuma escolha obrigatória dos eventos drena energia');
    } else if (summary.hasGuaranteedLoss) {
      highlights.push(`Evento obrigatório consome até ${worstEnergyLoss} Energia`);
    } else if (summary.hasOptionalLoss) {
      highlights.push(`Há opção que consome ${worstEnergyLoss} Energia (pode ser evitada)`);
    }

    if (totalBestEnergy > 0) {
      highlights.push(`Recupera até +${totalBestEnergy} Energia somando eventos`);
    }
    if (moodBoostEvents > 0) {
      highlights.push(`Eleva Humor em ${moodBoostEvents} evento(s)`);
    }
    if (maxEnergyEvents > 0) {
      highlights.push(`Aumenta Energia Máxima em ${maxEnergyEvents} evento(s)`);
    }
    if (passives.energyCostReduction > 0) {
      highlights.push(`Redução de custo de energia (-${passives.energyCostReduction}%)`);
    }
    if (passives.failureProtection > 0) {
      highlights.push(`Proteção contra falha de treino (${passives.failureProtection}%)`);
    }
    if (passives.eventRecovery > 0) {
      highlights.push(`Recuperação extra em eventos (+${passives.eventRecovery}%)`);
    }
    if (passives.witFriendshipRecovery > 0) {
      highlights.push(`Treino de Wit Friendship recupera +${passives.witFriendshipRecovery} Energia`);
    }

    return {
      eventEnergyScore,
      goldSkillScoreDelta,
      statusKey,
      statusLabel,
      tone,
      hasGuaranteedLoss: summary.hasGuaranteedLoss,
      hasOptionalLoss: summary.hasOptionalLoss,
      losesEnergy: summary.hasGuaranteedLoss,
      goldSkillInfo,
      goldTradeoff,
      passives,
      summary,
      events,
      highlights,
    };
  }

  evaluateCardComplete(
    cardId,
    { distance = 'Mile', style = 'ALL', ownedCards = [], scenarioId = null, goalMode = 'career' } = {}
  ) {
    const master = this.repo.getSupportCard(cardId);
    if (!master) return null;

    const owned = (ownedCards || []).find((c) => c.cardId === cardId) || null;
    const effectiveUncap = owned ? owned.uncapLevel : 4;
    const effectiveLevel = owned?.cardLevel;

    const powerBreakdown = this.getCardPowerBreakdown(
      { cardId, uncapLevel: effectiveUncap, cardLevel: effectiveLevel },
      distance,
      null,
      { scenarioId, goalMode }
    );
    const powerScore = powerBreakdown.powerScore;
    const skillAnalysis = analyzeCardBestSkills(master, { distance, style });
    const eventEval = this.evaluateCardEventsAndEnergy(master, effectiveUncap, {
      distance,
      style,
    });

    const baseTradeoff = eventEval.goldTradeoff;
    const highPowerOverridesRng =
      baseTradeoff.isRng &&
      !baseTradeoff.worthDespiteRng &&
      master.rarity === 'SSR' &&
      baseTradeoff.bestGoldMetaScore >= 84 &&
      powerScore >= 175;
    const goldTradeoff = highPowerOverridesRng
      ? {
          ...baseTradeoff,
          worthDespiteRng: true,
          verdictLabel: `RNG · Poder + Gold ${baseTradeoff.bestGoldTier} Compensam`,
          verdictNote: `${baseTradeoff.bestGoldSkillName} (Tier ${baseTradeoff.bestGoldTier}) depende de RNG, mas combinada ao alto poder de treino (${powerScore} pts) ainda vale considerar.`,
        }
      : baseTradeoff;
    eventEval.goldTradeoff = goldTradeoff;

    const bestSkillScore = skillAnalysis?.bestSkill?.metaScore || 0;
    const avgSkillScore = skillAnalysis?.avgSkillScore || 0;
    const isSupportUtility = master.cardType === 'Friend' || master.cardType === 'Group';
    const skillContribution = isSupportUtility
      ? Math.max(55, bestSkillScore * 1.35 + avgSkillScore * 0.45)
      : bestSkillScore * 1.35 + avgSkillScore * 0.45;

    const overallScore = Math.round(
      powerScore * 0.55 + skillContribution + eventEval.eventEnergyScore * 1.25
    );

    return {
      cardId,
      master,
      owned,
      effectiveUncap,
      effectiveLevel,
      powerScore,
      powerBreakdown,
      skillAnalysis,
      bestSkillScore,
      avgSkillScore,
      eventEval,
      goldTradeoff,
      overallScore,
    };
  }

  rankCardsByEventsAndCondition({
    distance = 'Mile',
    style = 'ALL',
    conditionFilter = 'overall',
    rarityFilter = 'ALL',
    typeFilter = 'ALL',
    ownedCards = [],
  } = {}) {
    const allCards = this.repo.getAllSupportCards();

    const evaluated = allCards
      .filter((c) => (rarityFilter === 'ALL' ? true : c.rarity === rarityFilter))
      .filter((c) => (typeFilter === 'ALL' ? true : c.cardType === typeFilter))
      .map((c) => this.evaluateCardComplete(c.id, { distance, style, ownedCards }))
      .filter(Boolean);

    const filtered = evaluated.filter((item) => {
      const ev = item.eventEval;
      if (conditionFilter === 'no_loss') {
        return ev.events.length > 0 && !ev.hasGuaranteedLoss && !ev.hasOptionalLoss;
      }
      if (conditionFilter === 'guaranteed_gold') {
        return ev.goldSkillInfo?.isGoldGuaranteed === true;
      }
      if (conditionFilter === 'no_guaranteed_loss') {
        return !ev.hasGuaranteedLoss;
      }
      if (conditionFilter === 'recovery') {
        return (
          ev.summary.bestEnergyGain > 0 ||
          ev.passives.witFriendshipRecovery > 0 ||
          ev.passives.eventRecovery > 0
        );
      }
      if (conditionFilter === 'safe_cost') {
        return (
          ev.passives.energyCostReduction > 0 ||
          ev.passives.failureProtection > 0 ||
          ev.passives.witFriendshipRecovery > 0 ||
          ev.passives.eventRecovery > 0 ||
          ev.summary.moodBoostEvents > 0
        );
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (conditionFilter === 'no_loss' || conditionFilter === 'guaranteed_gold') {
        return (
          b.overallScore +
          b.eventEval.eventEnergyScore * 0.75 -
          (a.overallScore + a.eventEval.eventEnergyScore * 0.75)
        );
      }
      if (conditionFilter === 'recovery') {
        const aVal = a.eventEval.eventEnergyScore * 1.9 + a.powerScore * 0.35 + a.bestSkillScore * 0.6;
        const bVal = b.eventEval.eventEnergyScore * 1.9 + b.powerScore * 0.35 + b.bestSkillScore * 0.6;
        return bVal - aVal;
      }
      if (conditionFilter === 'safe_cost') {
        const scoreSafe = (item) => {
          const p = item.eventEval.passives;
          return (
            p.energyCostReduction * 5 +
            p.failureProtection * 3 +
            p.eventRecovery * 1.8 +
            p.witFriendshipRecovery * 6 +
            item.eventEval.eventEnergyScore * 1.2 +
            item.overallScore * 0.35
          );
        };
        return scoreSafe(b) - scoreSafe(a);
      }
      return b.overallScore - a.overallScore;
    });

    return filtered;
  }

  scoreCardForBuild(
    cardInstance,
    master,
    { distance, style, surface, uma, goalMode = 'career', scenarioId = null }
  ) {
    const breakdown = this.getCardPowerBreakdown(cardInstance, distance, uma, {
      scenarioId,
      goalMode,
    });
    const trainingScore = breakdown.powerScore;
    const { synergyScore, matchedHints, goldSummary } = scoreCardSkillSynergy(
      master,
      distance,
      style,
      surface,
      goalMode
    );
    const eventEval = this.evaluateCardEventsAndEnergy(master, cardInstance.uncapLevel, {
      distance,
      style,
    });
    const eventAdj = Math.round((eventEval.eventEnergyScore - 45) * 0.35);
    return {
      instance: cardInstance,
      master,
      trainingScore,
      cardStats: breakdown.stats,
      synergyScore,
      eventEnergyScore: eventEval.eventEnergyScore,
      goldTradeoff: eventEval.goldTradeoff,
      goldSummary,
      matchedHints,
      score: Math.round(trainingScore + synergyScore + eventAdj),
    };
  }

  assembleDeckFromStrategy({
    id,
    title,
    badge,
    description,
    scoredUserCards,
    ratio,
    scenario,
    uma,
    umaInstance,
    distance,
    style,
    surface,
    rentalMode = 'auto',
    prioritizeSkills = false,
    inventory,
    goalMode = 'career',
    scoredCatalogCards = null,
  }) {
    const sortCards = (a, b) => {
      if (prioritizeSkills) {
        const aVal = a.synergyScore * 1.7 + a.trainingScore;
        const bVal = b.synergyScore * 1.7 + b.trainingScore;
        return bVal - aVal;
      }
      return b.score - a.score;
    };

    const ownedCardsById = new Map((inventory?.ownedCards || []).map((c) => [c.cardId, c]));
    const ownedCardIds = new Set(ownedCardsById.keys());
    const selectedDeck = [];
    const usedCardIds = new Set();
    const usedCharKeys = new Set();
    const trainedUmaCharKey = getUmaCharacterKey(uma);
    if (trainedUmaCharKey) {
      usedCharKeys.add(trainedUmaCharKey);
    }

    const catalogScoredPool =
      scoredCatalogCards ||
      this.repo
        .getAllSupportCards()
        .filter((c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey)))
        .map((c) =>
          this.scoreCardForBuild(
            { cardId: c.id, uncapLevel: 4 },
            c,
            { distance, style, surface, uma, goalMode, scenarioId: scenario.id }
          )
        );

    const wantsLinkCard =
      rentalMode === 'link' ||
      (rentalMode === 'auto' && ((ratio.Group || 0) > 0 || (ratio.Friend || 0) > 0));
    const linkMaster = scenario.linkCardId ? this.repo.getSupportCard(scenario.linkCardId) : null;
    const linkEligible = Boolean(
      linkMaster && !cardConflictsWithUsedChars(linkMaster, usedCharKeys)
    );
    const linkCardOwned = linkEligible ? ownedCardsById.get(scenario.linkCardId) : null;
    const overrideRentalId = inventory.rentalCardOverride?.cardId || null;
    const reserveRentalForLink = Boolean(
      wantsLinkCard &&
        linkEligible &&
        !linkCardOwned &&
        (!overrideRentalId || overrideRentalId === scenario.linkCardId)
    );
    const reservedLinkCharKeys = reserveRentalForLink
      ? new Set(getCardCharacterKeys(linkMaster))
      : new Set();

    // Process Friend/Group first if the user owns one matching the ratio, so it uses an owned slot instead of being crowded out into Rental
    const orderedRatioEntries = Object.entries(ratio).sort(([typeA], [typeB]) => {
      const isSupportA = typeA === 'Friend' || typeA === 'Group';
      const isSupportB = typeB === 'Friend' || typeB === 'Group';
      if (isSupportA !== isSupportB) return isSupportA ? -1 : 1;
      return 0;
    });

    const isEnduranceDist = distance === 'Medium' || distance === 'Long';
    const umaPotential = Number(umaInstance?.potentialLevel) || 5;
    const umaHasRecoveryGold = Boolean(
      isEnduranceDist &&
        (uma?.awakeningSkills || []).some((sk) => {
          if (!sk.isGold || umaPotential < sk.potentialLevel) return false;
          const fit = evaluateSkillFit(sk.skillName, {
            distance,
            style,
            surface,
            isGoldHint: true,
            goalMode,
          });
          return fit?.role === 'Recuperação';
        })
    );
    const deckHasRecoveryGold = () =>
      umaHasRecoveryGold ||
      selectedDeck.some((d) => d.goldSummary?.bestCompatibleGold?.role === 'Recuperação');

    orderedRatioEntries.forEach(([cardType, targetCount]) => {
      // If Slot 6 is reserved to borrow the scenario's Friend/Group Link SSR, don't fill that slot with an R copy or another Friend/Group card
      if (reserveRentalForLink && cardType === linkMaster.cardType) {
        return;
      }

      let countNeeded = targetCount;
      if ((cardType === 'Friend' || cardType === 'Group') && countNeeded > 0) countNeeded = 1;

      const needsRecoveryBoost = isEnduranceDist && cardType === 'Stamina' && !deckHasRecoveryGold();

      const bestAvailable = scoredUserCards
        .filter(
          (c) =>
            c.master.cardType === cardType &&
            !usedCardIds.has(c.instance.cardId) &&
            !cardConflictsWithUsedChars(c.master, usedCharKeys) &&
            !cardConflictsWithUsedChars(c.master, reservedLinkCharKeys)
        )
        .sort((a, b) => {
          if (scenario.linkCardId) {
            const aLink = a.instance.cardId === scenario.linkCardId ? 1 : 0;
            const bLink = b.instance.cardId === scenario.linkCardId ? 1 : 0;
            if (aLink !== bLink) return bLink - aLink;
          }
          if (needsRecoveryBoost) {
            const aRec = a.goldSummary?.bestCompatibleGold?.role === 'Recuperação' ? 1 : 0;
            const bRec = b.goldSummary?.bestCompatibleGold?.role === 'Recuperação' ? 1 : 0;
            if (aRec !== bRec) return bRec - aRec;
          }
          return sortCards(a, b);
        });

      for (let i = 0; i < countNeeded && i < bestAvailable.length; i += 1) {
        if (selectedDeck.length < 5) {
          const picked = bestAvailable[i];
          if (cardConflictsWithUsedChars(picked.master, usedCharKeys)) continue;
          const hintPreview = picked.matchedHints.slice(0, 2).map((h) => h.skillName);
          selectedDeck.push({
            cardId: picked.instance.cardId,
            uncapLevel: picked.instance.uncapLevel,
            cardLevel: picked.instance.cardLevel,
            isRental: false,
            master: picked.master,
            trainingScore: picked.trainingScore,
            cardStats: picked.cardStats,
            synergyScore: picked.synergyScore,
            goldTradeoff: picked.goldTradeoff,
            goldSummary: picked.goldSummary,
            matchedHints: picked.matchedHints.map((h) => h.skillName),
            reason:
              hintPreview.length > 0
                ? `${cardType} (${picked.instance.uncapLevel === 4 ? 'MLB' : `${picked.instance.uncapLevel}LB`}) • Hints: ${hintPreview.join(', ')}`
                : `Alta performance de ${cardType} no ${picked.instance.uncapLevel === 4 ? 'MLB' : `${picked.instance.uncapLevel}LB`} (Score: ${picked.score})`,
          });
          usedCardIds.add(picked.instance.cardId);
          markCardCharsUsed(picked.master, usedCharKeys);
        }
      }
    });

    if (selectedDeck.length < 5) {
      const hasSupportInDeck =
        reserveRentalForLink ||
        selectedDeck.some(
          (d) => d.master?.cardType === 'Friend' || d.master?.cardType === 'Group'
        );

      const remainingBest = scoredUserCards
        .filter(
          (c) =>
            !usedCardIds.has(c.instance.cardId) &&
            !cardConflictsWithUsedChars(c.master, usedCharKeys) &&
            !cardConflictsWithUsedChars(c.master, reservedLinkCharKeys)
        )
        .sort((a, b) => {
          if (hasSupportInDeck) {
            const aSup =
              a.master.cardType === 'Friend' || a.master.cardType === 'Group' ? 1 : 0;
            const bSup =
              b.master.cardType === 'Friend' || b.master.cardType === 'Group' ? 1 : 0;
            if (aSup !== bSup) return aSup - bSup;
          }
          return sortCards(a, b);
        });

      while (selectedDeck.length < 5 && remainingBest.length > 0) {
        const topCard = remainingBest.shift();
        if (cardConflictsWithUsedChars(topCard.master, usedCharKeys)) continue;
        const hintPreview = topCard.matchedHints.slice(0, 2).map((h) => h.skillName);
        selectedDeck.push({
          cardId: topCard.instance.cardId,
          uncapLevel: topCard.instance.uncapLevel,
          cardLevel: topCard.instance.cardLevel,
          isRental: false,
          master: topCard.master,
          trainingScore: topCard.trainingScore,
          cardStats: topCard.cardStats,
          synergyScore: topCard.synergyScore,
          goldTradeoff: topCard.goldTradeoff,
          goldSummary: topCard.goldSummary,
          matchedHints: topCard.matchedHints.map((h) => h.skillName),
          reason:
            hintPreview.length > 0
              ? `Preenchimento de deck (${topCard.master.cardType}) • Hints: ${hintPreview.join(', ')}`
              : `Melhor opção disponível do inventário (Score: ${topCard.score})`,
        });
        usedCardIds.add(topCard.instance.cardId);
        markCardCharsUsed(topCard.master, usedCharKeys);
      }
    }

    // Choose optimal Rental card (Slot 6):
    // Owned cards are NOT banned completely (e.g. borrowing MLB when user has 0LB and 5 slots are full),
    // but if an owned card fits into Slots 1-5 it's placed there first, and unowned SSRs are preferred for Slot 6.
    let rentalCardId = inventory.rentalCardOverride?.cardId || null;
    if (rentalCardId) {
      const overrideMaster = this.repo.getSupportCard(rentalCardId);
      if (
        !overrideMaster ||
        usedCardIds.has(rentalCardId) ||
        cardConflictsWithUsedChars(overrideMaster, usedCharKeys)
      ) {
        rentalCardId = null;
      }
    }

    const shouldSkipOwnedLinkRental = Boolean(
      linkCardOwned && (usedCardIds.has(scenario.linkCardId) || Number(linkCardOwned.uncapLevel) >= 2)
    );

    if (
      !rentalCardId &&
      wantsLinkCard &&
      linkEligible &&
      !usedCardIds.has(scenario.linkCardId) &&
      !shouldSkipOwnedLinkRental
    ) {
      if (linkMaster && !cardConflictsWithUsedChars(linkMaster, usedCharKeys)) {
        rentalCardId = linkMaster.id;
      }
    }

    const missingRatioTypes = Object.entries(ratio)
      .filter(([cardType, targetCount]) => {
        const effectiveTarget =
          (cardType === 'Friend' || cardType === 'Group') && targetCount > 0 ? 1 : targetCount;
        const currentCount = selectedDeck.filter((d) => d.master?.cardType === cardType).length;
        return effectiveTarget > currentCount;
      })
      .map(([cardType]) => cardType);

    const getRentalEffectiveScore = (item) => {
      const base =
        rentalMode === 'skill_ssr'
          ? item.synergyScore * 1.6 + item.trainingScore
          : item.score;
      const owned = ownedCardsById.get(item.instance.cardId);
      if (!owned) return base;
      // Owned cards can still be recommended at MLB if low-LB & slots 1-5 are full,
      // but unowned options take precedence when comparable or when user already has >= 2LB.
      const ownedLb = Number(owned.uncapLevel) || 0;
      return ownedLb >= 2 ? base - 85 : base - 25;
    };

    const sortRentalCandidates = (a, b) => getRentalEffectiveScore(b) - getRentalEffectiveScore(a);

    const deckAlreadyHasSupport = selectedDeck.some(
      (d) => d.master?.cardType === 'Friend' || d.master?.cardType === 'Group'
    );
    const eligibleSsrRentals = catalogScoredPool.filter(
      (item) =>
        item.master.rarity === 'SSR' &&
        !usedCardIds.has(item.instance.cardId) &&
        !cardConflictsWithUsedChars(item.master, usedCharKeys)
    );
    const nonDuplicateSupportSsr = deckAlreadyHasSupport
      ? eligibleSsrRentals.filter(
          (item) => item.master.cardType !== 'Friend' && item.master.cardType !== 'Group'
        )
      : eligibleSsrRentals;
    const rentalCandidatePool = (
      nonDuplicateSupportSsr.length > 0
        ? nonDuplicateSupportSsr
        : eligibleSsrRentals.length > 0
          ? eligibleSsrRentals
          : catalogScoredPool.filter(
              (item) =>
                !usedCardIds.has(item.instance.cardId) &&
                !cardConflictsWithUsedChars(item.master, usedCharKeys)
            )
    )
      .slice()
      .sort(sortRentalCandidates);

    if (!rentalCardId) {
      const needsStamina = distance === 'Medium' || distance === 'Long';
      const hasStaminaInDeck = selectedDeck.some((d) => d.master?.cardType === 'Stamina');
      const unownedFirst = rentalCandidatePool.filter(
        (item) => !ownedCardIds.has(item.instance.cardId)
      );
      const searchPool = unownedFirst.length > 0 ? unownedFirst : rentalCandidatePool;

      let chosen = null;
      if (missingRatioTypes.length > 0) {
        if (isEnduranceDist && missingRatioTypes.includes('Stamina') && !deckHasRecoveryGold()) {
          chosen = searchPool.find(
            (item) =>
              item.master.cardType === 'Stamina' &&
              item.goldSummary?.bestCompatibleGold?.role === 'Recuperação'
          );
        }
        if (!chosen) {
          chosen = searchPool.find((item) => missingRatioTypes.includes(item.master.cardType));
        }
      }
      if (!chosen && needsStamina && !hasStaminaInDeck && !deckHasRecoveryGold()) {
        chosen =
          searchPool.find(
            (item) =>
              item.master.cardType === 'Stamina' &&
              item.goldSummary?.bestCompatibleGold?.role === 'Recuperação'
          ) || searchPool.find((item) => item.master.cardType === 'Stamina');
      }
      if (!chosen && rentalMode === 'skill_ssr') {
        chosen =
          searchPool.find(
            (item) => item.master.cardType === 'Speed' || item.master.cardType === 'Wisdom'
          ) || searchPool[0];
      }
      if (!chosen) {
        chosen =
          searchPool.find((item) => item.master.cardType === 'Speed') ||
          searchPool[0] ||
          rentalCandidatePool[0];
      }
      rentalCardId = chosen?.master?.id || null;
    }

    const rentalMaster = rentalCardId ? this.repo.getSupportCard(rentalCardId) : null;
    if (rentalMaster) {
      const rentalScored =
        catalogScoredPool.find((item) => item.instance.cardId === rentalCardId) ||
        this.scoreCardForBuild(
          { cardId: rentalCardId, uncapLevel: 4 },
          rentalMaster,
          { distance, style, surface, uma, goalMode, scenarioId: scenario.id }
        );

      const rentalHints = rentalScored?.matchedHints?.slice(0, 2).map((h) => h.skillName) || [];
      const ownedCopyOfRental = ownedCardsById.get(rentalCardId);
      selectedDeck.push({
        cardId: rentalCardId,
        uncapLevel: 4,
        isRental: true,
        master: rentalMaster,
        trainingScore: rentalScored?.trainingScore || 0,
        cardStats: rentalScored?.cardStats,
        synergyScore: rentalScored?.synergyScore || 0,
        goldTradeoff: rentalScored?.goldTradeoff,
        goldSummary: rentalScored?.goldSummary,
        matchedHints: rentalScored?.matchedHints?.map((h) => h.skillName) || [],
        reason:
          rentalCardId === scenario.linkCardId
            ? ownedCopyOfRental
              ? `Carta Link de ${scenario.name} emprestada no MLB (sua cópia está em ${ownedCopyOfRental.uncapLevel}LB)`
              : `Carta Link essencial de ${scenario.name} (MLB / 4LB)`
            : shouldSkipOwnedLinkRental && !usedCardIds.has(scenario.linkCardId)
              ? `Empréstimo MLB alternativo${rentalHints.length > 0 ? ` • Hints: ${rentalHints.join(', ')}` : ''}`
              : rentalHints.length > 0
                ? `Empréstimo MLB recomendado • Hints: ${rentalHints.join(', ')}`
                : 'Carta de Empréstimo recomendada (MLB / 4LB)',
      });
    }

    const formatAlternative = (scoredItem, inInventory, sameType) => ({
      cardId: scoredItem.instance.cardId,
      uncapLevel: scoredItem.instance.uncapLevel,
      cardLevel: scoredItem.instance.cardLevel,
      inInventory,
      sameType,
      trainingScore: scoredItem.trainingScore || 0,
      cardStats: scoredItem.cardStats,
      synergyScore: scoredItem.synergyScore || 0,
      score: scoredItem.score || 0,
      goldTradeoff: scoredItem.goldTradeoff,
      goldSummary: scoredItem.goldSummary,
      matchedHints: (scoredItem.matchedHints || []).map((h) => h.skillName),
    });

    selectedDeck.forEach((slotItem) => {
      const otherUsedCardIds = new Set(
        selectedDeck.filter((d) => d.cardId !== slotItem.cardId).map((d) => d.cardId)
      );
      const otherUsedCharKeys = new Set();
      if (trainedUmaCharKey) {
        otherUsedCharKeys.add(trainedUmaCharKey);
      }
      selectedDeck.forEach((d) => {
        if (d.cardId !== slotItem.cardId) {
          markCardCharsUsed(d.master, otherUsedCharKeys);
        }
      });

      const slotType = slotItem.master?.cardType;
      const alternatives = [];
      const addedAltIds = new Set([slotItem.cardId]);

      if (slotItem.isRental) {
        const eligibleRentals = catalogScoredPool.filter(
          (item) =>
            !addedAltIds.has(item.instance.cardId) &&
            !otherUsedCardIds.has(item.instance.cardId) &&
            !cardConflictsWithUsedChars(item.master, otherUsedCharKeys)
        );
        const ssrRentals = eligibleRentals.filter((item) => item.master.rarity === 'SSR');
        const pool = ssrRentals.length >= 3 ? ssrRentals : eligibleRentals;

        const sameTypeRentals = pool
          .filter((item) => item.master.cardType === slotType)
          .sort(sortRentalCandidates);
        const otherTypeRentals = pool
          .filter((item) => item.master.cardType !== slotType)
          .sort(sortRentalCandidates);

        sameTypeRentals.slice(0, 2).forEach((item) => {
          addedAltIds.add(item.instance.cardId);
          alternatives.push(
            formatAlternative(item, ownedCardIds.has(item.instance.cardId), true)
          );
        });
        otherTypeRentals.forEach((item) => {
          if (alternatives.length < 3 && !addedAltIds.has(item.instance.cardId)) {
            addedAltIds.add(item.instance.cardId);
            alternatives.push(
              formatAlternative(item, ownedCardIds.has(item.instance.cardId), false)
            );
          }
        });
        sameTypeRentals.slice(2).forEach((item) => {
          if (alternatives.length < 3 && !addedAltIds.has(item.instance.cardId)) {
            addedAltIds.add(item.instance.cardId);
            alternatives.push(
              formatAlternative(item, ownedCardIds.has(item.instance.cardId), true)
            );
          }
        });
      } else {
        const ownedSameType = scoredUserCards
          .filter(
            (item) =>
              item.master.cardType === slotType &&
              !addedAltIds.has(item.instance.cardId) &&
              !otherUsedCardIds.has(item.instance.cardId) &&
              !cardConflictsWithUsedChars(item.master, otherUsedCharKeys)
          )
          .sort(sortCards);

        ownedSameType.slice(0, 3).forEach((item) => {
          addedAltIds.add(item.instance.cardId);
          alternatives.push(formatAlternative(item, true, true));
        });

        if (alternatives.length < 3) {
          const ownedOtherType = scoredUserCards
            .filter(
              (item) =>
                item.master.cardType !== slotType &&
                !addedAltIds.has(item.instance.cardId) &&
                !otherUsedCardIds.has(item.instance.cardId) &&
                !cardConflictsWithUsedChars(item.master, otherUsedCharKeys)
            )
            .sort(sortCards);

          ownedOtherType.forEach((item) => {
            if (alternatives.length < 3 && !addedAltIds.has(item.instance.cardId)) {
              addedAltIds.add(item.instance.cardId);
              alternatives.push(formatAlternative(item, true, false));
            }
          });
        }
      }

      slotItem.alternatives = alternatives;
    });

    const totalTrainingScore = selectedDeck.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
    const totalSynergyScore = selectedDeck.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
    const totalDeckScore = Math.round(totalTrainingScore + totalSynergyScore * 0.9);

    const cap = scenario.statCap || {};
    const clampStat = (stat, value) => (cap[stat] ? Math.min(value, cap[stat]) : value);

    const baseStamina = distance === 'Long' ? 1000 : distance === 'Medium' ? 800 : 600;
    const styleStaminaAdj =
      style === 'PaceChaser'
        ? distance === 'Long' || distance === 'Medium'
          ? 60
          : 30
        : style === 'EndRunner' && distance === 'Long'
          ? -40
          : 0;
    const stylePowerAdj =
      style === 'EndRunner'
        ? 150
        : style === 'LateBloomer'
          ? 100
          : style === 'FrontRunner'
            ? -50
            : 0;
    const styleWisdomAdj =
      (style === 'FrontRunner' ? 100 : 0) + (goalMode === 'team_trials' ? 150 : 0);
    const careerStaminaBuffer = goalMode === 'career' && (distance === 'Medium' || distance === 'Long') ? 50 : 0;
    const arenaGutsAdj = goalMode === 'team_trials' ? 100 : 0;

    const targetStats = {
      Speed: clampStat('Speed', distance === 'Sprint' || distance === 'Mile' ? 1500 : 1400),
      Stamina: clampStat('Stamina', baseStamina + styleStaminaAdj + careerStaminaBuffer),
      Power: clampStat('Power', 1200 + stylePowerAdj),
      Guts: clampStat('Guts', 1000 + arenaGutsAdj),
      Wisdom: clampStat('Wisdom', (goalMode === 'team_trials' ? 1150 : 1000) + styleWisdomAdj),
    };

    const { prioritySkills, inheritanceTips } = recommendSkillsForBuild({
      uma,
      umaInstance,
      deckCards: selectedDeck,
      distance,
      style,
      surface,
      goalMode,
    });

    const parentRecommendations = buildBuildParentRecommendations({
      uma,
      umaInstance,
      scenario,
      surface,
      distance,
      style,
      recommendedDeck: selectedDeck,
      prioritySkills,
      allUmas: this.repo.getAllUmas(),
      ownedUmas: inventory?.ownedUmas || [],
      ownedParents: inventory?.ownedParents || [],
      allCards: this.repo.getAllSupportCards(),
      goalMode,
    });

    const ratioSummary = Object.entries(ratio)
      .filter(([, count]) => count > 0)
      .map(([type, count]) => `${count} ${type === 'Wisdom' ? 'Wit' : type}`)
      .join(' + ');

    const harmonySummary = this.analyzeDeckHarmony({
      uma,
      umaInstance,
      scenario,
      deckCards: selectedDeck,
      distance,
      style,
      surface,
      goalMode,
    });

    return {
      id,
      title,
      badge,
      description,
      ratioSummary,
      targetUmaId: uma.id,
      scenarioId: scenario.id,
      goalMode,
      targetDistance: distance,
      targetStyle: style,
      ownedCardsUsed: selectedDeck.filter((c) => !c.isRental).length,
      deckScore: totalDeckScore,
      trainingScore: Math.round(totalTrainingScore),
      skillSynergyScore: Math.round(totalSynergyScore),
      recommendedDeck: selectedDeck.map(({ master: _m, ...rest }) => rest),
      targetStats,
      prioritySkills,
      inheritanceTips,
      parentRecommendations,
      harmonySummary,
    };
  }

  analyzeDeckHarmony({
    uma,
    umaInstance,
    scenario,
    deckCards = [],
    distance = 'Mile',
    style = 'FrontRunner',
    surface = 'Turf',
    goalMode = 'career',
  }) {
    const potentialLevel = Number(umaInstance?.potentialLevel) || 5;
    const umaEvolutions = getEvolvedSkillsForUma(uma);
    const compatibleGoldMap = new Map();

    // Uma Awakening / Evolution Golds
    (uma?.awakeningSkills || []).forEach((sk) => {
      if (!sk.isGold || potentialLevel < sk.potentialLevel) return;
      const matchedEvos =
        sk.evolvedSkills?.length > 0
          ? sk.evolvedSkills
          : umaEvolutions.filter(
              (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
            );
      const primaryEvo = matchedEvos[0] || null;
      const fit =
        (primaryEvo &&
          evaluateSkillFit(primaryEvo.name, {
            distance,
            style,
            surface,
            isGoldHint: true,
            isEvolvedHint: true,
            goalMode,
          })) ||
        evaluateSkillFit(sk.skillName, {
          distance,
          style,
          surface,
          isGoldHint: true,
          goalMode,
        });
      if (!fit) return;
      compatibleGoldMap.set(sk.skillName, {
        skillName: primaryEvo ? primaryEvo.name : sk.skillName,
        baseSkillName: primaryEvo ? sk.skillName : null,
        role: fit.role,
        fitScore: fit.fitScore,
        tier: getSkillTier(fit.fitScore),
        sourceType: 'uma',
        sourceLabel: `${uma?.name || 'Uma'} (Lv${sk.potentialLevel})`,
        isGuaranteed: true,
        isRng: false,
        isEvolved: Boolean(primaryEvo),
      });
    });

    const offStrategyCards = [];
    let totalRaceBonus = 0;

    (deckCards || []).forEach((item) => {
      const card = item.master || this.repo.getSupportCard(item.cardId);
      if (!card) return;
      const lbKey = String(item.uncapLevel ?? (item.isRental ? 4 : 0));
      const rb =
        Number(
          item.cardStats?.raceBonus ??
            card.effectsByLB?.[lbKey]?.raceBonus ??
            card.effectsByLB?.['4']?.raceBonus
        ) || 0;
      totalRaceBonus += rb;

      const goldSum =
        item.goldSummary ||
        evaluateCardGoldSkillsForBuild(card, { distance, style, surface, goalMode });
      const bestGold = goldSum?.bestCompatibleGold;
      if (bestGold) {
        const existing = compatibleGoldMap.get(bestGold.skillName);
        if (!existing) {
          compatibleGoldMap.set(bestGold.skillName, {
            skillName: bestGold.skillName,
            role: bestGold.role,
            fitScore: bestGold.fitScore,
            tier: bestGold.tier,
            sourceType: 'card',
            sourceLabel: card.name,
            cardId: card.id,
            isGuaranteed: goldSum.isGuaranteed,
            isRng: goldSum.isRng,
            isEvolved: false,
          });
        } else if (!existing.sourceLabel.includes(card.name)) {
          existing.sourceLabel = `${existing.sourceLabel} · ${card.name}`;
        }
      } else if (goldSum?.primaryGold) {
        offStrategyCards.push({
          cardId: card.id,
          cardName: card.name,
          goldSkillName: goldSum.primaryGold.skillName,
          expectedContext:
            goldSum.primaryGold.stylesLabel !== 'Todas'
              ? goldSum.primaryGold.stylesLabel
              : goldSum.primaryGold.distancesLabel,
        });
      }
    });

    const compatibleGolds = Array.from(compatibleGoldMap.values()).sort(
      (a, b) => b.fitScore - a.fitScore
    );
    const cardGolds = compatibleGolds.filter((g) => g.sourceType === 'card');
    const guaranteedCardGolds = cardGolds.filter((g) => g.isGuaranteed);
    const rngCardGolds = cardGolds.filter((g) => g.isRng);

    const roleCounts = { speed: 0, accel: 0, recovery: 0, positioning: 0 };
    compatibleGolds.forEach((g) => {
      if (g.role === 'Velocidade') roleCounts.speed += 1;
      else if (g.role === 'Aceleração') roleCounts.accel += 1;
      else if (g.role === 'Recuperação') roleCounts.recovery += 1;
      else if (g.role === 'Largada / Posição') roleCounts.positioning += 1;
    });

    const linkMaster = scenario?.linkCardId ? this.repo.getSupportCard(scenario.linkCardId) : null;
    const linkEntry = linkMaster
      ? (deckCards || []).find((c) => c.cardId === linkMaster.id) || null
      : null;

    const allMatchedHints = new Set();
    (deckCards || []).forEach((c) => {
      (c.matchedHints || []).forEach((h) => allMatchedHints.add(h));
    });

    const warnings = [];
    const needsRecovery = distance === 'Medium' || distance === 'Long';
    if (needsRecovery && roleCounts.recovery === 0) {
      warnings.push(
        distance === 'Long'
          ? 'Prova Long sem Gold de Recuperação (ex: Swinging Maestro / Cooldown). Priorize Stamina alta ou inclua Super Creek.'
          : 'Prova Medium sem Gold de Recuperação. Garanta Stamina suficiente ou uma skill de cura.'
      );
    }
    if (
      style === 'FrontRunner' &&
      !allMatchedHints.has('Groundwork') &&
      !compatibleGoldMap.has('Taking the Lead') &&
      !allMatchedHints.has('Early Lead')
    ) {
      warnings.push(
        'Front Runner sem Groundwork / Taking the Lead nos hints: busque Spark de Groundwork nos Parents.'
      );
    }
    if (scenario?.id === 'scenario_mnt' && totalRaceBonus < 35) {
      warnings.push(
        `Race Bonus em ${totalRaceBonus}% (meta Trackblazer: 35%+ para maximizar ganhos de corrida).`
      );
    }
    if (linkMaster && !linkEntry) {
      warnings.push(
        `Sem a carta Link do cenário (${linkMaster.name}) — mecânicas exclusivas de ${scenario.name} ficam reduzidas.`
      );
    }

    return {
      compatibleGolds,
      cardGoldsCount: cardGolds.length,
      guaranteedCardGoldsCount: guaranteedCardGolds.length,
      rngCardGoldsCount: rngCardGolds.length,
      umaGoldsCount: compatibleGolds.filter((g) => g.sourceType === 'uma').length,
      offStrategyCards,
      roleCounts,
      totalRaceBonus,
      linkStatus: {
        hasLinkRequirement: Boolean(linkMaster),
        linkCardId: linkMaster?.id || null,
        linkCardName: linkMaster?.name || null,
        present: Boolean(linkEntry),
        inRental: Boolean(linkEntry?.isRental),
      },
      warnings,
    };
  }

  generateBestDecks(
    inventory,
    umaId,
    scenarioId,
    distance,
    style,
    surfaceOverride = null,
    goalMode = 'career'
  ) {
    const scenario = this.repo.getScenario(scenarioId);
    const uma = this.repo.getUma(umaId);
    if (!scenario || !uma) throw new Error('Cenário ou Uma não encontrados.');

    const umaInstance = (inventory.ownedUmas || []).find((u) => u.umaId === umaId) || null;
    const surface =
      surfaceOverride ||
      (uma.surfaceAptitude?.Dirt === 'A' && uma.surfaceAptitude?.Turf !== 'A' ? 'Dirt' : 'Turf');

    const isEndurance = distance === 'Medium' || distance === 'Long';
    const primaryRatioEntry =
      (isEndurance && scenario.recommendedDeckRatios[1]) || scenario.recommendedDeckRatios[0];
    const primaryRatio = primaryRatioEntry.ratios;

    const trainedUmaCharKey = getUmaCharacterKey(uma);
    const excludedOwnCharCards = [];
    const scoredUserCards = (inventory.ownedCards || [])
      .map((c) => {
        const master = this.repo.getSupportCard(c.cardId);
        if (!master) return null;
        if (trainedUmaCharKey && getCardCharacterKeys(master).includes(trainedUmaCharKey)) {
          excludedOwnCharCards.push(master.name);
          return null;
        }
        return this.scoreCardForBuild(c, master, {
          distance,
          style,
          surface,
          uma,
          goalMode,
          scenarioId,
        });
      })
      .filter(Boolean);

    const scoredCatalogCards = this.repo
      .getAllSupportCards()
      .filter((c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey)))
      .map((c) =>
        this.scoreCardForBuild(
          { cardId: c.id, uncapLevel: 4 },
          c,
          { distance, style, surface, uma, goalMode, scenarioId }
        )
      );

    const skillFocusRatio =
      goalMode === 'team_trials'
        ? distance === 'Sprint' || distance === 'Mile'
          ? { Speed: 2, Wisdom: 3, Power: 1 }
          : { Speed: 2, Stamina: 1, Wisdom: 3 }
        : distance === 'Sprint'
          ? { Speed: 3, Power: 1, Wisdom: 2 }
          : distance === 'Mile'
            ? { Speed: 2, Power: 1, Wisdom: 3 }
            : distance === 'Medium'
              ? { Speed: 2, Stamina: 1, Wisdom: 2, Power: 1 }
              : { Speed: 2, Stamina: 2, Wisdom: 2 };

    const altAttributeRatio =
      goalMode === 'team_trials'
        ? distance === 'Sprint' || distance === 'Mile'
          ? { Speed: 3, Guts: 1, Wisdom: 2 }
          : { Speed: 2, Stamina: 2, Wisdom: 2 }
        : distance === 'Sprint' || distance === 'Mile'
          ? { Speed: 3, Guts: 1, Wisdom: 2 }
          : { Speed: 3, Stamina: 2, Wisdom: 1 };

    const styleShortLabel =
      style === 'FrontRunner'
        ? 'Front'
        : style === 'PaceChaser'
          ? 'Pace'
          : style === 'LateBloomer'
            ? 'Late'
            : 'End';

    const candidates = [
      this.assembleDeckFromStrategy({
        id: 'meta_primary',
        title: goalMode === 'team_trials' ? 'Deck Arena Meta (Base)' : 'Deck Meta do Cenário',
        badge: 'RECOMENDADO',
        description:
          goalMode === 'team_trials'
            ? `Base sólida em ${scenario.name} (${primaryRatioEntry.strategy}) priorizando ativação de Gold Skills e pontuação no Team Trials.`
            : `Segue o formato ideal de ${scenario.name} (${primaryRatioEntry.strategy}) para fechar o Modo Carreira com consistência.`,
        scoredUserCards,
        scoredCatalogCards,
        ratio: primaryRatio,
        scenario,
        uma,
        umaInstance,
        distance,
        style,
        surface,
        rentalMode: 'auto',
        prioritizeSkills: goalMode === 'team_trials',
        inventory,
        goalMode,
      }),
      this.assembleDeckFromStrategy({
        id: 'skill_synergy',
        title:
          goalMode === 'team_trials'
            ? `Foco Arena: Wit & Gold Skills (${distance})`
            : `Foco em Skills (${distance} / ${styleShortLabel})`,
        badge: goalMode === 'team_trials' ? 'SCORE ARENA' : 'SINERGIA',
        description:
          goalMode === 'team_trials'
            ? `Maximiza Wisdom e cartas com mais hints ativos/Gold para ${distance} e ${styleShortLabel} no Team Trials.`
            : `Prioriza suas cartas com mais hints úteis para ${distance} e ${style}, com empréstimo focado em habilidades.`,
        scoredUserCards,
        scoredCatalogCards,
        ratio: skillFocusRatio,
        scenario,
        uma,
        umaInstance,
        distance,
        style,
        surface,
        rentalMode: 'skill_ssr',
        prioritizeSkills: true,
        inventory,
        goalMode,
      }),
      this.assembleDeckFromStrategy({
        id: 'alt_balance',
        title: isEndurance ? 'Alternativo Resistência & Força' : 'Alternativo Velocidade & Power',
        badge: 'ALTERNATIVO',
        description: isEndurance
          ? 'Distribuição alternativa para garantir Stamina e aceleração sem depender de carta Link.'
          : 'Distribuição alternativa focada em atingir o teto de Speed e Power/Guts.',
        scoredUserCards,
        scoredCatalogCards,
        ratio: altAttributeRatio,
        scenario,
        uma,
        umaInstance,
        distance,
        style,
        surface,
        rentalMode: 'skill_ssr',
        prioritizeSkills: false,
        inventory,
        goalMode,
      }),
    ];

    const seenSignatures = new Set();
    const uniqueDecks = [];
    candidates.forEach((deck) => {
      const sig = deck.recommendedDeck
        .map((c) => `${c.cardId}:${c.isRental ? 'R' : 'O'}`)
        .sort()
        .join('|');
      if (!seenSignatures.has(sig)) {
        seenSignatures.add(sig);
        uniqueDecks.push({
          ...deck,
          excludedOwnCharCards,
        });
      }
    });

    return {
      targetUmaId: umaId,
      scenarioId,
      goalMode,
      targetDistance: distance,
      targetStyle: style,
      umaAptitudes: {
        surface,
        surfaceRank: uma.surfaceAptitude?.[surface] || 'G',
        distanceRank: uma.distanceAptitude?.[distance] || 'G',
        styleRank: uma.styleAptitude?.[style] || 'G',
      },
      decks: uniqueDecks,
      primaryDeck: uniqueDecks[0],
    };
  }

  generateBestDeck(
    inventory,
    umaId,
    scenarioId,
    distance,
    style,
    surfaceOverride = null,
    goalMode = 'career'
  ) {
    const bundle = this.generateBestDecks(
      inventory,
      umaId,
      scenarioId,
      distance,
      style,
      surfaceOverride,
      goalMode
    );
    return {
      ...bundle.primaryDeck,
      umaAptitudes: bundle.umaAptitudes,
      decks: bundle.decks,
    };
  }

  generateMetaReferenceDeck(
    umaId,
    scenarioId,
    distance,
    style,
    surfaceOverride = null,
    goalMode = 'career',
    ownedCards = []
  ) {
    const scenario = this.repo.getScenario(scenarioId);
    const uma = this.repo.getUma(umaId);
    if (!scenario || !uma) return null;

    const surface =
      surfaceOverride ||
      (uma.surfaceAptitude?.Dirt === 'A' && uma.surfaceAptitude?.Turf !== 'A' ? 'Dirt' : 'Turf');
    const trainedUmaCharKey = getUmaCharacterKey(uma);
    const ownedCardsById = new Map((ownedCards || []).map((c) => [c.cardId, c]));

    const allCards = this.repo.getAllSupportCards();
    const eligibleCards = allCards.filter(
      (c) => !(trainedUmaCharKey && getCardCharacterKeys(c).includes(trainedUmaCharKey))
    );
    const ssrPool = eligibleCards.filter((c) => c.rarity === 'SSR');
    const sourcePool = ssrPool.length >= 6 ? ssrPool : eligibleCards;

    const scoredPool = sourcePool.map((c) =>
      this.scoreCardForBuild(
        { cardId: c.id, uncapLevel: 4 },
        c,
        { distance, style, surface, uma, goalMode, scenarioId }
      )
    );

    const isEndurance = distance === 'Medium' || distance === 'Long';
    const primaryRatioEntry =
      (isEndurance && scenario.recommendedDeckRatios[1]) || scenario.recommendedDeckRatios[0];
    const primaryRatio = primaryRatioEntry?.ratios || { Speed: 2, Stamina: 1, Wisdom: 2, Friend: 1 };

    const skillFocusRatio =
      goalMode === 'team_trials'
        ? distance === 'Sprint' || distance === 'Mile'
          ? { Speed: 2, Wisdom: 3, Power: 1 }
          : { Speed: 2, Stamina: 1, Wisdom: 3 }
        : distance === 'Sprint'
          ? { Speed: 3, Power: 1, Wisdom: 2 }
          : distance === 'Mile'
            ? { Speed: 2, Power: 1, Wisdom: 3 }
            : distance === 'Medium'
              ? { Speed: 2, Stamina: 1, Wisdom: 2, Power: 1 }
              : { Speed: 2, Stamina: 2, Wisdom: 2 };

    const linkMaster = scenario.linkCardId ? this.repo.getSupportCard(scenario.linkCardId) : null;
    const umaCharSet = trainedUmaCharKey ? new Set([trainedUmaCharKey]) : new Set();
    const linkEligible = Boolean(linkMaster && !cardConflictsWithUsedChars(linkMaster, umaCharSet));

    const buildRatioWithLink = (baseRatio, linkCardType) => {
      const next = { ...baseRatio };
      if ((next[linkCardType] || 0) >= 1) return next;
      const trimOrder = ['Power', 'Guts', 'Wisdom', 'Speed', 'Stamina'];
      for (const t of trimOrder) {
        if ((next[t] || 0) > 1 || (t !== 'Speed' && t !== 'Stamina' && (next[t] || 0) >= 1)) {
          next[t] -= 1;
          next[linkCardType] = 1;
          return next;
        }
      }
      return { ...primaryRatio };
    };

    const pickMetaDeck = ({ id, title, ratio, prioritizeSkills, prioritizeLink }) => {
      const sortCards = (a, b) => {
        if (prioritizeSkills) {
          return b.synergyScore * 1.7 + b.trainingScore - (a.synergyScore * 1.7 + a.trainingScore);
        }
        return b.score - a.score;
      };

      const selected = [];
      const usedCardIds = new Set();
      const usedCharKeys = new Set();
      if (trainedUmaCharKey) usedCharKeys.add(trainedUmaCharKey);

      const orderedRatioEntries = Object.entries(ratio).sort(([typeA], [typeB]) => {
        const isSupA = typeA === 'Friend' || typeA === 'Group';
        const isSupB = typeB === 'Friend' || typeB === 'Group';
        if (isSupA !== isSupB) return isSupA ? -1 : 1;
        return 0;
      });

      orderedRatioEntries.forEach(([cardType, targetCount]) => {
        const limit = (cardType === 'Friend' || cardType === 'Group') && targetCount > 0 ? 1 : targetCount;
        const candidates = scoredPool
          .filter(
            (c) =>
              c.master.cardType === cardType &&
              !usedCardIds.has(c.instance.cardId) &&
              !cardConflictsWithUsedChars(c.master, usedCharKeys)
          )
          .sort((a, b) => {
            if (prioritizeLink && scenario.linkCardId) {
              const aLink = a.instance.cardId === scenario.linkCardId ? 1 : 0;
              const bLink = b.instance.cardId === scenario.linkCardId ? 1 : 0;
              if (aLink !== bLink) return bLink - aLink;
            }
            return sortCards(a, b);
          });

        for (let i = 0; i < limit && i < candidates.length && selected.length < 6; i += 1) {
          const picked = candidates[i];
          if (cardConflictsWithUsedChars(picked.master, usedCharKeys)) continue;
          selected.push(picked);
          usedCardIds.add(picked.instance.cardId);
          markCardCharsUsed(picked.master, usedCharKeys);
        }
      });

      if (selected.length < 6) {
        const hasSupportType = selected.some(
          (s) => s.master.cardType === 'Friend' || s.master.cardType === 'Group'
        );
        const fallback = scoredPool
          .filter((c) => {
            if (usedCardIds.has(c.instance.cardId)) return false;
            if (cardConflictsWithUsedChars(c.master, usedCharKeys)) return false;
            if (hasSupportType && (c.master.cardType === 'Friend' || c.master.cardType === 'Group')) {
              return false;
            }
            return true;
          })
          .sort(sortCards);

        while (selected.length < 6 && fallback.length > 0) {
          const next = fallback.shift();
          if (cardConflictsWithUsedChars(next.master, usedCharKeys)) continue;
          selected.push(next);
          usedCardIds.add(next.instance.cardId);
          markCardCharsUsed(next.master, usedCharKeys);
        }
      }

      const cards = selected.map((picked) => {
        const ownedInstance = ownedCardsById.get(picked.instance.cardId) || null;
        return {
          cardId: picked.instance.cardId,
          uncapLevel: 4,
          master: picked.master,
          trainingScore: picked.trainingScore,
          cardStats: picked.cardStats,
          synergyScore: picked.synergyScore,
          goldTradeoff: picked.goldTradeoff,
          goldSummary: picked.goldSummary,
          matchedHints: (picked.matchedHints || []).map((h) => h.skillName),
          ownedInstance,
          isScenarioLink: scenario.linkCardId === picked.instance.cardId,
        };
      });

      const trainingScore = cards.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
      const synergyScore = cards.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
      const deckScore = Math.round(trainingScore + synergyScore * 0.9);
      const actualRatioCounts = {};
      cards.forEach((c) => {
        const t = c.master?.cardType;
        if (t) actualRatioCounts[t] = (actualRatioCounts[t] || 0) + 1;
      });
      const ratioSummary = Object.entries(actualRatioCounts)
        .map(([type, count]) => `${count} ${type === 'Wisdom' ? 'Wit' : type}`)
        .join(' + ');

      return {
        id,
        title,
        ratioSummary,
        deckScore,
        trainingScore: Math.round(trainingScore),
        skillSynergyScore: Math.round(synergyScore),
        ownedCount: cards.filter((c) => Boolean(c.ownedInstance)).length,
        hasScenarioLink: Boolean(
          scenario.linkCardId && cards.some((c) => c.cardId === scenario.linkCardId)
        ),
        harmonySummary: this.analyzeDeckHarmony({
          uma,
          umaInstance: null,
          scenario,
          deckCards: cards,
          distance,
          style,
          surface,
          goalMode,
        }),
        cards,
      };
    };

    const candidates = linkEligible
      ? [
          pickMetaDeck({
            id: 'meta_scenario',
            title: `${scenario.name} (${primaryRatioEntry?.strategy || 'Meta'})`,
            ratio: primaryRatio,
            prioritizeSkills: goalMode === 'team_trials',
            prioritizeLink: true,
          }),
          pickMetaDeck({
            id: 'meta_skill_link',
            title: `${scenario.name} · Foco em Skills + Link (${distance})`,
            ratio: buildRatioWithLink(skillFocusRatio, linkMaster.cardType),
            prioritizeSkills: true,
            prioritizeLink: true,
          }),
        ]
      : [
          pickMetaDeck({
            id: 'meta_scenario',
            title: `${scenario.name} (${primaryRatioEntry?.strategy || 'Meta'})`,
            ratio: primaryRatio,
            prioritizeSkills: goalMode === 'team_trials',
            prioritizeLink: false,
          }),
          pickMetaDeck({
            id: 'meta_skill_focus',
            title: `Foco Meta em Skills (${distance})`,
            ratio: skillFocusRatio,
            prioritizeSkills: true,
            prioritizeLink: false,
          }),
        ];

    candidates.sort((a, b) => {
      if (linkEligible) {
        const aLink = a.hasScenarioLink ? 1 : 0;
        const bLink = b.hasScenarioLink ? 1 : 0;
        if (aLink !== bLink) return bLink - aLink;
      }
      return b.deckScore - a.deckScore;
    });
    return candidates[0];
  }

  calculateUmaSuitability(umaInstance, surface, distance) {
    const master = this.repo.getUma(umaInstance.umaId);
    if (!master) return 0;

    const rankToScore = (rank) => RANK_SCORES[rank] || 10;

    const surfaceScore = rankToScore(master.surfaceAptitude?.[surface]);
    const distanceScore = rankToScore(master.distanceAptitude?.[distance]);

    let baseSuitability = distanceScore * 0.58 + surfaceScore * 0.42;
    baseSuitability += ((umaInstance.starUnlock || 1) - 1) * 2.5;
    baseSuitability += ((umaInstance.potentialLevel || 1) - 1) * 1.8;

    return Math.min(Math.round(baseSuitability), 100);
  }

  optimizeTeamTrials(
    inventory,
    scenarioId = 'scenario_grandmasters',
    styleOverrides = {}
  ) {
    const availableUmas = [...(inventory.ownedUmas || [])];
    const ownedCards = [...(inventory.ownedCards || [])];
    const allUmas = this.repo.getAllUmas();
    const allCards = this.repo.getAllSupportCards();
    const scenario = this.repo.getScenario(scenarioId);
    const validStyles = new Set(['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner']);

    const divisions = {
      turfShort: [],
      turfMile: [],
      turfMedium: [],
      turfLong: [],
      dirt: [],
    };

    const categories = [
      { key: 'dirt', label: 'Dirt · Mile (Terra)', surface: 'Dirt', distance: 'Mile' },
      { key: 'turfShort', label: 'Turf · Sprint (Curta)', surface: 'Turf', distance: 'Sprint' },
      { key: 'turfMile', label: 'Turf · Mile (Milha)', surface: 'Turf', distance: 'Mile' },
      { key: 'turfMedium', label: 'Turf · Medium (Média)', surface: 'Turf', distance: 'Medium' },
      { key: 'turfLong', label: 'Turf · Long (Longa)', surface: 'Turf', distance: 'Long' },
    ];

    // Order divisions by scarcity of qualified owned Umas (fewest A/S candidates pick first)
    const categoriesByScarcity = [...categories].sort((a, b) => {
      const countA = availableUmas.filter(
        (u) => this.calculateUmaSuitability(u, a.surface, a.distance) >= 80
      ).length;
      const countB = availableUmas.filter(
        (u) => this.calculateUmaSuitability(u, b.surface, b.distance) >= 80
      ).length;
      return countA - countB;
    });

    const assignedUmaIds = new Set();
    const assignedUmaNames = new Set();
    let totalScore = 0;

    const cardUsageMap = new Map();
    const skillUsageMap = new Map();

    const recordCardUsage = (cardEntry, cat, umaName) => {
      if (!cardEntry || cardEntry.isRental) return;
      const master = this.repo.getSupportCard(cardEntry.cardId);
      if (!master) return;
      let rec = cardUsageMap.get(cardEntry.cardId);
      if (!rec) {
        rec = {
          cardId: cardEntry.cardId,
          uncapLevel: cardEntry.uncapLevel,
          master,
          divisionKeys: new Set(),
          divisionLabels: new Set(),
          umaNames: new Set(),
          powerScores: [],
          synergyScores: [],
          matchedHints: new Set(),
        };
        cardUsageMap.set(cardEntry.cardId, rec);
      }
      rec.divisionKeys.add(cat.key);
      rec.divisionLabels.add(cat.label);
      rec.umaNames.add(umaName);
      rec.powerScores.push(cardEntry.trainingScore || 0);
      rec.synergyScores.push(cardEntry.synergyScore || 0);
      (cardEntry.matchedHints || []).forEach((h) => rec.matchedHints.add(h));
    };

    const scoreSkillForArena = (sk) => {
      let score = sk.fitScore || 75;
      if (sk.sourceType === 'unique') score += 8;
      if (sk.isGold) score += 10;
      if (sk.hasEvolution && sk.unlocked) score += 5;
      if (sk.role === 'Passiva (Verde)') score -= 18; // Green passives don't grant activation bonus pts in Team Trials
      if (sk.role === 'Tática / Debuff') score -= 14;
      return Math.round(score);
    };

    categoriesByScarcity.forEach((cat) => {
      const candidates = availableUmas
        .filter((u) => !assignedUmaIds.has(u.umaId))
        .map((u) => {
          const master = this.repo.getUma(u.umaId);
          const suitability = this.calculateUmaSuitability(u, cat.surface, cat.distance);
          const bestStyleScore = master
            ? Math.max(...Object.values(master.styleAptitude || {}).map((r) => RANK_SCORES[r] || 10))
            : 10;
          return {
            umaInstance: u,
            master,
            suitability,
            combined: suitability * 0.85 + bestStyleScore * 0.15,
          };
        })
        .filter((c) => c.master && !assignedUmaNames.has(c.master.name))
        .sort((a, b) => b.combined - a.combined);

      const usedStylesInDivision = new Set();
      let slotsFilled = 0;

      for (let i = 0; slotsFilled < 3 && i < candidates.length; i += 1) {
        const best = candidates[i];
        const master = best.master;
        if (assignedUmaNames.has(master.name)) continue;

        const styleEntries = Object.entries(master.styleAptitude || {}).sort((a, b) => {
          const rankDiff = (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0);
          if (rankDiff !== 0) return rankDiff;
          return (usedStylesInDivision.has(a[0]) ? 1 : 0) - (usedStylesInDivision.has(b[0]) ? 1 : 0);
        });

        const overrideStyle = styleOverrides?.[best.umaInstance.umaId];
        const validOverride =
          overrideStyle && overrideStyle !== 'AUTO' && validStyles.has(overrideStyle)
            ? overrideStyle
            : null;

        // Prefer an A/S style not yet used in this division for Team Trials positioning points
        const diverseOptimal = styleEntries.find(
          ([stKey, rank]) => (RANK_SCORES[rank] || 0) >= 90 && !usedStylesInDivision.has(stKey)
        );
        const preferredStyle =
          validOverride || (diverseOptimal || styleEntries[0] || ['FrontRunner'])[0];
        usedStylesInDivision.add(preferredStyle);

        const buildBundle = this.generateBestDecks(
          inventory,
          best.umaInstance.umaId,
          scenarioId,
          cat.distance,
          preferredStyle,
          cat.surface,
          'team_trials'
        );
        const primaryDeck = buildBundle.primaryDeck;

        (primaryDeck.recommendedDeck || []).forEach((c) =>
          recordCardUsage(c, cat, master.name)
        );

        const arenaSkills = [...(primaryDeck.prioritySkills || [])]
          .map((sk) => ({
            ...sk,
            arenaScore: scoreSkillForArena(sk),
          }))
          .sort((a, b) => b.arenaScore - a.arenaScore);

        arenaSkills.forEach((sk) => {
          if (sk.sourceType === 'unique') return;
          let sRec = skillUsageMap.get(sk.skillName);
          if (!sRec) {
            sRec = {
              skillName: sk.skillName,
              role: sk.role,
              isGold: sk.isGold,
              hasEvolution: Boolean(sk.hasEvolution),
              evolvedSkill: sk.evolvedSkill || null,
              arenaScore: sk.arenaScore,
              reason: sk.reason,
              divisions: new Set(),
              umaSources: new Set(),
              cardSources: new Set(),
            };
            skillUsageMap.set(sk.skillName, sRec);
          } else {
            if (sk.arenaScore > sRec.arenaScore) sRec.arenaScore = sk.arenaScore;
            if (sk.hasEvolution && !sRec.hasEvolution) {
              sRec.hasEvolution = true;
              sRec.evolvedSkill = sk.evolvedSkill;
            }
          }
          sRec.divisions.add(cat.label);
          if (sk.sourceType === 'awakening' || sk.sourceType === 'innate') {
            sRec.umaSources.add(master.name);
          } else if (sk.sourceType === 'card') {
            (sk.sources || []).forEach((srcName) => sRec.cardSources.add(srcName));
          }
        });

        const goldCount = arenaSkills.filter((s) => s.isGold).length;
        const deckContrib = Math.round((primaryDeck.deckScore || 0) * 1.4);
        const chosenStyleRank = master.styleAptitude?.[preferredStyle] || 'G';
        const styleScoreWeight =
          chosenStyleRank === 'S'
            ? 1.03
            : chosenStyleRank === 'A'
              ? 1
              : chosenStyleRank === 'B'
                ? 0.94
                : chosenStyleRank === 'C'
                  ? 0.87
                  : 0.78;
        const estimatedScore = Math.round(
          (best.suitability * 115 + deckContrib + goldCount * 350) * styleScoreWeight
        );

        const guide = buildTeamTrialsUmaGuide({
          uma: master,
          umaInstance: best.umaInstance,
          scenario,
          divisionLabel: cat.label,
          surface: cat.surface,
          distance: cat.distance,
          style: preferredStyle,
          recommendedDeck: primaryDeck.recommendedDeck,
          targetStats: primaryDeck.targetStats,
          prioritySkills: arenaSkills,
          allUmas,
          ownedUmas: availableUmas,
          ownedParents: inventory?.ownedParents || [],
          allCards,
        });

        const slotAssignment = {
          slotIndex: slotsFilled + 1,
          divisionKey: cat.key,
          divisionLabel: cat.label,
          surface: cat.surface,
          distance: cat.distance,
          umaInstance: best.umaInstance,
          assignedStyle: preferredStyle,
          isStyleOverridden: Boolean(validOverride),
          surfaceRank: master.surfaceAptitude?.[cat.surface] || 'G',
          distanceRank: master.distanceAptitude?.[cat.distance] || 'G',
          styleRank: chosenStyleRank,
          estimatedScore,
          suitabilityScore: best.suitability,
          recommendedDeck: primaryDeck.recommendedDeck,
          deckScore: primaryDeck.deckScore,
          ratioSummary: primaryDeck.ratioSummary,
          targetStats: primaryDeck.targetStats,
          inheritanceTips: primaryDeck.inheritanceTips,
          prioritySkills: arenaSkills,
          guide,
        };

        divisions[cat.key].push(slotAssignment);
        assignedUmaIds.add(best.umaInstance.umaId);
        assignedUmaNames.add(master.name);
        slotsFilled += 1;
        totalScore += slotAssignment.estimatedScore;
      }
    });

    // Global Best Umas Ranking across all owned Umas
    const assignedSlotByUmaId = new Map();
    Object.values(divisions).forEach((slots) => {
      slots.forEach((sl) => assignedSlotByUmaId.set(sl.umaInstance.umaId, sl));
    });

    const bestUmasRanking = availableUmas
      .map((u) => {
        const master = this.repo.getUma(u.umaId);
        if (!master) return null;
        const assignedSlot = assignedSlotByUmaId.get(u.umaId) || null;
        const bestCat = categories
          .map((cat) => ({
            ...cat,
            suitability: this.calculateUmaSuitability(u, cat.surface, cat.distance),
          }))
          .sort((a, b) => b.suitability - a.suitability)[0];

        const bestStyleEntry = Object.entries(master.styleAptitude || {}).sort(
          (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
        )[0] || ['FrontRunner', 'A'];

        const overrideStyle = styleOverrides?.[u.umaId];
        const validOverride =
          overrideStyle && overrideStyle !== 'AUTO' && validStyles.has(overrideStyle)
            ? overrideStyle
            : null;
        const effectiveStyle = assignedSlot
          ? assignedSlot.assignedStyle
          : validOverride || bestStyleEntry[0];

        return {
          umaInstance: u,
          master,
          assignedSlot,
          bestDivision: bestCat,
          bestStyle: bestStyleEntry[0],
          bestStyleRank: bestStyleEntry[1],
          effectiveStyle,
          effectiveStyleRank: master.styleAptitude?.[effectiveStyle] || 'G',
          isStyleOverridden: Boolean(validOverride),
          score: assignedSlot ? assignedSlot.estimatedScore : bestCat.suitability * 115,
          suitability: assignedSlot ? assignedSlot.suitabilityScore : bestCat.suitability,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);

    // Global Best Owned Cards Ranking for Team Trials
    const bestCardsRanking = ownedCards
      .map((c) => {
        const master = this.repo.getSupportCard(c.cardId);
        if (!master) return null;
        const usage = cardUsageMap.get(c.cardId);
        const basePower = this.calculateCardPowerScore(c, 'Medium', null, {
          scenarioId,
          goalMode: 'team_trials',
        });
        const divisionsCount = usage ? usage.divisionKeys.size : 0;
        const avgSynergy = usage && usage.synergyScores.length
          ? Math.round(usage.synergyScores.reduce((s, v) => s + v, 0) / usage.synergyScores.length)
          : 0;
        const arenaCardScore = Math.round(basePower + divisionsCount * 55 + avgSynergy * 0.8);
        return {
          cardId: c.cardId,
          uncapLevel: c.uncapLevel,
          cardLevel: c.cardLevel,
          master,
          arenaCardScore,
          basePower,
          divisionsCount,
          divisionsUsed: usage ? Array.from(usage.divisionLabels) : [],
          umasSupported: usage ? Array.from(usage.umaNames) : [],
          topHints: usage
            ? Array.from(usage.matchedHints).slice(0, 6)
            : (master.hints || []).filter((h) => !/^Initial .+ bonus$/i.test(h)).slice(0, 4),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.arenaCardScore - a.arenaCardScore);

    // Global Best Skills Ranking from owned Umas + Cards
    const bestSkillsRanking = Array.from(skillUsageMap.values())
      .map((s) => ({
        ...s,
        divisions: Array.from(s.divisions),
        umaSources: Array.from(s.umaSources),
        cardSources: Array.from(s.cardSources),
      }))
      .sort((a, b) => {
        if (b.divisions.length !== a.divisions.length && Math.abs(b.arenaScore - a.arenaScore) < 8) {
          return b.divisions.length - a.divisions.length;
        }
        return b.arenaScore - a.arenaScore;
      });

    // Dynamic recommendations based on actual user roster
    const recommendations = [];
    const weakDivisions = categories.filter((cat) => {
      const slots = divisions[cat.key];
      return slots.length < 3 || slots.some((s) => s.suitabilityScore < 75);
    });
    if (weakDivisions.length > 0) {
      recommendations.push(
        `Divisões com vagas ou aptidão abaixo do ideal: ${weakDivisions
          .map((d) => d.label)
          .join(', ')}. Use Sparks rosas ou adicione Umas especialistas.`
      );
    } else {
      recommendations.push(
        'Todas as 15 vagas do Team Trials estão preenchidas com boas aptidões e estilos diversificados!'
      );
    }

    if (bestCardsRanking[0]) {
      const divCnt = bestCardsRanking[0].divisionsCount;
      recommendations.push(
        `Sua carta mais versátil para Arena é ${bestCardsRanking[0].master.name} (${divCnt} ${divCnt === 1 ? 'divisão atendida' : 'divisões atendidas'}).`
      );
    }
    if (bestSkillsRanking[0]) {
      const skDivCnt = bestSkillsRanking[0].divisions.length;
      recommendations.push(
        `Skill Gold/Ativa prioritária do seu inventário: ${bestSkillsRanking[0].skillName} (${skDivCnt} ${skDivCnt === 1 ? 'divisão' : 'divisões'}).`
      );
    }

    const metaBenchmark = this.buildTeamTrialsMetaBenchmark({
      inventory,
      scenarioId,
      categories,
      categoriesByScarcity,
      divisions,
      totalUserScore: Math.round(totalScore),
      scoreSkillForArena,
    });

    return {
      totalTeamScore: Math.round(totalScore),
      scenarioId,
      divisions,
      bestUmasRanking,
      bestCardsRanking,
      bestSkillsRanking,
      metaBenchmark,
      recommendations,
    };
  }

  buildTeamTrialsMetaBenchmark({
    inventory,
    scenarioId,
    categories,
    categoriesByScarcity,
    divisions,
    totalUserScore,
    scoreSkillForArena,
  }) {
    const allCards = this.repo.getAllSupportCards();
    const allUmas = this.repo.getAllUmas();
    const ownedCardMap = new Map((inventory.ownedCards || []).map((c) => [c.cardId, c]));

    const getCardCharKey = (m) => normalizeCharacterKey(m?.name);

    // Build focused top Global MLB SSR pool (top 8 per stat type + all Friend/Group SSRs)
    const metaPoolMap = new Map();
    const ssrCards = allCards.filter((c) => c.rarity === 'SSR');
    ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom'].forEach((type) => {
      ssrCards
        .filter((c) => c.cardType === type)
        .map((c) => ({
          c,
          pow: this.calculateCardPowerScore({ cardId: c.id, uncapLevel: 4 }, 'Medium', null, {
            scenarioId,
            goalMode: 'team_trials',
          }),
        }))
        .sort((a, b) => b.pow - a.pow)
        .slice(0, 8)
        .forEach(({ c }) => metaPoolMap.set(c.id, { cardId: c.id, uncapLevel: 4 }));
    });
    ssrCards
      .filter((c) => c.cardType === 'Friend' || c.cardType === 'Group')
      .forEach((c) => metaPoolMap.set(c.id, { cardId: c.id, uncapLevel: 4 }));

    const metaOwnedCards = Array.from(metaPoolMap.values());
    const usedMetaUmaNames = new Set();
    const metaDivisionsMap = new Map();
    const metaCardUsageMap = new Map();
    let metaTotalScore = 0;

    categoriesByScarcity.forEach((cat) => {
      const metaUmaCandidates = allUmas
        .filter((u) => !usedMetaUmaNames.has(u.name))
        .map((u) => {
          const fakeInst = { umaId: u.id, starUnlock: 5, potentialLevel: 5 };
          const suitability = this.calculateUmaSuitability(fakeInst, cat.surface, cat.distance);
          const bestStyleEntry = Object.entries(u.styleAptitude || {}).sort(
            (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
          )[0] || ['FrontRunner', 'A'];
          const styleScore = RANK_SCORES[bestStyleEntry[1]] || 10;
          return {
            uma: u,
            umaInstance: fakeInst,
            suitability,
            bestStyle: bestStyleEntry[0],
            bestStyleRank: bestStyleEntry[1],
            combined: suitability * 0.85 + styleScore * 0.15,
          };
        })
        .sort((a, b) => b.combined - a.combined);

      const metaUmas = [];
      const usedStyles = new Set();
      for (let i = 0; metaUmas.length < 3 && i < metaUmaCandidates.length; i += 1) {
        const cand = metaUmaCandidates[i];
        if (usedMetaUmaNames.has(cand.uma.name)) continue;
        const styleEntries = Object.entries(cand.uma.styleAptitude || {}).sort(
          (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
        );
        const diverse = styleEntries.find(
          ([stKey, rank]) => (RANK_SCORES[rank] || 0) >= 90 && !usedStyles.has(stKey)
        );
        const assignedStyle = (diverse || styleEntries[0] || ['FrontRunner'])[0];
        usedStyles.add(assignedStyle);
        usedMetaUmaNames.add(cand.uma.name);
        metaUmas.push({
          ...cand,
          assignedStyle,
          styleRank: cand.uma.styleAptitude?.[assignedStyle] || cand.bestStyleRank,
        });
      }

      const ace = metaUmas[0];
      const metaInventory = {
        ownedUmas: metaUmas.map((m) => m.umaInstance),
        ownedCards: metaOwnedCards,
      };
      const metaBundle = ace
        ? this.generateBestDecks(
            metaInventory,
            ace.uma.id,
            scenarioId,
            cat.distance,
            ace.assignedStyle,
            cat.surface,
            'team_trials'
          )
        : null;
      const metaDeck = metaBundle?.primaryDeck || null;
      const metaSkills = [...(metaDeck?.prioritySkills || [])]
        .map((sk) => ({ ...sk, arenaScore: scoreSkillForArena(sk) }))
        .sort((a, b) => b.arenaScore - a.arenaScore);
      const metaGoldCount = metaSkills.filter((s) => s.isGold).length;
      const metaDeckContrib = Math.round((metaDeck?.deckScore || 0) * 1.4);

      const metaDivScore = metaUmas.reduce(
        (sum, m) => sum + Math.round(m.suitability * 115 + metaDeckContrib + metaGoldCount * 350),
        0
      );
      metaTotalScore += metaDivScore;

      (metaDeck?.recommendedDeck || []).forEach((dc) => {
        const m = this.repo.getSupportCard(dc.cardId);
        if (!m) return;
        let rec = metaCardUsageMap.get(dc.cardId);
        if (!rec) {
          rec = {
            cardId: dc.cardId,
            master: m,
            divisions: new Set(),
            hints: new Set(),
          };
          metaCardUsageMap.set(dc.cardId, rec);
        }
        rec.divisions.add(cat.label);
        (dc.matchedHints || []).forEach((h) => rec.hints.add(h));
      });

      metaDivisionsMap.set(cat.key, {
        key: cat.key,
        label: cat.label,
        surface: cat.surface,
        distance: cat.distance,
        metaUmas,
        metaDeck,
        metaSkills,
        metaDivScore,
      });
    });

    // Build Meta Cards Comparison (Owned Cards vs Meta SSR Cards)
    const ownedByType = new Map();
    const ownedByCharKey = new Map();
    (inventory.ownedCards || []).forEach((oc) => {
      const m = this.repo.getSupportCard(oc.cardId);
      if (!m) return;
      const pow = this.calculateCardPowerScore(oc, 'Medium', null, {
        scenarioId,
        goalMode: 'team_trials',
      });
      const entry = { ...oc, master: m, powerScore: pow };
      if (!ownedByType.has(m.cardType)) ownedByType.set(m.cardType, []);
      ownedByType.get(m.cardType).push(entry);
      const ck = getCardCharKey(m);
      const prevCk = ownedByCharKey.get(ck);
      if (!prevCk || entry.powerScore > prevCk.powerScore) {
        ownedByCharKey.set(ck, entry);
      }
    });
    ownedByType.forEach((arr) => arr.sort((a, b) => b.powerScore - a.powerScore));

    const metaCardsComparison = Array.from(metaCardUsageMap.values())
      .map((mc) => {
        const metaPowerScore = this.calculateCardPowerScore(
          { cardId: mc.cardId, uncapLevel: 4 },
          'Medium',
          null,
          { scenarioId, goalMode: 'team_trials' }
        );
        const exactOwned = ownedCardMap.get(mc.cardId);
        const exactOwnedPower = exactOwned
          ? this.calculateCardPowerScore(exactOwned, 'Medium', null, {
              scenarioId,
              goalMode: 'team_trials',
            })
          : 0;
        const bestAltSameType = (ownedByType.get(mc.master.cardType) || [])[0] || null;
        const sameCharAlt = ownedByCharKey.get(getCardCharKey(mc.master)) || null;

        let status = 'missing';
        if (exactOwned) {
          status = exactOwned.uncapLevel >= 4 ? 'exact_mlb' : 'exact_low_lb';
        } else if (sameCharAlt) {
          status = 'alt_rarity';
        }

        const yourCard = exactOwned
          ? { ...exactOwned, master: mc.master, powerScore: exactOwnedPower }
          : bestAltSameType;

        return {
          cardId: mc.cardId,
          master: mc.master,
          metaPowerScore,
          divisions: Array.from(mc.divisions),
          divisionsCount: mc.divisions.size,
          metaHints: Array.from(mc.hints).slice(0, 5),
          status,
          exactOwned: exactOwned
            ? { ...exactOwned, master: mc.master, powerScore: exactOwnedPower }
            : null,
          bestOwnedAlternative: bestAltSameType,
          sameCharAlternative: sameCharAlt,
          yourBestPower: yourCard ? yourCard.powerScore : 0,
          powerPercent: metaPowerScore > 0
            ? Math.min(100, Math.round(((yourCard ? yourCard.powerScore : 0) / metaPowerScore) * 100))
            : 100,
        };
      })
      .sort((a, b) => {
        if (b.divisionsCount !== a.divisionsCount) return b.divisionsCount - a.divisionsCount;
        return b.metaPowerScore - a.metaPowerScore;
      });

    // Attach slot-level Meta Comparison to every user Team Trials slot
    categories.forEach((cat) => {
      const metaDiv = metaDivisionsMap.get(cat.key);
      const userSlots = divisions[cat.key] || [];
      if (!metaDiv || !metaDiv.metaDeck) return;

      const metaCards = metaDiv.metaDeck.recommendedDeck || [];
      const metaCardIdSet = new Set(metaCards.map((c) => c.cardId));
      const metaDeckScore = metaDiv.metaDeck.deckScore || 1;
      const metaTopSkills = (metaDiv.metaSkills || []).filter((s) => s.sourceType !== 'unique');

      userSlots.forEach((slot) => {
        const myCards = slot.recommendedDeck || [];
        const myDeckScore = slot.deckScore || 0;
        const deckMetaPercent = Math.min(100, Math.round((myDeckScore / metaDeckScore) * 100));

        const slotUmaMaster = this.repo.getUma(slot.umaInstance?.umaId);
        const slotUmaKey = getUmaCharacterKey(slotUmaMaster);

        const slotBySlot = metaCards.map((metaCard, idx) => {
          const myCard = myCards[idx] || null;
          const metaMaster = this.repo.getSupportCard(metaCard.cardId);
          const myMaster = myCard ? this.repo.getSupportCard(myCard.cardId) : null;
          const mySameMeta = myCards.find((mc) => mc.cardId === metaCard.cardId);
          const metaConflictsWithSlotUma =
            Boolean(slotUmaKey) &&
            Boolean(metaMaster) &&
            getCardCharacterKeys(metaMaster).includes(slotUmaKey);

          let matchStatus = 'different';
          if (myCard && myCard.cardId === metaCard.cardId) {
            matchStatus = myCard.isRental
              ? 'rental_match'
              : myCard.uncapLevel >= 4
                ? 'exact_mlb'
                : 'exact_low_lb';
          } else if (mySameMeta) {
            matchStatus = mySameMeta.uncapLevel >= 4 ? 'in_deck_mlb' : 'in_deck_low_lb';
          } else if (ownedCardMap.has(metaCard.cardId) && !metaConflictsWithSlotUma) {
            matchStatus = 'owned_not_used';
          }

          return {
            slotIndex: idx + 1,
            myCard: myCard ? { ...myCard, master: myMaster } : null,
            metaCard: { ...metaCard, master: metaMaster },
            matchStatus,
          };
        });

        const mySkillSet = new Set((slot.prioritySkills || []).map((s) => s.skillName));
        const matchedMetaSkills = metaTopSkills
          .filter((ms) => mySkillSet.has(ms.skillName))
          .slice(0, 8);
        const missingMetaSkills = metaTopSkills
          .filter((ms) => !mySkillSet.has(ms.skillName))
          .slice(0, 6);

        const matchedMetaCardsCount = myCards.filter((mc) => metaCardIdSet.has(mc.cardId)).length;
        const metaAce = metaDiv.metaUmas[0];

        slot.metaComparison = {
          metaDeckScore,
          myDeckScore,
          deckMetaPercent,
          scoreGap: Math.max(0, metaDeckScore - myDeckScore),
          matchedMetaCardsCount,
          metaDeckRatio: metaDiv.metaDeck.ratioSummary,
          metaTargetStats: metaDiv.metaDeck.targetStats,
          metaAceName: metaAce?.uma?.name || '',
          metaAceSuitability: metaAce?.suitability || 100,
          slotBySlot,
          matchedMetaSkills,
          missingMetaSkills,
        };
      });
    });

    const divisionComparisons = categories.map((cat) => {
      const metaDiv = metaDivisionsMap.get(cat.key);
      const userSlots = divisions[cat.key] || [];
      const myDivScore = userSlots.reduce((s, sl) => s + (sl.estimatedScore || 0), 0);
      const myAvgDeckScore = userSlots.length
        ? Math.round(userSlots.reduce((s, sl) => s + (sl.deckScore || 0), 0) / userSlots.length)
        : 0;
      const metaDeckScore = metaDiv?.metaDeck?.deckScore || 1;
      const metaDivScore = metaDiv?.metaDivScore || 1;

      return {
        key: cat.key,
        label: cat.label,
        surface: cat.surface,
        distance: cat.distance,
        slotsCount: userSlots.length,
        myDivScore,
        metaDivScore,
        divMetaPercent: Math.min(100, Math.round((myDivScore / metaDivScore) * 100)),
        myAvgDeckScore,
        metaDeckScore,
        deckMetaPercent: Math.min(100, Math.round((myAvgDeckScore / metaDeckScore) * 100)),
        myPrimaryDeck: userSlots[0]?.recommendedDeck || [],
        myPrimaryRatio: userSlots[0]?.ratioSummary || '-',
        metaDeck: metaDiv?.metaDeck?.recommendedDeck || [],
        metaRatio: metaDiv?.metaDeck?.ratioSummary || '-',
        metaUmas: metaDiv?.metaUmas || [],
        metaSkills: (metaDiv?.metaSkills || []).slice(0, 8),
        mySlots: userSlots,
      };
    });

    const overallMetaPercent = metaTotalScore > 0
      ? Math.min(100, Math.round((totalUserScore / metaTotalScore) * 100))
      : 0;

    let tierProjection = 'Base Inicial (Foco em Completar 15 Umas & Cartas MLB)';
    if (overallMetaPercent >= 88) {
      tierProjection = 'Class 6 Elite (Competitivo contra o Meta Global)';
    } else if (overallMetaPercent >= 74) {
      tierProjection = 'Class 6 / Class 5 Forte (Faltam ajustes finos de LB/Skills)';
    } else if (overallMetaPercent >= 55) {
      tierProjection = 'Class 5 em Evolução (Priorize Cartas Meta & Empréstimos)';
    }

    return {
      metaTotalScore,
      totalUserScore,
      overallMetaPercent,
      tierProjection,
      divisionComparisons,
      metaCardsComparison,
    };
  }

  buildArenaGuideSlotForUma(
    inventory,
    umaId,
    { divisionKey = null, styleOverride = null, scenarioId = 'scenario_grandmasters' } = {}
  ) {
    const umaInstance = (inventory.ownedUmas || []).find((u) => u.umaId === umaId);
    const master = this.repo.getUma(umaId);
    if (!umaInstance || !master) return null;

    const categories = [
      { key: 'turfShort', label: 'Turf · Sprint (Curta)', surface: 'Turf', distance: 'Sprint' },
      { key: 'turfMile', label: 'Turf · Mile (Milha)', surface: 'Turf', distance: 'Mile' },
      { key: 'turfMedium', label: 'Turf · Medium (Média)', surface: 'Turf', distance: 'Medium' },
      { key: 'turfLong', label: 'Turf · Long (Longa)', surface: 'Turf', distance: 'Long' },
      { key: 'dirt', label: 'Dirt · Mile (Terra)', surface: 'Dirt', distance: 'Mile' },
    ];

    const bestCat =
      categories.find((c) => c.key === divisionKey) ||
      categories
        .map((cat) => ({
          ...cat,
          suitability: this.calculateUmaSuitability(umaInstance, cat.surface, cat.distance),
        }))
        .sort((a, b) => b.suitability - a.suitability)[0];

    const bestStyleEntry = Object.entries(master.styleAptitude || {}).sort(
      (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
    )[0] || ['FrontRunner', 'A'];

    const validStyles = new Set(['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner']);
    const chosenStyle =
      styleOverride && styleOverride !== 'AUTO' && validStyles.has(styleOverride)
        ? styleOverride
        : bestStyleEntry[0];

    const buildBundle = this.generateBestDecks(
      inventory,
      umaId,
      scenarioId,
      bestCat.distance,
      chosenStyle,
      bestCat.surface,
      'team_trials'
    );
    const primaryDeck = buildBundle.primaryDeck;

    const scoreSkillForArena = (sk) => {
      let score = sk.fitScore || 75;
      if (sk.sourceType === 'unique') score += 8;
      if (sk.isGold) score += 10;
      if (sk.hasEvolution && sk.unlocked) score += 5;
      if (sk.role === 'Passiva (Verde)') score -= 18;
      if (sk.role === 'Tática / Debuff') score -= 14;
      return Math.round(score);
    };

    const arenaSkills = [...(primaryDeck.prioritySkills || [])]
      .map((sk) => ({ ...sk, arenaScore: scoreSkillForArena(sk) }))
      .sort((a, b) => b.arenaScore - a.arenaScore);

    const suitabilityScore = this.calculateUmaSuitability(
      umaInstance,
      bestCat.surface,
      bestCat.distance
    );
    const goldCount = arenaSkills.filter((s) => s.isGold).length;
    const deckContrib = Math.round((primaryDeck.deckScore || 0) * 1.4);
    const estimatedScore = Math.round(suitabilityScore * 115 + deckContrib + goldCount * 350);

    const guide = buildTeamTrialsUmaGuide({
      uma: master,
      umaInstance,
      scenario: this.repo.getScenario(scenarioId),
      divisionLabel: bestCat.label,
      surface: bestCat.surface,
      distance: bestCat.distance,
      style: chosenStyle,
      recommendedDeck: primaryDeck.recommendedDeck,
      targetStats: primaryDeck.targetStats,
      prioritySkills: arenaSkills,
      allUmas: this.repo.getAllUmas(),
      ownedUmas: inventory.ownedUmas || [],
      ownedParents: inventory?.ownedParents || [],
      allCards: this.repo.getAllSupportCards(),
    });

    return {
      slotIndex: null,
      isReservePreview: true,
      divisionKey: bestCat.key,
      divisionLabel: bestCat.label,
      surface: bestCat.surface,
      distance: bestCat.distance,
      umaInstance,
      assignedStyle: chosenStyle,
      isStyleOverridden: Boolean(styleOverride && styleOverride !== 'AUTO'),
      surfaceRank: master.surfaceAptitude?.[bestCat.surface] || 'G',
      distanceRank: master.distanceAptitude?.[bestCat.distance] || 'G',
      styleRank: master.styleAptitude?.[chosenStyle] || 'G',
      estimatedScore,
      suitabilityScore,
      recommendedDeck: primaryDeck.recommendedDeck,
      deckScore: primaryDeck.deckScore,
      ratioSummary: primaryDeck.ratioSummary,
      targetStats: primaryDeck.targetStats,
      inheritanceTips: primaryDeck.inheritanceTips,
      prioritySkills: arenaSkills,
      metaComparison: null,
      guide,
    };
  }

  generateUpgradeGuide(inventory, arenaTeam = null, scenarioId = 'scenario_grandmasters') {
    const ownedUmas = inventory?.ownedUmas || [];
    const ownedCards = inventory?.ownedCards || [];
    const allMasterCards = this.repo.getAllSupportCards();
    const scenario = this.repo.getScenario(scenarioId);

    const styleLabels = {
      FrontRunner: 'Front Runner',
      PaceChaser: 'Pace Chaser',
      LateBloomer: 'Late Bloomer',
      EndRunner: 'End Runner',
    };

    const ownedCardMap = new Map(ownedCards.map((c) => [c.cardId, c]));
    const starterByUmaId = new Map();
    (arenaTeam?.allAssignedSlots || []).forEach((slot) => {
      const uid = slot?.umaInstance?.umaId;
      if (uid && !starterByUmaId.has(uid)) {
        starterByUmaId.set(uid, slot);
      }
    });

    // Track card usage in Team Trials lineup
    const cardTeamTrialsUsage = new Map();
    (arenaTeam?.allAssignedSlots || []).forEach((slot) => {
      (slot.recommendedDeck || []).forEach((dc) => {
        if (!dc?.cardId || dc.isRental) return;
        const entry = cardTeamTrialsUsage.get(dc.cardId) || { count: 0, umas: [] };
        entry.count += 1;
        const umaName = this.repo.getUma(slot.umaInstance?.umaId)?.name;
        if (umaName && !entry.umas.includes(umaName)) entry.umas.push(umaName);
        cardTeamTrialsUsage.set(dc.cardId, entry);
      });
    });

    // Track Meta Team Trials card recommendations
    const metaCardInfoMap = new Map();
    (arenaTeam?.metaCardsComparison || []).forEach((mc) => {
      metaCardInfoMap.set(mc.cardId, mc);
    });

    // 1. Analyze Owned Umas & Awakening Skill Priorities
    const accountDistanceCounts = { Sprint: 0, Mile: 0, Medium: 0, Long: 0 };
    const accountStyleCounts = { FrontRunner: 0, PaceChaser: 0, LateBloomer: 0, EndRunner: 0 };

    const umaAwakeningUpgrades = ownedUmas
      .map((u) => {
        const master = this.repo.getUma(u.umaId);
        if (!master) return null;

        const starter = starterByUmaId.get(u.umaId) || null;
        const bestSurface =
          starter?.surface ||
          ((RANK_SCORES[master.surfaceAptitude?.Dirt] || 0) >
          (RANK_SCORES[master.surfaceAptitude?.Turf] || 0)
            ? 'Dirt'
            : 'Turf');

        const bestDistance =
          starter?.distance ||
          Object.entries(master.distanceAptitude || {}).sort(
            (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
          )[0]?.[0] ||
          'Mile';

        const bestStyle =
          starter?.assignedStyle ||
          Object.entries(master.styleAptitude || {}).sort(
            (a, b) => (RANK_SCORES[b[1]] || 0) - (RANK_SCORES[a[1]] || 0)
          )[0]?.[0] ||
          'FrontRunner';

        accountDistanceCounts[bestDistance] = (accountDistanceCounts[bestDistance] || 0) + 1;
        accountStyleCounts[bestStyle] = (accountStyleCounts[bestStyle] || 0) + 1;

        const currentPotential = Math.max(1, Math.min(5, Number(u.potentialLevel) || 1));
        const currentStars = Math.max(
          master.baseRarity || 1,
          Math.min(5, Number(u.starUnlock) || master.baseRarity || 1)
        );
        const goalMode = starter ? 'team_trials' : 'career';

        const umaEvolutions = getEvolvedSkillsForUma(master);
        const analyzedSkills = (master.awakeningSkills || []).map((sk) => {
          const matchedEvos =
            sk.evolvedSkills?.length > 0
              ? sk.evolvedSkills
              : umaEvolutions.filter(
                  (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
                );
          const primaryEvolution = matchedEvos[0] || null;
          const meta = classifySkill(sk.skillName, sk.isGold);
          const fit = evaluateSkillFit(sk.skillName, {
            distance: bestDistance,
            style: bestStyle,
            surface: bestSurface,
            isGoldHint: sk.isGold,
            goalMode,
          });
          const evoFit = primaryEvolution
            ? evaluateSkillFit(primaryEvolution.name, {
                distance: bestDistance,
                style: bestStyle,
                surface: bestSurface,
                isGoldHint: true,
                isEvolvedHint: true,
                goalMode,
              })
            : null;
          const activeFit = evoFit || fit;
          const metaEval = evaluateSkillInMetaContext(
            primaryEvolution ? primaryEvolution.name : sk.skillName,
            {
              distance: bestDistance,
              style: bestStyle,
            }
          );
          const unlocked = currentPotential >= sk.potentialLevel;
          const skillScore = activeFit?.fitScore || metaEval?.metaScore || (sk.isGold ? 70 : 52);
          const tier = getSkillTier(skillScore);
          const matchesBestRace = Boolean(activeFit);

          let focusNote = meta.reason;
          if (!matchesBestRace && metaEval?.distancesLabel) {
            focusNote = `Mais indicada para ${metaEval.distancesLabel} (${metaEval.stylesLabel || 'Geral'}).`;
          } else if (sk.isGold && matchesBestRace) {
            focusNote = `${meta.reason} — Gold chave para ${bestSurface} · ${bestDistance} (${styleLabels[bestStyle] || bestStyle}).`;
          }
          if (primaryEvolution) {
            focusNote = `${focusNote} Evolui para ${primaryEvolution.name} (Aprimorada): ${primaryEvolution.desc}`;
          }

          return {
            ...sk,
            evolvedSkills: matchedEvos,
            primaryEvolution,
            hasEvolution: Boolean(primaryEvolution),
            role: activeFit?.role || meta.role,
            unlocked,
            matchesBestRace,
            skillScore,
            tier,
            focusNote,
          };
        });

        const lockedSkills = analyzedSkills.filter((sk) => !sk.unlocked);
        const unlockedSkills = analyzedSkills.filter((sk) => sk.unlocked);
        const lockedGoldSkills = lockedSkills.filter((sk) => sk.isGold);
        const matchingLockedGold = lockedGoldSkills.filter((sk) => sk.matchesBestRace);
        const priorityLockedSkills = lockedSkills
          .filter((sk) => sk.isGold || (sk.matchesBestRace && sk.skillScore >= 76))
          .sort((a, b) => {
            if (a.matchesBestRace !== b.matchesBestRace) return a.matchesBestRace ? -1 : 1;
            if (a.isGold !== b.isGold) return a.isGold ? -1 : 1;
            return b.skillScore - a.skillScore;
          });

        const bestLockedGold =
          matchingLockedGold.sort((a, b) => b.skillScore - a.skillScore)[0] ||
          lockedGoldSkills.sort((a, b) => b.skillScore - a.skillScore)[0] ||
          null;

        const targetPotentialLevel =
          priorityLockedSkills.length > 0
            ? Math.max(...priorityLockedSkills.map((s) => s.potentialLevel))
            : currentPotential;

        const nextMilestoneLv =
          lockedSkills.length > 0
            ? (priorityLockedSkills[0] || lockedSkills[0]).potentialLevel
            : currentPotential;

        const bestSuitability = this.calculateUmaSuitability(u, bestSurface, bestDistance);
        const starTarget = currentStars < 3 ? 3 : null;

        let priorityScore = 0;
        if (lockedSkills.length > 0) {
          priorityScore += Math.round(bestSuitability * 0.28);
          if (starter) priorityScore += 24;
          matchingLockedGold.forEach((sk) => {
            priorityScore += sk.skillScore >= 90 ? 52 : sk.skillScore >= 80 ? 40 : 28;
            if (sk.hasEvolution) priorityScore += 6;
          });
          if (matchingLockedGold.length === 0 && lockedGoldSkills.length > 0) {
            priorityScore += 18;
          }
          priorityLockedSkills
            .filter((sk) => !sk.isGold)
            .forEach((sk) => {
              priorityScore += Math.round(sk.skillScore * 0.16);
            });
          if (bestLockedGold && bestLockedGold.potentialLevel - currentPotential === 1) {
            priorityScore += 10;
          }
          if (starTarget) priorityScore += 12;
          if (bestSurface === 'Dirt' || bestDistance === 'Long' || bestDistance === 'Sprint') {
            priorityScore += 8;
          }
        } else {
          priorityScore = starTarget ? 35 : 5;
        }

        let priorityTier = 'B';
        let recommendationLabel = 'Upgrade Opcional';
        if (lockedSkills.length === 0 && !starTarget) {
          priorityTier = 'MAX';
          recommendationLabel = 'Despertar Completo (Lv 5)';
        } else if (priorityScore >= 92 || (starter && matchingLockedGold.length > 0)) {
          priorityTier = 'S';
          recommendationLabel = `Foco Máximo · Subir até Lv ${targetPotentialLevel}`;
        } else if (priorityScore >= 64 || lockedGoldSkills.length > 0) {
          priorityTier = 'A';
          recommendationLabel = `Alta Prioridade · Buscar Lv ${targetPotentialLevel}`;
        } else if (starTarget && lockedSkills.length === 0) {
          priorityTier = 'A';
          recommendationLabel = 'Subir para 3★ (Ultimate Evoluída)';
        } else if (lockedSkills.length > 0) {
          recommendationLabel = `Melhorar quando sobrar recursos (Lv ${nextMilestoneLv})`;
        }

        return {
          umaId: u.umaId,
          master,
          umaInstance: u,
          currentPotential,
          currentStars,
          starTarget,
          targetPotentialLevel,
          nextMilestoneLv,
          bestSurface,
          bestDistance,
          bestStyle,
          bestStyleLabel: styleLabels[bestStyle] || bestStyle,
          bestSuitability,
          isTeamTrialsStarter: Boolean(starter),
          teamTrialsDivision: starter?.divisionLabel || null,
          analyzedSkills,
          lockedSkills,
          unlockedSkills,
          priorityLockedSkills,
          bestLockedGold,
          priorityScore,
          priorityTier,
          recommendationLabel,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.priorityScore - a.priorityScore);

    // 2. Analyze Card Type Coverage in User Inventory
    const cardTypes = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'];
    const typeCoverage = {};
    cardTypes.forEach((t) => {
      typeCoverage[t] = { count: 0, mlbCount: 0, ssrCount: 0, bestPower: 0 };
    });

    ownedCards.forEach((c) => {
      const m = this.repo.getSupportCard(c.cardId);
      if (!m) return;
      const pow = this.calculateCardPowerScore(c, 'Medium');
      const bucket = typeCoverage[m.cardType] || (typeCoverage[m.cardType] = { count: 0, mlbCount: 0, ssrCount: 0, bestPower: 0 });
      bucket.count += 1;
      if (c.uncapLevel >= 4) bucket.mlbCount += 1;
      if (m.rarity === 'SSR') bucket.ssrCount += 1;
      if (pow > bucket.bestPower) bucket.bestPower = pow;
    });

    // 3. Analyze Owned Cards to Level Up / Uncap
    const ownedCardUpgrades = ownedCards
      .map((c) => {
        const master = this.repo.getSupportCard(c.cardId);
        if (!master) return null;

        const rarity = master.rarity || 'SR';
        const baseLv = rarity === 'SSR' ? 30 : rarity === 'SR' ? 25 : 20;
        const lb = Math.max(0, Math.min(4, Number(c.uncapLevel) || 0));
        const lbCap = baseLv + lb * 5;
        const maxLevel = baseLv + 20;
        const currentLevel = Math.max(1, Math.min(lbCap, Number(c.cardLevel) || lbCap));
        const needsLeveling = currentLevel < lbCap;

        const currentPower = this.calculateCardPowerScore(c, 'Medium');
        const powerAtLbCap = this.calculateCardPowerScore(
          { ...c, cardLevel: lbCap },
          'Medium'
        );
        const levelGain = Math.max(0, powerAtLbCap - currentPower);

        const nextTargetLb = lb < 3 ? 3 : lb < 4 ? 4 : 4;
        const immediateNextLb = Math.min(4, lb + 1);
        const powerAtImmediateLb = this.calculateCardPowerScore(
          { cardId: c.cardId, uncapLevel: immediateNextLb, cardLevel: baseLv + immediateNextLb * 5 },
          'Medium'
        );
        const powerAtTargetLb = this.calculateCardPowerScore(
          { cardId: c.cardId, uncapLevel: nextTargetLb, cardLevel: baseLv + nextTargetLb * 5 },
          'Medium'
        );
        const powerAtMlb = this.calculateCardPowerScore(
          { cardId: c.cardId, uncapLevel: 4, cardLevel: maxLevel },
          'Medium'
        );

        const curFx = master.effectsByLB?.[String(lb)] || master.effectsByLB?.['0'] || {};
        const nextFx =
          master.effectsByLB?.[String(nextTargetLb)] || master.effectsByLB?.[String(lb)] || {};
        const statJumps = [];
        const diffSpec = (nextFx.specialtyRate || 0) - (curFx.specialtyRate || 0);
        const diffFriend = (nextFx.friendshipBonus || 0) - (curFx.friendshipBonus || 0);
        const diffTrain = (nextFx.trainingBonus || 0) - (curFx.trainingBonus || 0);
        const diffGauge = (nextFx.initialStatGauge || 0) - (curFx.initialStatGauge || 0);
        if (diffSpec > 0) statJumps.push(`+${diffSpec} Specialty`);
        if (diffFriend > 0) statJumps.push(`+${diffFriend}% Friendship`);
        if (diffTrain > 0) statJumps.push(`+${diffTrain}% Training`);
        if (diffGauge > 0) statJumps.push(`+${diffGauge} Gauge Inicial`);

        const skillAnalysis = analyzeCardBestSkills(master, { distance: 'ALL', style: 'ALL' });
        const eventEval = this.evaluateCardEventsAndEnergy(master, lb, {
          distance: 'ALL',
          style: 'ALL',
        });
        const baseGoldTradeoff = eventEval.goldTradeoff;
        const ownedPowerOverridesRng =
          baseGoldTradeoff.isRng &&
          !baseGoldTradeoff.worthDespiteRng &&
          rarity === 'SSR' &&
          baseGoldTradeoff.bestGoldMetaScore >= 84 &&
          powerAtMlb >= 175;
        const goldTradeoff = ownedPowerOverridesRng
          ? {
              ...baseGoldTradeoff,
              worthDespiteRng: true,
              verdictLabel: `RNG · Poder + Gold ${baseGoldTradeoff.bestGoldTier} Compensam`,
              verdictNote: `${baseGoldTradeoff.bestGoldSkillName} (Tier ${baseGoldTradeoff.bestGoldTier}) vem por RNG, mas combinada aos atributos da carta (MLB ${powerAtMlb} pts) ainda vale o investimento.`,
            }
          : baseGoldTradeoff;

        const usage = cardTeamTrialsUsage.get(c.cardId) || { count: 0, umas: [] };
        const metaInfo = metaCardInfoMap.get(c.cardId);
        const isScenarioLink = scenario?.linkCardId === c.cardId;
        const isMaxed = lb >= 4 && !needsLeveling;

        let actionType = 'maxed';
        let actionLabel = 'Pronta (MLB Lv Max)';
        if (needsLeveling && lb < 4) {
          actionType = 'level_and_lb';
          actionLabel = `Upar Lv ${currentLevel} → ${lbCap} e focar ${nextTargetLb === 4 ? 'MLB' : `${nextTargetLb}LB`}`;
        } else if (needsLeveling) {
          actionType = 'level_up';
          actionLabel = `Subir Nível (${currentLevel} → ${lbCap})`;
        } else if (lb < 4) {
          actionType = 'uncap_focus';
          actionLabel = `Buscar Uncap (${lb}LB → ${nextTargetLb === 4 ? 'MLB' : `${nextTargetLb}LB`})`;
        }

        const uncapDelta = Math.max(0, powerAtTargetLb - powerAtLbCap);
        let priorityScore = 0;
        if (!isMaxed) {
          priorityScore += Math.round(powerAtMlb * 0.25);
          priorityScore += Math.round((skillAnalysis?.avgSkillScore || 0) * 0.45);
          priorityScore += Math.min(3, usage.count) * 18;
          if (metaInfo) priorityScore += 22;
          if (isScenarioLink) priorityScore += 18;
          if (needsLeveling) priorityScore += Math.max(14, Math.round(levelGain * 0.85));
          if (lb < 4) priorityScore += Math.round(uncapDelta * 0.42);
          if (goldTradeoff.hasGold) {
            if (!goldTradeoff.isRng) {
              priorityScore += goldTradeoff.bestGoldMetaScore >= 90 ? 8 : 4;
            } else if (goldTradeoff.worthDespiteRng) {
              priorityScore += goldTradeoff.bestGoldMetaScore >= 96 ? 5 : 2;
            } else if (goldTradeoff.bestGoldMetaScore < 84) {
              priorityScore -= 4;
            }
          }
          if (rarity === 'SSR') priorityScore += 12;
          else if (rarity === 'SR') priorityScore += 6;
          else priorityScore -= 25;
        } else {
          priorityScore = 5;
        }

        let priorityTier = 'B';
        if (isMaxed) priorityTier = 'MAX';
        else if (priorityScore >= 135) priorityTier = 'S';
        else if (priorityScore >= 95) priorityTier = 'A';

        const reasons = [];
        if (usage.count > 0) {
          reasons.push(
            `Titular em ${usage.count} build(s) do seu Team Trials (${usage.umas.slice(0, 2).join(', ')}${usage.umas.length > 2 ? '...' : ''}).`
          );
        }
        if (needsLeveling) {
          reasons.push(
            `Está abaixo do limite atual: subir para Lv ${lbCap} adiciona +${levelGain} pts de poder sem precisar de cópias.`
          );
        }
        if (lb < 4 && statJumps.length > 0) {
          reasons.push(
            `No ${nextTargetLb === 4 ? 'MLB' : `${nextTargetLb}LB`} ganha ${statJumps.join(', ')}.`
          );
        }
        if (goldTradeoff.worthDespiteRng && goldTradeoff.bestGoldSkillName) {
          reasons.push(
            `Gold Skill ${goldTradeoff.bestGoldSkillName} (Tier ${goldTradeoff.bestGoldTier}) depende de RNG, mas o teto e status ainda compensam priorizar.`
          );
        } else if (skillAnalysis?.bestSkill) {
          reasons.push(
            `Melhor skill: ${skillAnalysis.bestSkill.skillName} (Tier ${skillAnalysis.bestSkill.tier}).`
          );
        }

        return {
          cardId: c.cardId,
          master,
          cardInstance: c,
          rarity,
          lb,
          lbCap,
          maxLevel,
          currentLevel,
          needsLeveling,
          isMaxed,
          currentPower,
          powerAtLbCap,
          levelGain,
          nextTargetLb,
          immediateNextLb,
          powerAtImmediateLb,
          powerAtTargetLb,
          powerAtMlb,
          statJumps,
          bestSkill: skillAnalysis?.bestSkill || null,
          bestGoldSkill: skillAnalysis?.bestGoldSkill || null,
          goldTradeoff,
          avgSkillScore: skillAnalysis?.avgSkillScore || 0,
          teamTrialsUsageCount: usage.count,
          teamTrialsUmas: usage.umas,
          isMetaCard: Boolean(metaInfo),
          isScenarioLink,
          actionType,
          actionLabel,
          reasons,
          priorityScore,
          priorityTier,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.priorityScore - a.priorityScore);

    // 4. Recommend Unowned Cards to Pull / Target
    const dominantDistances = Object.entries(accountDistanceCounts)
      .filter(([, cnt]) => cnt > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([d]) => d);
    const dominantStyles = Object.entries(accountStyleCounts)
      .filter(([, cnt]) => cnt > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([s]) => s);

    const primaryDist = dominantDistances[0] || 'Mile';
    const primaryStyle = dominantStyles[0] || 'FrontRunner';

    const targetCardsToAcquire = allMasterCards
      .filter((c) => !ownedCardMap.has(c.id) && (c.rarity === 'SSR' || c.rarity === 'SR'))
      .map((card) => {
        const powerAt0LB = this.calculateCardPowerScore({ cardId: card.id, uncapLevel: 0 }, primaryDist);
        const powerAt3LB = this.calculateCardPowerScore({ cardId: card.id, uncapLevel: 3 }, primaryDist);
        const powerAtMLB = this.calculateCardPowerScore({ cardId: card.id, uncapLevel: 4 }, primaryDist);

        const skillAnalysisAll = analyzeCardBestSkills(card, { distance: 'ALL', style: 'ALL' });
        const skillAnalysisAccount = analyzeCardBestSkills(card, {
          distance: ownedUmas.length > 0 ? primaryDist : 'ALL',
          style: ownedUmas.length > 0 ? primaryStyle : 'ALL',
        });
        const eventEval = this.evaluateCardEventsAndEnergy(card, 4, {
          distance: 'ALL',
          style: 'ALL',
        });
        const baseGoldTradeoff = eventEval.goldTradeoff;
        const targetPowerOverridesRng =
          baseGoldTradeoff.isRng &&
          !baseGoldTradeoff.worthDespiteRng &&
          card.rarity === 'SSR' &&
          baseGoldTradeoff.bestGoldMetaScore >= 84 &&
          powerAtMLB >= 175;
        const goldTradeoff = targetPowerOverridesRng
          ? {
              ...baseGoldTradeoff,
              worthDespiteRng: true,
              verdictLabel: `RNG · Poder + Gold ${baseGoldTradeoff.bestGoldTier} Compensam`,
              verdictNote: `${baseGoldTradeoff.bestGoldSkillName} (Tier ${baseGoldTradeoff.bestGoldTier}) depende de RNG, mas seu teto + poder de treino (MLB ${powerAtMLB} pts) ainda fazem valer a pena buscar.`,
            }
          : baseGoldTradeoff;

        const cov = typeCoverage[card.cardType] || { count: 0, mlbCount: 0, ssrCount: 0, bestPower: 0 };
        const metaInfo = metaCardInfoMap.get(card.id);
        const metaDivisionsCount = metaInfo?.divisions?.length || 0;
        const isScenarioLink = scenario?.linkCardId === card.id;

        let gapBonus = 0;
        if (cov.count === 0) gapBonus += 42;
        else if (cov.count === 1) gapBonus += 24;
        else if (powerAt3LB > cov.bestPower + 40) gapBonus += 20;
        else if (powerAtMLB > cov.bestPower + 30) gapBonus += 12;

        // Specific check if account runs Medium/Long and card is strong Stamina
        const needsStamina =
          (accountDistanceCounts.Medium || 0) + (accountDistanceCounts.Long || 0) > 0 &&
          card.cardType === 'Stamina' &&
          cov.bestPower < powerAt3LB;
        if (needsStamina) gapBonus += 20;

        let goldAcquireBonus = 0;
        if (goldTradeoff.hasGold) {
          if (!goldTradeoff.isRng) {
            goldAcquireBonus =
              goldTradeoff.bestGoldMetaScore >= 96
                ? 12
                : goldTradeoff.bestGoldMetaScore >= 88
                  ? 8
                  : 4;
          } else if (goldTradeoff.worthDespiteRng) {
            goldAcquireBonus = goldTradeoff.bestGoldMetaScore >= 96 ? 6 : 3;
          } else if (goldTradeoff.bestGoldMetaScore < 84) {
            goldAcquireBonus = -5;
          }
        }

        let acquireScore =
          Math.round(powerAtMLB * 0.26) +
          Math.round(powerAt0LB * 0.14) +
          Math.round((skillAnalysisAll?.avgSkillScore || 0) * 0.4) +
          Math.round((skillAnalysisAccount?.avgSkillScore || 0) * 0.25) +
          gapBonus +
          goldAcquireBonus +
          metaDivisionsCount * 12 +
          (isScenarioLink ? 24 : 0) +
          (card.rarity === 'SSR' ? 14 : 6);

        let recommendedLbTarget = '3LB (Ótimo Custo-Benefício)';
        if (powerAt0LB >= powerAtMLB * 0.78 && card.rarity === 'SSR') {
          recommendedLbTarget = 'Útil já em 0LB/1LB · Forte 3LB';
        } else if (card.rarity === 'SR') {
          recommendedLbTarget = 'Focar MLB (SR acessível em banners)';
        } else if (powerAtMLB - powerAt3LB >= 45) {
          recommendedLbTarget = '3LB Mínimo · Ideal MLB';
        }

        const reasons = [];
        if (cov.count === 0) {
          reasons.push(`Você ainda não tem nenhuma carta de ${card.cardType} no inventário.`);
        } else if (powerAt3LB > cov.bestPower + 35) {
          reasons.push(
            `Supera sua melhor carta atual de ${card.cardType} já a partir do 3LB.`
          );
        }
        if (metaDivisionsCount > 0) {
          reasons.push(
            `Peça do Meta em ${metaDivisionsCount} divisão(ões) do Team Trials (${metaInfo.divisions.slice(0, 2).join(', ')}).`
          );
        }
        if (isScenarioLink) {
          reasons.push(`Carta Link recomendada do cenário ${scenario.name}.`);
        }
        if (needsStamina) {
          reasons.push(
            'Reforça Stamina para suas cavalinhas de Medium/Long no inventário.'
          );
        }
        if (goldTradeoff.hasGold) {
          if (goldTradeoff.worthDespiteRng) {
            reasons.push(
              `Gold Skill ${goldTradeoff.bestGoldSkillName} (Tier ${goldTradeoff.bestGoldTier}) vem por RNG, mas o teto da skill e os atributos colocam a carta na balança.`
            );
          } else if (goldTradeoff.isRng) {
            reasons.push(
              `Gold Skill ${goldTradeoff.bestGoldSkillName} (${goldTradeoff.bestGoldTier || 'B'}) depende de RNG nos eventos.`
            );
          } else {
            reasons.push(
              `Entrega Gold Skill ${goldTradeoff.bestGoldSkillName} (Tier ${goldTradeoff.bestGoldTier}) garantida nos eventos.`
            );
          }
        } else if (skillAnalysisAll?.bestSkill) {
          reasons.push(
            `Entrega ${skillAnalysisAll.bestSkill.skillName} (Tier ${skillAnalysisAll.bestSkill.tier}).`
          );
        }

        let priorityTier = 'B';
        if (acquireScore >= 175) priorityTier = 'S+';
        else if (acquireScore >= 150) priorityTier = 'S';
        else if (acquireScore >= 125) priorityTier = 'A';

        return {
          cardId: card.id,
          master: card,
          rarity: card.rarity,
          cardType: card.cardType,
          powerAt0LB,
          powerAt3LB,
          powerAtMLB,
          bestSkill: skillAnalysisAll?.bestSkill || null,
          bestGoldSkill: skillAnalysisAll?.bestGoldSkill || null,
          goldTradeoff,
          avgSkillScore: skillAnalysisAll?.avgSkillScore || 0,
          metaDivisionsCount,
          isScenarioLink,
          gapBonus,
          recommendedLbTarget,
          reasons,
          acquireScore,
          priorityTier,
        };
      })
      .sort((a, b) => b.acquireScore - a.acquireScore);

    const weakTypes = cardTypes
      .filter((t) => ['Speed', 'Stamina', 'Power', 'Wisdom'].includes(t))
      .map((t) => ({ type: t, ...typeCoverage[t] }))
      .sort((a, b) => a.bestPower - b.bestPower);

    return {
      summary: {
        ownedUmasCount: ownedUmas.length,
        ownedCardsCount: ownedCards.length,
        pendingUmaUpgradesCount: umaAwakeningUpgrades.filter(
          (u) => u.lockedSkills.length > 0 || u.starTarget
        ).length,
        pendingCardLevelCount: ownedCardUpgrades.filter((c) => c.needsLeveling).length,
        pendingCardUncapCount: ownedCardUpgrades.filter((c) => c.lb < 4).length,
        weakestType: weakTypes[0] || null,
        dominantDistance: primaryDist,
        dominantStyle: styleLabels[primaryStyle] || primaryStyle,
      },
      typeCoverage,
      umaAwakeningUpgrades,
      ownedCardUpgrades,
      targetCardsToAcquire,
    };
  }
}