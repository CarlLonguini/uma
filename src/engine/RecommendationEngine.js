import metaWeights from '../data/meta_weights.json';
import { recommendSkillsForBuild, scoreCardSkillSynergy } from './SkillRecommender';

const RANK_SCORES = { S: 100, A: 90, B: 70, C: 50, D: 30, E: 20, F: 15, G: 10 };

export class RecommendationEngine {
  constructor(repo) {
    this.repo = repo;
  }

  calculateCardPowerScore(cardInstance, distance, uma = null) {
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

    // Card type alignment with distance & Uma stat gains
    const typeWeight = distanceStatWeights[cardData.cardType] || 0.65;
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
      const lb = Math.max(0, Math.min(4, Number(cardInstance.uncapLevel) || 0));
      const lbCap = base + lb * 5;
      const clampedLv = Math.max(1, Math.min(lbCap, Number(cardInstance.cardLevel) || lbCap));
      const levelRatio = lbCap > 1 ? (clampedLv - 1) / (lbCap - 1) : 1;
      const levelFactor = 0.45 + 0.55 * levelRatio;
      score *= levelFactor;
    }

    return Math.round(score);
  }

  scoreCardForBuild(cardInstance, master, { distance, style, surface, uma, goalMode = 'career' }) {
    const trainingScore = this.calculateCardPowerScore(cardInstance, distance, uma);
    const { synergyScore, matchedHints } = scoreCardSkillSynergy(
      master,
      distance,
      style,
      surface,
      goalMode
    );
    return {
      instance: cardInstance,
      master,
      trainingScore,
      synergyScore,
      matchedHints,
      score: Math.round(trainingScore + synergyScore * 0.9),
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
  }) {
    const sortCards = (a, b) => {
      if (prioritizeSkills) {
        const aVal = a.synergyScore * 1.7 + a.trainingScore;
        const bVal = b.synergyScore * 1.7 + b.trainingScore;
        return bVal - aVal;
      }
      return b.score - a.score;
    };

    const selectedDeck = [];
    const usedCardIds = new Set();
    const usedCharKeys = new Set();
    const getCardCharKey = (m) =>
      String(m?.name || '')
        .replace(/\s*\((SSR|SR|R)\)$/i, '')
        .trim()
        .toLowerCase();

    Object.entries(ratio).forEach(([cardType, targetCount]) => {
      let countNeeded = targetCount;
      if ((cardType === 'Friend' || cardType === 'Group') && countNeeded > 0) countNeeded = 1;

      const bestAvailable = scoredUserCards
        .filter(
          (c) =>
            c.master.cardType === cardType &&
            !usedCardIds.has(c.instance.cardId) &&
            !usedCharKeys.has(getCardCharKey(c.master))
        )
        .sort((a, b) => {
          if (scenario.linkCardId) {
            const aLink = a.instance.cardId === scenario.linkCardId ? 1 : 0;
            const bLink = b.instance.cardId === scenario.linkCardId ? 1 : 0;
            if (aLink !== bLink) return bLink - aLink;
          }
          return sortCards(a, b);
        });

      for (let i = 0; i < countNeeded && i < bestAvailable.length; i += 1) {
        if (selectedDeck.length < 5) {
          const picked = bestAvailable[i];
          if (usedCharKeys.has(getCardCharKey(picked.master))) continue;
          const hintPreview = picked.matchedHints.slice(0, 2).map((h) => h.skillName);
          selectedDeck.push({
            cardId: picked.instance.cardId,
            uncapLevel: picked.instance.uncapLevel,
            cardLevel: picked.instance.cardLevel,
            isRental: false,
            master: picked.master,
            trainingScore: picked.trainingScore,
            synergyScore: picked.synergyScore,
            matchedHints: picked.matchedHints.map((h) => h.skillName),
            reason:
              hintPreview.length > 0
                ? `${cardType} (${picked.instance.uncapLevel === 4 ? 'MLB' : `${picked.instance.uncapLevel}LB`}) • Hints: ${hintPreview.join(', ')}`
                : `Alta performance de ${cardType} no ${picked.instance.uncapLevel === 4 ? 'MLB' : `${picked.instance.uncapLevel}LB`} (Score: ${picked.score})`,
          });
          usedCardIds.add(picked.instance.cardId);
          usedCharKeys.add(getCardCharKey(picked.master));
        }
      }
    });

    if (selectedDeck.length < 5) {
      const remainingBest = scoredUserCards
        .filter(
          (c) => !usedCardIds.has(c.instance.cardId) && !usedCharKeys.has(getCardCharKey(c.master))
        )
        .sort(sortCards);

      while (selectedDeck.length < 5 && remainingBest.length > 0) {
        const topCard = remainingBest.shift();
        if (usedCharKeys.has(getCardCharKey(topCard.master))) continue;
        const hintPreview = topCard.matchedHints.slice(0, 2).map((h) => h.skillName);
        selectedDeck.push({
          cardId: topCard.instance.cardId,
          uncapLevel: topCard.instance.uncapLevel,
          cardLevel: topCard.instance.cardLevel,
          isRental: false,
          master: topCard.master,
          trainingScore: topCard.trainingScore,
          synergyScore: topCard.synergyScore,
          matchedHints: topCard.matchedHints.map((h) => h.skillName),
          reason:
            hintPreview.length > 0
              ? `Preenchimento de deck (${topCard.master.cardType}) • Hints: ${hintPreview.join(', ')}`
              : `Melhor opção disponível do inventário (Score: ${topCard.score})`,
        });
        usedCardIds.add(topCard.instance.cardId);
        usedCharKeys.add(getCardCharKey(topCard.master));
      }
    }

    // Choose optimal Rental card (Slot 6)
    let rentalCardId = inventory.rentalCardOverride?.cardId;
    const wantsLinkCard =
      rentalMode === 'link' ||
      (rentalMode === 'auto' && ((ratio.Group || 0) > 0 || (ratio.Friend || 0) > 0));

    if (
      !rentalCardId &&
      wantsLinkCard &&
      scenario.linkCardId &&
      !usedCardIds.has(scenario.linkCardId)
    ) {
      const linkCard = this.repo.getSupportCard(scenario.linkCardId);
      if (linkCard && !usedCharKeys.has(getCardCharKey(linkCard))) {
        rentalCardId = linkCard.id;
      }
    }

    if (!rentalCardId) {
      const allCards = this.repo.getAllSupportCards();
      const needsStamina = distance === 'Medium' || distance === 'Long';
      const hasStaminaInDeck = selectedDeck.some((d) => d.master?.cardType === 'Stamina');

      const rentalCandidates = allCards
        .filter(
          (c) =>
            c.rarity === 'SSR' &&
            !usedCardIds.has(c.id) &&
            !usedCharKeys.has(getCardCharKey(c))
        )
        .map((c) =>
          this.scoreCardForBuild(
            { cardId: c.id, uncapLevel: 4 },
            c,
            { distance, style, surface, uma, goalMode }
          )
        )
        .sort((a, b) => {
          if (rentalMode === 'skill_ssr') {
            return b.synergyScore * 1.6 + b.trainingScore - (a.synergyScore * 1.6 + a.trainingScore);
          }
          return b.score - a.score;
        });

      let chosen = null;
      if (needsStamina && !hasStaminaInDeck && rentalMode === 'skill_ssr') {
        chosen = rentalCandidates.find((item) => item.master.cardType === 'Stamina');
      }
      if (!chosen && rentalMode === 'skill_ssr') {
        chosen =
          rentalCandidates.find(
            (item) => item.master.cardType === 'Speed' || item.master.cardType === 'Wisdom'
          ) || rentalCandidates[0];
      }
      if (!chosen) {
        chosen =
          rentalCandidates.find((item) => item.master.cardType === 'Speed') || rentalCandidates[0];
      }
      rentalCardId = chosen?.master?.id || 'card_30028';
    }

    const rentalMaster = this.repo.getSupportCard(rentalCardId);
    const rentalScored = rentalMaster
      ? this.scoreCardForBuild(
          { cardId: rentalCardId, uncapLevel: 4 },
          rentalMaster,
          { distance, style, surface, uma, goalMode }
        )
      : null;

    const rentalHints = rentalScored?.matchedHints?.slice(0, 2).map((h) => h.skillName) || [];
    selectedDeck.push({
      cardId: rentalCardId,
      uncapLevel: 4,
      isRental: true,
      master: rentalMaster,
      trainingScore: rentalScored?.trainingScore || 0,
      synergyScore: rentalScored?.synergyScore || 0,
      matchedHints: rentalScored?.matchedHints?.map((h) => h.skillName) || [],
      reason:
        rentalCardId === scenario.linkCardId
          ? `Carta Link essencial de ${scenario.name} (MLB / 4LB)`
          : rentalHints.length > 0
            ? `Empréstimo MLB recomendado • Hints: ${rentalHints.join(', ')}`
            : 'Carta de Empréstimo recomendada (MLB / 4LB)',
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

    const ratioSummary = Object.entries(ratio)
      .filter(([, count]) => count > 0)
      .map(([type, count]) => `${count} ${type === 'Wisdom' ? 'Wit' : type}`)
      .join(' + ');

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

    const scoredUserCards = (inventory.ownedCards || [])
      .map((c) => {
        const master = this.repo.getSupportCard(c.cardId);
        if (!master) return null;
        return this.scoreCardForBuild(c, master, { distance, style, surface, uma, goalMode });
      })
      .filter(Boolean);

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
        uniqueDecks.push(deck);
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

  optimizeTeamTrials(inventory, scenarioId = 'scenario_grandmasters') {
    const availableUmas = [...(inventory.ownedUmas || [])];
    const ownedCards = [...(inventory.ownedCards || [])];

    const divisions = {
      turfShort: [],
      turfMile: [],
      turfMedium: [],
      turfLong: [],
      dirt: [],
    };

    const categories = [
      { key: 'dirt', label: 'Dirt (Terra)', surface: 'Dirt', distance: 'Mile' },
      { key: 'turfShort', label: 'Turf - Short (Sprint)', surface: 'Turf', distance: 'Sprint' },
      { key: 'turfMile', label: 'Turf - Mile', surface: 'Turf', distance: 'Mile' },
      { key: 'turfMedium', label: 'Turf - Medium', surface: 'Turf', distance: 'Medium' },
      { key: 'turfLong', label: 'Turf - Long', surface: 'Turf', distance: 'Long' },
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

        // Prefer an A/S style not yet used in this division for Team Trials positioning points
        const diverseOptimal = styleEntries.find(
          ([stKey, rank]) => (RANK_SCORES[rank] || 0) >= 90 && !usedStylesInDivision.has(stKey)
        );
        const preferredStyle = (diverseOptimal || styleEntries[0] || ['FrontRunner'])[0];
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
              arenaScore: sk.arenaScore,
              reason: sk.reason,
              divisions: new Set(),
              umaSources: new Set(),
              cardSources: new Set(),
            };
            skillUsageMap.set(sk.skillName, sRec);
          } else if (sk.arenaScore > sRec.arenaScore) {
            sRec.arenaScore = sk.arenaScore;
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
        const estimatedScore = Math.round(
          best.suitability * 115 + deckContrib + goldCount * 350
        );

        const slotAssignment = {
          slotIndex: slotsFilled + 1,
          divisionKey: cat.key,
          divisionLabel: cat.label,
          surface: cat.surface,
          distance: cat.distance,
          umaInstance: best.umaInstance,
          assignedStyle: preferredStyle,
          surfaceRank: master.surfaceAptitude?.[cat.surface] || 'G',
          distanceRank: master.distanceAptitude?.[cat.distance] || 'G',
          styleRank: master.styleAptitude?.[preferredStyle] || 'G',
          estimatedScore,
          suitabilityScore: best.suitability,
          recommendedDeck: primaryDeck.recommendedDeck,
          deckScore: primaryDeck.deckScore,
          ratioSummary: primaryDeck.ratioSummary,
          targetStats: primaryDeck.targetStats,
          inheritanceTips: primaryDeck.inheritanceTips,
          prioritySkills: arenaSkills,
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

        return {
          umaInstance: u,
          master,
          assignedSlot,
          bestDivision: bestCat,
          bestStyle: bestStyleEntry[0],
          bestStyleRank: bestStyleEntry[1],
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
        const basePower = this.calculateCardPowerScore(c, 'Medium');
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

    const getCardCharKey = (m) =>
      String(m?.name || '')
        .replace(/\s*\((SSR|SR|R)\)$/i, '')
        .trim()
        .toLowerCase();

    // Build focused top Global MLB SSR pool (top 8 per stat type + all Friend/Group SSRs)
    const metaPoolMap = new Map();
    const ssrCards = allCards.filter((c) => c.rarity === 'SSR');
    ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom'].forEach((type) => {
      ssrCards
        .filter((c) => c.cardType === type)
        .map((c) => ({
          c,
          pow: this.calculateCardPowerScore({ cardId: c.id, uncapLevel: 4 }, 'Medium'),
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
      const pow = this.calculateCardPowerScore(oc, 'Medium');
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
          'Medium'
        );
        const exactOwned = ownedCardMap.get(mc.cardId);
        const exactOwnedPower = exactOwned
          ? this.calculateCardPowerScore(exactOwned, 'Medium')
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

        const slotBySlot = metaCards.map((metaCard, idx) => {
          const myCard = myCards[idx] || null;
          const metaMaster = this.repo.getSupportCard(metaCard.cardId);
          const myMaster = myCard ? this.repo.getSupportCard(myCard.cardId) : null;
          const mySameMeta = myCards.find((mc) => mc.cardId === metaCard.cardId);

          let matchStatus = 'different';
          if (myCard && myCard.cardId === metaCard.cardId) {
            matchStatus = myCard.isRental
              ? 'rental_match'
              : myCard.uncapLevel >= 4
                ? 'exact_mlb'
                : 'exact_low_lb';
          } else if (mySameMeta) {
            matchStatus = mySameMeta.uncapLevel >= 4 ? 'in_deck_mlb' : 'in_deck_low_lb';
          } else if (ownedCardMap.has(metaCard.cardId)) {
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
}