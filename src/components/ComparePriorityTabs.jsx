import React, { useState } from 'react';
import {
  Star,
  Zap,
  Search,
  AlertCircle,
  CheckCircle2,
  Shield,
  ShieldCheck,
  ArrowUpRight,
  Lock,
  Sparkles,
  Trophy,
  Edit3,
  Plus,
  Layers,
  BatteryCharging,
  Heart,
  AlertTriangle,
  Scale,
  Link2,
} from 'lucide-react';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  SupportCardDropdown,
  SupportCardStatsStrip,
  getRarityBadgeClass,
} from './GameVisuals';
import SectionDrawer from './SectionDrawer';
import { getScenarioLinksForCard } from '../data/scenarioGuidesData';

export function CompareTab({
  repo,
  engine,
  analyzeCardBestSkills,
  compareMetaSkills,
  compareTwoSkills,
  ownedCards,
  ownedCardIdSet,
  allMasterCards,
  compareCard1,
  setCompareCard1,
  compareCard2,
  setCompareCard2,
  compareMode,
  setCompareMode,
  compareDistance,
  setCompareDistance,
  compareStyle,
  setCompareStyle,
  metaRarityFilter,
  setMetaRarityFilter,
  metaRoleFilter,
  setMetaRoleFilter,
  metaSkillSearch,
  setMetaSkillSearch,
  compareSkillA,
  setCompareSkillA,
  compareSkillB,
  setCompareSkillB,
  upgradeGuide,
  onInspectUma,
  onEditCard,
  onOpenAddModal,
  onInspectCardInCompare,
  onOpenScenarioGuide,
}) {
  const [eventConditionFilter, setEventConditionFilter] = useState('no_loss');
  const [eventRarityFilter, setEventRarityFilter] = useState('ALL');
  const [eventTypeFilter, setEventTypeFilter] = useState('ALL');

  const tierStyle = (tier) => {
    if (tier === 'S+')
      return 'bg-pink-50 text-[#B91C5C] border-pink-300 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-500/40';
    if (tier === 'S')
      return 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40';
    if (tier === 'A')
      return 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500/40';
    if (tier === 'B')
      return 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-500/40';
    return 'bg-[#F3F4EF] text-[#5D6B62] border-[#DCE4D7] dark:bg-[#19261F] dark:text-[#96A99D] dark:border-[#2F4338]';
  };

  const eventToneClass = (tone) => {
    if (tone === 'emerald')
      return 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500/40';
    if (tone === 'sky')
      return 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-500/40';
    if (tone === 'amber')
      return 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40';
    if (tone === 'rose')
      return 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-500/40';
    return 'bg-[#F3F4EF] text-[#5D6B62] border-[#DCE4D7] dark:bg-[#19261F] dark:text-[#96A99D] dark:border-[#2F4338]';
  };

  const goldBadgeFor = (ev) => {
    const gs = ev?.goldSkillInfo;
    const gt = ev?.goldTradeoff;
    if (!gs || gs.goldSkillStatus === 'none') return null;
    if (gs.goldSkillStatus === 'guaranteed') {
      return {
        label: gs.hintLevelVaries ? 'Gold Garantida (Hint ±)' : 'Gold 100% Garantida',
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500/40',
        short: gs.hintLevelVaries ? 'Garantida (Hint ±)' : '100% Garantida',
        textCls: 'text-emerald-700 dark:text-emerald-300',
      };
    }
    if (gt?.worthDespiteRng) {
      return {
        label: `RNG · ${gt.bestGoldSkillName || 'Gold'} (${gt.bestGoldTier || 'S'}) Compensa`,
        cls: 'bg-amber-50 text-amber-900 border-amber-400 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-400/60',
        short: `RNG · ${gt.bestGoldTier || 'S'} Compensa`,
        textCls: 'text-amber-700 dark:text-amber-300',
      };
    }
    if (gs.goldSkillStatus === 'rng_chain_and_skill') {
      return {
        label: 'Alto RNG (Cadeia + Gold)',
        cls: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-500/40',
        short: 'Alto RNG',
        textCls: 'text-rose-600 dark:text-rose-400',
      };
    }
    return {
      label: 'Gold Skill via RNG',
      cls: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40',
      short: 'RNG na Gold',
      textCls: 'text-amber-700 dark:text-amber-300',
    };
  };

  const distanceForPower = compareDistance === 'ALL' ? 'Mile' : compareDistance;
  const cardA = repo.getSupportCard(compareCard1);
  const cardB = repo.getSupportCard(compareCard2);
  const analysisA = analyzeCardBestSkills(cardA, {
    distance: compareDistance,
    style: compareStyle,
  });
  const analysisB = analyzeCardBestSkills(cardB, {
    distance: compareDistance,
    style: compareStyle,
  });

  const evalA = engine.evaluateCardComplete(compareCard1, {
    distance: compareDistance,
    style: compareStyle,
    ownedCards,
  });
  const evalB = engine.evaluateCardComplete(compareCard2, {
    distance: compareDistance,
    style: compareStyle,
    ownedCards,
  });

  const bestSkillScoreA = analysisA?.bestSkill?.metaScore || 0;
  const bestSkillScoreB = analysisB?.bestSkill?.metaScore || 0;
  const avgSkillScoreA = analysisA?.avgSkillScore || 0;
  const avgSkillScoreB = analysisB?.avgSkillScore || 0;

  const overallCompareA = evalA
    ? Math.round(
        evalA.powerScore * 0.55 +
          (cardA?.cardType === 'Friend' || cardA?.cardType === 'Group'
            ? Math.max(55, bestSkillScoreA * 1.35 + avgSkillScoreA * 0.45)
            : bestSkillScoreA * 1.35 + avgSkillScoreA * 0.45) +
          evalA.eventEval.eventEnergyScore * 1.25
      )
    : 0;
  const overallCompareB = evalB
    ? Math.round(
        evalB.powerScore * 0.55 +
          (cardB?.cardType === 'Friend' || cardB?.cardType === 'Group'
            ? Math.max(55, bestSkillScoreB * 1.35 + avgSkillScoreB * 0.45)
            : bestSkillScoreB * 1.35 + avgSkillScoreB * 0.45) +
          evalB.eventEval.eventEnergyScore * 1.25
      )
    : 0;

  const conditionRankedCards = engine.rankCardsByEventsAndCondition({
    distance: compareDistance,
    style: compareStyle,
    conditionFilter: eventConditionFilter,
    rarityFilter: eventRarityFilter,
    typeFilter: eventTypeFilter,
    ownedCards,
  });

  const metaSkillsList = compareMetaSkills({
    allCards: allMasterCards,
    ownedCardIds: ownedCardIdSet,
    distance: compareDistance,
    style: compareStyle,
    rarityFilter: metaRarityFilter,
    roleFilter: metaRoleFilter,
  });

  const normalizedMetaSearch = metaSkillSearch.trim().toLowerCase();
  const filteredMetaSkills = normalizedMetaSearch
    ? metaSkillsList.filter(
        (s) =>
          s.skillName.toLowerCase().includes(normalizedMetaSearch) ||
          s.role.toLowerCase().includes(normalizedMetaSearch) ||
          (s.baseSkillName || '').toLowerCase().includes(normalizedMetaSearch) ||
          (s.evoUmas || []).some((uName) => uName.toLowerCase().includes(normalizedMetaSearch)) ||
          s.cards.some((c) => c.name.toLowerCase().includes(normalizedMetaSearch))
      )
    : metaSkillsList;

  const allMetaSkillNames = compareMetaSkills({
    allCards: allMasterCards,
    ownedCardIds: ownedCardIdSet,
    distance: 'ALL',
    style: 'ALL',
    rarityFilter: 'ALL',
    roleFilter: 'ALL',
  }).map((s) => s.skillName);

  const skillDuel = compareTwoSkills(compareSkillA, compareSkillB, {
    distance: compareDistance,
    style: compareStyle,
    allCards: allMasterCards,
  });

  const pendingUpgradesCount =
    (upgradeGuide?.summary?.pendingUmaUpgradesCount || 0) +
    (upgradeGuide?.summary?.pendingCardLevelCount || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
            Cartas, Meta &amp; Guia de Upgrades
          </h2>
          <p className="text-[#5D6B62] dark:text-[#96A99D] text-sm">
            Compare cartas SSR/SR/R, explore a tier list do meta e veja o que despertar, upar e
            buscar com base no seu inventário.
          </p>
        </div>

        <div className="flex flex-wrap bg-white dark:bg-[#15201B] p-1.5 rounded-2xl border border-[#DCE4D7] dark:border-[#2A3C33] gap-1 shadow-sm">
          <button
            type="button"
            onClick={() => setCompareMode('cards')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              compareMode === 'cards'
                ? 'bg-[#0284C7] text-white shadow-sm'
                : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
            }`}
          >
            Analisar &amp; Comparar Cartas
          </button>
          <button
            type="button"
            onClick={() => setCompareMode('meta')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              compareMode === 'meta'
                ? 'bg-[#0284C7] text-white shadow-sm'
                : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
            }`}
          >
            Tier List &amp; Duelo de Skills
          </button>
          <button
            type="button"
            onClick={() => setCompareMode('upgrades')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              compareMode === 'upgrades'
                ? 'bg-[#E02E78] text-white shadow-sm'
                : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
            }`}
          >
            Guia de Upgrades{pendingUpgradesCount > 0 ? ` (${pendingUpgradesCount})` : ''}
          </button>
        </div>
      </div>

      {compareMode !== 'upgrades' && (
        <div className="uma-panel p-4 flex flex-wrap items-center gap-3">
          <div className="text-xs font-extrabold text-[#5D6B62] dark:text-[#96A99D] uppercase mr-1">
            Filtro de Corrida (Meta):
          </div>
          <select
            value={compareDistance}
            onChange={(e) => setCompareDistance(e.target.value)}
            className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-2 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#0284C7]"
          >
            <option value="ALL">Todas Distâncias</option>
            <option value="Sprint">Sprint (~1200m)</option>
            <option value="Mile">Mile (~1600m)</option>
            <option value="Medium">Medium (2000m~2400m)</option>
            <option value="Long">Long (2500m+)</option>
          </select>
          <select
            value={compareStyle}
            onChange={(e) => setCompareStyle(e.target.value)}
            className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-2 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#0284C7]"
          >
            <option value="ALL">Todas Estratégias</option>
            <option value="FrontRunner">Front Runner</option>
            <option value="PaceChaser">Pace Chaser</option>
            <option value="LateBloomer">Late Bloomer</option>
            <option value="EndRunner">End Runner</option>
          </select>
          <span className="text-xs text-[#5D6B62] dark:text-[#96A99D] ml-auto">
            As notas das skills se ajustam automaticamente à distância e estratégia selecionadas.
          </span>
        </div>
      )}

      {compareMode === 'upgrades' ? (
        <PriorityTab
          embedded
          upgradeGuide={upgradeGuide}
          onInspectUma={onInspectUma}
          onEditCard={onEditCard}
          onOpenAddModal={onOpenAddModal}
          onInspectCardInCompare={onInspectCardInCompare}
        />
      ) : compareMode === 'cards' ? (
        <div className="space-y-6">
          {evalA && evalB && (
            <div className="uma-panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#24302A] dark:text-[#F1F5F2] uppercase">
                  <Scale className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                  <span>Veredito Completo: Atributos + Skills + Eventos &amp; Energia</span>
                </div>
                <span
                  className={`text-xs font-black px-3.5 py-1 rounded-xl border ${
                    overallCompareA === overallCompareB
                      ? 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-500/40'
                      : overallCompareA > overallCompareB
                        ? 'bg-pink-50 text-[#B91C5C] border-pink-300 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-500/40'
                        : 'bg-sky-50 text-[#0369A1] border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-500/40'
                  }`}
                >
                  {overallCompareA === overallCompareB
                    ? `Empate Geral (${overallCompareA} pts)`
                    : overallCompareA > overallCompareB
                      ? `Melhor no Geral: ${cardA?.name} (+${overallCompareA - overallCompareB} pts)`
                      : `Melhor no Geral: ${cardB?.name} (+${overallCompareB - overallCompareA} pts)`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="uma-subpanel p-3 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-[#5D6B62] dark:text-[#96A99D]">
                    Treino / Atributos ({distanceForPower})
                  </div>
                  <div className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                    <span className="text-[#B91C5C] dark:text-pink-300">{evalA.powerScore}</span>
                    {' vs '}
                    <span className="text-[#0369A1] dark:text-sky-300">{evalB.powerScore}</span>
                  </div>
                  <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    {evalA.powerScore === evalB.powerScore
                      ? 'Empate em atributos'
                      : evalA.powerScore > evalB.powerScore
                        ? `Carta A +${evalA.powerScore - evalB.powerScore} pts`
                        : `Carta B +${evalB.powerScore - evalA.powerScore} pts`}
                  </div>
                </div>

                <div className="uma-subpanel p-3 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-[#5D6B62] dark:text-[#96A99D]">
                    Melhor Skill
                  </div>
                  <div className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                    <span className="text-[#B91C5C] dark:text-pink-300">{bestSkillScoreA}</span>
                    {' vs '}
                    <span className="text-[#0369A1] dark:text-sky-300">{bestSkillScoreB}</span>
                  </div>
                  <div className="text-[11px] font-bold text-[#157A3F] dark:text-emerald-300 truncate">
                    {bestSkillScoreA === bestSkillScoreB
                      ? 'Empate em skills'
                      : bestSkillScoreA > bestSkillScoreB
                        ? `Carta A (${analysisA?.bestSkill?.skillName || '—'})`
                        : `Carta B (${analysisB?.bestSkill?.skillName || '—'})`}
                  </div>
                </div>

                <div className="uma-subpanel p-3 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-[#5D6B62] dark:text-[#96A99D]">
                    Eventos &amp; Energia
                  </div>
                  <div className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                    <span className="text-[#B91C5C] dark:text-pink-300">
                      {evalA.eventEval.eventEnergyScore}
                    </span>
                    {' vs '}
                    <span className="text-[#0369A1] dark:text-sky-300">
                      {evalB.eventEval.eventEnergyScore}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {evalA.eventEval.eventEnergyScore === evalB.eventEval.eventEnergyScore
                      ? 'Mesma nota em energia/eventos'
                      : evalA.eventEval.eventEnergyScore > evalB.eventEval.eventEnergyScore
                        ? `Carta A +${evalA.eventEval.eventEnergyScore - evalB.eventEval.eventEnergyScore} pts (Mais segura/energia)`
                        : `Carta B +${evalB.eventEval.eventEnergyScore - evalA.eventEval.eventEnergyScore} pts (Mais segura/energia)`}
                  </div>
                </div>

                <div className="uma-subpanel p-3 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-[#5D6B62] dark:text-[#96A99D]">
                    Energia &amp; RNG da Gold Skill
                  </div>
                  <div className="text-[11px] font-bold text-[#24302A] dark:text-[#F1F5F2]">
                    A:{' '}
                    <span
                      className={
                        evalA.eventEval.hasGuaranteedLoss
                          ? 'text-rose-600 dark:text-rose-400'
                          : evalA.eventEval.hasOptionalLoss
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                      }
                    >
                      {evalA.eventEval.hasGuaranteedLoss
                        ? `Perde (${evalA.eventEval.summary.worstEnergyLoss})`
                        : evalA.eventEval.hasOptionalLoss
                          ? `Evitável (${evalA.eventEval.summary.worstEnergyLoss})`
                          : 'Não perde'}
                    </span>
                    {goldBadgeFor(evalA.eventEval) && (
                      <span className={`ml-1.5 ${goldBadgeFor(evalA.eventEval).textCls}`}>
                        · {goldBadgeFor(evalA.eventEval).short}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-bold text-[#24302A] dark:text-[#F1F5F2]">
                    B:{' '}
                    <span
                      className={
                        evalB.eventEval.hasGuaranteedLoss
                          ? 'text-rose-600 dark:text-rose-400'
                          : evalB.eventEval.hasOptionalLoss
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                      }
                    >
                      {evalB.eventEval.hasGuaranteedLoss
                        ? `Perde (${evalB.eventEval.summary.worstEnergyLoss})`
                        : evalB.eventEval.hasOptionalLoss
                          ? `Evitável (${evalB.eventEval.summary.worstEnergyLoss})`
                          : 'Não perde'}
                    </span>
                    {goldBadgeFor(evalB.eventEval) && (
                      <span className={`ml-1.5 ${goldBadgeFor(evalB.eventEval).textCls}`}>
                        · {goldBadgeFor(evalB.eventEval).short}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {(() => {
                const sA = evalA.powerBreakdown?.stats || {};
                const sB = evalB.powerBreakdown?.stats || {};
                const statBonusCount = (s) =>
                  (s.statBonusEntries || []).reduce((acc, [, v]) => acc + (Number(v) || 0), 0);
                const formatStatBonus = (s) =>
                  (s.statBonusEntries || []).length > 0
                    ? s.statBonusEntries.map(([st, v]) => `+${v} ${st === 'Wisdom' ? 'Wit' : st}`).join(' ')
                    : '—';
                const rows = [
                  { label: 'Friendship', a: sA.friendshipBonus || 0, b: sB.friendshipBonus || 0, unit: '%' },
                  { label: 'Special Prio', a: sA.specialtyRate || 0, b: sB.specialtyRate || 0, unit: '' },
                  { label: 'Training Eff', a: sA.trainingBonus || 0, b: sB.trainingBonus || 0, unit: '%' },
                  { label: 'Mood Effect', a: sA.moodEffect || 0, b: sB.moodEffect || 0, unit: '%' },
                  { label: 'Gauge Inicial', a: sA.initialStatGauge || 0, b: sB.initialStatGauge || 0, unit: '' },
                  { label: 'Hint Lv', a: sA.hintLevelBonus || 0, b: sB.hintLevelBonus || 0, prefix: '+' },
                  { label: 'Race Bonus', a: sA.raceBonus || 0, b: sB.raceBonus || 0, unit: '%' },
                  { label: 'Fan Bonus', a: sA.fanBonus || 0, b: sB.fanBonus || 0, unit: '%' },
                  { label: 'SP Bonus', a: sA.skillPointBonus || 0, b: sB.skillPointBonus || 0, prefix: '+' },
                  {
                    label: 'Stat Bonus',
                    a: statBonusCount(sA),
                    b: statBonusCount(sB),
                    displayA: formatStatBonus(sA),
                    displayB: formatStatBonus(sB),
                  },
                ];

                return (
                  <div className="pt-2.5 border-t border-[#E3E9DE] dark:border-[#2D4036] space-y-2">
                    <div className="text-[10px] font-extrabold uppercase text-[#5D6B62] dark:text-[#96A99D]">
                      Comparativo Direto de Status da Carta (A vs B)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                      {rows.map((row) => {
                        const aWins = row.a > row.b;
                        const bWins = row.b > row.a;
                        const valA = row.displayA ?? `${row.prefix || ''}${row.a}${row.unit || ''}`;
                        const valB = row.displayB ?? `${row.prefix || ''}${row.b}${row.unit || ''}`;
                        return (
                          <div
                            key={row.label}
                            className="uma-subpanel px-2.5 py-2 flex flex-col gap-0.5"
                          >
                            <span className="text-[10px] font-bold text-[#6E7C73] dark:text-[#8BA093] truncate">
                              {row.label}
                            </span>
                            <div className="font-extrabold tabular-nums flex items-center gap-1 flex-wrap">
                              <span
                                className={
                                  aWins
                                    ? 'text-[#B91C5C] dark:text-pink-300 underline decoration-pink-400/60'
                                    : 'text-[#47554D] dark:text-[#CBD7CE]'
                                }
                              >
                                {valA}
                              </span>
                              <span className="text-[#9AA69E] dark:text-[#6D8275] text-[10px]">vs</span>
                              <span
                                className={
                                  bWins
                                    ? 'text-[#0369A1] dark:text-sky-300 underline decoration-sky-400/60'
                                    : 'text-[#47554D] dark:text-[#CBD7CE]'
                                }
                              >
                                {valB}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                label: 'Carta A (SSR / SR / R)',
                value: compareCard1,
                onChange: setCompareCard1,
                accent: 'text-[#B91C5C] dark:text-pink-300',
                skillAnalysis: analysisA,
                cardEval: evalA,
                overallScore: overallCompareA,
              },
              {
                label: 'Carta B (SSR / SR / R)',
                value: compareCard2,
                onChange: setCompareCard2,
                accent: 'text-[#0369A1] dark:text-sky-300',
                skillAnalysis: analysisB,
                cardEval: evalB,
                overallScore: overallCompareB,
              },
            ].map((slot) => {
              const owned = ownedCards.find((c) => c.cardId === slot.value);
              const master = repo.getSupportCard(slot.value);
              const effectiveUncap = owned ? owned.uncapLevel : 4;
              const effectiveLevel = owned?.cardLevel;
              const score = master
                ? engine.calculateCardPowerScore(
                    {
                      cardId: slot.value,
                      uncapLevel: effectiveUncap,
                      cardLevel: effectiveLevel,
                    },
                    distanceForPower
                  )
                : 0;
              const lbStats =
                master?.effectsByLB?.[String(effectiveUncap)] || master?.effectsByLB?.['4'] || {};
              const sa = slot.skillAnalysis;

              return (
                <div key={slot.label} className="uma-panel p-5 space-y-4">
                  <label className="text-xs font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block">
                    {slot.label}
                  </label>
                  <SupportCardDropdown
                    value={slot.value}
                    onChange={slot.onChange}
                    ownedCards={ownedCards}
                    allCards={allMasterCards}
                  />

                  <div className="uma-subpanel p-4 space-y-3">
                    <div className="flex items-center gap-3.5">
                      <SupportCardThumb
                        master={master}
                        size="lg"
                        uncapLevel={effectiveUncap}
                        cardLevel={effectiveLevel}
                      />
                      <div className="min-w-0 flex-1">
                        {master?.title && (
                          <div className="text-xs text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                            [{master.title}]
                          </div>
                        )}
                        <div className={`text-lg font-extrabold truncate ${slot.accent}`}>
                          {master?.name}
                        </div>
                        <div className="text-xs text-[#5D6B62] dark:text-[#96A99D] flex items-center gap-1.5 flex-wrap mt-0.5">
                          {master?.cardType && <SupportTypeIcon type={master.cardType} size="xs" />}
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${getRarityBadgeClass(
                              master?.rarity || 'SR'
                            )}`}
                          >
                            {master?.rarity}
                          </span>
                          <span>
                            {master?.cardType} ·{' '}
                            {owned ? `Seu LB: ${effectiveUncap}LB` : 'Simulação MLB (4LB)'}
                          </span>
                        </div>
                        {(() => {
                          const sLinks = getScenarioLinksForCard(master);
                          if (!sLinks.length) return null;
                          return (
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {sLinks.map((lnk) => (
                                <button
                                  key={lnk.scenarioId}
                                  type="button"
                                  onClick={() => onOpenScenarioGuide?.(lnk.scenarioId)}
                                  title={`${lnk.scenarioName} (${lnk.roleLabel}): ${lnk.effect}`}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold transition-colors ${lnk.badgeClass}`}
                                >
                                  <Link2 className="w-3 h-3" />
                                  <span>Link: {lnk.scenarioName}</span>
                                </button>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs pt-2.5 border-t border-[#E3E9DE] dark:border-[#2D4036]">
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Friendship</span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          {lbStats.friendshipBonus || 0}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Special Prio</span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          {lbStats.specialtyRate || 0}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Training Eff</span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          {lbStats.trainingBonus || 0}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Mood Effect</span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          {lbStats.moodEffect || 0}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Gauge Inicial</span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          {lbStats.initialStatGauge || 0}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Hint Lv</span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          +{lbStats.hintLevelBonus || 0}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Race Bonus</span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          {lbStats.raceBonus || 0}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Fan Bonus</span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          {lbStats.fanBonus || 0}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">
                          Stat / SP Bonus
                        </span>
                        <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                          {(() => {
                            const entries = Object.entries(lbStats.statBonus || {}).filter(
                              ([, val]) => (Number(val) || 0) > 0
                            );
                            const sp = Number(lbStats.skillPointBonus) || 0;
                            const parts = entries.map(
                              ([st, val]) => `+${val} ${st === 'Wisdom' ? 'Wit' : st}`
                            );
                            if (sp > 0) parts.push(`+${sp} SP`);
                            return parts.length > 0 ? parts.join(' · ') : '—';
                          })()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">
                          Power ({distanceForPower})
                        </span>
                        <span className="font-black text-amber-700 dark:text-amber-300 tabular-nums">{score} pts</span>
                      </div>
                    </div>
                  </div>

                  {slot.cardEval?.eventEval && (
                    <div className="uma-subpanel p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                          <BatteryCharging className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>Eventos, Energia &amp; RNG da Gold</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${eventToneClass(
                              slot.cardEval.eventEval.tone
                            )}`}
                          >
                            {slot.cardEval.eventEval.statusLabel}
                          </span>
                          {goldBadgeFor(slot.cardEval.eventEval) && (
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                                goldBadgeFor(slot.cardEval.eventEval).cls
                              }`}
                            >
                              {goldBadgeFor(slot.cardEval.eventEval).label} (
                              {slot.cardEval.eventEval.goldSkillScoreDelta > 0
                                ? `+${slot.cardEval.eventEval.goldSkillScoreDelta}`
                                : slot.cardEval.eventEval.goldSkillScoreDelta}{' '}
                              pts)
                            </span>
                          )}
                          <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                            {slot.cardEval.eventEval.eventEnergyScore} pts
                          </span>
                        </div>
                      </div>

                      {slot.cardEval.goldTradeoff?.worthDespiteRng && (
                        <div className="px-2.5 py-2 rounded-xl bg-amber-50/85 dark:bg-amber-950/45 border border-amber-300 dark:border-amber-500/40 text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-start gap-2">
                          <Scale className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                          <span>
                            Vale colocar na balança: {slot.cardEval.goldTradeoff.verdictNote}
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 text-[11px] pt-2 border-t border-[#E3E9DE] dark:border-[#2D4036]">
                        <div>
                          <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">
                            Pior Perda
                          </span>
                          <span
                            className={`font-extrabold tabular-nums ${
                              slot.cardEval.eventEval.summary.worstEnergyLoss < 0
                                ? slot.cardEval.eventEval.hasGuaranteedLoss
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-700 dark:text-amber-300'
                                : 'text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {slot.cardEval.eventEval.summary.worstEnergyLoss < 0
                              ? `${slot.cardEval.eventEval.summary.worstEnergyLoss} Energia`
                              : '0 (Sem perda)'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">
                            Ganho em Eventos
                          </span>
                          <span className="font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            +{slot.cardEval.eventEval.summary.totalBestEnergy} Energia
                          </span>
                        </div>
                        <div>
                          <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">
                            Humor / Max
                          </span>
                          <span className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] tabular-nums">
                            {slot.cardEval.eventEval.summary.moodBoostEvents} Humor ·{' '}
                            {slot.cardEval.eventEval.summary.maxEnergyEvents} Max
                          </span>
                        </div>
                      </div>

                      {(slot.cardEval.eventEval.passives.energyCostReduction > 0 ||
                        slot.cardEval.eventEval.passives.eventRecovery > 0 ||
                        slot.cardEval.eventEval.passives.failureProtection > 0 ||
                        slot.cardEval.eventEval.passives.witFriendshipRecovery > 0 ||
                        slot.cardEval.eventEval.passives.eventEffectiveness > 0) && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {slot.cardEval.eventEval.passives.energyCostReduction > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500/30">
                              Custo Energia -{slot.cardEval.eventEval.passives.energyCostReduction}%
                            </span>
                          )}
                          {slot.cardEval.eventEval.passives.eventRecovery > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-500/30">
                              Recup. Evento +{slot.cardEval.eventEval.passives.eventRecovery}%
                            </span>
                          )}
                          {slot.cardEval.eventEval.passives.failureProtection > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500/30">
                              Prot. Falha {slot.cardEval.eventEval.passives.failureProtection}%
                            </span>
                          )}
                          {slot.cardEval.eventEval.passives.witFriendshipRecovery > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-500/30">
                              Wit Recup. +{slot.cardEval.eventEval.passives.witFriendshipRecovery}
                            </span>
                          )}
                          {slot.cardEval.eventEval.passives.eventEffectiveness > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-pink-50 text-[#B91C5C] border border-pink-200 dark:bg-pink-950/50 dark:text-pink-200 dark:border-pink-500/30">
                              Eficácia Evento +{slot.cardEval.eventEval.passives.eventEffectiveness}%
                            </span>
                          )}
                        </div>
                      )}

                      {slot.cardEval.eventEval.highlights.length > 0 && (
                        <ul className="space-y-0.5 text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
                          {slot.cardEval.eventEval.highlights.slice(0, 3).map((hl) => (
                            <li key={hl} className="flex items-start gap-1.5">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">•</span>
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {sa && (
                    <div className="space-y-3">
                      {sa.bestSkill ? (
                        <div className="uma-skill-gold rounded-2xl p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#15201B]/90 text-[#157A3F] dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
                              Melhor Skill desta Carta ({master?.rarity})
                            </span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${tierStyle(
                                sa.bestSkill.tier
                              )}`}
                            >
                              Tier {sa.bestSkill.tier} · {sa.bestSkill.metaScore} pts
                            </span>
                          </div>
                          <div className="text-base font-black flex items-center gap-2">
                            <Star className="w-4 h-4 text-amber-600 dark:text-amber-300 fill-amber-400 shrink-0" />
                            <span className="truncate">{sa.bestSkill.skillName}</span>
                          </div>
                          <div className="text-[11px] opacity-90 leading-snug">
                            {sa.bestSkill.reason}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] opacity-85 pt-0.5">
                            <span className="text-[#0369A1] dark:text-sky-300 font-bold">{sa.bestSkill.role}</span>
                            <span>·</span>
                            <span>Distâncias: {sa.bestSkill.distancesLabel}</span>
                            <span>·</span>
                            <span>Estilos: {sa.bestSkill.stylesLabel}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="uma-subpanel p-3 text-xs text-[#5D6B62] dark:text-[#96A99D]">
                          Esta carta (Friend/Group) não possui hints de skills de corrida — seu
                          valor vem dos eventos de cenário, energia e bônus de treino.
                        </div>
                      )}

                      {sa.rankedSkills.length > 0 && (
                        <SectionDrawer
                          variant="subpanel"
                          defaultOpen={false}
                          title="Todas as skills da carta"
                          summary={`${sa.compatibleCount}/${sa.totalSkills} compatíveis`}
                          accentClass="text-[#0284C7] dark:text-sky-400"
                        >
                          <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                            {sa.rankedSkills.map((sk) => (
                              <div
                                key={sk.skillName}
                                className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                                  sk.rank === 1
                                    ? 'bg-[#EEF8F2] border-emerald-300 dark:bg-emerald-950/45 dark:border-emerald-500/40'
                                    : sk.compatible
                                      ? 'bg-[#FAF9F4] border-[#DCE4D7] dark:bg-[#1B2922] dark:border-[#2D4036]'
                                      : 'bg-[#F3F4EF] border-[#E3E7DF] dark:bg-[#16211B] dark:border-[#24342C] opacity-65'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[10px] font-black text-[#6E7C73] dark:text-[#8BA093] w-5 shrink-0">
                                      #{sk.rank}
                                    </span>
                                    <span
                                      className={`font-bold truncate ${
                                        sk.isGold
                                          ? 'text-amber-800 dark:text-amber-300'
                                          : 'text-[#24302A] dark:text-[#F1F5F2]'
                                      }`}
                                    >
                                      {sk.skillName}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span
                                      className={`text-[10px] font-black px-1.5 py-0.5 rounded-md border ${tierStyle(
                                        sk.tier
                                      )}`}
                                    >
                                      {sk.tier}
                                    </span>
                                    <span className="text-[11px] font-black text-[#24302A] dark:text-[#F1F5F2] w-12 text-right tabular-nums">
                                      {sk.metaScore} pts
                                    </span>
                                  </div>
                                </div>

                                <div className="w-full h-1.5 bg-[#E6ECE2] dark:bg-[#101814] rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      sk.rank === 1
                                        ? 'bg-[#22A85B]'
                                        : sk.compatible
                                          ? 'bg-[#E02E78]'
                                          : 'bg-[#B4BEB0] dark:bg-[#495C51]'
                                    }`}
                                    style={{ width: `${Math.min(100, sk.metaScore)}%` }}
                                  />
                                </div>

                                <div className="flex items-center justify-between gap-2 text-[10px] text-[#5D6B62] dark:text-[#96A99D]">
                                  <span>
                                    {sk.role} ·{' '}
                                    {sk.compatible
                                      ? sk.deltaFromBest === 0
                                        ? 'Melhor escolha da carta'
                                        : `${sk.deltaFromBest} pts vs #1`
                                      : `Fora do filtro (${sk.distancesLabel} / ${sk.stylesLabel})`}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCompareSkillA(sk.skillName);
                                      setCompareMode('meta');
                                    }}
                                    className="text-[#0284C7] dark:text-sky-400 hover:text-[#0369A1] dark:hover:text-sky-300 font-bold shrink-0"
                                  >
                                    Comparar no Meta →
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </SectionDrawer>
                      )}
                    </div>
                  )}

                  {slot.cardEval?.eventEval?.events?.length > 0 && (
                    <SectionDrawer
                      variant="subpanel"
                      defaultOpen={false}
                      title="Eventos e escolhas da carta"
                      summary={`${slot.cardEval.eventEval.events.length} evento(s)`}
                      accentClass="text-emerald-600 dark:text-emerald-400"
                    >
                      <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                        {slot.cardEval.eventEval.events.map((ev, evIdx) => (
                          <div
                            key={`${ev.title}_${evIdx}`}
                            className="p-2.5 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2D4036] space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#24302A] dark:text-[#F1F5F2] truncate">
                                {ev.title.replace(/\\n/g, ' ')}
                              </span>
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.5 rounded-md border shrink-0 ${
                                  ev.kind === 'chain'
                                    ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40'
                                    : 'bg-[#F3F4EF] text-[#5D6B62] border-[#DCE4D7] dark:bg-[#15201B] dark:text-[#96A99D] dark:border-[#2F4338]'
                                }`}
                              >
                                {ev.kind === 'chain' ? 'Chain' : 'Comum'}
                              </span>
                            </div>

                            <div className="space-y-1">
                              {(ev.choices || []).map((ch, chIdx) => (
                                <div
                                  key={`${ev.title}_${chIdx}`}
                                  className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-[#15201B] border border-[#E5EBE1] dark:border-[#2A3C33] text-[11px]"
                                >
                                  <span className="font-semibold text-[#5D6B62] dark:text-[#96A99D]">
                                    <span className="font-bold text-[#24302A] dark:text-[#F1F5F2]">
                                      {ch.option}
                                    </span>
                                    {ch.endsChain && (
                                      <span className="ml-1.5 text-[10px] font-black text-rose-600 dark:text-rose-400">
                                        [Encerra Chain]
                                      </span>
                                    )}
                                    {ch.goldSkills?.length > 0 && (
                                      <span className="ml-1.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                                        ★ {ch.goldSkills.join(', ')}
                                      </span>
                                    )}
                                    {ch.statsSummary ? ` · ${ch.statsSummary}` : ''}
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0 font-black tabular-nums">
                                    {ch.energy !== 0 && (
                                      <span
                                        className={
                                          ch.energy > 0
                                            ? 'text-emerald-700 dark:text-emerald-300'
                                            : 'text-rose-600 dark:text-rose-400'
                                        }
                                      >
                                        {ch.energy > 0 ? `+${ch.energy}` : ch.energy} Energia
                                      </span>
                                    )}
                                    {ch.maxEnergy > 0 && (
                                      <span className="text-sky-700 dark:text-sky-300">
                                        +{ch.maxEnergy} Max
                                      </span>
                                    )}
                                    {ch.mood !== 0 && (
                                      <span
                                        className={
                                          ch.mood > 0
                                            ? 'text-amber-700 dark:text-amber-300'
                                            : 'text-rose-600 dark:text-rose-400'
                                        }
                                      >
                                        {ch.mood > 0 ? `+${ch.mood}` : ch.mood} Humor
                                      </span>
                                    )}
                                    {ch.energy === 0 && ch.maxEnergy === 0 && ch.mood === 0 && (
                                      <span className="text-[#6E7C73] dark:text-[#8BA093]">
                                        Energia neutra
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </SectionDrawer>
                  )}
                </div>
              );
            })}
          </div>

          <SectionDrawer
            variant="panel"
            defaultOpen={true}
            icon={<ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            title="Melhores Cartas por Eventos, Energia & Custo-Benefício"
            summary={`${conditionRankedCards.length} carta(s) na condição`}
            accentClass="text-emerald-600 dark:text-emerald-400"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'no_loss', label: 'Sem Perder Energia' },
                    { id: 'guaranteed_gold', label: 'Gold Garantida (Sem RNG)' },
                    { id: 'no_guaranteed_loss', label: 'Sem Perda Obrigatória' },
                    { id: 'recovery', label: 'Recuperam Energia' },
                    { id: 'safe_cost', label: 'Menor Custo & Proteção' },
                    { id: 'overall', label: 'Melhor Conjunto Geral' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setEventConditionFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        eventConditionFilter === tab.id
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-[#FAF9F4] dark:bg-[#1B2922] text-[#5D6B62] dark:text-[#96A99D] border-[#DCE4D7] dark:border-[#2F4338] hover:border-emerald-400'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={eventRarityFilter}
                    onChange={(e) => setEventRarityFilter(e.target.value)}
                    className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
                  >
                    <option value="ALL">Todas Raridades</option>
                    <option value="SSR">Apenas SSR</option>
                    <option value="SR">Apenas SR</option>
                    <option value="R">Apenas R</option>
                  </select>
                  <select
                    value={eventTypeFilter}
                    onChange={(e) => setEventTypeFilter(e.target.value)}
                    className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
                  >
                    <option value="ALL">Todos Tipos</option>
                    <option value="Speed">Speed</option>
                    <option value="Stamina">Stamina</option>
                    <option value="Power">Power</option>
                    <option value="Guts">Guts</option>
                    <option value="Wisdom">Wisdom (Wit)</option>
                    <option value="Friend">Friend</option>
                    <option value="Group">Group</option>
                  </select>
                </div>
              </div>

              <div className="max-h-[460px] overflow-y-auto space-y-2 pr-1">
                {conditionRankedCards.slice(0, 30).map((item, idx) => {
                  const ev = item.eventEval;
                  return (
                    <div
                      key={item.cardId}
                      className="uma-subpanel p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="text-xs font-black text-[#6E7C73] dark:text-[#8BA093] w-7 shrink-0 tabular-nums">
                          #{idx + 1}
                        </span>
                        <SupportCardThumb
                          master={item.master}
                          size="sm"
                          uncapLevel={item.effectiveUncap}
                          cardLevel={item.effectiveLevel}
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-extrabold text-sm text-[#24302A] dark:text-[#F1F5F2] truncate">
                              {item.master.name}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${getRarityBadgeClass(
                                item.master.rarity
                              )}`}
                            >
                              {item.master.rarity}
                            </span>
                            <span className="text-[10px] font-bold text-[#5D6B62] dark:text-[#96A99D] flex items-center gap-1">
                              <SupportTypeIcon type={item.master.cardType} size="xs" />
                              {item.master.cardType}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${
                                item.owned
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500/30'
                                  : 'bg-[#F3F4EF] text-[#5D6B62] border-[#DCE4D7] dark:bg-[#15201B] dark:text-[#96A99D] dark:border-[#2F4338]'
                              }`}
                            >
                              {item.owned ? `No Inventário (${item.effectiveUncap}LB)` : 'Simulação MLB'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${eventToneClass(
                                ev.tone
                              )}`}
                            >
                              {ev.statusLabel}
                            </span>
                            {goldBadgeFor(ev) && (
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                                  goldBadgeFor(ev).cls
                                }`}
                              >
                                {goldBadgeFor(ev).label}
                              </span>
                            )}
                            {ev.summary.totalBestEnergy > 0 && (
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-0.5">
                                <BatteryCharging className="w-3 h-3" />+{ev.summary.totalBestEnergy}{' '}
                                Energia
                              </span>
                            )}
                            {ev.summary.moodBoostEvents > 0 && (
                              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-0.5">
                                <Heart className="w-3 h-3" />
                                {ev.summary.moodBoostEvents} Humor
                              </span>
                            )}
                            {ev.summary.worstEnergyLoss < 0 && (
                              <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                                <AlertTriangle className="w-3 h-3" />
                                Pior: {ev.summary.worstEnergyLoss}
                              </span>
                            )}
                            {ev.passives.energyCostReduction > 0 && (
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                · Custo -{ev.passives.energyCostReduction}%
                              </span>
                            )}
                            {ev.passives.witFriendshipRecovery > 0 && (
                              <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300">
                                · Wit +{ev.passives.witFriendshipRecovery}
                              </span>
                            )}
                            {item.skillAnalysis?.bestSkill && (
                              <span className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                                · Skill: {item.skillAnalysis.bestSkill.skillName} (
                                {item.skillAnalysis.bestSkill.tier})
                              </span>
                            )}
                          </div>

                          {ev.goldTradeoff?.worthDespiteRng && (
                            <div className="text-[10px] font-bold text-amber-800 dark:text-amber-200 bg-amber-50/75 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 rounded-lg px-2 py-1">
                              Balança: {ev.goldTradeoff.verdictNote}
                            </div>
                          )}

                          {item.powerBreakdown?.stats && (
                            <SupportCardStatsStrip
                              master={item.master}
                              stats={item.powerBreakdown.stats}
                              uncapLevel={item.effectiveUncap}
                              variant="chips"
                              className="pt-0.5"
                            />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="grid grid-cols-3 gap-2.5 text-center text-[10px] tabular-nums">
                          <div>
                            <div className="text-[#6E7C73] dark:text-[#8BA093] font-bold">Treino</div>
                            <div className="font-black text-amber-700 dark:text-amber-300">
                              {item.powerScore}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#6E7C73] dark:text-[#8BA093] font-bold">Eventos</div>
                            <div className="font-black text-emerald-700 dark:text-emerald-300">
                              {ev.eventEnergyScore}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#6E7C73] dark:text-[#8BA093] font-bold">Geral</div>
                            <div className="font-black text-[#24302A] dark:text-[#F1F5F2]">
                              {item.overallScore}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => setCompareCard1(item.cardId)}
                            className="px-2 py-1 rounded-lg text-[10px] font-extrabold bg-pink-50 text-[#B91C5C] border border-pink-200 hover:bg-pink-100 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-500/40"
                          >
                            Por em A
                          </button>
                          <button
                            type="button"
                            onClick={() => setCompareCard2(item.cardId)}
                            className="px-2 py-1 rounded-lg text-[10px] font-extrabold bg-sky-50 text-[#0369A1] border border-sky-200 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-500/40"
                          >
                            Por em B
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </SectionDrawer>
        </div>
      ) : (
        <div className="space-y-6">
          {skillDuel && (
            <SectionDrawer
              variant="panel"
              defaultOpen={true}
              icon={<Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
              title="Duelo Direto de Skills do Meta"
              summary={skillDuel.summary}
              accentClass="text-amber-600 dark:text-amber-400"
            >

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    label: 'Skill A',
                    value: compareSkillA,
                    onChange: setCompareSkillA,
                    data: skillDuel.skillA,
                    isWinner: skillDuel.winner === 'A',
                    accent: 'text-[#B91C5C] dark:text-pink-300',
                  },
                  {
                    label: 'Skill B',
                    value: compareSkillB,
                    onChange: setCompareSkillB,
                    data: skillDuel.skillB,
                    isWinner: skillDuel.winner === 'B',
                    accent: 'text-[#0369A1] dark:text-sky-300',
                  },
                ].map((side) => (
                  <div
                    key={side.label}
                    className={`p-4 rounded-2xl border space-y-3 ${
                      side.isWinner
                        ? 'bg-[#EEF8F2] border-[#22A85B] dark:bg-emerald-950/45 dark:border-emerald-500'
                        : 'bg-[#FAF9F4] border-[#DCE4D7] dark:bg-[#1B2922] dark:border-[#2D4036]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                        {side.label}
                      </span>
                      {side.isWinner && (
                        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-md bg-[#22A85B] text-white">
                          VENCEDORA NO META
                        </span>
                      )}
                    </div>

                    <select
                      value={side.value}
                      onChange={(e) => side.onChange(e.target.value)}
                      className="w-full bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-2 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#0284C7]"
                    >
                      {allMetaSkillNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center justify-between gap-2">
                      <div className={`text-base font-black truncate ${side.accent}`}>
                        {side.data.skillName}
                      </div>
                      <span
                        className={`text-xs font-black px-2 py-0.5 rounded-md border shrink-0 ${tierStyle(
                          side.data.tier
                        )}`}
                      >
                        {side.data.tier} · {side.data.metaScore} pts
                      </span>
                    </div>

                    <p className="text-xs text-[#47554D] dark:text-[#CBD7CE] leading-snug">{side.data.reason}</p>

                    <div className="grid grid-cols-3 gap-2 text-[11px] pt-2 border-t border-black/5 dark:border-white/10">
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Categoria</span>
                        <span className="font-bold text-[#24302A] dark:text-[#F1F5F2]">{side.data.role}</span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Distâncias</span>
                        <span className="font-bold text-[#24302A] dark:text-[#F1F5F2]">
                          {side.data.distancesLabel}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">Estratégias</span>
                        <span className="font-bold text-[#24302A] dark:text-[#F1F5F2]">{side.data.stylesLabel}</span>
                      </div>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-black/5 dark:border-white/10">
                      <div className="text-[10px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                        {side.data.isEvolved
                          ? 'Skill Aprimorada (Global) · Origem'
                          : `Cartas que fornecem esta skill (${side.data.sources.length})`}
                      </div>
                      {side.data.isEvolved ? (
                        <div className="space-y-1 text-[11px]">
                          <div className="font-bold text-[#B91C5C] dark:text-pink-300">
                            Evolui de: {side.data.baseSkillName} · Uma(s):{' '}
                            {(side.data.evoUmas || []).join(', ')}
                          </div>
                          {side.data.evoConditions && (
                            <div className="text-[#47554D] dark:text-[#CBD7CE]">
                              Requisito: {side.data.evoConditions}
                            </div>
                          )}
                        </div>
                      ) : side.data.sources.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                          {side.data.sources.slice(0, 8).map((c) => (
                            <span
                              key={c.id}
                              className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${getRarityBadgeClass(
                                c.rarity
                              )}`}
                            >
                              {c.name}
                            </span>
                          ))}
                          {side.data.sources.length > 8 && (
                            <span className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] px-1 py-0.5">
                              +{side.data.sources.length - 8} cartas
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold">
                          Skill Gold obtida via Evento Chain de SSR ou Awakening de Uma.
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </SectionDrawer>
          )}

          <SectionDrawer
            variant="panel"
            defaultOpen={true}
            title={`Ranking de Skills do Meta (${filteredMetaSkills.length})`}
            subtitle="Veja quais skills dominam o meta e quais cartas SSR, SR ou R entregam cada uma"
            summary={`${filteredMetaSkills.length} skills`}
            accentClass="text-[#0284C7] dark:text-sky-400"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={metaSkillSearch}
                    onChange={(e) => setMetaSkillSearch(e.target.value)}
                    placeholder="Buscar skill, Uma ou carta..."
                    className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#24302A] dark:text-[#F1F5F2] placeholder:text-[#8A968E] dark:placeholder:text-[#6D8275] focus:outline-none focus:border-[#0284C7]"
                  />
                </div>

                {['ALL', 'EVOLVED', 'SSR', 'SR', 'R'].map((rar) => (
                  <button
                    key={rar}
                    type="button"
                    onClick={() => setMetaRarityFilter(rar)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                      metaRarityFilter === rar
                        ? rar === 'EVOLVED'
                          ? 'bg-[#E02E78] text-white border-[#B91C5C]'
                          : 'bg-[#0284C7] text-white border-[#075985]'
                        : 'bg-[#FAF9F4] dark:bg-[#1B2922] text-[#5D6B62] dark:text-[#96A99D] border-[#DCE4D7] dark:border-[#2F4338] hover:border-[#A8B6A2] dark:hover:border-[#496557]'
                    }`}
                  >
                    {rar === 'ALL'
                      ? 'Todas Raridades'
                      : rar === 'EVOLVED'
                        ? 'Aprimoradas (Rosa)'
                        : rar}
                  </button>
                ))}

                <select
                  value={metaRoleFilter}
                  onChange={(e) => setMetaRoleFilter(e.target.value)}
                  className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-[#24302A] dark:text-[#F1F5F2]"
                >
                  <option value="ALL">Todas as Categorias</option>
                  <option value="Velocidade">Velocidade (Speed)</option>
                  <option value="Aceleração">Aceleração (Accel)</option>
                  <option value="Recuperação">Recuperação (Stamina)</option>
                  <option value="Largada / Posição">Largada &amp; Posição</option>
                  <option value="Passiva (Verde)">Passivas (Verdes)</option>
                  <option value="Tática / Debuff">Debuffs &amp; Tática</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
              {filteredMetaSkills.map((sk, idx) => (
                <div
                  key={sk.skillName}
                  className={`rounded-2xl p-3.5 space-y-2 ${
                    sk.isEvolved
                      ? 'uma-skill-evolved'
                      : sk.isGold
                        ? 'uma-skill-gold'
                        : 'uma-skill-normal'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-black opacity-60 shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-extrabold truncate">{sk.skillName}</span>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-md border shrink-0 ${tierStyle(
                        sk.tier
                      )}`}
                    >
                      {sk.tier} · {sk.metaScore} pts
                    </span>
                  </div>

                  {sk.isEvolved && sk.baseSkillName && (
                    <div className="text-[11px] font-extrabold text-[#B91C5C] dark:text-pink-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        Aprimorada de {sk.baseSkillName}
                      </span>
                    </div>
                  )}

                  <div className="text-[11px] opacity-85 leading-snug">{sk.reason}</div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-[#15201B]/80 text-[#47554D] dark:text-[#CBD7CE] border border-black/10 dark:border-white/10 font-bold">
                      {sk.role}
                    </span>
                    {sk.isEvolved && (
                      <span className="px-2 py-0.5 rounded-md bg-[#E02E78] text-white font-bold">
                        Aprimorada (Rosa)
                      </span>
                    )}
                    {sk.rarityCounts.SSR > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 font-bold">
                        SSR: {sk.rarityCounts.SSR}
                      </span>
                    )}
                    {sk.rarityCounts.SR > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border border-sky-300 dark:border-sky-500/40 font-bold">
                        SR: {sk.rarityCounts.SR}
                      </span>
                    )}
                    {sk.rarityCounts.R > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#15201B] text-[#5D6B62] dark:text-[#96A99D] border border-[#DCE4D7] dark:border-[#2F4338] font-bold">
                        R: {sk.rarityCounts.R}
                      </span>
                    )}
                    {sk.ownedSourcesCount > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-500/40 font-bold">
                        Você tem ({sk.ownedSourcesCount})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-black/10 dark:border-white/10">
                    <span className="text-[10px] opacity-75 truncate">
                      {sk.isEvolved && sk.evoUmas?.length > 0
                        ? `Uma: ${sk.evoUmas.join(', ')}`
                        : sk.cards.length > 0
                          ? `Ex: ${sk.cards
                              .slice(0, 2)
                              .map((c) => c.name)
                              .join(', ')}`
                          : 'Obtida via Evento SSR / Awakening'}
                    </span>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCompareSkillA(sk.skillName)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                          compareSkillA === sk.skillName
                            ? 'bg-[#E02E78] text-white border-[#B91C5C]'
                            : 'bg-white dark:bg-[#15201B] text-[#47554D] dark:text-[#CBD7CE] border-[#D4DDD0] dark:border-[#33483D] hover:border-[#E02E78]'
                        }`}
                      >
                        Skill A
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareSkillB(sk.skillName)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                          compareSkillB === sk.skillName
                            ? 'bg-[#0284C7] text-white border-[#075985]'
                            : 'bg-white dark:bg-[#15201B] text-[#47554D] dark:text-[#CBD7CE] border-[#D4DDD0] dark:border-[#33483D] hover:border-[#0284C7]'
                        }`}
                      >
                        Skill B
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            </div>
          </SectionDrawer>
        </div>
      )}
    </div>
  );
}

export function PriorityTab({
  embedded = false,
  upgradeGuide,
  onInspectUma,
  onEditCard,
  onOpenAddModal,
  onInspectCardInCompare,
}) {
  const [umaFilter, setUmaFilter] = useState('pending');
  const [umaSearch, setUmaSearch] = useState('');
  const [ownedCardFilter, setOwnedCardFilter] = useState('actionable');
  const [ownedCardTypeFilter, setOwnedCardTypeFilter] = useState('ALL');
  const [targetRarityFilter, setTargetRarityFilter] = useState('ALL');
  const [targetTypeFilter, setTargetTypeFilter] = useState('ALL');
  const [targetSearch, setTargetSearch] = useState('');

  const summary = upgradeGuide?.summary || {};
  const typeCoverage = upgradeGuide?.typeCoverage || {};
  const umaList = upgradeGuide?.umaAwakeningUpgrades || [];
  const ownedCardList = upgradeGuide?.ownedCardUpgrades || [];
  const targetCardList = upgradeGuide?.targetCardsToAcquire || [];

  const normalizedUmaQuery = umaSearch.trim().toLowerCase();
  const filteredUmas = umaList.filter((item) => {
    if (umaFilter === 'pending' && item.lockedSkills.length === 0 && !item.starTarget) {
      return false;
    }
    if (!normalizedUmaQuery) return true;
    const nameMatch = (item.master?.name || '').toLowerCase().includes(normalizedUmaQuery);
    const titleMatch = (item.master?.title || '').toLowerCase().includes(normalizedUmaQuery);
    const skillMatch = item.analyzedSkills.some(
      (sk) =>
        sk.skillName.toLowerCase().includes(normalizedUmaQuery) ||
        (sk.primaryEvolution?.name || '').toLowerCase().includes(normalizedUmaQuery)
    );
    return nameMatch || titleMatch || skillMatch;
  });

  const filteredOwnedCards = ownedCardList.filter((item) => {
    if (ownedCardFilter === 'actionable' && item.isMaxed) return false;
    if (ownedCardFilter === 'level' && !item.needsLeveling) return false;
    if (ownedCardFilter === 'uncap' && item.lb >= 4) return false;
    if (ownedCardTypeFilter !== 'ALL' && item.master?.cardType !== ownedCardTypeFilter) {
      return false;
    }
    return true;
  });

  const normalizedTargetQuery = targetSearch.trim().toLowerCase();
  const filteredTargetCards = targetCardList.filter((item) => {
    if (targetRarityFilter !== 'ALL' && item.rarity !== targetRarityFilter) return false;
    if (targetTypeFilter !== 'ALL' && item.cardType !== targetTypeFilter) return false;
    if (!normalizedTargetQuery) return true;
    return (
      (item.master?.name || '').toLowerCase().includes(normalizedTargetQuery) ||
      (item.master?.title || '').toLowerCase().includes(normalizedTargetQuery) ||
      (item.bestSkill?.skillName || '').toLowerCase().includes(normalizedTargetQuery)
    );
  });

  const priorityBadgeStyle = (tier) => {
    if (tier === 'S+' || tier === 'S') {
      return 'bg-[#E02E78] text-white border-[#B91C5C]';
    }
    if (tier === 'A') {
      return 'bg-[#22A85B] text-white border-[#188345]';
    }
    if (tier === 'MAX') {
      return 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500/40';
    }
    return 'bg-[#FAF9F4] text-[#47554D] border-[#D4DDD0] dark:bg-[#1B2922] dark:text-[#CBD7CE] dark:border-[#33483D]';
  };

  const coverageTypes = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'];

  return (
    <div className="space-y-6">
      {!embedded && (
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
              Guia de Upgrades &amp; Prioridades (Baseado no Seu Inventário)
            </h2>
            <p className="text-[#5D6B62] dark:text-[#96A99D] text-sm">
              Análise automática de todas as suas {summary.ownedUmasCount || 0} cavalinhas e{' '}
              {summary.ownedCardsCount || 0} cartas: o que despertar, quais cartas upar e quais
              buscar no meta.
            </p>
          </div>
        </div>
      )}

      {/* RESUMO DO INVENTÁRIO */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="uma-panel p-4 space-y-1">
          <div className="text-[11px] font-bold text-[#6E7C73] dark:text-[#8BA093] uppercase">
            Despertar Pendente
          </div>
          <div className="text-2xl font-black text-[#B91C5C] dark:text-pink-300 tabular-nums">
            {summary.pendingUmaUpgradesCount || 0}
            <span className="text-xs font-bold text-[#6E7C73] dark:text-[#8BA093] ml-1.5">
              / {summary.ownedUmasCount || 0} Umas
            </span>
          </div>
          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
            Foco da conta: {summary.dominantDistance || 'Mile'} · {summary.dominantStyle || 'Front Runner'}
          </div>
        </div>

        <div className="uma-panel p-4 space-y-1">
          <div className="text-[11px] font-bold text-[#6E7C73] dark:text-[#8BA093] uppercase">
            Cartas Abaixo do Nível Cap
          </div>
          <div className="text-2xl font-black text-[#0284C7] dark:text-sky-300 tabular-nums">
            {summary.pendingCardLevelCount || 0}
            <span className="text-xs font-bold text-[#6E7C73] dark:text-[#8BA093] ml-1.5">
              para upar já
            </span>
          </div>
          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
            Ganho imediato sem precisar de cópias
          </div>
        </div>

        <div className="uma-panel p-4 space-y-1">
          <div className="text-[11px] font-bold text-[#6E7C73] dark:text-[#8BA093] uppercase">
            Cartas para Uncap (LB)
          </div>
          <div className="text-2xl font-black text-amber-700 dark:text-amber-300 tabular-nums">
            {summary.pendingCardUncapCount || 0}
            <span className="text-xs font-bold text-[#6E7C73] dark:text-[#8BA093] ml-1.5">
              abaixo de MLB
            </span>
          </div>
          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
            Priorize 3LB/MLB nas titulares do deck
          </div>
        </div>

        <div className="uma-panel p-4 space-y-1">
          <div className="text-[11px] font-bold text-[#6E7C73] dark:text-[#8BA093] uppercase">
            Tipo Mais Carente
          </div>
          <div className="text-xl font-black text-[#24302A] dark:text-[#F1F5F2] flex items-center gap-2">
            {summary.weakestType ? (
              <>
                <SupportTypeIcon type={summary.weakestType.type} size="xs" />
                <span>{summary.weakestType.type}</span>
              </>
            ) : (
              <span>Balanceado</span>
            )}
          </div>
          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
            {summary.weakestType
              ? `${summary.weakestType.count} carta(s) · ${summary.weakestType.mlbCount} MLB`
              : 'Adicione cartas para analisar'}
          </div>
        </div>
      </div>

      {/* SEÇÃO 1: CAVALINHAS & DESPERTAR */}
      <SectionDrawer
        variant="panel"
        defaultOpen={true}
        icon={<Star className="w-4 h-4 fill-amber-400 text-amber-500" />}
        title={`1. Melhores Cavalinhas para Upar & Skills do Despertar (${filteredUmas.length})`}
        subtitle="Ordenadas pelo impacto das habilidades bloqueadas no Despertar, aptidões e titularidade no Team Trials"
        summary={`${summary.pendingUmaUpgradesCount || 0} com upgrades`}
        accentClass="text-[#E02E78] dark:text-pink-400"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'pending', label: `Com Upgrades (${summary.pendingUmaUpgradesCount || 0})` },
                { id: 'all', label: `Todas (${umaList.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setUmaFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    umaFilter === tab.id
                      ? 'bg-[#E02E78] text-white border-[#B91C5C]'
                      : 'bg-[#FAF9F4] dark:bg-[#1B2922] text-[#5D6B62] dark:text-[#96A99D] border-[#DCE4D7] dark:border-[#2A3C33]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-2.5 top-2" />
              <input
                type="text"
                value={umaSearch}
                onChange={(e) => setUmaSearch(e.target.value)}
                placeholder="Buscar cavalinha ou skill..."
                className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#24302A] dark:text-[#F1F5F2] placeholder:text-[#8A968E] dark:placeholder:text-[#6D8275] focus:outline-none focus:border-[#E02E78]"
              />
            </div>
          </div>

          {umaList.length === 0 ? (
            <div className="uma-subpanel p-6 text-center space-y-3">
              <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
                Nenhuma cavalinha cadastrada no inventário ainda.
              </p>
              {onOpenAddModal && (
                <button
                  type="button"
                  onClick={() => onOpenAddModal('uma')}
                  className="uma-btn-sakura px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Cavalinha
                </button>
              )}
            </div>
          ) : filteredUmas.length === 0 ? (
            <div className="uma-subpanel p-6 text-center text-xs text-[#5D6B62] dark:text-[#96A99D]">
              Todas as suas cavalinhas filtradas já estão com o Despertar completo ou não batem com
              a busca.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-h-[600px] overflow-y-auto pr-1">
              {filteredUmas.map((item, idx) => (
                <div
                  key={item.umaId}
                  className="uma-subpanel p-4 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <UmaAvatar
                          master={item.master}
                          size="md"
                          starLevel={item.currentStars}
                          potentialLevel={item.currentPotential}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-black text-[#6E7C73] dark:text-[#8BA093]">
                              #{idx + 1}
                            </span>
                            <h4 className="font-extrabold text-sm text-[#24302A] dark:text-[#F1F5F2] truncate">
                              {item.master?.name}
                            </h4>
                            {item.isTeamTrialsStarter && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-500/40">
                                <Trophy className="w-3 h-3" /> Titular Arena
                              </span>
                            )}
                          </div>
                          {item.master?.title && (
                            <div className="text-[11px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                              [{item.master.title}]
                            </div>
                          )}
                          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-amber-700 dark:text-amber-300">
                              {item.currentStars}★
                            </span>
                            <span>·</span>
                            <span className="font-bold text-purple-700 dark:text-purple-300">
                              Despertar Lv {item.currentPotential}
                            </span>
                            <span>·</span>
                            <span>
                              {item.teamTrialsDivision ||
                                `${item.bestSurface} · ${item.bestDistance} (${item.bestStyleLabel})`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black px-2 py-1 rounded-lg border shrink-0 ${priorityBadgeStyle(
                          item.priorityTier
                        )}`}
                      >
                        {item.priorityTier === 'MAX' ? 'MAX' : `Prioridade ${item.priorityTier}`}
                      </span>
                    </div>

                    <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-[#24302A] dark:text-[#F1F5F2] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#E02E78] dark:text-pink-400 shrink-0" />
                        <span>{item.recommendationLabel}</span>
                      </div>
                      {item.starTarget && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40">
                          Subir {item.currentStars}★ → {item.starTarget}★
                        </span>
                      )}
                    </div>

                    {/* HABILIDADES FOCO PARA LIBERAR */}
                    {item.lockedSkills.length > 0 ? (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold text-[#6E7C73] dark:text-[#8BA093] uppercase tracking-wider">
                          Habilidades para focar liberar no Despertar
                        </div>
                        <div className="space-y-1.5">
                          {item.lockedSkills.map((sk) => (
                            <div
                              key={`${sk.potentialLevel}-${sk.skillName}`}
                              className={`rounded-xl p-2.5 space-y-1 ${
                                sk.hasEvolution
                                  ? 'uma-skill-evolved'
                                  : sk.isGold
                                    ? 'uma-skill-gold'
                                    : 'bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Lock className="w-3 h-3 shrink-0 opacity-75" />
                                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 shrink-0">
                                    Lv {sk.potentialLevel}
                                  </span>
                                  <span className="text-xs font-extrabold truncate">
                                    {sk.skillName}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {sk.matchesBestRace && (
                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#22A85B] text-white">
                                      Ideal p/ Build
                                    </span>
                                  )}
                                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-white/80 dark:bg-[#15201B]/80 border border-black/10 dark:border-white/10">
                                    {sk.tier}
                                  </span>
                                </div>
                              </div>
                              {sk.primaryEvolution && (
                                <div className="text-[11px] font-extrabold text-[#B91C5C] dark:text-pink-300 flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 shrink-0" />
                                  <span className="truncate">
                                    Aprimorada: {sk.primaryEvolution.name} ({sk.primaryEvolution.conditionsText})
                                  </span>
                                </div>
                              )}
                              <div className="text-[11px] opacity-85 leading-snug">
                                {sk.focusNote}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" /> Todas as skills de Despertar já
                        estão desbloqueadas!
                      </div>
                    )}

                    {item.unlockedSkills.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span className="text-[10px] font-bold text-[#6E7C73] dark:text-[#8BA093] mr-1">
                          Já liberadas:
                        </span>
                        {item.unlockedSkills.map((sk) => (
                          <span
                            key={`un-${sk.potentialLevel}-${sk.skillName}`}
                            title={
                              sk.primaryEvolution
                                ? `Evolui para ${sk.primaryEvolution.name} (${sk.primaryEvolution.conditionsText})`
                                : sk.skillName
                            }
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                              sk.hasEvolution
                                ? 'bg-pink-50 dark:bg-fuchsia-950/50 text-[#B91C5C] dark:text-fuchsia-200 border-pink-300 dark:border-fuchsia-500/40'
                                : sk.isGold
                                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-500/40'
                                  : 'bg-white dark:bg-[#15201B] text-[#47554D] dark:text-[#CBD7CE] border-[#DCE4D7] dark:border-[#2A3C33]'
                            }`}
                          >
                            Lv{sk.potentialLevel} {sk.skillName}
                            {sk.primaryEvolution ? ` → ${sk.primaryEvolution.name}` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {onInspectUma && (
                    <div className="pt-2 border-t border-[#E4EAE0] dark:border-[#26362E] flex justify-end">
                      <button
                        type="button"
                        onClick={() => onInspectUma(item.umaId)}
                        className="uma-btn-soft px-3 py-1.5 text-xs flex items-center gap-1.5"
                      >
                        Abrir Build &amp; Ficha <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionDrawer>

      {/* SEÇÃO 2: CARTAS DO MEU INVENTÁRIO PARA UPAR */}
      <SectionDrawer
        variant="panel"
        defaultOpen={true}
        icon={<Shield className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />}
        title={`2. Cartinhas do Meu Inventário para Upar (${filteredOwnedCards.length})`}
        subtitle="Prioriza cartas usadas nos seus decks que precisam subir de nível ou receber cópias (Uncap / LB)"
        summary={`${summary.pendingCardLevelCount || 0} p/ nível · ${summary.pendingCardUncapCount || 0} p/ LB`}
        accentClass="text-[#0284C7] dark:text-sky-400"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'actionable', label: 'Precisam de Upgrade' },
                { id: 'level', label: `Subir Nível (${summary.pendingCardLevelCount || 0})` },
                { id: 'uncap', label: `Buscar Uncap (${summary.pendingCardUncapCount || 0})` },
                { id: 'all', label: `Todas (${ownedCardList.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOwnedCardFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    ownedCardFilter === tab.id
                      ? 'bg-[#0284C7] text-white border-[#075985]'
                      : 'bg-[#FAF9F4] dark:bg-[#1B2922] text-[#5D6B62] dark:text-[#96A99D] border-[#DCE4D7] dark:border-[#2A3C33]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={ownedCardTypeFilter}
              onChange={(e) => setOwnedCardTypeFilter(e.target.value)}
              className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
            >
              <option value="ALL">Todos os Tipos</option>
              {coverageTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {ownedCardList.length === 0 ? (
            <div className="uma-subpanel p-6 text-center space-y-3">
              <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
                Nenhuma carta cadastrada no seu inventário ainda.
              </p>
              {onOpenAddModal && (
                <button
                  type="button"
                  onClick={() => onOpenAddModal('card')}
                  className="uma-btn-sky px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Cartas
                </button>
              )}
            </div>
          ) : filteredOwnedCards.length === 0 ? (
            <div className="uma-subpanel p-6 text-center text-xs text-[#5D6B62] dark:text-[#96A99D]">
              Nenhuma carta encontrada neste filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredOwnedCards.map((item, idx) => (
                <div
                  key={item.cardId}
                  className="uma-subpanel p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <SupportCardThumb
                          master={item.master}
                          size="sm"
                          uncapLevel={item.lb}
                          cardLevel={item.currentLevel}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-black text-[#6E7C73] dark:text-[#8BA093]">
                              #{idx + 1}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${getRarityBadgeClass(
                                item.rarity
                              )}`}
                            >
                              {item.rarity}
                            </span>
                            <SupportTypeIcon type={item.master?.cardType} size="2xs" />
                            <h4 className="font-extrabold text-sm text-[#24302A] dark:text-[#F1F5F2] truncate">
                              {item.master?.name}
                            </h4>
                          </div>
                          {item.master?.title && (
                            <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                              [{item.master.title}]
                            </div>
                          )}
                          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span className="font-black text-[#0369A1] dark:text-sky-300 tabular-nums">
                              Lv {item.currentLevel}/{item.lbCap} ·{' '}
                              {item.lb === 4 ? 'MLB' : `${item.lb}LB`}
                            </span>
                            {item.teamTrialsUsageCount > 0 && (
                              <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                                · Usada em {item.teamTrialsUsageCount} build(s)
                              </span>
                            )}
                            {item.goldTradeoff?.worthDespiteRng && (
                              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40">
                                {item.goldTradeoff.verdictLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black px-2 py-1 rounded-lg border shrink-0 ${priorityBadgeStyle(
                          item.priorityTier
                        )}`}
                      >
                        {item.priorityTier === 'MAX' ? 'MAX' : `Prioridade ${item.priorityTier}`}
                      </span>
                    </div>

                    <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#0369A1] dark:text-sky-300">
                        {item.actionLabel}
                      </span>
                      <span className="text-[10px] font-bold text-[#5D6B62] dark:text-[#96A99D] tabular-nums">
                        Poder atual {item.currentPower} → MLB {item.powerAtMlb}
                      </span>
                    </div>

                    <SupportCardStatsStrip
                      master={item.master}
                      uncapLevel={item.lb}
                      variant="chips"
                    />

                    <div className="space-y-1">
                      {item.reasons.slice(0, 4).map((reason, rIdx) => (
                        <div
                          key={rIdx}
                          className="text-[11px] text-[#47554D] dark:text-[#CBD7CE] flex items-start gap-1.5"
                        >
                          <Zap className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                          <span>{reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E4EAE0] dark:border-[#26362E] flex flex-wrap items-center justify-between gap-2">
                    {item.isScenarioLink ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-500/40">
                        Link de Cenário
                      </span>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-1.5">
                      {onInspectCardInCompare && (
                        <button
                          type="button"
                          onClick={() => onInspectCardInCompare(item.cardId)}
                          className="uma-btn-soft px-2.5 py-1 text-[11px] flex items-center gap-1"
                        >
                          <Layers className="w-3 h-3" /> Skills
                        </button>
                      )}
                      {onEditCard && (
                        <button
                          type="button"
                          onClick={() => onEditCard(item.cardInstance)}
                          className="uma-btn-sky px-2.5 py-1 text-[11px] flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Editar Lv/LB
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionDrawer>

      {/* SEÇÃO 3: CARTINHAS PARA FOCAR PEGAR */}
      <SectionDrawer
        variant="panel"
        defaultOpen={true}
        icon={<Sparkles className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />}
        title={`3. Cartinhas Meta para Focar Pegar (${filteredTargetCards.length})`}
        subtitle="Cartas SSR e SR que você ainda não tem, recomendadas para cobrir lacunas do seu inventário e fortalecer suas cavalinhas"
        summary={
          summary.weakestType
            ? `Reforçar ${summary.weakestType.type}`
            : `${filteredTargetCards.length} alvos`
        }
        accentClass="text-[#22A85B] dark:text-emerald-400"
      >
        <div className="space-y-4">
          {/* COBERTURA POR TIPO */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {coverageTypes.map((type) => {
              const cov = typeCoverage[type] || { count: 0, mlbCount: 0, bestPower: 0 };
              const isWeak = cov.count === 0 || (['Speed', 'Stamina', 'Power', 'Wisdom'].includes(type) && cov.bestPower < 140);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTargetTypeFilter((prev) => (prev === type ? 'ALL' : type))}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    targetTypeFilter === type
                      ? 'bg-[#EEF8F2] dark:bg-emerald-950/50 border-[#22A85B]'
                      : isWeak
                        ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-500/40'
                        : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <SupportTypeIcon type={type} size="2xs" />
                      <span className="text-xs font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                        {type}
                      </span>
                    </div>
                    {isWeak && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500 text-white">
                        Falta
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] mt-1 font-semibold tabular-nums">
                    {cov.count} no inv. · {cov.mlbCount} MLB
                  </div>
                </button>
              );
            })}
          </div>

          {/* FILTROS */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ALL', label: 'SSR + SR' },
                { id: 'SSR', label: 'SSR (Banners / Seletores)' },
                { id: 'SR', label: 'SR (Fácil MLB)' },
              ].map((rar) => (
                <button
                  key={rar.id}
                  type="button"
                  onClick={() => setTargetRarityFilter(rar.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    targetRarityFilter === rar.id
                      ? 'bg-[#22A85B] text-white border-[#188345]'
                      : 'bg-[#FAF9F4] dark:bg-[#1B2922] text-[#5D6B62] dark:text-[#96A99D] border-[#DCE4D7] dark:border-[#2A3C33]'
                  }`}
                >
                  {rar.label}
                </button>
              ))}
              {targetTypeFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setTargetTypeFilter('ALL')}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/50 text-[#157A3F] dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40"
                >
                  Tipo: {targetTypeFilter} ✕
                </button>
              )}
            </div>

            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-2.5 top-2" />
              <input
                type="text"
                value={targetSearch}
                onChange={(e) => setTargetSearch(e.target.value)}
                placeholder="Buscar carta ou skill..."
                className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#24302A] dark:text-[#F1F5F2] placeholder:text-[#8A968E] dark:placeholder:text-[#6D8275] focus:outline-none focus:border-[#22A85B]"
              />
            </div>
          </div>

          {filteredTargetCards.length === 0 ? (
            <div className="uma-subpanel p-6 text-center text-xs text-[#5D6B62] dark:text-[#96A99D]">
              Nenhuma carta faltante encontrada para este filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[560px] overflow-y-auto pr-1">
              {filteredTargetCards.slice(0, 30).map((item, idx) => (
                <div
                  key={item.cardId}
                  className="uma-subpanel p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <SupportCardThumb master={item.master} size="sm" uncapLevel={4} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-black text-[#6E7C73] dark:text-[#8BA093]">
                              #{idx + 1}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${getRarityBadgeClass(
                                item.rarity
                              )}`}
                            >
                              {item.rarity}
                            </span>
                            <SupportTypeIcon type={item.cardType} size="2xs" />
                            <h4 className="font-extrabold text-sm text-[#24302A] dark:text-[#F1F5F2] truncate">
                              {item.master?.name}
                            </h4>
                          </div>
                          {item.master?.title && (
                            <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                              [{item.master.title}]
                            </div>
                          )}
                          <div className="text-[11px] font-bold text-[#157A3F] dark:text-emerald-300 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{item.recommendedLbTarget}</span>
                            {item.goldTradeoff?.hasGold && (
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${
                                  !item.goldTradeoff.isRng
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500/40'
                                    : item.goldTradeoff.worthDespiteRng
                                      ? 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40'
                                      : 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-500/40'
                                }`}
                              >
                                {item.goldTradeoff.verdictLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black px-2 py-1 rounded-lg border shrink-0 ${priorityBadgeStyle(
                          item.priorityTier
                        )}`}
                      >
                        Alvo {item.priorityTier}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] rounded-lg py-1 px-1.5">
                        <div className="text-[9px] font-bold text-[#6E7C73] dark:text-[#8BA093]">
                          0LB
                        </div>
                        <div className="text-xs font-black text-[#47554D] dark:text-[#CBD7CE] tabular-nums">
                          {item.powerAt0LB}
                        </div>
                      </div>
                      <div className="bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] rounded-lg py-1 px-1.5">
                        <div className="text-[9px] font-bold text-[#6E7C73] dark:text-[#8BA093]">
                          3LB
                        </div>
                        <div className="text-xs font-black text-[#0284C7] dark:text-sky-300 tabular-nums">
                          {item.powerAt3LB}
                        </div>
                      </div>
                      <div className="bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] rounded-lg py-1 px-1.5">
                        <div className="text-[9px] font-bold text-[#6E7C73] dark:text-[#8BA093]">
                          MLB
                        </div>
                        <div className="text-xs font-black text-[#157A3F] dark:text-emerald-300 tabular-nums">
                          {item.powerAtMLB}
                        </div>
                      </div>
                    </div>

                    <SupportCardStatsStrip
                      master={item.master}
                      uncapLevel={4}
                      variant="chips"
                    />

                    <div className="space-y-1">
                      {item.reasons.slice(0, 4).map((reason, rIdx) => (
                        <div
                          key={rIdx}
                          className="text-[11px] text-[#47554D] dark:text-[#CBD7CE] flex items-start gap-1.5"
                        >
                          <AlertCircle className="w-3 h-3 text-[#22A85B] dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {onInspectCardInCompare && (
                    <div className="pt-2 border-t border-[#E4EAE0] dark:border-[#26362E] flex justify-end">
                      <button
                        type="button"
                        onClick={() => onInspectCardInCompare(item.cardId)}
                        className="uma-btn-soft px-3 py-1 text-[11px] flex items-center gap-1"
                      >
                        <Layers className="w-3 h-3" /> Comparar Skills &amp; Efeitos
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionDrawer>
    </div>
  );
}
