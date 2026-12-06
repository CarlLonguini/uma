export class ResultsFormatter {
  constructor(repo) {
    this.repo = repo;
  }

  formatBuildReport(result) {
    const uma = this.repo.getUma(result.targetUmaId);
    const scenario = this.repo.getScenario(result.scenarioId);

    const deckOverview = result.recommendedDeck.map((item, index) => {
      const card = this.repo.getSupportCard(item.cardId);
      return {
        slot: index + 1,
        cardName: card ? card.name : 'Desconhecida',
        cardType: card ? card.cardType : 'N/A',
        rarity: card ? card.rarity : 'SSR',
        isRental: item.isRental,
        reasoning: item.reason
      };
    });

    return {
      summary: {
        umaName: uma ? `${uma.name} (${uma.title})` : 'Cavalinha',
        scenarioName: scenario ? scenario.name : 'Cenário Padrão',
        distance: result.targetDistance,
        style: result.targetStyle
      },
      deckOverview,
      targetStats: result.targetStats,
      skillPriorityList: result.prioritySkills.map((s) => ({
        rank: s.priorityRank,
        skillName: s.skillName || s.skillId,
        role: s.role || 'Geral',
        source:
          s.sourceLabel ||
          (s.sourceCardId ? this.repo.getSupportCard(s.sourceCardId)?.name || 'Carta' : 'Nativa/Awakening'),
      })),
      trainingTips: [
        `No cenário ${scenario?.name}, foque no treino de amizade (Rainbow) precocemente.`,
        `Alcance a meta de Stamina (${result.targetStats.Stamina}) antes do término do Classic Year.`
      ]
    };
  }

  formatArenaReport(result) {
    const divisionMap = [
      { key: 'turfShort', title: 'Turf - Short (Sprints)' },
      { key: 'turfMile', title: 'Turf - Mile' },
      { key: 'turfMedium', title: 'Turf - Medium' },
      { key: 'turfLong', title: 'Turf - Long' },
      { key: 'dirt', title: 'Dirt (Superfície de Terra)' }
    ];

    const divisionSummaries = {};

    divisionMap.forEach(div => {
      const slots = result.divisions[div.key].map(slot => {
        const uma = this.repo.getUma(slot.umaInstance.umaId);
        return {
          position: slot.slotIndex,
          umaName: uma ? uma.name : 'Uma',
          assignedStyle: slot.assignedStyle,
          suitabilityScore: slot.suitabilityScore,
          starUnlock: slot.umaInstance.starUnlock,
          awakeningLevel: slot.umaInstance.potentialLevel
        };
      });

      divisionSummaries[div.key] = {
        title: div.title,
        slots
      };
    });

    let classEstimate = 'Class 1 ~ 3';
    if (result.totalTeamScore > 500000) classEstimate = 'Class 6 (Permanência Segura)';
    else if (result.totalTeamScore > 400000) classEstimate = 'Class 5 -> Class 6 (Zona de Promoção)';
    else if (result.totalTeamScore > 250000) classEstimate = 'Class 4 -> Class 5';

    return {
      totalTeamScore: result.totalTeamScore,
      classEstimate,
      divisionSummaries,
      criticalUpgradesNeeded: result.recommendations
    };
  }
}