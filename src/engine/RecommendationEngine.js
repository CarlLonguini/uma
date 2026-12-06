import metaWeights from '../data/meta_weights.json';

const RANK_SCORES = { S: 100, A: 90, B: 70, C: 50, D: 30, E: 20, F: 15, G: 10 };

export class RecommendationEngine {
  constructor(repo) {
    this.repo = repo;
  }

  calculateCardPowerScore(cardInstance, distance) {
    const cardData = this.repo.getSupportCard(cardInstance.cardId);
    if (!cardData) return 0;

    const lbEffect =
      cardData.effectsByLB?.[String(cardInstance.uncapLevel)] ||
      cardData.effectsByLB?.[cardInstance.uncapLevel] ||
      cardData.effectsByLB?.['0'] ||
      cardData.effectsByLB?.[0] ||
      {};
    const multipliers = metaWeights.cardWeightMultipliers;
    const distanceStatWeights =
      metaWeights.statPriorityByDistance[distance] || metaWeights.statPriorityByDistance['Mile'];

    let score = 0;
    score += (lbEffect.friendshipBonus || 0) * multipliers.friendshipBonus;
    score += (lbEffect.specialtyRate || 0) * multipliers.specialtyRate;
    score += (lbEffect.trainingBonus || 0) * multipliers.trainingBonus;
    score += (lbEffect.initialStatGauge || 0) * multipliers.initialStatGauge;
    score += (lbEffect.hintLevelBonus || 0) * multipliers.hintLevelBonus;

    if (lbEffect.statBonus) {
      Object.entries(lbEffect.statBonus).forEach(([stat, bonus]) => {
        const weight = distanceStatWeights[stat] || 0.5;
        score += bonus * weight * 15;
      });
    }

    if (cardData.rarity === 'SSR') score *= 1.15;
    else if (cardData.rarity === 'SR') score *= 1.0;
    else score *= 0.85;

    return Math.round(score);
  }

  generateBestDeck(inventory, umaId, scenarioId, distance, style) {
    const scenario = this.repo.getScenario(scenarioId);
    const uma = this.repo.getUma(umaId);
    if (!scenario || !uma) throw new Error('Cenário ou Uma não encontrados.');

    const isEndurance = distance === 'Medium' || distance === 'Long';
    const ratioEntry =
      (isEndurance && scenario.recommendedDeckRatios[1]) || scenario.recommendedDeckRatios[0];
    const targetRatio = ratioEntry.ratios;

    const scoredUserCards = inventory.ownedCards
      .map((c) => ({
        instance: c,
        master: this.repo.getSupportCard(c.cardId),
        score: this.calculateCardPowerScore(c, distance),
      }))
      .filter((item) => item.master !== undefined);

    const selectedDeck = [];
    const usedCardIds = new Set();

    Object.entries(targetRatio).forEach(([cardType, targetCount]) => {
      let countNeeded = targetCount;
      if (cardType === 'Friend' && countNeeded > 0) countNeeded = 1;

      const bestAvailable = scoredUserCards
        .filter((c) => c.master.cardType === cardType && !usedCardIds.has(c.instance.cardId))
        .sort((a, b) => b.score - a.score);

      for (let i = 0; i < countNeeded && i < bestAvailable.length; i += 1) {
        if (selectedDeck.length < 5) {
          selectedDeck.push({
            cardId: bestAvailable[i].instance.cardId,
            uncapLevel: bestAvailable[i].instance.uncapLevel,
            isRental: false,
            reason: `Alta performance de ${cardType} no LB${bestAvailable[i].instance.uncapLevel} (Score: ${bestAvailable[i].score})`,
          });
          usedCardIds.add(bestAvailable[i].instance.cardId);
        }
      }
    });

    if (selectedDeck.length < 5) {
      const remainingBest = scoredUserCards
        .filter((c) => !usedCardIds.has(c.instance.cardId))
        .sort((a, b) => b.score - a.score);

      while (selectedDeck.length < 5 && remainingBest.length > 0) {
        const topCard = remainingBest.shift();
        selectedDeck.push({
          cardId: topCard.instance.cardId,
          uncapLevel: topCard.instance.uncapLevel,
          isRental: false,
          reason: `Opção disponível para preenchimento de deck (Score: ${topCard.score})`,
        });
        usedCardIds.add(topCard.instance.cardId);
      }
    }

    let rentalCardId = inventory.rentalCardOverride?.cardId;
    if (!rentalCardId) {
      const allCards = this.repo.getAllSupportCards();
      const rentalCandidates = allCards
        .filter((c) => c.rarity === 'SSR' && !usedCardIds.has(c.id))
        .map((c) => ({
          card: c,
          score: this.calculateCardPowerScore({ cardId: c.id, uncapLevel: 4 }, distance),
        }))
        .sort((a, b) => b.score - a.score);

      const bestSpeedRental = rentalCandidates.find((item) => item.card.cardType === 'Speed');
      rentalCardId = bestSpeedRental?.card.id || rentalCandidates[0]?.card.id || 'card_30028';
    }

    selectedDeck.push({
      cardId: rentalCardId,
      uncapLevel: 4,
      isRental: true,
      reason: 'Carta de Empréstimo recomendada (MLB / 4LB)',
    });

    const targetStats = {
      Speed: distance === 'Sprint' || distance === 'Mile' ? 1500 : 1400,
      Stamina: distance === 'Long' ? 1000 : distance === 'Medium' ? 800 : 600,
      Power: 1200,
      Guts: 1000,
      Wisdom: 1100,
    };

    return {
      targetUmaId: umaId,
      scenarioId,
      targetDistance: distance,
      targetStyle: style,
      recommendedDeck: selectedDeck,
      targetStats,
      prioritySkills: [
        { skillId: 'skill_corner_master', priorityRank: 'S', sourceCardId: rentalCardId },
        { skillId: uma.uniqueSkillId, priorityRank: 'S' },
      ],
    };
  }

  calculateUmaSuitability(umaInstance, surface, distance) {
    const master = this.repo.getUma(umaInstance.umaId);
    if (!master) return 0;

    const rankToScore = (rank) => RANK_SCORES[rank] || 10;

    const surfaceScore = rankToScore(master.surfaceAptitude[surface]);
    const distanceScore = rankToScore(master.distanceAptitude[distance]);

    let baseSuitability = distanceScore * 0.6 + surfaceScore * 0.4;
    baseSuitability += (umaInstance.starUnlock - 1) * 3;
    baseSuitability += (umaInstance.potentialLevel - 1) * 2;

    return Math.min(Math.round(baseSuitability), 100);
  }

  optimizeTeamTrials(inventory) {
    const availableUmas = [...inventory.ownedUmas];

    const divisions = {
      turfShort: [],
      turfMile: [],
      turfMedium: [],
      turfLong: [],
      dirt: [],
    };

    const categories = [
      { key: 'dirt', surface: 'Dirt', distance: 'Mile' },
      { key: 'turfShort', surface: 'Turf', distance: 'Sprint' },
      { key: 'turfMile', surface: 'Turf', distance: 'Mile' },
      { key: 'turfMedium', surface: 'Turf', distance: 'Medium' },
      { key: 'turfLong', surface: 'Turf', distance: 'Long' },
    ];

    const assignedUmaIds = new Set();
    let totalScore = 0;

    categories.forEach((cat) => {
      const candidates = availableUmas
        .filter((u) => !assignedUmaIds.has(u.umaId))
        .map((u) => ({
          umaInstance: u,
          suitability: this.calculateUmaSuitability(u, cat.surface, cat.distance),
        }))
        .sort((a, b) => b.suitability - a.suitability);

      for (let i = 0; i < 3 && i < candidates.length; i += 1) {
        const best = candidates[i];
        const master = this.repo.getUma(best.umaInstance.umaId);
        if (!master) continue;

        const preferredStyle = Object.keys(master.styleAptitude).reduce((bestKey, key) => {
          const bestRank = RANK_SCORES[master.styleAptitude[bestKey]] || 0;
          const curRank = RANK_SCORES[master.styleAptitude[key]] || 0;
          return curRank > bestRank ? key : bestKey;
        }, 'FrontRunner');

        const slotAssignment = {
          slotIndex: i + 1,
          umaInstance: best.umaInstance,
          assignedStyle: preferredStyle,
          estimatedScore: best.suitability * 120,
          suitabilityScore: best.suitability,
        };

        divisions[cat.key].push(slotAssignment);
        assignedUmaIds.add(best.umaInstance.umaId);
        totalScore += slotAssignment.estimatedScore;
      }
    });

    return {
      totalTeamScore: Math.round(totalScore),
      divisions,
      recommendations: [
        'Priorize aumentar o Awakening Level das cavalinhas do setor Dirt para liberar Skills de terreno.',
        'Seu time de Turf Mile possui alto potencial de pontos com Front Runners.',
      ],
    };
  }
}